'use strict';
// 2778 的存檔（apwar.*）第一次開 3022 時帶過來；走到一半的迷宮不帶
try{ if(!localStorage.getItem('w3022.moved')){ ['growth','crystal','crystalAlt','shape','skins','camp','team','stage','sound','quest','mazeBest','mazeBests','beryl','enOff','enOrder','edCase'].forEach(k=>{ const v=localStorage.getItem('apwar.'+k); if(v!=null&&localStorage.getItem('w3022.'+k)==null) localStorage.setItem('w3022.'+k,v); }); localStorage.setItem('w3022.moved','1'); } }catch(e){}
const NUMK=5;     // 全遊戲數值倍率（2026-12-31 使用者定）：角色檔、敵人表寫的是 ×1 的數字，生命／攻擊／防禦、防禦公式、固定數字的門檻都乘這個
const HPK=0.1*NUMK;   // 設計稿的「累積損失血量」門檻以萬為單位，照本作血量換算
// ====================== 基本設定 ======================
const TEAM_AP = 6, MAX_ACTIONS = 2, ULT_MAX = 4, TEAM_SIZE = 4;   // TEAM_SIZE＝隊伍上限，1 人以上就能出戰
const rnd = (a,b)=>a+Math.random()*(b-a);
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const $ = id => document.getElementById(id);
const wait = ms=>new Promise(r=>setTimeout(r,ms*((typeof state!=='undefined'&&state.speed)||1)));
let fxCount=0;
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));

const state = { turn:1, wave:0, ap:TEAM_AP, phase:'select', target:0, speed:1, plan:[], acting:null,
  teamUlt:{mors:0, marin:0},   // 毛爾斯「活用記憶」、瑪琳「協同合作」的全隊大招增傷（永久）
  teamPhys:0, teamUltPen:0, teamDef:0, furOn:false, furDomain:0, fangDomain:0 };                // 烏鴉「超載」全隊物理傷害（沒寫回合＝永久）
const teamUltDmg = ()=>state.teamUlt.mors+state.teamUlt.marin+(state.crowUlt||0)+(state.dbUlt||0)+allies.reduce((s,a)=>s+(a.id==='ussi'&&a.crystal&&a.alive?a.ultLayers*.1:0),0);

// ====================== Buff 系統 ======================
// mods: atkPct defPct critRate critDmg dmgPct physDmg chaseDmg ultDmg pen dmgTaken critResDown chaseTaken
function addBuff(u,b){
  if(!u||!u.alive) return;
  if(!u.isAlly&&b.good===false&&!b.silent) noteDebuff(u);
  const ex=!b.stack&&u.buffs.find(x=>x.key===b.key);
  if(ex){ ex.turns=Math.max(ex.turns,b.turns); return; }
  u.buffs.push({...b});
}
function mod(u,k){ return u.buffs.reduce((s,b)=>s+((b.mods&&b.mods[k])||0),(u.wmods&&u.wmods[k]||0)+(u.wp?wpDyn(u,k):0)); }   // wmods／wpDyn＝武器（js/systems/growth.js、weapons.js）
function stat(u,k){
  switch(k){
    case 'atk': return Math.max(0,u.atk*(1+mod(u,'atkPct')+(u.permAtk||0)+(u.isAlly?crowAtkAura():0))+(u.flatAtk||0));
    case 'def': return Math.max(0,u.def*(1+mod(u,'defPct')+(u.permDef||0)+(u.isAlly?state.teamDef:0)));
    case 'critRate': return Math.min(1.5,rawCr(u));
    case 'critDmg': return u.critDmg+mod(u,'critDmg')+(u.permCritDmg||0)+furCr(u,'cd')+(u.semiCd||0)
      +(u.isAlly?(state.teamCd||0)+belleGem()+dmSoul()*.01+ussiShare('cd')+hollowCrit(u)+(hasBuff(u,'lolJoy')?(u.lolCd||0):0)+(overflowOn(u)?1:hasBuff(u,'dsJoy')&&findAlly('disco')?findAlly('disco').night*.02:0)*Math.max(0,rawCr(u)-1):0);
  }
}
const hasBuff=(u,key)=>u.buffs.some(b=>b.key===key);
function tickBuffs(list){ list.forEach(u=>{ u.buffs.forEach(b=>b.turns--); u.buffs=u.buffs.filter(b=>b.turns>0); }); }
const teamBuff=(b)=>aliveAllies().forEach(a=>addBuff(a,b));
function purify(){ aliveAllies().forEach(a=>{ const n=a.buffs.filter(b=>!b.good).length; a.buffs=a.buffs.filter(b=>b.good); if(n) floatText(a,'淨化','info'); }); }

// ====================== 共用 ======================
const aliveEnemies=()=>enemies.filter(e=>e.alive);
const aliveAllies=()=>allies.filter(a=>a.alive);
const E=aliveEnemies, A=aliveAllies;
function curTarget(){ let t=enemies[state.target]; if(!t||!t.alive){ t=aliveEnemies()[0]; state.target=enemies.indexOf(t);} return t; }
const T=()=>curTarget();
function twoTargets(){ const t=T(); if(!t) return []; const o=E().filter(e=>e!==t); return o.length?[t,pick(o)]:[t]; }
const addUlt=(c,n)=>{ if(c&&c.alive&&!CHARS[c.id].coreUlt&&!hasBuff(c,'dmUlt')) c.ult=clamp(c.ult+n,0,ultCap(c)); };
const pct=n=>Math.round(n*100)+'%';
const findAlly=id=>allies.find(a=>a.id===id&&a.alive);

// 反應佇列：追擊／反擊／被動等連鎖效果在主要動作之後依序結算，避免無限遞迴
const Q=[]; let flushing=false;
function react(fn){ Q.push(fn); }
async function flush(){
  if(flushing) return; flushing=true; let n=0, shown=0;
  while(Q.length&&n++<120){
    const f=Q.shift(), before=fxCount;
    try{
      const pending=f();
      // 非同步反應會自行等到演出收尾，再讓下一個反應進場。
      if(pending?.then){ await pending; continue; }
    }catch(e){ console.error(e); }
    if(fxCount!==before){ render(); await wait(shown<4?400:shown<8?200:90); shown++; }   // 連鎖越長接得越快
  }
  Q.length=0; flushing=false; render();
}
// 特殊卡：手牌最左邊、不佔行動格、按下立刻生效（角色檔 push {ok(),html(),use()}）
const SPECIAL_CARDS=[];
function hook(name,...args){ aliveAllies().forEach(a=>{ const h=CHARS[a.id][name]; if(h) react(()=>{ if(a.alive) return h(a,...args); }); wpHook(name,a,args); }); }

// ====================== 傷害 / 治療 ======================
// opt: type('phys'|'magic') pen chase counter ult extra(附加) critRateBonus critDmgBonus dmgBonus base forceCrit label
function dealDamage(src,tgt,mult,opt={}){
  if(!tgt||!tgt.alive||!src||!src.alive) return {dmg:0,killed:false,crit:false};
  const type=src.gsPhys?'phys':opt.type||'phys', d=src.isAlly&&CHARS[src.id], vsEnemy=src.isAlly&&!tgt.isAlly;
  const tm=vsEnemy&&tgt.tree!=null?treeMods(tgt):{cr:0,mag:0,cd:0};
  const skillHit=src.casting==='skill'&&!opt.chase&&!opt.extra&&!opt.counter&&!opt.dot;
  const crit=!opt.noCrit&&(opt.forceCrit||Math.random()<stat(src,'critRate')+(opt.critRateBonus||0)+mod(tgt,'critResDown')+tm.cr);
  const base=opt.base!=null?opt.base:stat(src,'atk');
  let dmg=base*mult*(skillHit&&src.tempMult?src.tempMult:1);
  if(crit) dmg*=1+stat(src,'critDmg')+(opt.critDmgBonus||0)+tm.cd+(opt.ult||opt.ultLike?mod(src,'ultCd'):0);
  const tmod=k=>opt.ignoreBuffs?tgt.buffs.reduce((s,b)=>s+(!b.good&&b.mods&&b.mods[k]||0),0):mod(tgt,k);
  let bonus=(opt.dmgBonus||0)+mod(src,'dmgPct')+(src.permDmg||0)+tmod('dmgTaken');
  if(src.isAlly){
    if(type==='phys') bonus+=state.teamPhys+mod(src,'physDmg');
    if(type==='magic') bonus+=tm.mag+mod(src,'magDmg');
    if(skillHit) bonus+=mod(src,'skillDmg');
    if(opt.counter) bonus+=mod(src,'counterDmg')+tmod('counterTaken')+marinResolve()+lodyRevenge();   // counterTaken：瑪琳第二套晶化【弱點攻擊】
    if(opt.dot) bonus+=mod(src,'dotDmg'); else bonus+=wpVs(src,tgt);
    if(opt.trueDmg&&tgt.yxWeed) bonus+=YX_WEEDK*tgt.yxWeed;   // 雨書欣【毒草】
    if(opt.chase) bonus+=mod(src,'chaseDmg')+tmod('chaseTaken');   // chaseTaken：貝兒【重擔】
    if(opt.ult||opt.ultLike) bonus+=mod(src,'ultDmg')+tmod('ultTaken')+teamUltDmg()+dmUltOver(src);   // ultLike：索斯技能視作大招
    if(!opt.dot&&src.vision>0) bonus+=.25;
    if(!opt.dot&&src.secret>0) bonus+=.35;
    const dc=findAlly('disco'); if(dc&&(skillHit||opt.chase)) bonus+=discoNight(dc);
    const mb=findAlly('mibai'); if(mb&&mb.atmo>=10) bonus+=.15;
    if(state.sarahShield&&src.shield>0) bonus+=.15;   // 莎拉諾娃【戰地天使】
    if(skillHit&&findAlly('hollow')) bonus+=.15;   // 鏤空心【腦細胞分裂】氣場
    if(d.dmgMod) bonus+=d.dmgMod(src,tgt,opt);
  }
  if(typeof mazeDmg==='function') bonus+=mazeDmg(src,tgt,opt);   // 迷宮的卡牌／詛咒
  if(d&&d.dmgMul&&!opt.flat) dmg*=d.dmgMul(src,opt,type);   // 獨立乘區：萊諾【餘震】
  if(!opt.flat) dmg*=Math.max(.1,1+bonus);   // flat：固定數值，不吃增傷
  if(!opt.trueDmg&&!opt.ignoreDef){
    let pen=(opt.pen||0)+(d&&d.penMod?d.penMod(src,type):0)+mod(src,'pen')+(!opt.dot&&!opt.chase?(src.castPen||0):0)+((opt.ult||opt.ultLike)&&src.isAlly?state.teamUltPen||0:0)+(src.isAlly&&src.secret>0&&isEW(src)?.2:0)+((opt.ult||opt.ultLike)&&src.isAlly?gsPen(src):0);
    let def=stat(tgt,'def')*(1-Math.min(.9,pen));
    if(type==='phys'){ if(tgt.load) def*=1-.0075*tgt.load; def*=1-Math.min(.9,mod(tgt,'physDefDown')); }
    if(type==='magic') def*=1-Math.min(.9,mod(tgt,'magDefDown'));
    dmg*=100*NUMK/(100*NUMK+Math.max(0,def));
  }
  if(tgt.isAlly&&!src.isAlly&&tgt.gemGuard>0){ tgt.gemGuard--; dmg*=.5; }   // 貝兒【重新換算】寶石護身：抵擋 50%
  if(tgt.isAlly) dmg*=1-allyDR(tgt);
  dmg=Math.max(1,Math.round(dmg*rnd(.95,1.05)));
  // 柏琳娜【移情】：代替隊友承受 85%
  const ber=tgt.isAlly&&!src.isAlly&&tgt.id!=='berlina'&&findAlly('berlina');
  const moved=ber?Math.round(dmg*.85):0;
  let rest=dmg-moved;
  if(tgt.id==='berlina'&&!src.isAlly){ tgt.taken=(tgt.taken||0)+rest; blRec(tgt,rest); }
  if(tgt.shield>0){ const s=Math.min(tgt.shield,rest); tgt.shield-=s; rest-=s; }
  const hpBefore=tgt.hp; if(tgt.endless) endlessHit(tgt,rest); else if(tgt.edMob) edMobHit(tgt,rest); else tgt.hp=Math.max(0,tgt.hp-rest);
  if(tgt.isAlly) hpLost(tgt,hpBefore-tgt.hp,!src.isAlly,false);
  fxBeam(src,tgt,{...opt,crit,type});
  floatText(tgt,(crit?'💥':'')+(dmg-moved),(crit?'crit ':'')+(opt.dot?'dot':opt.chase?'chase':opt.counter?'counter':opt.extra?'extra':''));
  const tag=[opt.chase&&'追擊',opt.counter&&'反擊',opt.extra&&'附加',opt.label].filter(Boolean).join('・');
  log(`${src.name} → ${tgt.name}：${dmg}${crit?'（爆擊）':''}${tag?' ['+tag+']':''}`, crit?'crit':(src.isAlly||src.isGlow?'':'en'));
  if(moved){
    takeOnBerlina(ber,moved);
    if(typeof CHARFX!=='undefined') CHARFX.berlina?.transfer?.(ber,tgt);
  }
  let killed=false;
  if(src.isAlly&&!tgt.isAlly){ src.stats.dealt=(src.stats.dealt||0)+(dmg-moved); }
  else if(src.isGlow&&!tgt.isAlly){ state.glowDealt=(state.glowDealt||0)+dmg; }   // 餘暉另外統計
  else if(!src.isAlly&&tgt.isAlly){ tgt.stats.taken=(tgt.stats.taken||0)+dmg; }
  if(tgt.hp<=0&&!(tgt.isAlly&&(yxSave(tgt)||loGhostSave(tgt)))){ tgt.alive=false; tgt.buffs=[]; tgt.shield=0; killed=true; log(`✖ ${tgt.name} 倒下了`); vfxDeath(tgt); if(tgt.isAlly&&(allyDown(tgt)||(typeof mazeRevive==='function'&&mazeRevive(tgt)))) killed=false; if(!tgt.isAlly&&typeof berylDeath==='function') berylDeath(tgt); }
  if(src.isAlly&&!tgt.isAlly&&!opt.dot&&tgt.alive){
    if(tgt.extract>0){ tgt.extract--; addUlt(src,1); floatText(src,'萃取 大招 +1','info'); }
    if(src.halo>0){ src.halo--; addBurn(tgt,1,src); }
  }
  if(tgt.isAlly&&rest>0&&CHARS[tgt.id].onHpLoss&&tgt.alive) CHARS[tgt.id].onHpLoss(tgt,true);
  if(typeof mazeHit==='function') mazeHit(src,tgt,dmg-moved,opt,killed,hpBefore);
  if(src.isAlly) hook('onDamage',src,tgt,{type,chase:!!opt.chase,extra:!!opt.extra,dot:!!opt.dot,wp:!!opt.wp,dmg});
  return {dmg,killed,crit};
}
function heal(src,tgt,amt){
  if(!tgt||!tgt.alive) return;
  let crit=false; if(src.wmods) amt*=1+mod(src,'healPct')+(src.healUp||0); if(hasBuff(tgt,'wfWound')) amt*=.4;   // 溫芙蕾那【重傷】：恢復減少 60%
  if(src.id==='baimo'){ amt*=1+.25*stat(src,'critRate'); if(Math.random()<stat(src,'critRate')){ amt*=1+stat(src,'critDmg')*.5; crit=true; } }
  amt=Math.round(amt); const before=tgt.hp; tgt.hp=Math.min(tgt.maxHp,tgt.hp+amt);
  if(src.stats) src.stats.healed=(src.stats.healed||0)+(tgt.hp-before);
  if(tgt.isAlly&&findAlly('moss')) aliveAllies().forEach(a=>{ if(CHARS[a.id].energyCard||a.energyCard) addBuff(a,{key:'mxEcho',name:'回聲',turns:1,good:true,mods:{dmgPct:.1}}); });   // 摩斯【回聲】
  floatText(tgt,'+'+amt,'heal'); log(`${src.name} 治療 ${tgt.name} ${amt}${crit?'（爆擊）':''}`);
}
function burnHp(c,p){ const n=Math.floor(c.hp*p); if(n<=0) return; c.hp=Math.max(1,c.hp-n); floatText(c,'-'+n,''); hpLost(c,n,false,true); const h=CHARS[c.id].onHpLoss; if(h) h(c,false);
  aliveAllies().forEach(a=>{ const f=CHARS[a.id].onAnyHpLoss; if(f) f(a,c); }); }
function giveShield(t,amt){ if(!t.alive) return; amt=Math.round(amt); if(amt<=0) return; t.shield+=amt; t.stats.shielded=(t.stats.shielded||0)+amt; floatText(t,'🛡'+amt,'info'); }
function dispel(t,n){
  const good=t.buffs.filter(b=>b.good&&b.dispellable!==false);
  const removed=n>=99?good:good.slice(-n);
  t.buffs=t.buffs.filter(b=>!removed.includes(b));
  if(removed.length){ floatText(t,'驅散 ×'+removed.length,'info'); log(`☄ 驅散 ${t.name} 的 ${removed.map(b=>b.name).join('、')}`); }
  return removed.length;
}
// 子彈被消耗（強化／升級／美妙／追擊子彈都算）
function bulletUsed(user){
  if(user.id==='marugu'){ user.permCritRate=Math.min(.24,(user.permCritRate||0)+.03); }
  hook('onBulletUsed',user);
}
function chaseEvent(src){ hook('onChase',src); }

// ====================== 角色／技能登錄表 ======================
// 每個角色一個檔案（js/chars/<id>.js），用 CHARS.<id>={...} 和 Object.assign(SKILLS,{...}) 登錄
const CHARS={};
const SKILLS={};

;
'use strict';
// 「指定一名隊友」的對象：玩家拉到的那位；沒有指定（自動施放）才給攻擊力最高的隊友，沒有隊友就自己
const matePick=c=>{ const p=state.allyPick; return p&&p.alive&&p!==c?p:aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c; };

// ---------- 角色專用小函式 ----------
function ussiRefine(c,ts){ if(!c.crystal) return; ts.forEach(t=>{ if(t&&t.alive) t.refine=(t.refine||0)+1; }); addUlt(c,1); floatText(c,'提煉 大招 +1','info'); }
function consumeBullet(c){ if(c.bullets<=0) return false; c.bullets--; bulletUsed(c); return true; }
function towerEffect(c){
  log(`🗼 ${c.name}【象牙塔】全體回復`);
  aliveAllies().forEach(a=>heal(c,a,c.maxHp*.09));
  c.used++; if(c.used%2===0){ addUlt(c,1); floatText(c,'大招點 +1','info'); }
  if(c.crystal){ c.towerTurn=(c.towerTurn||0)+1; addGlow(1,c); }
}
function bardTest(c,isChase){
  twoTargets().forEach(t=>{ dealDamage(c,t,1.65,{type:'magic',chase:isChase}); if(t.alive) dispel(t,99); });
  teamBuff({key:'bardPen',name:'反饋結果',turns:2,good:true,mods:{pen:.2,critDmg:.2}});
  if(isChase) chaseEvent(c);
}
function maryLight(c,fromChase){
  c.light++;
  if(fromChase) teamBuff({key:'answer',name:'答案',turns:1,good:true,mods:{atkPct:.2}});
  if(c.light>=5){ c.light=0; react(()=>{
    if(!c.alive||!E().length) return;
    log(`🔮 ${c.name}【解密技巧】`); anim(c,'lunge'); banner('瑪麗・解密技巧',CHARS.mary.color);
    E().forEach(e=>dealDamage(c,e,2.15,{type:'magic',chase:true,label:'解密技巧'}));
    teamBuff({key:'decrypt',name:'解密',turns:1,good:true,mods:{chaseDmg:.25}});
    chaseEvent(c);
  }); }
}
function mitaConsume(c,n){ const k=Math.min(n,c.dream), r0=c.real; c.dream-=k; c.real=Math.min(3,c.real+k);
  // 晶化二：每累積一層寫實夢境，觸發一次巴黎之夢
  if(c.crystal) for(let i=r0;i<c.real;i++) react(()=>{ if(c.alive&&E().length&&c.dream>=1){ log(`🌙 ${c.name}【再續巴黎火花】寫實夢境觸發巴黎之夢`); mitaParis(c); } }); }
// 天賦1 巴黎之夢：消耗築夢追擊（晶化一：195→220%、225→270%）
function mitaParis(c){
  if(c.dream>=2){ mitaConsume(c,2); mitaHit(c,c.crystal?2.7:2.25,'巴黎之夢'); }
  else if(c.dream>=1){ mitaConsume(c,1); mitaHit(c,c.crystal?2.2:1.95,'巴黎之夢'); }
}
function mitaHit(c,mult,label){
  if(!E().length) return null;
  const r=dealDamage(c,T(),mult*(miF(c,3)?1+.03*c.miMark:1),{chase:true,label,critDmgBonus:miF(c,5)?.3:0});
  if(miF(c,3)&&c.miMark<miMax(c)) c.miMark++;
  chaseEvent(c); return r;
}
const marinResolve=()=>{ const m=allies.find(a=>a.id==='marin'&&a.crystal); return m?(m.crys2?(ctrNow?ctrNow.res:m.resolve)*.04:m.resolve*.1):0; };   // 瑪琳倒下後仍保留，和協同合作一致
function marinUlt(c,isCounter){
  const n=E().length, bonus=c.pearl*.2+(c.crystal?0:c.resolve*.01);   // 晶化一的決心由全隊共享，在 dealDamage 算（marinResolve）
   c.pearl=0;
  E().forEach(e=>dealDamage(c,e,c.crystal?4.25+(n===1?1.75:0):3.35+(n===1?1.15:0),{type:c.crystal?'phys':'magic',ult:true,counter:true,dmgBonus:bonus,label:isCounter?'如雨咆哮':'大招'}));
  state.teamUlt.marin=c.crystal?Math.min(.33,state.teamUlt.marin+.03):Math.min(.40,state.teamUlt.marin+.02);
}
const lodyRevenge=()=>{ const l=findAlly('lody'); return l&&l.crystal?l.rev*.03:0; };   // 晶化二：復仇每層全隊反擊傷害 +3%
const lodyHitUp=c=>c.hits*(c.crystal?.02:.01);   // 蓄勢待發（晶化一：每層 2%）
function lodyCounter(c,label){
  c.rev=Math.min(20,c.rev+1); c.anger=Math.min(5,c.anger+1); c.permAtk=c.anger*.03;
  E().forEach(e=>dealDamage(c,e,(c.crystal?1.4:.95)+c.rev*.02,{type:'magic',counter:true,dmgBonus:lodyHitUp(c),label:label||'第二刀鋒'}));
  if(c.crystal){ const t=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; if(t&&t.hp<t.maxHp) heal(c,t,stat(c,'atk')*.4); }   // 晶化三：回復血量最低的隊友
  hook('onCounter',c);
}
// ---------- 反擊計次（洛第晶化、瑪琳第二套晶化） ----------
// 一次範圍反擊只算一次：同一人、同一招、同一次敵方攻擊，且目標沒重複，就是同一次
let ctrNow=null;
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    if(!opt.counter||!src||!src.isAlly||!src.alive||!tgt||tgt.isAlly||!tgt.alive) return base(src,tgt,mult,opt);
    const key=[src.id,opt.label||'',atkSeq,state.turn,state.phase].join('|'), m=allies.find(a=>a.id==='marin'&&a.crys2);
    if(!ctrNow||ctrNow.key!==key||ctrNow.done||ctrNow.hits.has(tgt)){
      const b=ctrNow={key,src,hits:new Map(),res:m?m.resolve:0,done:false};
      if(m&&m.alive) m.resolve=Math.min(40,m.resolve+1);   // 決心：這次反擊打完才吃得到新的一層
      Q.unshift(()=>counterDone(b));   // 這次反擊的所有目標都打完後，馬上結算
    }
    const b=ctrNow, r=base(src,tgt,mult,m?{...opt,critRateBonus:(opt.critRateBonus||0)+b.res*.015,critDmgBonus:(opt.critDmgBonus||0)+b.res*.02+(hasBuff(src,'maEcho')?.4:0)}:opt);   // 決心每層：反擊爆率 +1.5%、爆傷 +2%
    b.hits.set(tgt,r.dmg); return r;
  }; })();
function counterDone(b){
  b.done=true; if(ctrNow===b) ctrNow=null;
  aliveAllies().forEach(a=>{ const f=CHARS[a.id].onCounterDone; if(f) f(a,b.src,b); });
}


;
'use strict';
// ====================== 1.6～2.2 新系統 ======================
const gsJoin=c=>c&&(c.gsLink?c.gsLink.alive&&c:c.gsPool&&c.bond.alive&&c.bond);   // 高斯諾娃晶化二：跟綁定隊友共用大招點（回傳那位隊友）
const ultCost=c=>gsJoin(c)?8:(c&&(c.ultCostX||(CHARS[c.id]&&CHARS[c.id].ultCost)))||ULT_MAX;   // 基礎石【石之基礎】：大招只需三點
const ultCap=c=>gsJoin(c)?Math.max(8,gsJoin(c).ultMaxX||0):(c&&c.ultMaxX)?c.ultMaxX:(c&&CHARS[c.id]&&CHARS[c.id].ultMax)?CHARS[c.id].ultMax:(allies.some(a=>a.id==='fangh'||(a.id==='ussi'&&a.crystal&&a.alive))?8:ULT_MAX)+(c&&hasBuff(c,'soCap')?c.capBonus||0:0);      // 方赫【平衡轉化】、烏斯西晶化二：我方全體大招點可存到 8
const teamHas=id=>allies.some(a=>a.id===id);
const isEW=a=>a&&(a.elem==='土'||a.elem==='水');
// ---------- 薪火：全隊共用（貝利爾、莎拉諾娃、晶化泰普荷） ----------
// 各角色原本的 c.fire／c.kindle 改成指向 state.fire 的存取器，原有程式照用；上限＝80＋每多一名薪火角色 20（貝利爾藍水晶再 +30）
const isFireChar=a=>/薪火/.test(CHARS[a.id].tags||'')||(a.id==='tephe'&&a.crystal);
const fireChars=()=>allies.filter(isFireChar);
const fireCap=()=>{ const n=fireChars().length; if(!n) return 0; const b=allies.find(a=>a.id==='beryl'); return 80+20*(n-1)+(b&&(b.crys||[]).includes('blue')?30:0); };
function fireLink(){
  state.fire=0;
  fireChars().forEach(a=>{ const k=a.id==='sarah'?'kindle':'fire'; if(a.id==='tephe') a.fireChar=true;
    Object.defineProperty(a,k,{configurable:true,enumerable:true,get:()=>state.fire||0,set:v=>{ state.fire=Math.max(0,Math.min(fireCap(),Math.round(v))); }}); });
  const tp=allies.find(a=>a.id==='tephe'&&a.crystal); if(tp){ state.fire=Math.min(fireCap(),50); }   // 泰普荷晶化一：入場 50 層
}
const fireHud=()=>fireChars().length?`<div class="fireBox" title="全隊共用的薪火"><span class="fi">🔥</span><b>${state.fire||0}</b><small>/${fireCap()}</small><em>薪火</em></div>`:'';
function battleStart(){
  state.rewarded=false; state.reward=null;
  Object.assign(state,{field:{pts:0,lock:0,t2:0},fieldCapBonus:0,crowUlt:0,deadBlood:0,dbUlt:0,dbHpPct:0,glow:0,glowDye:{},glowDealt:0,dmSoul:0,glowLock:null,glowCapBonus:0,castCount:{atk:0,deb:0},lostTotal:0,lostTurn:0,burnTotal:0,teamHpPct:0,teamCd:0,sarahCr:0,sarahShield:false,debuffSeq:0});
  allies.forEach(a=>{ a.baseMaxHp=a.maxHp; a.afterlight=0; });
  fireLink();
  state.teamUlt={mors:0,marin:0}; state.teamPhys=0; state.teamUltPen=0; state.furDomain=0; state.fangDomain=0;
  state.teamDef=teamHas('napo')?.3:0; state.furOn=teamHas('fur');
  shiftInit(); enInit();
  allies.forEach(a=>{ const h=CHARS[a.id].battleStart; if(h) h(a); });
  allies.forEach(a=>wpRun(a,'start'));
  allies.forEach(a=>{ if(a.id==='ussi'&&a.crystal){ log(`🎼 ${a.name}【晶化四】開局釋放一次大招`); react(()=>{ if(!E().length) return; a.casting='ult'; SKILLS.usUlt.use(a); a.casting=null; hook('onCast',a,SKILLS.usUlt,true,true); }); } });
}
// ---------- 調節（水晶迪斯可／美智子） ----------
function adjLevel(c,key){
  if(c.id==='michiko'&&c.crystal) return 1;   // 晶化美智子改用自己的調節一～七（js/chars/michiko.js）
  const d=dsSteps(c); let lv=1+(c.adj||0)+d;
  if(c.evoII) lv=3; else if(c.evoI&&key===c.skills[0]) lv=Math.max(lv,2);
  return Math.min(d?4:3,lv);
}
// 晶化水晶迪斯可給的調節：大招的只到這回合（dsAdj），不醉不歸的持續兩回合（dsLong）
const dsSteps=c=>(c.dsAdj||0)+(c.dsLong||0);
// 調節的倍率：一般每階 +0.15；晶化迪斯可給的每階 +0.25，不醉不歸給的再照黑夜能量放大
function adjMult(lv,c){ let v=1+.15*(lv-1); const d=c?Math.min(lv-1,dsSteps(c)):0, j=d&&findAlly('disco'); if(d) v+=.1*d+(j?.25*Math.min(d,c.dsLong||0)*dsRicher(j):0); return v; }
function adjUsed(c,lv,noSelf){
  if(lv<2) return;
  const d=findAlly('disco'); if(d){ const n=Math.min(2,lv-1); addUlt(d,n); floatText(d,`大招點 +${n}`,'info'); }
  if(!noSelf&&c.id==='michiko'&&!c.adjUltGot){ c.adjUltGot=true; addUlt(c,1); floatText(c,'大招點 +1','info'); }
}
// 黑夜能量在第幾檔：一般要「超過」10／20／30，晶化是「達到」10／20／30／40
const dsTier=c=>c.crystal?Math.min(4,Math.floor(c.night/10)):Math.min(3,Math.max(0,Math.floor((c.night-1)/10)));
const discoNight=c=>(c.crystal?[0,.2,.35,.5,.65]:[0,.15,.25,.35])[dsTier(c)];
const dsRicher=c=>c.crystal?.25*dsTier(c):0;
// ---------- 燃燒（泰普荷／珍珠） ----------
const burnCap=()=>30+(typeof cocoOn==='function'&&cocoOn()?(cocoMates().length>=3?10:5):0);   // 可可妮特在場時燃燒上限提高
function addBurn(e,n,src){
  if(!e||!e.alive||n<=0) return;
  const was=e.burn||0; e.burn=Math.min(burnCap(),was+n); if(src) e.burnSrc=src; floatText(e,`🔥+${n}`,'info'); noteDebuff(e);
  const by=findAlly('beryl');
  if(by&&typeof berylBurn==='function') berylBurn(e,n);   // 燃燒→全隊薪火（燃燒疊滿 30 層也照樣給）
  const tp=findAlly('tephe'), cc=findAlly('coconette');
  if(cc&&!by&&!(tp&&tp.crystal)) cocoFire(cc,n);   // 沒有貝利爾、晶化泰普荷時由可可妮特轉換
  if(!tp) return;
  if(tp.crystal&&!by) tpGain(tp,n);   // 沒有貝利爾時由晶化泰普荷轉換（同一層燃燒只轉一次）
  const lv=e.burn>=30?3:e.burn>=20?2:e.burn>=10?1:0;
  if(lv>tp.tepLvl&&!tp.crystal){ tp.tepLvl=lv; tp.flatAtk=[0,100,400,700][lv]*NUMK; log(`🔥 ${tp.name}【魅力於此】攻擊力 +${tp.flatAtk}（永久）`); }
  if(e.burn>=30&&!tp.hot) react(()=>tepIgnite(tp,e));
}
function tepIgnite(tp,e){
  if(!e.alive||e.burn<30||!tp.alive) return;
  // 燃燒滿 30 層不再立即結算、也不消耗燃燒，只讓泰普荷進入火熱
  if(!tp.hot){ tp.hot=true; log(`${tp.name} 進入「火熱」：物理傷害 +${tp.crystal?35:25}%（永久）${tp.crystal?'，薪火效率 +25%':''}`); }
}
function burnTick(){
  E().forEach(e=>{ if(!e.burn) return;
    const s=(e.burnSrc&&e.burnSrc.alive)?e.burnSrc:aliveAllies()[0]; if(!s) return;
    dealDamage(s,e,e.burn*.3,{base:s.atk,dot:true,label:`燃燒×${e.burn}`}); });
}
function burnDecay(){
  let lost=0;
  E().forEach(e=>{
    if(hasBuff(e,'tepNight')) addBurn(e,2,findAlly('tephe')||e.burnSrc);
    if(e.burn){ const was=e.burn; e.burn=Math.max(0,e.burn-(e.burn>20?6:3)); lost+=was-e.burn; } });
  if(typeof berylBurnLost==='function') berylBurnLost(lost);
}
// ---------- 中毒（方赫／林賽） ----------
const poisonN=e=>(e.poison||[]).reduce((s,p)=>s+p.n,0);
function addPoison(e,n,turns,src,quiet){
  if(!e||!e.alive||n<=0) return;
  e.poison.push({n,t:turns}); if(!quiet) floatText(e,`☠+${n}`,'info'); noteDebuff(e);
  if(src&&src.id==='lindsay') addBuff(src,{key:'lsCd',name:'趁虛',turns:1,good:true,mods:{critDmg:.35}});
  if(src&&src.id==='lindsay'&&src.crystal) addBuff(src,{key:'lsSick',name:'百病纏身',turns:1,good:true});
}
const poisonSrc=()=>findAlly('fangh')||findAlly('lindsay')||findAlly('yushuxin')||findAlly('jupiter')||aliveAllies()[0];
// frac：只結算一部分中毒。毒草：腐質與一般中毒各自 ×frac，不推進增幅
// rotFirst（只有林賽的纏繞）：結算層數＝(腐質＋一般中毒)×frac，先算腐質、剩下的才是一般中毒
//   例：10 腐質＋30 中毒，纏繞 30% ＝ 12 層 → 10 層腐質＋2 層中毒（使用者指定）
function poisonHit(e,label,frac=1,rotFirst=false){
  const tot=+(poisonN(e)*frac).toFixed(4), rot=rotFirst?Math.min(rotN(e),tot):rotN(e)*frac;
  if(rot) jpRotHit(e,rot,label&&frac!==1?`${label}・腐質`:'腐質',frac===1||rotFirst);   // 木星沼澤【木腐質】優先結算
  const n=+(tot-rot).toFixed(4), s=poisonSrc(), jp=jpPoison(e); if(!n||!s||!e.alive) return;
  dealDamage(s,e,n*.2,{base:s.atk,dot:true,trueDmg:true,noCrit:!findAlly('fangh'),critDmgBonus:mod(s,'poisonCd')+jp.cd,
    dmgBonus:(state.fangDomain>0?.15:0)+mod(s,'poisonDmg')+(lsSick()?.15:0)+jp.dmg,label:label||`中毒×${+n.toFixed(1)}`});
  if(frac===1) wpPoison();
}
// 立刻結算並清空中毒；方赫的領域內中毒被鎖定，只結算、不清空
function poisonSettle(e){
  if(!poisonN(e)) return false;
  poisonHit(e,'中毒結算'); if(!(state.fangDomain>0)) e.poison=e.poison.filter(p=>p.rot);
  return true;
}
function poisonTick(){
  E().forEach(e=>{ poisonHit(e); lsTangle(e,10); if(e.yxWeed) poisonHit(e,`毒草×${e.yxWeed}`,YX_WEEDK*e.yxWeed); });
  if(state.fangDomain>0) return;                 // 方赫領域：中毒持續回合被鎖定
  enemies.forEach(e=>{ e.poison.forEach(p=>p.t--); e.poison=e.poison.filter(p=>p.t>0); if(!rotN(e)) e.jpUp=0; });
}
// 反傷等直接傷害（不吃防禦）
function rawDamage(src,tgt,amt,label){
  if(!tgt||!tgt.alive) return; amt=Math.round(amt); if(amt<=0) return;
  const dealt=tgt.endless||tgt.edMob?amt:Math.min(tgt.hp,amt);
  if(src.isAlly&&!tgt.isAlly&&src.stats) src.stats.dealt+=dealt; else if(src.isGlow&&!tgt.isAlly) state.glowDealt=(state.glowDealt||0)+dealt;
  if(tgt.endless) endlessHit(tgt,amt); else if(tgt.edMob) edMobHit(tgt,amt); else tgt.hp=Math.max(0,tgt.hp-amt);
  floatText(tgt,amt,'counter'); log(`${src.name} → ${tgt.name}：${amt} [${label}]`);
  if(tgt.hp<=0){ tgt.alive=false; tgt.buffs=[]; tgt.shield=0; log(`✖ ${tgt.name} 倒下了`); }
}
// ---------- 卡爾的幼苗 ----------
const TREE=['種子','初長','發育','小樹','成樹','老樹'];
function treeMods(t){ const s=t.tree||0, k=s>=5?2:1;
  return {cr:(s>=2?.15:s>=1?.05:0)*k, mag:(s>=4?.2:s>=3?.1:0)*k, cd:s>=4?.2:0}; }
function treeGrow(e,n){ if(!e.alive||e.tree==null) return; const o=e.tree; e.tree=Math.min(5,e.tree+n); if(e.tree!==o) floatText(e,'🌱'+TREE[e.tree],'info'); }
// ---------- 減傷／轉移／護盾 ----------
function allyDR(t){
  // 免傷改成相乘：每個來源各自擋下剩餘傷害的一部分（35%、50%、40% → 約 80%），上限 85%
  const st=stoneGuardUp(t)>0;   // 石之基礎期間土木保護 35% → 70%
  const parts=t.buffs.map(b=>b.key==='stShelter'&&st?.7:(b.mods&&b.mods.dr)||0);
  parts.push((t.wmods&&t.wmods.dr)||0, t.wp?wpDyn(t,'dr'):0);
  if(findAlly('berlina')) parts.push(.5);
  if(t.yxGrass>0&&yxIn()) parts.push(YX_DR);   // 雨書欣【百草】
  if(state.furDomain>0) parts.push(.25);
  { const lo=findAlly('lody'); if(lo&&lo.crystal) parts.push(lo.rev*.01); }   // 洛第晶化二：復仇每層全隊免傷 1%
  if(findAlly('napo')&&hasBuff(t,'napoReflect')) parts.push(.2);
  if(t.shield>0&&findAlly('sarah')) parts.push(.2);   // 莎拉諾娃【救援精神】護盾下免傷
  const keep=parts.reduce((k,d)=>d?k*(1-d):k,1);
  return Math.min(.85,1-keep);   // 免傷上限 85%
}
function takeOnBerlina(b,amt){
  let r=amt; if(b.shield>0){ const s=Math.min(b.shield,r); b.shield-=s; r-=s; }
  const hb=b.hp; b.hp=Math.max(0,b.hp-r); b.taken=(b.taken||0)+amt; blRec(b,amt); hpLost(b,hb-b.hp,true,false); floatText(b,'⇢'+amt,'counter'); log(`🫂 柏琳娜【移情】代為承受 ${amt}`);
  if(b.hp<=0&&!yxSave(b)&&!loGhostSave(b)){ b.alive=false; b.buffs=[]; b.shield=0; log(`✖ ${b.name} 倒下了`); allyDown(b); }
}
function furCr(u,k){
  if(!state.furOn||!u.isAlly||!u.shield) return 0;
  const n=Math.floor(u.shield/(100*NUMK));
  return k==='cr'?Math.min(.2,n*.02):Math.min(.35,n*.035);
}
function furShield(f){
  const cap=stat(f,'def')*7, amt=stat(f,'def')*2.5;
  aliveAllies().forEach(a=>{ const add=Math.min(amt,Math.max(0,cap-a.shield)); if(add>0) giveShield(a,add); });
}
function napoReflect(c,passive){
  teamBuff({key:'napoReflect',name:'反傷',turns:2,good:true});
  aliveAllies().filter(isEW).forEach(a=>addBuff(a,{key:'napoEW',name:'土水',turns:2,good:true,mods:{defPct:.25}}));
  if(passive){ log(`🕊 ${c.name}【振奮】被攻擊，自動施放 波波鴿`); floatText(c,'波波鴿','info'); }
}
// ---------- 高斯諾娃 ----------
function gsUpdate(c){
  const cr=c.gsStack*(c.crystal?.06:.04);
  [c,c.bond].forEach(a=>{ if(!a) return; const b=a.buffs.find(x=>x.key==='gsCr');
    if(b) b.mods.critRate=cr; else addBuff(a,{key:'gsCr',name:'相遇',turns:999,good:true,dispellable:false,mods:{critRate:cr}}); });
}
function gsCharm(t){ if(!t.alive) return; t.charm=(t.charm||0)+1;
  if(t.charm>=3){ t.charm=0; t.stun=true; floatText(t,'💫控制','info'); log(`${t.name} 魅惑滿三層，被控制一回合`); } }
// 流變【同頻共振】：gsBack＝換綁定隊友追擊（算追擊，所以高斯諾娃也會跟；次數受 GS_FOLLOW 限制）
function gsBack(c){ const b=c.bond; if(!b||!b.alive||!c.alive||!E().length) return;
  anim(b,'lunge'); dealDamage(b,T(),.8,{type:gsType(c),chase:true,label:'共振'}); chaseEvent(b); return wait(120); }
function gsSyncUp(c){ const max=gsF(c,5)?40:20; if(!gsF(c,2)||c.gsSync>=max) return; c.gsSync++;
  [c,c.bond].forEach(a=>{ if(!a) return; const b=a.buffs.find(x=>x.key==='gsSync'), mods={dmgPct:.005*c.gsSync}; if(b) b.mods=mods; else addBuff(a,{key:'gsSync',name:'共振',turns:9999,good:true,dispellable:false,mods}); }); }
function gsChase(c,label,follow){   // follow＝晶化一：跟著隊友的追擊打，不另外停頓、不給大招點
  if(!c.alive||!E().length) return;
  const el=c.bond?c.bond.elem:'', ew=el==='土'||el==='水', fw=el==='火'||el==='木', ld=el==='光'||el==='暗', strong=c.oath>=6;
  const m=gsTear(c);
  if(!follow){ anim(c,'lunge'); banner(`高斯諾娃・追擊 ${label||'別靠近'}`,CHARS.gauss.color); }
  (ew?E():[T()]).forEach(t=>{ dealDamage(c,t,m,{type:gsType(c),chase:true,forceCrit:strong&&ew,label:label||'別靠近'}); gsCharm(t); });
  c.gsStack=Math.min(12,c.gsStack+1); gsUpdate(c);
  if(c.crystal){ c.gsTear++; if(c.gsEden<200) c.gsEden++;
    aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='gsEden'), mods={[c.gsPhys?'physDmg':'magDmg']:.005*c.gsEden}; if(b) b.mods=mods; else addBuff(a,{key:'gsEden',name:'伊甸園',turns:9999,good:true,dispellable:false,mods}); });
    if(ld&&!follow) addUlt(c,2); }
  else addUlt(c,1+(ld?1:0));
  if(hasBuff(c,'gsVow')&&c.oath<6){ c.oath++;
    if(c.oath===6){ log(`💍 ${c.name} 誓言滿 6 層，強化「不同機緣巧合」`); if(fw) addBuff(c,{key:'gsFire',name:'誓言',turns:999,good:true,dispellable:false,mods:{chaseDmg:.15}}); } }
  chaseEvent(c);
  if(gsF(c,1)&&++c.gsBeat>=(gsF(c,5)?2:3)){ c.gsBeat=0; react(()=>gsBack(c)); }
  if(!c.crystal&&c.ult>=ULT_MAX) react(()=>gsUlt(c));
}
async function gsUlt(c){
  if(!c.alive||c.ult<ultCost(c)||!E().length) return;
  if(!c.gsPool) c.ult-=ultCost(c); log(`★ ${c.name} 大招點滿，自動釋放【${SKILLS.gsUlt.name}】`); banner('高斯諾娃・大招 黑色的眼神使你恐懼',CHARS.gauss.color,true);
  const show=typeof vfxOn==='function'&&vfxOn();
  if(show){
    await playUltCast(c,SKILLS.gsUlt);
    if(!allies.includes(c)||!c.alive||!E().length)return;
  }
  SKILLS.gsUlt.use(c); if(gsF(c,4)) for(let i=0;i<2;i++){ gsChase(c,'別靠近',true); react(()=>gsBack(c)); } hook('onCast',c,SKILLS.gsUlt,true,true);
  render();await wait(show?CHARFX.gauss.ultRecovery:400);
}
// ---------- 塞米菈 ----------
const crack=t=>{ if(t.alive) addBuff(t,{key:'crack',name:'裂痕',turns:2,good:false,mods:{magDefDown:.2}}); };
function semiStore(c,k){ c.stored.push(k); c.light=Math.min(10,c.light+1); floatText(c,`儲存 ${k==='S1'?'距離':'尺標'}`,'info'); }
function semiraFire(c,key,n,storedIndex){
  const sk=key==='S1'?'smS1':'smS2', lv=adjLevel(c,sk), m=adjMult(lv,c); adjUsed(c,lv,true);
  if(key==='S1') dealDamage(c,T(),1.55*(1+.1*n)*m,{type:'magic',storedIndex,storedSkill:key,critRateBonus:.2,label:`儲存・距離 +${n*10}%`});
  else twoTargets().forEach(t=>{ dealDamage(c,t,1.2*m,{type:'magic',storedIndex,storedSkill:key,label:'儲存・尺標'}); crack(t); });
}
const pearlPen=c=>Math.min(.25,Math.floor((c.burn||0)/5)*.05);
// ---------- 回合結束（敵方行動之後） ----------
async function roundEnd(){
  const fieldHad=state.field.lock>0?3:state.field.t2>0?2:0;
  burnTick(); poisonTick();
  const b=findAlly('berlina'); if(b&&(b.taken>0||b.prism>0)){ if(b.crystal){ log(`柏琳娜【移情・晶化】回復 承受傷害×6%＋反射條×4%`); heal(b,b,(b.taken||0)*.06+(b.prism||0)*.04); } else { log(`柏琳娜【移情】回復本回合承受傷害的 5%`); heal(b,b,b.taken*.05); } }
  allies.forEach(a=>{ if(a.id==='berlina') a.taken=0; });
  if(state.furDomain>0&&--state.furDomain===0) log('芙兒的市場領域結束');
  if(state.fangDomain>0&&--state.fangDomain===0){ enemies.forEach(e=>e.poison=e.poison.filter(p=>p.rot)); log('方赫的領域結束，敵人身上的中毒被消耗'); }
  allies.forEach(a=>{ if(a.id==='disco'&&a.nightT>0&&--a.nightT===0) a.night=0; });
  aliveAllies().forEach(a=>{ const f=CHARS[a.id].roundEnd; if(f) f(a); });
  aliveAllies().forEach(a=>{ if(wpHas(a,'end')) react(()=>{ if(E().length) wpRun(a,'end'); }); });
  fieldTick(fieldHad);
  render(); await wait(300); await flush();
}

;
'use strict';
// ====================== 2.3～2.7 新系統 ======================
// ---------- 負面狀態（花窗簾／李末白） ----------
const CHAOS=['poison','burn','shock','pollute','def','critres','stun','seal','stiff','weak'];
function chaosOne(c,e,kind){
  if(!e.alive) return;
  switch(kind){
    case 'poison': addPoison(e,3,1,c,true); break;
    case 'burn': addBurn(e,5,c); break;
    case 'shock': addBuff(e,{key:'shock',name:'觸電4',turns:1,good:false}); break;
    case 'pollute': addBuff(e,{key:'pollute',name:'污染2',turns:1,good:false}); break;
    case 'def': addBuff(e,{key:'chaosDef',name:'破防',turns:1,good:false,mods:{defPct:-.2}}); break;
    case 'critres': addBuff(e,{key:'chaosCr',name:'抗暴↓',turns:1,good:false,mods:{critResDown:.3}}); break;
    case 'stun': e.stun=true; noteDebuff(e); break;
    case 'seal': addBuff(e,{key:'seal',name:'大招封印',turns:1,good:false}); break;
    case 'stiff': addBuff(e,{key:'stiff',name:'僵硬',turns:1,good:false}); break;
    case 'weak': addBuff(e,{key:'chaosWeak',name:'虛弱',turns:1,good:false,mods:{dmgPct:-.15}}); break;
  }
}
const CHAOS_NAME={poison:'中毒',burn:'燃燒',shock:'觸電',pollute:'污染',def:'防禦降低',critres:'抗暴降低',stun:'眩暈',seal:'大招封印',stiff:'僵硬',weak:'攻擊傷害降低'};
function chaosApply(c,e,n){
  if(!e||!e.alive) return;
  const pool=CHAOS.slice(), got=[];
  for(let i=0;i<n&&pool.length;i++){ const k=pool.splice(Math.floor(Math.random()*pool.length),1)[0]; chaosOne(c,e,k); got.push(CHAOS_NAME[k]); }
  if(got.length){ floatText(e,got.join('・'),'info'); log(`🎲 ${e.name} 被賦予：${got.join('、')}`); }
  flowerCheck(e);
}
function debuffKinds(e){
  const s=new Set(e.buffs.filter(b=>!b.good).map(b=>b.key.replace(/\d+$/,'')));
  if(e.burn) s.add('burn'); if(poisonN(e)) s.add('poison'); if(e.stun) s.add('stun');
  s.delete('blind'); return s.size;
}
function flowerCheck(e){
  if(!findAlly('flower')||!e.alive||debuffKinds(e)<=3) return;
  if(!hasBuff(e,'blind')){ floatText(e,'盲目','info'); log(`👁 ${e.name} 負面狀態超過三種，陷入「盲目」`); }
  addBuff(e,{key:'blind',name:'盲目',turns:1,good:false,silent:true,mods:{dmgTaken:.15,defPct:-.15}});
  teamBuff({key:'keyMoment',name:'關鍵',turns:1,good:true,mods:{physDmg:.2,critDmg:.15}});
}
function noteDebuff(e){ state.debuffSeq=(state.debuffSeq||0)+1; hook('onDebuff',e); }
// ---------- 力場（曼蒂） ----------
function fieldStage(){
  const f=state.field; let s=f.lock>0?3:f.t2>0?2:fieldPtStage();
  if(findAlly('mandy')) s=Math.max(1,s);
  return s;
}
// 渡冥歌【輓歌】：每階所需點數 -10，上限不變
// 門檻 30／65／100；渡冥歌在場時每階 -10（20／55／90）
const FIELD_BASE=30;
const fieldNeed=()=>findAlly('duming')?[20,55,90]:[30,65,100];
const fieldPtStage=()=>fieldNeed().filter(n=>state.field.pts>=n).length;
const fieldTxt=()=>`力場 ${state.field.pts}/${fieldCap()}・${['—','I','II','III'][fieldStage()]} 階${state.field.lock>0?`・三階倒數 ${state.field.lock}`:state.field.t2>0?`・二階倒數 ${state.field.t2}`:''}`;
// 渡冥歌【渡河】電波魂：我方爆率 +2%、爆傷 +1%／層
const dmSoul=()=>findAlly('duming')?(state.dmSoul||0):0;
const dmUltOver=u=>findAlly('duming')?Math.min(.2,Math.max(0,rawCr(u)-1)):0;
const fieldEvt=(k,...a)=>aliveAllies().forEach(x=>{ const h=CHARS[x.id][k]; if(h) h(x,...a); });
// 力場上限：基本 100，晶化烏鴉每次降低敵人防禦 +3（最多 +36）
const fieldCap=()=>100+(state.fieldCapBonus||0);
function addField(n){
  const f=state.field; if(n<=0) return;
  const cap=fieldCap(), over=Math.max(0,f.pts+n-cap);
  if(over) fieldEvt('onFieldOverflow',over);
  const st0=fieldStage();
  f.pts=Math.min(cap,f.pts+n);
  aliveAllies().forEach(a=>{ const h=CHARS[a.id].onField; if(h) h(a,n); });
  const ps=fieldPtStage();
  if(!(f.lock>0)&&ps>=3){ f.t2=0; f.lock=2; log('🌀 力場進入三階，持續兩回合'); fieldEvt('onFieldLock'); }
  else if(!(f.lock>0)&&!(f.t2>0)&&ps===2){ f.t2=3; log('🌀 力場進入二階：三回合內沒有升到三階會退回一階'); }
  const st1=fieldStage(); if(st1>st0) fieldEvt('onStageUp',st1);
}
// 回合結束的倒數；had＝這回合結束前就在倒數的階數（回合結束時才升階的，從下回合開始倒數）
function fieldTick(had){
  const f=state.field;
  if(had===3&&f.lock>0) f.lock--; else if(had===2&&f.t2>0) f.t2--; else return;
  if(f.lock>0||f.t2>0) return;
  fieldBack(had);
}
function fieldBack(had){ const f=state.field;
  f.lock=0; f.t2=0; f.pts=FIELD_BASE;
  log(`🌀 力場${had===3?'三階結束':'沒有升到三階'}，退回一階並保留 ${FIELD_BASE} 點`); fieldEvt('onFieldReset',had);
}
// ---------- 爆率／爆傷的全隊加成 ----------
function teamCr(u){
  let v=0;
  const mk=findAlly('mick'); if(mk) v+=[0,.35,.45,.55][mickLv()];
  v+=dmSoul()*.02;
  v+=state.sarahCr||0;
  const mb=findAlly('mibai'); if(mb&&mb.atmo>=20) v+=.35;
  return v;
}
function rawCr(u){ return u.critRate+mod(u,'critRate')+(u.permCritRate||0)+furCr(u,'cr')+(u.isAlly?teamCr(u)+ussiShare('cr')+hollowCrit(u)+belleGem():0); }
const overflowOn=u=>u.isAlly&&(hasBuff(u,'overflow')||hollowCrit(u)>0||(findAlly('mick')&&mickLv()>0));
// ---------- 損失血量（燒血隊） ----------
const mickLv=()=>{ const t=state.lostTotal||0; return t>=50000*HPK?3:t>=30000*HPK?2:t>=10000*HPK?1:0; };
function hpLost(c,n,byEnemy,active){
  if(n<=0) return;
  c.lostThisTurn=(c.lostThisTurn||0)+n;   // 和自己的最大生命比，用實際數字
  wpRun(c,'lost',n); yxLow(c);   // 雨書欣【百草】低於 40% 立刻治療
  n/=c.hpGrow||1;                         // 累積失血的門檻是照 1 級血量訂的，練等後換算回去，觸發速度才不變
  state.lostTotal=(state.lostTotal||0)+n; state.lostTurn=(state.lostTurn||0)+n;
  if(active) state.burnTotal=(state.burnTotal||0)+n;
  aliveAllies().forEach(a=>{ const f=CHARS[a.id].onTeamHpLoss; if(f) f(a,c,n,byEnemy,active); });
}
function recalcHp(a){
  if(!a.baseMaxHp) return;
  const k=1+(state.teamHpPct||0)+(state.dbHpPct||0)+(a.hpPct||0)+mod(a,'hpPct');
  const nm=Math.round(a.baseMaxHp*k);
  if(nm>a.maxHp&&a.alive) a.hp+=nm-a.maxHp;
  a.maxHp=nm; a.hp=Math.min(a.hp,a.maxHp);
}
const recalcAllHp=()=>allies.forEach(recalcHp);
// 隊友倒下時（羅麗塔的鬼魂在倒下之前就先擋住，見 js/chars/lolita.js 的 loGhostSave）
function allyDown(t){
  return !!wpSave(t);   // 武器【陰陽鬼牌】
}
// ---------- 餘暉（梅蘭妮／晶化白沫） ----------
const glowOn=()=>allies.some(a=>a.id==='melanie'||a.id==='horace'||a.id==='cotton'||a.id==='egret'||a.id==='agnes'||(a.id==='baimo'&&a.crystal));
function glowCap(){ let cap=10; if(allies.some(a=>a.id==='melanie'&&hasBuff(a,'redeem'))) cap*=2; if(findAlly('horace')) cap+=5; if(findAlly('cotton')) cap+=5; cap+=state.glowCapBonus||0; return (findAlly('egret')?Math.max(40,cap):cap)+(agFeast()?10:0); }   // 照鷺鷥【聚光成羽】上限變為 40；堀萊斯【保障機制】在場上限 +5
function addGlow(n,from){
  if(!glowOn()||n<=0) return;
  const before=state.glow; state.glow=Math.min(glowCap(),state.glow+n); agStore(n-(state.glow-before),'餘暉溢出');
  if(state.glow>before&&from) floatText(from,`餘暉 +${state.glow-before}`,'info');
  horaceDice(); agLight();
}
async function glowFire(){
  const n=state.glow; if(!glowOn()||n<=0||!E().length) return;
  const mel=findAlly('melanie'), bm=allies.find(a=>a.id==='baimo'&&a.crystal&&a.alive), ho=findAlly('horace'), hoUlt=ho&&hasBuff(ho,'hrUlt');
  const live=aliveAllies(); if(!live.length) return;
  const eg=findAlly('egret'), aims=[mel&&hasBuff(mel,'aim')&&stat(mel,'atk'), eg&&eg.egAim===state.turn&&stat(eg,'atk')].filter(Boolean);   // 目標／照影：改用本人的攻擊力，兩個都有就取高的
  const base=aims.length?Math.max(...aims):live.reduce((s,a)=>s+stat(a,'atk'),0)/live.length;
  const src={name:'餘暉',isGlow:true,isAlly:false,alive:true,atk:base,critRate:0,critDmg:hoUlt?stat(ho,'critDmg'):0,buffs:[],shield:0};
  let bonus=0, pen=0;
  if(bm){ bonus+=Math.min(.2,(bm.towerTurn||0)*.05)+.25*stat(bm,'critRate'); pen+=bm.glowPen||0; }
  if(ho&&state.hrBack===state.turn) bonus+=.15;   // 堀萊斯【控制棋】後方隊友放技能
  const redeem=mel&&hasBuff(mel,'redeem');
  log(`✨ 餘暉 ${n} 點發射`); banner(`餘暉 ×${n}`,'#fde68a');
  let shots=0, left=n;
  const grow=i=>1+(redeem?.02*i:0)+(hoUlt?.01*i:0), pierce=i=>ho&&(i+1)%3===0;
  // 照鷺鷥【聚光成羽】：一道光羽視為 10 發，每發遞增與第 3 發穿透取 10 發的平均
  if(eg){
    const need=egNeed(eg), count=Math.min(egMax(eg),Math.floor(n/need)), sets=egSplit(count,need);
    for(let k=0;k<count&&E().length&&eg.alive;k++){
      const idx=Array.from({length:EG_SHOTS},(_,j)=>shots+j), avg=f=>idx.reduce((s,j)=>s+f(j),0)/EG_SHOTS;
      const kinds=Object.keys(sets[k]), reso=kinds.find(e=>sets[k][e]>=egReso())||null, foes=E().slice();
      const up=bonus+(reso?agFeast()?.5:.3:0)+(egWinter(eg)?.1*kinds.length:0);
      log(`🪶 ${eg.name}【聚光成羽】第 ${k+1}/${count} 道光羽${kinds.length?`（${kinds.map(e=>e+sets[k][e]).join(' ')}）`:''}${reso?`・${reso}屬性共鳴`:''}`);
      if(typeof vfxOn==='function'&&vfxOn()) CHARFX.egret?.feather?.(eg,foes,{index:k,total:count,elems:kinds,resonance:reso});
      foes.forEach(t=>{ const bal=hasBuff(t,'balance'), path=hasBuff(t,'agPath');
        const r=dealDamage(eg,t,8.5*avg(grow),{base,glow:true,elem:reso,critRateBonus:hoUlt?.25:0,critDmgBonus:(hoUlt?Math.max(0,stat(ho,'critDmg')-stat(eg,'critDmg')):0)+(path?.4:0),pen:pen+avg(i=>pierce(i)?.5:0)+(path?.3:0),dmgBonus:up,label:reso?`光羽・${reso}共鳴`:'光羽'});
        if(bal&&r.dmg) E().filter(o=>o!==t&&hasBuff(o,'balance')).forEach(o=>rawDamage(eg,o,r.dmg*.65,'餘暉均衡')); });
      eg.feathers=(eg.feathers||0)+1; shots+=EG_SHOTS; left-=need;
      const ag=agOn();
      if(ag&&++ag.agFe%4===0&&E().length){ log(`🏮 ${ag.name}【引羽】追加一道殘羽`); if(typeof vfxOn==='function'&&vfxOn()) CHARFX.agnes?.remnant?.(ag,eg,E().slice());
        E().forEach(t=>{ const path=hasBuff(t,'agPath'); dealDamage(eg,t,4.25,{base,glow:true,pen:pen+(path?.3:0),critDmgBonus:path?.4:0,dmgBonus:bonus,label:'殘羽'}); }); }
      render(); await wait(450);
    }
  }
  for(let i=shots,z=shots+left;i<z&&E().length;i++){
    let t=(redeem&&state.glowLock&&state.glowLock.alive)?state.glowLock:pick(E());
    const third=pierce(i);   // 堀萊斯【不會隨機的骰子】第 3 的倍數發穿透 +50%
    const r=dealDamage(src,t,.95*grow(i),{noCrit:!hoUlt,critRateBonus:hoUlt?.25:0,critDmgBonus:hasBuff(t,'agPath')?.4:0,pen:pen+(third?.5:0)+(hasBuff(t,'agPath')?.3:0),dmgBonus:bonus,label:third?'餘暉・穿透':'餘暉'});
    shots++;
    if(hasBuff(t,'balance')&&r.dmg) E().filter(o=>o!==t&&hasBuff(o,'balance')).forEach(o=>rawDamage(src,o,r.dmg*.65,'餘暉均衡'));
    if(i%3===2){ render(); await wait(160); }
  }
  const agc=agOn(); if(agc) agc.agElem=agTop()||agc.agElem;
  state.glowDye={};
  state.glow=mel&&hasBuff(mel,'shine')?Math.floor(n*.15):0;
  if(ho){ const back=Math.ceil(n*.1); state.glow=Math.min(glowCap(),state.glow+back); log(`🎲 ${ho.name}【保障機制】餘暉清空，返還 ${back} 點`); }
  agStore(Math.round(n*.2),'留住餘暉');
  if(mel) mel.glowShots=(mel.glowShots||0)+shots;
  render(); await wait(300);
  if(eg) await flush();   // 光羽會觸發隊友的「造成傷害時」效果
}
// ---------- 角色專用 ----------
function mandyHit(c,t,label){
  if(!t||!t.alive) t=T(); if(!t) return;
  dealDamage(c,t,1.75,{type:'magic',dmgBonus:[0,.2,.4,.6][fieldStage()],label:label||''}); addField(10);
}
const limoNeed=c=>hasBuff(c,'limoRealm')&&c.realm==='green'?3:4;
const limoPen=c=>c.tian*.03;
function limoChase(c,e){
  react(()=>{ if(!c.alive||!E().length) return; const t=e&&e.alive?e:T();
    log(`🥋 ${c.name}【東河西山】追擊 古來武術`); anim(c,'lunge'); banner('李末白・追擊 古來武術',CHARS.limobai.color);
    dealDamage(c,t,1.85,{chase:true,pen:limoPen(c),dmgBonus:c.wuBonus,label:'古來武術'});
    chaosApply(c,t,1); chaseEvent(c); });
}
function mibaiAtmo(c,n,quiet){
  const before=c.atmo; c.atmo+=n; if(!quiet) floatText(c,`氣氛 +${n}`,'info');
  [10,20,30].forEach(th=>{ if(before<th&&c.atmo>=th) log(`🎨 ${c.name}【藝術氣氛】達到 ${th} 層：${th===10?'全體增傷 15%':th===20?'全體爆率 +35%':'每回合 +1 行動格、可連續行動三次'}`); });
}
const kindle=c=>(c.kindle||0)+E().reduce((s,e)=>s+(e.burn||0),0);
// 救援精神：攻擊時救護之心 N 層 → N 層曙光，每層全隊爆擊率 +7%（上限 49%，整場有效）
function sarahHeart(c){ const n=c.heart; if(!n) return; c.heart=0; state.sarahCr=Math.min(.49,(state.sarahCr||0)+.07*n); log(`${c.name}【救援精神】消耗 ${n} 層救護之心 → ${n} 層曙光：全隊爆擊率 +${Math.round(state.sarahCr*100)}%`); }
const maxActs=c=>{ const m=findAlly('mibai'); let b=m&&m.atmo>=30?3:MAX_ACTIONS; if(c&&c.id==='stone'&&c.rushOn||yxDetox()) b=Math.max(b,3); return c&&hasBuff(c,'soHeat')?Math.max(b,3):b; };   // 米白氛圍≥30 全隊 3 次；索斯熱烈自身 3；雨書欣解毒全隊 3 次

;
'use strict';
// ====================== 晶化系統（2.5～2.7） ======================
const crystalOn=new Set();
// 有兩套晶化的角色（CRYSTALS[id].alt）：目前選第幾套
const crystalAlt=new Set();
const crysSet=id=>crystalOn.has(id)?(CRYSTALS[id]&&CRYSTALS[id].alt&&crystalAlt.has(id)?2:1):0;
const crysInfo=id=>crysSet(id)===2?CRYSTALS[id].alt:CRYSTALS[id];
const shapeOn={};
const SHAPES={
  stone:{ name:'地基塑造', ver:'4.2限定', levels:[
    '塑造一：地脈最高等級變成 50，在 50 大招反擊次數為 8。並且在地脈達到 30 層時，自身獲得「趕工」，可以連續三次行動。',
    '塑造二：工序倍率提升為 35%。交付程序倍率提高為 250%。',
    '塑造三：替代工程倍率提升為 300%。工程期間增加倍率提高為 50%。',
    '塑造四：沙盤推演提升為 交付×30%，最少有 60%。土木保護新增效果：我方處於該效果下反擊穿透 +10%。',
    '塑造五：工程建構提升為持續三回合。自身大招傷害增益 +24%。'
  ]},
  beryl:{ name:'璀璨切面', ver:'3.2限定', levels:[
    '塑造一：水晶掌控所需的累積薪火 20 → 15。新增「豪擲」：一回合內消耗 4 枚以上貨幣時，回合結束免費釋放一次水晶掌控（不消耗貨幣）。',
    '塑造二：水晶掌控基礎倍率 205% → 250%；每消耗一枚貨幣的永久倍率 +3% → +4%（上限仍 65 層）。',
    '塑造三：免費的 倍率 235% → 300%、燃燒 8 → 12 層；來財與超出預算的貨幣 3 → 4 枚。',
    '塑造四：每層薪火的追擊傷害 +1.4% → +2%；水晶重亮低／中／高 10／30／50 → 20／40／60 層。',
    '塑造五：水晶流行雨倍率 350% → 450%，消耗薪火 60% → 40%；施放後的貨幣 5 → 8 枚。'
  ]},
  // 流變（flux）：開晶化時，同一級塑造改用這組效果
  wenfu:{ name:'第一夜的酒', ver:'1.0', levels:[
    '塑造一：品嚐上限 7 → 12 層，每層傷害 +5% → +8%（防禦仍是 +5%）。',
    '塑造二：血紅水、水化箭倍率 185% → 280%。',
    '塑造三：受到傷害時的回復 6% → 10%；生命低於 50% 時，技能與大招穿透再 +20%。',
    '塑造四：品嚐滿層後，每失去一次生命獲得 1 點大招點（每回合最多 2 點）。',
    '塑造五：大招倍率 415% → 650%；品嚐滿層時，大招爆傷 +50%。'
  ], flux:{ name:'酒已成血', levels:[
    `流變一：一杯之夢 I／II／III 階所需的燒血量減少 25%（${20000*HPK}／${50000*HPK}／${80000*HPK} → ${15000*HPK}／${37500*HPK}／${60000*HPK}）。`,
    '流變二：血紅水、水化箭倍率 185% → 280%；一杯之夢 I／II／III 階時再 +20／40／60%。',
    '流變三：受到傷害時的回復 15% → 20%；自動大招的生命門檻 30% → 15%。',
    '流變四：品嚐回歸——每失去一次生命獲得一層品嚐，每層傷害 +4%，最多 12 層。',
    '流變五：一杯之夢 I／II／III 階的大招倍率加成 +75／150／300% → +100／200／400%。'
  ]}},
  // 只有流變、沒有塑造：關著晶化時不生效（文字在 js/data/text22.js）
  gauss:{ name:'同頻共振', ver:'3.9', fluxOnly:true, levels:[] },
  mitalan:{ name:'巴黎夢遊', ver:'3.9', fluxOnly:true, levels:[] }
};
// 目前生效的那一組：有流變且開了晶化就用流變
const shapeSet=id=>{ const s=SHAPES[id]; return s&&s.flux&&crystalOn.has(id)?{...s.flux,isFlux:true}:s&&s.fluxOnly?{...s,isFlux:true}:s; };
function shapeLv(id){ return Math.max(0,Math.min((SHAPES[id]?.levels.length||0), Number(shapeOn[id])||0)); }
const stoneShapeOf=id=>shapeLv(id);   // 每個有 SHAPES 的角色都適用（battle.js 帶入 c.shape）
try{ const s=JSON.parse(localStorage.getItem('w3022.shape')||'{}'); if(s&&typeof s==='object') Object.keys(s).forEach(k=>{ if(SHAPES[k]) shapeOn[k]=Math.max(0,Math.min(SHAPES[k].levels.length, Number(s[k])||0)); }); }catch(e){}
const CRYSTALS={
  wenfu:{ name:'將過去如血吞下', ver:'2.5', lines:[
    `晶化一：天賦1 改寫——我方全體累積燒血量達 ${20000*HPK}／${50000*HPK}／${80000*HPK} 時，一杯之夢進入 I／II／III 階（設計稿為 20000／50000／80000，依本作血量換算；取代原本的品嚐）。`,
    '晶化二：一杯之夢 1／2／3 階時，生命值 +50／70／100%，大招倍率 +75／150／300%。',
    '晶化三：入場生命 +50%（取代 +20%），入場時損失一半生命；受到傷害回復最大生命 15%。當回合損失超過自身生命 25% 時獲得兩點大招。大招點滿且生命高於 30% 時，扣除當前 10% 生命自動釋放大招。',
    '晶化四：一杯之夢 1／2／3 階時，每 1000 點生命提供 25／50／75 攻擊力；技能1、2 的燒血量翻倍。' ] },
  baimo:{ name:'象牙塔之上', ver:'2.5', lines:[
    '晶化一：獲得餘暉系統——我方回合結束時，每一點餘暉打一次 攻擊×95%（2.6 修正）。',
    '晶化二：每消耗一顆象牙塔，當回合餘暉傷害 +5%（最多 20%）並轉換成一點餘暉；餘暉發射時再附加 白沫爆率×25% 的傷害。',
    '晶化三：技能1 立即獲得兩點餘暉，並讓我方獲得餘暉協助：每名存活隊友提供餘暉穿透 10%。技能2 使本回合餘暉上限 +10，且每回合第一次施放不佔行動格。',
    '晶化四：大招給敵人兩回合「餘暉均衡」：餘暉打到這些敵人時，複製 65% 傷害給其他也有餘暉均衡的敵人（2.6 修正）。' ] },
  marin:{ name:'不對稱攻擊', ver:'2.6', lines:[
    '晶化一：反應紀錄改為每次進入反擊疊一層決心，每層 +10% 反擊傷害（共 50%），由我方全體共享。',
    '晶化二：協同合作全體共享，每次大招提供的大招增傷改為 3%，上限 33%。',
    '晶化三：反射動作免傷提高到 40%，反擊預備延長為三回合；反擊後再獲得一點大招能量。',
    '晶化四：大招倍率改為 攻擊×425% 物理傷害，敵人只剩一名時改為 +175%。' ],
    alt:{ name:'雨中回聲', ver:'3.8', lines:[
      '晶化一：反應紀錄改寫——我方每反擊一次疊一層決心（一次範圍反擊算一次），每層使我方全體反擊傷害 +4%、反擊爆率 +1.5%、反擊爆傷 +2%，永久，上限 40 層（+160%／+60%／+80%）。',
      '晶化二：協同合作全體共享，每次大招使我方大招傷害 +3%，上限 33%。我方每反擊 4 次觸發一次「回聲」，以 60% 的傷害重現那次反擊（回聲不算反擊）。',
      '晶化三：反射動作持續三回合：每回合第一次被攻擊時反擊釋放大招（獲得兩點大招能量），之後兩次被攻擊改為全體反擊 攻擊×160% 物理傷害；期間全隊免傷 25%。弱點攻擊使目標受到的反擊傷害 +30%，持續兩回合。',
      '晶化四：大招倍率 攻擊×425% 物理傷害（敵人只剩一名時 +175%），並獲得三回合增益——我方全體反擊爆傷 +40%，且每反擊 2 次就觸發回聲。' ] } },
  lody:{ name:'寸土不讓', ver:'3.8', lines:[
    '晶化一：蓄勢待發改為我方任何人被攻擊都疊層，每層 +2% 反擊傷害、+1% 防禦（上限 50 層）。',
    '晶化二：隊友反擊也會疊加復仇；每層復仇使我方全體免傷 +1%、反擊傷害 +3%（最多 20%／60%）。',
    '晶化三：第二刀鋒倍率 95% → 140%，每回合第一次施放不佔行動格，每次反擊為血量最低的隊友回復 攻擊×40% 生命。敵人整回合沒有攻擊時，回合結束自動反擊一次。',
    '晶化四：大招倍率 350% → 500%，再現 3 → 5 次；隊友反擊時，洛第也會消耗一次再現跟著反擊。' ] },
  ussi:{ name:'穿梭之餘', ver:'2.7', lines:[
    '晶化一：結構性文法數值翻倍（每層 8% 爆率、16% 爆傷）但只能疊五層，且由我方全體共享；疊滿五層時，我方全體釋放大招不佔行動格。',
    '晶化二：我方全體可以額外儲存四點大招點數（最多 8 點），創作靈感的大招增傷改為我方全體共享。',
    '晶化三：技能與大招打中敵人時給予一層「提煉」，並獲得一點大招點數。',
    '晶化四：開局釋放一次大招，且大招不佔行動格。我方全體的大招花費點數 -2。' ] },
  marugu:{ name:'決裁', ver:'2.7', lines:[
    '晶化一：每回合獲得兩顆強化子彈；落花槍法本身的爆傷加成改為 35%。',
    '晶化二：落花槍法改為三段彈夾，依裝填的強化子彈數（0／1／2 顆）倍率為 200／235／270%。',
    '晶化三：先發制人改為——每回合第一次施放落花槍法時，自動裝填一顆強化子彈（不再自動開槍）。',
    '晶化四：大招倍率提高到 700%，每回合再自動為落花槍法裝填一顆子彈（與晶化三可疊加）。' ] },
  dobalina:{ name:'月黑風高', ver:'2.7', lines:[
    '晶化一：入場我方生命 +15%（取代自身 +15%），入場獲得四點大招點數；開啟「死血容器」（顯示在隊伍左方）：我方每失去 1 點生命 +1 點死血。',
    `晶化二：天賦2 改寫（不再計算咬牙）：每回合結束時，死血每滿 ${1000*HPK} 點消耗一次，每消耗 1 點死血我方大招傷害 +0.0005%（設計稿數值，依本作血量換算），最多 45%。`,
    `晶化三：技能1、2 改寫消耗：我方全體失去當前 15% 生命，並消耗 ${1000*HPK} 死血回復我方「消耗量×5」的生命。`,
    `晶化四：大招改為我方失去當前 35% 生命，防禦 +70%、攻擊 +40%；期間每回合注入 ${500*HPK} 死血、自身大招點 +1，隊友行動時消耗 ${200*HPK} 死血讓自身爆傷 +1%（最多 15%）。` ] },
  mitalan:{ name:'再續巴黎火花', ver:'3.0', lines:[
    '晶化一：天賦1 改寫——巴黎之夢的追擊倍率變成 220%，有額外築夢時倍率提高到 270%。',
    '晶化二：每累積一層寫實夢境，觸發一次天賦1（巴黎之夢追擊）；寫實夢境每層倍率加成改為 +20%（最多 60%）。',
    '晶化三：技能1 雲中之物造成的傷害倍率統一變成 220%（本體與追擊）。',
    '晶化四：大招期間爆率與爆傷 +25%；技能2 強化時（不睡覺）獲得的築夢從 5 層變成 9 層。' ] },
  michiko:{ name:'彼岸等待', ver:'2.2', lines:[
    '晶化一：不再能正常釋放卡牌，變成能量卡機制。天賦1 改寫——每打出一次能量卡，美智子獲得一次調節（持續兩回合，重新獲得時疊一階並刷新回合）。以調節一／二／三／四／五施放技能時，技能增傷 20／40／60／80／100%；倍率調節一為原倍率，調節二 ×1.15，之後每高一階再 +0.15。',
    '晶化二：天賦2 改寫——每次釋放完大招解鎖調節六／七；以超過調節四的狀態施放技能時，自己的能量卡獲得一次升點（1～2 點，每回合一次，下回合發牌時生效）。',
    '晶化三：技能1 改成消耗 2 點能量，不再給下回合調節進化；改為本回合行動中我方每消耗一次能量，下一次技能倍率 +20%（回合結束清空）。技能2 美人看破改成消耗 1 點能量，並成為「一卡」（每回合只放一次）；物理增傷 +60%，調節二起提供的穿透 +30%。',
    '晶化四：大招改成累積消耗 12 點能量即可釋放，不再提供調節。釋放後先進入「彼岸」狀態，回合結束才真正打出大招；期間我方每消耗 1 點能量，大招倍率 +20%。' ] },
  berlina:{ name:'七彩虹稜鏡', ver:'1.6', lines:[
    '晶化一：天賦1 強化——入場生命上限 +100%（取代 +50%）。獲得「反射條」（上限＝柏琳娜生命上限×2），記錄柏琳娜承受的敵方傷害；每回合結束反傷 反射條×30%。',
    '晶化二：天賦2 改寫——回合結束回復 本回合承受傷害×6%＋反射條×4%；依反射條比例給我方全體爆擊率與爆擊傷害，最多 +60%。',
    '晶化三：技能1 被回復的人攻擊 +12%；技能2 我方全體獲得 20% 免傷。',
    '晶化四：大招改為 柏琳娜生命值×20%＋反射條×30% 的魔法傷害（必定爆擊）。' ] },
  tephe:{ name:'戲劇性燃燒', ver:'1.7', lines:[
    '晶化一：入場獲得 50 層薪火，自身變成薪火角色（我方每疊一層燃燒，泰普荷獲得一層薪火，上限 80，每多一名薪火角色 +20）。天賦1 強化——敵人燃燒達到 30 層進入「火熱」時，物理傷害 +35%，薪火效率 +25%。自身釋放大招不佔行動格。',
    '晶化二：天賦2 改寫——泰普荷的薪火大於 30／50／70 時，我方全體攻擊 +15／25／35%，泰普荷自身再 +500／1000／2000 攻擊力。超過上限的薪火最多額外儲存 40 層，釋放大招後一口氣返回。',
    '晶化三：技能1 改為群體攻擊，給予 5 層燃燒（火熱時 10 層），打到的敵人物理防禦 -25%（兩回合）。技能2 再讓自身薪火效率 +10%（永久），超火焰期間我方爆率 +20%、爆傷 +35%。',
    '晶化四：大招改寫——立刻消耗一半薪火，造成 消耗薪火（最多 70）×35% 攻擊力的全體物理傷害，之後全體敵人 +10 層燃燒。' ] },
  lindsay:{ name:'瘋狂狂歡', ver:'3.6', lines:[
    '晶化一：天賦1 新增——林賽每次攻擊帶有中毒的敵人，疊加一層「纏繞」（最多 10 層，不會消失）。回合結束時每層纏繞額外結算 5% 中毒，並消耗結算掉的中毒。',
    '晶化二：天賦2 新增——纏繞結算不再消耗中毒；林賽賦予敵人中毒時獲得「百病纏身」，我方中毒結算 +15%，持續一回合。我方回合結束時自動釋放一次技能1，並獲得一點大招點。',
    '晶化三：技能1 新增——施放時立刻觸發目標身上最多 6 層纏繞（自動釋放的技能1 也算）。',
    '晶化四：大招結算中毒時，額外再觸發一次全部纏繞。' ] },
  crow:{ name:'如雷轟鳴', ver:'2.8', lines:[
    '晶化一：靈光格增加成 16 格；力場二／三階時，每回合結束消耗的靈光變成二／三格（放出二／三道閃電）。',
    '晶化二：每次成功降低敵人防禦（疊負荷），我方力場點數上限 +3（最多 +36），並提高我方大招傷害 3%（最多 36%）。',
    '晶化三：技能1 再獲得兩格靈光；閃電打中帶標記的敵人時為我方注入兩點力場。我方攻擊力 +5%，力場一／二／三階時變成 10／15／20%。技能2 改寫：注入六格靈光，兩回合內我方每注入一次力場點數獲得一格靈光。',
    '晶化四：大招改為每回合不獲得靈光，而是預備雷電並消耗靈光放出閃電；期間每道閃電讓自身雷電傷害 +5%（最多 50%），且雷電吃得到技能／大招威力。力場一／二／三階時閃電穿透 12／24／36%。' ] },
};
const wfNeed=c=>[20000,50000,80000].map(n=>n*HPK*(wfF(c,1)?.75:1));   // 流變一：門檻 -25%
const wfStage=c=>{ const t=state.burnTotal||0, n=wfNeed(c); return t>=n[2]?3:t>=n[1]?2:t>=n[0]?1:0; };
function wenfuCrys(c){
  if(!c.crystal) return;
  const st=wfStage(c); if(st!==c.wfSt){ c.wfSt=st; if(st) log(`🍷 ${c.name}【一杯之夢】進入 ${['','I','II','III'][st]} 階`); }
  c.hpPct=[0,.5,.7,1][st]; recalcHp(c);
  c.flatAtk=Math.floor(c.maxHp/1000)*[0,25,50,75][st];
}
function wenfuAuto(c){
  if(!c.crystal||c.autoUlt||!c.alive||c.ult<ultCost(c)||c.hp<=c.maxHp*(wfF(c,3)?.15:.3)||!E().length) return;
  c.autoUlt=true;
  react(async()=>{
    const acting=state.acting, key=c.castKey;
    try{
      if(!c.alive||c.ult<ultCost(c)||c.hp<=c.maxHp*(wfF(c,3)?.15:.3)||!E().length) return;
      log(`🍷 ${c.name}【孤獨之夢・晶化】扣除 10% 生命，自動釋放大招`);
      state.acting=c; c.castKey='wUlt'; render();
      for(const a of aliveAllies()) await CHARS[a.id].beforeUlt?.(a,c); if(!E().length) return;   // 高斯諾娃晶化
      await playUltCast(c,SKILLS.wUlt);
      burnHp(c,.1); c.ult-=ultCost(c);
      c.casting='ult'; SKILLS.wUlt.use(c); c.casting=null;
      hook('onCast',c,SKILLS.wUlt,true,true);
      render(); await wait(CHARFX.wenfu.ultRecovery||480);
    }finally{
      c.autoUlt=false; c.casting=null; c.castKey=key; state.acting=acting;
    }
  });
}

;
'use strict';
// ====================== 站位、位移與核石（3.0 海納起） ======================
// 隊上有位移角色（CHARS[id].shifter）才啟用。state.line：站位 → 角色 id，0＝最前（靠近敵人）；一開始照編隊順序
// state.cores：四個位置腳下的核石數。隊友換到新位置就拾取，原地重新生成 1 顆
const shiftOn=()=>!!(state.line&&state.line.length===allies.length&&allies.every(a=>state.line.includes(a.id)));
const lineIdx=a=>shiftOn()?state.line.indexOf(a.id):allies.indexOf(a);
// 海納的核石就是大招資源，直接存在 ult（CHARS.coreUlt：不吃大招點）；其他人存在 core
const coreOf=a=>CHARS[a.id].coreUlt?a.ult:(a.core||0);
function addCore(a,n){ if(!a.alive||!n) return; if(CHARS[a.id].coreUlt) a.ult=clamp(a.ult+n,0,ultCap(a)); else a.core=(a.core||0)+n; floatText(a,`核石 ${n>0?'+':''}${n}`,'info'); }
function shiftInit(){ state.line=null; state.hnFrom=state.hnTo=0; if(allies.some(a=>CHARS[a.id].shifter)){ state.line=allies.map(a=>a.id); state.cores=allies.map(()=>1); state.bolts=allies.map(()=>0); } }
// 換成新的站位；回傳實際換了位置的存活隊友
function shiftTo(line){
  const old=state.line, moved=allies.filter(a=>a.alive&&old.indexOf(a.id)!==line.indexOf(a.id)); state.line=line;
  if(!moved.length) return moved;
  log(`🔀 位移：${line.map(id=>CHARS[id].name).join('｜')}（左邊是最前）`);
  const bonus=allies.some(a=>a.alive&&hasBuff(a,'hnUlt'))?1:0;
  moved.forEach(a=>{ const i=line.indexOf(a.id), n=state.cores[i]+bonus, bolt=state.bolts[i]; state.cores[i]=1; state.bolts[i]=0; addCore(a,n);
    // 閃電石（茉莉花）：技能傷害 +35%，雷霆換位期間 +50%
    if(bolt){ wpStack(a,'boltPick','閃電石',2,{skillDmg:allies.some(u=>u.alive&&hasBuff(u,'jsUlt'))?.5:.35}); floatText(a,'⚡閃電石','info'); }
    addBuff(a,{key:'corePick',name:'核石',turns:1,good:true,mods:{atkPct:.5}}); });
  aliveAllies().forEach(a=>{ const f=CHARS[a.id].onShift; if(f) f(a,moved); });
  return moved;
}
// d>0 向前、d<0 向後；走到底就停
function shiftMove(a,d){
  if(!shiftOn()) return []; const l=state.line.slice(), i=l.indexOf(a.id), j=clamp(i-d,0,l.length-1); l.splice(i,1); l.splice(j,0,a.id); return shiftTo(l);
}
const shiftAP=()=>state.hnFrom&&state.turn>=state.hnFrom&&state.turn<=state.hnTo?1:0;   // 【絕對機率】行動格 +1

;
'use strict';
// ====================== 能量與能量卡（2.9 芬妮起，全隊共用） ======================
// state.en：全隊共用的能量；enPlayed／enUsed：本回合打出／使用的點數
// 每名能量角色（CHARS[id].energyCard）每回合提供兩張 1～4 點能量卡，放進全隊共用的牌區：打出花 1 行動格，不算任何角色的技能次數
const enChars=()=>aliveAllies().filter(a=>CHARS[a.id].energyCard||a.energyCard);   // a.energyCard：晶化後才變成能量角色（美智子）
const fnEnergyChars=()=>Math.max(1,enChars().length);   // 「能量卡角色」人數
const fnCardVal=c=>1+Math.floor(Math.random()*4)+(hasBuff(c,'fnSync')?1:0);   // 1～4 點；協調中 +1
function enInit(){ Object.assign(state,{en:0,enPlayed:0,enUsed:0,enDealt:0,enUsedAll:0}); }
// 回合開始發牌：由第一個輪到的能量角色觸發，一回合一次
function enDeal(){
  if(state.enDealt===state.turn) return; state.enDealt=state.turn; state.enPlayed=0; state.enUsed=0;
  const cs=enChars(); cs.forEach(c=>{ c.cards=[fnCardVal(c),fnCardVal(c)]; c.cardUsed=[false,false]; });
  const f=findAlly('fanny'), sum=()=>cs.reduce((s,c)=>s+c.cards[0]+c.cards[1],0);
  if(f&&sum()<cs.length*3){   // 芬妮【以水重塑】：改寫點數最低的一張
    const [c,i]=cs.flatMap(c=>[[c,0],[c,1]]).sort((a,b)=>a[0].cards[a[1]]-b[0].cards[b[1]])[0];
    c.cards[i]=2+Math.floor(Math.random()*3)+(hasBuff(f,'fnSync')?1:0); log(`💧 ${f.name}【以水重塑】改寫能量卡為 ${c.cards[i]} 點`); }
  cs.forEach(c=>{ if(!c.cardUp) return; const i=c.cards[0]<=c.cards[1]?0:1; c.cards[i]+=c.cardUp; log(`💧 ${c.name} 的能量卡升點 +${c.cardUp}（${c.cards[i]} 點）`); c.cardUp=0; });   // 美智子晶化二
  log(`💧 全隊能量卡：${cs.map(c=>c.cards.join('、')).join('、')} 點`);
}
function enPlay(c,i){
  const v=c.cards[i]; c.cardUsed[i]=true; state.en+=v; state.enPlayed+=v;
  floatText(c,`能量 +${v}`,'info'); log(`💧 打出 ${v} 點能量卡（全隊能量 ${state.en}）`); hook('onEnergyGain',c,v);
}
// 消耗共用能量；所有能量角色的大招都累積
function fnSpend(c,n){ state.en-=n; state.enUsed+=n; state.enUsedAll=(state.enUsedAll||0)+n; enChars().forEach(a=>addUlt(a,n)); hook('onEnergySpend',c,n); }
// ---------- 能量技能序列 ----------
// 能量角色的技能不進手牌，改為部署到序列：最少「能量卡角色數」張、最多「能量卡角色數×2」張，同一張不能重複部署
// 順序存 enOrder（w3022.enOrder），沒部署的存 enOff（w3022.enOff）
// 每打出一張能量卡就（回合結束前也會再跑一次）由左到右自動施放，放到最右邊還有能量就回到最左邊，直到能量不夠任何一張
const enLoad=k=>{ try{ return JSON.parse(localStorage.getItem(k))||[]; }catch(e){ return []; } };
let enOrder=enLoad('w3022.enOrder'), enOff=enLoad('w3022.enOff');
const enMin=()=>enChars().length;
function enLists(){   // on：已部署（依順序），off：未部署
  const at=k=>{ const i=enOrder.indexOf(k); return i<0?99:i; };
  const all=enChars().flatMap(c=>c.skills.filter(k=>SKILLS[k].energy).map(k=>({c,key:k}))).sort((a,b)=>at(a.key)-at(b.key));
  const on=all.filter(q=>!enOff.includes(q.key)), off=all.filter(q=>enOff.includes(q.key));
  while(on.length<enMin()&&off.length) on.push(off.shift());   // 換隊或有人倒下後低於下限：自動補上
  return {on,off};
}
const enSeq=()=>enLists().on;
// 把一張技能放到序列第 to 格；to<0 為撤下
function enPlace(key,to){
  if(state.phase!=='plan') return;
  const l=enLists(), on=l.on.map(q=>q.key).filter(k=>k!==key), off=l.off.map(q=>q.key).filter(k=>k!==key);
  if(to<0){ if(on.length<enMin()){ toast(`最少要部署 ${enMin()} 張能量技能`); return renderEnSeq(); } off.push(key); }
  else on.splice(to,0,key);
  const ks=[...on,...off]; enOrder=[...ks,...enOrder.filter(k=>!ks.includes(k))]; enOff=[...off,...enOff.filter(k=>!ks.includes(k))];
  try{ localStorage.setItem('w3022.enOrder',JSON.stringify(enOrder)); localStorage.setItem('w3022.enOff',JSON.stringify(enOff)); }catch(e){}
  fixPlan(); render();
}
// 從第 i 格往右找下一張付得起的（會繞回最左邊）；沒有則 -1
function enNext(seq,i,e,asleep){
  for(let k=1;k<=seq.length;k++){ const j=(i+k)%seq.length; if(SKILLS[seq[j].key].energy<=e&&!asleep(seq[j].c,seq[j].key)) return j; }
  return -1;
}
// 排程推算：把序列跑一遍，回傳每張會放幾次
function enSim(en,pj){
  const seq=enSeq(), hits={};
  for(let i=-1;(i=enNext(seq,i,en.e,(c,k)=>pj.get(c).sleep||(SKILLS[k].enOnce&&(pj.get(c).enOnce||[]).includes(k))))>=0;){ const q=seq[i]; SKILLS[q.key].proj(pj.get(q.c)); if(SKILLS[q.key].enOnce) (pj.get(q.c).enOnce=pj.get(q.c).enOnce||[]).push(q.key); hits[q.key]=(hits[q.key]||0)+1; }
  return hits;
}
async function enRun(){
  for(let i=-1;E().length;){
    const seq=enSeq(); i=enNext(seq,i,state.en||0,(c,k)=>c.sleep||(SKILLS[k].enOnce&&(c.enOnce||{})[k]===state.turn)); if(i<0) break;   // enOnce：每回合只放一次（和 enSim 同步）
    const e0=state.en, u0=state.enUsed; state.enNow=seq[i].key;
    await doAction({c:seq[i].c,kind:'skill',key:seq[i].key,target:T(),free:'energy'});
    if(SKILLS[seq[i].key].enOnce) (seq[i].c.enOnce=seq[i].c.enOnce||{})[seq[i].key]=state.turn;
    if(state.en>=e0&&state.enUsed<=u0) break;   // 沒有真的花到能量就停，避免無限循環（露西絲技能1 花 1 點卻拿回 2～5 點，看實際消耗）
  }
  state.enNow=null;
}
// 排程推算：全隊共用一份（s.en），s.fnCard＝自己提供的兩張是否已排
const enProj=()=>({e:state.en||0,all:[]});
function enProjInit(a,s,en){ s.en=en; en.all.push(s); s.fnCard=[...a.cardUsed]; s.enOnce=Object.keys(a.enOnce||{}).filter(k=>a.enOnce[k]===state.turn); }   // enOnce：「一卡」每回合只放一次
const enCost=n=>({ energy:n, noUlt:true, proj:s=>{ s.en.e-=n; s.en.all.forEach(x=>x.ult+=n); }, canUse:()=>state.en>=n });
const fnCardSkill=i=>({ cardIdx:i, noUlt:true, noAct:true, attack:false,
  desc:c=>`全隊共用的能量卡：花 1 點打出，打完留在手上，全隊獲得 ${c?c.cards[i]:'1～4'} 點能量，不算任何角色的技能次數。${findAlly('fanny')?'芬妮在場：偶數點我方全體攻擊 +25%（一回合），奇數點芬妮爆傷 +40%。':''}`,
  proj:(s,p)=>{ s.fnCard[i]=true; s.en.e+=p.c.cards[i]; },
  use(c){ enPlay(c,i); } });
// 能量卡的名稱顯示點數（getter 要在 assign 之後定義）
const fnCardNames=(key,id,n=2)=>[...Array(n).keys()].forEach(i=>Object.defineProperty(SKILLS[key+i],'name',{get(){ const f=allies.find(a=>a.id===id); return f?`能量卡 ${f.cards[i]} 點`:'能量卡'; }}));
const enRes=()=>`全隊能量 ${state.en||0}・本回打出 ${state.enPlayed||0}／使用 ${state.enUsed||0}`;

;
'use strict';
// 馬爾古（1.0上半）
CHARS.marugu={ name:'馬爾古', ver:'1.0上半', star:5, elem:'水', gender:'女性', tags:'技能/輸出/子彈', color:'#5cc8f5',
  hp:1050, atk:120, def:60, cr:.15, cd:.6,
  passives:[
    ['上膛','每回合固定獲得一顆強化子彈。強化子彈會強化技能1落花槍法，爆擊傷害 +40%。每次消耗任何子彈轉換 2% 爆率（整場永久，上限 20%）。'],
    ['先發制人','每回合開始自動施放一次落花槍法（不佔行動格、不給大招點、不享技能本身 +15% 爆傷），會消耗強化子彈，並驅散目標最多 2 層增益。優先打增益最多的敵人。'] ],
  init:c=>{ c.bullets=0; c.lucky=0; c.loaded=0; },
  res:c=>`強化子彈 ${c.bullets}${c.loaded?`（已裝填 ${c.loaded}）`:''}・幸運子彈 ${c.lucky}・槍術 ${Math.round((c.permCritRate||0)/.03)}/8`,
  // 每回合：強化子彈 +1（晶化 +2，另外自動裝填 2）、幸運子彈 +1
  turnStart(c){ const n=c.crystal?2:1; c.bullets+=n; c.loaded=c.crystal?2:0; c.lucky++; floatText(c,`強化子彈 +${n}・幸運子彈 +1`,'info'); },
  skills:['mS1','mS2'], ult:'mUlt',
  look:{hair:['#8ae6ff','#1d6fb8'],eye:'#0b4f8a',outfit:'#eaf6ff',trim:'#1d6fb8',accent:'#38bdf8',
    front:`<path d="M65 29 q3.5 4.5 0 8 q-3.5 -3.5 0 -8z" fill="#a5f3fc" stroke="#0ea5e9" stroke-width=".6"/>
    <g transform="rotate(-22 82 72)"><rect x="79" y="22" width="5" height="86" rx="2" fill="#475569"/>
    <path d="M81.5 4 L88 24 L75 24Z" fill="#e2e8f0" stroke="#94a3b8"/><rect x="74.5" y="56" width="14" height="8" rx="2" fill="#1d6fb8"/>
    <rect x="77" y="66" width="9" height="4" rx="1" fill="#38bdf8"/></g>`} };

const mgAim=c=>hasBuff(c,'mgAim')?1.25:1;   // 準心：落花槍法倍率 ×1.25
Object.assign(SKILLS,{
  mS1:{ name:'落花槍法', attack:true, desc:()=>'',
    use(c){ const t=T();
      if(c.crystal){ let k=0; while(k<2&&c.loaded+c.bullets>0){ if(c.loaded>0){ c.loaded--; bulletUsed(c); } else consumeBullet(c); k++; } c.loaded=0;
        dealDamage(c,t,[2.0,2.35,2.70][k]*mgAim(c),{critDmgBonus:.35+(k?.3:0),label:`彈夾 ${k} 發`}); return; }
      const enh=consumeBullet(c); dealDamage(c,t,2.0*mgAim(c),{critDmgBonus:.15+(enh?.3:0),label:enh?'強化子彈':''}); } },
  mS2:{ name:'補給資源', desc:()=>'',
    use(c){ c.bullets+=2; addBuff(c,{key:'supply',name:'補給',turns:2,good:true,mods:{critRate:.15,defPct:.15}}); floatText(c,'強化子彈 +2','info'); } },
  mUlt:{ name:'月色一槍', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),c.crystal?7.0:5.5,{ult:true,label:'大招'}); addBuff(c,{key:'mgAim',name:'準心',turns:2,good:true}); } },
});
// 幸運子彈：這張技能不花點數、不佔行動格、不算出手次數；用掉時自身攻擊 +10%（一回合，不疊加）
function mgLucky(c){ c.lucky--; bulletUsed(c); addBuff(c,{key:'mgLuck',name:'幸運子彈',turns:1,good:true,mods:{atkPct:.1}}); }

;
'use strict';
// 溫芙蕾那（1.0下半）
// 塑造「第一夜的酒」／晶化時變成流變「酒已成血」（文字在 js/systems/crystal.js 的 SHAPES.wenfu；c.shape 0～5）
const wfS=(c,n)=>!c.crystal&&(c.shape||0)>=n;    // 塑造（未晶化）
const wfF=(c,n)=>!!c.crystal&&(c.shape||0)>=n;   // 流變（晶化）
const wfTasteMax=()=>12;
const wfSkill=(c,base)=>((c.shape||0)>=2?2.8:base)+(wfF(c,2)?[0,.2,.4,.6][wfStage(c)]:0);   // 技能1、2 倍率
const wfPen=c=>.15+(wfS(c,3)&&c.hp<c.maxHp*.5?.2:0);
function wfTaste(c){ c.taste=Math.min(wfTasteMax(c),c.taste+1); c.permDmg=c.taste*(c.crystal?.04:wfS(c,1)?.08:.05); if(!c.crystal) c.permDef=c.taste*.05; }
CHARS.wenfu={ name:'溫芙蕾那', ver:'1.0下半', star:5, elem:'土', gender:'女性', tags:'燒血/輸出/範圍', color:'#d9a066',
  hp:1100, atk:115, def:65, cr:.1, cd:.6,
  passives:[
    ['一杯之夢','每當失去一次生命值時獲得一層品嚐。每層品嚐 +5% 傷害、+5% 防禦，最多 7 層（整場永久）。'],
    ['孤獨之夢','入場時生命上限 +20%。受到傷害時回復最大生命值 6%。'] ],
  init:c=>{ c.maxHp=Math.round(c.maxHp*(c.crystal?1.5:1.2)); c.hp=c.crystal?Math.round(c.maxHp/2):c.maxHp; c.taste=0; c.wfSt=0; c.wfTasteUlt=0; },
  res:c=>c.crystal?`一杯之夢 ${['0','I','II','III'][wfStage(c)]} 階・全隊燒血 ${Math.round(state.burnTotal||0)}/${wfNeed(c)[Math.min(2,wfStage(c))]}${wfF(c,4)?`・品嚐 ${c.taste}/12`:''}`:`品嚐 ${c.taste}/${wfTasteMax(c)}`,
  turnStart(c){ c.wfUltGot=false; c.wfTasteUlt=0; wenfuCrys(c); },
  onCast(self,src,sk){ if(src===self&&sk.attack&&!self.crystal) wfTaste(self); },   // 出手攻擊一次也疊一層，打幾個人都一樣
  onTeamHpLoss(self){ wenfuCrys(self); },
  onHpLoss(c,byEnemy){
    if(c.crystal){
      if(wfF(c,4)) wfTaste(c);
      if(byEnemy){ const n=Math.round(c.maxHp*(wfF(c,3)?.2:.15)); c.hp=Math.min(c.maxHp,c.hp+n); floatText(c,'+'+n,'heal'); }
      if(!c.wfUltGot&&c.lostThisTurn>c.maxHp*.25){ c.wfUltGot=true; addUlt(c,2); floatText(c,'大招點 +2','info'); }
      wenfuAuto(c); return;
    }
    if(wfS(c,4)&&c.taste>=wfTasteMax(c)&&c.wfTasteUlt<2){ c.wfTasteUlt++; addUlt(c,1); floatText(c,'大招點 +1','info'); }
    wfTaste(c);
    if(byEnemy){ const n=Math.round(c.maxHp*(wfS(c,3)?.1:.06)); c.hp=Math.min(c.maxHp,c.hp+n); floatText(c,'+'+n,'heal'); }
  },
  skills:['wS1','wS2'], ult:'wUlt',
  look:{hair:['#ecd3ad','#8a5a2b'],eye:'#7f1d1d',outfit:'#3b2618',trim:'#b45309',accent:'#dc2626',
    front:`<path d="M16 32 Q0 70 16 108" stroke="#78350f" stroke-width="3" fill="none"/><path d="M16 32 L16 108" stroke="#fef3c7" stroke-width=".7"/>
    <path d="M77 68 L91 68 L87 79 Q85 82 85 85 L85 97 L89 99 L81 99 L85 97 L85 85 Q85 82 83 79Z" fill="#fecaca" opacity=".75" stroke="#fde68a" stroke-width=".8"/><path d="M78.5 70 L89.5 70 L86.5 78 L81.5 78Z" fill="#b91c1c"/>`} };

Object.assign(SKILLS,{
  wS1:{ name:'血紅水', attack:true, desc:()=>`失去當前 10% 生命，單體 攻擊×185% 物理傷害，本次穿透 +15%。`,
    use(c){ burnHp(c,c.crystal?.2:.1); const t=T(); dealDamage(c,t,wfSkill(c,2.25),{pen:wfPen(c)}); addBuff(t,{key:'wfWound',name:'重傷',turns:2,good:false}); } },
  wS2:{ name:'水化箭', attack:true, desc:()=>`失去當前 10% 生命，對兩名敵人 攻擊×185% 物理傷害，本次穿透 +15%。`,
    use(c){ burnHp(c,c.crystal?.2:.1); twoTargets().forEach(t=>dealDamage(c,t,wfSkill(c,1.95),{pen:wfPen(c)})); } },
  wUlt:{ name:'月色下的歌', attack:true, desc:()=>`全體 攻擊×415% 物理傷害，穿透 +15%，恢復最大生命值 60%。`,
    use(c){ const m=c.crystal?4.25*(1+(wfF(c,5)?[0,1,2,4]:[0,.75,1.5,3])[wfStage(c)]):wfS(c,5)?6.5:4.25; /* 晶化二：大招倍率 +75／150／300%（流變五 +100／200／400%） */ const pen=wfPen(c), cdb=wfS(c,5)&&c.taste>=wfTasteMax(c)?.5:0; E().forEach(e=>dealDamage(c,e,m,{pen,critDmgBonus:cdb,ult:true,label:'大招'})); heal(c,c,c.maxHp*.6); } },
});

;
'use strict';
// 白沫（1.1上半）
CHARS.baimo={ name:'白沫', ver:'1.1上半', star:5, elem:'木', gender:'女性', tags:'生存/淨化', color:'#86efac',
  hp:1150, atk:85, def:60, cr:.15, cd:.5,
  passives:[
    ['象牙塔','入場獲得 3 顆象牙塔，之後每回合開始 +1。當我方任一角色被攻擊時消耗 1 顆（同一次攻擊最多 1 顆），恢復全體 白沫生命值×9%。'],
    ['真理白','白沫的治療可以爆擊，並依爆率轉換 25% 治療量提升。每累積消耗 2 顆象牙塔獲得 1 點大招能量。'] ],
  init:c=>{ c.towers=3; c.used=0; },
  res:c=>`象牙塔 ${c.towers}`,
  turnStart(c){ c.towers++; c.towerTurn=0; },
  onAttacked(self,victim,enemy,atk){ if(self.alive&&self.towers>0&&self.lastAtk!==atk){ self.lastAtk=atk; self.towers--; towerEffect(self); } },
  skills:['bmS1','bmS2'], ult:'bmUlt',
  look:{hair:['#ffffff','#a7f3d0'],eye:'#047857',outfit:'#f0fdf4',trim:'#10b981',accent:'#6ee7b7',
    front:`<path d="M62 28 q6 -4 8 2 q-6 2 -8 -2z" fill="#4ade80"/>
    <g transform="translate(82 70)"><rect x="-5" y="0" width="10" height="28" fill="#fefce8" stroke="#d6d3d1"/><path d="M-7 0 L0 -11 L7 0Z" fill="#a7f3d0" stroke="#10b981"/><rect x="-2" y="7" width="4" height="5" fill="#10b981"/></g>`} };

Object.assign(SKILLS,{
  bmS1:{ name:'蒐集狂', desc:()=>`立即獲得兩顆象牙塔，我方全體爆率 +15%，持續兩回合。`,
    use(c){ c.towers+=2; teamBuff({key:'collect',name:'蒐集',turns:2,good:true,mods:{critRate:.15}});
      if(c.crystal){ addGlow(2,c); c.glowPen=.1*aliveAllies().filter(a=>a!==c).length; } } },
  bmS2:{ name:'變相買賣', free:c=>c&&c.crystal, desc:c=>`立即消耗兩顆象牙塔並觸發象牙塔效果（每顆全體回復 白沫生命×9%），我方全體防禦 +15%，持續兩回合。${c?`（目前 ${c.towers} 顆）`:''}`,
    use(c){ const n=Math.min(2,c.towers); c.towers-=n; for(let i=0;i<n;i++) towerEffect(c); teamBuff({key:'trade',name:'買賣',turns:2,good:true,mods:{defPct:.15}});
      if(c.crystal){ state.glowCapBonus=10; log('本回合餘暉上限 +10'); } } },
  bmUlt:{ name:'狂熱潮', attack:true, desc:()=>`對敵方全體造成 白沫生命值×20% 魔法傷害，淨化我方所有減益，並獲得兩顆象牙塔。`,
    use(c){ E().forEach(e=>{ dealDamage(c,e,.2,{base:c.maxHp,type:'magic',ult:true,label:'大招'}); if(c.crystal) addBuff(e,{key:'balance',name:'餘暉均衡',turns:2,good:false}); }); purify(); c.towers+=2; } },
});

;
'use strict';
// 毛爾斯（1.1下半）
CHARS.mors={ name:'毛爾斯', ver:'1.1下半', star:5, elem:'火', gender:'男性', tags:'增益/副輸出/大招', color:'#fb923c',
  hp:1000, atk:105, def:55, cr:.1, cd:.5,
  passives:[
    ['賦予相應','每當自身消耗 N 層技術記憶，賦予自己 N 點大招點。消耗的記憶轉為活用記憶，每層 +我方全體 1% 大招傷害（上限 30%）。'],
    ['賦予者','每回合開始 +2 層技術記憶。'] ],
  init:c=>{ c.mem=0; },
  res:c=>`記憶 ${c.mem}・大招+${Math.round(state.teamUlt.mors*100)}%`,
  turnStart(c){ c.mem+=2; },
  skills:['msS1','msS2'], ult:'msUlt',
  look:{hair:['#fdba74','#c2410c'],eye:'#7c2d12',outfit:'#fff7ed',trim:'#ea580c',accent:'#fb923c',short:true,
    front:`<rect x="35" y="31" width="30" height="4" fill="#dc2626"/><path d="M65 33 L74 38 L70 31Z" fill="#dc2626"/>
    <path d="M6 98 Q16 80 26 92 Q32 99 40 90" stroke="#38bdf8" stroke-width="3.5" fill="none"/><path d="M14 106 Q24 92 34 102" stroke="#7dd3fc" stroke-width="2.5" fill="none"/>`} };

Object.assign(SKILLS,{
  msS1:{ name:'迴旋', attack:true, desc:()=>`單體 攻擊×195% 魔法傷害，自身 +1 層技術記憶。`,
    use(c){ dealDamage(c,T(),1.95,{type:'magic'}); c.mem++; } },
  msS2:{ name:'山上之吼', desc:()=>`群體削弱敵方：防禦 -25%、抗暴 -15%，持續兩回合。`,
    use(c){ E().forEach(e=>{ addBuff(e,{key:'roar',name:'山吼',turns:2,good:false,mods:{defPct:-.25,critResDown:.15}}); floatText(e,'防禦↓','info'); }); } },
  msUlt:{ name:'海浪襲來', attack:true, desc:c=>`全體 攻擊×275% 魔法傷害，本次爆傷 +50%。消耗所有技術記憶：每層還 1 點大招點、全隊大招傷害 +1%（上限 30%）。${c?`（目前 ${c.mem} 層）`:''}`,
    use(c){ E().forEach(e=>dealDamage(c,e,2.75,{type:'magic',ult:true,critDmgBonus:.5,label:'大招'}));
      const n=c.mem; c.mem=0; addUlt(c,n); state.teamUlt.mors=Math.min(.30,state.teamUlt.mors+n*.01);
      if(n) log(`${c.name} 消耗 ${n} 層技術記憶：大招點 +${n}`); } },
});

;
'use strict';
// 烏斯西（1.2上半）
// 晶化：結構性文法的爆率／爆傷由我方全體共享（每層 8%／16%，最多 5 層）
const ussiShare=k=>allies.reduce((s,a)=>s+(a.id==='ussi'&&a.crystal&&a.alive?a.critLayers*(k==='cr'?.08:.16):0),0);
CHARS.ussi={ name:'烏斯西', ver:'1.2上半', star:5, elem:'火', gender:'男性', tags:'輸出/大招', color:'#f87171',
  hp:980, atk:125, def:50, cr:.15, cd:.6,
  passives:[
    ['創作靈感','每次釋放大招 +1 層（大招傷害 +10%），上限 5 層。'],
    ['結構性文法','隊友或自身每釋放一次大招，獲得 4% 爆率、8% 爆傷，上限 7 層。'] ],
  init:c=>{ c.ultLayers=0; c.critLayers=0; c.insp=0; },
  res:c=>`靈感 ${c.ultLayers}/5・文法 ${c.critLayers}/7・破壞 ${c.insp}`,
  dmgMod:(c,t,opt)=>opt.ult&&!c.crystal?c.ultLayers*.1:0,
  onCast(self,user,sk,isUlt){
    if(!isUlt) return;
    if(self.crystal){ self.critLayers=Math.min(5,self.critLayers+1); }   // 晶化：改由 ussiShare 給全隊
    else { self.critLayers=Math.min(7,self.critLayers+1); self.permCritRate=self.critLayers*.04; self.permCritDmg=self.critLayers*.08; }
    if(user===self) self.ultLayers=Math.min(5,self.ultLayers+1);
  },
  skills:['usS1','usS2'], ult:'usUlt',
  look:{hair:['#fca5a5','#991b1b'],eye:'#fbbf24',outfit:'#111827',trim:'#ef4444',accent:'#f59e0b',short:true,
    front:`<path d="M76 66 L94 40" stroke="#fef3c7" stroke-width="2.2" stroke-linecap="round"/><circle cx="76" cy="66" r="2.5" fill="#f59e0b"/>
    <text x="10" y="66" font-size="13" fill="#fca5a5">♪</text><text x="18" y="86" font-size="11" fill="#fca5a5">♫</text>`} };

Object.assign(SKILLS,{
  usS1:{ name:'1 2 3', attack:true, desc:()=>`單體 攻擊×170% 魔法傷害。若擁有破壞靈感，消耗一層偷走敵方一點大招能量。`,
    use(c){ const t=T(); dealDamage(c,t,1.7,{type:'magic'}); ussiRefine(c,[t]);
      if(c.insp>0&&t.alive&&t.energy>0){ c.insp--; t.energy--; addUlt(c,1); floatText(t,'能量 -1','info'); log(`${c.name} 偷走 ${t.name} 一點大招能量`); } } },
  usS2:{ name:'小技巧', attack:true, desc:()=>`對兩名敵人 攻擊×150% 魔法傷害。若擁有破壞靈感，消耗一層恢復 15% 生命。`,
    use(c){ const ts=twoTargets(); ts.forEach(t=>dealDamage(c,t,1.5,{type:'magic'})); ussiRefine(c,ts); if(c.insp>0){ c.insp--; heal(c,c,c.maxHp*.15); } } },
  usUlt:{ name:'瘋狂的浪潮', attack:true, desc:()=>`單體 攻擊×650% 魔法傷害，獲得兩層破壞靈感。`,
    use(c){ const t=T(); dealDamage(c,t,6.5,{type:'magic',ult:true,label:'大招'}); c.insp+=2; ussiRefine(c,[t]); } },
});

;
'use strict';
// 巴德（1.2下半）
// 半人鳥外型：背後一對大翅膀、肩上羽毛、耳羽、插著羽毛筆的學者帽
function bardFeather(rx,ry,tx,ty,w,fill,edge){
  const mx=(rx+tx)/2, my=(ry+ty)/2, dx=tx-rx, dy=ty-ry, L=Math.hypot(dx,dy)||1, nx=-dy/L*w, ny=dx/L*w, f=n=>+n.toFixed(1);
  return `<path d="M${f(rx)} ${f(ry)} Q${f(mx+nx)} ${f(my+ny)} ${f(tx)} ${f(ty)} Q${f(mx-nx)} ${f(my-ny)} ${f(rx)} ${f(ry)}Z" fill="${fill}" stroke="${edge}" stroke-width=".6"/>`
    +`<path d="M${f(rx)} ${f(ry)} L${f(rx+dx*.85)} ${f(ry+dy*.85)}" stroke="${edge}" stroke-width=".45" opacity=".6"/>`;
}
function bardWings(){
  // 翼骨沿曲線從肩膀伸到翼尖，羽毛掛在翼骨上往下外側垂；由長到短三層：飛羽、次級飛羽、覆羽
  const side=s=>{ const X=x=>50+s*(x-50), arm=t=>[(1-t)**2*33+2*t*(1-t)*15+t*t*10,(1-t)**2*74+2*t*(1-t)*46+t*t*13];
    const row=(n,lenK,w,cols,edge)=>{ let o='';
      for(let k=n-1;k>=0;k--){ const t=.04+k/(n-1)*.94, [rx,ry]=arm(t), a=(12+t*26)*Math.PI/180, len=(20+t*8)*lenK;
        o+=bardFeather(X(rx),ry,X(rx-Math.sin(a)*len),ry+Math.cos(a)*len,w,cols[k%cols.length],edge); }
      return o; };
    return row(9,1.25,5.2,['#7a4a20','#8f5c2c'],'#3b2410')
      +row(8,.8,5,['#b07a3c','#c48a48'],'#5c3a17')
      +row(7,.42,4.4,['#e0b56a','#f3d08a'],'#8a5a2b')
      +`<path d="M${X(33)} 74 Q${X(15)} 46 ${X(10)} 13" stroke="#f3d08a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`; };
  return side(1)+side(-1);
}
function bardFront(){
  const tuft=s=>{ const X=x=>50+s*(x-50);
    return `<path d="M${X(36)} 40 Q${X(27)} 33 ${X(22)} 22 Q${X(31)} 29 ${X(37.5)} 35Z" fill="#d6a85c" stroke="#5c3a17" stroke-width=".6"/>`
      +`<path d="M${X(36)} 43 Q${X(29)} 39 ${X(25)} 31 Q${X(32)} 36 ${X(37)} 39.5Z" fill="#f3d08a" stroke="#8a5a2b" stroke-width=".5"/>`
      +`<path d="M${X(38.2)} 51 L${X(40.4)} 52.2 L${X(38.4)} 53.2" stroke="#c9944f" stroke-width=".7" fill="none" stroke-linecap="round"/>`
      ; };
  const hat=`<g transform="rotate(-9 52 22)"><rect x="43" y="9.5" width="17" height="13" rx="1.5" fill="#1c1917" stroke="#000" stroke-width=".5"/>
    <rect x="43" y="18" width="17" height="2.6" fill="#d6a85c"/><ellipse cx="51.5" cy="22.8" rx="13.5" ry="2.6" fill="#1c1917" stroke="#000" stroke-width=".5"/>
    ${bardFeather(58,19,70,2,2.4,'#fde68a','#8a5a2b')}</g>`;
  return tuft(1)+tuft(-1)+hat;
}
CHARS.bard={ name:'巴德', ver:'1.2下半', star:5, elem:'土', gender:'半人男性', tags:'輔助/追擊/驅散/淨化', color:'#d6a85c',
  hp:1050, atk:100, def:60, cr:.1, cd:.5,
  passives:[
    ['致中的想法','我方隊伍每造成一次傷害，能追擊釋放一次技能2檢定測驗並獲得一點大招能量（一回合觸發一次）。'],
    ['反饋結果','只要以任何方式釋放檢定測驗，我方穿透 +20%、爆擊傷害 +20%，持續兩回合。'] ],
  init:c=>{ c.chased=false; c.results=0; },
  res:c=>`成果 ${c.results}/3 | ${c.chased?'已追擊':'追擊待命'}`,
  turnStart(c){ c.chased=false; },
  onDamage(self,src,tgt){
    if(tgt&&!tgt.isAlly&&tgt.trials>0){ self.results=Math.min(3,self.results+1); tgt.trials--; }
    if(self.chased||!E().length||!self.alive) return;
    self.chased=true; addUlt(self,1); log(`📝 ${self.name}【致中的想法】追擊 檢定測驗`); anim(self,'lunge'); banner('巴德・追擊 檢定測驗',CHARS.bard.color);
    bardTest(self,true);
  },
  dmgMod(c){ return c.results*.1; },
  skills:['bdS1','bdS2'], ult:'bdUlt',
  look:{hair:['#f3d08a','#8a5a2b'],eye:'#d97706',outfit:'#4a3018',trim:'#d6a85c',accent:'#fde68a',back:bardWings(),front:bardFront()} };

Object.assign(SKILLS,{
  bdS1:{ name:'命題者', attack:true, desc:()=>`單體 攻擊×180% 魔法傷害，獲得兩點大招能量，並使敵方獲得三層「考驗」。我方攻擊帶考驗的敵人時巴德獲得一層「成果」（每層 +10% 傷害，最多三層）。`,
    use(c){ const t=T(); dealDamage(c,t,1.8,{type:'magic'}); addUlt(c,2); if(t.alive) t.trials=(t.trials||0)+3; } },
  bdS2:{ name:'檢定測驗', attack:true, desc:()=>`對兩名敵人 攻擊×165% 魔法傷害，並驅散其所有增益。（天賦：我方穿透 +20%、爆擊傷害 +20%，持續兩回合）`,
    use(c){ bardTest(c,false); } },
  bdUlt:{ name:'靈感如潮水襲來', attack:true, desc:()=>`單體 攻擊×500% 魔法傷害，淨化我方全體減益，我方技能傷害穿透 +10%，持續三回合。`,
    use(c){ dealDamage(c,T(),5,{type:'magic',ult:true,label:'大招'}); purify(); teamBuff({key:'bardUltPen',name:'灵感穿透',turns:3,good:true,mods:{pen:.1}}); } },
});

;
'use strict';
// 莫爾斯（1.3上半）
CHARS.morse={ name:'莫爾斯', ver:'1.3上半', star:5, elem:'水', gender:'男性', tags:'輸出/輔助/子彈', color:'#60a5fa',
  hp:1000, atk:110, def:55, cr:.12, cd:.55,
  passives:[
    ['穩定投資','莫爾斯每次追擊後，我方全體獲得一顆升級子彈：下一次攻擊技能倍率 +20%。'],
    ['火藥庫','我方每消耗一次子彈，莫爾斯獲得 1 層成果（上限 8），每層 +3% 爆擊傷害。'] ],
  init:c=>{ c.chaseB=0; c.fruit=0; },
  res:c=>`追擊彈 ${c.chaseB}・成果 ${c.fruit}/8`,
  turnStart(c){
    if(c.chaseB<=0||!E().length) return;
    c.chaseB--; log(`🔫 ${c.name}【花槍術】追擊子彈`); anim(c,'lunge'); banner('莫爾斯・花槍術 追擊',CHARS.morse.color);
    dealDamage(c,T(),1.8,{chase:true}); bulletUsed(c); chaseEvent(c);
  },
  onChase(self,src){ if(src!==self) return; aliveAllies().forEach(a=>{ a.upB=(a.upB||0)+1; }); floatText(self,'全隊升級子彈 +1','info'); },
  onBulletUsed(self){ self.fruit=Math.min(8,self.fruit+1); self.permCritDmg=self.fruit*.03; },
  skills:['moS1','moS2'], ult:'moUlt',
  look:{hair:['#93c5fd','#1e3a8a'],eye:'#1e40af',outfit:'#1e293b',trim:'#38bdf8',accent:'#e2e8f0',short:true,
    front:`<path d="M36 76 L64 100" stroke="#b45309" stroke-width="3.5"/><path d="M40 80 l3 -2 M46 85 l3 -2 M52 90 l3 -2 M58 95 l3 -2" stroke="#fbbf24" stroke-width="2"/>
    <g transform="translate(72 70) rotate(-15)"><rect width="22" height="6" rx="1" fill="#475569"/><rect x="2" y="5" width="6" height="13" rx="1" fill="#78350f"/><circle cx="12" cy="4" r="3.2" fill="#94a3b8"/></g>`} };

Object.assign(SKILLS,{
  moS1:{ name:'花槍術', desc:()=>`自身獲得 3 顆追擊子彈，每回合開始消耗一顆追擊射出 單體 攻擊×180% 物理傷害。`,
    use(c){ c.chaseB+=3; floatText(c,'追擊彈 +3','info'); } },
  moS2:{ name:'計畫B', desc:()=>`使一名隊友獲得 3 顆美妙子彈：每回合開始消耗一顆，該隊友傷害 +15% 一回合。`,
    use(c){ const o=matePick(c); o.fancy+=3; floatText(o,'美妙子彈 +3','info'); log(`${c.name} 把美妙子彈交給 ${o.name}`); } },
  moUlt:{ name:'數數', attack:true, desc:c=>`消耗自身所有子彈，對敵方全體造成 子彈數 次 攻擊×60% 物理傷害（上限 8 次）。${c?`（目前 ${Math.min(8,c.chaseB+c.upB)} 次）`:''}`,
    use(c){ const n=Math.min(8,c.chaseB+c.upB); c.chaseB=0; c.upB=0;
      if(!n) log(`${c.name} 沒有子彈可以數……`);
      for(let i=0;i<n&&E().length;i++){ E().forEach(e=>dealDamage(c,e,.6,{ult:true,roundIndex:i+1,label:`數數 ${i+1}`})); bulletUsed(c); } } },
});

;
'use strict';
// 瑪麗（1.3下半）
CHARS.mary={ name:'瑪麗', ver:'1.3下半', star:5, elem:'光', gender:'女性', tags:'輔助/追擊/輸出', color:'#fde047',
  hp:980, atk:105, def:55, cr:.1, cd:.5,
  passives:[
    ['解密技巧','擁有 5 格靈光。隊友主動攻擊時 +1 格，滿 5 格自動釋放解密技巧：全體 攻擊×215% 魔法追擊傷害，之後我方追擊傷害 +25% 一回合。'],
    ['答案！','我方每追擊一次為瑪麗充能一格靈光，並且當回合我方攻擊 +20%（持續一回合）。'] ],
  init:c=>{ c.light=0; },
  res:c=>`靈光 ${'◆'.repeat(c.light)}${'◇'.repeat(5-c.light)}`,
  onCast(self,user,sk,isUlt,passive){ if(user!==self&&sk.attack&&!passive) maryLight(self,false); },
  onChase(self){ maryLight(self,true); },
  skills:['mrS1','mrS2'], ult:'mrUlt',
  look:{hair:['#fef9c3','#ca8a04'],eye:'#1d4ed8',outfit:'#eff6ff',trim:'#2563eb',accent:'#facc15',
    front:`<circle cx="44" cy="48.5" r="4.2" fill="none" stroke="#1e3a8a" stroke-width=".9"/><circle cx="56" cy="48.5" r="4.2" fill="none" stroke="#1e3a8a" stroke-width=".9"/><path d="M48.2 48.5 L51.8 48.5" stroke="#1e3a8a" stroke-width=".9"/>
    <text x="76" y="82" font-size="18" fill="#facc15" font-family="serif">∑</text><text x="10" y="66" font-size="13" fill="#93c5fd" font-family="serif">π</text>`} };

Object.assign(SKILLS,{
  mrS1:{ name:'公式推導', desc:()=>`我方全體爆率 +20%、爆傷 +20%，持續兩回合。`,
    use(c){ teamBuff({key:'formula',name:'公式',turns:2,good:true,mods:{critRate:.2,critDmg:.2}}); } },
  mrS2:{ name:'強硬數學派', attack:true, desc:()=>`對兩名敵人 攻擊×130% 魔法傷害，我方全體追擊傷害 +15%，持續三回合。`,
    use(c){ twoTargets().forEach(t=>dealDamage(c,t,1.3,{type:'magic'})); teamBuff({key:'mathPush',name:'數學',turns:3,good:true,mods:{chaseDmg:.15}}); } },
  mrUlt:{ name:'當解答飛往宇宙之難題', desc:()=>`全隊爆傷 +35%、防禦 +50%，持續兩回合。`,
    use(c){ teamBuff({key:'cosmos',name:'解答',turns:2,good:true,mods:{critDmg:.35,defPct:.5}}); } },
});

;
'use strict';
// 蜜塔蘭（1.4冬季限定）
// 流變【巴黎夢遊】（只有流變、沒有塑造，要開晶化；c.shape 0～5）：一 隊友追擊時花 1 層築夢跟一次夢擊（c.miN，每次行動最多 4 次，強化中流變四 6 次）；
// 二 清醒時隊友每追擊兩次（c.miBeat）築夢 +1；三 夢痕（c.miMark）：每次夢擊讓之後的夢擊傷害 +3%，最多 20 層；四 大招強化三回合；五 夢痕上限 40 層、夢擊爆傷 +30%
const miF=(c,n)=>!!c.crystal&&(c.shape||0)>=n, miMax=c=>miF(c,5)?40:20, miLimit=c=>miF(c,4)&&hasBuff(c,'mitaEmp')?6:4;
CHARS.mitalan={ name:'蜜塔蘭', ver:'1.4冬季限定', star:5, elem:'火', gender:'女性', tags:'技能/輸出/追擊', color:'#fb7185',
  hp:1000, atk:120, def:50, cr:.2, cd:.6,
  passives:[
    ['巴黎之夢','開局獲得一層築夢。每當回合結束時消耗築夢追擊一次 攻擊×195%；有額外築夢則多消耗 1 層，倍率提高到 225%。'],
    ['晚安','每消耗一層築夢轉換成一層寫實夢境，每層使技能1雲中之物倍率 +10%（最多 30%）。'] ],
  init:c=>{ c.dream=1; c.real=0; c.sleep=false; c.miN=0; c.miKey=''; c.miBeat=0; c.miMark=0; },
  res:c=>`築夢 ${c.dream}・寫實 ${c.real}/3${c.sleep?'・💤睡夢':''}${hasBuff(c,'mitaEmp')?'・✨強化':''}${miF(c,3)?`・夢痕 ${c.miMark}/${miMax(c)}`:''}`,
  turnStart(c){ if(c.sleep){ c.sleep=false; log(`${c.name} 從睡夢中醒來`); } },
  endTurn(c){
    if(c.sleep){ c.dream+=2; floatText(c,'築夢 +2','info'); }
    mitaParis(c);
    if(hasBuff(c,'mitaEmp')&&c.dream>=1){ mitaConsume(c,1); mitaHit(c,1.55,'共享'); }
  },
  onChase(self,src){ if(src===self) return;
    if(self.sleep){ self.dream+=2; floatText(self,'築夢 +2','info'); }
    else if(miF(self,2)&&++self.miBeat>=2){ self.miBeat=0; self.dream++; floatText(self,'築夢 +1','info'); }
    if(!miF(self,1)||self.dream<1||!E().length) return;
    const k=state.turn+':'+(state.actSeq||0); if(self.miKey!==k){ self.miKey=k; self.miN=0; } if(self.miN>=miLimit(self)) return; self.miN++;
    mitaConsume(self,1); mitaHit(self,2.2,'夢遊'); return wait(80); },
  skills:['miS1','miS2'], ult:'miUlt',
  look:{hair:['#fecdd3','#be123c'],eye:'#be123c',outfit:'#fff1f2',trim:'#e11d48',accent:'#fda4af',
    front:`<path d="M34 35 Q35 18 50 18 Q65 18 66 35Z" fill="#e11d48"/><rect x="33" y="32" width="34" height="5" rx="2.5" fill="#fff"/><circle cx="50" cy="15" r="4.5" fill="#fff"/>
    <circle cx="84" cy="40" r="5" fill="#e0e7ff" opacity=".85"/><circle cx="90" cy="29" r="3" fill="#e0e7ff" opacity=".7"/><circle cx="93" cy="21" r="1.8" fill="#e0e7ff" opacity=".6"/>
    <path d="M76 100 L94 56" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/><path d="M73 92 L83 96" stroke="#e11d48" stroke-width="3"/>`} };

Object.assign(SKILLS,{
  miS1:{ name:'雲中之物', attack:true, desc:c=>`單體 攻擊×175% 物理傷害（消耗所有寫實夢境，每層倍率 +10%），接著消耗一層築夢打出追擊 攻擊×195%；追擊爆擊時築夢 +1。${c?`（築夢 ${c.dream}・寫實 ${c.real}）`:''}`,
    use(c){ const r=c.real; c.real=0; dealDamage(c,T(),(c.crystal?2.2:1.75)*(1+r*(c.crystal?.2:.1)),{label:r?`寫實×${r}`:''});
      const hits=hasBuff(c,'mitaEmp')?2:1;
      for(let i=0;i<hits;i++){ if(c.dream<1||!E().length) break; mitaConsume(c,1); const x=mitaHit(c,c.crystal?2.2:1.95,'雲中之物'); if(x&&x.crit){ c.dream++; floatText(c,'築夢 +1','info'); } } } },
  miS2:{ name:'創意構建溫暖', desc:c=>c&&hasBuff(c,'mitaEmp')?`（強化中）不進入睡夢，立刻獲得${c.crystal?'九':'五'}層築夢。`:`進入睡夢（本回合無法再行動，下回合解除），立刻獲得兩層築夢；睡夢中回合結束、隊友追擊時都會獲得兩層築夢。`,
    use(c){ if(hasBuff(c,'mitaEmp')){ const n=c.crystal?9:5; c.dream+=n; floatText(c,'築夢 +'+n,'info'); }
      else { c.sleep=true; c.dream+=2; floatText(c,'💤 築夢 +2','info'); } } },
  miUlt:{ name:'讓世界與我共享', desc:()=>`進入兩回合強化：技能2 不睡覺直接拿五層築夢；技能1 與回合結束都會多消耗一層築夢再追擊一次。`,
    use(c){ addBuff(c,{key:'mitaEmp',name:'共享',turns:miF(c,4)?3:2,good:true,mods:c.crystal?{critRate:.25,critDmg:.25}:undefined}); } },
});

;
'use strict';
// 烏鴉（1.4常駐）＋ 2.8 晶化「如雷轟鳴」
const crowMax=c=>c.crystal?16:10;
const crowLight=(c,n)=>{ c.light=Math.min(crowMax(c),c.light+n); };
// 晶化三：我方攻擊力加成，力場一／二／三階時 10／15／20%
const crowAtkAura=()=>{ const c=allies.find(a=>a.id==='crow'&&a.crystal&&a.alive); return c?[.05,.10,.15,.20][fieldStage()]:0; };

function crowBolt(c){
  if(c.light<1||!E().length) return false;
  c.light--;
  const marked=E().filter(e=>hasBuff(e,'crowMark')); const t=marked.length?marked[0]:pick(E());
  const opt={extra:true,label:'閃電'};
  if(c.crystal){
    opt.pen=[0,.12,.24,.36][fieldStage()];                       // 晶化四：力場 1／2／3 階穿透
    opt.dmgBonus=(c.boltDmg||0);                                   // 晶化四：雷電傷害（最多 50%）
    if(c.thunderOn){ opt.dmgBonus+=mod(c,'ultDmg')+teamUltDmg()+(findAlly('hollow')?.15:0); }  // 雷電吃技能／大招威力
  }
  const r=dealDamage(c,t,.6,opt);
  if(t.alive&&(t.load||0)<40){ t.load=(t.load||0)+1; if(c.crystal) crowLoad(c); }
  if(c.crystal&&hasBuff(t,'crowMark')) addField(2);                // 晶化三：閃電打中標記敵人注入兩點力場
  if(c.crystal&&c.thunderOn&&r.dmg){ c.boltDmg=Math.min(.5,(c.boltDmg||0)+.05); }
  return true;
}
// 晶化二：每次成功降低敵人防禦，我方力場上限 +3（最多 +36）、我方大招傷害 +3%（最多 36%）
function crowLoad(c){
  if((state.fieldCapBonus||0)<36){ state.fieldCapBonus=(state.fieldCapBonus||0)+3; }
  state.crowUlt=Math.min(.36,(state.crowUlt||0)+.03);
}
// 晶化：每回合結束消耗的靈光（=閃電數），力場二／三階時變成 2／3 格
const crowTick=c=>c.crystal?Math.max(1,fieldStage()>=2?fieldStage():1):1;

CHARS.crow={ name:'烏鴉', ver:'1.4常駐', star:4, elem:'暗', gender:'男性', tags:'副輸出/輔助/削弱', color:'#818cf8',
  hp:1000, atk:100, def:55, cr:.1, cd:.5,
  passives:[
    ['驚動聲','擁有 10 格靈光，我方每造成一次物理傷害 +1 格。每回合結束消耗 1 格打出一道閃電：單體 攻擊×60% 物理附加傷害（優先打標記目標）。'],
    ['轉換敏感','烏鴉每造成一次附加傷害，敵人疊加一層負荷：物理防禦 -0.75%，最多 40 層，永久且不可驅散。'] ],
  init:c=>{ c.light=0; c.ultTurns=0; c.boltDmg=0; c.thunderOn=false; },
  res:c=>`靈光 ${c.light}/${crowMax(c)}${c.ultTurns?`・${c.crystal?'預備雷電':'鳴閃'} ${c.ultTurns}`:''}${c.crystal?`・力場上限 ${fieldCap()}・雷電 +${pct(c.boltDmg||0)}`:''}`,
  onDamage(self,src,tgt,info){ if(info.type==='phys'&&!info.extra) crowLight(self,1); },
  onField(self){ if(hasBuff(self,'crowCharge')) crowLight(self,1); },   // 晶化 技能2：我方注入一次力場 +1 格靈光
  endTurn(c){ const n=crowTick(c); for(let i=0;i<n;i++) if(!crowBolt(c)) break; },
  turnStart(c){
    if(c.ultTurns<=0) return;
    c.ultTurns--;
    if(c.crystal){                                                  // 晶化四：不再獲得靈光，改為預備雷電並消耗靈光
      const n=Math.min(4,c.light);
      if(n){ log(`⚡ ${c.name}【預備雷電】消耗 ${n} 格靈光放出閃電`); c.thunderOn=true; for(let i=0;i<n;i++) crowBolt(c); c.thunderOn=false; }
      return;
    }
    crowLight(c,1);
    if(c.ultTurns===0){ const n=Math.min(4,c.light); log(`⚡ ${c.name}【一聲鳴閃】結束，釋放 ${n} 道閃電`); for(let i=0;i<n;i++) crowBolt(c); }
  },
  skills:['crS1','crS2'], ult:'crUlt',
  look:{hair:['#4b5563','#030712'],eye:'#facc15',outfit:'#0f172a',trim:'#6366f1',accent:'#facc15',short:true,
    front:`<path d="M60 70 Q70 58 79 63 L86 61 L80 67 Q77 75 65 75Z" fill="#111827" stroke="#4b5563" stroke-width=".5"/><circle cx="76" cy="64.5" r="1.1" fill="#facc15"/>
    <path d="M12 50 L20 64 L15 64 L23 80" stroke="#facc15" stroke-width="1.8" fill="none"/>`} };

Object.assign(SKILLS,{
  crS1:{ name:'轟鳴', attack:true, desc:c=>`單體 攻擊×175% 物理傷害，獲得一格靈光，並給敵人添加優先標記（閃電優先攻擊）。${c&&c.crystal?'【晶化】再獲得兩格靈光；閃電打中標記敵人時為我方注入兩點力場。':''}`,
    use(c){ const t=T(); dealDamage(c,t,1.75); crowLight(c,c.crystal?3:1);
      E().forEach(e=>e.buffs=e.buffs.filter(b=>b.key!=='crowMark')); addBuff(t,{key:'crowMark',name:'鴉標',turns:99,good:false,dispellable:false}); } },
  crS2:{ name:'超載', desc:c=>c&&c.crystal?'【晶化改寫】自身注入六格靈光，並在兩回合內：我方每注入一次力場點數，獲得一格靈光。'
      :`自身獲得兩格靈光，我方全體物理傷害 +15%（未寫回合數＝整場永久，不疊加）。`,
    use(c){
      if(c.crystal){ crowLight(c,6); addBuff(c,{key:'crowCharge',name:'蓄雷',turns:2,good:true}); return; }
      crowLight(c,2); if(!state.teamPhys){ state.teamPhys=.15; log('全隊物理傷害 +15%（永久）'); } } },
  crUlt:{ name:'一聲鳴閃', desc:c=>c&&c.crystal?'【晶化】進入三回合預備雷電：每回合開始不獲得靈光，改為消耗最多 4 格靈光放出閃電；期間每道閃電讓自身雷電傷害永久 +5%（最多 50%），且閃電吃得到技能／大招威力。'
      :`進入三回合強化：每回合獲得一格靈光，結束時消耗 1～4 格靈光打出對應次數的閃電。`,
    use(c){ c.ultTurns=3; floatText(c,c.crystal?'預備雷電':'鳴閃','info'); } },
});

;
'use strict';
// 瑪琳（1.5上半）
CHARS.marin={ name:'瑪琳', ver:'1.5上半', star:5, elem:'暗', gender:'女性', tags:'反擊/大招/範圍/副輸出', color:'#c084fc',
  hp:1000, atk:115, def:55, cr:.1, cd:.55,
  passives:[
    ['反應紀錄','每當自身進入反擊時疊加三層決心（上限 50），每層 +1% 反擊傷害。'],
    ['協同合作','瑪琳每釋放一次大招，我方大招傷害 +2%（上限 20 層）。以反擊方式釋放大招額外獲得一點大招能量。'] ],
  init:c=>{ c.resolve=0; c.pearl=0; c.counterUsed=false; c.crys2=c.crystal&&crysSet('marin')===2; if(c.crys2){ c.ultKey='maUlt2'; c.ctrN=0; c.echoN=0; } },   // crys2：第二套晶化「雨中回聲」
  res:c=>c.crys2?`決心 ${c.resolve}/40（全隊反擊 +${c.resolve*4}%・爆率 +${c.resolve*1.5}%・爆傷 +${c.resolve*2}%）・回聲 ${c.echoN}/${maEchoNeed(c)}${hasBuff(c,'marinStance')?`・🛡反擊預備 ${3-c.ctrN}/3`:''}`:`決心 ${c.resolve}${c.crystal&&c.resolve?`（全隊反擊 +${c.resolve*10}%）`:''}・明珠 ${c.pearl}${hasBuff(c,'marinStance')?'・🛡反擊預備':''}`,
  turnStart(c){ c.counterUsed=false; c.ctrN=0; },
  onCounterDone(self,src,b){   // 晶化二：每反擊 4 次（大招期間 2 次）觸發一次回聲
    if(!self.crys2||++self.echoN<maEchoNeed(self)) return;
    self.echoN=0; log(`🌧 ${self.name}【雨中回聲】重現 ${src.name} 的反擊`); if(src.alive) floatText(src,'回聲','info');
    b.hits.forEach((d,e)=>rawDamage(src,e,d*.6,'回聲'));
  },
  async onAttacked(self){
    if(self.crys2){
      if(!hasBuff(self,'marinStance')||self.ctrN>=3||!E().length) return;
      if(++self.ctrN>1){ E().forEach(e=>dealDamage(self,e,1.6,{type:'phys',counter:true,label:'反射動作'})); hook('onCounter',self); return; }   // 每回合第一次反擊放大招（下面），之後兩次是一般反擊
    }
    if(!hasBuff(self,'marinStance')||self.counterUsed||!E().length) return;
    self.counterUsed=true; if(!self.crys2) self.resolve=self.crystal?Math.min(5,self.resolve+1):Math.min(50,self.resolve+3);
    log(`🌧 ${self.name}【反射動作】反擊釋放大招！`); banner('瑪琳・反擊 如雨咆哮',CHARS.marin.color,true);
    const show=typeof vfxOn==='function'&&vfxOn();
    if(show){
      await playUltCast(self,SKILLS.maUlt);
      if(!self.alive||!allies.includes(self)||!E().length)return;
    }
    marinUlt(self,true); addUlt(self,self.crystal?2:1); hook('onCast',self,SKILLS.maUlt,true,true);
    say('「瑪琳反擊大招！完全不吃大招點，這就是披著反擊皮的大招流派。」');
    render();
    await wait(show?CHARFX.marin.ultRecovery:400);
  },
  skills:['maS1','maS2'], ult:'maUlt',
  look:{hair:['#ddd6fe','#3b0764'],eye:'#7e22ce',outfit:'#1e1b2e',trim:'#a855f7',accent:'#e9d5ff',
    front:`<circle cx="82" cy="80" r="6.5" fill="#f5f3ff" stroke="#a855f7"/><circle cx="80" cy="78" r="2" fill="#fff"/>
    <path d="M10 28 L6 40 M18 20 L14 32 M90 16 L86 28 M94 36 L90 48" stroke="#a5b4fc" stroke-width="1.3"/>`} };

const maEchoNeed=c=>hasBuff(c,'maEcho')?2:4;
Object.assign(SKILLS,{
  maS1:{ name:'反射動作', desc:c=>c&&c.crys2?`進入三回合反擊預備：每回合我方第一次被攻擊時，反擊釋放大招如雨咆哮（不耗大招點）；之後兩次被攻擊，對全體反擊 攻擊×160% 物理傷害。期間全隊免傷 25%。`:`進入兩回合反擊預備：我方任一人被攻擊時釋放一次大招如雨咆哮（一回合一次，不耗大招點）。期間全體受到傷害 -25%。`,
    use(c){ const tn=c.crystal?3:2; addBuff(c,{key:'marinStance',name:'反擊預備',turns:tn,good:true,dispellable:false});
      if(c.crys2){ teamBuff({key:'reflex',name:'免傷',turns:3,good:true,mods:{dr:.25}}); return; }
      if(c.crystal){ teamBuff({key:'reflex',name:'免傷',turns:3,good:true,mods:{dmgTaken:-.4}}); return; }
      teamBuff({key:'reflex',name:'免傷',turns:2,good:true,mods:{dmgTaken:-.25}}); } },
  maS2:{ name:'弱點攻擊', attack:true, desc:c=>c&&c.crys2?`單體 攻擊×150% 物理傷害，目標受到的反擊傷害 +30%，持續兩回合。`:`單體 攻擊×150% 物理傷害，獲得一層明珠：下次如雨咆哮傷害 +20%。`,
    use(c){ const t=T(); dealDamage(c,t,1.5); if(!c.crys2){ c.pearl++; return; } if(t&&t.alive) addBuff(t,{key:'maWeak',name:'弱點',turns:2,good:false,mods:{counterTaken:.3}}); } },
  maUlt:{ name:'如雨咆哮', attack:true, desc:()=>`全體 攻擊×335% 傷害，敵人只剩一名時倍率再 +115%。視為反擊傷害。`,
    use(c){ marinUlt(c,false); } },
  maUlt2:{ name:'雨中回聲', attack:true, desc:()=>`釋放如雨咆哮：全體 攻擊×425% 物理傷害，敵人只剩一名時倍率再 +175%，視為反擊傷害。並在三回合內全隊反擊爆傷 +40%，且每反擊 2 次就觸發一次回聲。`,
    use(c){ teamBuff({key:'maEcho',name:'雨中回聲',turns:3,good:true,dispellable:false}); marinUlt(c,false); } },
});

;
'use strict';
// 洛第（1.5下半）
CHARS.lody={ name:'洛第', ver:'1.5下半', star:5, elem:'土', gender:'男性', tags:'輸出/反擊/護盾', color:'#a3a35c',
  hp:1300, atk:100, def:90, cr:.1, cd:.5,
  passives:[
    ['蓄勢待發','每被攻擊一次，自身 +1% 反擊傷害、+1% 防禦（上限 50 層）。'],
    ['復仇主義','每觸發一次反擊疊加一層復仇（上限 20），復仇作用在洛第的技能與大招效果。'] ],
  init:c=>{ c.hits=0; c.foeHit=false; c.rev=0; c.anger=0; c.reprise=0; },
  res:c=>`復仇 ${c.rev}/20${c.crystal?`（全隊免傷 ${c.rev}%・反擊 +${c.rev*3}%）`:''}・蓄勢 ${c.hits}${c.reprise?`・再現 ${c.reprise}`:''}${hasBuff(c,'lodyStance')?'・⚔反制':''}`,
  onAttacked(self,victim){
    self.foeHit=true;
    if(victim===self||self.crystal){ self.hits=Math.min(50,self.hits+1); self.permDef=self.hits*.01; }   // 晶化一：任何隊友被攻擊都算
    if(!hasBuff(self,'lodyStance')||!E().length) return;
    lodyCounter(self);
    if(self.reprise>0&&E().length){ self.reprise--; lodyCounter(self,'再現'); }
  },
  onCounterDone(self,src){   // 每次反擊結算後（js/systems/char-helpers.js 的 counterDone）
    if(!self.crystal||src===self) return;
    self.rev=Math.min(20,self.rev+1);   // 晶化二：隊友反擊也疊復仇
    if(self.reprise>0&&E().length){ self.reprise--; react(()=>{ if(self.alive&&E().length) lodyCounter(self,'再現'); }); }   // 晶化四：跟著反擊
  },
  roundEnd(c){
    if(c.crystal&&!c.foeHit&&E().length) react(()=>{ if(c.alive&&E().length){ log(`⚔ ${c.name}【寸土不讓】敵人沒有攻擊，主動反擊`); lodyCounter(c); } });   // 晶化三
    c.foeHit=false;
  },
  skills:['loS1','loS2'], ult:'loUlt',
  look:{hair:['#d6b48a','#57391c'],eye:'#365314',outfit:'#57534e',trim:'#a16207',accent:'#facc15',short:true,bulky:true,mouth:'M46.5 56 L53.5 56',
    front:`<path d="M80 28 L86 100" stroke="#e5e7eb" stroke-width="3.2"/><path d="M14 38 L20 100" stroke="#e5e7eb" stroke-width="3.2"/>
    <rect x="77" y="96" width="14" height="3.5" fill="#a16207"/><rect x="11" y="96" width="14" height="3.5" fill="#a16207"/>`} };

Object.assign(SKILLS,{
  loS1:{ name:'第二刀鋒', free:c=>!!(c&&c.crystal), desc:c=>`${c&&c.crystal?'（每回合第一次施放不佔行動格）':''}進入三回合反制狀態：我方被攻擊時，群體反擊 攻擊×(${c&&c.crystal?140:95}% + 復仇×2%) 魔法傷害；每次反擊 +1 層憤怒（攻擊 +3%，上限 5 層）。${c&&c.crystal?'每次反擊為血量最低的隊友回復 攻擊×40%。':''}`,
    use(c){ addBuff(c,{key:'lodyStance',name:'反制',turns:3,good:true,dispellable:false}); } },
  loS2:{ name:'一斬', attack:true, desc:c=>`全隊獲得 攻擊×(復仇×8%) 護盾，並群體 攻擊×135% 魔法傷害（視為反擊）。${c?`（目前護盾 ${Math.round(stat(c,'atk')*c.rev*.08)}）`:''}`,
    use(c){ const s=stat(c,'atk')*c.rev*.08; aliveAllies().forEach(a=>giveShield(a,s));
      c.rev=Math.min(20,c.rev+1); E().forEach(e=>dealDamage(c,e,1.35,{type:'magic',counter:true,dmgBonus:lodyHitUp(c)})); } },
  loUlt:{ name:'衝擊', attack:true, desc:c=>`群體 攻擊×${c&&c.crystal?500:350}% 魔法傷害（視為反擊）。獲得${c&&c.crystal?'五':'三'}次再現：反擊時再反擊一次${c&&c.crystal?'，隊友反擊時也會跟著反擊':''}；爆傷 +15% 持續兩回合。`,
    use(c){ c.rev=Math.min(20,c.rev+1); E().forEach(e=>dealDamage(c,e,c.crystal?5:3.5,{type:'magic',counter:true,ult:true,dmgBonus:lodyHitUp(c),label:'大招'}));
      c.reprise+=c.crystal?5:3; addBuff(c,{key:'impact',name:'衝擊',turns:2,good:true,mods:{critDmg:.15}}); } },
});

;
'use strict';
// 柏琳娜（1.6上半）
CHARS.berlina={ name:'柏琳娜', ver:'1.6上半', star:5, elem:'木', gender:'女性', tags:'減傷/治療/轉移', color:'#4ade80',
  hp:1150, atk:90, def:75, cr:.1, cd:.5,
  passives:[
    ['心理治療','入場生命上限 +50%，柏琳娜在場時我方永久獲得 50% 免傷。'],
    ['移情','柏琳娜替隊友承受敵人傷害的 85%，並於回合結束恢復本回合承受傷害總量的 5%。'] ],
  init:c=>{ c.maxHp=Math.round(c.maxHp*(c.crystal?2:1.5)); c.hp=c.maxHp; c.taken=0; c.prism=0; },
  res:c=>`免傷 50%・本回合承受 ${c.taken||0}${c.crystal?`・反射條 ${c.prism}/${blCap(c)}・全體爆率／爆傷 +${pct(blCrit(c))}`:''}${c.freeUsed?'':'・🆓免費技能'}`,
  // 晶化一：反射條（上限＝柏琳娜生命上限×2），每回合結束反傷 反射條×30%
  endTurn(c){ if(!c.crystal||!c.prism||!E().length) return; log(`🌈 ${c.name}【七彩虹稜鏡】反射條 ${c.prism}：反傷 ${Math.round(c.prism*.3)}`); dealDamage(c,T(),.3,{base:c.prism,type:'magic',label:'反射'}); },
  skills:['blS1','blS2'], ult:'blUlt',
  look:{hair:['#d9f99d','#3f6212'],eye:'#166534',outfit:'#f7fee7',trim:'#65a30d',accent:'#bbf7d0',
    front:`<path d="M80 62 L90 80 L70 80Z" fill="#ecfccb" opacity=".8" stroke="#65a30d"/><path d="M90 80 L98 76 M90 80 L98 82 M90 80 L97 88" stroke="#f472b6" stroke-width="1.2"/>
    <path d="M12 40 q4 -6 8 0 q-4 6 -8 0z" fill="#86efac"/>`} };

const blCap=c=>c.maxHp*2;
const blCrit=c=>c.crystal?.6*Math.min(1,(c.prism||0)/blCap(c)):0;   // 晶化二：反射條比例 → 全體爆率、爆傷，最多 60%
function blRec(c,n){ if(!c.crystal||n<=0) return; c.prism=Math.min(blCap(c),(c.prism||0)+Math.round(n)); blSync(c); }
function blSync(c){ const v=blCrit(c); aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='blPrism'); if(b) b.mods={critRate:v,critDmg:v}; else addBuff(a,{key:'blPrism',name:'虹稜鏡',turns:9999,good:true,dispellable:false,mods:{critRate:v,critDmg:v}}); }); }
Object.assign(SKILLS,{
  blS1:{ name:'辨別自我', free:true, desc:()=>`選擇一名隊友或自身恢復 柏琳娜生命值×50%。本回合首次施放「辨別自我／調劑」不佔行動格，仍獲得一點大招點（兩技能共用一次）。`,
    use(c){ const t=state.allyPick||aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; heal(c,t,c.maxHp*.5);
      if(c.crystal){ addBuff(t,{key:'blAtk',name:'辨別',turns:9999,good:true,mods:{atkPct:.12}}); log(`　${t.name} 攻擊 +12%（晶化三）`); } } },
  blS2:{ name:'調劑', free:true, desc:()=>`清除我方全體各一層減益。本回合首次施放「辨別自我／調劑」不佔行動格，仍獲得一點大招點（兩技能共用一次）。`,
    use(c){ aliveAllies().forEach(a=>{ const i=a.buffs.map(b=>!b.good).lastIndexOf(true); if(i>=0){ const b=a.buffs.splice(i,1)[0]; floatText(a,'清除 '+b.name,'info'); } });
      if(c.crystal){ teamBuff({key:'blDr',name:'調劑',turns:9999,good:true,mods:{dr:.2}}); log('　我方全體免傷 +20%（晶化三）'); } } },
  blUlt:{ name:'三稜鏡的背後', attack:true, desc:c=>c&&c.crystal?`對單體造成 柏琳娜生命值×20%＋反射條×30% 魔法傷害，本次攻擊必定爆擊。`:`對單體造成 柏琳娜生命值×15% 魔法傷害，本次攻擊必定爆擊。`,
    use(c){ if(c.crystal){ dealDamage(c,T(),1,{base:c.maxHp*.2+(c.prism||0)*.3,type:'magic',ult:true,forceCrit:true,label:'大招・虹稜鏡'}); }
      else dealDamage(c,T(),.15,{base:c.maxHp,type:'magic',ult:true,forceCrit:true,label:'大招'}); } },
});

;
'use strict';
// 卡爾（1.6下半）
CHARS.karl={ name:'卡爾', ver:'1.6下半', star:5, elem:'光', gender:'男性', tags:'增益/輔助', color:'#bef264',
  hp:1000, atk:110, def:60, cr:.1, cd:.5,
  passives:[
    ['綠樹盎然','敵人入場獲得一顆幼苗（不可驅散、不可免疫），分五階段且效果累加：初長 我方對其爆率 +5%／發育 改為 +15%／小樹 我方魔法傷害 +10%／成樹 改為 +20%／老樹 全部效果翻倍。'],
    ['植物標記','我方攻擊成樹（含老樹）階段的敵人，爆擊傷害 +20%。'] ],
  res:c=>`幼苗：${E().map(e=>TREE[e.tree||0]).join('・')}`,
  skills:['kaS1','kaS2'], ult:'kaUlt',
  look:{hair:['#fef08a','#a16207'],eye:'#4d7c0f',outfit:'#ecfccb',trim:'#84cc16',accent:'#fde047',short:true,
    front:`<path d="M84 104 L84 80" stroke="#65a30d" stroke-width="2"/><path d="M84 86 q-9 -4 -10 -12 q9 2 10 12z M84 82 q8 -5 9 -13 q-9 3 -9 13z" fill="#84cc16"/>
    <rect x="77" y="100" width="14" height="8" rx="2" fill="#a16207"/>`} };

Object.assign(SKILLS,{
  kaS1:{ name:'呵護', attack:true, desc:()=>`單體 攻擊×185% 魔法傷害，並使該敵人的幼苗進入下一階段。`,
    use(c){ const t=T(); dealDamage(c,t,1.85,{type:'magic'}); treeGrow(t,1); } },
  kaS2:{ name:'強化植被', attack:true, desc:()=>`單體 攻擊×185% 魔法傷害；若敵人處在老樹階段，防禦 -13%，持續兩回合。`,
    use(c){ const t=T(); dealDamage(c,t,1.85,{type:'magic'}); if(t.alive&&t.tree>=5){ addBuff(t,{key:'karlDef',name:'植被',turns:2,good:false,mods:{defPct:-.13}}); floatText(t,'防禦↓','info'); } } },
  kaUlt:{ name:'養分供給', desc:()=>`敵方全體的幼苗立刻提高三個階段。`,
    use(c){ E().forEach(e=>treeGrow(e,3)); } },
});

;
'use strict';
// 泰普荷（1.7上半）
CHARS.tephe={ name:'泰普荷', ver:'1.7上半', star:5, elem:'火', gender:'女性', tags:'燃燒/副C/輔助', color:'#f97316',
  hp:1000, atk:115, def:55, cr:.15, cd:.55,
  passives:[
    ['火花','敵人燃燒達到 30 層時，泰普荷進入「火熱」：物理傷害 +25%、焰刀燃燒層數翻倍（永久）。<br>燃燒：每層於回合結束造成 基礎攻擊×30% 物理傷害；敵人回合開始消耗 3 層（超過 20 層消耗翻倍）；上限 30 層。'],
    ['魅力於此','任一敵人燃燒達到 10／20／30 層時，泰普荷攻擊力 +500／2000／3500（達成一次即永久）。'] ],
  init:c=>{ c.tepLvl=0; c.flatAtk=0; c.hot=false; if(c.crystal) Object.assign(c,{fireChar:true,fireOver:0,effUp:0}); /* 入場 50 層薪火在 fireLink（全隊共用） */ },
  res:c=>c.crystal?`薪火 ${c.fire}/${tpCap(c)}${c.fireOver?`（溢出儲存 ${c.fireOver}/40）`:''}・效率 ×${tpEff(c).toFixed(2)}・全隊攻擊 +${pct(tpAtk(c))}・自身攻擊 +${tpFlat(c)}${c.hot?'・🔥火熱':''}`:`攻擊 +${c.flatAtk}${c.hot?'・🔥火熱':''}`,
  dmgMod:(c,t,opt)=>c.hot&&(opt.type||'phys')==='phys'?(c.crystal?.35:.25):0,
  turnStart(c){ if(c.crystal) tpSync(c); },   // 薪火是全隊共用，被貝利爾、莎拉諾娃改動後在回合開始重算攻擊加成   // 新上場的隊友也拿到全隊攻擊加成
  onDamage(self,src,tgt,info){ if(info.dot||!tgt.alive||!hasBuff(src,'superFlame')||src.flameUsed) return; src.flameUsed=true; addBurn(tgt,3,self); },
  skills:['tpS1','tpS2'], ult:'tpUlt',
  look:{hair:['#fdba74','#9a3412'],eye:'#dc2626',outfit:'#431407',trim:'#f97316',accent:'#fbbf24',
    front:`<path d="M80 100 L88 40" stroke="#fef3c7" stroke-width="2.5"/><path d="M88 40 q6 8 0 16 q8 -10 0 -16z M86 52 q7 6 2 14 q7 -9 -2 -14z" fill="#f97316"/>
    <path d="M16 30 q4 8 -1 14 q8 -6 1 -14z" fill="#fb923c"/>`} };

// ---- 晶化：戲劇性燃燒（泰普荷自己的薪火） ----
const tpCap=c=>fireCap();   // 全隊共用薪火上限
const tpEff=c=>1+(c.hot?.25:0)+(c.effUp||0);
const tpAtk=c=>c.fire>70?.35:c.fire>50?.25:c.fire>30?.15:0;   // 晶化二：我方薪火 >30／50／70 → 全隊攻擊 +15／25／35%
const tpFlat=c=>(c.fire>70?400:c.fire>50?200:c.fire>30?100:0)*NUMK;   // 晶化二：同門檻，泰普荷自身再 +500／1000／2000 攻擊力
function tpSync(c){ const v=tpAtk(c); c.flatAtk=tpFlat(c); aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='tpDrama'); if(b) b.mods={atkPct:v}; else addBuff(a,{key:'tpDrama',name:'戲劇性燃燒',turns:9999,good:true,dispellable:false,mods:{atkPct:v}}); }); }
function tpGain(c,n){   // 疊一層燃燒 → 一層薪火（乘效率），滿了存進溢出（最多 40）
  if(!c||!c.alive||!c.crystal||n<=0) return;
  const g=Math.max(1,Math.round(n*tpEff(c))), add=Math.min(g,Math.max(0,tpCap(c)-c.fire)), over=Math.min(g-add,40-c.fireOver);
  c.fire+=add; c.fireOver+=Math.max(0,over); if(add) floatText(c,`薪火 +${add}`,'info'); tpSync(c);
}
function tpRelease(c){ if(!c.fireOver) return; const n=c.fireOver; c.fireOver=0; c.fire=Math.min(tpCap(c),c.fire+n); log(`🔥 ${c.name}【晶化二】溢出儲存的 ${n} 層薪火一口氣返回（薪火 ${c.fire}）`); tpSync(c); }
Object.assign(SKILLS,{
  tpS1:{ name:'焰刀', attack:true, desc:c=>c&&c.crystal?`群體 攻擊×175% 物理傷害，給敵人 5 層燃燒（火熱時翻倍為 10 層），並降低物理防禦 25%（兩回合）。`:`單體 攻擊×175% 物理傷害，給敵人 3 層燃燒（火熱時翻倍為 6 層）。`,
    use(c){ if(c.crystal){ E().forEach(e=>{ dealDamage(c,e,1.75); addBuff(e,{key:'tpCut',name:'焰刀',turns:2,good:false,mods:{physDefDown:.25}}); addBurn(e,c.hot?10:5,c); }); return; }
      const t=T(); dealDamage(c,t,1.75); addBurn(t,c.hot?6:3,c); } },
  tpS2:{ name:'一杯之舞', desc:()=>`全隊獲得三回合「超火焰」：攻擊敵人時賦予 3 層燃燒（每人每回合只能觸發一次）。`,
    use(c){ teamBuff({key:'superFlame',name:'超火焰',turns:3,good:true,mods:c.crystal?{critRate:.2,critDmg:.35}:undefined});
      if(c.crystal){ if(!c.effUp){ c.effUp=.1; log(`　${c.name} 薪火效率 +10%`); } log('　超火焰期間我方爆率 +20%、爆傷 +35%（晶化三）'); } } },
  tpUlt:{ name:'黑夜的光明', attack:true, desc:c=>c&&c.crystal?`（不佔行動格）立刻消耗一半薪火，對敵方全體造成 消耗薪火（最多 70）×35% 攻擊力物理傷害，之後全體敵人 +10 層燃燒；溢出儲存的薪火一口氣返回。`:`對敵方全體造成 燃燒層數×15% 攻擊力物理傷害；之後全體敵人 +5 層燃燒，主目標再 +5 層；接下來三回合敵人每回合開始 +2 層燃燒。`,
    use(c){ const t=T();
      if(c.crystal){ const n=Math.floor(c.fire/2), k=Math.min(70,n), atk=stat(c,'atk'); c.fire-=n;   // 傷害用消耗薪火前的攻擊力
        tpSync(c); log(`🔥 ${c.name} 消耗 ${n} 層薪火（倍率 ${k*35}%）`);
        if(k) E().forEach(e=>dealDamage(c,e,k*.35,{ult:true,base:atk,label:`大招・薪火×${k}`})); E().forEach(e=>addBurn(e,10,c)); tpRelease(c); return; }
      E().forEach(e=>{ if(e.burn>0) dealDamage(c,e,e.burn*.15,{ult:true,label:`大招・燃燒×${e.burn}`}); });
      E().forEach(e=>addBurn(e,5,c)); if(t&&t.alive) addBurn(t,5,c);
      E().forEach(e=>addBuff(e,{key:'tepNight',name:'黑夜',turns:3,good:false,dispellable:false})); } },
});

;
'use strict';
// 多巴琳娜（1.7下半）＋ 2.7 晶化「月黑風高」
// 死血：設計稿以萬為單位，本作血量約 1000，門檻都乘上 HPK（1000→100、500→50、200→20）
const DB_CHUNK=1000*HPK, DB_INJECT=500*HPK, DB_ALLY=200*HPK;
const dbCrys=()=>allies.find(a=>a.id==='dobalina'&&a.crystal);
function dbConsume(n){ const k=Math.min(n,Math.floor(state.deadBlood||0)); if(k<=0) return 0;
  state.deadBlood-=k; state.dbUlt=Math.min(.45,(state.dbUlt||0)+k*.000005/HPK); return k; }   // 每點死血 0.0005%（依 HPK 換算），最多 45%
// 晶化三：失去全隊當前 15% 生命，再消耗 1000 死血、回復「消耗量×5」的生命（平均分給存活隊友）
function dbSkillCost(c){
  aliveAllies().forEach(a=>burnHp(a,.15));
  if((state.deadBlood||0)<DB_CHUNK){ log(`🩸 ${c.name} 死血不足 ${DB_CHUNK}，這次沒有回復`); return; }
  const k=dbConsume(DB_CHUNK), live=aliveAllies(), each=Math.round(k*5/live.length);
  live.forEach(a=>heal(c,a,each*(a.hpGrow||1)));   // 死血是換算過的量，回復時乘回等級增幅
  log(`🩸 ${c.name} 消耗 ${k} 死血，我方共回復 ${k*5}`);
}

CHARS.dobalina={ name:'多巴琳娜', ver:'1.7下半', star:5, elem:'光', gender:'女性', tags:'燒血/輸出', color:'#fde047',
  hp:1050, atk:120, def:55, cr:.15, cd:.6,
  passives:[
    ['真實性','入場生命上限 +15%，並獲得兩點大招點數。'],
    ['咬牙','處在大招增幅狀態時，我方任何人主動失去生命值都計算一次，自身傷害 +20%（單回合最多 15 次）。'] ],
  init:c=>{ c.bite=0; c.dbCd=0;
    if(c.crystal){ c.ult=4; }                                       // 晶化一：入場獲得四點大招點數
    else { c.maxHp=Math.round(c.maxHp*1.15); c.hp=c.maxHp; c.ult=2; } },
  battleStart(c){ if(!c.crystal) return; state.deadBlood=0; state.dbUlt=0;
    state.dbHpPct=.15; recalcAllHp(); allies.forEach(a=>a.hp=a.maxHp); log(`🩸 ${c.name}【月黑風高】我方生命 +15%，開啟死血容器`); },
  res:c=>c.crystal?`死血 ${Math.floor(state.deadBlood||0)}・大招增傷 +${pct(state.dbUlt||0)}・爆傷 +${pct(c.dbCd)}${hasBuff(c,'dbAmpSelf')?'・🌙增幅':''}`
    :`咬牙 ${c.bite}/15${hasBuff(c,'dbAmpSelf')?'・🌙增幅':''}`,
  // 隊伍左方的死血容器
  gauge:c=>c.crystal?`<div class="dbGauge" title="死血：我方每失去 1 點生命 +1。回合結束時每滿 ${DB_CHUNK} 點消耗一次，換成我方大招傷害（目前 +${pct(state.dbUlt||0)}，最多 45%）">
      <b>死血</b><i style="height:${Math.min(100,(state.deadBlood||0)/(DB_CHUNK*5)*100)}%"></i><span>${Math.floor(state.deadBlood||0)}</span><small>大招 +${pct(state.dbUlt||0)}</small></div>`:'',
  onTeamHpLoss(self,who,n){ if(self.crystal) state.deadBlood=(state.deadBlood||0)+n; },
  turnStart(c){ c.bite=0;
    if(c.crystal&&hasBuff(c,'dbAmpSelf')){ state.deadBlood=(state.deadBlood||0)+DB_INJECT; addUlt(c,1); log(`🌙 ${c.name} 增幅期間：注入 ${DB_INJECT} 死血、大招點 +1`); } },
  onAnyHpLoss(self){ if(!self.crystal&&hasBuff(self,'dbAmpSelf')&&self.bite<15) self.bite++; },
  // 晶化四：增幅期間隊友行動，消耗 200 死血讓自己爆傷 +1%（最多 15%）
  onCast(self,user,sk,isUlt,passive){
    if(!self.crystal||passive||user===self||!hasBuff(self,'dbAmpSelf')||self.dbCd>=.15) return;
    if(dbConsume(DB_ALLY)>=DB_ALLY){ self.dbCd=Math.min(.15,self.dbCd+.01); self.permCritDmg=self.dbCd; }
  },
  dmgMod:c=>c.crystal?0:c.bite*.2,
  endTurn(c){
    // 晶化二：每回合依死血每滿 1000 點提高一次大招傷害
    if(c.crystal){ const n=Math.floor((state.deadBlood||0)/DB_CHUNK); if(n>0&&(state.dbUlt||0)<.45){ const k=dbConsume(n*DB_CHUNK); log(`🩸 ${c.name}【死血】消耗 ${k}，我方大招傷害 +${pct(state.dbUlt)}`); } }
    if(!hasBuff(c,'dbAmpSelf')||!E().length) return;
    log(`🌙 ${c.name}【破碎的月亮】回合結束追擊`); anim(c,'lunge'); banner('多巴琳娜・追擊 破碎的月亮',CHARS.dobalina.color);
    E().forEach(e=>dealDamage(c,e,2.95,{chase:true,label:'破碎的月亮'})); chaseEvent(c);
  },
  skills:['dbS1','dbS2'], ult:'dbUlt',
  look:{hair:['#fef3c7','#ca8a04'],eye:'#7c2d12',outfit:'#1c1917',trim:'#facc15',accent:'#ef4444',
    front:`<path d="M84 30 A12 12 0 1 0 92 52 A9 9 0 1 1 84 30Z" fill="#fde047"/><path d="M86 36 L82 44 L88 46" stroke="#1c1917" stroke-width="1.2" fill="none"/>`} };

Object.assign(SKILLS,{
  dbS1:{ name:'好手段', attack:true, desc:c=>c&&c.crystal?`【晶化】我方全體失去當前 15% 生命，消耗 ${DB_CHUNK} 死血回復我方「消耗量×5」的生命；單體 攻擊×195% 物理傷害。`:`失去當前 10% 生命，單體 攻擊×195% 物理傷害。`,
    use(c){ if(c.crystal) dbSkillCost(c); else burnHp(c,.1); dealDamage(c,T(),1.95); } },
  dbS2:{ name:'每個夜晚', desc:c=>c&&c.crystal?`【晶化】我方全體失去當前 15% 生命，消耗 ${DB_CHUNK} 死血回復我方「消耗量×5」的生命；指定一名隊友物理傷害 +25%、爆傷 +25%，持續兩回合。`:`失去當前 10% 生命，指定一名隊友物理傷害 +25%、爆傷 +25%，持續兩回合。`,
    use(c){ if(c.crystal) dbSkillCost(c); else burnHp(c,.1); const o=matePick(c);
      addBuff(o,{key:'dbNight',name:'夜晚',turns:2,good:true,mods:{physDmg:.25,critDmg:.25}}); floatText(o,'夜晚','info'); log(`${c.name} 強化 ${o.name}`); } },
  dbUlt:{ name:'破碎的月亮', desc:c=>c&&c.crystal?`【晶化】我方全體失去當前 35% 生命並進入三回合增幅：防禦 +70%、攻擊 +40%；期間每回合注入 ${DB_INJECT} 死血、自身大招點 +1，隊友行動時消耗 ${DB_ALLY} 死血讓自身爆傷 +1%（最多 15%）；回合結束追擊一次 全體 攻擊×295%。`
      :`我方全體失去當前 15% 生命並進入三回合增幅：防禦 +40%、攻擊 +25%；增幅期間回合結束追擊一次，全體 攻擊×295% 物理傷害。`,
    use(c){ aliveAllies().forEach(a=>burnHp(a,c.crystal?.35:.15));
      teamBuff({key:'dbAmp',name:'碎月',turns:3,good:true,mods:c.crystal?{defPct:.7,atkPct:.4}:{defPct:.4,atkPct:.25}});
      addBuff(c,{key:'dbAmpSelf',name:'增幅',turns:3,good:true,dispellable:false}); } },
});

;
'use strict';
// 塞米菈（1.8嘉年華限定）
CHARS.semira={ name:'塞米菈', ver:'1.8嘉年華限定', star:5, elem:'水', gender:'女性', tags:'輸出/單體/爆發', color:'#38bdf8',
  hp:980, atk:125, def:50, cr:.15, cd:.6,
  passives:[
    ['紀錄儀表','擁有 10 格靈光，每施放一次技能 +1 格。每消耗 1 格靈光，自身爆傷 +7%（當回合疊加，下一回合消失）。'],
    ['儲存裝置','回合結束時，本回合沒有施放的技能1／技能2 會被儲存；每儲存一個技能 +1 格靈光。'] ],
  init:c=>{ c.light=0; c.stored=[]; c.semiCd=0; c.cast1=false; c.cast2=false; c.s2Store=false; },
  res:c=>`靈光 ${c.light}/10・存 距離×${c.stored.filter(k=>k==='S1').length} 尺標×${c.stored.filter(k=>k==='S2').length}`,
  turnStart(c){ c.semiCd=0; c.cast1=c.cast2=false; c.s2Store=false; },
  onCast(self,user,sk,isUlt,passive){
    if(user!==self||passive||isUlt) return;
    self.light=Math.min(10,self.light+1); if(sk===SKILLS.smS1) self.cast1=true; else self.cast2=true;
  },
  endTurn(c){ if(!c.cast1) semiStore(c,'S1'); if(!c.cast2) semiStore(c,'S2'); },
  skills:['smS1','smS2'], ult:'smUlt',
  look:{hair:['#bae6fd','#0369a1'],eye:'#0ea5e9',outfit:'#f0f9ff',trim:'#0284c7',accent:'#7dd3fc',
    front:`<g transform="rotate(-30 84 70)"><rect x="80" y="40" width="7" height="56" fill="#e0f2fe" stroke="#0284c7"/>
    <path d="M80 48 h3 M80 56 h4 M80 64 h3 M80 72 h4 M80 80 h3 M80 88 h4" stroke="#0369a1" stroke-width=".8"/></g>`} };

Object.assign(SKILLS,{
  smS1:{ name:'距離', attack:true, desc:()=>`本次爆率 +20%，單體 攻擊×155% 魔法傷害。（大招中打出時，每打出一發倍率再疊加 +10%）`,
    use(c){ dealDamage(c,T(),1.55,{type:'magic',critRateBonus:.2}); } },
  smS2:{ name:'尺標', attack:true, desc:()=>`對兩名敵人 攻擊×120% 魔法傷害，給予兩回合「裂痕」：魔法防禦 -20%。並額外儲存一次技能1（每回合一次）。`,
    use(c){ twoTargets().forEach(t=>{ dealDamage(c,t,1.2,{type:'magic'}); crack(t); }); if(!c.s2Store){ c.s2Store=true; semiStore(c,'S1'); } } },
  smUlt:{ name:'釋放靈性', attack:true, desc:c=>`本回合爆率 +25%，把儲存的技能依序打出來，每打出一個消耗一格靈光，直到沒有儲存或沒有靈光。${c?`（目前 ${c.stored.length} 個、靈光 ${c.light}）`:''}`,
    use(c){ addBuff(c,{key:'semiUlt',name:'靈性',turns:1,good:true,mods:{critRate:.25}});
      let n=0, k=0; c.casting='skill';
      while(c.stored.length&&c.light>0&&E().length){ const s=c.stored.shift(); c.light--; c.semiCd+=.07; k++; semiraFire(c,s,s==='S1'?++n:0,k-1); }
      c.casting='ult'; log(`${c.name} 打出 ${k} 個儲存技能`); } },
});

;
'use strict';
// 索斯（1.8下半，改版）
// 激昂之心：技能視作大招（吃得到大招增傷、全隊大招增傷、全隊大招穿透）；身上每有 1 點大招點，大招傷害 +30%
// 以身入局：每放完一次技能疊 1 點脈絡（最多 4 點）；下一次放完大招時，大招點上限 +脈絡數，持續三回合
// 熱烈（大招後四回合）：魔法傷害 +25%、每回合首次技能免費、可行動三次、大招點鎖定不被消耗（期間不能再放大招），結束時清空
const soHeat=c=>hasBuff(c,'soHeat');
const soAttack=(c,opt)=>Object.assign({type:'magic',ultLike:true},opt);

CHARS.sos={ name:'索斯', ver:'1.8下半', star:5, elem:'木', gender:'男性', tags:'技能/大招/輸出', color:'#22c55e',
  hp:1100, atk:115, def:60, cr:.15, cd:.55,
  passives:[
    ['激昂之心','技能視作大招，可以吃到大招類的增益。身上每有 1 點大招點數，大招傷害 +30%。'],
    ['以身入局','入場獲得兩點大招能量。每放完一次技能疊加 1 點脈絡（最多四點）；下一次放完大招時，每點脈絡讓自身大招點數格 +1，持續三回合。'] ],
  init:c=>{ c.ult=2; c.vein=0; c.capBonus=0; c.chain=0; c.soVision=0; c.heatOn=false; },
  res:c=>`脈絡 ${c.vein}${hasBuff(c,'soCap')?`・大招格 +${c.capBonus}`:''}${c.soVision?`・視野 ${c.soVision}`:''}${soHeat(c)?'・🔥熱烈（大招點鎖定）':''}`,
  // 大招（含視作大招的技能）每點大招點 +30%；熱烈時魔法 +25%；威風凜凜視野時技能 +35%
  dmgMod(c,t,opt){
    let b=0;
    if(opt.ult||opt.ultLike) b+=c.ult*.3;
    if(soHeat(c)&&opt.type==='magic') b+=.25;
    if(opt.ultLike&&!opt.ult&&c.soVision>0) b+=.35;
    return b;
  },
  onCast(self,user,sk,isUlt){ if(user===self&&sk.attack&&self.soVision>0) self.soVision--; },
  turnStart(c){
    if(c.heatOn&&!soHeat(c)){ c.heatOn=false; c.ult=0; log(`🔥 ${c.name} 熱烈結束，大招點數清空`); floatText(c,'大招點清空','info'); }
    c.ult=Math.min(c.ult,ultCap(c));   // 擴格結束時多出的點數收回
  },
  skills:['soS1','soS2'], ult:'soUlt',
  look:{hair:['#86efac','#14532d'],eye:'#15803d',outfit:'#14532d',trim:'#22c55e',accent:'#fde047',short:true,bulky:true,mouth:'M46.5 56 L53.5 56',
    front:`<circle cx="84" cy="78" r="8" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/><path d="M78 76 h12 M78 80 h12" stroke="#7f1d1d"/>`} };

// 放完技能：疊 1 點脈絡
function soVein(c){ if(c.vein<4){ c.vein++; floatText(c,'脈絡 +1','info'); } }

Object.assign(SKILLS,{
  soS1:{ name:'格鬥之路', attack:true, free:c=>soHeat(c),
    desc:c=>`單體 攻擊×200% 魔法傷害，本次爆率 +35%；連續行動時，每連續一次倍率再 +10%。${c&&c.chain?`（目前連續 ${c.chain}）`:''}`,
    use(c){ c.chain=state.lastActor===c?(c.chain||0)+1:0;
      const m=2+.1*c.chain; if(c.chain) log(`${c.name} 連續行動 ${c.chain} 次，倍率 ${Math.round(m*100)}%`);
      dealDamage(c,T(),m,soAttack(c,{critRateBonus:.35})); soVein(c); } },
  soS2:{ name:'威風凜凜', ultGain:1, free:c=>soHeat(c),
    desc:()=>`自身獲得三層視野和一點大招能量：技能傷害 +35%，每次攻擊後 -1 層。`,
    use(c){ c.soVision+=3; addUlt(c,1); floatText(c,'視野 +3・大招 +1','info'); log(`${c.name} 獲得三層視野（目前 ${c.soVision}）`); soVein(c); } },
  soUlt:{ name:'一拳定音', attack:true, keepUlt:true, noRecast:c=>soHeat(c),
    desc:c=>`單體 攻擊×500% 魔法傷害，自身進入四回合「熱烈」：魔法傷害 +25%、每回合首次技能不佔行動格、可以行動三次；期間大招點數鎖定不被消耗（也不能再放大招），熱烈結束時清空。放完時依脈絡擴充大招點數格，持續三回合。${c?`（目前脈絡 ${c.vein}）`:''}`,
    use(c){
      dealDamage(c,T(),5,{type:'magic',ult:true,label:'大招'});
      addBuff(c,{key:'soHeat',name:'熱烈',turns:4,good:true,dispellable:false}); c.heatOn=true;
      if(c.vein>0){ c.capBonus=c.vein; c.vein=0; addBuff(c,{key:'soCap',name:'擴格',turns:3,good:true,dispellable:false});
        log(`${c.name}【以身入局】大招點數格 +${c.capBonus}（三回合）`); }
      log(`🔥 ${c.name} 進入熱烈：大招點鎖定在 ${c.ult} 點`); } },
});

;
'use strict';
// 珍珠（1.9上半）
CHARS.pearl={ name:'珍珠', ver:'1.9上半', star:5, elem:'光', gender:'女性', tags:'燃燒/大招/範圍/輸出', color:'#fda4af',
  hp:1050, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['斧頭下的秘密','攻擊燃燒達 10／20／30 層的敵人時，自身物理傷害 +15／20／25%。'],
    ['主宰者','自身免疫持續傷害。自身每攜帶 5 層燃燒，穿透 +5%（最高 25%）。'] ],
  init:c=>{ c.burn=0; },
  res:c=>`自身燃燒 ${c.burn}・穿透 +${pct(pearlPen(c))}`,
  dmgMod:(c,t,opt)=>{ if(t.isAlly||(opt.type||'phys')!=='phys') return 0; const b=t.burn||0; return b>=30?.25:b>=20?.2:b>=10?.15:0; },
  turnStart(c){ if(hasBuff(c,'pearlRage')){ c.burn+=2; floatText(c,'🔥+2','info'); } },
  skills:['prS1','prS2'], ult:'prUlt',
  look:{hair:['#fff1f2','#e11d48'],eye:'#be123c',outfit:'#fff7ed',trim:'#fb7185',accent:'#fecdd3',
    front:`<path d="M84 100 L84 34" stroke="#78350f" stroke-width="3"/><path d="M84 36 Q98 40 96 56 Q90 50 84 52Z" fill="#e5e7eb" stroke="#9ca3af"/>`} };

Object.assign(SKILLS,{
  prS1:{ name:'頭骨剝削', attack:true, desc:()=>`單體 攻擊×175% 物理傷害，給敵人 4 層燃燒。敵人燃燒中：本次爆率 +15%。自身燃燒 ≥3：消耗 3 層，本次爆傷 +15%。`,
    use(c){ const t=T(), burning=(t.burn||0)>0, self3=c.burn>=3; if(self3) c.burn-=3;
      dealDamage(c,t,1.75,{pen:pearlPen(c),critRateBonus:burning?.15:0,critDmgBonus:self3?.15:0}); addBurn(t,4,c); } },
  prS2:{ name:'崩潰一線', desc:()=>`自身立即獲得 5 層燃燒；兩回合內每回合開始再獲得 2 層燃燒，防禦 +20%。`,
    use(c){ c.burn+=5; floatText(c,'🔥+5','info'); addBuff(c,{key:'pearlRage',name:'崩潰',turns:2,good:true,mods:{defPct:.2}}); } },
  prUlt:{ name:'以血為歡樂', attack:true, desc:c=>`消耗自身燃燒（最多 10 層），每層倍率 +15%；全體 攻擊×550% 物理傷害，並把主目標最多 10 層燃燒轉移到自己身上。${c?`（目前 ${c.burn} 層）`:''}`,
    use(c){ const n=Math.min(10,c.burn); c.burn-=n; const t=T(), pen=pearlPen(c);
      E().forEach(e=>dealDamage(c,e,5.5+.15*n,{ult:true,pen,label:`大招・燃燒×${n}`}));
      if(t&&t.alive&&t.burn){ const k=Math.min(10,t.burn); t.burn-=k; c.burn+=k; floatText(c,`🔥+${k}`,'info'); log(`${c.name} 吸走 ${t.name} ${k} 層燃燒`); } } },
});

;
'use strict';
// 納波波（1.9下半）
CHARS.napo={ name:'納波波', ver:'1.9下半', star:5, elem:'土', gender:'女性', tags:'反傷/生存/輔助', color:'#d6a77a',
  hp:1250, atk:100, def:85, cr:.1, cd:.5,
  passives:[
    ['選擇性','隊伍中有土／水隊友時，入場獲得一點大招能量。'],
    ['振奮','我方防禦 +30%；處在反傷狀態下再獲得 20% 免傷。納波波被攻擊時自動施放一次波波鴿。'] ],
  battleStart(c){ if(allies.some(a=>a!==c&&isEW(a))){ addUlt(c,1); log(`${c.name}【選擇性】有土／水隊友，大招點 +1`); } },
  onAttacked(self,victim){ if(victim===self&&self.alive) napoReflect(self,true); },
  res:c=>`反傷 45%${hasBuff(c,'napoReflect')?'・啟動中':''}`,
  skills:['nbS1','nbS2'], ult:'nbUlt',
  look:{hair:['#e7e5e4','#57534e'],eye:'#78350f',outfit:'#d6d3d1',trim:'#78716c',accent:'#fbbf24',
    front:`<ellipse cx="84" cy="80" rx="8" ry="6" fill="#e5e7eb" stroke="#6b7280"/><circle cx="90" cy="74" r="4" fill="#e5e7eb" stroke="#6b7280"/><path d="M93 74 l3 1 l-3 1z" fill="#f59e0b"/><circle cx="91" cy="73" r=".8"/>`} };

Object.assign(SKILLS,{
  nbS1:{ name:'波波“鴿”', ultGain:1, desc:()=>`我方全體獲得兩回合反傷：反彈 45% 受到的傷害；土／水隊友防禦再 +25%。主動施放額外獲得一點大招能量。`,
    use(c){ napoReflect(c,false); addUlt(c,1); } },
  nbS2:{ name:'轟炸“雞”', attack:true, desc:()=>`群體 攻擊×200% 物理傷害，敵方造成的傷害 -25%，持續兩回合。`,
    use(c){ E().forEach(e=>{ dealDamage(c,e,2.0); addBuff(e,{key:'napoWeak',name:'轟炸',turns:2,good:false,mods:{dmgPct:-.25}}); }); } },
  nbUlt:{ name:'秘笈遊戲技巧', desc:()=>`全體恢復 攻擊×350% 生命，獲得兩層「秘笈」：傷害 +35%，攻擊後 -1 層；土／水隊友使用時再 +20% 穿透。`,
    use(c){ aliveAllies().forEach(a=>{ heal(c,a,stat(c,'atk')*3.5); a.secret=2; }); } },
});

;
'use strict';
// 水晶迪斯可（2.0上半）
const DS_MAX=100, dsUltTune=(c,lv)=>adjMult(lv,c), ADJ_NAME=['','一','二','三','四'];
CHARS.disco={ name:'水晶迪斯可', ver:'2.0上半', star:5, elem:'光', gender:'女性', tags:'輔助/調節/增益', color:'#e879f9',
  hp:1000, atk:110, def:55, cr:.15, cd:.55,
  passives:[
    ['能量獲取','我方所有技能被賦予「調節」：調節一＝原倍率、調節二＝倍率 ×1.15、調節三＝倍率 ×1.3（調節只持續一回合）。我方以調節二／三施放技能時，迪斯可獲得 1／2 點大招點。'],
    ['夜光迪斯可','黑夜能量超過 10／20／30 時，我方技能與追擊傷害 +15／25／35%。'] ],
  init:c=>{ c.night=0; c.nightT=0; c.dance=0; c.torn=0; c.slip=false; },
  res:c=>{ const lv=adjLevel(c,'dsUlt'); return `黑夜能量 ${c.night}/${DS_MAX}・技能與追擊 +${pct(discoNight(c))}`+(c.crystal?`・舞蹈 ${c.dance}・大招倍率 ${800+c.torn*100}%・大招調節 ×${dsUltTune(c,lv).toFixed(2)}`:''); },
  turnStart(c){ c.slip=true; },
  // 晶化：舞蹈每層 +0.6% 魔法穿透、+1% 魔法獨立創傷；自己的調節也作用在大招。數字是使用者的原設計，不要自行下修
  penMod:(c,type)=>c.crystal&&type==='magic'?Math.min(.9,c.dance*.006):0,
  dmgMul(c,opt,type){ if(!c.crystal||type!=='magic') return 1; let m=1+c.dance*.01; if(opt.ult){ const lv=adjLevel(c,'dsUlt'); m*=(1+.25*lv)*dsUltTune(c,lv); } return m; },
  dmgMod:(c,t,opt)=>c.crystal&&opt.ult&&adjLevel(c,'dsUlt')>=2?.25:0,
  skills:['dsS1','dsS2'], ult:'dsUlt',
  look:{hair:['#f5d0fe','#a21caf'],eye:'#c026d3',outfit:'#1e1b4b',trim:'#e879f9',accent:'#fde047',
    front:`<circle cx="84" cy="30" r="9" fill="#cbd5e1" stroke="#64748b"/><path d="M75 30 h18 M84 21 v18 M78 24 l12 12 M90 24 l-12 12" stroke="#f0abfc" stroke-width=".7"/>
    <path d="M84 21 V8" stroke="#94a3b8"/>`} };

Object.assign(SKILLS,{
  dsS1:{ name:'與我同行', desc:()=>'',
    use(c){ const was=c.night; c.night=Math.min(DS_MAX,was+(c.crystal?10:7)); c.nightT=3; floatText(c,`黑夜能量 +${c.night-was}`,'info');
      if(!c.crystal) return teamBuff({key:'discoCr',name:'同行',turns:999,good:true,mods:{critRate:.25}});
      c.dance+=c.night-was; const k=c.night>30?2:1;
      aliveAllies().forEach(a=>{ a.buffs=a.buffs.filter(b=>b.key!=='dsJoy'); addBuff(a,{key:'dsJoy',name:'告白之舞',turns:3,good:true,mods:{critRate:.4*k,critDmg:.2*k}}); });
      addBuff(c,{key:'dsVow',name:'告解',turns:3,good:true}); } },
  dsS2:{ name:'不醉不歸', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),1.95,{type:'magic'});
      if(c.crystal) return aliveAllies().forEach(a=>{ a.dsLong=Math.min(3,(a.dsLong||0)+2); a.dsLongT=2; floatText(a,`調節${ADJ_NAME[adjLevel(a,a.skills[0])]}`,'info'); });
      const f=allies[0]; if(f&&f.alive){ f.adj=Math.min(2,(f.adj||0)+1); floatText(f,'調節 +1','info'); } } },
  dsUlt:{ name:'環狀光線下的狂歡', attack:true, desc:()=>'',
    use(c){
      if(c.crystal){ const n=E().reduce((s,e)=>s+dispel(e,99),0); c.torn=Math.min(4,c.torn+n);   // 每驅散一個增益，倍率永久 +100%（最多 +400%）
        E().forEach(e=>dealDamage(c,e,8+c.torn,{type:'magic',ult:true,critDmgBonus:.25,label:'大招'}));
        aliveAllies().forEach(a=>{ a.dsAdj=2; floatText(a,`調節${ADJ_NAME[adjLevel(a,a.skills[0])]}`,'info'); }); return; }
      E().forEach(e=>dealDamage(c,e,4.0,{type:'magic',ult:true,label:'大招'})); aliveAllies().forEach(a=>{ a.adj=2; floatText(a,'調節三','info'); }); E().forEach(e=>dispel(e,99)); } },
});

;
'use strict';
// 方赫（2.0下半）
CHARS.fangh={ name:'方赫', ver:'2.0下半', star:5, elem:'水', gender:'男性', tags:'中毒/輔助', color:'#2dd4bf',
  hp:1000, atk:115, def:55, cr:.15, cd:.55,
  passives:[
    ['化學溶劑','我方中毒可以爆擊；我方任何攻擊命中敵人時，給敵人 2 層中毒（持續兩回合），同一人同一次行動對同一個敵人只疊一次。中毒：每層於回合結束造成 基礎攻擊×20% 真實傷害。'],
    ['平衡轉化','我方全體大招點數儲存槽 +4（可存到 8 點，一次大招仍消耗 4 點）；入場獲得一點大招點數。'] ],
  init:c=>{ c.ult=1; },
  res:c=>`敵方中毒 ${E().reduce((s,e)=>s+poisonN(e),0)}${state.fangDomain?`・領域 ${state.fangDomain}`:''}`,
  onDamage(self,src,tgt,info){ if(info.dot||!tgt.alive) return;
    const act=[state.turn,state.phase,state.actSeq,atkSeq,state.acting&&state.acting.name].join('|'), got=tgt.fhGot=tgt.fhGot||{};   // 這一次行動（多段攻擊只算一次）
    if(got[src.id]===act) return; got[src.id]=act; addPoison(tgt,2,2,self,true); },
  turnStart(c){ if(state.fangDomain>0) E().forEach(e=>addPoison(e,2,2,c)); },
  skills:['fhS1','fhS2'], ult:'fhUlt',
  look:{hair:['#99f6e4','#115e59'],eye:'#0f766e',outfit:'#f0fdfa',trim:'#14b8a6',accent:'#a3e635',short:true,
    front:`<path d="M80 66 h8 v8 l7 16 q1 4 -3 4 h-16 q-4 0 -3 -4 l7 -16z" fill="#ccfbf1" stroke="#0f766e"/><path d="M76 86 h22 l-2 6 h-18z" fill="#a3e635" opacity=".8"/>`} };

Object.assign(SKILLS,{
  fhS1:{ name:'迷幻藥劑', attack:true, desc:()=>`彈射三次 攻擊×75% 魔法傷害，被打中的敵人獲得 3 層中毒（持續兩回合），重複打中同一個敵人時每次只加 1 層。`,
    use(c){ const seen=new Set(); for(let i=0;i<3&&E().length;i++){ const t=i===0?T():pick(E()); dealDamage(c,t,.75,{type:'magic',bounce:i,label:`彈射 ${i+1}`}); addPoison(t,seen.has(t)?1:3,2,c); seen.add(t); } } },
  fhS2:{ name:'催化劑', desc:()=>`我方爆率 +25%、爆傷 +25%，持續兩回合；給敵方全體 3 層中毒（持續兩回合）。`,
    use(c){ teamBuff({key:'catalyst',name:'催化',turns:2,good:true,mods:{critRate:.25,critDmg:.25}}); E().forEach(e=>addPoison(e,3,2,c)); } },
  fhUlt:{ name:'化學得奧妙', attack:true, desc:()=>`製造三回合領域，全體 攻擊×300% 魔法傷害。領域內：中毒持續回合被鎖定（領域結束時被消耗）、中毒傷害 +15%、每回合給敵人 2 層中毒（持續兩回合）。`,
    use(c){ state.fangDomain=3; E().forEach(e=>dealDamage(c,e,3.0,{type:'magic',ult:true,label:'大招'})); log('⚗ 方赫展開化學領域（三回合）'); } },
});

;
'use strict';
// 芙兒（2.1上半）
CHARS.fur={ name:'芙兒', ver:'2.1上半', star:5, elem:'火', gender:'女性', tags:'輔助/增益/護盾', color:'#fbbf24',
  hp:1100, atk:90, def:110, cr:.1, cd:.5,
  passives:[
    ['緊急投資','敵人攻擊我方時，芙兒立即施放技能1分散風險並獲得一點大招點數（每回合最多三次）。護盾可疊加，但每人不超過 芙兒防禦×700%。'],
    ['優秀的市場',`我方每擁有 ${100*NUMK} 點護盾，獲得 2% 爆率與 3.5% 爆傷（最多 20% 爆率、35% 爆傷）。`] ],
  init:c=>{ c.invest=0; c.lastAtk=null; },
  res:c=>`緊急投資 ${c.invest}/3${state.furDomain?`・領域 ${state.furDomain}`:''}`,
  turnStart(c){ c.invest=0; },
  onAttacked(self,victim,enemy,atk){
    if(!self.alive||self.invest>=3||self.lastAtk===atk) return;
    self.lastAtk=atk; self.invest++; log(`💰 ${self.name}【緊急投資】自動施放 分散風險`); anim(self,'lunge');
    furShield(self); addUlt(self,1);
  },
  skills:['fuS1','fuS2'], ult:'fuUlt',
  look:{hair:['#fde68a','#b45309'],eye:'#b45309',outfit:'#fffbeb',trim:'#f59e0b',accent:'#fbbf24',
    front:`<path d="M76 66 h18 v14 q0 12 -9 16 q-9 -4 -9 -16z" fill="#fde68a" stroke="#b45309" stroke-width="1.5"/><text x="80.5" y="84" font-size="11" fill="#b45309">$</text>`} };

Object.assign(SKILLS,{
  fuS1:{ name:'分散風險', desc:()=>`我方全體獲得 芙兒防禦×250% 的護盾（可疊加，每人上限 防禦×700%）。`,
    use(c){ furShield(c); } },
  fuS2:{ name:'融資', attack:true, desc:()=>`單體造成 防禦×200% 傷害，敵人造成的傷害 -15%，持續兩回合。`,
    use(c){ const t=T(); dealDamage(c,t,2.0,{base:stat(c,'def')}); addBuff(t,{key:'furWeak',name:'融資',turns:2,good:false,mods:{dmgPct:-.15}}); } },
  fuUlt:{ name:'市場變化', desc:()=>`製造三回合領域：我方獲得 25% 免傷，敵方造成的傷害以 25% 反彈。`,
    use(c){ state.furDomain=3; log('💹 芙兒展開市場領域（三回合）'); } },
});

;
'use strict';
// 林賽（2.1下半）
// 晶化【瘋狂狂歡】：纏繞 e.lsTangle（最多 10 層，層數不會消失），每層結算 5% 中毒
const LS_TANGLE=10;
const lsCrys=()=>{ const c=findAlly('lindsay'); return c&&c.crystal?c:null; };
const lsSick=()=>{ const c=findAlly('lindsay'); return !!c&&hasBuff(c,'lsSick'); };   // 百病纏身：中毒結算 +15%（v16.js poisonHit）
// 觸發纏繞：晶化二起不消耗中毒，所以晶化後一律只結算（晶化是一次全開）
function lsTangle(e,max){ const n=Math.min(max,e.lsTangle||0); if(n&&lsCrys()&&poisonN(e)) poisonHit(e,`纏繞×${n}`,.05*n,true); }
// 林賽的攻擊：打到中毒的敵人疊一層纏繞
function lsHit(c,t,mult,opt){ const p=poisonN(t)>0; dealDamage(c,t,mult,opt);
  if(p&&c.crystal&&t.alive&&(t.lsTangle||0)<LS_TANGLE){ t.lsTangle=(t.lsTangle||0)+1; floatText(t,`纏繞 ${t.lsTangle}`,'info'); } }
CHARS.lindsay={ name:'林賽', ver:'2.1下半', star:5, elem:'木', gender:'—', tags:'中毒/群體/輸出', color:'#84cc16',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['蔓延','每回合開始給全體敵人一層中毒（持續一回合）。攻擊帶有 2／4／6 層以上中毒的敵人時，自身物理傷害 +10／20／35%。'],
    ['趁虛而入','林賽賦予敵人中毒時，自身爆傷 +35%，持續一回合。'] ],
  res:c=>`敵方中毒 ${E().map(e=>poisonN(e)).join('／')}`,
  dmgMod:(c,t,opt)=>{ if(t.isAlly||(opt.type||'phys')!=='phys') return 0; const n=poisonN(t); return n>=6?.35:n>=4?.2:n>=2?.1:0; },
  turnStart(c){ E().forEach(e=>{ addPoison(e,1,1,c,true); if(e.lsMark){ e.lsMark=false; addPoison(e,1,2,c,true); } }); },
  async endTurn(c){ if(!c.crystal||!E().length) return;
    log(`🌿 ${c.name}【瘋狂狂歡】自動釋放 ${SKILLS.lsS1.name}`); banner(`${c.name}・${SKILLS.lsS1.name}`,CHARS.lindsay.color,false);
    c.castKey='lsS1'; vfxCast(c); anim(c,'lunge'); await wait(300);
    c.casting='skill'; SKILLS.lsS1.use(c); c.casting=null; addUlt(c,1); render(); await wait(480); },
  skills:['lsS1','lsS2'], ult:'lsUlt',
  look:{hair:['#d9f99d','#365314'],eye:'#4d7c0f',outfit:'#1a2e05',trim:'#84cc16',accent:'#a3e635',short:true,
    front:`<path d="M86 60 q8 12 0 18 q-8 -6 0 -18z" fill="#a3e635" stroke="#365314"/><path d="M14 92 q6 -10 12 0" stroke="#84cc16" stroke-width="3" fill="none"/>`} };

Object.assign(SKILLS,{
  lsS1:{ name:'大地踩踏', attack:true, desc:()=>`單體 攻擊×200% 物理傷害；敵人中毒超過 3／6 層時倍率 +25／50%。賦予一層中毒（持續兩回合）。`,
    use(c){ const t=T(), n=poisonN(t); lsHit(c,t,2.0+(n>6?.5:n>3?.25:0)); addPoison(t,1,2,c); if(t.alive) lsTangle(t,6); } },
  lsS2:{ name:'歡樂聚焦', attack:true, ultGain:1, desc:()=>`對兩名敵人 攻擊×180% 物理傷害；中毒超過 3／6 層時倍率 +15／30%。賦予一層中毒（持續兩回合），並額外獲得一點大招點。`,
    use(c){ twoTargets().forEach(t=>{ const n=poisonN(t); lsHit(c,t,1.8+(n>6?.3:n>3?.15:0)); addPoison(t,1,2,c); }); addUlt(c,1); } },
  lsUlt:{ name:'不准離開', attack:true, desc:()=>`全體 攻擊×400% 物理傷害；中毒超過 3／6 層時倍率 +50／100%。之後結算敵方中毒層數（立即造成中毒傷害並清空；方赫的領域內不會清空），下一回合給被結算的敵人一層中毒（持續兩回合）。`,
    use(c){ E().forEach(e=>{ const n=poisonN(e); lsHit(c,e,4.0+(n>6?1:n>3?.5:0),{ult:true,label:'大招'}); });
      E().forEach(e=>{ if(!poisonN(e)) return; lsTangle(e,LS_TANGLE); if(poisonSettle(e)) e.lsMark=true; }); } },
});

;
'use strict';
// 高斯諾娃（2.2半週年）
// 晶化【黑色伊甸園】（gsX＝開了晶化）：
// 一：傷害類型跟著綁定隊友（c.gsPhys）；相遇每層 6%、兩人溢出爆率轉爆傷；每次追擊全隊該類傷害 +0.5%（c.gsEden，最多 200 次＝100%）；隊友追擊時跟一次
// 二：機緣數值翻倍；大招點跟綁定隊友共用一條 8 點（c.gsPool；隊友的 ult 直接指到她身上），任一人行動 +2，滿了兩人一起放、一起用掉
// 三：追擊倍率 300%，每追擊一次 +4%（c.gsTear，最多 +300%）　四：大招倍率 1200%、搶在綁定隊友的大招前放；綁定隊友的大招穿透 +50%
// 流變【同頻共振】（只有流變、沒有塑造，要開晶化；c.shape 0～5）：一 自己每追擊三次（c.gsBeat），綁定隊友追擊一次（gsBack）；二 共振（c.gsSync）：任一人追擊，兩人傷害 +0.5%，最多 20 層；
// 三 綁定隊友行動時自己追擊兩次，自己行動時綁定隊友追擊一次；四 大招 1500%，之後兩人各追擊兩次；五 改成每追擊兩次、共振上限 40 層
const gsF=(c,n)=>!!c.crystal&&(c.shape||0)>=n;
const gsTear=c=>c.crystal?3+Math.min(3,.04*c.gsTear):1.75;
const GS_PHYS=new Set('agnes arthur belle beryl cain clara crow dobalina egret flower haina jasmine jupiter limobai lindsay marin marugu michiko mick mitalan morse moss napo pearl raykon stone tephe wenfu yushuxin coconette fur'.split(' '));
const GS_FOLLOW=30;   // 同一次行動最多跟 30 次，免得和「被追擊就會追擊」的隊友無限連鎖
// 大招點另有算法的隊友（核石、能量、克拉拉的剩餘點數）不共用，兩邊各存各的
const gsShare=b=>!CHARS[b.id].coreUlt&&!CHARS[b.id].energyCard&&!b.energyCard&&b.id!=='clara';
function gsLink(c,b){ if(!gsShare(b)) return; c.gsPool=true; b.gsLink=c; c.ult=Math.min(8,c.ult+b.ult); Object.defineProperty(b,'ult',{configurable:true,enumerable:true,get:()=>c.ult,set:v=>{ c.ult=v; }}); }
const gsType=c=>c.gsPhys?'phys':'magic';   // 其他來源（武器）的傷害類型在 core.js dealDamage 統一轉
const gsPen=src=>{ const g=findAlly('gauss'); return g&&g.crystal&&g.bond===src?.5:0; };
CHARS.gauss={ name:'高斯諾娃', ver:'2.2半週年', star:5, elem:'暗', gender:'女性', tags:'追擊/副輸出/控制', color:'#a78bfa',
  hp:1000, atk:120, def:55, cr:.15, cd:.6,
  passives:[
    ['與你相遇','綁定一名隊友（隊伍裡排第一個不是自己的角色）。綁定隊友每主動施放技能或大招，自動追擊施放一次「愛心～撕碎～」；每次追擊使綁定隊友與自身爆率 +4%（上限 12 層），並獲得一點大招點。'],
    ['不同機緣巧合','依綁定隊友屬性：土／水 追擊變範圍、兩人穿透 +15%；火／木 回合結束額外追擊一次、兩人追擊傷害 +20%；光／暗 追擊再 +1 大招點、兩人大招傷害 +25%。'] ],
  init:c=>{ c.gsStack=0; c.oath=0; c.bond=null; c.gsPhys=false; c.gsEden=0; c.gsTear=0; c.gsBeat=0; c.gsSync=0; c.gsKey=''; c.gsN=0; if(c.crystal){ c.ultCostX=8; c.ultMaxX=8; } },
  battleStart(c){
    c.bond=allies.find(a=>a!==c)||null; if(!c.bond) return;
    const el=c.bond.elem, m=(el==='土'||el==='水')?{pen:.15}:(el==='火'||el==='木')?{chaseDmg:.2}:(el==='光'||el==='暗')?{ultDmg:.25}:null;
    if(c.crystal){ if(m) for(const k in m) m[k]*=2; c.gsPhys=GS_PHYS.has(c.bond.id);
      [c,c.bond].forEach(a=>addBuff(a,{key:'overflow',name:'溢出',turns:9999,good:true,dispellable:false})); gsLink(c,c.bond); }
    if(m) [c,c.bond].forEach(a=>addBuff(a,{key:'gsBond',name:'機緣',turns:999,good:true,dispellable:false,mods:m}));
    log(`💞 ${c.name} 綁定 ${c.bond.name}（${el}系）`);
  },
  res:c=>`綁定 ${c.bond?c.bond.name:'—'}${c.gsPool?`・共用大招點 ${c.ult}/8`:''}・相遇 ${c.gsStack}/12${hasBuff(c,'gsVow')?`・誓言 ${c.oath}/6`:''}${c.crystal?`・${c.gsPhys?'物理':'魔法'}傷害 +${c.gsEden/2}%・撕碎 ${Math.round(gsTear(c)*100)}%`:''}${gsF(c,2)?`・共振 ${c.gsSync}/${gsF(c,5)?40:20}`:''}`,
  onCast(self,user,sk,isUlt,passive){ if(passive||!self.alive) return;
    if(self.crystal&&(user===self.bond||user===self)) addUlt(self,!isUlt&&(user===self||self.gsPool)?1:2);   // 放技能本來就有 1 點，補到 2 點
    if(user===self.bond){ gsChase(self); if(gsF(self,3)) react(()=>{ gsChase(self,'別靠近',true); return wait(60); }); }
    else if(user===self&&gsF(self,3)) react(()=>gsBack(self)); },
  onChase(self,src){ if(src===self||src===self.bond) gsSyncUp(self); if(!self.crystal||src===self||!E().length) return;
    const k=state.turn+':'+(state.actSeq||0); if(self.gsKey!==k){ self.gsKey=k; self.gsN=0; } if(self.gsN>=GS_FOLLOW) return; self.gsN++;
    gsChase(self,'',true); return wait(60); },
  beforeUlt(self,user){ if(self.crystal&&user===self.bond&&self.ult>=ultCost(self)) return gsUlt(self); },
  endTurn(c){ const el=c.bond&&c.bond.elem; if((el==='火'||el==='木')&&E().length){ gsChase(c,'回合結束追擊'); if(c.crystal) react(()=>gsChase(c,'回合結束追擊')); } },
  skills:['gsS1','gsS2'], ult:'gsUlt',
  look:{hair:['#ddd6fe','#4c1d95'],eye:'#7c3aed',outfit:'#0f0a1f',trim:'#a78bfa',accent:'#f0abfc',
    front:`<path d="M84 84 l-8 -8 a4.5 4.5 0 0 1 8 -5 a4.5 4.5 0 0 1 8 5z" fill="#f472b6" stroke="#831843"/><path d="M84 71 l-2 6 l3 2 l-2 6" stroke="#0f0a1f" stroke-width="1" fill="none"/>`} };

Object.assign(SKILLS,{
  gsS1:{ name:'愛心～撕碎～', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，賦予一層魅惑；累積三層時被控制一回合。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,{type:gsType(c)}); gsCharm(t); } },
  gsS2:{ name:'累積誓言', desc:()=>`自身進入增幅狀態：每追擊一次 +1 層誓言，滿 6 層強化天賦2——土／水 追擊必定爆擊；火／木 追擊傷害 +15%；光／暗 大招後我方全體攻擊 +15%。`,
    use(c){ addBuff(c,{key:'gsVow',name:'誓言',turns:999,good:true,dispellable:false}); } },
  gsUlt:{ name:'黑色的眼神使你恐懼', attack:true, auto:true, desc:()=>`無法主動釋放，大招點滿 4 點自動釋放：全體 攻擊×400% 魔法傷害、必定爆擊；敵人 50% 機率被控制，並 100% 失去兩點大招能量。`,
    use(c){ E().forEach(e=>{ dealDamage(c,e,gsF(c,4)?15:c.crystal?12:4,{type:gsType(c),ult:true,forceCrit:true,label:'大招'});
        if(e.alive){ if(Math.random()<.5){ e.stun=true; floatText(e,'💫控制','info'); } if(e.energy){ e.energy=Math.max(0,e.energy-2); floatText(e,'能量 -2','info'); } } });
      const el=c.bond&&c.bond.elem; if(c.oath>=6&&(el==='光'||el==='暗')) teamBuff({key:'gsAtk',name:'眼神',turns:999,good:true,mods:{atkPct:.15}}); } },
});

;
'use strict';
// 美智子（2.2下半）
CHARS.michiko={ name:'美智子', ver:'2.2下半', star:5, elem:'土', gender:'女性', tags:'調節/副輸出', color:'#f472b6',
  hp:1000, atk:125, def:60, cr:.15, cd:.6,
  passives:[
    ['預備籌劃','開局獲得一次調節（第一回合 +1 階）。以調節二／三施放技能時，該次技能傷害 +20／40%。'],
    ['紅色燈下的花','釋放完大招再獲得一層調節（下一回合 +1 階）。每回合第一次以調節二／三施放技能時，額外獲得一點大招能量。'] ],
  init:c=>{ c.adjNext=1; c.freeS1=false;
    if(c.crystal) Object.assign(c,{ adjNext:0, energyCard:true, skills:['mcC0','mcC1','mcE1','mcE2'], ultKey:'mcUltX', ultCostX:12, ultMaxX:36,
      cards:[0,0], cardUsed:[true,true], mAdj:0, mAdjT:0, mCap:5, cardUp:0, upTurn:0, rain:false, rainUp:0, higan:null }); },
  dmgMod:(c,t,opt)=>c.casting!=='skill'||opt.chase?0:c.crystal?.2*(c.mAdj||0):[0,0,.2,.4][c.curAdj||1],
  res:c=>c.crystal?`${enRes()}・調節 ${c.mAdj?mcRoman(c.mAdj)+`（剩 ${c.mAdjT} 回合）`:'無'}／上限 ${mcRoman(c.mCap)}・大招 ${Math.min(c.ult,12)}/12${c.rainUp?`・下次技能 +${pct(c.rainUp)}`:''}${c.cardUp?`・下回合能量卡 +${c.cardUp}`:''}${c.higan?`・彼岸 +${pct(c.higan.pts*.2)}`:''}`:`調節 ${['','Ⅰ','Ⅱ','Ⅲ'][adjLevel(c,'mcS1')]}${c.evoI?'・進化Ⅰ':''}${c.evoII?'・進化Ⅱ':''}${c.freeS1?'・下回合免費技能1':''}`,
  turnStart(c){
    if(c.crystal){ if(c.mAdjT>0&&--c.mAdjT===0&&c.mAdj){ log(`🌂 ${c.name} 的調節結束`); c.mAdj=0; } enDeal(); return; }
    if(!c.freeS1||!E().length) return; c.freeS1=false;
    const lv=adjLevel(c,'mcS1'); if(lv<2) return;
    log(`🌂 ${c.name}【致命溫柔】調節中，額外施放技能1（不佔行動格、不給大招點）`); anim(c,'lunge'); banner('美智子・小雨與拍打（免費）',CHARS.michiko.color);
    c.casting='skill'; c.curAdj=lv; c.tempMult=adjMult(lv,c); SKILLS.mcS1.use(c); c.tempMult=0; c.casting=null; adjUsed(c,lv,true);
  },
  // ---- 晶化：彼岸等待 ----
  onEnergyGain(c){ if(!c.crystal) return; c.mAdj=Math.min(c.mCap,c.mAdj+1); c.mAdjT=2; floatText(c,`調節 ${mcRoman(c.mAdj)}`,'info'); },
  onEnergySpend(c,who,n){ if(!c.crystal) return;
    if(c.rain&&who!==c){ c.rainUp+=.2; }   // 晶化三：小雨之後，每消耗一次能量下一次技能 +20%
    if(c.higan) c.higan.pts+=n; },
  async endTurn(c){ if(!c.crystal) return; c.rain=false; c.rainUp=0;
    if(c.higan&&E().length){ const m=6.5+c.higan.pts*.2; log(`🌂 ${c.name}【彼岸】回合結束，打出 致命溫柔（期間消耗 ${c.higan.pts} 點能量，倍率 ${Math.round(m*100)}%）`);
      banner('美智子・彼岸 致命溫柔',CHARS.michiko.color,true);
      const show=typeof vfxOn==='function'&&vfxOn();
      if(show){
        await playUltCast(c,SKILLS.mcUltX);
        if(!allies.includes(c)||!c.alive||!E().length)return;
      }
      c.higan=null;
      c.casting='ult'; dealDamage(c,T(),m,{ult:true,label:'彼岸'}); c.casting=null;
      if(c.mCap<7){ c.mCap=7; log(`🌂 ${c.name}【晶化二】解鎖調節六／七`); }
      render();await wait(show?CHARFX.michiko.ultRecovery:420);
    } },
  projInit(a,s,en){ if(a.crystal) enProjInit(a,s,en); },
  skills:['mcS1','mcS2'], ult:'mcUlt',
  look:{hair:['#3f3f46','#09090b'],eye:'#be185d',outfit:'#fdf2f8',trim:'#db2777',accent:'#ef4444',
    front:`<path d="M70 40 Q84 24 98 40Z" fill="#ef4444" stroke="#7f1d1d"/><path d="M84 40 L84 100" stroke="#7f1d1d" stroke-width="1.5"/>
    <circle cx="16" cy="40" r="5" fill="#fca5a5" opacity=".8"/><path d="M16 45 v4" stroke="#7f1d1d"/>`} };

const mcRoman=n=>['','一','二','三','四','五','六','七'][n]||n;
// 晶化：調節 n 的倍率（一＝原倍率，之後每階 +0.15）；施放時結算晶化二、三
function mcCast(c){
  const lv=c.mAdj||0, m=(lv>1?1+.15*(lv-1):1)*(1+(c.rainUp||0));
  if(lv>1||c.rainUp) log(`　調節${lv?mcRoman(lv):'無'}：倍率 ×${m.toFixed(2)}${c.rainUp?`（含小雨 +${pct(c.rainUp)}）`:''}、技能增傷 +${lv*20}%`);
  c.rainUp=0;
  if(lv>4&&c.upTurn!==state.turn){ c.upTurn=state.turn; c.cardUp=1+Math.floor(Math.random()*2); log(`🌂 ${c.name}【晶化二】調節${mcRoman(lv)}施放：下回合能量卡升點 +${c.cardUp}`); }
  return m;
}
Object.assign(SKILLS,{
  mcC0:fnCardSkill(0), mcC1:fnCardSkill(1),
  mcE1:{ name:'小雨與拍打', ...enCost(2), attack:true,
    desc:c=>`消耗 2 點全隊能量（不佔行動格）。單體 攻擊×200% 物理傷害（吃調節倍率與增傷）。之後本回合我方每消耗一次能量，下一次技能倍率 +20%（回合結束清空）。${c&&c.mAdj!=null?`（調節 ${mcRoman(c.mAdj)||'無'}・能量 ${state.en}）`:''}`,
    use(c){ fnSpend(c,2); const m=mcCast(c); dealDamage(c,T(),2.0*m); c.rain=true; } },
  mcE2:{ name:'美人看破', ...enCost(1), enOnce:true,
    desc:()=>`消耗 1 點全隊能量（不佔行動格）。一卡：每回合只放一次。敵方全體物理防禦 -30%，自身物理傷害 +60%（永久，不疊加）。調節二以上：穿透 +30% 一回合；調節三以上：再驅散敵方所有增益。`,
    use(c){ fnSpend(c,1); const lv=c.mAdj||0; mcCast(c);
      E().forEach(e=>{ addBuff(e,{key:'mcBreak',name:'看破',turns:999,good:false,mods:{physDefDown:.3}}); floatText(e,'物防↓','info'); });
      addBuff(c,{key:'mcPhys',name:'看破',turns:999,good:true,mods:{physDmg:.6}});
      if(lv>=2) addBuff(c,{key:'mcPen',name:'穿透',turns:1,good:true,mods:{pen:.3}});
      if(lv>=3) E().forEach(e=>dispel(e,99)); } },
  mcUltX:{ name:'致命溫柔', freeUlt:true,
    desc:()=>'（累積消耗能量 12 點可釋放，不佔行動格）進入「彼岸」：回合結束時才對單體造成 攻擊×650% 物理傷害，期間我方每消耗 1 點能量倍率 +20%。不再提供調節；打出後解鎖調節六／七。',
    use(c){ if(c.higan){ log(`🌂 ${c.name} 已在彼岸中`); return; } c.higan={pts:0}; addBuff(c,{key:'mcHigan',name:'彼岸',turns:1,good:true,dispellable:false}); log(`🌂 ${c.name} 進入【彼岸】，回合結束打出大招`); } },
  mcS1:{ name:'小雨與拍打', attack:true, desc:()=>`單體 攻擊×200% 物理傷害。調節二：倍率 ×1.15，下回合技能1 獲得「調節進化Ⅰ」（至少調節二）。調節三：倍率 ×1.3，下回合所有技能獲得「調節進化Ⅱ」（調節三）。`,
    use(c){ dealDamage(c,T(),2.0); if(c.curAdj===2) c.evoINext=true; if(c.curAdj>=3) c.evoIINext=true; } },
  mcS2:{ name:'美人看破', desc:()=>`敵方全體物理防禦 -30%，自身物理傷害 +30%（沒寫回合＝永久，不疊加）。調節二：額外 +15% 穿透一回合；調節三：驅散敵方所有增益。`,
    use(c){ E().forEach(e=>{ addBuff(e,{key:'mcBreak',name:'看破',turns:999,good:false,mods:{physDefDown:.3}}); floatText(e,'物防↓','info'); });
      addBuff(c,{key:'mcPhys',name:'看破',turns:999,good:true,mods:{physDmg:.3}});
      if(c.curAdj===2) addBuff(c,{key:'mcPen',name:'穿透',turns:1,good:true,mods:{pen:.15}});
      if(c.curAdj>=3) E().forEach(e=>dispel(e,99)); } },
  mcUlt:{ name:'致命溫柔', attack:true, desc:()=>`單體 攻擊×650% 物理傷害；下一回合 +1 階調節，回合開始若處在調節下，額外施放一次技能1（不佔行動格、不給大招點）。`,
    use(c){ dealDamage(c,T(),6.5,{ult:true,label:'大招'}); c.adjNext=(c.adjNext||0)+1; c.freeS1=true; } },
});
fnCardNames('mcC','michiko');

;
'use strict';
// 花窗簾（2.3上半）
CHARS.flower={ name:'花窗簾', ver:'2.3上半', star:5, elem:'光', gender:'女性', tags:'負面狀態/削弱/增益/調節', color:'#facc15',
  hp:1000, atk:115, def:55, cr:.15, cd:.55,
  passives:[
    ['混亂時刻','花窗簾攻擊敵人時，從下列隨機挑兩種賦予敵人（持續一回合）：三層中毒／五層燃燒／四層觸電／兩層污染／防禦 -20%／抗暴 -30%／眩暈／大招封印／僵硬／攻擊傷害 -15%。'],
    ['趁你病要你命','敵人身上超過三種不同負面狀態時陷入「盲目」：受到我方傷害 +15%、防禦 -15%；我方進入「關鍵」：物理傷害 +20%、爆傷 +15%。'] ],
  res:c=>`目標負面 ${T()?debuffKinds(T()):0} 種${adjLevel(c,'flS1')>1?'・調節中':''}`,
  skills:['flS1','flS2'], ult:'flUlt',
  look:{hair:['#fef9c3','#a16207'],eye:'#ca8a04',outfit:'#fffbeb',trim:'#eab308',accent:'#f472b6',
    front:`<path d="M72 26 h24 v58 h-24z" fill="#fde68a" opacity=".35" stroke="#eab308"/><path d="M76 30 q8 10 0 20 q8 10 0 20 M88 30 q-8 10 0 20 q-8 10 0 20" stroke="#f472b6" fill="none" stroke-width="1.2"/>`} };

Object.assign(SKILLS,{
  flS1:{ name:'電波攻擊', attack:true, desc:()=>`單體 攻擊×190% 物理傷害，本次「混亂時刻」改為賦予四種負面狀態；擁有技能調節（調節二以上）時再多兩種。`,
    use(c){ const t=T(); dealDamage(c,t,1.9); chaosApply(c,t,4+(c.curAdj>=2?2:0)); } },
  flS2:{ name:'受到請回答', desc:()=>`我方全體防禦 +35%、攻擊 +15%，持續兩回合。擁有技能調節時，清除我方各一層減益。`,
    use(c){ teamBuff({key:'answerMe',name:'請回答',turns:2,good:true,mods:{defPct:.35,atkPct:.15}});
      if(c.curAdj>=2) aliveAllies().forEach(a=>{ const i=a.buffs.map(b=>!b.good).lastIndexOf(true); if(i>=0) a.buffs.splice(i,1); }); } },
  flUlt:{ name:'瘋狂輻射量', attack:true, desc:()=>`全體 攻擊×375% 物理傷害；敵人負面狀態超過 2／4 種時本次傷害 +15／30%。自身進入兩回合技能調節（調節 +1）。`,
    use(c){ E().forEach(e=>{ const k=debuffKinds(e); dealDamage(c,e,3.75,{ult:true,dmgBonus:k>4?.3:k>2?.15:0,label:'大招'}); chaosApply(c,e,2); });
      c.adj=Math.max(c.adj||0,1); c.adjNext=Math.max(c.adjNext||0,1); floatText(c,'技能調節','info'); } },
});

;
'use strict';
// 曼蒂（2.3下半）
CHARS.mandy={ name:'曼蒂', ver:'2.3下半', star:5, elem:'木', gender:'女性', tags:'力場/輔助', color:'#34d399',
  hp:1000, atk:110, def:60, cr:.15, cd:.55,
  passives:[
    ['賦能','入場時力場直接擁有 30 點並進入一階，且在場時至少維持一階。入場獲得兩點大招點數。<br>力場：我方共用，30／65／100 點進入一／二／三階。進入二階後倒數三回合，期間沒升到三階就退回一階；三階持續兩回合，結束後退回一階。退回一階時保留 30 點。'],
    ['影域','敵人生命低於 70／40／10% 時，自動施放一次技能1撫摸感知（每個門檻各一次）。'] ],
  init:c=>{ c.ult=2; },
  battleStart(){ state.field.pts=Math.max(state.field.pts,FIELD_BASE); },
  res:c=>`${fieldTxt()}・全隊爆傷 +${pct(state.teamCd||0)}`,
  onDamage(self,src,tgt,info){
    if(!tgt.alive||!self.alive) return;
    const r=tgt.hp/tgt.maxHp; tgt.shadow=tgt.shadow||0;
    const th=[.7,.4,.1]; if(tgt.shadow<3&&r<th[tgt.shadow]){ while(tgt.shadow<3&&r<th[tgt.shadow]) tgt.shadow++;
      log(`🌑 ${self.name}【影域】${tgt.name} 生命跌破門檻，自動施放 撫摸感知`); anim(self,'lunge'); mandyHit(self,tgt,'影域・撫摸感知'); }
  },
  roundEnd(c){ if(hasBuff(c,'thousand')){ addField(10); state.teamCd=Math.min(.25,(state.teamCd||0)+.05); log('千兆：力場 +10，全隊爆傷永久 +5%'); } },
  skills:['mdS1','mdS2'], ult:'mdUlt',
  look:{hair:['#a7f3d0','#065f46'],eye:'#047857',outfit:'#ecfdf5',trim:'#10b981',accent:'#f87171',
    front:`<circle cx="84" cy="70" r="13" fill="none" stroke="#34d399" stroke-dasharray="3 2"/><circle cx="84" cy="70" r="7" fill="none" stroke="#6ee7b7"/><circle cx="84" cy="70" r="2" fill="#f87171"/>`} };

Object.assign(SKILLS,{
  mdS1:{ name:'撫摸感知', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，力場一／二／三階時傷害 +20／40／60%，並注入 10 點力場。`,
    use(c){ mandyHit(c,T()); } },
  mdS2:{ name:'千兆', desc:()=>`進入三回合狀態：每回合結束為我方注入 10 點力場，並永久提高我方爆傷 5%（最多 25%）；期間我方溢出的爆率轉為爆傷。`,
    use(c){ addBuff(c,{key:'thousand',name:'千兆',turns:3,good:true}); teamBuff({key:'overflow',name:'溢出',turns:3,good:true}); } },
  mdUlt:{ name:'紅花', freeUlt:true, desc:()=>`不佔行動格。三階倒數中則延長一回合；把目前的力場點數轉成我方全體爆率（1 點＝0.36%），溢出的爆率轉爆傷。`,
    use(c){ const f=state.field; if(f.lock>0){ f.lock++; log('紅花：力場三階倒數延長一回合'); }
      teamBuff({key:'redFlower',name:'紅花',turns:999,good:true,mods:{critRate:f.pts*.0036}}); allies.forEach(a=>{ const b=a.buffs.find(x=>x.key==='redFlower'); if(b) b.mods={critRate:f.pts*.0036}; });
      teamBuff({key:'overflow',name:'溢出',turns:999,good:true}); log(`紅花：我方爆率 +${pct(f.pts*.0036)}`); } },
});

;
'use strict';
// 李末白（2.4冬季限定）
CHARS.limobai={ name:'李末白', ver:'2.4冬季限定', star:5, elem:'土', gender:'女性', tags:'負面狀態/追擊', color:'#b45309',
  hp:1050, atk:125, def:60, cr:.15, cd:.6,
  passives:[
    ['東河西山','我方每賦予敵人一層負面狀態 +1 點，滿 4 點觸發特殊追擊「古來武術」：單體 攻擊×185% 物理傷害，並讓敵人再陷入一種負面狀態。我方每追擊一次獲得一層「天時」（兩回合），每層穿透 +3%。'],
    ['兩土分界之義','技能1為攻擊類、技能2為負面狀態類。我方施放攻擊類技能：古來武術傷害 +10%（最多 30%），自身一層舞龍（爆率 +5%，最多 7 層）。我方施放負面狀態類技能（每回合一次）：敵方負面狀態延長一回合（每個最多兩次），並視為賦予一次負面狀態。'] ],
  init:c=>{ c.river=0; c.tian=0; c.tianT=0; c.wuBonus=0; c.dragon=0; c.extUsed=false; c.realm=null; },
  res:c=>`東河西山 ${c.river}/${limoNeed(c)}・天時 ${c.tian}・舞龍 ${c.dragon}/7${hasBuff(c,'limoRealm')?'・'+{red:'紅土之界',green:'綠土之界',yy:'陰陽調和'}[c.realm]:''}`,
  turnStart(c){ c.extUsed=false;
    if(hasBuff(c,'limoRealm')&&c.realm==='red') c.evoI=true;
    if(hasBuff(c,'limoRealm')&&c.realm==='green') E().forEach(e=>chaosApply(c,e,1)); },
  roundEnd(c){ if(c.tianT>0&&--c.tianT===0) c.tian=0; },
  onDebuff(self,e){ self.river++; if(self.river>=limoNeed(self)){ self.river-=limoNeed(self); limoChase(self,e); } },
  onChase(self){ self.tian++; self.tianT=2; },
  onCast(self,user,sk,isUlt,passive){
    if(isUlt||passive) return;
    if(user.castType==='atk'){ self.wuBonus=Math.min(.3,self.wuBonus+.1); self.dragon=Math.min(7,self.dragon+1); self.permCritRate=self.dragon*.05; }
    else if(user.castType==='deb'&&!self.extUsed){ self.extUsed=true; let n=0;
      E().forEach(e=>e.buffs.forEach(b=>{ if(!b.good&&b.turns<90&&(b.ext||0)<2){ b.ext=(b.ext||0)+1; b.turns++; n++; } }));
      log(`⛰ ${self.name}【兩土分界之義】敵方負面狀態延長一回合（${n} 個）`); if(T()) noteDebuff(T()); }
  },
  skills:['lmS1','lmS2'], ult:'lmUlt',
  look:{hair:['#292524','#0c0a09'],eye:'#b91c1c',outfit:'#f5f5f4',trim:'#b45309',accent:'#16a34a',
    front:`<path d="M80 104 L90 28" stroke="#78350f" stroke-width="2.5"/><path d="M90 28 l3 -8 l-1 9z" fill="#e5e7eb"/><path d="M86 52 h10 M85 60 h10" stroke="#dc2626" stroke-width="1.5"/>
    <circle cx="14" cy="44" r="4" fill="#dc2626"/><circle cx="22" cy="44" r="4" fill="#16a34a"/>`} };

Object.assign(SKILLS,{
  lmS1:{ name:'紅來眼界', attack:true, desc:()=>`單體 攻擊×205% 物理傷害，自身攻擊 +25%（一回合）。紅土之界中會重複再施放一次。（攻擊類型）`,
    use(c){ const pen=limoPen(c); addBuff(c,{key:'redEye',name:'眼界',turns:1,good:true,mods:{atkPct:.25}}); dealDamage(c,T(),2.05,{pen});
      if(hasBuff(c,'limoRealm')&&c.realm==='red'&&E().length){ log('紅土之界：紅來眼界再施放一次'); dealDamage(c,T(),2.05,{pen,label:'紅土・重複'}); } } },
  lmS2:{ name:'綠來聽從', attack:true, desc:()=>`單體 攻擊×185% 物理傷害，隨機賦予兩種負面狀態（一回合）；綠土之界中再多一種。（負面狀態類型）`,
    use(c){ const t=T(); dealDamage(c,t,1.85,{pen:limoPen(c)}); chaosApply(c,t,2+(hasBuff(c,'limoRealm')&&c.realm==='green'?1:0)); } },
  lmUlt:{ name:'聽命-轟擊-分隔紅綠', desc:()=>`進入三回合增幅：依我方至今施放的技能類型，攻擊類多→紅土之界（追擊傷害 +20%、穿透 +10%、每回合技能1獲得調節 ×1.15）；負面類多→綠土之界（古來武術只需 3 層、每回合開始賦予敵人一種負面狀態）；一樣多→陰陽調和（攻擊與爆傷 +15%）。`,
    use(c){ const a=state.castCount.atk, d=state.castCount.deb; c.realm=a>d?'red':d>a?'green':'yy';
      addBuff(c,{key:'limoRealm',name:{red:'紅土',green:'綠土',yy:'陰陽'}[c.realm],turns:3,good:true,dispellable:false,
        mods:c.realm==='red'?{chaseDmg:.2,pen:.1}:c.realm==='yy'?{atkPct:.15,critDmg:.15}:{}});
      if(c.realm==='red') c.evoI=true;
      log(`⛰ ${c.name} 進入${{red:'紅土之界',green:'綠土之界',yy:'陰陽調和'}[c.realm]}（攻擊類 ${a}／負面類 ${d}）`); } },
});

;
'use strict';
// 米白油畫（2.4下半）
CHARS.mibai={ name:'米白油畫', ver:'2.4下半', star:5, elem:'水', gender:'女性', tags:'輔助/行動格/爆擊', color:'#fcd9b6',
  hp:1000, atk:110, def:55, cr:.15, cd:.55,
  passives:[
    ['藝術氣氛','氣氛達到 10／20／30 層時全隊獲得：10 層 全體增傷 15%；20 層 爆率 +35%；30 層 每回合開始額外一點行動格，且單一角色可以連續行動三次。'],
    ['力場','我方每回合開始獲得 4 層魅力；每當有人施放技能，消耗 2 層魅力為米白油畫提供 2 層氣氛。'] ],
  init:c=>{ c.atmo=0; c.charm=0; c.freeNext=false; },
  res:c=>`氣氛 ${c.atmo}${c.atmo>=30?'（滿）':''}・魅力 ${c.charm}${c.freeNext?'・🆓連續行動':''}`,
  turnStart(c){ c.charm=4; },
  onCast(self,user,sk,isUlt,passive){ if(isUlt||passive||self.charm<2) return; self.charm-=2; mibaiAtmo(self,2); },
  onDamage(self,src,tgt,info){ if(!info.dot&&hasBuff(tgt,'inspire')) mibaiAtmo(self,2,true); },
  skills:['mbS1','mbS2'], ult:'mbUlt',
  look:{hair:['#fff7ed','#c2410c'],eye:'#0369a1',outfit:'#fffbeb',trim:'#fb923c',accent:'#38bdf8',
    front:`<path d="M78 98 L88 40" stroke="#92400e" stroke-width="2"/><path d="M88 40 q3 -6 0 -10 q-3 4 0 10z" fill="#38bdf8"/>
    <ellipse cx="16" cy="78" rx="10" ry="7" fill="#fef3c7" stroke="#c2410c"/><circle cx="12" cy="76" r="1.8" fill="#ef4444"/><circle cx="17" cy="74" r="1.8" fill="#3b82f6"/><circle cx="20" cy="79" r="1.8" fill="#22c55e"/>`} };

Object.assign(SKILLS,{
  mbS1:{ name:'透視', desc:()=>`自身獲得五層氣氛；我方爆傷 +35%、爆率 +25%，持續三回合，期間溢出爆率轉爆傷。米白油畫下一次施放技能不佔行動格（連續行動）。`,
    use(c){ mibaiAtmo(c,5); teamBuff({key:'perspect',name:'透視',turns:3,good:true,mods:{critDmg:.35,critRate:.25}}); teamBuff({key:'overflow',name:'溢出',turns:3,good:true}); c.freeNext=true; } },
  mbS2:{ name:'入侵思考', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，敵人獲得兩回合「靈感提取」：我方每次攻擊它，米白油畫 +2 層氣氛。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,{type:'magic'}); addBuff(t,{key:'inspire',name:'靈感提取',turns:2,good:false}); } },
  mbUlt:{ name:'顏色混合術', attack:true, desc:()=>`全體 攻擊×195% 魔法傷害，我方爆率 +25%（兩回合），自身立即獲得五層氣氛。`,
    use(c){ E().forEach(e=>dealDamage(c,e,1.95,{type:'magic',ult:true,label:'大招'})); teamBuff({key:'colorMix',name:'混色',turns:2,good:true,mods:{critRate:.25}}); mibaiAtmo(c,5); } },
});

;
'use strict';
// 羅麗塔（2.5上半）
const LO_STEP=400*NUMK, LO_MAX=16, LO_TURN=6;   // 每 400×NUMK 點血量一層鬼魂，最多持有 16 層，每回合最多獲得 6 層
function loGain(c){ if(c.ghost>=LO_MAX||c.ghostTurn>=LO_TURN) return; c.ghost++; c.ghostTurn++; floatText(c,'鬼魂 +1','info'); }   // 超過的部分不保留
CHARS.lolita={ name:'羅麗塔', ver:'2.5上半', star:5, elem:'土', gender:'女性', tags:'生存/燒血/增益', color:'#c4b5fd',
  hp:1150, atk:100, def:70, cr:.1, cd:.5,
  passives:[
    ['鬼玩人',`開局獲得三層鬼魂。我方全體每失去共 ${LO_STEP} 點血量獲得一層鬼魂；敵方累積造成 ${LO_STEP} 點傷害也獲得一層。每回合最多獲得 ${LO_TURN} 層，最多持有 ${LO_MAX} 層。新回合開始時持續消耗鬼魂，直到全隊生命補滿或鬼魂用完；每層鬼魂為全隊恢復 羅麗塔生命值×10%。`],
    ['陰陽平衡','我方全體生命上限 +10%，入場時我方全體損失當前 20% 生命。每消耗一層鬼魂，我方最大生命 +5%（最多 +50%）。只要還有鬼魂，我方角色生命歸零時不會倒下，立刻消耗鬼魂補血，直到該角色補滿或鬼魂用完。'] ],
  init:c=>{ c.ghost=3; c.ghostTurn=0; c.lossAcc=0; c.enemyAcc=0; c.exorAcc=0; c.ghostUsed=0; },
  battleStart(c){ state.teamHpPct=.1; recalcAllHp(); log(`👻 ${c.name}【陰陽平衡】全隊生命上限 +10%，入場損失 20% 生命`); allies.forEach(a=>burnHp(a,.2)); },
  res:c=>`鬼魂 ${c.ghost}/${LO_MAX}・全隊生命 +${pct(state.teamHpPct||0)}${hasBuff(c,'exorcise')?'・除魔':''}`,
  onTeamHpLoss(self,who,n,byEnemy){
    const step=2000*HPK;   // 除魔的大招點
    self.lossAcc+=n; while(self.lossAcc>=LO_STEP){ self.lossAcc-=LO_STEP; loGain(self); }
    if(byEnemy){ self.enemyAcc+=n; while(self.enemyAcc>=LO_STEP){ self.enemyAcc-=LO_STEP; loGain(self); } }
    if(hasBuff(self,'exorcise')){ self.exorAcc+=n; while(self.exorAcc>=step){ self.exorAcc-=step; addUlt(self,1); floatText(self,'大招點 +1','info'); } }
    if(hasBuff(who,'lolJoy')) who.lolCd=(who.lolCd||0)+n/(100*HPK)*.005;
  },
  turnStart(c){
    c.ghostTurn=0;
    const n=loGhostHeal(c,aliveAllies()); if(n) log(`👻 ${c.name}【鬼玩人】消耗 ${n} 層鬼魂，為全隊補血`);
  },
  skills:['loliS1','loliS2'], ult:'loliUlt',
  look:{hair:['#ede9fe','#5b21b6'],eye:'#dc2626',outfit:'#1e1b4b',trim:'#c4b5fd',accent:'#f9a8d4',
    front:`<path d="M80 60 q6 -10 12 0 v16 l-3 -3 l-3 3 l-3 -3 l-3 3z" fill="#f5f3ff" opacity=".85" stroke="#a78bfa"/><circle cx="84" cy="64" r="1.2"/><circle cx="88" cy="64" r="1.2"/>`} };

// 消耗鬼魂補血：一層一層用，直到 who 裡的人都補滿或鬼魂用完；每層全隊都恢復 羅麗塔生命 ×10%。回傳用掉的層數
function loGhostHeal(c,who){
  const k=1+(c.wmods?mod(c,'healPct')+(c.healUp||0):0); let n=0, sum=0;
  while(c.ghost>0&&who.some(a=>a.hp+sum*k<a.maxHp)){
    c.ghost--; c.ghostUsed++; n++;
    state.teamHpPct=.1+Math.min(.5,c.ghostUsed*.05); recalcAllHp();   // 生命上限增加時，現有生命也一起增加
    sum+=c.maxHp*.1;
  }
  if(n){ floatText(c,`鬼魂 -${n}`,'info'); aliveAllies().forEach(a=>{ if(a.hp<a.maxHp) heal(c,a,Math.min(sum,(a.maxHp-a.hp)/k)); }); }
  return n;
}
// 生命歸零時：還有鬼魂就不倒下（羅麗塔自己也算）
function loGhostSave(t){
  const c=allies.find(a=>a.id==='lolita'&&a.alive); if(!c||c.ghost<1) return false;
  const n=loGhostHeal(c,[t]); log(`👻 ${c.name}【陰陽平衡】消耗 ${n} 層鬼魂，${t.name} 沒有倒下`); return true;
}

Object.assign(SKILLS,{
  loliS1:{ name:'鬼抓人', desc:()=>`我方全體失去當前 10% 生命，全體攻擊 +20%、穿透 +15%，持續兩回合。`,
    use(c){ aliveAllies().forEach(a=>burnHp(a,.1)); teamBuff({key:'tag',name:'鬼抓人',turns:2,good:true,mods:{atkPct:.2,pen:.15}}); } },
  loliS2:{ name:'人處鬼', desc:()=>`我方全體恢復 20% 生命，並進入三回合「除魔」：我方每損失 ${2000*HPK} 點血量，羅麗塔獲得一點大招點數。`,
    use(c){ aliveAllies().forEach(a=>heal(c,a,a.maxHp*.2)); addBuff(c,{key:'exorcise',name:'除魔',turns:3,good:true}); } },
  loliUlt:{ name:'歡樂在此', desc:()=>`一名隊友獲得三回合增益：最大生命 +15%、大招傷害 +25%，每損失 ${100*HPK} 點血量爆傷 +0.5%。`,
    use(c){ const o=matePick(c);
      o.lolCd=0; addBuff(o,{key:'lolJoy',name:'歡樂',turns:3,good:true,mods:{hpPct:.15,ultDmg:.25}}); recalcHp(o); log(`${c.name} 把「歡樂在此」給了 ${o.name}`); } },
});

;
'use strict';
// 薩米克（2.5下半）
CHARS.samik={ name:'薩米克', ver:'2.5下半', star:5, elem:'水', gender:'—', tags:'輸出/群體/大招', color:'#60a5fa',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['再現','自身每累積釋放兩次大招，立刻再釋放一次大招，本次爆傷 +50%。'],
    ['知識萃取','我方每釋放一次大招，轟炸派對倍率 +50%（最多 +500%，永久）。'] ],
  init:c=>{ c.ultCount=0; c.party=0; c.refund=false; },
  res:c=>`轟炸派對 +${Math.round(c.party*100)}%・再現 ${c.ultCount%2}/2${hasBuff(c,'focus')?'・專注':''}`,
  onCast(self,user,sk,isUlt,passive){
    if(!isUlt) return;
    self.party=Math.min(5,self.party+.5);
    if(user===self&&!passive&&++self.ultCount%2===0&&E().length){
      log(`🎉 ${self.name}【再現】立刻再釋放一次大招`); banner('薩米克・再現 轟炸派對',CHARS.samik.color,true);
      return samikEncore(self);
    }
  },
  skills:['skS1','skS2'], ult:'skUlt',
  look:{hair:['#bfdbfe','#1e3a8a'],eye:'#1d4ed8',outfit:'#0f172a',trim:'#60a5fa',accent:'#fbbf24',short:true,
    front:`<path d="M80 60 l4 -8 l4 8 l8 1 l-6 5 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -5z" fill="#fbbf24"/><path d="M12 40 l4 4 M18 34 l2 6 M8 50 l6 2" stroke="#93c5fd" stroke-width="1.4"/>`} };

async function samikEncore(c){
  c.echo=true;
  const show=typeof vfxOn==='function'&&vfxOn();
  try{
    if(show) await playUltCast(c,SKILLS.skUlt);
    if(!c.alive||!E().length||!allies.includes(c)) return;
    c.casting='ult';
    SKILLS.skUlt.use(c);
  }finally{ c.casting=null; c.echo=false; }
  hook('onCast',c,SKILLS.skUlt,true,true);
  render(); await wait(show?CHARFX.samik.ultRecovery:400);
}
Object.assign(SKILLS,{
  skS1:{ name:'萃取', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，敵人獲得兩層「萃取」：我方攻擊它時消耗一層，攻擊者獲得一點大招能量。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,{type:'magic'}); if(t.alive){ t.extract=(t.extract||0)+2; floatText(t,'萃取 +2','info'); } } },
  skS2:{ name:'歷練', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，自身獲得「專注」：大招傷害 +30%（只對大招選定的目標）。`,
    use(c){ dealDamage(c,T(),1.75,{type:'magic'}); addBuff(c,{key:'focus',name:'專注',turns:999,good:true}); } },
  skUlt:{ name:'轟炸派對', attack:true, desc:c=>`全體 攻擊×600% 魔法傷害，選定目標倍率再 +150%；下一次大招返還一點大招能量。${c?`（知識萃取 +${Math.round(c.party*100)}%）`:''}`,
    use(c){ const t=T(), foc=hasBuff(c,'focus');
      E().forEach(e=>dealDamage(c,e,6.0+c.party+(e===t?1.5:0),{type:'magic',ult:true,critDmgBonus:c.echo?.5:0,dmgBonus:e===t&&foc?.3:0,label:c.echo?'再現':'大招'}));
      if(c.refund){ addUlt(c,1); floatText(c,'返還 +1','info'); } c.refund=true; } },
});

;
'use strict';
// 米克（2.6上半）
CHARS.mick={ name:'米克', ver:'2.6上半', star:5, elem:'火', gender:'—', tags:'燒血/副C', color:'#ef4444',
  hp:1100, atk:110, def:60, cr:.15, cd:.55,
  passives:[
    ['暗色',`入場生命上限 +20%。我方全體累積損失血量達 ${10000*HPK}／${30000*HPK}／${50000*HPK} 時，我方爆率 +35／45／55%，溢出的爆率轉爆傷。（設計稿為 10000／30000／50000，依本作血量換算）`],
    ['償還',`每回合我方失去血量累積到 ${5000*HPK} 時，全隊各獲得一顆償還子彈：該角色攻擊時消耗，額外造成 米克生命值×18% 物理傷害，並使我方全體失去 10% 生命、爆率 +30%（兩回合）。`] ],
  init:c=>{ c.maxHp=Math.round(c.maxHp*1.2); c.hp=c.maxHp; c.repayGiven=false; c.afStack=0; },
  res:c=>`全隊累積失血 ${Math.round(state.lostTotal||0)}・本回合 ${Math.round(state.lostTurn||0)}/${5000*HPK}${mickLv()?`・暗色 ${mickLv()}階`:''}`,
  turnStart(c){
    c.repayGiven=false;
    if(hasBuff(c,'antiF')){ c.afStack++; c.hpPct=.1*c.afStack; recalcHp(c); heal(c,c,c.maxHp*.1); }
    else if(c.afStack){ c.afStack=0; c.hpPct=0; recalcHp(c); }
  },
  onTeamHpLoss(self){
    if(self.repayGiven||(state.lostTurn||0)<5000*HPK) return;
    self.repayGiven=true; aliveAllies().forEach(a=>a.repay=1); log(`💸 ${self.name}【償還】全隊獲得償還子彈`);
  },
  endTurn(c){
    if(!hasBuff(c,'antiF')||!E().length) return;
    log(`🩸 ${c.name}【反脆弱】回合結束追擊`); anim(c,'lunge'); banner('米克・追擊 反脆弱',CHARS.mick.color);
    burnHp(c,.1); dealDamage(c,T(),.22,{base:c.maxHp,chase:true,label:'反脆弱'}); chaseEvent(c);
  },
  skills:['mkS1','mkS2'], ult:'mkUlt',
  look:{hair:['#fca5a5','#450a0a'],eye:'#fbbf24',outfit:'#1c1917',trim:'#ef4444',accent:'#fbbf24',short:true,
    front:`<path d="M78 70 h16 l-2 6 h-12z" fill="#57534e"/><path d="M80 76 v14 M92 76 v14" stroke="#57534e" stroke-width="2"/><path d="M84 62 q2 -6 4 0 q-2 4 -4 0z" fill="#dc2626"/>`} };

Object.assign(SKILLS,{
  mkS1:{ name:'反脆弱', desc:()=>`進入三回合預備：每回合結束扣除米克 10% 生命並追擊 米克生命值×22% 物理傷害；期間每回合開始恢復米克 10% 最大生命，最大生命 +10%（可疊加）。`,
    use(c){ addBuff(c,{key:'antiF',name:'反脆弱',turns:3,good:true}); } },
  mkS2:{ name:'注入', attack:true, desc:()=>`單體 米克生命值×18% 物理傷害，我方全體各獲得兩顆穿甲子彈：攻擊時消耗一顆，穿透 +32%。`,
    use(c){ dealDamage(c,T(),.18,{base:c.maxHp}); aliveAllies().forEach(a=>a.apb=2); log('全隊獲得兩顆穿甲子彈'); } },
  mkUlt:{ name:'致命者', attack:true, desc:()=>`單體 米克最大生命值×30% 物理傷害；我方累積損失血量超過 ${10000*HPK}／${30000*HPK}／${50000*HPK} 時倍率額外 +2／5／10%。`,
    use(c){ dealDamage(c,T(),.30+[0,.02,.05,.10][mickLv()],{base:c.maxHp,ult:true,label:'大招'}); } },
});

;
'use strict';
// 梅蘭妮（2.6下半）
CHARS.melanie={ name:'梅蘭妮', ver:'2.6下半', star:5, elem:'光', gender:'女性', tags:'餘暉/輸出', color:'#fde68a',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['新光燦爛','每回合開始注入一點餘暉。餘暉累計打出 5／10／15 下後，下一回合自身攻擊 +10／15／25%。<br>餘暉：我方共用的獨立輸出，上限 10 點；我方回合結束時每一點打一次 全隊平均攻擊×95%（隨機目標，不觸發任何追擊）。'],
    ['正反兩面','每回合開始為我方注入 10 點「餘光」，隨機分給隊友；隊友該回合行動時，把自己的餘光轉成餘暉。餘光只持續一回合。'] ],
  init:c=>{ c.glowShots=0; },
  res:c=>`餘暉 ${state.glow}/${glowCap()}・累計 ${c.glowShots} 下${hasBuff(c,'redeem')?'・救贖':''}${hasBuff(c,'shine')?'・照耀':''}`,
  turnStart(c){
    addGlow(1,c);
    const s=c.glowShots, b=s>=15?.25:s>=10?.15:s>=5?.1:0;
    if(b) addBuff(c,{key:'newLight',name:'新光',turns:1,good:true,mods:{atkPct:b}});
    const total=10+(hasBuff(c,'redeem')?2:0), live=aliveAllies();
    if(hasBuff(c,'shine')) c.afterlight=total; else for(let i=0;i<total;i++) pick(live).afterlight++;
    log(`🌗 ${c.name}【正反兩面】注入 ${total} 點餘光：${live.map(a=>a.name+a.afterlight).join('、')}`);
  },
  skills:['meS1','meS2'], ult:'meUlt',
  look:{hair:['#fffbeb','#d97706'],eye:'#b45309',outfit:'#fefce8',trim:'#f59e0b',accent:'#fde68a',
    front:`<circle cx="84" cy="34" r="8" fill="#fde68a" opacity=".85"/><path d="M84 20 v-6 M84 48 v6 M70 34 h-6 M98 34 h6 M74 24 l-4 -4 M94 44 l4 4 M94 24 l4 -4 M74 44 l-4 4" stroke="#fbbf24" stroke-width="1.3"/>`} };

Object.assign(SKILLS,{
  meS1:{ name:'審裁', desc:()=>`自身攻擊 +15%、爆傷 +25%（不疊加），獲得一回合「目標」：本回合餘暉改以梅蘭妮的攻擊力計算；立即注入兩點餘暉。`,
    use(c){ addBuff(c,{key:'judge',name:'審裁',turns:999,good:true,mods:{atkPct:.15,critDmg:.25}}); addBuff(c,{key:'aim',name:'目標',turns:1,good:true}); addGlow(2,c); } },
  meS2:{ name:'救贖', desc:()=>`持續兩回合：餘暉鎖定目前的目標、餘暉上限翻倍（10→20）、每發射一次倍率 +2%，天賦2 的餘光每回合 +2。`,
    use(c){ addBuff(c,{key:'redeem',name:'救贖',turns:2,good:true}); state.glowLock=T(); floatText(T(),'餘暉鎖定','info'); } },
  meUlt:{ name:'照耀大地', desc:()=>`持續兩回合：天賦2 的餘光全部分給自己；每次發射完餘暉，保留 15% 的數量到下一次。`,
    use(c){ addBuff(c,{key:'shine',name:'照耀',turns:2,good:true}); aliveAllies().forEach(a=>{ if(a!==c&&a.afterlight){ c.afterlight=(c.afterlight||0)+a.afterlight; a.afterlight=0; } }); } },
});

;
'use strict';
// 莎拉諾娃（2.7上半）
CHARS.sarah={ name:'莎拉諾娃', ver:'2.7上半', star:5, elem:'火', gender:'女性', tags:'燃燒/薪火/輔助/生存', color:'#fb923c',
  hp:1150, atk:105, def:70, cr:.1, cd:.5,
  passives:[
    ['紅刀','解鎖薪火。每回合開始自身獲得兩層薪火。我方任一隊友被敵人攻擊時，消耗兩層薪火自動施放技能 1 戰地天使（每回合最多兩次）。薪火沒有上限，並隨敵方身上的燃燒總層數變化。<br>每次自動施放護盾 +1 大招點；大招點已滿時溢出的 1 點轉成一層「蓄勢待發」，達到兩層自動施放大招。'],
    ['救援精神','每回合獲得一層救護之心。自身攻擊時消耗所有救護之心（N 層），轉成 N 層「曙光」：每層使我方全體爆擊率 +7%（上限 49%，永久）。<br>我方處在護盾下時獲得 20% 免傷。'] ],
  init:c=>{ c.kindle=0; c.heart=0; c.angel=0; c.ready=0; },
  res:c=>`薪火 ${kindle(c)}（共用 ${c.kindle}＋敵方燃燒）・救護之心 ${c.heart}・曙光 +${pct(state.sarahCr||0)}・蓄勢待發 ${c.ready}/2`,
  turnStart(c){ c.kindle+=2; c.heart++; c.angel=0; },
  // 紅刀：任一隊友被攻擊 → 消耗自身兩層薪火，自動施放戰地天使
  onAttacked(self,victim){
    if(!victim||!victim.isAlly||!self.alive||self.kindle<2||self.angel>=2||!E().length) return;
    self.kindle-=2; self.angel++;
    log(`🔥 ${self.name}【紅刀】${victim.name} 被攻擊，消耗兩層薪火自動施放 戰地天使（本回合 ${self.angel}/2）`); vfxCast(self,'saS1'); SKILLS.saS1.use(self);
    if(self.ult>=ultCap(self)){ self.ready++; floatText(self,`蓄勢待發 ${self.ready}/2`,'info'); log(`🔥 ${self.name}【紅刀】大招點溢出，蓄勢待發 ${self.ready}/2`);
      if(self.ready>=2){ self.ready=0; react(async()=>{
        if(!self.alive||!E().length) return;
        log(`🔥 ${self.name}【蓄勢待發】自動施放大招`); banner('莎拉諾娃・自動大招 廢墟之中的光明',CHARS.sarah.color,true);
        const show=typeof vfxOn==='function'&&vfxOn();
        if(show) await playUltCast(self,SKILLS.saUlt);
        if(!self.alive||!E().length||!allies.includes(self)) return;
        self.casting='ult'; SKILLS.saUlt.use(self); self.casting=null; hook('onCast',self,SKILLS.saUlt,true,true);
        render(); await wait(show?CHARFX.sarah.ultRecovery:400);
      }); } }
    else addUlt(self,1);
  },
  skills:['saS1','saS2'], ult:'saUlt',
  look:{hair:['#fed7aa','#9a3412'],eye:'#c2410c',outfit:'#fff7ed',trim:'#ea580c',accent:'#ef4444',
    front:`<path d="M80 66 h10 v-6 h6 v6 h10 v6 h-10 v6 h-6 v-6 h-10z" transform="translate(-8 4) scale(.9)" fill="#ef4444"/><path d="M16 30 q4 8 -1 14 q8 -6 1 -14z" fill="#fb923c"/>`} };

Object.assign(SKILLS,{
  saS1:{ name:'戰地天使', desc:()=>`我方全體獲得 攻擊×175% 的護盾（可疊加），淨化各一層減益；之後我方處在護盾下時傷害 +15%。薪火超過 45 時再多清一層。`,
    use(c){ aliveAllies().forEach(a=>{ giveShield(a,stat(c,'atk')*1.75);
        for(let k=0;k<(kindle(c)>45?2:1);k++){ const i=a.buffs.map(b=>!b.good).lastIndexOf(true); if(i>=0) a.buffs.splice(i,1); } });
      state.sarahShield=true; } },
  saS2:{ name:'道德標準', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害並賦予 5 層燃燒；我方薪火超過 50 時本次倍率額外 +125%。`,
    use(c){ const t=T(); sarahHeart(c); dealDamage(c,t,1.75+(kindle(c)>50?1.25:0),{type:'magic'}); addBurn(t,5,c); } },
  saUlt:{ name:'廢墟之中的光明', attack:true, desc:()=>`全體 攻擊×350% 魔法傷害並賦予 3 層燃燒，這次大招爆擊傷害 +35%；薪火超過 30 時，我方攻擊 +25%（三回合），並獲得五層光暈：攻擊敵人時一層光暈轉成一層燃燒。`,
    use(c){ const big=kindle(c)>30; sarahHeart(c); E().forEach(e=>{ dealDamage(c,e,3.5,{type:'magic',ult:true,critDmgBonus:.35,label:'大招'}); addBurn(e,3,c); });
      if(big){ teamBuff({key:'ruinLight',name:'光明',turns:3,good:true,mods:{atkPct:.25}}); aliveAllies().forEach(a=>a.halo=5); log('全隊獲得五層光暈'); } } },
});

;
'use strict';
// 基礎石（4.2限定）岩系（遊戲內歸為土）男性・160 公分・主C／反擊
// 沙盤推演：記錄本回合敵方攻擊次數為預估值；下回合開始剩餘次數 = 10 − 預估值，≥0 時反擊傷害 +剩餘×20%，持續一回合
// 　剩餘次數每點同時轉換成一層超出預估，每層自身爆擊傷害 +10%，同樣持續一回合
// 　土木保護：進場時我方全體永久免傷 35%（dr，和替代工程的免傷相乘）
// 地脈：敵方每攻擊一次 +4、我方每次攻擊（攻擊技能／大招／追擊，多段算一次；反擊不算）+2、敵方行動階段沒攻擊的敵人每名 +10；上限 40，每層自身物理傷害 +3%
// 賦予內涵：三回合預備反擊；期間我方攻擊／我方反擊（一次範圍反擊算一次，含自己）／敵方攻擊都疊一層變質（最多五層，每層倍率 +25%），保留到預備反擊結束；回合結束時全體 攻擊×220% 物理反擊
// 替代工程：施放時對單體 攻擊×250% 物理反擊（算反擊：吃反擊加成、疊變質，不算攻擊技能）；本回合六層，敵方每攻擊一次 −1 層；有剩 → 下回合自身反擊爆傷 +45%；打完 → 下回合我方全體免傷 35%，並獲得超出交付（攻擊 +30%）
// 石之基礎：大招只需三點（格數也只有三）；兩回合內賦予內涵額外多反擊 1 次（地脈 10/20/30/40 → 2/3/4/5 次），並附加本回合反擊傷害 ×25%；期間自身大招傷害 +12%，反擊視作大招、享用大招增益；土木保護的免傷翻倍（35% → 70%）
// 地基塑造（設計在 js/systems/crystal.js 的 SHAPES.stone；c.shape 由 battle.js 帶入 0～5）
// 一：地脈上限 50，50 層時大招額外反擊 8 次；地脈達 30 層獲得「趕工」（每回合可行動三次，見 v23.js maxActs）
// 二：工序每層 +35%、交付程序 250%　三：替代工程 300%、大地工程期間替代工程的反擊倍率加成 +30% → +50%
// 四：沙盤推演 交付×30%、至少 60%；我方在土木保護下反擊穿透 +10%　五：大地工程持續三回合，自身大招傷害增益 +24%（共 36%）
const stoneShape=c=>(c&&c.shape)||0;
const stoneVeinMax=c=>stoneShape(c)>=1?50:40;
const stoneStance=c=>hasBuff(c,'stStance');
const stoneExtra=c=>stoneShape(c)>=1&&c.vein>=50?8:Math.max(1,Math.min(5,1+Math.floor(c.vein/10)));
const stoneMult=c=>(stoneShape(c)>=2?2.5:2.2)+(stoneShape(c)>=2?.35:.25)*c.alter+(c.ctrUp||0);   // ctrUp：石之基礎期間施放替代工程，本回合反擊倍率 +30%／次

CHARS.stone={ name:'基礎石', ver:'4.2限定', star:5, elem:'土', gender:'男性', tags:'主C/反擊', color:'#a8a29e',
  hp:1150, atk:118, def:65, cr:.12, cd:.6,
  ultCost:3, ultMax:3,
  passives:[
    ['沙盤推演','每回合記錄敵方攻擊我方的次數作為預估值。<br>下回合開始時，交付日 = 十層工期 − 預估值；反擊傷害 +交付日×20%，至少 +40%，被打超過 10 次也有，持續一回合。<br>超出交付日的點數每點另外轉換成一層延期：每層自身爆擊傷害 +10%、爆擊率 +5%，同樣持續一回合。<br>進場時我方全體獲得土木保護：永久免傷 35%。'],
    ['地脈','敵方每攻擊一次 +4、我方每攻擊一次 +2、敵方沒有攻擊時 +10，最多 40 層。<br>每層使自身反擊傷害 ×(1＋3%)，獨立相乘，不和其他增傷加總（40 層 ×2.2）。<br>地脈達到 10／20／30／40 時，大招的額外反擊次數變成 2／3／4／5 次。<br>沉陷：自身每次反擊命中，使敵人物理防禦 −1%，永久，最多 −40%。'] ],
  init:c=>{ c.vein=0; c.hitsNow=0; c.foes=new Set(); c.estimate=null; c.sandBonus=0; c.alter=0; c.over=0; c.ctrDealt=new Map(); c.subLayers=0; c.subOn=false;
    c.subCrit=false; c.subGuard=false; c.ultBonus=0; c.ctrUp=0; c.rushOn=false; },
  res:c=>[`地脈 ${c.vein}/${stoneVeinMax(c)}`,stoneShape(c)?`塑造 ${stoneShape(c)}`:'',c.rushOn?'趕工（三次行動）':'',
    stoneStance(c)?`🪨開工日・工序 ${c.alter}/5`:'',
    c.over&&hasBuff(c,'stSand')?`延期 ${c.over}（爆傷 +${c.over*10}%）`:'',
    c.subOn?`替代工程 ${c.subLayers} 層`:'',
    `本回合被攻擊 ${c.hitsNow}`,
    hasBuff(c,'stUlt')?`大地工程・額外反擊 ${stoneExtra(c)} 次・全隊免傷 70%`:''].filter(Boolean).join('・'),
  dmgMod(c,t,opt){ return opt.counter&&hasBuff(c,'stSand')?c.sandBonus:0; },   // 地脈改成在 stoneHit 另外相乘
  battleStart(c){ stoneShelter(); log(`🧱 ${c.name}【土木保護】我方全體永久免傷 35%`); },
  turnStart(c){
    stoneShelter();   // 復活的隊友補回來（同 key 不會重複疊）
    if(c.alter&&!stoneStance(c)){ c.alter=0; log(`🪨 ${c.name} 開工日結束，工序清空`); }
    if(c.estimate!=null){
      const rest=10-c.estimate, over=Math.max(0,rest);
      c.sandBonus=stoneShape(c)>=4?Math.max(.6,rest*.3):Math.max(.4,rest*.2); c.over=over;   // 保底 +40%（被打超過 10 次也不歸零）
      c.buffs=c.buffs.filter(b=>b.key!=='stSand');   // 同名增益不會更新數值，先移除舊的
      addBuff(c,{key:'stSand',name:'沙盤推演',turns:1,good:true,mods:{critDmg:over*.1,critRate:over*.05}});
      floatText(c,`反擊 +${Math.round(c.sandBonus*100)}%`,'info'); log(`🗺 ${c.name}【沙盤推演】預估 ${c.estimate} 次，交付日 ${rest}：反擊傷害 +${Math.round(c.sandBonus*100)}%${over?`，延期 ${over} 層：爆傷 +${over*10}%、爆率 +${over*5}%`:''}`);
      c.estimate=null;
    }
    if(c.subCrit){ c.subCrit=false; addBuff(c,{key:'stCrit',name:'替代工程・爆傷',turns:1,good:true}); log(`🧱 ${c.name}【替代工程】敵方沒打完：本回合反擊爆傷 +45%`); }
    if(c.subGuard){ c.subGuard=false; teamBuff({key:'stGuard',name:'替代工程・免傷',turns:1,good:true,mods:{dmgTaken:-.35}});
      teamBuff({key:'stOver',name:'超出交付',turns:1,good:true,mods:{atkPct:.3}}); log(`🧱 ${c.name}【替代工程】敵方打完六次：本回合我方全體免傷 35%，超出交付：攻擊 +30%`); }
  },
  onCast(self,c,sk){ if(sk.attack) stoneAllyHit(self); },
  onChase(self){ stoneAllyHit(self); },
  onCounter(self){ stoneAlter(self); },   // 隊友反擊（洛第【第二刀鋒】）；瑪琳的反擊大招走 onCast
  onAttacked(self,victim,enemy){
    self.hitsNow++; self.foes.add(enemy); addVein(self,4); stoneAlter(self);
    if(self.subOn&&self.subLayers>0) self.subLayers--;
  },
  roundEnd(c){
    // 這回合沒有攻擊的敵人，每名 +10 地脈（先加再反擊）
    const idle=E().filter(e=>!c.foes.has(e)).length; c.foes.clear();
    if(idle){ log(`⛰ ${c.name}【地脈】${idle} 名敵人沒有攻擊`); addVein(c,idle*10); }
    if(stoneStance(c)){
      const ult=hasBuff(c,'stUlt'), times=ult?1+stoneExtra(c)+(c.ultBonus||0):1;
      if(c.ultBonus) log(`🪨 ${c.name}【大地工程】替代工程轉成 ${c.ultBonus} 次額外反擊，反擊倍率 +${Math.round(c.ctrUp*100)}%`);
      // 排進反應佇列，一輪一輪打出來（同一回合結束內結算完）
      for(let i=0;i<times;i++) react(()=>{ if(c.alive&&E().length) stoneCounter(c); });
      react(()=>{ if(!ult||!c.alive) return; let tot=0;
        c.ctrDealt.forEach((d,e)=>{ tot+=d; if(d>0&&e.alive){ const add=Math.round(d*.25); rawDamage(c,e,add,'大地工程・附加'); tot+=add; } });
        // 這回合大招反擊（含附加）的總傷害：大字顯示＋日誌
        if(tot>0){ banner(`以石點綴成明日 總傷害 ${tot.toLocaleString()}`,CHARS.stone.color,true); floatText(c,`總傷 ${tot.toLocaleString()}`,'crit'); log(`🪨 ${c.name}【以石點綴成明日】本回合反擊總傷害 ${tot.toLocaleString()}（${times} 次反擊＋附加）`); } });
    }
    react(()=>{ c.ctrDealt.clear(); c.ultBonus=0; c.ctrUp=0; });
    if(c.subOn){ if(c.subLayers>0) c.subCrit=true; else c.subGuard=true; c.subOn=false; c.subLayers=0; }
    c.estimate=c.hitsNow; c.hitsNow=0;
  },
  skills:['stS1','stS2'], ult:'stUlt' };

function addVein(c,n){ const b=c.vein; c.vein=Math.min(stoneVeinMax(c),b+n); if(c.vein>b) floatText(c,`地脈 +${c.vein-b}`,'info');
  if(stoneShape(c)>=1&&!c.rushOn&&c.vein>=30){ c.rushOn=true; addBuff(c,{key:'stRush',name:'趕工',turns:9999,good:true,dispellable:false}); floatText(c,'趕工','info'); log(`🪨 ${c.name}【趕工】地脈達到 30 層，之後每回合可以行動三次`); } }
function stoneAlter(c){ if(stoneStance(c)&&c.alter<5) c.alter++; }
function stoneAllyHit(c){ addVein(c,2); stoneAlter(c); }
const stoneGuardUp=t=>{ const s=findAlly('stone'); return s&&hasBuff(s,'stUlt')&&hasBuff(t,'stShelter')?.35:0; };   // 石之基礎期間土木保護翻倍（v16.js allyDR）
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    if(opt.counter&&src&&src.isAlly&&hasBuff(src,'stShelter')){ const s=findAlly('stone'); if(s&&stoneShape(s)>=4) opt={...opt,pen:(opt.pen||0)+.1}; }
    return base(src,tgt,mult,opt);
  }; })();
const stoneShelter=()=>teamBuff({key:'stShelter',name:'土木保護',turns:9999,good:true,dispellable:false,mods:{dr:.35}});
// 基礎石的反擊：替代工程的爆傷、石之基礎期間視作大招（ultLike：吃大招傷害與大招穿透）
function stoneHit(c,e,mult,label){
  const r=dealDamage(c,e,mult*(1+c.vein*.03),{type:'phys',counter:true,quake:true,ultLike:hasBuff(c,'stUlt'),critDmgBonus:hasBuff(c,'stCrit')?.45:0,label});
  c.ctrDealt.set(e,(c.ctrDealt.get(e)||0)+r.dmg); stoneSink(e); return r;
}
// 沉陷：基礎石每次反擊命中，敵人物理防禦 -1%，永久，最多 40 層（下一次反擊才吃得到）
const SINK_MAX=40;
function stoneSink(e){
  if(!e.alive) return; let b=e.buffs.find(x=>x.key==='stSink');
  if(!b){ addBuff(e,{key:'stSink',name:'沉陷',turns:9999,good:false,dispellable:false,n:0,mods:{physDefDown:0}}); b=e.buffs.find(x=>x.key==='stSink'); if(!b) return; }
  if(b.n<SINK_MAX){ b.n++; b.mods={physDefDown:.01*b.n}; }
}
function stoneCounter(c){
  const mult=stoneMult(c);
  log(`🪨 ${c.name}【交付程序】回合結束反擊（工序 ${c.alter} 層，倍率 ${Math.round(mult*100)}%，地脈 ${c.vein}）`);
  E().forEach(e=>stoneHit(c,e,mult,'交付程序'));
  stoneAlter(c);   // 自己的反擊也疊一層，下一輪就吃得到
}

Object.assign(SKILLS,{
  stS1:{ name:'工程建構', desc:c=>`進入三回合的開工日。<br>期間每當我方攻擊、我方反擊或敵方攻擊時，自身疊加一層工序，最多五層，每層倍率 +25%，持續到開工日結束。<br>每回合結束，釋放交付程序對敵方全體打出 攻擊×220% 物理反擊傷害。${c?`（目前 ${Math.round(stoneMult(c)*100)}%）`:''}`,
    use(c){ addBuff(c,{key:'stStance',name:'開工日',turns:3,good:true,dispellable:false}); floatText(c,'開工日','info'); } },
  stS2:{ name:'替代工程', desc:()=>`對單體敵人打出 攻擊×250% 物理反擊傷害（視為反擊）。<br>本回合自身獲得六層，敵方每攻擊一次減少一層。回合結束時：<br>若還有剩：下回合自身反擊爆傷 +45%。<br>若被打完：下回合我方全體免傷 35%，並獲得超出交付：我方攻擊力 +30%。<br>大地工程期間改為不打出，本回合大招額外反擊 +1 次、反擊倍率 +30%。`,
    use(c){ if(hasBuff(c,'stUlt')){ c.ultBonus=(c.ultBonus||0)+1; c.ctrUp=(c.ctrUp||0)+(stoneShape(c)>=3?.5:.3); floatText(c,'大招反擊 +1','info');
        log(`🪨 ${c.name}【大地工程】替代工程不打出，改為本回合大招額外反擊 +1 次、反擊倍率 +${stoneShape(c)>=3?50:30}%（本回合 ${c.ultBonus} 次・+${Math.round(c.ctrUp*100)}%）`); return; }
      c.subOn=true; c.subLayers=6; floatText(c,'替代工程 6 層','info');
      const t=T(); if(t){ stoneHit(c,t,stoneShape(c)>=3?3:2.5,'替代工程'); stoneAlter(c); } } },
  stUlt:{ name:'以石點綴成明日', desc:c=>`只需三點大招點數，自身大招格也只有三格。<br>進入兩回合大地工程：<br>賦予加速工程，每回合的交付程序額外多反擊一次（地脈 10／20／30／40 時為 2／3／4／5 次），並附加本回合反擊傷害 ×25% 的傷害。<br>增益期間自身大招傷害 +12%，且反擊可以享用大招增益。<br>土木保護的全體免傷翻倍（35% → 70%）。<br>期間施放替代工程不會打出，改為本回合額外反擊 +1 次、反擊倍率 +30%。${c?`（目前額外 ${stoneExtra(c)} 次）`:''}`,
    use(c){ addBuff(c,{key:'stUlt',name:'大地工程',turns:stoneShape(c)>=5?3:2,good:true,dispellable:false,mods:{ultDmg:stoneShape(c)>=5?.36:.12}}); banner('基礎石・以石點綴成明日',CHARS.stone.color,true); } },
});

;
'use strict';
// 堀萊斯（2.8下半）男性・餘暉／輔助
// 不會隨機的骰子：本回合餘暉曾疊到 6／13／20 層時，我方全體攻擊 +10／22／40%（當回合）；餘暉每第 3 的倍數發穿透 +50%
// 保障機制：餘暉發射清空後返還 10%（無條件進位）；堀萊斯在場時餘暉上限 +5
// 控制棋：之後兩回合行動格 +1；兩回合內，站在堀萊斯前方的隊友每放一次技能注入三點餘暉，後方隊友放技能則當回合我方餘暉傷害 +15%
// 滅：兩名敵人 攻擊×175% 魔法傷害，注入三點餘暉
// 多方視角：本回合餘暉每打出一發，倍率遞增 1%；餘暉爆率 +25%（以堀萊斯的爆傷計算）
const HO_STEPS=[[20,.4],[13,.22],[6,.1]];
function horaceDice(){
  const ho=findAlly('horace'); if(!ho) return;
  const hit=HO_STEPS.find(([n])=>state.glow>=n); if(!hit) return;
  const cur=allies[0]&&allies[0].buffs.find(b=>b.key==='hrDice');
  if(cur&&cur.mods.atkPct>=hit[1]) return;
  allies.forEach(a=>{ a.buffs=a.buffs.filter(b=>b.key!=='hrDice'); });
  teamBuff({key:'hrDice',name:'不會隨機的骰子',turns:1,good:true,mods:{atkPct:hit[1]}});
  floatText(ho,`全隊攻擊 +${Math.round(hit[1]*100)}%`,'info');
  log(`🎲 ${ho.name}【不會隨機的骰子】餘暉達 ${hit[0]} 層：我方全體攻擊 +${Math.round(hit[1]*100)}%`);
}
const horaceSide=(ho,c)=>{ const i=allies.indexOf(ho), j=allies.indexOf(c); return j<i?'front':j>i?'back':null; };

CHARS.horace={ name:'堀萊斯', ver:'2.8下半', star:5, elem:'光', gender:'男性', tags:'餘暉/輔助', color:'#fcd34d',
  hp:1050, atk:110, def:60, cr:.15, cd:.6,
  passives:[
    ['不會隨機的骰子','我方餘暉疊到 6／13／20 層時，我方全體攻擊 +10／22／40%（當回合）。餘暉每打到第 3 的倍數發時穿透 +50%。<br>堀萊斯在場時也會開啟餘暉：我方共用的獨立輸出，我方回合結束時每一點打一次 全隊平均攻擊×95%。'],
    ['保障機制','餘暉清空時返還 10% 的餘暉點數；堀萊斯在場時餘暉上限永久 +5。'] ],
  init:c=>{ c.apTurns=0; },
  res:c=>`餘暉 ${state.glow}/${glowCap()}${c.apTurns?`・行動格 +1（剩 ${c.apTurns} 回合）`:''}${hasBuff(c,'hrChess')?'・控制棋':''}${hasBuff(c,'hrUlt')?'・多方視角':''}`,
  turnStart(c){
    if(c.apTurns>0){ c.apTurns--; state.ap++; state.turnAP++; floatText(c,'行動格 +1','info'); log(`♟ ${c.name}【控制棋】本回合行動格 +1`); }
  },
  onCast(self,user,sk,isUlt){
    if(isUlt||user===self||!hasBuff(self,'hrChess')) return;
    const side=horaceSide(self,user);
    if(side==='front'){ addGlow(3,user); log(`♟ ${user.name} 在堀萊斯前方放技能：注入三點餘暉`); }
    else if(side==='back'&&state.hrBack!==state.turn){ state.hrBack=state.turn; floatText(user,'餘暉傷害 +15%','info'); log(`♟ ${user.name} 在堀萊斯後方放技能：本回合餘暉傷害 +15%`); }
  },
  skills:['hrS1','hrS2'], ult:'hrUlt',
  look:{hair:['#fef3c7','#92400e'],eye:'#d97706',outfit:'#1f2937',trim:'#fcd34d',accent:'#f8fafc',
    front:`<rect x="78" y="70" width="12" height="12" rx="2" fill="#f8fafc" stroke="#92400e" stroke-width=".8" transform="rotate(-12 84 76)"/>
    <circle cx="81.5" cy="73.5" r="1.1" fill="#1f2937"/><circle cx="84" cy="76" r="1.1" fill="#1f2937"/><circle cx="86.5" cy="78.5" r="1.1" fill="#1f2937"/>
    <path d="M10 76 L14 70 L18 76 L16 78 L18 86 L10 86 L12 78Z" fill="#fcd34d" stroke="#92400e" stroke-width=".7"/>`} };

Object.assign(SKILLS,{
  hrS1:{ name:'控制棋', desc:()=>`之後兩回合，我方行動格 +1。兩回合內：站在堀萊斯前方的隊友每放一次技能，額外注入三點餘暉；後方隊友放技能時，當回合我方全體餘暉傷害 +15%。`,
    use(c){ c.apTurns=2; addBuff(c,{key:'hrChess',name:'控制棋',turns:2,good:true}); floatText(c,'控制棋','info'); } },
  hrS2:{ name:'滅', attack:true, desc:()=>`對兩名敵人 攻擊×175% 魔法傷害，為我方注入三點餘暉。`,
    use(c){ twoTargets().forEach(t=>dealDamage(c,t,1.75,{type:'magic'})); addGlow(3,c); } },
  hrUlt:{ name:'多方視角', desc:()=>`本回合：餘暉每打出一發，之後的倍率累積遞增 1%；餘暉爆率 +25%（以堀萊斯的爆傷計算）。`,
    use(c){ addBuff(c,{key:'hrUlt',name:'多方視角',turns:1,good:true}); banner('堀萊斯・多方視角',CHARS.horace.color,true); } },
});

;
'use strict';
// 渡冥歌（2.9上半）暗系 男性・力場／輔助／增益
// 輓歌：力場每階所需點數 -10（20／55／90），上限 100 不變；每升一階我方獲得波紋曲（攻擊 +15%，兩回合，重複取得延長，最多五回合）
// 渡河：力場每溢出兩點轉一層電波魂（最多 50 層）：我方爆率 +2%、爆傷 +1%／層；溢出的爆率 1:1 轉大招傷害（最多 20%）
// 冥界：我方兩回合暗助（大招不佔行動格）；自身疊 12 點反斗，力場退回一階時直接 +12 點並移除反斗；注入 8 點力場
// 黑手：全體 攻擊×225% 魔法，力場 1／2／3 階倍率 +20／40／80%，電波魂 1:1 轉技能傷害；注入 8 點力場
// 渡鴉散聚離帶苦：三回合內不獲得大招點；每回合開始自動打出冥界＋黑手；力場三階倒數額外 +1 回合
const dmRipple=()=>aliveAllies().forEach(a=>{
  const b=a.buffs.find(x=>x.key==='dmRipple');
  if(b) b.turns=Math.min(5,b.turns+2); else addBuff(a,{key:'dmRipple',name:'波紋曲',turns:2,good:true,mods:{atkPct:.15}});
});

CHARS.duming={ name:'渡冥歌', ver:'2.9上半', star:5, elem:'暗', gender:'男性', tags:'力場/輔助/增益', color:'#6d28d9',
  hp:1050, atk:112, def:60, cr:.15, cd:.55,
  passives:[
    ['輓歌','力場每個階段所需點數 -10（20／55／90 點進入一／二／三階），但上限 100 點不變。力場每成功升一階，我方獲得波紋曲：攻擊 +15%，持續兩回合，重複取得延長兩回合（最多五回合）。'],
    ['渡河','力場每溢出兩點轉為一層電波魂（最多 50 層），每層我方爆率 +2%、爆傷 +1%。溢出的爆率以 1% 換 1% 轉成我方大招傷害（最多 20%）。'] ],
  init:c=>{ c.fandou=0; c.dmRest=0; c.lockBonus=false; },
  res:c=>`${fieldTxt()}・電波魂 ${state.dmSoul||0}/50${c.fandou?`・反斗 ${c.fandou}`:''}${hasBuff(c,'dmDark')?'・暗助':''}${hasBuff(c,'dmUlt')?'・渡鴉':''}`,
  onStageUp(c,st){ dmRipple(); floatText(c,'波紋曲','info'); log(`🎼 ${c.name}【輓歌】力場升到 ${['','I','II','III'][st]} 階：我方獲得波紋曲（攻擊 +15%）`); },
  onFieldOverflow(c,n){
    const sum=n+(c.dmRest||0); c.dmRest=sum%2;
    const before=state.dmSoul||0; state.dmSoul=Math.min(50,before+(sum>>1));
    if(state.dmSoul>before){ floatText(c,`電波魂 +${state.dmSoul-before}`,'info'); log(`📻 ${c.name}【渡河】力場溢出 ${n} 點：電波魂 ${state.dmSoul} 層`); }
  },
  onFieldLock(c){ if(c.lockBonus){ c.lockBonus=false; state.field.lock++; log(`🐦‍⬛ ${c.name}【渡鴉散聚離帶苦】力場倒數 +1 回合`); } },
  onFieldReset(c){ if(c.fandou>0){ c.fandou=0; log(`🌀 ${c.name}【冥界・反斗】力場退回一階，直接 +12 點`); addField(12); } },
  turnStart(c){
    if(!hasBuff(c,'dmUlt')||!E().length) return;
    log(`🐦‍⬛ ${c.name}【渡鴉散聚離帶苦】回合開始自動打出 冥界＋黑手`); vfxCast(c,'dmS1');
    SKILLS.dmS1.use(c);
    c.casting='skill'; SKILLS.dmS2.use(c); c.casting=null;
  },
  skills:['dmS1','dmS2'], ult:'dmUlt',
  look:{hair:['#1e1b4b','#020617'],eye:'#a78bfa',outfit:'#0f0a1f',trim:'#6d28d9',accent:'#c4b5fd',
    front:`<path d="M80 62 q-6 6 0 14 q6 -2 8 -8 q4 6 10 4 q-2 -8 -10 -10z" fill="#111827" stroke="#a78bfa" stroke-width=".7"/>
    <circle cx="86" cy="66" r=".9" fill="#c4b5fd"/>
    <path d="M8 74 q4 -6 8 0 q4 6 8 0" stroke="#a78bfa" stroke-width="1.1" fill="none"/><path d="M8 82 q4 -6 8 0 q4 6 8 0" stroke="#6d28d9" stroke-width="1.1" fill="none"/>`} };

Object.assign(SKILLS,{
  dmS1:{ name:'冥界', desc:()=>`我方進入兩回合「暗助」：大招不再佔行動格。自身疊加 12 點反斗：力場退回一階時直接 +12 點並移除反斗。注入八點力場。`,
    use(c){ addBuff(c,{key:'dmDark',name:'暗助',turns:2,good:true}); c.fandou=12; floatText(c,'暗助・反斗 12','info'); addField(8); } },
  dmS2:{ name:'黑手', attack:true, desc:()=>`全體 攻擊×185% 魔法傷害；力場一／二／三階時倍率 +10／20／40%；電波魂每層 +1% 技能傷害。注入八點力場。`,
    use(c){ const m=2.25*(1+[0,.2,.4,.8][fieldStage()]), b=(state.dmSoul||0)*.01;
      E().forEach(e=>dealDamage(c,e,m,{type:'magic',dmgBonus:b})); addField(8); } },
  dmUlt:{ name:'渡鴉散聚離帶苦', desc:()=>`持續三回合：期間不再獲得大招點數；每回合開始自動打出 冥界＋黑手（不佔行動格、不給大招點）；力場三階倒數額外 +1 回合。`,
    use(c){ addBuff(c,{key:'dmUlt',name:'渡鴉',turns:4,good:true,dispellable:false});
      if(state.field.lock>0){ state.field.lock++; log(`🐦‍⬛ ${c.name} 力場倒數 +1 回合`); } else c.lockBonus=true;
      banner('渡冥歌・渡鴉散聚離帶苦',CHARS.duming.color,true); } },
});

;
'use strict';
// 鏤空心（2.8嘉年華限定）
// 力場「階數」用 fieldStage()（曼蒂在場時保底一階）；「點數」用 state.field.pts，兩個是分開的乘區
const hollowInvade=c=>hasBuff(c,'invade');
// 腦細胞 II 階：自身爆率、爆傷各 +35%，並自帶爆率溢出轉換（超過 100% 的爆率轉成爆傷）
const hollowCrit=u=>u.id==='hollow'&&fieldStage()>=2?.35:0;
CHARS.hollow={ name:'鏤空心', ver:'2.8嘉年華限定', star:5, elem:'木', gender:'男性', tags:'力場/主C/魔法', color:'#4ade80',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['腦細胞分裂','入場我方全體處在「氣場」領域（不與其他領域衝突）：技能傷害 +15%。<br>力場 30 點・腦細胞 I 階：技能1 多打一次並無視防禦；技能2 額外獲得 14 點力場。<br>力場 65 點・腦細胞 II 階：技能無視敵人的增益（例如防禦提高）；自身爆率、爆傷各 +35%，並自帶爆率溢出轉換（超過 100% 的爆率轉為爆傷）。<br>力場 100 點・腦細胞 III 階：自身技能傷害 +25%、大招傷害 +25%。'],
    ['超現實主義','每 1 點力場提供自身 0.36% 技能威力。力場進入二階後倒數三回合，期間沒升到三階就退回一階；三階持續兩回合。退回一階時保留 30 點。<br>敵人生命首次低於 80%／50%／20%／倒下時，各自動施放一次技能1（每名敵人每段一次，不算行動、不給大招點）。'] ],
  res:c=>`${fieldTxt()}${hollowInvade(c)?'・入侵':''}`,
  dmgMod(c,t,opt){
    const skill=c.casting==='skill'&&!opt.chase&&!opt.extra&&!opt.counter&&!opt.dot;
    let b=0;
    if(skill){ b+=state.field.pts*.0036; if(fieldStage()>=3) b+=.25; if(hollowInvade(c)) b+=mod(c,'ultDmg')+teamUltDmg(); }
    if(opt.ult&&fieldStage()>=3) b+=.25;
    if(hollowInvade(c)) b+=.2;                       // 全屬性克制
    return b;
  },
  // 超現實主義：敵人生命跌破 80／50／20／0% 時自動施放技能1（每名敵人每段一次）
  onDamage(self,src,tgt){
    if(tgt.isAlly) return;
    const r=tgt.alive?tgt.hp/tgt.maxHp:-1, n=[.8,.5,.2,0].filter(t=>r<t||(t===0&&!tgt.alive)).length;
    const k=n-(tgt.hoTh||0); if(k<=0) return; tgt.hoTh=n;
    for(let i=0;i<k;i++) hollowAuto(self,`${tgt.name} 生命跌破 ${['80%','50%','20%','0%'][n-k+i]}`);
  },
  skills:['hoS1','hoS2'], ult:'hoUlt',
  look:{hair:['#bbf7d0','#14532d'],eye:'#16a34a',outfit:'#052e16',trim:'#4ade80',accent:'#a3e635',short:true,
    front:`<circle cx="84" cy="74" r="12" fill="none" stroke="#4ade80" stroke-width="1.5"/><path d="M76 74 q4 -8 8 0 q4 8 8 0" fill="none" stroke="#a3e635" stroke-width="1.5"/>
    <circle cx="84" cy="74" r="4" fill="none" stroke="#bbf7d0" stroke-dasharray="2 2"/>`} };

// 自動施放技能1（不算行動、不給大招點）
function hollowAuto(c,why){
  react(()=>{ if(!c.alive||!E().length) return; log(`🧠 ${c.name} ${why}，自動施放【記憶的堅持】`); vfxCast(c,'hoS1'); banner('鏤空心・自動 記憶的堅持',CHARS.hollow.color);
    const prev=c.casting; c.casting='skill'; SKILLS.hoS1.use(c,true); c.casting=prev; hook('onCast',c,SKILLS.hoS1,false,true); });
}
// 技能共用：腦細胞 I 階無視防禦、II 階無視增益
// 技能1：目標生命低於 80%／50%／20% 時技能傷害 +10／25／50%（取最高一段）
const hollowLowHp=e=>{ const r=e.hp/e.maxHp; return r<.2?.5:r<.5?.25:r<.8?.1:0; };
function hollowHit(c,e,mult,label,lowHp){
  const st=fieldStage();
  return dealDamage(c,e,mult,{type:'magic',ignoreDef:st>=1,ignoreBuffs:st>=2,dmgBonus:lowHp?hollowLowHp(e):0,label});
}

Object.assign(SKILLS,{
  hoS1:{ name:'記憶的堅持', attack:true,
    desc:()=>`全體 攻擊×155% 魔法傷害，消耗 6 點力場（三階中或自動施放時不消耗）；敵人生命低於 80%／50%／20% 時技能傷害 +10／25／50%。腦細胞 I 階起每名敵人打兩次且無視防禦。`,
    use(c,auto){ const n=fieldStage()>=1?2:1;
      E().forEach(e=>{ for(let i=0;i<n&&e.alive;i++) hollowHit(c,e,1.55,n>1?`第 ${i+1} 擊`:'',true); });
      const f=state.field; if(!auto&&f.lock<=0&&f.pts>0){ const k=Math.min(6,f.pts); f.pts-=k; floatText(c,`力場 -${k}`,'info'); } } },
  hoS2:{ name:'形象的叛逆', attack:true, oncePerTurn:true,
    desc:()=>`全體 攻擊×165% 魔法傷害。只打到一名敵人時獲得 14 點力場；兩名以上時每名敵人 8 點（最多 20 點）。腦細胞 I 階起再額外 +14 點。每回合限一次。`,
    use(c){ const es=E(), n=es.length; es.forEach(e=>hollowHit(c,e,1.65));
      let g=n===1?14:Math.min(20,n*8); if(fieldStage()>=1) g+=14;
      addField(g); floatText(c,`力場 +${g}`,'info'); } },
  hoUlt:{ name:'入侵腦細胞', attack:true,
    desc:()=>`獲得 24 點力場，並進入三回合「入侵」：自身攻擊視為全屬性克制（傷害 +20%），技能傷害也吃得到大招增傷。放完大招後自動施放一次技能1（不佔行動格、不給大招點）。`,
    use(c){ addField(24); addBuff(c,{key:'invade',name:'入侵',turns:3,good:true}); log(`🧠 ${c.name}【入侵腦細胞】力場 +24，進入入侵狀態`);
      hollowAuto(c,'大招後'); } },
});

;
'use strict';
// 芬妮（2.9下半）——能量卡角色：用行動格打能量卡存能量，技能改用能量施放
// 能量與能量卡全隊共用，系統在 js/systems/energy.js
CHARS.fanny={ name:'芬妮', ver:'2.9下半', star:5, elem:'水', gender:'女性', tags:'副輸出/能量點數', color:'#38bdf8',
  hp:1000, atk:115, def:50, cr:.15, cd:.6,
  energyCard:true, ultCost:10, ultMax:30,   // 大招靠「累積消耗能量點」：滿 10 點可放
  passives:[
    ['水與平衡','無法直接釋放技能1、2，改由「能量技能序列」自動施放：部署能量卡角色數～角色數×2 張技能，由左到右消耗全隊共用的能量，放完一輪還有能量就從頭再來。每回合提供兩張 1～4 點能量卡給全隊共用，打出要花 1 行動格，不算任何角色的技能次數。我方打出偶數點：全體攻擊 +25%（一回合）；打出奇數點：自身爆傷 +40%。'],
    ['以水重塑','每回合開始，若全隊能量卡總點數低於「能量卡角色數×3」，改寫其中一張，使它不會是 1 點。'] ],
  init:c=>{ c.cards=[0,0]; c.cardUsed=[true,true]; },
  res:c=>`${enRes()}・大招 ${Math.min(c.ult,10)}/10${hasBuff(c,'fnEcho')?'・再現':''}${hasBuff(c,'fnSync')?'・協調':''}`,
  turnStart(){ enDeal(); },
  onEnergyGain(c,who,v){
    if(v%2===0){ teamBuff({key:'fnEven',name:'水衡',turns:1,good:true,mods:{atkPct:.25}}); log('　偶數點：我方全體攻擊 +25%（一回合）'); }
    else { addBuff(c,{key:'fnOdd',name:'水衡・奇',turns:999,good:true,mods:{critDmg:.4}}); log('　奇數點：芬妮爆傷 +40%'); }
  },
  projInit:enProjInit,
  skills:['fnC0','fnC1','fnS1','fnS2'], ult:'fnUlt' };

function fnWrath(c,echo){
  const boost=state.enUsed>fnEnergyChars()*2, m=2.05*(boost?1.45:1);
  E().forEach(e=>dealDamage(c,e,m,{type:'magic',base:c.atk,label:(echo?'再現':'')+(boost?'・倍率 +45%':'')}));
}

Object.assign(SKILLS,{
  fnC0:fnCardSkill(0), fnC1:fnCardSkill(1),
  fnS1:{ name:'水換', ...enCost(2), enOnce:true,
    desc:c=>`消耗 2 點全隊能量（不佔行動格）。一卡：每回合只放一次。我方全體爆率 +35%，並依本回合打出的能量點數（最多 12）×3% 獲得穿透，持續兩回合。${c?`（能量 ${state.en}・本回打出 ${state.enPlayed}）`:''}`,
    use(c){ fnSpend(c,2); const pen=Math.min(12,state.enPlayed)*.03;
      teamBuff({key:'fnSwap',name:'水換',turns:2,good:true,mods:{critRate:.35,pen}}); log(`　我方爆率 +35%、穿透 +${pct(pen)}（兩回合）`); } },
  fnS2:{ name:'水怒', ...enCost(3), attack:true,
    desc:c=>`消耗 3 點全隊能量（不佔行動格）。群體 基礎攻擊×205% 魔法傷害；本回合使用的能量超過「能量卡角色數×2」時倍率提高 45%。${c&&hasBuff(c,'fnEcho')?'（再現中：釋放後自動再放一次）':''}`,
    use(c){ fnSpend(c,3); fnWrath(c,false);
      if(hasBuff(c,'fnEcho')&&E().length){ log(`💧 ${c.name}【再現】水怒自動再放一次`); fnWrath(c,true); } } },
  fnUlt:{ name:'浪潮之息', attack:true, freeUlt:true,
    desc:()=>`（累積消耗能量 10 點可釋放，不佔行動格）全體 攻擊×500% 魔法傷害；我方獲得兩回合「協調」（分配的能量卡 +1 點），且自身獲得兩回合「再現」（期間每次釋放技能2 都自動再放一次）。`,
    use(c){ E().forEach(e=>dealDamage(c,e,5,{type:'magic',ult:true,label:'大招'}));
      teamBuff({key:'fnSync',name:'協調',turns:2,good:true}); addBuff(c,{key:'fnEcho',name:'再現',turns:2,good:true,dispellable:false}); log('　我方獲得協調（能量卡 +1 點），水怒獲得再現，皆兩回合'); } },
});
fnCardNames('fnC','fanny');

;
'use strict';
// 貝兒（3.0上）——寶石：掛在敵人身上，場上最多 30 顆
const GEM_MAX=30;
const gemTotal=()=>enemies.reduce((s,e)=>s+(e.alive?(e.gem||0):0),0);
const belleGem=()=>findAlly('belle')?gemTotal()*.015:0;   // 天賦2：敵方每顆寶石 → 我方爆率、爆傷 +1.5%
function addGem(e,n){
  if(!e||!e.alive||n<=0) return 0;
  const k=Math.min(n,GEM_MAX-gemTotal()); if(k<=0) return 0;
  e.gem=(e.gem||0)+k; floatText(e,`💎+${k}`,'info');
  const b=findAlly('belle');
  if(b){ b.gemAcc=(b.gemAcc||0)+k; while(b.gemAcc>=3){ b.gemAcc-=3; react(()=>belleAuto(b)); } }
  return k;
}
function takeGems(){ let n=0; enemies.forEach(e=>{ n+=e.gem||0; e.gem=0; }); return n; }
// 技能1 的本體（手動施放與【盤算】自動施放共用）
function belleS1(c,auto){
  const t=T(); if(!t) return;
  const had=(t.gem||0)>0, g=gemTotal();
  dealDamage(c,t,1.85,{chase:auto,label:auto?'盤算':'',critDmgBonus:had?g*.02:0});
  if(auto) chaseEvent(c);
  addGem(t,1);
  if(had) aliveAllies().forEach(a=>{ const i=a.buffs.findIndex(b=>!b.good); if(i>=0){ a.buffs.splice(i,1); floatText(a,'淨化','info'); } });
}
function belleAuto(b){
  if(!b.alive||!E().length) return;
  log(`💎 ${b.name}【盤算】敵方累積三顆寶石，自動釋放奢侈攻擊`); anim(b,'lunge'); belleS1(b,true);
}

CHARS.belle={ name:'貝兒', ver:'3.0上', star:5, elem:'木', gender:'女性', tags:'追擊/治療/增益', color:'#34d399',
  hp:1000, atk:110, def:55, cr:.15, cd:.55,
  passives:[
    ['綠寶石','我方攻擊帶有寶石的敵人時，全體回復「敵方寶石數×攻擊力×15%」（每次行動一次）。場上敵方寶石最多 30 顆。'],
    ['盤算','敵方每累積三顆寶石，貝兒自動釋放技能1；隊友的追擊打到的敵人 +1 顆寶石。敵方每有一顆寶石，我方爆率與爆傷 +1.5%。敵人退場時寶石轉移到其他敵人身上。'] ],
  init:c=>{ c.gemAcc=0; c.healDone=false; },
  res:c=>`寶石 ${gemTotal()}/${GEM_MAX}・爆率爆傷 +${pct(belleGem())}${aliveAllies().some(a=>a.gemGuard>0)?`・護身 ${aliveAllies().reduce((s,a)=>s+(a.gemGuard||0),0)}`:''}`,
  turnStart(c){ c.healDone=false; },
  onCast(self){ self.healDone=false; },
  onChase(self){ self.healDone=false; },
  onDamage(self,src,tgt,info){
    if(info.dot) return;
    // 敵人退場：寶石轉移
    if(!tgt.alive&&tgt.gem>0){ const n=tgt.gem; tgt.gem=0; const o=E()[0]; if(o){ o.gem=(o.gem||0)+n; floatText(o,`💎 轉移 ${n}`,'info'); } }
    if(info.chase&&src!==self&&tgt.alive) addGem(tgt,1);
    if((tgt.gem||0)>0&&!self.healDone){ self.healDone=true; const amt=gemTotal()*stat(self,'atk')*.15;
      aliveAllies().forEach(a=>heal(self,a,amt)); }
  },
  skills:['beS1','beS2'], ult:'beUlt' };

Object.assign(SKILLS,{
  beS1:{ name:'奢侈攻擊', attack:true,
    desc:()=>`單體 攻擊×185%，並給目標一顆寶石。若目標原本就帶有寶石：本次爆傷 +（敵方寶石數×2%），並清除我方每人一層負面效果。（目前寶石 ${gemTotal()}）`,
    use(c){ belleS1(c,false); } },
  beS2:{ name:'重新換算',
    desc:()=>`收回敵方所有寶石，回復我方「收回數×基礎攻擊×50%」（平均分給全體）；收回的寶石平均分到我方身上，每被攻擊一次消耗一顆並抵擋 50% 傷害。（目前寶石 ${gemTotal()}）`,
    use(c){ const n=takeGems(), al=aliveAllies(); if(!n){ log('　敵方沒有寶石可收回'); return; }
      const each=n*c.atk*.5/al.length; al.forEach(a=>heal(c,a,each));
      for(let i=0;i<n;i++){ const a=al[i%al.length]; a.gemGuard=(a.gemGuard||0)+1; }
      log(`　收回 ${n} 顆寶石，分給我方當護身`); } },
  beUlt:{ name:'招財進寶', attack:true,
    desc:()=>`收回所有寶石並轉移到目標身上，單體 攻擊×(500%＋收回數×10%)；目標獲得三回合「重擔」：我方追擊打它傷害 +25%。（目前寶石 ${gemTotal()}）`,
    use(c){ const t=T(); if(!t) return; const n=takeGems(); t.gem=Math.min(GEM_MAX,n);
      if(n) floatText(t,`💎 ×${n}`,'info');
      dealDamage(c,t,5+n*.1,{ult:true,label:`大招・寶石 ${n}`});
      if(t.alive) addBuff(t,{key:'burden',name:'重擔',turns:3,good:false,mods:{chaseTaken:.25}}); } },
});

;
'use strict';
// 海納（3.0下半）暗系 女性・170 公分・35 歲・位移／輔助
// 站位與核石在 js/systems/shift.js；持有的核石存在 c.ult（大招不用大招點，消耗 9 顆核石）
CHARS.haina={ name:'海納', ver:'3.0下半', star:5, elem:'暗', gender:'女性', tags:'位移/輔助', color:'#8b7cf6',
  hp:1000, atk:118, def:50, cr:.12, cd:.6, shifter:true, coreUlt:true, ultCost:9, ultMax:99,
  passives:[
    ['黑砂','四個位置腳下各有核石，我方位移到新位置時拾取：攻擊力 +50%（一回合），原位置重新生成一顆核石。'],
    ['幸運','自己或隊友每被位移一次獲得一層換新：自身爆擊率 +1%、爆傷 +2%（最多 25 層）。每累積五次，隨機一個位置的核石翻倍。'] ],
  init:c=>{ c.luck=0; c.shiftN=0; },
  res:c=>`核石 ${c.ult}・換新 ${c.luck}/25・腳下 ${(state.cores||[]).join('/')}${shiftAP()?'・行動格 +1':''}`,
  turnStart(c){ if(shiftAP()) teamBuff({key:'hnPen',name:'絕對機率',turns:1,good:true,mods:{pen:.25}}); },
  onShift(c,moved){
    c.luck=Math.min(25,c.luck+moved.length); c.permCritRate=c.luck*.01; c.permCritDmg=c.luck*.02;
    const k=Math.floor((c.shiftN+moved.length)/5)-Math.floor(c.shiftN/5); c.shiftN+=moved.length;
    for(let n=0;n<k;n++){ const i=Math.floor(Math.random()*state.cores.length); state.cores[i]*=2; state.bolts[i]*=2; log(`🎲 ${c.name}【幸運】${i+1} 號位的核石翻倍（${state.cores[i]} 顆）`); }
  },
  // 大招後的幸運星：持有核石的隊友攻擊後隨機前後位移
  onCast(self,c,sk){ if(c===self||!sk.attack||!hasBuff(c,'hnStar')||!c.alive) return;
    const i=lineIdx(c), d=i===0?-1:i===state.line.length-1?1:Math.random()<.5?1:-1; floatText(c,'幸運星','info'); shiftMove(c,d); },
  skills:['hnS1','hnS2'], ult:'hnUlt' };

Object.assign(SKILLS,{
  hnS1:{ name:'相對機率', noUlt:true, desc:()=>'全隊技能與大招傷害 +25%（兩回合），自身向前一格。持有超過兩顆核石時消耗兩顆，場上其他位置各隨機多出 1～2 顆。',
    proj:s=>{ if(s.ult>2) s.ult-=2; },
    use(c){ teamBuff({key:'hnOdds',name:'相對機率',turns:2,good:true,mods:{skillDmg:.25,ultDmg:.25}}); shiftMove(c,1);
      if(c.ult>2){ addCore(c,-2); const me=lineIdx(c); state.cores=state.cores.map((n,i)=>i===me?n:n+1+Math.floor(Math.random()*2)); log(`　場上核石：${state.cores.join('／')}`); } } },
  hnS2:{ name:'絕對機率', noUlt:true, desc:()=>'自身向後兩格，被擠動的隊友各得三顆核石。下回合起兩回合內，我方行動格 +1、全體穿透 +25%。',
    use(c){ shiftMove(c,-2).forEach(a=>{ if(a!==c) addCore(a,3); });
      if(state.hnTo<=state.turn) state.hnFrom=state.turn+1; state.hnTo=state.turn+2; } },
  hnUlt:{ name:'幸運星', attack:true, desc:()=>'（不用大招點，消耗九顆核石）對單體造成 攻擊×700% 物理傷害，全隊隨機位移。之後兩回合拾取核石額外 +1 顆，持有核石的隊友獲得幸運星：攻擊後隨機前後位移一格，物理傷害 +25%。',
    use(c){ dealDamage(c,T(),7,{ult:true,label:'大招'});
      addBuff(c,{key:'hnUlt',name:'拾取 +1',turns:2,good:true,dispellable:false});
      const old=state.line; let l; do l=old.slice().sort(()=>Math.random()-.5); while(l.join()===old.join()); shiftTo(l);
      aliveAllies().forEach(a=>{ if(a!==c&&coreOf(a)>0) addBuff(a,{key:'hnStar',name:'幸運星',turns:2,good:true,mods:{physDmg:.25}}); }); } },
});

;
'use strict';
// 摩斯（3.1上半）土系 男性・185 公分・26 歲・能量／治療。和莫爾斯（morse）是不同角色
// 能量與能量卡全隊共用，系統在 js/systems/energy.js；技能改用能量施放
const MX_TIER=[15,30,45,60];
function mxPower(c){ const k=MX_TIER.filter(n=>c.enTotal>=n).length; if(!k) return;
  aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='mxCode'); if(b) b.mods={atkPct:k*.03}; else addBuff(a,{key:'mxCode',name:'破解',turns:9999,good:true,dispellable:false,mods:{atkPct:k*.03}}); });
  if(k>c.enTier){ c.enTier=k; log(`📡 ${c.name}【破解】累積 ${c.enTotal} 點能量：全體攻擊 +${k*3}%`); } }
const mxHeal=(c,m)=>aliveAllies().forEach(a=>heal(c,a,stat(c,'atk')*m));

CHARS.moss={ name:'摩斯', ver:'3.1上半', star:5, elem:'土', gender:'男性', tags:'能量點數/治療', color:'#b08d57',
  hp:1050, atk:112, def:60, cr:.1, cd:.5, energyCard:true, ultCost:6, ultMax:18,   // 大招：累積消耗 6 點能量
  passives:[
    ['回聲','無法直接釋放技能1、2，改由「能量技能序列」自動施放：部署能量卡角色數～角色數×2 張技能，由左到右消耗全隊共用的能量，放完一輪還有能量就從頭再來。每回合提供兩張 1～4 點能量卡給全隊共用，打出要花 1 行動格，不算任何角色的技能次數。我方每消耗 1 點能量，自身治療量 +1%（最多 30%）；我方每次獲得治療，能量角色傷害 +10%（一回合，不疊加）。'],
    ['破解','我方打出的能量點數累積到 15／30／45／60 時，全體攻擊力 +3／6／9／12%。'] ],
  init:c=>{ c.cards=[0,0]; c.cardUsed=[true,true]; c.enSpent=0; c.enTotal=0; c.enTier=0; c.healUp=0; },
  res:c=>`${enRes()}・大招 ${Math.min(c.ult,6)}/6・累積 ${c.enTotal}/60・治療 +${pct(c.healUp)}`,
  turnStart(c){ recalcAllHp(); enDeal(); mxPower(c); },   // recalcAllHp：【加密】的生命上限到期後收回
  onEnergyGain(c,who,n){ c.enTotal+=n; mxPower(c); },
  onEnergySpend(c,who,n){ c.enSpent+=n; c.healUp=Math.min(.3,c.enSpent*.01); if(hasBuff(c,'mxUlt')) mxHeal(c,.35); },
  projInit:enProjInit,
  skills:['mxC0','mxC1','mxS1','mxS2'], ult:'mxUlt' };

const mxSkill=o=>({ ...enCost(2), ...o });
Object.assign(SKILLS,{
  mxC0:fnCardSkill(0), mxC1:fnCardSkill(1),
  mxS1:mxSkill({ name:'加密', desc:c=>`消耗 2 點全隊能量（不佔行動格）。我方全體生命上限 +8%（兩回合），並回復 攻擊×100% 生命。${c?`（能量 ${state.en}）`:''}`,
    use(c){ fnSpend(c,2); teamBuff({key:'mxHp',name:'加密',turns:2,good:true,mods:{hpPct:.08}}); recalcAllHp(); mxHeal(c,1); } }),
  mxS2:mxSkill({ name:'解密', desc:c=>`消耗 2 點全隊能量（不佔行動格）。敵方全體對我方傷害 -20%、防禦 -10%，整場有效。${c?`（能量 ${state.en}）`:''}`,
    use(c){ fnSpend(c,2); E().forEach(e=>addBuff(e,{key:'mxWeak',name:'解密',turns:9999,good:false,mods:{dmgPct:-.2,defPct:-.1}})); } }),
  mxUlt:{ name:'摩斯電碼', attack:true, freeUlt:true, desc:()=>'（累積消耗能量 6 點可釋放，不佔行動格）對單體造成 攻擊×400% 物理傷害。三回合內我方每消耗一次能量，全體回復 攻擊×35% 生命。',
    use(c){ dealDamage(c,T(),4,{ult:true,label:'大招'}); addBuff(c,{key:'mxUlt',name:'摩斯電碼',turns:3,good:true,dispellable:false}); } },
});
fnCardNames('mxC','moss');

;
'use strict';
// 茉莉花（3.1下半）位移副 C。性別未定
// 站位、核石與閃電石在 js/systems/shift.js（state.bolts：各位置的核石中有幾顆是閃電石）
const JS_TIER=[[12,.4],[8,.25],[4,.15]];
const jsTier=c=>(JS_TIER.find(([n])=>c.jsTotal>=n)||[0,0])[1];
function jsPower(c){ const k=jsTier(c); if(!k) return;
  aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='jsPhys'); if(b) b.mods={physDmg:k}; else addBuff(a,{key:'jsPhys',name:'換位',turns:9999,good:true,dispellable:false,mods:{physDmg:k}}); });
  if(k>c.jsLv){ c.jsLv=k; log(`⚡ ${c.name} 我方累積位移 ${c.jsTotal} 次：全隊物理傷害 +${pct(k)}`); } }

CHARS.jasmine={ name:'茉莉花', ver:'3.1下半', star:5, elem:'土', gender:'未定', tags:'位移/副輸出', color:'#f2e58a',
  hp:980, atk:122, def:48, cr:.15, cd:.6, shifter:true,
  passives:[
    ['閃電石','每回合開始把場上兩顆核石改寫成閃電石（只改種類，數量不變）。拾取到閃電石的隊友技能傷害 +35%（兩回合）。'],
    ['換位','我方累積位移 4／8／12 次時，全隊物理傷害 +15／25／40%（整場累積）。'] ],
  init:c=>{ c.jsTotal=0; c.jsTurn=0; c.jsLv=0; },
  res:c=>`累積位移 ${c.jsTotal}/12・本回合 ${c.jsTurn}・閃電石 ${(state.bolts||[]).join('/')}${hasBuff(c,'jsUlt')?'・位移算兩次':''}`,
  turnStart(c){ c.jsTurn=0; jsPower(c);
    let n=0; for(;n<2;n++){ const o=state.cores.map((v,i)=>i).filter(i=>state.bolts[i]<state.cores[i]); if(!o.length) break; state.bolts[pick(o)]++; }
    if(n){ floatText(c,`閃電石 +${n}`,'info'); log(`⚡ ${c.name}【閃電石】改寫 ${n} 顆核石`); } },
  onShift(c,moved){ const n=moved.length*(hasBuff(c,'jsUlt')?2:1); c.jsTotal+=n; c.jsTurn+=n; jsPower(c); },
  endTurn(c){ const n=Math.min(12,c.jsTurn); if(!hasBuff(c,'jsS2')||!n) return;
    log(`⚡ ${c.name}【${SKILLS.jsS2.name}】本回合位移 ${c.jsTurn} 次，攻擊 ${n} 次`); anim(c,'lunge'); c.casting='skill';
    for(let i=0;i<n&&E().length;i++) dealDamage(c,T(),.75,{label:SKILLS.jsS2.name});
    c.casting=null; },
  skills:['jsS1','jsS2'], ult:'jsUlt' };

Object.assign(SKILLS,{
  jsS1:{ name:'破綻', desc:()=>'目標防禦 -30%，我方全體爆擊率 +20%、爆傷 +45%（皆兩回合），自身向前一格。',
    use(c){ const t=T(); if(t) addBuff(t,{key:'jsDef',name:'破綻',turns:2,good:false,mods:{defPct:-.3}});
      teamBuff({key:'jsCrit',name:'破綻・爆擊',turns:2,good:true,mods:{critRate:.2,critDmg:.45}}); shiftMove(c,1); } },
  jsS2:{ name:'連環閃擊', desc:c=>`持續兩回合：我方行動結束時，依本回合位移次數攻擊目標，每次 攻擊×75% 物理傷害（最多 12 次）。${c?`（本回合已位移 ${c.jsTurn} 次）`:''}`,
    use(c){ addBuff(c,{key:'jsS2',name:'連環閃擊',turns:2,good:true,dispellable:false}); } },
  jsUlt:{ name:'雷霆換位', attack:true, desc:()=>'群體 攻擊×450% 物理傷害，場上核石全部改寫成閃電石。兩回合內，位移對「換位」與「連環閃擊」都算兩次，閃電石的技能傷害加成提高到 +50%。',
    use(c){ E().forEach(e=>dealDamage(c,e,4.5,{ult:true,label:'大招'})); state.bolts=state.cores.slice();
      addBuff(c,{key:'jsUlt',name:'雷霆換位',turns:2,good:true,dispellable:false}); } },
});

;
'use strict';
// 貝利爾（3.2 限定）：薪火／追擊／輸出
// 設計原文的「天賦1 來財／天賦2 免費的」照內容當成技能 1／2。
const BY_CRYS={
  red:{n:'紅水晶',d:'每回合開始獲得 10 層薪火',col:'#ef4444'},
  green:{n:'綠水晶',d:'水晶掌控所需的累積薪火 −5 層',col:'#22c55e'},
  blue:{n:'藍水晶',d:'薪火上限 +30 層',col:'#3b82f6'},
  purple:{n:'紫水晶',d:'每釋放 3 次水晶掌控，再追擊一次',col:'#a855f7'} };
let byPick=(()=>{ try{ const v=JSON.parse(localStorage.getItem('w3022.beryl')); return Array.isArray(v)&&v.length===2&&v.every(k=>BY_CRYS[k])?v:['red','blue']; }catch(e){ return ['red','blue']; } })();
const byHas=(c,k)=>(c.crys||[]).includes(k);
// 薪火上限 80；隊上每多一名薪火角色 +20；藍水晶 +30
const byCap=c=>fireCap();   // 全隊共用薪火上限（js/systems/v16.js）
const BY_CTRL_MAX=65;   // 消耗貨幣疊的水晶掌控倍率層數上限（每層 +3%）
const byS=c=>(c&&c.shape)||0;   // 璀璨切面（塑造，js/systems/crystal.js SHAPES.beryl）
const byMult=c=>(byS(c)>=2?2.5:2.05)+(byS(c)>=2?.04:.03)*(c.ctrlUp||0);   // 水晶掌控倍率（塑造二：250%、每枚 +4%）
const byNeed=c=>Math.max(5,(byS(c)>=1?15:20)-(byHas(c,'green')?5:0)-(c.byCut||0));
const byEff=()=>{ const n=E().length; return n>=4?1:n===3?1.25:n===2?1.5:2; };   // 敵人越少，疊薪火越快
// 獲得薪火：raw＝固定量（不吃敵人數效率）
function byGain(c,n,why,raw){
  if(!c||!c.alive||n<=0) return;
  const tp=allies.find(a=>a.id==='tephe'&&a.crystal&&a.alive), g=Math.max(1,Math.round(raw?n:n*byEff()*(tp?tpEff(tp):1))), add=Math.min(g,Math.max(0,byCap(c)-c.fire));
  if(tp&&g>add) tp.fireOver=Math.min(40,tp.fireOver+g-add);   // 泰普荷晶化二：溢出儲存
  c.fire+=add; if(tp) tpSync(tp); c.fireTurn+=g; c.fireAcc+=g;
  floatText(c,`薪火 +${add}`,'info'); if(why) log(`🔥 ${c.name}【薪火】+${add}（${why}${add<g?'，已達上限':''}）`);
  byTry(c);
}
function byCoin(c,d){
  c.coin=Math.max(0,c.coin+d);
  if(d<0){ c.coinSpent-=d; c.ctrlUp=Math.min(BY_CTRL_MAX,(c.ctrlUp||0)-d); if(c.coin===0&&c.budget){ c.budget=false; c.overNext=true; log(`💰 ${c.name}【預算】貨幣用完，下回合「超出預算」`); } }
  else byTry(c);
}
// 累積薪火達門檻就花一枚貨幣放水晶掌控
function byTry(c){
  while(c.alive&&E().length&&c.coin>0&&c.fireAcc>=byNeed(c)){ c.fireAcc-=byNeed(c); const m=byMult(c); byCoin(c,-1); react(()=>byControl(c,false,m)); }
}
function byControl(c,extra,mm){
  if(!c.alive||!E().length) return;
  log(`💎 ${c.name}【水晶掌控】${extra?'紫水晶追加':''}`); anim(c,'lunge'); banner(`貝利爾・水晶掌控${extra?'（紫水晶）':''}`,CHARS.beryl.color);
  const m=mm||byMult(c);
  E().forEach(e=>dealDamage(c,e,m,{chase:true,chaseKey:'byControl',label:`水晶掌控 ${Math.round(m*100)}%`}));
  chaseEvent(c);
  if(!extra&&byHas(c,'purple')&&++c.byChain>=3){ c.byChain=0; react(()=>byControl(c,true,mm)); }
}
// v16.js addBurn／burnDecay、core.js 擊殺時呼叫
function berylBurn(e,n){ const b=findAlly('beryl'); if(b&&b.alive&&n>0) byGain(b,n,'燃燒'); }
function berylBurnLost(n){ const b=findAlly('beryl'); if(!b||!b.alive||n<=0||!b.fire) return; const k=Math.min(b.fire,Math.ceil(n*.5)); b.fire-=k; log(`🔥 ${b.name}【薪火】敵方燃燒消退，薪火 −${k}`); }
function berylDeath(e){
  const b=findAlly('beryl'), n=e.burn||0; if(!b||!b.alive||!n) return; e.burn=0;
  const left=E(); if(!left.length) return;
  const t=left.slice().sort((x,y)=>(x.burn||0)-(y.burn||0))[0];
  log(`💎 ${b.name}【破碎水晶】把 ${e.name} 的 ${n} 層燃燒轉移到 ${t.name}`); react(()=>addBurn(t,n,b));
}
// 水晶重亮：手牌最左邊的特殊卡，不佔行動格、不排進行動序列，按下立刻生效
function byRelight(c){ const n=c.relightReady||0; c.relightReady=0; if(!n||!c.alive) return;
  const k=Math.min(c.fire,n); c.fire-=k; c.fireAcc+=k;
  log(`💎 ${c.name}【水晶重亮】${n===50?'高':n===30?'中':'低'}：清除 ${k} 層薪火，算進水晶掌控`); floatText(c,`水晶重亮 −${k}`,'info');
  byTry(c); if(typeof flush==='function') flush(); render(); }
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'beryl', ok:()=>{ const c=findAlly('beryl'); return c&&c.relightReady>0&&state.phase==='plan'; },
  html:()=>{ const c=findAlly('beryl'), n=c.relightReady, lv=n===50?'高':n===30?'中':'低';
    return `<button class="card spcard by-relight lv${lv==='高'?3:lv==='中'?2:1}" title="水晶重亮（${lv}）：清除 ${n} 層薪火並算進水晶掌控的累積。不佔行動格。"><span class="spgem"></span><b>水晶重亮</b><small>${lv}・清除 ${n} 層</small><em>特殊</em></button>`; },
  use:()=>byRelight(findAlly('beryl')) });

// 開場選兩顆水晶
function byPicker(c){
  let sel=(c.crys||byPick).slice(), m=$('byModal');
  if(!m){ m=document.createElement('div'); m.className='modal bymodal'; m.id='byModal'; document.body.appendChild(m); }
  m.classList.toggle('by-christmas',skinOf('beryl')==='beryl_christmas');
  m.classList.toggle('by-vogue',skinOf('beryl')==='beryl_vogue');
  const gem=k=>`<i class="bygem" data-gem="${k}" aria-hidden="true"></i>`;
  m.innerHTML=`<div class="box bybox" role="dialog" aria-modal="true" aria-labelledby="byTitle" aria-describedby="byHint">
    <header class="byhead"><small>貝利爾　◇　BERYL</small><h2 id="byTitle">水晶之心</h2>
      <p id="byHint">選擇兩顆水晶，效果持續整場戰鬥</p></header>
    <div class="bylist">${Object.entries(BY_CRYS).map(([k,v])=>
      `<button class="bycr" data-k="${k}" style="--c:${v.col}">${gem(k)}
        <span class="bytx"><b>${v.n}</b><small>${v.d}</small></span><em aria-hidden="true"></em></button>`).join('')}</div>
    <div class="byfoot"><div class="bysum" aria-live="polite"></div><button class="btn main byok" id="byOk"></button></div></div>`;
  const buttons=m.querySelectorAll('.bycr'), ok=$('byOk');
  const previousFocus=document.activeElement;
  m.onkeydown=e=>{
    if(e.key!=='Tab') return;
    const first=buttons[0], last=ok.disabled?buttons[buttons.length-1]:ok;
    if(e.shiftKey&&e.target===first){ e.preventDefault(); last.focus(); }
    if(!e.shiftKey&&e.target===last){ e.preventDefault(); first.focus(); }
  };
  const draw=()=>{
    buttons.forEach(b=>{
      const i=sel.indexOf(b.dataset.k);
      b.setAttribute('aria-pressed',String(i>=0));
      b.querySelector('em').textContent=i>=0?i+1:'';
    });
    m.querySelector('.bysum').innerHTML=[0,1].map(i=>{
      const k=sel[i];
      return k?`<span>${gem(k)}${BY_CRYS[k].n}</span>`:'<span class="empty">◇　未選</span>';
    }).join('<s>＋</s>');
    ok.disabled=sel.length!==2;
    ok.textContent=ok.disabled?`再選 ${2-sel.length} 顆`:'確認選擇';
  };
  buttons.forEach(b=>b.onclick=()=>{
    const k=b.dataset.k;
    sel=sel.includes(k)?sel.filter(x=>x!==k):[...sel.slice(-1),k];
    draw();
  });
  ok.onclick=()=>{
    if(sel.length!==2) return;
    c.crys=sel.slice(); byPick=sel.slice();
    try{ localStorage.setItem('w3022.beryl',JSON.stringify(byPick)); }catch(e){}
    m.classList.remove('show'); log(`💎 ${c.name}【水晶之心】選擇 ${sel.map(k=>BY_CRYS[k].n).join('＋')}`); render();
    previousFocus?.focus({preventScroll:true});
  };
  draw(); m.classList.add('show');
  buttons[0].focus({preventScroll:true});
}

CHARS.beryl={ name:'貝利爾', ver:'3.2限定', star:5, elem:'光', gender:'女性', tags:'薪火/追擊/輸出', color:'#f5c76b',
  hp:1000, atk:125, def:52, cr:.12, cd:.6,
  passives:[
    ['水晶之心','開場從紅／綠／藍／紫四顆水晶挑兩顆（紅：每回合 +10 薪火；綠：水晶掌控所需 −5；藍：薪火上限 +30；紫：每 3 次水晶掌控再追擊一次）。<br>我方每讓敵人疊一層燃燒，貝利爾獲得一層薪火（上限 80，隊上每多一名薪火角色 +20）；敵方燃燒消退時，薪火減少消退量的一半。每層薪火使貝利爾追擊傷害 +1.4%（追擊攻擊 +0.4%、追擊傷害 +1%）。<br>我方每累積獲得 20 層薪火，消耗一枚貨幣釋放「水晶掌控」：全體 攻擊×205% 物理追擊傷害（來財疊的倍率另外加上去）。'],
    ['破碎水晶','一回合內消耗 2 枚以上貨幣，下回合水晶掌控所需 −5。敵人剩 4／3／2／1 名時，薪火堆疊效率 ×1／1.25／1.5／2。敵人倒下時，牠身上的燃燒轉移給燃燒最少的敵人（照樣給薪火）。<br>回合結束時依本回合疊的薪火（未滿 15／15～34／35 以上）給下回合低／中／高「水晶重亮」：回合開始把 10／30／50 層薪火直接算進水晶掌控的累積。'] ],
  init(c){ Object.assign(c,{fire:0,fireAcc:0,fireTurn:0,coin:0,coinSpent:0,byChain:0,ctrlUp:0,relight:0,byCut:0,byCutNext:0,budget:false,overNext:false,crys:byPick.slice()});
    if(!window.BOT_RUN) setTimeout(()=>{ if(state.phase!=='over'&&findAlly('beryl')===c) byPicker(c); },900); },
  res:c=>`薪火 ${c.fire}/${byCap(c)}・貨幣 ${c.coin}${c.budget?'（預算）':''}・掌控 ${Math.min(c.fireAcc,byNeed(c))}/${byNeed(c)}・${(c.crys||[]).map(k=>BY_CRYS[k].n[0]).join('')}`,
  dmgMod:(c,t,opt)=>opt.chase&&!t.isAlly?c.fire*(byS(c)>=4?.02:.014):0,
  turnStart(c){
    c.fireTurn=0; c.coinSpent=0; c.byCut=c.byCutNext; c.byCutNext=0;
    if(c.overNext){ const n=byS(c)>=3?4:3; c.overNext=false; log(`💰 ${c.name}【超出預算】貨幣 +${n}`); floatText(c,`貨幣 +${n}`,'info'); byCoin(c,n); }
    if(byHas(c,'red')) byGain(c,10,'紅水晶',true);
    c.relightReady=c.relight; c.relight=0;   // 水晶重亮：本回合可用的特殊卡（不佔行動格）
    if(window.BOT_RUN&&c.relightReady) byRelight(c);
  },
  endTurn(c){
    if(byS(c)>=1&&c.coinSpent>=4&&E().length){ log(`💰 ${c.name}【豪擲】本回合花了 ${c.coinSpent} 枚貨幣，免費釋放水晶掌控`); floatText(c,'豪擲','crit'); react(()=>byControl(c,false)); }
    if(c.coinSpent>=2){ c.byCutNext=5; log(`💎 ${c.name}【破碎水晶】本回合用了 ${c.coinSpent} 枚貨幣，下回合水晶掌控所需 −5`); }
    const lv=c.fireTurn>=35?2:c.fireTurn>=15?1:0; c.relight=(byS(c)>=4?[20,40,60]:[10,30,50])[lv];
    log(`💎 ${c.name}【水晶重亮】本回合疊了 ${c.fireTurn} 層薪火 → 下回合${['低','中','高'][lv]}（${c.relight} 層）`);
  },
  skills:['byS1','byS2'], ult:'byUlt',
  look:{hair:['#fff7d6','#e0a93b'],eye:'#d97706',outfit:'#fffaf0',trim:'#d4a017',accent:'#a855f7'} };

Object.assign(SKILLS,{
  byS1:{ name:'來財', desc:c=>`自身獲得 3 枚貨幣並進入「預算」：貨幣全部用完時，下回合「超出預算」再給 3 枚。<br>每消耗一枚貨幣，水晶掌控倍率永久 +3%（最多 ${BY_CTRL_MAX} 層，+195%）。${c?`（目前 ${c.ctrlUp||0} 層，水晶掌控 ${Math.round(byMult(c)*100)}%）`:''}`,
    use(c){ const n=byS(c)>=3?4:3; c.budget=true; floatText(c,`貨幣 +${n}`,'info'); byCoin(c,n); } },
  byS2:{ name:'免費的', attack:true, desc:()=>`單體 攻擊×235% 物理傷害，給目標 8 層燃燒；我方薪火低於上限一半時，自身再 +4 層薪火。`,
    use(c){ const t=T(); if(!t) return; const low=c.fire<byCap(c)/2; dealDamage(c,t,byS(c)>=3?3:2.35); addBurn(t,byS(c)>=3?12:8,c); if(low) byGain(c,4,'免費的',true); } },
  byUlt:{ name:'水晶流行雨', attack:true, desc:c=>`全體 攻擊×(350%＋薪火×2%) 物理傷害，消耗 60% 薪火；消耗幾層，自身爆率與爆傷就 +幾%，持續三回合。<br>施放後自身獲得 5 枚貨幣，攻擊力 +25%。${c?`（目前薪火 ${c.fire}）`:''}`,
    use(c){ const f=c.fire; E().forEach(e=>dealDamage(c,e,(byS(c)>=5?4.5:3.5)+f*.02,{ult:true,label:`大招・薪火×${f}`}));
      const used=Math.floor(f*(byS(c)>=5?.4:.6)); c.fire-=used;
      if(used){ addBuff(c,{key:'byRain',name:'流行雨',turns:3,good:true,mods:{critRate:used/100,critDmg:used/100}}); log(`💎 ${c.name}【水晶流行雨】消耗 ${used} 層薪火：爆率／爆傷 +${used}%（三回合）`); }
      const gc=byS(c)>=5?8:5; byCoin(c,gc); addBuff(c,{key:'byUltAtk',name:'流行雨・攻擊',turns:9999,good:true,dispellable:false,mods:{atkPct:.25}}); floatText(c,`貨幣 +${gc}・攻擊 +25%`,'info'); log(`💰 ${c.name}【水晶流行雨】獲得 ${gc} 枚貨幣，攻擊力 +25%`); } },
});

;
'use strict';
// 甜心氣球（3.2下半）暗系 女性・輔助／增益／調節
// 甜心夢：每回合隨機一個技能得到調節二；每次獲得調節，全隊基礎攻擊 +15%（不疊加、整場有效）
// 同步歡樂：魔法傷害隊友拿到甜心氣球的增益 ×2；每名魔法傷害隊友讓她開局 +1 大招點
// 調節的「雙倍效果」：有調節 ×2、大招期間 ×4（再疊魔法隊友 ×2）
const balMagicCache={};
function balIsMagic(id){   // 技能／大招說明裡寫「魔法傷害」就算魔法傷害角色
  if(id in balMagicCache) return balMagicCache[id];
  const d=CHARS[id]; let txt='';
  [...d.skills,d.ult].forEach(k=>{ const s=SKILLS[k]; if(!s) return; try{ txt+=typeof s.desc==='function'?s.desc(null):s.desc||''; }catch(e){} });
  return balMagicCache[id]=/魔法傷害/.test(txt);
}
const balUlt=c=>hasBuff(c,'balUlt');
const balAdj=(c,key)=>balUlt(c)||c.balAdj===key;            // 這次施放有沒有調節
const balK=(c,key)=>balAdj(c,key)?(balUlt(c)?4:2):1;         // 調節的倍數效果
const balAllyK=a=>a.id!=='balloon'&&balIsMagic(a.id)?2:1;     // 同步歡樂：魔法傷害隊友 ×2
// 甜心夢：獲得調節 → 全隊基礎攻擊 +15%（魔法隊友 30%）
function balDream(c){
  aliveAllies().forEach(a=>{ const v=.15*balAllyK(a); const b=a.buffs.find(x=>x.key==='balDream');
    if(b) b.mods={atkPct:v}; else addBuff(a,{key:'balDream',name:'甜心夢',turns:9999,good:true,dispellable:false,mods:{atkPct:v}}); });
}
// 調節等級：隨機到的技能是調節二；大招期間兩個技能都有調節，全隊也獲得調節二
(function(){ const base=adjLevel;
  adjLevel=function(c,key){ let lv=base(c,key);
    if(c.id==='balloon'&&balAdj(c,key)) lv=Math.max(lv,2);
    else if(c.id!=='michiko'&&allies.some(a=>a.id==='balloon'&&a.alive&&balUlt(a))) lv=Math.max(lv,2);
    return Math.min(dsSteps(c)?4:3,lv); }; })();

CHARS.balloon={ name:'甜心氣球', ver:'3.2下半', star:5, elem:'暗', gender:'女性', tags:'輔助/增益/調節', color:'#f0abfc',
  hp:1000, atk:110, def:55, cr:.1, cd:.5,
  passives:[
    ['甜心夢','每回合開始，技能1 或技能2 隨機一個獲得調節二。每當獲得調節時，我方全體基礎攻擊力 +15%（不疊加，整場有效）。'],
    ['同步歡樂','魔法傷害隊友獲得甜心氣球的增益為兩倍。每有一名魔法傷害隊友，開局甜心氣球大招點 +1。'] ],
  init:c=>{ c.balAdj=null; c.balCard=false; c.balBack=false; },
  res:c=>`調節：${balUlt(c)?'兩技能（四倍）':c.balAdj?SKILLS[c.balAdj].name:'無'}${c.balCard?'・甜心氣球卡可用':''}・魔法隊友 ${allies.filter(a=>a!==c&&balIsMagic(a.id)).length} 名`,
  battleStart(c){ const n=allies.filter(a=>a!==c&&balIsMagic(a.id)).length;
    if(n){ addUlt(c,n); log(`🎈 ${c.name}【同步歡樂】${n} 名魔法傷害隊友，大招點 +${n}`); } },
  turnStart(c){
    if(c.balBack&&!balUlt(c)){ c.balBack=false; addUlt(c,1); floatText(c,'大招點 +1','info'); log(`🎈 ${c.name}【歡樂氣球】結束，返還一點大招點`); }
    c.balAdj=c.skills[Math.random()<.5?0:1]; c.balCard=balUlt(c);
    log(`🎈 ${c.name}【甜心夢】本回合 ${SKILLS[c.balAdj].name} 獲得調節二`); balDream(c);
  },
  skills:['balS1','balS2'], ult:'balUlt' };

// 白氣球的對象：玩家點選的隊友；沒選就給攻擊力最高的隊友（同分優先魔法傷害），沒有就自己
const balPick=c=>state.allyPick||aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')*balAllyK(b)-stat(a,'atk')*balAllyK(a))[0]||c;

Object.assign(SKILLS,{
  balS1:{ name:'白氣球', desc:c=>`指定一名隊友（點隊友頭像選擇；沒選就給攻擊力最高者）獲得 魔法攻擊 +12%、爆擊率 +15%、爆擊傷害 +20%，持續兩回合。有調節時效果 ×2（大招期間 ×4），魔法傷害隊友再 ×2。${c&&c.balAdj==='balS1'?'（本回合有調節）':''}`,
    use(c){ const t=balPick(c), k=balK(c,'balS1')*balAllyK(t);
      addBuff(t,{key:'balWhite',name:'白氣球',turns:2,good:true,mods:{atkPct:.12*k,critRate:.15*k,critDmg:.2*k}});
      log(`🎈 ${t.name} 獲得白氣球 ×${k}：攻擊 +${Math.round(12*k)}%、爆率 +${Math.round(15*k)}%、爆傷 +${Math.round(20*k)}%`); } },
  balS2:{ name:'黑氣球', attack:true, desc:c=>`群體 攻擊×200% 魔法傷害，敵人魔法防禦 -10%、造成的傷害 -10%，持續兩回合。有調節時負面效果 ×2（大招期間 ×4）。${c&&c.balAdj==='balS2'?'（本回合有調節）':''}`,
    use(c){ const k=balK(c,'balS2');
      E().forEach(e=>{ dealDamage(c,e,2,{type:'magic'}); if(e.alive) addBuff(e,{key:'balBlack',name:'黑氣球',turns:2,good:false,mods:{magDefDown:.1*k,dmgPct:-.1*k}}); });
      if(k>1) log(`🎈 黑氣球調節 ×${k}：敵人魔防 -${10*k}%、傷害 -${10*k}%`); } },
  balUlt:{ name:'歡樂氣球', desc:()=>`自身進入兩回合「歡樂氣球」：兩個技能必定有調節，且調節效果從兩倍變成四倍；我方全體也獲得調節二效果。期間每回合可以打出一張特殊卡「甜心氣球」（不佔行動格），給一名隊友一點大招點。結束後返還一點大招點。`,
    use(c){ addBuff(c,{key:'balUlt',name:'歡樂氣球',turns:2,good:true,dispellable:false}); c.balCard=true; c.balBack=true; balDream(c);
      banner('甜心氣球・歡樂氣球',CHARS.balloon.color,true); log(`🎈 ${c.name} 進入【歡樂氣球】：兩技能必定調節（四倍）、全隊調節二`); } },
});

// 特殊卡「甜心氣球」：給玩家點選的隊友；沒選就給大招點最接近滿的隊友（還沒滿的）一點大招點
const balCardOk=u=>!CHARS[u.id].coreUlt&&u.ult<ultCap(u);
const balCardTarget=c=>{ const s=state.allyTarget; return s&&s!==c&&s.alive&&allies.includes(s)&&balCardOk(s)?s:aliveAllies().filter(a=>a!==c&&balCardOk(a)).sort((a,b)=>(b.ult/ultCost(b))-(a.ult/ultCost(a)))[0]; };
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'balloon', aim:()=>'mate', mateOk:balCardOk, ok:()=>{ const c=findAlly('balloon'); return c&&c.balCard&&state.phase==='plan'&&!!balCardTarget(c); },
  html:()=>{
    return `<button class="card spcard bal-card" title="甜心氣球：給一名隊友一點大招點。不佔行動格。"><span class="spgem"></span><b>甜心氣球</b><small>隊友大招點 +1</small><em>特殊</em></button>`; },
  use:()=>{ const c=findAlly('balloon'), t=balCardTarget(c); if(!c||!t) return; c.balCard=false; addUlt(t,1);
    if(typeof vfxOn==='function'&&vfxOn()) CHARFX.balloon?.card?.(c,t);
    floatText(t,'大招點 +1','info'); log(`🎈 特殊卡【甜心氣球】${t.name} 大招點 +1`); fixPlan(); render(); } });

;
'use strict';
// 亞瑟王（3.3上半）火系 男性・大招／輸出
// 遇見：回合開始 +2 遇見，遇見滿 2 層立刻消耗並免費釋放大招（每回合開始檢查）
// 戰術：每釋放一次大招 +1 層，每層大招傷害 +3%（最多 30 層）
// 騎士技巧：敵人血量跌破 70／50／30% 時各免費釋放一次大招；擊殺敵人 +1 榮耀（物理傷害 +10%，最多 5 層）
// 劍術：技能各給 5 層（可疊加）；只有主動放大招時每層 +100% 倍率，放完清空
// 免費大招不算行動、不給大招點，也吃不到劍術
const AR_TH=[.7,.5,.3];
function arFree(c,why){
  react(async()=>{
    if(!c.alive||!E().length||!allies.includes(c)) return;
    log(`⚔ ${c.name}【${why}】免費釋放大招`); banner(`亞瑟王・${why} 響徹天國之歌`,CHARS.arthur.color,true);
    const show=typeof vfxOn==='function'&&vfxOn();
    if(show){
      c.arAutoCast=true;
      try{ await playUltCast(c,SKILLS.arUlt); }finally{ c.arAutoCast=false; }
    }
    if(!c.alive||!E().length||!allies.includes(c)) return;
    c.arFree=true; c.casting='ult'; SKILLS.arUlt.use(c); c.casting=null; c.arFree=false; hook('onCast',c,SKILLS.arUlt,true,true);
    render(); await wait(show?CHARFX.arthur.ultRecovery:200);
  });
}
// 騎士技巧：敵人第一次跌破某個血量門檻
function arCheck(c,e){
  if(!e||e.isAlly||!e.alive) return;
  e.arTh=e.arTh||[]; const r=e.hp/e.maxHp;
  AR_TH.forEach(t=>{ if(r<t&&!e.arTh.includes(t)){ e.arTh.push(t); arFree(c,`騎士技巧・${e.name} 血量低於 ${t*100}%`); } });
}

CHARS.arthur={ name:'亞瑟王', ver:'3.3上半', star:5, elem:'火', gender:'男性', tags:'大招/輸出', color:'#f59e0b',
  hp:1100, atk:130, def:55, cr:.12, cd:.6,
  passives:[
    ['遇見','回合開始立即獲得兩層遇見，並立刻消耗兩層遇見釋放大招（免費）。每回合開始，遇見只要有兩層就立刻釋放一次大招。<br>每釋放一次大招，自身獲得一層戰術：大招傷害 +3%，最多 30 層。'],
    ['騎士技巧','敵人血量低於 70／50／30% 時，立刻釋放一次大招（每名敵人每個門檻一次）。成功擊殺敵人時，自身獲得一層榮耀：物理傷害 +10%，最多 5 層。'] ],
  init:c=>{ Object.assign(c,{meet:0,tactic:0,glory:0,sword:0,arLast:null,arFree:false}); },
  res:c=>`遇見 ${c.meet}・劍術 ${c.sword}・戰術 ${c.tactic}/30・榮耀 ${c.glory}/5`,
  dmgMod:(c,t,opt)=>((opt.ult||opt.ultLike)?c.tactic*.03:0)+(((opt.type||'phys')==='phys')?c.glory*.1:0),
  battleStart(c){ E().forEach(e=>{ e.arTh=AR_TH.filter(t=>e.hp/e.maxHp<t); }); },
  turnStart(c){
    c.meet+=2; floatText(c,'遇見 +2','info');
    while(c.meet>=2){ c.meet-=2; arFree(c,'遇見'); }
  },
  onDamage(self,src,tgt,info){
    if(!tgt||tgt.isAlly) return;
    if(!tgt.alive){ if(src===self&&!tgt.arDead){ tgt.arDead=true;
        if(self.glory<5){ self.glory++; floatText(self,`榮耀 ${self.glory}`,'info'); log(`⚔ ${self.name}【騎士技巧】擊殺 ${tgt.name}，榮耀 ${self.glory}/5`); }
        if(self.casting==='ult'){ self.meet++; log(`⚔ ${self.name}【響徹天國之歌】大招擊殺，遇見 +1（${self.meet}）`); } }
      return; }
    arCheck(self,tgt);
  },
  skills:['arS1','arS2'], ult:'arUlt' };

const arSkill=(c,key)=>{ c.arLast=key; c.sword+=5; floatText(c,`劍術 ${c.sword}`,'info'); };   // 劍術可疊加，主動大招才清空
Object.assign(SKILLS,{
  arS1:{ name:'戰術', attack:true, desc:()=>'單體 攻擊×235% 物理傷害，本傷害享有大招增益加成。自身獲得一點大招點、五層劍術（可疊加）。',
    use(c){ dealDamage(c,T(),2.35,{type:'phys',ultLike:true}); arSkill(c,'arS1'); } },
  arS2:{ name:'前線', attack:true, desc:()=>'群體 攻擊×195% 物理傷害，本傷害享有大招增益加成。自身獲得一層遇見、五層劍術（可疊加）。',
    use(c){ E().forEach(e=>dealDamage(c,e,1.95,{type:'phys',ultLike:true})); c.meet++; arSkill(c,'arS2'); } },
  arUlt:{ name:'響徹天國之歌', desc:c=>`群體 攻擊×600% 物理傷害。主動釋放時每層劍術倍率 +100%，放完清空劍術（免費大招不吃劍術）。只有一名敵人時倍率 +120%；兩名以上時倍率 +敵人數×80%。大招擊殺敵人時獲得一層遇見。${c?`（目前劍術 ${c.sword}）`:''}`,
    use(c){
      const act=!c.arFree, n=E().length;
      const m=6+(act?1*c.sword:0)+(n===1?1.2:n*.8);
      log(`⚔ ${c.name}【響徹天國之歌】倍率 ${Math.round(m*100)}%${act&&c.sword?`（劍術 ${c.sword} 層）`:''}`);
      E().forEach(e=>dealDamage(c,e,m,{type:'phys',ult:true,label:'大招'}));
      if(act) c.sword=0;
      if(c.tactic<30){ c.tactic++; }
    } },
});

;
'use strict';
// 露西絲（3.3下半）光系 女性・能量卡輔助
// 女武神：我方每消耗 1 點能量 +1 層武神之怒（最多 140 層）；每層我方能量技能傷害 +0.5%（最多 +70%）
//         10／30／50／70 層時，能量角色的大招傷害 +10／15／20／30%
// 光火之神力：全隊共用的光力／火力等級，每回合開始重整為 1；每消耗 1 點能量 光力 +1，每釋放一次能量技能 火力 +1
//         光力每級：能量技能穿透 +5%；火力每級：能量技能傷害 +5%
// 能量技能＝能量序列裡施放的技能（state.enNow）
const LC_MAX=140;
const lcOn=()=>allies.find(a=>a.id==='lucis'&&a.alive);
const lcTier=n=>n>=70?.3:n>=50?.2:n>=30?.15:n>=10?.1:0;
const lcLv=(c,k)=>(c[k]||1)+(hasBuff(c,'lcPunish')?2:0);
// 對所有傷害掛上露西絲的加成（只作用在能量技能／能量角色的大招）
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const c=lcOn();
    if(c&&src&&src.isAlly&&tgt&&!tgt.isAlly&&!opt.dot){
      const enSk=state.enNow&&SKILLS[state.enNow]&&SKILLS[state.enNow].energy&&!opt.ult;
      const enUlt=opt.ult&&(CHARS[src.id].energyCard||src.energyCard);
      if(enSk||enUlt){ opt={...opt};
        if(enSk){ opt.dmgBonus=(opt.dmgBonus||0)+c.wrath*.005+lcLv(c,'fire')*.05; opt.pen=(opt.pen||0)+lcLv(c,'light')*.05; }
        if(enUlt) opt.dmgBonus=(opt.dmgBonus||0)+lcTier(c.wrath);
        if(enSk&&hasBuff(c,'lcHope')){ opt.critRateBonus=(opt.critRateBonus||0)+.35; opt.critDmgBonus=(opt.critDmgBonus||0)+.6; } } }
    return base(src,tgt,mult,opt);
  }; })();

CHARS.lucis={ name:'露西絲', ver:'3.3下半', star:5, elem:'光', gender:'女性', tags:'能量卡/輔助', color:'#fde68a',
  hp:1050, atk:115, def:52, cr:.12, cd:.6,
  energyCard:true, ultCost:10, ultMax:30,
  passives:[
    ['女武神','我方每消耗 1 點能量，累積一層武神之怒：每層我方能量技能傷害 +0.5%（最多 +70%）。武神之怒達 10／30／50／70 層時，我方能量角色的大招傷害 +10／15／20／30%。'],
    ['光火之神力','我方獲得光力與火力兩種等級：每消耗 1 點能量光力 +1 級，每釋放一次能量技能火力 +1 級。光力每級能量技能穿透 +5%，火力每級能量技能傷害 +5%。每回合開始重整為 1 級。'] ],
  init:c=>{ c.cards=[0,0]; c.cardUsed=[true,true]; Object.assign(c,{wrath:0,light:1,fire:0+1,eternal:0}); },
  res:c=>`${enRes()}・武神之怒 ${c.wrath/2|0}%（${c.wrath} 層）・光力 ${lcLv(c,'light')}・火力 ${lcLv(c,'fire')}${c.eternal?`・能量永續 ${c.eternal}`:''}`,
  turnStart(c){
    enDeal(); c.light=1; c.fire=1; c.skills=CHARS.lucis.skills;
    if(c.eternal>0){ c.eternal--;   // 懲罰執行【能量永續】：手牌多兩張能量卡（只在這回合）＋1 行動格
      const v=[fnCardVal(c),fnCardVal(c)]; c.cards.push(...v); c.cardUsed.push(false,false); c.skills=['lcC0','lcC1','lcC2','lcC3','lcS1','lcS2'];
      state.ap++; state.turnAP++; floatText(c,'能量卡 +2・行動格 +1','info');
      log(`⚡ ${c.name}【能量永續】額外能量卡 ${v.join('、')} 點，行動格 +1（剩 ${c.eternal} 回合）`); }
  },
  onEnergySpend(c,who,n){ c.wrath=Math.min(LC_MAX,c.wrath+n); c.light+=n; },
  onCast(c,who,sk){ if(sk&&sk.energy) c.fire++; },
  projInit:enProjInit,
  skills:['lcC0','lcC1','lcS1','lcS2'], ult:'lcUlt' };

Object.assign(SKILLS,{
  lcC0:fnCardSkill(0), lcC1:fnCardSkill(1), lcC2:fnCardSkill(2), lcC3:fnCardSkill(3),   // 後兩張是【能量永續】額外生成的
  lcS1:{ name:'以血為榮光', ...enCost(1), enOnce:true, proj:s=>{ s.en.e+=1; s.en.all.forEach(x=>x.ult+=1); },   // 推算：花 1 點、至少拿回 2 點
    desc:()=>'消耗 1 點全隊能量。一卡：每回合只放一次。自身損失 10% 生命，立刻生成並打出一張 2～5 點的能量卡；序列中右邊那張能量技能的施放者攻擊力 +18%（一回合）。',
    use(c){ fnSpend(c,1);
      const loss=Math.min(c.hp-1,Math.round(c.maxHp*.1)); c.hp-=loss; floatText(c,`-${loss}`,'dmg');
      const v=2+Math.floor(Math.random()*4); state.en+=v; state.enPlayed+=v; floatText(c,`能量 +${v}`,'info');
      log(`⚡ ${c.name}【以血為榮光】損失 ${loss} 生命，生成並打出 ${v} 點能量卡（全隊能量 ${state.en}）`); hook('onEnergyGain',c,v);
      const seq=enSeq(), i=seq.findIndex(q=>q.key==='lcS1'), nx=seq[(i+1)%seq.length];
      if(nx&&nx.key!=='lcS1'){ addBuff(nx.c,{key:'lcGlory',name:'血之榮光',turns:1,good:true,mods:{atkPct:.18}}); log(`　右邊的【${SKILLS[nx.key].name}】：${nx.c.name} 攻擊 +18%（一回合）`); } } },
  lcS2:{ name:'懲罰執行', ...enCost(2), enOnce:true,
    desc:()=>'消耗 2 點全隊能量。一卡：每回合只放一次。光力、火力 +2 級（兩回合）；我方獲得兩回合「能量永續」：每回合開始手牌額外生成兩張能量卡，並 +1 行動格。',
    use(c){ fnSpend(c,2); addBuff(c,{key:'lcPunish',name:'懲罰執行',turns:2,good:true,dispellable:false}); c.eternal=2;
      log(`⚡ ${c.name}【懲罰執行】光力、火力 +2 級（兩回合），能量永續兩回合`); } },
  lcUlt:{ name:'荷普多的憤怒', attack:true, freeUlt:true,
    desc:c=>`（累積消耗能量 10 點可釋放，不佔行動格）群體 攻擊×(600%＋武神之怒層數×3%) 魔法傷害；敵人獲得三回合「瓦解心智」：物理、魔法防禦 -20%。我方能量技能爆率 +35%、爆傷 +60%，持續三回合。${c?`（目前倍率 ${600+c.wrath*3}%）`:''}`,
    use(c){ const m=6+c.wrath*.03;
      E().forEach(e=>{ dealDamage(c,e,m,{type:'magic',ult:true,label:'大招'}); if(e.alive) addBuff(e,{key:'lcBreak',name:'瓦解心智',turns:3,good:false,mods:{physDefDown:.2,magDefDown:.2}}); });
      addBuff(c,{key:'lcHope',name:'荷普多的憤怒',turns:3,good:true,dispellable:false});
      log(`⚡ ${c.name}【荷普多的憤怒】倍率 ${Math.round(m*100)}%；敵人瓦解心智、我方能量技能爆率 +35%、爆傷 +60%（三回合）`); } },
});
fnCardNames('lcC','lucis',4);

;
'use strict';
// 碎棉絲（3.4上半）水系 女性・餘暉／生存／增益
// 細拿之絲：在場時餘暉上限 +5，開場立即 +3 餘暉；我方任何方式獲得餘暉時，自動施放一次技能1（每回合最多三次）
// 棉絲構織網：我方護盾總量每 500 點，我方全體爆率 +2%、爆傷 +3.5%（最多 35%／60%）；
//             每補兩次盾（建構網，自動施放也算）自身大招點 +1
//             回合結束時護盾總量 ≥1500／3500／6000，下回合開始注入 2／4／6 點餘暉
// 自動施放的技能1 不算行動、不給大招點
const ctOn=()=>allies.find(a=>a.id==='cotton'&&a.alive);
const ctShield=()=>aliveAllies().reduce((s,a)=>s+(a.shield||0),0);
const ctCrit=()=>{ const k=Math.floor(ctShield()/(100*NUMK)); return {cr:Math.min(.35,k*.02),cd:Math.min(.6,k*.035)}; };
// 傷害掛勾：棉絲構織網的爆擊、庫柏的增傷（物理、魔法都算）、交錯的命運的餘暉增傷
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const c=ctOn();
    if(c&&src&&tgt&&!tgt.isAlly){
      if(src.isAlly){ const k=ctCrit(); if(k.cr||k.cd) opt={...opt,critRateBonus:(opt.critRateBonus||0)+k.cr,critDmgBonus:(opt.critDmgBonus||0)+k.cd};
        if(hasBuff(tgt,'ctKoob')) opt={...opt,dmgBonus:(opt.dmgBonus||0)+.15}; }
      if((src.isGlow||opt.glow)&&hasBuff(tgt,'ctFate')) opt={...opt,dmgBonus:(opt.dmgBonus||0)+.15};
    }
    return base(src,tgt,mult,opt);
  }; })();
// 細拿之絲：我方獲得餘暉 → 自動施放技能1
(function(){ const base=addGlow;
  addGlow=function(n,from){ const g0=state.glow; base(n,from); const c=ctOn();
    if(!c||state.glow<=g0||c.ctAuto) return;
    if(c.ctTurn!==state.turn){ c.ctTurn=state.turn; c.ctN=0; }
    if(c.ctN>=3) return; c.ctN++;
    react(()=>{ if(!c.alive) return; c.ctAuto=true; log(`🕸 ${c.name}【細拿之絲】我方獲得餘暉，自動施放 建構網（本回合 ${c.ctN}/3）`); SKILLS.ctS1.use(c); c.ctAuto=false; });
  }; })();
// 保護夢：無法被上負面狀態
(function(){ const base=addBuff;
  addBuff=function(u,b){ if(u&&u.isAlly&&b&&b.good===false&&hasBuff(u,'ctDream')){ floatText(u,'保護夢','info'); return; } return base(u,b); }; })();

CHARS.cotton={ name:'碎棉絲', ver:'3.4上半', star:5, elem:'水', gender:'女性', tags:'餘暉/生存/增益', color:'#7dd3fc',
  hp:1050, atk:115, def:55, cr:.1, cd:.5,
  passives:[
    ['細拿之絲','在場時我方餘暉上限 +5，入場立即獲得三點餘暉。我方以任何方式獲得餘暉時，碎棉絲立刻自動施放一次技能1（每回合最多三次）。'],
    ['棉絲構織網','我方護盾總量每 500 點，我方全體爆擊率 +2%、爆擊傷害 +3.5%（最多 35%／60%）。回合結束時依護盾總量（≥1500／3500／6000）在下回合開始注入 2／4／6 點餘暉。<br>碎棉絲每補兩次盾（施放建構網，自動施放也算），自身大招點 +1。'] ],
  init:c=>{ Object.assign(c,{ctN:0,ctTurn:-1,ctAuto:false,ctNext:0,ctShields:0}); },
  res:c=>{ const k=ctCrit(); return `餘暉 ${state.glow||0}/${glowCap()}・護盾 ${ctShield()}（爆率 +${Math.round(k.cr*100)}%、爆傷 +${(k.cd*100).toFixed(1)}%）・自動建構網 ${c.ctTurn===state.turn?c.ctN:0}/3・補盾 ${c.ctShields||0}/2${c.ctNext?`・下回合餘暉 +${c.ctNext}`:''}`; },
  battleStart(c){ addGlow(3,c); log(`🕸 ${c.name}【細拿之絲】入場，餘暉上限 +5、餘暉 +3`); },
  turnStart(c){
    if(hasBuff(c,'ctDream')){ state.glowCapBonus=(state.glowCapBonus||0)+5; log(`🕸 ${c.name}【保護夢】餘暉上限 +5`); addGlow(2,c); }
    if(c.ctNext){ const n=c.ctNext; c.ctNext=0; log(`🕸 ${c.name}【棉絲構織網】護盾轉為 ${n} 點餘暉`); addGlow(n,c); }
  },
  roundEnd(c){ const s=ctShield(); c.ctNext=s>=1200*NUMK?6:s>=700*NUMK?4:s>=300*NUMK?2:0; },
  skills:['ctS1','ctS2'], ult:'ctUlt' };

Object.assign(SKILLS,{
  ctS1:{ name:'建構網', desc:()=>'給予我方全體 攻擊×200% 的護盾（每人護盾最多 攻擊×1050%），並注入兩點餘暉。',
    use(c){ const a=stat(c,'atk'), cap=a*10.5;
      aliveAllies().forEach(t=>giveShield(t,Math.max(0,Math.min(a*2,cap-(t.shield||0)))));
      if(++c.ctShields>=2){ c.ctShields=0; addUlt(c,1); log(`🕸 ${c.name}【棉絲構織網】補盾兩次，大招點 +1`); }
      addGlow(2,c); } },
  ctS2:{ name:'庫柏', attack:true, desc:()=>'單體 攻擊×190% 魔法傷害；敵人物理與魔法防禦 -20%，且我方對牠的物理與魔法傷害 +15%，持續兩回合。注入兩點餘暉。',
    use(c){ const t=T(); if(t){ dealDamage(c,t,1.9,{type:'magic'}); if(t.alive) addBuff(t,{key:'ctKoob',name:'庫柏',turns:2,good:false,mods:{magDefDown:.2,physDefDown:.2}}); } addGlow(2,c); } },
  ctUlt:{ name:'交錯的命運', desc:()=>'清除我方所有負面狀態，給予我方全體三回合「保護夢」：無法被上負面狀態，每回合開始餘暉上限 +5 並注入兩點餘暉。敵方全體抗暴率 -20%（我方對牠爆率 +20%），且餘暉對牠的傷害 +15%，持續三回合。',
    use(c){ purify(); aliveAllies().forEach(a=>addBuff(a,{key:'ctDream',name:'保護夢',turns:3,good:true,dispellable:false}));
      E().forEach(e=>addBuff(e,{key:'ctFate',name:'交錯的命運',turns:3,good:false,mods:{critResDown:.2}}));
      log(`🕸 ${c.name}【交錯的命運】淨化我方，保護夢三回合；敵方抗暴 -20%、餘暉傷害 +15%`); } },
});

;
'use strict';
// 馬克辛（3.4下半）木系 男性・異常／大招／增益／輸出
// 碎花常：敵人身上的 debuff 層數（e.mxF，最多 200，不可清除）。我方任何攻擊打到敵人 +1 層（馬克辛自己在「顧花」期間 +2）
//         馬克辛的大招傷害 +0.6%×目標層數
// 異錯卡：每疊一次碎花常 +1 鱗片；鱗片 15/25/35/45/55/65/75 → 每回合開始發 1~7 張特殊卡「苦苦片」
//         有碎花常的敵人處於「幽夢」：受到我方大招與追擊傷害 +25%
// 苦苦片：不佔行動格、視作大招；基礎攻擊×50%（大招後兩回合 65%）魔法傷害，目標每層碎花常 +1% 傷害
const MX_MAX=200, MX_TH=[15,25,35,45,55,65,75];
const mxOn=()=>allies.find(a=>a.id==='maxin'&&a.alive);
const mxCards=c=>MX_TH.filter(t=>c.scale>=t).length;
function mxAdd(c,e,n){
  if(!e||e.isAlly||!e.alive) return;
  const was=e.mxF||0; e.mxF=Math.min(MX_MAX,was+n); c.scale=(c.scale||0)+1;
  if(!was) addBuff(e,{key:'mxFlower',name:'碎花常・幽夢',turns:999,good:false,dispellable:false,silent:true});
}
// 幽夢：有碎花常的敵人受到大招／追擊傷害 +25%
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    if(src&&src.isAlly&&tgt&&!tgt.isAlly&&(tgt.mxF||0)>0&&(opt.ult||opt.ultLike||opt.chase)&&mxOn()) opt={...opt,dmgBonus:(opt.dmgBonus||0)+.25};
    return base(src,tgt,mult,opt);
  }; })();
// 纏繞花：技能附加 基礎攻擊×(層數×20%)% 魔法傷害
function mxVine(c,t){ if(!hasBuff(c,'mxVine')||!t||!t.alive||!(t.mxF>0)) return; dealDamage(c,t,t.mxF*.002,{type:'magic',base:c.atk,extra:true,label:'纏繞花'}); }

CHARS.maxin={ name:'馬克辛', ver:'3.4下半', star:5, elem:'木', gender:'男性', tags:'異常/大招/增益/輸出', color:'#4ade80',
  hp:1000, atk:130, def:50, cr:.12, cd:.6,
  passives:[
    ['碎花常','碎花常是敵人身上的負面狀態，不可被清除，最多 200 層。我方以任何方式攻擊到敵人時疊加一層。目標每有一層碎花常，馬克辛的大招傷害 +0.6%。'],
    ['異錯卡','每疊加一次碎花常，自身獲得一層鱗片。鱗片達 15／25／35／45／55／65／75 層時，每回合開始發給自己 1／2／3／4／5／6／7 張特殊卡「苦苦片」。<br>擁有碎花常的敵人處於「幽夢」：受到大招與追擊傷害 +25%。'] ],
  init:c=>{ Object.assign(c,{scale:0,kk:0}); },
  res:c=>{ const t=T(); return `鱗片 ${c.scale}・苦苦片 ${c.kk} 張（每回合 ${mxCards(c)}）${t&&t.mxF?`・${t.name} 碎花常 ${t.mxF}/200`:''}`; },
  dmgMod:(c,t,opt)=>((opt.ult||opt.ultLike)&&t?.006*(t.mxF||0):0)+(hasBuff(c,'mxUltB')&&(opt.type||'phys')==='magic'?.1:0),
  turnStart(c){ c.kk=mxCards(c)+(c.mxBonus||0); c.mxBonus=0; if(c.kk) log(`🌺 ${c.name}【異錯卡】鱗片 ${c.scale}，獲得 ${c.kk} 張苦苦片`); },
  onDamage(c,src,tgt){ if(!tgt||tgt.isAlly) return; mxAdd(c,tgt,src===c&&hasBuff(c,'mxVine')?2:1); },
  skills:['xnS1','xnS2'], ult:'xnUlt' };

Object.assign(SKILLS,{
  xnS1:{ name:'木棉花', attack:true, desc:()=>'單體 攻擊×200% 魔法傷害，自身獲得「收穫」：穿透 +20%，持續兩回合。',
    use(c){ const t=T(); if(t){ dealDamage(c,t,2,{type:'magic'}); mxVine(c,t); }
      addBuff(c,{key:'mxHarvest',name:'收穫',turns:2,good:true,mods:{pen:.2}}); } },
  xnS2:{ name:'纏繞花', desc:()=>'自身獲得兩回合「顧花」：自己攻擊疊加的碎花常翻倍，且木棉花與大招額外造成 基礎攻擊×(目標碎花常層數×20%)% 的附加魔法傷害。',
    use(c){ addBuff(c,{key:'mxVine',name:'顧花',turns:2,good:true}); log(`🌺 ${c.name}【纏繞花】顧花兩回合`); } },
  xnUlt:{ name:'大招', desc:()=>'群體 攻擊×650% 魔法傷害，並立刻給敵人 +10 層碎花常；敵人防禦 -30%、自身魔法傷害 +10%、苦苦片倍率變為 65%，持續兩回合。',
    use(c){ E().forEach(e=>{ dealDamage(c,e,6.5,{type:'magic',ult:true,label:'大招'}); mxVine(c,e); });
      E().forEach(e=>{ mxAdd(c,e,10); addBuff(e,{key:'mxBreak',name:'碎花・破防',turns:2,good:false,mods:{physDefDown:.3,magDefDown:.3}}); });
      addBuff(c,{key:'mxUltB',name:'大招・碎花',turns:2,good:true}); } },
});

// 特殊卡「苦苦片」
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'maxin', ok:()=>{ const c=findAlly('maxin'); return c&&c.kk>0&&state.phase==='plan'&&!!T(); },
  html:()=>{ const c=findAlly('maxin'), t=T(), p=hasBuff(c,'mxUltB')?65:50;
    return `<button class="card spcard mx-card" title="苦苦片：不佔行動格，視作大招。對 ${t?t.name:'目標'} 造成 基礎攻擊×${p}% 魔法傷害，每層碎花常 +1% 傷害。"><span class="spgem"></span><b>苦苦片 ×${c.kk}</b><small>${t?`${t.name} 碎花 ${t.mxF||0}`:''}</small><em>特殊</em></button>`; },
  use:()=>{ const c=findAlly('maxin'), t=T(); if(!c||!t||c.kk<=0) return; c.kk--;
    if(typeof vfxOn==='function'&&vfxOn()) CHARFX.maxin?.card?.(c,t);
    dealDamage(c,t,hasBuff(c,'mxUltB')?.65:.5,{type:'magic',ult:true,base:c.atk,dmgBonus:.01*(t.mxF||0),label:'苦苦片'});
    if(!E().length){ state.plan=[]; render(); waveCleared(); return; }
    fixPlan(); render(); } });

;
'use strict';
// 照鷺鷥（3.5 冬季限定）暗系 女性・餘暉／主C／群體
// 聚光成羽：在場時餘暉上限變為 40；打出餘暉時每 10 點聚成一道「光羽」（群體 攻擊×850% 物理，最多 4 道），剩下的照原本單發。一道光羽對其他角色的「每發餘暉」效果視為 10 發
// 染色：我方每次攻擊把 1 點餘暉染成攻擊者的屬性（state.glowDye）；一道光羽中同屬性 ≥5 點 → 共鳴（傷害 +30%、視為該屬性）。每打出一道光羽，自身物傷 +5%（最多 +75%，整場）。入場自身攻擊 +45%（永久）
// 光羽算照鷺鷥自己的傷害：吃她的爆擊、增傷、武器；攻擊力跟餘暉一樣用全隊平均，照影那回合改用她自己的
// 連射流程在 js/systems/v23.js 的 glowFire
const EG_SHOTS=10;   // 一道光羽視為幾發
const egOn=()=>findAlly('egret');
const egWinter=c=>hasBuff(c,'egWinter');
const egNeed=c=>egWinter(c)?8:10, egMax=c=>(egWinter(c)?5:4)+(agFeast()?1:0), egReso=()=>agFeast()?3:5;   // 伊格妮絲【萬羽歸燈】
const egDyed=()=>Object.values(state.glowDye||{}).reduce((s,n)=>s+n,0);
function egDye(elem,n){
  if(!elem||elem==='—') return 0;
  const k=Math.min(n,(state.glow||0)-egDyed()); if(k<=0) return 0;
  state.glowDye=state.glowDye||{}; state.glowDye[elem]=(state.glowDye[elem]||0)+k; return k;
}
// 把染色的餘暉分給各道光羽：先湊滿 5 點同屬性（共鳴），再盡量讓每道的屬性種類多
function egSplit(count,need){
  const left={...(state.glowDye||{})}, out=Array.from({length:count},()=>({})), size=f=>Object.values(f).reduce((s,n)=>s+n,0);
  const top=()=>Object.keys(left).filter(k=>left[k]>0).sort((a,b)=>left[b]-left[a]);
  out.forEach(f=>{ const k=top()[0], r=egReso(); if(k&&left[k]>=r){ f[k]=r; left[k]-=r; } });
  for(let moved=true;moved;){ moved=false;
    out.forEach(f=>{ if(size(f)>=need) return; const ks=top(), k=ks.find(x=>!f[x])||ks[0]; if(!k) return; f[k]=(f[k]||0)+1; left[k]--; moved=true; }); }
  return out;
}
// 隊友攻擊 → 染色。同一次出手打到多個敵人只染 1 點；持續傷害、附加傷害與光羽本身不算
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const r=base(src,tgt,mult,opt);
    if(src&&src.isAlly&&tgt&&!tgt.isAlly&&r.dmg&&!opt.dot&&!opt.extra&&!opt.glow&&!src.egMark&&egOn()){
      src.egMark=true; queueMicrotask(()=>{ src.egMark=false; });
      egDye(src.elem,hasBuff(src,'agLamp')?3:1);
    }
    return r;
  }; })();

CHARS.egret={ name:'照鷺鷥', ver:'3.5冬季限定', star:5, elem:'暗', gender:'女性', tags:'餘暉/主C/群體', color:'#a78bfa',
  hp:980, atk:135, def:48, cr:.12, cd:.6,
  passives:[
    ['聚光成羽','照鷺鷥在場時，我方餘暉上限變為 40。回合結束打出餘暉時，每 10 點聚成一道「光羽」：群體 攻擊×850% 物理傷害，最多 4 道；不滿 10 點的部分照原本方式單發打出。一道光羽對其他角色的「每發餘暉」效果視為 10 發。'],
    ['染色','我方任一隊友攻擊時，將 1 點餘暉染成該隊友的屬性。一道光羽中，同一屬性 ≥5 點時觸發「共鳴」：該光羽傷害 +30%，並視為該屬性攻擊。<br>每打出一道光羽，自身物理傷害 +5%，最多 +75%（整場保留）。<br>入場時，自身攻擊力 +45%（永久）。'] ],
  battleStart(c){ addBuff(c,{key:'egEnter',name:'染色・入場',turns:9999,good:true,dispellable:false,mods:{atkPct:.45}}); log(`🪶 ${c.name}【染色】入場，自身攻擊力 +45%`); },
  init:c=>{ Object.assign(c,{feathers:0,egAim:-1,egMark:false}); },
  res:c=>{ const g=state.glow||0, n=Math.min(egMax(c),Math.floor(g/egNeed(c))), d=Object.entries(state.glowDye||{}).filter(([,v])=>v>0).map(([k,v])=>k+v).join(' ');
    return `餘暉 ${g}/${glowCap()}・光羽 ${n}/${egMax(c)} 道${d?`・染色 ${d}`:''}・物傷 +${Math.min(15,c.feathers)*5}%${c.egAim===state.turn?'・照影':''}`; },
  dmgMod:(c,t,opt)=>(opt.type||'phys')==='phys'?.05*Math.min(15,c.feathers||0):0,
  skills:['egS1','egS2'], ult:'egUlt' };

Object.assign(SKILLS,{
  egS1:{ name:'照影', attack:true, desc:()=>'注入 7 點餘暉（染成照鷺鷥的屬性），自身爆擊率 +25%、爆擊傷害 +50%（永久，不疊加），單體 攻擊×220% 物理傷害。本回合餘暉與光羽以照鷺鷥的攻擊力計算。',
    use(c){ const g=state.glow; addGlow(7,c); egDye(c.elem,state.glow-g); c.egAim=state.turn; addBuff(c,{key:'egS1',name:'照影',turns:9999,good:true,mods:{critRate:.25,critDmg:.5}}); dealDamage(c,T(),2.2); } },
  egS2:{ name:'鷺羽', attack:true, desc:()=>'注入 5 點餘暉，群體 攻擊×180% 物理傷害，敵人物理防禦 -35%，持續兩回合。',
    use(c){ addGlow(5,c); E().forEach(e=>{ dealDamage(c,e,1.8); if(e.alive) addBuff(e,{key:'egBreak',name:'鷺羽',turns:2,good:false,mods:{physDefDown:.35}}); }); } },
  egUlt:{ name:'冬至照鷺', desc:()=>'接下來兩回合：聚成光羽的門檻 10 → 8（最多 5 道），每道光羽依其中屬性種類數，每種 +10% 傷害。',
    use(c){ addBuff(c,{key:'egWinter',name:'冬至照鷺',turns:3,good:true,dispellable:false}); } },   // 本回合剩下的時間＋之後兩個完整回合
});

;
'use strict';
// 可可妮特（3.5下半）火系 女性・薪火／輔助／增益
// 使用者的設計：薪火輔助，大招可以複製技能三次；其餘參考《重返未來：1999》洛倫茲蝴蝶改寫，數值由 Claude 依本作換算。
// 大招 → 下回合開始選一名角色的一個技能，得到三張複製品（排進行動序列，不佔行動格與行動次數、不給大招點，沒用完回合結束消失）
const COCO_COPY=3;
const cocoOn=()=>allies.find(a=>a.id==='coconette'&&a.alive);
const cocoMates=()=>fireChars().filter(a=>a.alive);
// 餘溫：每 10 層薪火（最多算 100 層）全隊傷害 +0.5／1／5%（場上 1／2／3 名以上薪火角色）
const cocoRate=()=>[0,.005,.01,.05][Math.min(3,cocoMates().length)];
const cocoHeat=()=>cocoOn()?Math.floor(Math.min(100,state.fire||0)/10)*cocoRate():0;
// 固定量的薪火：貝利爾在場時走他的累積（會推進水晶掌控），否則直接加進共用薪火
function cocoFire(c,n,why){
  const b=findAlly('beryl'); if(b){ byGain(b,n,why,true); return; }
  const add=Math.min(n,Math.max(0,fireCap()-(state.fire||0))); state.fire=(state.fire||0)+add;
  const tp=findAlly('tephe'); if(tp&&tp.crystal){ tp.fireOver=Math.min(40,tp.fireOver+n-add); tpSync(tp); }
  if(add) floatText(c,`薪火 +${add}`,'info'); if(why) log(`🔥 ${c.name}【${why}】薪火 +${add}（${state.fire}/${fireCap()}）`);
}
// 餘溫增傷、始動之焰附加燃燒、記錄每名敵人本回合受到的技能傷害
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const c=cocoOn(); if(!c||!src||!tgt||!src.isAlly||tgt.isAlly) return base(src,tgt,mult,opt);
    const k=cocoHeat(); if(k) opt={...opt,dmgBonus:(opt.dmgBonus||0)+k};
    const r=base(src,tgt,mult,opt);
    if(src.casting==='skill'&&!opt.chase&&!opt.extra&&!opt.counter&&!opt.dot){ if(tgt.ccTurn!==state.turn){ tgt.ccTurn=state.turn; tgt.ccTook=0; } tgt.ccTook+=r.dmg; }
    if(r.dmg&&tgt.alive&&!opt.dot&&!opt.extra&&hasBuff(src,'ccWing')) addBurn(tgt,1,src);
    return r;
  };
})();

CHARS.coconette={ name:'可可妮特', ver:'3.5下半', star:5, elem:'火', gender:'女性', tags:'薪火/輔助/增益', color:'#c2703d',
  hp:1000, atk:115, def:55, cr:.15, cd:.5,
  passives:[
    ['餘溫','解鎖薪火（全隊共用，隊上每多一名薪火角色上限 +20）。每回合開始獲得 5 層薪火；給敵人疊燃燒也會獲得薪火。<br>每 10 層薪火（最多算 100 層）使我方全體傷害提高：場上有 1／2／3 名以上薪火角色時，每 10 層 +0.5／1／5%（最多 +5／10／50%）。'],
    ['續杯','敵人燃燒上限 +5；場上有三名以上薪火角色時改為 +10。<br>我方行動結束時，本回合沒有放大招的薪火角色（包含自己）大招點 +1。<br>入場時自身大招點 +2；隊友每打出一張複製品，自身大招點 +1（三張都用完就能再接下一次大招）。'] ],
  init:c=>{ c.ult=2; c.ccNext=false; c.ccReady=false; c.print=null; },
  res:c=>`薪火 ${state.fire||0}/${fireCap()}・全隊傷害 +${(cocoHeat()*100).toFixed(1).replace('.0','')}%${c.print?`・複製品【${SKILLS[c.print.key].name}】剩 ${c.print.n}`:c.ccReady?'・可選擇複製技能':''}`,
  turnStart(c){ cocoFire(c,5,'餘溫'); if(c.ccNext){ c.ccNext=false; c.ccReady=true; } },
  onCast(self,c,sk,isUlt){ if(isUlt) c.ccUltTurn=state.turn; },
  endTurn(c){
    if(c.print){ if(c.print.n>0) log(`🍫 ${c.name} 沒用完的複製品消失了`); c.print=null; }
    cocoMates().forEach(a=>{ if(a.ccUltTurn!==state.turn){ addUlt(a,1); floatText(a,'大招點 +1','info'); } });
    log(`☕ ${c.name}【續杯】沒放大招的薪火角色大招點 +1`);
  },
  skills:['ccS1','ccS2'], ult:'ccUlt',
  look:{hair:['#8b5a3c','#3b1d12'],eye:'#f59e0b',outfit:'#4a2618',trim:'#e8b88a',accent:'#f97316',
    front:`<path d="M76 66 h16 v9 q0 6 -8 6 q-8 0 -8 -6z" fill="#fff7ed" stroke="#8b5a3c" stroke-width=".8"/><path d="M92 68 q6 0 5 5 q-1 4 -6 3" fill="none" stroke="#fff7ed" stroke-width="1.6"/><ellipse cx="84" cy="66.5" rx="8" ry="2" fill="#5b2e1a"/><path d="M81 62 q-3 -4 0 -7 M87 62 q3 -4 0 -7" fill="none" stroke="#fb923c" stroke-width="1.2"/>`} };

const cocoEcho=()=>.1+Math.floor(Math.min(100,state.fire||0)/20)*.01;
Object.assign(SKILLS,{
  ccS1:{ name:'燙口可可', attack:true, desc:()=>`先給敵人 4 層燃燒，再造成單體 攻擊×170% 魔法傷害。之後追加一次固定傷害：該敵人本回合受到的我方技能傷害 ×10%，每 20 層薪火再 +1%（最多 15%）。隊友先打、她後打，傷害更高。`,
    use(c){ const t=T(); if(!t) return; addBurn(t,4,c); dealDamage(c,t,1.7,{type:'magic'});
      const n=t.ccTurn===state.turn?t.ccTook*cocoEcho():0; if(t.alive&&n>=1) dealDamage(c,t,1,{base:n,flat:true,trueDmg:true,noCrit:true,extra:true,label:'回甘'}); } },
  ccS2:{ name:'分你一口', desc:()=>`自己與全體薪火隊友獲得三回合「始動之焰」：每次攻擊命中敵人時，多附加 1 層燃燒，且爆擊傷害 +35%。並獲得 10 層薪火。`,
    use(c){ cocoMates().forEach(a=>addBuff(a,{key:'ccWing',name:'始動之焰',turns:3,good:true,mods:{critDmg:.35}})); cocoFire(c,10,'分你一口'); } },
  ccUlt:{ name:'三份甜點', freeUlt:true, desc:()=>`不佔行動格。下回合開始時，選擇我方任一角色的一個技能，獲得三張複製品：施放時不佔行動格、不占技能次數，也不給大招點。每打出一張，可可妮特大招點 +1。沒用完的在回合結束消失。每回合限一次的技能和能量技能不能複製。`,
    use(c){ c.ccNext=true; floatText(c,'下回合複製 ×3','info'); } },
});

// ---------- 複製品：選擇與排程 ----------
const cocoCan=k=>{ const s=SKILLS[k]; return s&&!s.energy&&!s.noAct&&!s.oncePerTurn&&!s.planOk&&s.cardIdx==null; };
const cocoLeft=c=>c&&c.print&&c.print.a.alive?c.print.n:0;
function cocoUse(a){   // battle.js doAction 施放複製品時呼叫
  const c=allies.find(x=>x.id==='coconette'); if(!c||!c.print) return; c.print.n--;
  if(c.alive){ addUlt(c,1); floatText(c,'大招點 +1','info'); }   // 大招自循環
  if(c.alive&&typeof vfxOn==='function'&&vfxOn()) CHARFX.coconette?.copy?.(c,a,{left:c.print.n});
}
function cocoChoose(c,a,key){ if(!c.ccReady||!a.alive||!cocoCan(key)) return;
  c.ccReady=false; c.print={a,key,n:COCO_COPY}; log(`🍫 ${c.name}【三份甜點】複製 ${a.name} 的【${SKILLS[key].name}】×${COCO_COPY}`); render(); }
function cocoPicker(c){
  let m=$('ccModal'); if(!m){ m=document.createElement('div'); m.className='modal'; m.id='ccModal'; document.body.appendChild(m); }
  const list=aliveAllies().flatMap(a=>a.skills.filter(cocoCan).map(k=>({a,k})));
  m.innerHTML=`<div class="box ccbox" role="dialog" aria-modal="true" aria-label="選擇要複製的技能"><h2>三份甜點</h2><p>選一個技能，這回合獲得三張免費的複製品</p>
    <div class="cclist">${list.map((x,i)=>`<button data-i="${i}" style="--c:${CHARS[x.a.id].color}"><b>${SKILLS[x.k].name}</b><small>${x.a.name}</small></button>`).join('')}</div>
    <button class="ccno">先不選</button></div>`;
  const close=()=>m.classList.remove('show');
  m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ const x=list[+b.dataset.i]; close(); cocoChoose(c,x.a,x.k); });
  m.querySelector('.ccno').onclick=close; m.classList.add('show');
}
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'coconette', ok:()=>{ const c=findAlly('coconette'); return c&&c.ccReady&&state.phase==='plan'; },
  html:()=>`<button class="card spcard cc-card" title="選一個技能，獲得三張複製品"><span class="spgem"></span><b>三份甜點</b><small>選擇要複製的技能</small><em>特殊</em></button>`,
  use:()=>{ const c=findAlly('coconette'); if(c&&c.ccReady&&state.phase==='plan') cocoPicker(c); } },{
  who:'coconette', card:()=>{ const p=findAlly('coconette').print; return {c:p.a,key:p.key}; }, ok:()=>state.phase==='plan'&&cocoLeft(findAlly('coconette'))>0&&!projection().pj.get(findAlly('coconette').print.a).sleep,
  html:()=>{ const c=findAlly('coconette'), p=c.print; return `<button class="card spcard cc-card" title="複製品：排進行動，不佔行動格"><span class="spgem"></span><b>${SKILLS[p.key].name}</b><small>${p.a.name}・剩 ${cocoLeft(c)}</small><em>複製</em></button>`; },
  use:()=>{ const c=findAlly('coconette'); if(state.phase!=='plan'||cocoLeft(c)<=0) return; const at=state.allyTarget;
    playCard(c.print.a,'skill',c.print.key,T(),at&&at.alive&&allies.includes(at)?at:null,true); } });

;
'use strict';
// 雨書欣（3.6上半）木系 男性・中毒／治療／輔助（使用者的設計；基礎數值與武器由 Claude 補）
// 百草 a.yxGrass（最多 2 層）：回合結束消耗一層、生命被打到 40% 以下立刻消耗一層，各回復 雨書欣最大生命×40%；
//   身上有百草時免傷 30%（不看層數；v16.js allyDR）；致命傷時消耗全部層數擋下，回復量減半（每層 20%）
// 藥草學 a.yxHerb（最多 1 層）：前一回合受過百草治療的人，回合開始獲得；下一次攻擊敵人時轉成那名敵人的毒草
// 毒草 e.yxWeed（最多 4 層、不可清除）：每層在回合結束額外結算 10% 中毒（不消耗中毒），受到的真實傷害 +10%（YX_WEEDK；原本 5%）
// 中毒加成走 mods.poisonDmg／poisonCd（v16.js poisonHit）
const YX_GRASS=2, YX_WEED=4, YX_WEEDK=.1, YX_DR=.3;
const yxIn=()=>allies.find(a=>a.id==='yushuxin');
function yxCure(t,n,k,why){
  const c=yxIn(); if(!c||!t.alive) return;
  t.yxGrass-=n; t.yxHealed=true; log(`🌿 ${t.name}【百草】${why}（剩 ${t.yxGrass} 層）`);
  heal(c,t,c.maxHp*.4*n*k);
  if(typeof CHARFX!=='undefined') CHARFX.yushuxin?.cure?.(t,{save:k<1});
}
// 失去生命後低於 40%（v23.js hpLost）；血量歸零的情況交給 yxSave
function yxLow(t){ if(t.yxGrass>0&&t.hp>0&&t.hp<t.maxHp*.4) yxCure(t,1,1,'生命低於 40%'); }
// 致命傷（core.js、v16.js 的倒下判定）
function yxSave(t){ if(!(t.yxGrass>0)||!yxIn()) return false; t.hp=1; floatText(t,'百草護命','info'); yxCure(t,t.yxGrass,.5,'擋下致命傷'); return true; }
// 解毒：從下回合起三回合，行動格 +1、每人可以行動三次
const yxDetox=()=>{ const c=findAlly('yushuxin'); return !!c&&state.turn>=c.yxFrom&&state.turn<=c.yxTo; };

CHARS.yushuxin={ name:'雨書欣', ver:'3.6上半', star:5, elem:'木', gender:'男性', tags:'中毒/治療/輔助', color:'#4fb477',
  hp:1150, atk:105, def:58, cr:.1, cd:.5,
  passives:[
    ['藥草醫學','施放技能1 時，我方每人獲得兩層「百草」（最多兩層），身上有百草時免傷 30%。回合結束時，或生命低於 40% 時，消耗一層回復 雨書欣最大生命×40%。受到致命傷時立刻消耗所有百草擋下，但回復量減半。'],
    ['草毒一體','受過百草治療的人，下回合開始獲得一層「藥草學」（最多一層）。攻擊敵人時消耗，轉成敵人身上不可清除的「毒草」（單一敵人最多四層）：每層在回合結束額外結算 10% 中毒（不消耗中毒），並使牠受到的真實傷害（包含中毒）+10%。'] ],
  init:c=>{ c.yxFrom=0; c.yxTo=0; },
  res:c=>`百草 ${allies.map(a=>a.alive?a.yxGrass||0:'—').join('／')}・毒草 ${E().map(e=>e.yxWeed||0).join('／')}${c.yxTo>state.turn||yxDetox()?`・解毒 ${yxDetox()?c.yxTo-state.turn+1:'下回合'}`:''}`,
  turnStart(c){ aliveAllies().forEach(a=>{ if(!a.yxHealed) return; a.yxHealed=false; if(!a.yxHerb){ a.yxHerb=1; floatText(a,'藥草學','info'); } }); },
  onDamage(self,src,tgt,info){ if(info.dot||!src.yxHerb||tgt.isAlly||!tgt.alive||(tgt.yxWeed||0)>=YX_WEED) return;
    src.yxHerb=0; tgt.yxWeed=(tgt.yxWeed||0)+1; noteDebuff(tgt); floatText(tgt,`毒草 ${tgt.yxWeed}`,'info'); log(`🌱 ${src.name} 的藥草學轉成 ${tgt.name} 的毒草（${tgt.yxWeed}/${YX_WEED}）`); },
  roundEnd(){ aliveAllies().forEach(a=>{ if(a.yxGrass>0) yxCure(a,1,1,'回合結束'); }); },
  skills:['yxS1','yxS2'], ult:'yxUlt',
  look:{hair:['#a7d7b5','#1f5136'],eye:'#2f855a',outfit:'#f3faf4',trim:'#4fb477',accent:'#d9a6e8',
    front:`<path d="M84 58 q12 6 6 20 q-14 -4 -6 -20z" fill="#7bcf96" stroke="#1f5136"/><path d="M16 90 q8 -10 14 2" stroke="#4fb477" stroke-width="3" fill="none"/>`} };

Object.assign(SKILLS,{
  yxS1:{ name:'萬草皆為藥', attack:true, desc:()=>'全體 攻擊×175% 物理傷害，賦予兩層中毒（持續兩回合）。我方中毒傷害 +15%、免傷 15%，持續兩回合。每人獲得兩層百草。',
    use(c){ E().forEach(e=>{ dealDamage(c,e,1.75); addPoison(e,2,2,c); });
      teamBuff({key:'yxS1',name:'草藥',turns:2,good:true,mods:{poisonDmg:.15,dr:.15}});
      aliveAllies().forEach(a=>{ a.yxGrass=YX_GRASS; floatText(a,`百草 ${YX_GRASS}`,'info'); }); } },
  yxS2:{ name:'解毒', desc:()=>'下回合開始，每回合行動格 +1，我方每人可以連續行動三次，持續三回合。',
    use(c){ if(!yxDetox()) c.yxFrom=state.turn+1; c.yxTo=state.turn+3; floatText(c,'解毒','info'); log(`🍵 ${c.name}【解毒】到第 ${c.yxTo} 回合：行動格 +1，每人可以行動三次`); } },
  yxUlt:{ name:'自然之力', attack:true, desc:()=>'全體 攻擊×600% 物理傷害，並立刻結算敵方中毒（方赫的領域內不會消耗）。我方獲得「毒性理解」三回合：中毒傷害 +25%、中毒爆傷 +35%。',
    use(c){ E().forEach(e=>dealDamage(c,e,6,{ult:true,label:'大招'})); E().forEach(e=>poisonSettle(e));
      teamBuff({key:'yxUlt',name:'毒性理解',turns:3,good:true,mods:{poisonDmg:.25,poisonCd:.35}}); } },
});

;
'use strict';
// 克拉拉（3.6下半）水系 女性・大招／副C／輔助（Claude 設計，機制參考《重返未來：1999》虛構集與她的狂想）
// 樂譜：隊友放大招時累積，單體大招 → 獨奏 clSolo、其餘 → 合奏 clEns；每次固定 4 層（免費大招也算），各最多 20 層
// 安可曲 clCard：特殊卡，不佔行動格，讓大招點最高的隊友立刻免費放一次大招（層數 ×2）
const CL_MAX=20;
const clOn=()=>findAlly('clara');
const clSingle=u=>{ let t=''; try{ t=String(SKILLS[u.ultKey].desc(u)); }catch(e){} return /單體/.test(t); };
function clAdd(c,solo,n){ const k=solo?'clSolo':'clEns', b=c[k]; c[k]=Math.min(CL_MAX,b+n); if(c[k]>b) floatText(c,`${solo?'獨奏':'合奏'} +${c[k]-b}`,'info'); }
// 安可曲的對象：不能是自己、睡著的人、不吃大招點或會自動施放的大招
const clMate=c=>aliveAllies().filter(a=>a!==c&&!a.sleep&&!CHARS[a.id].coreUlt&&!SKILLS[a.ultKey].auto&&!(a.id==='michiko'&&a.crystal)&&!(SKILLS[a.ultKey].noRecast&&SKILLS[a.ultKey].noRecast(a)))
  .sort((a,b)=>b.ult/ultCost(b)-a.ult/ultCost(a)||stat(b,'atk')-stat(a,'atk'))[0];
async function clEncore(c){
  const u=clMate(c); if(!u||!c.clCard||state.phase!=='plan'||!E().length) return;
  c.clCard=0; state.phase='exec'; state.acting=u; const key=u.castKey, ult=u.ult; u.castKey=u.ultKey; render();
  const sk=SKILLS[u.ultKey];
  log(`🔔 ${c.name}【安可曲】${u.name} 立刻釋放大招【${sk.name}】，不消耗大招點`); if(typeof CHARFX!=='undefined') CHARFX.clara?.encore?.(c,u);
  try{
    await playUltCast(u,sk);
    if(u.id==='arthur') u.arFree=true;
    c.clEnc=true; u.casting='ult'; sk.use(u); u.casting=null; u.arFree=false; if(u.ult<ult) u.ult=ult;
    hook('onCast',u,sk,true,true); render(); await wait((CHARFX[u.id]?.ultRecovery)||480); await flush();
  }finally{ c.clEnc=false; u.casting=null; u.arFree=false; u.castKey=key; state.acting=null; }
  if(!E().length) return waveCleared();
  state.phase='plan'; fixPlan(); render();
}
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'clara', ok:()=>{ const c=clOn(); return !!c&&c.clCard>0&&state.phase==='plan'&&!!clMate(c); },
  html:()=>`<button class="card spcard" title="不佔行動格，隊友立刻免費放大招"><span class="spgem"></span><b>安可曲</b><small>${clMate(clOn()).name}・大招</small><em>特殊</em></button>`,
  use:()=>{ const c=clOn(); if(c) clEncore(c); } });

CHARS.clara={ name:'克拉拉', ver:'3.6下半', star:5, elem:'水', gender:'女性', tags:'大招/副C/輔助', color:'#5aa9e6',
  hp:1000, atk:120, def:52, cr:.15, cd:.6, ultMax:8,
  passives:[
    ['自動演奏','大招點上限變為 8，入場獲得三點大招點與一張「安可曲」。隊友放單體大招時獲得獨奏、放其他大招時獲得合奏：每次固定四層（免費的大招也算），各最多 20 層。隊友每放一次大招，自身大招點 +1（每回合最多四點）。<br>安可曲（特殊卡，最多持有一張）：不佔行動格，讓大招點最高的隊友立刻放一次大招，不消耗他的大招點。這次獲得的樂譜加倍，自身大招點再 +1。'],
    ['尾聲','一次大招消耗十層以上樂譜時，下回合開始獲得一張安可曲。每消耗一層，自身大招傷害 +1%，最多 +40%（整場）。<br>每消耗一層獨奏或合奏，自身物理創傷（造成的物理傷害）+1%，最多 +100%（整場，當次大招立即生效）。<br>入場時，自身攻擊力 +35%（永久）。'] ],
  init:c=>{ Object.assign(c,{clSolo:0,clEns:0,clCard:1,clTail:false,clTale:0,clWound:0,clTurn:-1,clGot:0,clEnc:false}); c.ult=3; },
  res:c=>`獨奏 ${c.clSolo}/20・合奏 ${c.clEns}/20・大招傷害 +${c.clTale}%・物理創傷 +${c.clWound}%${c.clCard?'・安可曲':c.clTail?'・下回合安可曲':''}`,
  battleStart(c){ addBuff(c,{key:'clEnter',name:'尾聲・入場',turns:9999,good:true,dispellable:false,mods:{atkPct:.35}}); log(`🔔 ${c.name}【尾聲】入場，自身攻擊力 +35%`); },
  dmgMod:(c,t,opt)=>(opt.ult?c.clTale*.01:0)+((opt.type||'phys')==='phys'?c.clWound*.01:0),
  turnStart(c){ if(c.clTail){ c.clTail=false; c.clCard=1; floatText(c,'安可曲','info'); log(`🔔 ${c.name}【尾聲】獲得一張安可曲`); } },
  onCast(self,user,sk,isUlt,passive){
    if(!isUlt||user===self) return;
    const enc=self.clEnc, n=enc?8:4;
    clAdd(self,clSingle(user),n); if(enc){ self.clEnc=false; addUlt(self,1); }
    if(self.clTurn!==state.turn){ self.clTurn=state.turn; self.clGot=0; }
    if(self.clGot<4){ self.clGot++; addUlt(self,1); }
  },
  skills:['clS1','clS2'], ult:'clUlt',
  look:{hair:['#cfe6fb','#2c5f8a'],eye:'#2563eb',outfit:'#1e3a5f',trim:'#d9b46a',accent:'#5aa9e6',
    front:`<path d="M84 62 q8 0 8 10 l2 6 h-20 l2 -6 q0 -10 8 -10z" fill="#d9b46a" stroke="#7a5a1e"/><circle cx="84" cy="81" r="2" fill="#7a5a1e"/>`} };

Object.assign(SKILLS,{
  clS1:{ name:'定音', attack:true, mateOk:u=>!CHARS[u.id].coreUlt, desc:()=>'單體 攻擊×200% 物理傷害，目標受到的大招傷害 +15%，持續兩回合。指定一名隊友大招點 +1（沒指定時給攻擊最高的隊友）。',
    use(c){ const t=T(); if(t){ dealDamage(c,t,2); if(t.alive) addBuff(t,{key:'clNote',name:'定音',turns:2,good:false,mods:{ultTaken:.15}}); }
      const o=aliveAllies().filter(a=>a!==c&&!CHARS[a.id].coreUlt), p=state.allyPick, u=p&&p!==c&&o.includes(p)?p:o.filter(a=>a.ult<ultCap(a)).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
      addUlt(u,1); floatText(u,'大招點 +1','info'); } },
  clS2:{ name:'編曲', desc:()=>'我方大招爆擊傷害 +25%，持續兩回合。敵人只有一名時獲得五層獨奏，否則獲得五層合奏。',
    use(c){ teamBuff({key:'clScore',name:'編曲',turns:2,good:true,mods:{ultCd:.25}}); clAdd(c,E().length===1,5); } },
  clUlt:{ name:'命運鐘樓', attack:true, drain:true, desc:c=>`消耗所有大招點與樂譜，全體 攻擊×700% 物理傷害。超過四點的部分每點倍率 +60%，滿八點時這份加成翻倍。每層合奏使倍率 +50%；每層獨奏使對目標的倍率 +100%。${c?`（目前獨奏 ${c.clSolo}、合奏 ${c.clEns}：目標 ${Math.round((7+c.clSolo+c.clEns*.5)*100)}%、其他敵人 ${Math.round((7+c.clEns*.5)*100)}%，未計多餘的大招點）`:''}`,
    use(c){ const x=c.ult, t=T(), s=c.clSolo, e=c.clEns, m=7+.6*x*(x>=4?2:1)+.5*e; c.ult=0; c.clSolo=c.clEns=0; c.clWound=Math.min(100,c.clWound+s+e);
      log(`🔔 ${c.name}【命運鐘樓】獨奏 ${s}、合奏 ${e}：目標倍率 ${Math.round((m+s)*100)}%`);
      E().forEach(u=>dealDamage(c,u,m+(u===t?s:0),{ult:true,label:'大招'}));
      c.clTale=Math.min(40,c.clTale+s+e); if(s+e>=10) c.clTail=true; } },
});

;
'use strict';
// 凱因（3.7上半）暗系 男性・位移／主C（Claude 設計）
// 影子 c.kzS[站位]：離開前半站位留「刃影」、後半站位留「霧影」；我方行動結束時一起出手，兩種都有就追加「無月斬」
// 夜步 c.kzN：累積取得的核石，5／10／15 顆解鎖三階。站位系統在 js/systems/shift.js
const KZ_NEED=[5,10,15];
const kzTier=c=>KZ_NEED.filter(n=>c.kzN>=n).length;
const kzHalf=()=>allies.length<2?1:Math.ceil(allies.length/2);   // 站位 < kzHalf ＝ 前半
const kzCount=c=>{ const h=kzHalf(); return [c.kzS.slice(0,h).reduce((a,b)=>a+b,0),c.kzS.slice(h).reduce((a,b)=>a+b,0)]; };
function kzShadow(c,i){ const cap=kzTier(c)>=2?2:1; if(c.kzS[i]>=cap) return; c.kzS[i]++; floatText(c,i<kzHalf()?'刃影':'霧影','info'); }
// 核石會從換位、隊友技能、武器進來，統一用差額計算
function kzSync(c){ const n=coreOf(c); if(n>c.kzSeen){ const a=kzTier(c); c.kzN+=n-c.kzSeen; const b=kzTier(c); if(b>a){ floatText(c,`夜步 ${'ⅠⅡⅢ'[b-1]}`,'info'); log(`🌑 ${c.name}【夜步】累積 ${c.kzN} 顆核石，解鎖第 ${b} 階`); } } c.kzSeen=n; }
function kzStrike(c,why){
  const [a,b]=kzCount(c); if(!a&&!b||!E().length) return;
  log(`🌑 ${c.name}【雙影】${why}：刃影 ${a}、霧影 ${b}`); c.kzS=[0,0,0,0]; if(typeof CHARFX!=='undefined') CHARFX.cain?.shadows?.(c,{blade:a,mist:b,finish:!!(a&&b),target:T(),foes:E().slice()});
  const o={noCrit:kzTier(c)<1,dmgBonus:c.kzUp||0}, was=c.casting; c.casting='skill';
  for(let i=0;i<b&&E().length;i++) E().forEach(e=>{ dealDamage(c,e,.9,{...o,label:'霧影'}); kzMist(e); });
  for(let i=0;i<a&&E().length;i++) dealDamage(c,T(),1.8,{...o,label:'刃影'});
  if(a&&b&&E().length) (kzTier(c)>=3?E():[T()]).forEach(e=>dealDamage(c,e,4,{dmgBonus:c.kzUp||0,label:'無月斬'}));
  c.casting=was;
}
function kzMist(e){ if(!e.alive) return; const b=e.buffs.find(x=>x.key==='kzMist'), n=Math.min(3,(b?b.n:0)+1); if(b){ b.n=n; b.turns=2; b.mods={defPct:-.08*n}; } else addBuff(e,{key:'kzMist',name:'霧影',turns:2,good:false,n,mods:{defPct:-.08}}); }

CHARS.cain={ name:'凱因', ver:'3.7上半', star:5, elem:'暗', gender:'男性', tags:'位移/主C/單體', color:'#7c6bb0',
  hp:980, atk:132, def:48, cr:.18, cd:.65, shifter:true,
  passives:[
    ['雙影','自己離開一個站位時（被隊友擠動也算）在原地留下影子，每格最多一道：前半站位留「刃影」，後半站位留「霧影」。我方行動結束時影子一起出手：刃影 單體 攻擊×180%；霧影 群體 攻擊×90%，敵人防禦 -8%（兩回合，最多三層）。兩種影子都有時，追加「無月斬」：單體 攻擊×400%。皆為物理傷害。'],
    ['夜步','累積取得 5／10／15 顆核石時依序解鎖（整場）：影子可以爆擊／每格可以留兩道影子／無月斬改為打全體。'] ],
  init:c=>{ Object.assign(c,{kzS:[0,0,0,0],kzN:0,kzSeen:0,kzPos:0,kzUp:0,kzCut:0,kzAlt:0}); },
  battleStart(c){ c.kzPos=lineIdx(c); },
  res:c=>{ const [a,b]=kzCount(c); return `刃影 ${a}・霧影 ${b}・核石 ${coreOf(c)}・夜步 ${c.kzN}（${kzTier(c)} 階）${c.kzUp?`・影子傷害 +${Math.round(c.kzUp*100)}%`:''}${hasBuff(c,'kzNight')?`・無月之夜 ${c.kzCut}/8`:''}`; },
  turnStart(c){ kzSync(c); c.kzUp=0; c.kzCut=0; },
  onShift(c,moved){
    if(moved.includes(c)){ kzShadow(c,c.kzPos); c.kzPos=lineIdx(c); } kzSync(c);
    if(hasBuff(c,'kzNight')) moved.forEach(()=>{ if(c.kzCut>=8) return; c.kzCut++; react(()=>{ if(c.alive&&E().length) dealDamage(c,T(),1.2,{label:'無月之夜'}); }); });
  },
  endTurn(c){ kzSync(c); if(kzCount(c).some(Boolean)){ anim(c,'lunge'); banner(`${c.name}・雙影`,CHARS.cain.color,false); kzStrike(c,'一起出手'); } },
  skills:['kzS1','kzS2'], ult:'kzUlt',
  look:{hair:['#4b4660','#17141f'],eye:'#a78bfa',outfit:'#1b1826',trim:'#7c6bb0',accent:'#c4b5fd',short:true,
    front:`<path d="M80 60 l4 26 l4 -26z" fill="#c4b5fd" stroke="#2e2a44"/><rect x="78" y="86" width="12" height="3" fill="#7c6bb0"/>`} };

// 只有一個人出戰時沒辦法換位，改成施放技能就輪流留下兩種影子
const kzAlone=c=>{ if(allies.length>1) return false; kzShadow(c,c.kzAlt); c.kzAlt^=1; return true; };
Object.assign(SKILLS,{
  kzS1:{ name:'斷影', attack:true, desc:()=>'自身向前一格（已在最前時繞到最後），單體 攻擊×210% 物理傷害。踩到自己留下的影子時吸收一道，倍率 +120%。',
    use(c){ let m=2.1;
      if(!kzAlone(c)&&shiftOn()){ if(lineIdx(c)>0) shiftMove(c,1); else shiftTo([...state.line.slice(1),c.id]);
        const i=lineIdx(c); if(c.kzS[i]>0){ c.kzS[i]--; m+=1.2; floatText(c,'吸收影子','info'); } }
      dealDamage(c,T(),m,{label:m>3?'吸收影子':''}); } },
  kzS2:{ name:'替身', desc:()=>'和指定的隊友交換站位（沒指定時選最遠的隊友），兩人原本的位置都留下影子。消耗最多五顆核石，每顆使本回合影子與無月斬傷害 +15%。',
    use(c){ if(!kzAlone(c)&&shiftOn()){ const i=lineIdx(c), p=state.allyPick, u=p&&p!==c&&p.alive?p:aliveAllies().filter(a=>a!==c).sort((a,b)=>Math.abs(lineIdx(b)-i)-Math.abs(lineIdx(a)-i))[0];
        if(u){ const j=lineIdx(u), l=state.line.slice(); l[i]=u.id; l[j]=c.id; shiftTo(l); kzShadow(c,j); } }
      kzSync(c); const n=Math.min(5,coreOf(c)); if(n){ addCore(c,-n); c.kzSeen=coreOf(c); c.kzUp=Math.min(.75,(c.kzUp||0)+n*.15); log(`🌑 ${c.name}【替身】消耗 ${n} 顆核石，影子傷害 +${Math.round(c.kzUp*100)}%`); } } },
  kzUlt:{ name:'千影歸一', attack:true, desc:()=>'單體 攻擊×700% 物理傷害，並立刻引爆場上所有影子。之後兩回合「無月之夜」：我方每有一人位移，凱因立刻補一刀 攻擊×120%，每回合最多八刀。',
    use(c){ dealDamage(c,T(),7,{ult:true,label:'大招'}); kzStrike(c,'引爆'); addBuff(c,{key:'kzNight',name:'無月之夜',turns:2,good:true,dispellable:false}); } },
});

;
'use strict';
// 伊格妮絲（3.7下半）火系 女性・餘暉／輔助，照鷺鷥的專屬搭檔（Claude 設計）
// 燈油 c.agOil（最多 30）：溢出的餘暉（v23.js addGlow）＋每次打出餘暉的 20%（glowFire）；回合開始倒回最多 10 點並染色
// 殘羽、照路、萬羽歸燈對光羽的影響在 js/systems/v23.js glowFire 與 js/chars/egret.js
const AG_OIL=30, AG_STEPS=[[40,.45],[30,.3],[20,.2]];
const agOn=()=>findAlly('agnes');
const agFeast=()=>{ const c=agOn(); return !!c&&hasBuff(c,'agUlt'); };
function agStore(n,why){ const c=agOn(); if(!c||n<=0) return; const b=c.agOil; c.agOil=Math.min(AG_OIL,b+n); if(c.agOil>b) log(`🏮 ${c.name}【長明燈】${why}，燈油 +${c.agOil-b}（${c.agOil}/${AG_OIL}）`); }
const agTop=()=>Object.entries(state.glowDye||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])[0]?.[0];
function agLight(){
  const c=agOn(); if(!c) return; const hit=AG_STEPS.find(([n])=>state.glow>=n); if(!hit) return;
  const cur=c.buffs.find(b=>b.key==='agLight'); if(cur&&cur.mods.atkPct>=hit[1]) return;
  allies.forEach(a=>{ a.buffs=a.buffs.filter(b=>b.key!=='agLight'); });
  teamBuff({key:'agLight',name:'引羽',turns:1,good:true,mods:{atkPct:hit[1]}});
  log(`🏮 ${c.name}【引羽】餘暉達 ${hit[0]} 點：全隊攻擊 +${Math.round(hit[1]*100)}%`);
}

CHARS.agnes={ name:'伊格妮絲', ver:'3.7下半', star:5, elem:'火', gender:'女性', tags:'餘暉/輔助/增益', color:'#f2a65a',
  hp:1040, atk:115, def:56, cr:.1, cd:.5,
  passives:[
    ['長明燈','溢出上限的餘暉，以及每次打出餘暉的 20%，存成「燈油」（最多 30 點）。每回合開始倒回最多 10 點餘暉，並染成上回合最多的屬性。<br>伊格妮絲在場時也會開啟餘暉：我方回合結束時每一點打一次 全隊平均攻擊×95%。'],
    ['引羽','我方餘暉疊到 20／30／40 點時，我方全體攻擊 +20／30／45%（當回合）。照鷺鷥每打出四道光羽，追加一道「殘羽」：群體 攻擊×425% 物理傷害，算照鷺鷥的傷害。'] ],
  init:c=>{ Object.assign(c,{agOil:0,agFe:0,agElem:null}); },
  res:c=>`餘暉 ${state.glow||0}/${glowCap()}・燈油 ${c.agOil}/${AG_OIL}・殘羽 ${c.agFe%4}/4${hasBuff(c,'agUlt')?'・萬羽歸燈':''}`,
  turnStart(c){ const n=Math.min(10,c.agOil,Math.max(0,glowCap()-(state.glow||0))); if(!n) return;
    c.agOil-=n; addGlow(n,c); const el=c.agElem||c.elem; if(egOn()) egDye(el,n); log(`🏮 ${c.name}【長明燈】倒回 ${n} 點餘暉${egOn()?`，染成${el}屬性`:''}`); },
  onCast(self,user,sk,isUlt){ if(!isUlt&&hasBuff(user,'agLamp')) addGlow(2,user); },
  skills:['agS1','agS2'], ult:'agUlt',
  look:{hair:['#fbe3c0','#b06a2c'],eye:'#ea8a2f',outfit:'#24344d',trim:'#f2a65a',accent:'#ffd9a0',
    front:`<rect x="78" y="66" width="14" height="18" rx="4" fill="#ffd9a0" stroke="#8a4b16"/><path d="M85 70 q5 6 0 11 q-5 -5 0 -11z" fill="#f97316"/><path d="M80 66 q5 -7 10 0" stroke="#8a4b16" fill="none"/>`} };

Object.assign(SKILLS,{
  agS1:{ name:'點燈', free:()=>!!egOn(), desc:()=>'注入 6 點餘暉。指定一名隊友（沒指定時給照鷺鷥）持燈兩回合：攻擊時染色 1 → 3 點，每放一次技能再注入 2 點餘暉。照鷺鷥在場時，每回合第一次施放不佔行動格。',
    use(c){ addGlow(6,c); const u=state.allyPick||egOn()||aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
      addBuff(u,{key:'agLamp',name:'持燈',turns:2,good:true}); floatText(u,'持燈','info'); } },
  agS2:{ name:'照路', attack:true, desc:()=>'群體 攻擊×150% 魔法傷害。兩回合內，餘暉與光羽對牠們穿透 +30%、爆擊傷害 +40%。',
    use(c){ E().forEach(e=>{ dealDamage(c,e,1.5,{type:'magic'}); if(e.alive) addBuff(e,{key:'agPath',name:'照路',turns:2,good:false}); }); } },
  agUlt:{ name:'萬羽歸燈', desc:()=>'持續兩回合：餘暉上限 +10，光羽上限多一道，共鳴只需 3 點同屬性，加成 +30% → +50%。施放時注入 8 點餘暉。',
    use(c){ addBuff(c,{key:'agUlt',name:'萬羽歸燈',turns:2,good:true,dispellable:false}); addGlow(8,c); } },
});

;
'use strict';
// 木星沼澤（3.8周年限定）木系 男性・中毒／輸出／爆發（使用者的設計；基礎數值與武器由 Claude 補）
// 腐質：e.poison 裡帶 rot:true 的項目，算在中毒層數內（最多 10 層），由 v16.js poisonHit 優先結算（jpRotHit）
//   e.jpUp：這個敵人的腐質已結算幾次（每次讓下一次 ×1.18 連乘，最多十次＝×5.23；原本 1.4 五次，使用者嫌暖身太快；腐質全部消失時歸零）
//   連乘與吃完整攻擊力都是使用者指定的（毒隊因此遠強於其他隊伍），不要自行下修
//   只有自然到期會消失，被雨書欣、林賽的大招結算時不會清空
// 吟誦：c.jpN＝累積回合數（0＝沒有吟誦）。每回合開始先依場上腐質補大招點，再付 2×N 點；付不起或要付超過 10 點就結束並返還 3 點
const JP_ROT=10, JP_UPMAX=10, JP_CAP=10;
const jpOn=()=>findAlly('jupiter');
const rotN=e=>(e.poison||[]).reduce((s,p)=>s+(p.rot?p.n:0),0);
const jpUpOf=(e,c)=>Math.max(e.jpUp||0,c&&c.jpN?3:0);
const jpUpMul=k=>Math.pow(1.18,k);
// 我方中毒加成：敵人每層腐質 +5%；吟誦中木星沼澤每點大招點 +3% 中毒傷害與中毒爆傷
function jpPoison(e){ const c=jpOn(); if(!c) return {dmg:0,cd:0}; const u=c.jpN?c.ult*.03:0; return {dmg:rotN(e)*.05+u,cd:u}; }
// max：這次最多結算幾層腐質（技能2 三層；纏繞、毒草由 poisonHit 算好傳進來，可以是小數）；up：是否推進增幅（毒草不推進）
function jpRotHit(e,max=Infinity,why='腐質',up=true){
  const all=rotN(e), n=Math.min(all,max), c=jpOn(), s=c||poisonSrc(); if(!n||!s||!e.alive) return;
  const k=jpUpOf(e,c), N=c&&c.jpN||1, b=jpPoison(e);
  if(up) e.jpUp=Math.min(JP_UPMAX,k+1);
  dealDamage(s,e,n*.4*jpUpMul(k)*N,{dot:true,trueDmg:true,noCrit:!findAlly('fangh'),critDmgBonus:mod(s,'poisonCd')+b.cd,
    dmgBonus:(state.fangDomain>0?.15:0)+mod(s,'poisonDmg')+(lsSick()?.15:0)+b.dmg,label:`${why}×${+n.toFixed(1)}${k?`・增幅 ${k}`:''}${N>1?`・吟誦 ×${N}`:''}`});
  if(n===all) wpPoison();
  if(c&&typeof vfxOn==='function'&&vfxOn()) CHARFX.jupiter?.rot?.(c,e,{layers:Math.max(1,Math.round(n)),boost:k,sing:c.jpN||0});
}
// 把最多 max 層一般中毒消耗掉（不結算），變成等量腐質三回合
function jpTurn(c,e,max){
  let left=max, n=0;
  e.poison.filter(p=>!p.rot).sort((a,b)=>a.t-b.t).forEach(p=>{ const k=Math.min(left,p.n); p.n-=k; left-=k; n+=k; });
  if(!n) return 0;
  e.poison=e.poison.filter(p=>p.n>0); e.poison.push({n,t:3,rot:true});
  let over=rotN(e)-JP_ROT; e.poison.filter(p=>p.rot).sort((a,b)=>a.t-b.t).forEach(p=>{ const k=Math.min(Math.max(0,over),p.n); p.n-=k; over-=k; });   // 超過十層時先擠掉快到期的
  e.poison=e.poison.filter(p=>p.n>0); noteDebuff(e);
  floatText(e,`腐質 ${rotN(e)}`,'info'); log(`🪵 ${c.name}【轉換能】${n} 層中毒變成腐質（${e.name} ${rotN(e)}/${JP_ROT}）`); return n;
}
// 放逐大地：我方每人每回合第一次打到同一個敵人時，給牠兩層中毒
function jpSeed(c,src,e){ if(!e.alive||e.isAlly) return; const g=e.jpGot=e.jpGot||{}; if(g[src.id]===state.turn) return; g[src.id]=state.turn; addPoison(e,2,2,c,true); }
function jpFeed(c){ const n=E().reduce((s,e)=>s+rotN(e),0); if(n){ addUlt(c,n); floatText(c,`腐質 大招點 +${n}`,'info'); } }
function jpEnd(c){ c.jpN=0; c.ultMaxX=0; c.buffs=c.buffs.filter(b=>b.key!=='jpSing'); c.ult=Math.min(ultCap(c),c.ult+3); floatText(c,'吟誦結束 大招點 +3','info'); log(`🌙 ${c.name}【吟誦的今晚】結束，返還 3 點大招點`); }

CHARS.jupiter={ name:'木星沼澤', ver:'3.8周年限定', star:5, elem:'木', gender:'男性', tags:'中毒/輸出/爆發', color:'#7c9a3d',
  hp:1000, atk:130, def:52, cr:.12, cd:.6,
  passives:[
    ['木腐質','解鎖「腐質」（也算中毒，單一敵人最多十層）：每層結算時造成 攻擊×40% 真實傷害，並優先於其他中毒結算。每結算一次，下一次腐質傷害 ×1.18（連乘），最多提升十次（×5.23）。入場時獲得一點大招點。'],
    ['放逐大地','敵人身上每有一層腐質，我方對牠的中毒傷害 +5%。我方每人每回合第一次攻擊到敵人時，給牠兩層中毒（持續兩回合）。每回合開始，自身沒有在吟誦時獲得一點大招點。'] ],
  init:c=>{ c.ult=1; c.jpN=0; },
  res:c=>`腐質 ${E().map(e=>`${rotN(e)}（增幅 ${jpUpOf(e,c)}）`).join('／')||0}${c.jpN?`・吟誦第 ${c.jpN} 回合（腐質 ×${c.jpN}，下回合要付 ${2*c.jpN} 點）`:''}`,
  dmgMod:(c,t,opt)=>c.jpN&&opt.trueDmg?.15:0,
  onDamage(self,src,tgt,info){ if(!info.dot) jpSeed(self,src,tgt); },
  turnStart(c){
    if(!c.jpN){ addUlt(c,1); return; }
    jpFeed(c); const cost=2*c.jpN;
    if(cost>JP_CAP||c.ult<cost) return jpEnd(c);
    c.ult-=cost; c.jpN++; floatText(c,`吟誦 ×${c.jpN}`,'info'); log(`🌙 ${c.name}【吟誦的今晚】第 ${c.jpN} 回合：消耗 ${cost} 點大招點，腐質結算 ×${c.jpN}`);
  },
  skills:['jpS1','jpS2'], ult:'jpUlt',
  look:{hair:['#a3b18a','#344e41'],eye:'#588157',outfit:'#2b2d1f',trim:'#a68a3a',accent:'#d4a373',
    front:`<path d="M84 34 L84 98" stroke="#6b4f2a" stroke-width="2.6" stroke-linecap="round"/><circle cx="84" cy="32" r="6" fill="#d4a373" stroke="#6b4f2a"/>`} };

Object.assign(SKILLS,{
  jpS1:{ name:'轉換能', attack:true, desc:()=>'單體 攻擊×175% 物理傷害，之後把目標身上最多三層一般中毒直接消耗（不結算），變成等量的腐質，持續三回合。',
    use(c){ const t=T(); dealDamage(c,t,1.75); if(!t.alive) return; jpSeed(c,c,t); jpTurn(c,t,3); } },
  jpS2:{ name:'病入膏肓', attack:true, desc:()=>'單體 攻擊×175% 物理傷害。目標有三層以上中毒（含腐質）時，立即結算牠身上最多三層腐質，不消耗。',
    use(c){ const t=T(); dealDamage(c,t,1.75); if(!t.alive) return; jpSeed(c,c,t); if(poisonN(t)>=3) jpRotHit(t,3); } },
  jpUlt:{ name:'吟誦的今晚', noRecast:c=>!!c.jpN, desc:c=>`進入吟誦：自身攻擊力 +20%、真實傷害 +15%，大招點上限變為 10。腐質的結算傷害 ×吟誦累積回合數，並至少視為已提升三次。進入時與每回合開始，敵人身上每有一層腐質就獲得一點大招點；自身每一點大招點使我方中毒傷害與中毒爆傷 +3%。之後每回合開始要付 2×N 點（2、4、6、8、10）維持，付不起或超過 10 點時結束，返還三點。${c&&c.jpN?`（吟誦第 ${c.jpN} 回合）`:''}`,
    use(c){ c.jpN=1; c.ultMaxX=JP_CAP; addBuff(c,{key:'jpSing',name:'吟誦',turns:9999,good:true,dispellable:false,mods:{atkPct:.2}}); floatText(c,'吟誦的今晚','info'); jpFeed(c); } },
});

;
'use strict';
// 萊諾（3.8下半）土系 男性・力場／主C／單體魔法／長線
// 使用者指定：機制參考《重返未來1999》告死鳥，名詞改用自己的地層主題
//   對照：琥珀光＝電弧光、沉積＝顫動電弧、裂隙＝斷裂點、礦脈＝高溫焊合、鑽掘＝縫合、崩岩＝暴力縫合、力場＝涌動電場
// 琥珀光 c.lnA（最多 60）、沉積 c.lnV（最多 240，永久）：每層攻擊 +0.3%（lnSet 同步到 permAtk）、傷害 +LN_K（獨立乘區，core.js dmgMul）
//   力場三階結束時，琥珀光全部轉成沉積（1:1），每 2 層再注入 1 點力場
// 礦脈 e.lnWeld（全場只有一個目標）：被我方攻擊時萊諾 +1 琥珀光；魔法攻擊再 +1，且目標魔法防禦 -1%（最多 -50%）
// 裂隙 e.lnK：崩岩命中時消耗一層，觸發該力場階數的額外效果
// 鑽掘 c.lnSew：剩餘回合數（可疊加），每次我方回合結束自動打一次「崩岩」（lnStrike）
const LN_A=60, LN_V=240, LN_K=.03;   // 使用者定：砍到 .008 是測法誤判，2026-12-29 調回 3%，不要自行下修
// 改層數一律走 lnSet，攻擊加成才會同步
function lnSet(c,a,v){ a=Math.min(LN_A,a); v=Math.min(LN_V,v); c.permAtk=(c.permAtk||0)+.003*(a+v-c.lnA-c.lnV); c.lnA=a; c.lnV=v; }
const lnArc=(c,n)=>lnSet(c,c.lnA+n,c.lnV);
const lnWelded=()=>E().find(e=>e.lnWeld);
function lnWeld(c,e){ enemies.forEach(x=>{ if(x!==e&&x.lnWeld){ x.lnWeld=false; x.buffs=x.buffs.filter(b=>b.key!=='lnWeld'); } });
  e.lnWeld=true; addBuff(e,{key:'lnWeld',name:'礦脈',turns:9999,good:false,dispellable:false,n:0,mods:{magDefDown:0}}); }
// 礦脈的目標倒下：轉給生命比例最低的敵人（首領優先），裂隙一起帶過去
function lnPass(c){ const d=enemies.find(e=>e.lnWeld&&!e.alive); if(!d) return; const k=d.lnK||0; d.lnWeld=false; d.lnK=0;
  const boss=e=>e.endless||e.boss?1:0, t=E().slice().sort((a,b)=>boss(b)-boss(a)||a.hp/a.maxHp-b.hp/b.maxHp)[0]; if(!t) return;
  lnWeld(c,t); t.lnK=(t.lnK||0)+k; floatText(t,'礦脈','info'); log(`⛰️ ${c.name}【礦脈共鳴】礦脈轉移到 ${t.name}（裂隙 ${t.lnK}）`); }
function lnStrike(c,why){
  lnPass(c); const t=lnWelded()||T(); if(!t||!t.alive) return;
  const st=Math.max(1,fieldStage()), brk=t.lnK>0; let m=4;
  if(brk){ t.lnK--; if(st===1) lnArc(c,3); else if(st===2) m+=2+c.lnA*.05; else m+=6+(c.lnA+c.lnV)*.05; }
  log(`⛰️ ${c.name}【崩岩】${why}：力場 ${['','I','II','III'][st]} 階${brk?'，消耗一層裂隙':''}，倍率 ${Math.round(m*100)}%`);
  dealDamage(c,t,m,{type:'magic',ultLike:true,label:`崩岩 ${['','I','II','III'][st]}`});
  addField(20);
}
CHARS.leno={ name:'萊諾', ver:'3.8下半', star:5, elem:'土', gender:'男性', tags:'力場/主C/魔法/單體', color:'#b7793f',
  hp:1100, atk:128, def:65, cr:.15, cd:.6,
  passives:[
    ['地層沉積','入場時爆率 +10%。「琥珀光」最多 60 層、「沉積」最多 240 層（永久）：每層自身攻擊 +0.3%、傷害 +'+(LN_K*100)+'%（獨立相乘）。<br>力場三階結束時，所有琥珀光轉成等量的沉積，並且每 2 層再注入 1 點力場。進入三階時獲得三點大招點，三階期間大招點上限 +5。<br>力場：我方共用，30／65／100 點進入一／二／三階；三階持續兩回合。'],
    ['礦脈共鳴','帶有「礦脈」的敵人（同時只有一名）受到我方攻擊時，萊諾獲得一層琥珀光；魔法攻擊再多一層，並使牠魔法防禦 -1%（最多 -50%）。礦脈的敵人倒下時，礦脈與裂隙轉移給生命比例最低的敵人（首領優先）。<br><b>崩岩</b>：處於「鑽掘」時，每回合我方行動結束自動攻擊礦脈的敵人，攻擊×400% 魔法傷害（吃大招加成），並注入 20 點力場。目標有「裂隙」時消耗一層：一階 琥珀光 +3；二階 倍率 +200%，每層琥珀光再 +5%；三階 倍率 +600%，每層琥珀光與沉積再 +5%。'] ],
  init:c=>{ Object.assign(c,{lnA:0,lnV:0,lnSew:0}); c.permCritRate=(c.permCritRate||0)+.1; },
  res:c=>{ const w=lnWelded(); return `${fieldTxt()}・琥珀光 ${c.lnA}/${LN_A}・沉積 ${c.lnV}/${LN_V}${c.lnSew?`・鑽掘 ${c.lnSew} 回合`:''}${w?`・裂隙 ${w.lnK||0}`:''}`; },
  dmgMul:c=>1+LN_K*(c.lnA+c.lnV),
  onDamage(self,src,tgt,info){
    if(tgt.isAlly||!tgt.lnWeld) return;
    if(!info.dot){ lnArc(self,info.type==='magic'?2:1);
      if(info.type==='magic'){ const b=tgt.buffs.find(x=>x.key==='lnWeld'); if(b&&b.n<50){ b.n++; b.mods={magDefDown:.01*b.n}; } } }
    if(!tgt.alive) lnPass(self);
  },
  turnStart(c){ lnPass(c); },
  onFieldLock(c){ c.ultMaxX=0; c.ultMaxX=ultCap(c)+5; addUlt(c,3); floatText(c,'大招點 +3','info'); },
  onFieldReset(c,had){ if(had!==3) return; c.ultMaxX=0; c.ult=Math.min(ultCap(c),c.ult);
    const n=c.lnA; if(!n) return; lnSet(c,0,c.lnV+n);
    floatText(c,`沉積 ${c.lnV}`,'info'); log(`⛰️ ${c.name}【地層沉積】三階結束：${n} 層琥珀光轉成沉積（${c.lnV}/${LN_V}）`); addField(Math.floor(n/2)); },
  async endTurn(c){ if(!(c.lnSew>0)||!E().length) return; c.lnSew--;
    banner(`${c.name}・崩岩`,CHARS.leno.color,false); c.castKey='lnS1'; vfxCast(c); anim(c,'lunge'); await wait(300);
    c.casting='skill'; lnStrike(c,'回合結束'); c.casting=null; render(); await wait(400); },
  skills:['lnS1','lnS2'], ult:'lnUlt',
  look:{hair:['#c9a27a','#4a2f1d'],eye:'#d97706',outfit:'#3b2a20',trim:'#b7793f',accent:'#fbbf24',short:true,
    front:`<path d="M74 78 l10 -16 l10 16z" fill="#b7793f" stroke="#fbbf24"/><path d="M72 84 h24 M74 89 h20" stroke="#fbbf24" stroke-width="1.5"/>`} };

const lnFeed=c=>{ addField(10); floatText(c,'力場 +10','info'); };   // 每次主動行動注入 10 點
const lnBreak=t=>{ if(t.alive){ t.lnK=(t.lnK||0)+1; floatText(t,`裂隙 ${t.lnK}`,'info'); } };
Object.assign(SKILLS,{
  lnS1:{ name:'鑿岩', attack:true, desc:()=>'單體 攻擊×300% 魔法傷害，獲得四層琥珀光，並給目標一層裂隙。注入 10 點力場。',
    use(c){ const t=T(); lnArc(c,4); dealDamage(c,t,3,{type:'magic'}); lnBreak(t); lnFeed(c); } },
  lnS2:{ name:'探脈', desc:()=>'使一名敵人帶上「礦脈」，自身進入「鑽掘」兩回合（重複施放時回合數相加）。目標已經帶有礦脈時，改為再獲得四層琥珀光並給牠一層裂隙。注入 10 點力場。',
    use(c){ const t=T(); if(t.lnWeld){ lnArc(c,4); lnBreak(t); } else lnWeld(c,t);
      c.lnSew+=2; floatText(c,`鑽掘 ${c.lnSew} 回合`,'info'); lnFeed(c); } },
  lnUlt:{ name:'板塊崩落', attack:true, desc:()=>'單體 攻擊×700% 魔法傷害，給目標一層裂隙，並立刻觸發一次崩岩（不消耗鑽掘回合）。注入 10 點力場。',
    use(c){ const t=T(); dealDamage(c,t,7,{type:'magic',ult:true,label:'大招'}); lnBreak(t); lnStrike(c,'大招'); lnFeed(c); } },
});

;
'use strict';
// 雷可恩（3.9下半）木系 男性・力場／追擊／物理
// 電荷 c.rkCharge（上限 80，塑造一 100）：每回合開始 +5；我方每注入 20 點力場再 +5
// 蓄電 c.rkJar（最多 3，塑造五 4）：雙方行動結束後全部放掉——每層一輪碎鐵（2＋力場階數 下），全部打完後每層一發磁爆，共用同一份電荷
// 磁充力 state.rkForce（最多 25）：首次放磁瓶充能後，每注入 10 點力場 +1，全隊物傷 +4%／層
// 超時代發電 c.rkVolt（最多 60）：每次追擊 +1，全隊技能與大招傷害 +1%／層
const RK_FORCE=25, RK_VOLT=60;
const rkS=(c,n)=>(c.shape||0)>=n, rkMax=c=>rkS(c,1)?100:80, rkJars=c=>rkS(c,5)?4:3, rkFlow=c=>hasBuff(c,'rkCond')?(rkS(c,3)?.5:.3):0;
const rkStore=(c,n)=>{ c.rkCharge=Math.min(rkMax(c),c.rkCharge+n); };
function rkJar(c){ if(c.rkJar>=rkJars(c)){ rkStore(c,10); floatText(c,'電荷 +10','info'); } else { c.rkJar++; floatText(c,`蓄電 ${c.rkJar} 層`,'info'); } }
const rkStack=(key,name,mods)=>aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key===key); if(b) b.mods=mods; else addBuff(a,{key,name,turns:9999,good:true,dispellable:false,mods}); });
// 磁爆通換術：大招、追擊、技能互相享有另外兩類的增益，衰減 50%（塑造五 25%）；本來就吃得到的不重複算
const rkKeep=c=>hasBuff(c,'rkSwap')?(rkS(c,5)?.75:.5):0;
function rkBorrow(c,sort){
  const own={skill:mod(c,'skillDmg'),ult:mod(c,'ultDmg')+teamUltDmg()+dmUltOver(c),chase:mod(c,'chaseDmg')+rkFlow(c)}, d=findAlly('disco');
  let v=0; for(const k in own) if(k!==sort) v+=own[k];
  if(d&&sort==='ult') v+=discoNight(d); if(findAlly('hollow')&&sort!=='skill') v+=.15; return v;
}
CHARS.raykon={ name:'雷可恩', ver:'3.9下半', star:5, elem:'木', gender:'男性', tags:'力場/追擊/物理', color:'#f1be2d',
  hp:1000, atk:122, def:55, cr:.15, cd:.6, passives:[['磁電體質',''],['轉換場','']],
  init:c=>Object.assign(c,{rkCharge:0,rkJar:0,rkFed:0,rkPour:0,rkOpen:false,rkForce:0,rkVolt:0,rkFired:0}),
  res:c=>`${fieldTxt()}・電荷 ${c.rkCharge}/${rkMax(c)}・蓄電 ${c.rkJar}/${rkJars(c)}${c.rkOpen?`・磁充力 ${c.rkForce}/${RK_FORCE}`:''}・超時代發電 ${c.rkVolt}/${RK_VOLT}`,
  battleStart:c=>addField(rkS(c,4)?20:10),
  turnStart:c=>rkStore(c,5),
  onField(c,n){
    c.rkFed+=n; rkStore(c,Math.floor(c.rkFed/20)*5); c.rkFed%=20;
    if(!c.rkOpen) return;
    c.rkPour+=n; c.rkForce=Math.min(RK_FORCE,c.rkForce+Math.floor(c.rkPour/10)); c.rkPour%=10;
    if(c.rkForce) rkStack('rkForce','磁充力',{physDmg:(rkS(c,4)?.05:.04)*c.rkForce});
  },
  onChase(c,src){ if(src!==c||c.rkVolt>=RK_VOLT) return; c.rkVolt++; rkStack('rkVolt','超時代發電',{skillDmg:.01*c.rkVolt,ultDmg:.01*c.rkVolt}); },
  dmgMod(c,t,opt){ const sort=opt.chase?'chase':opt.ult?'ult':c.casting==='skill'&&!opt.extra?'skill':''; if(!sort) return 0; const k=rkKeep(c); return (sort==='chase'?rkFlow(c):0)+(k?k*rkBorrow(c,sort):0); },
  async endTurn(c){
    const jars=c.rkJar; if(!jars||!E().length) return; c.rkJar=0;
    const st=fieldStage(), k=Math.floor(c.rkCharge/10), up=rkS(c,2); c.rkCharge=0; c.rkFired=state.turn;
    if(rkS(c,1)){ c.rkCharge=k*3; c.rkJar=1; floatText(c,'剩磁','info'); }
    const o={chase:true,critRateBonus:st>=2?.2:0,pen:st>=3?.3:0}, cd=()=>rkKeep(c)*mod(c,'ultCd'), step=ms=>new Promise(r=>setTimeout(r,ms*(state.speed||1)));
    const rounds=jars*(2+st), acts=['rk:pluck','rk:sweep','rk:drop']; let shots=0;
    log(`🧲 ${c.name} 釋放 ${jars} 層蓄電：碎鐵 ×${rounds}、磁爆 ×${jars}（電荷 ${k*10}）`); banner(`${c.name}・碎鐵`,CHARS.raykon.color,false);
    for(let j=0;j<rounds&&E().length&&c.alive;j++){
      stagePlay(c,acts[j%3]); await step(110);
      dealDamage(c,T(),up?2+.4*k:1.5+.3*k,{...o,critDmgBonus:cd(),label:'碎鐵'}); shots++; chaseEvent(c); render(); await step(190); await flush();
    }
    const jam=st>=3?.3*Math.min(15,shots):0, m=jam+(up?4.5+1.1*k:3+.8*k);   // 磁場干擾
    for(let j=0;j<jars&&E().length&&c.alive;j++){
      if(!j) banner(`${c.name}・磁爆`,CHARS.raykon.color,false);
      stagePlay(c,'rk:grip'); await step(300);
      (st>=3?E():[T()]).forEach(t=>dealDamage(c,t,m,{...o,critDmgBonus:cd(),label:'磁爆'})); chaseEvent(c); render(); await step(500); await flush();
    }
  },
  roundEnd:c=>addField(rkS(c,4)?10:5),
  skills:['rkS1','rkS2'], ult:'rkUlt',
  look:{hair:['#f1be2d','#414d58'],eye:'#4cdef5',outfit:'#414d58',trim:'#4cdef5',accent:'#ffc86a',short:true,front:''} };

Object.assign(SKILLS,{
  rkS1:{ name:'懸針', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),rkS(c,3)?3.5:2.5,{critDmgBonus:rkKeep(c)*mod(c,'ultCd')}); addBuff(c,{key:'rkCond',name:'導電',turns:3,good:true}); addField(10); } },
  rkS2:{ name:'磁瓶充能', desc:()=>'',
    use(c){ c.rkOpen=true; teamBuff({key:'rkMag',name:'萬磁',turns:3,good:true,mods:{ultDmg:.15,atkPct:.2}}); rkStore(c,rkS(c,3)?25:15); rkJar(c); addField(10); } },
  rkUlt:{ name:'萬鐵歸位', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),rkS(c,5)?30:20,{ult:true,label:'大招'}); addBuff(c,{key:'rkSwap',name:'磁爆通換術',turns:3,good:true}); rkStore(c,10); rkJar(c); if(rkS(c,5)) rkJar(c); addField(20); } },
});

;
'use strict';
// 選角畫面的排列順序；新增角色時記得在這裡加上 id，並在 index.html 加上 <script>
const CHAR_ORDER=['marugu','wenfu','baimo','mors','ussi','bard','morse','mary','mitalan','crow','marin','lody',
  'berlina','karl','tephe','dobalina','semira','sos','pearl','napo','disco','fangh','fur','lindsay','gauss','michiko',
  'flower','mandy','limobai','mibai','lolita','samik','mick','melanie','sarah',
  'stone','horace','duming','hollow','fanny','belle','haina','moss','jasmine','beryl','balloon','arthur','lucis','cotton','maxin','egret','coconette','yushuxin','clara','cain','agnes','jupiter','leno','raykon'].filter(id=>CHARS[id]||console.error(`角色檔沒有載入：${id}`));   // 快取新舊混用時少一個角色，不要整個遊戲壞掉

CHAR_ORDER.forEach(id=>['hp','atk','def'].forEach(k=>CHARS[id][k]*=NUMK));   // 角色檔寫 ×1 的數字，這裡統一放大

// 技能代號不能和別的角色重複，否則後載入的會蓋掉前面的（柏琳娜曾被貝兒蓋掉）
(function(){ const own={}; CHAR_ORDER.forEach(id=>[...CHARS[id].skills,CHARS[id].ult].forEach(k=>{ if(own[k]) console.error(`技能代號重複：${k}（${own[k]}、${id}）`); if(!SKILLS[k]) console.error(`找不到技能：${k}（${id}）`); own[k]=id; })); })();

;
'use strict';
// ====================== 養成：角色等級、專屬武器、關卡難度 ======================
// 存在 localStorage『w3022.growth』：dust 星塵、lv 角色等級、wp 武器等級（以武器的原主人 id 記）、eq 誰裝了哪把、tier／open 各關目前與已解鎖的難度
const GROWTH={
  maxLv:60, maxWp:10, maxTier:10, gift:1000000, giftId:'g1',   // giftId 換一個新的字串，所有存檔就會再各領一次 gift
  hp:1.5, atk:1.5, def:.8,                        // 滿級時的增幅：生命、攻擊 +150%，防禦 +80%
  lvCost:lv=>20+4*lv,                             // lv → lv+1
  wpCost:w=>200*(w+1),                            // w → w+1
  wpMain:{atk:.05,hp:.05,def:.06},                // 專武主屬性，每級
  win:{normal:2000,hard:5000}, tierGain:.4,       // 通關獎勵，每級難度 +40%
  endlessRate:.04/NUMK, endlessCap:20000,
  foeHp:t=>1+.5*(t-1), foeAtk:t=>1+.2*(t-1),      // 難度：敵人生命、攻擊
};
// 武器加成：滿級數值，1 級是滿級的 40%
const WP_FX={ critRate:['爆擊率',.12], critDmg:['爆擊傷害',.3], ultDmg:['大招傷害',.3], skillDmg:['技能傷害',.25], chaseDmg:['追擊傷害',.3], counterDmg:['反擊傷害',.25],
  dotDmg:['燃燒／中毒傷害',.3], dmgPct:['所有傷害',.15], pen:['防禦穿透',.15], healPct:['治療量',.3], dr:['免傷',.1] };
const WP_MAIN={atk:'攻擊',hp:'生命',def:'防禦'};
// 41 把武器的內容在 js/systems/weapons.js

// ---------- 存檔 ----------
const growInt=(v,a,b)=>Math.max(a,Math.min(b,Math.floor(Number(v))||a));
let grow=(function(){
  let s=null; try{ s=JSON.parse(localStorage.getItem('w3022.growth')); }catch(e){}
  s=s&&typeof s==='object'?s:{};
  const g={dust:growInt(s.dust,0,1e9),lv:{...s.lv},wp:{...s.wp},eq:{...s.eq},tier:{...s.tier},open:{...s.open},gift:s.gift||''};
  if(g.gift!==GROWTH.giftId){ g.gift=GROWTH.giftId; g.dust+=GROWTH.gift; }
  // 每把武器只有一把：裝備表必須一人一把不重複，壞掉就全部還給原主人
  const held=CHAR_ORDER.map(id=>g.eq[id]||id); if(new Set(held).size!==held.length||held.some(w=>!CHAR_ORDER.includes(w))) g.eq={};
  return g;
})();
function growSave(){ try{ localStorage.setItem('w3022.growth',JSON.stringify(grow)); }catch(e){} }
const lvOf=id=>growInt(grow.lv[id],1,GROWTH.maxLv);
const weaponOf=id=>grow.eq[id]||id;                              // 這個角色裝的武器（預設自己的）
const wpHolder=w=>CHAR_ORDER.find(id=>weaponOf(id)===w);
const wpLv=w=>growInt(grow.wp[w],0,GROWTH.maxWp);              // 武器等級，0＝還沒取得
const wpOf=id=>wpLv(weaponOf(id));
const tierOpen=k=>growInt(grow.open[k],1,GROWTH.maxTier);
const tierOf=k=>GROWTH.win[k]?Math.min(growInt(grow.tier[k],1,GROWTH.maxTier),tierOpen(k)):1;   // 不滅深淵自己會越來越難，不分難度

// ---------- 數值 ----------
// 武器 w 在 lv 級時的加成；own＝原主人裝備（共鳴，多一條）
function wpMods(w,lv,own){
  const W=WEAPONS[w], m={}; if(!lv) return m; const k=.4+.6*(lv-1)/(GROWTH.maxWp-1), add=s=>m[s]=(m[s]||0)+WP_FX[s][1]*k;
  add(W.s); if(own) add(W.r); return m;
}
function growStats(id,lv=lvOf(id),w=weaponOf(id),wl=wpLv(w)){
  const d=CHARS[id], W=WEAPONS[w], t=(lv-1)/(GROWTH.maxLv-1);
  const f=k=>Math.round(d[k]*(1+GROWTH[k]*t)*(1+(W.m===k?GROWTH.wpMain[k]*wl:0)));
  return {hp:f('hp'),atk:f('atk'),def:f('def'),mods:wpMods(w,wl,w===id),grow:1+GROWTH.hp*t};
}

// ---------- 升級 ----------
// 最多升 n 級，星塵不夠就升到買得起的那級；回傳實際升了幾級與花費
function lvPlan(id,n){ let lv=lvOf(id), cost=0, k=0; while(k<n&&lv<GROWTH.maxLv){ const c=GROWTH.lvCost(lv); if(cost+c>grow.dust) break; cost+=c; lv++; k++; } return {k,cost}; }
function lvUp(id,n){ const p=lvPlan(id,n); if(!p.k) return false; grow.dust-=p.cost; grow.lv[id]=lvOf(id)+p.k; growSave(); return true; }
function wpPlan(w,n){ let lv=wpLv(w), cost=0, k=0; while(k<n&&lv<GROWTH.maxWp){ const c=GROWTH.wpCost(lv); if(cost+c>grow.dust) break; cost+=c; lv++; k++; } return {k,cost}; }
function wpUp(w,n=1){ const p=wpPlan(w,n); if(!p.k) return false; grow.dust-=p.cost; grow.wp[w]=wpLv(w)+p.k; growSave(); return true; }
// 換武器：和目前拿著它的人互換，永遠一人一把
function wpEquip(id,w){ const h=wpHolder(w), mine=weaponOf(id); if(h===id) return; grow.eq[h]=mine; grow.eq[id]=w; [h,id].forEach(x=>{ if(grow.eq[x]===x) delete grow.eq[x]; }); growSave(); }
function tierStep(){ const k=stageKey; if(!GROWTH.win[k]) return; grow.tier[k]=tierOf(k)%tierOpen(k)+1; growSave(); }

// ---------- 戰鬥獎勵（每場只發一次） ----------
function growReward(win){
  if(state.rewarded) return; state.rewarded=true;
  const k=stageKey, t=tierOf(k); let n;
  if(isEndless()) n=Math.min(GROWTH.endlessCap,state.score*GROWTH.endlessRate);
  else{ const full=GROWTH.win[k]*(1+GROWTH.tierGain*(t-1)); n=win?full:full*.5*state.wave/WAVES.length; }   // 沒打贏：依清掉的波數給一部分
  const R=STAGES[k].reward&&STAGES[k].reward(win); if(R) n=R.n;   // 征途、迷宮自己算獎勵
  n=Math.round(n)||0; grow.dust+=n; state.reward={n,tier:t,unlock:0,extra:R&&R.extra||''};
  if(win&&GROWTH.win[k]&&t===tierOpen(k)&&t<GROWTH.maxTier){ grow.open[k]=grow.tier[k]=state.reward.unlock=t+1; }
  growSave();
}
const growRewardHtml=()=>{ const r=state.reward; return r?`<div class="reward">獲得星塵 <b>+${r.n.toLocaleString()}</b><span>目前 ${grow.dust.toLocaleString()}</span>${r.unlock?`<em>解鎖難度 ${r.unlock}</em>`:''}</div>${r.extra}`:''; };
growSave();   // 把禮物記下來，重新整理不會再領

;
'use strict';
// ====================== 專屬武器：誰都能裝，每把有自己的觸發機制 ======================
// WEAPONS[id]（id＝原主人）：
//   n 名稱　m 主屬性　s 加成　r 共鳴加成（只有原主人裝備時才有）　fx 機制名稱　t(p) 說明
//   觸發時機（c＝裝備者，p＝機制強度，q＝本場累計，後面是事件內容）：
//   start 進場／turn 回合開始／end 回合結束／cast 自己施放(sk,isUlt)／acast 任一隊友施放(src,sk,isUlt)／hit 自己造成傷害(tgt,info)／ahit 任一隊友造成傷害(src,tgt,info)
//   chase 任一隊友追擊／hurt 自己被攻擊(foe,dmg)／ahurt 任一隊友被攻擊(victim,foe)／lost 自己失去生命／debuff 敵人獲得負面狀態(e)
//   dyn(c,p,q) 隨狀態變動的加成　vs(c,p,tgt) 對特定敵人的增傷
// 武器造成的傷害都標成「附加」，hit／ahit 不會再吃到，不會無限連鎖。
const wpPct=x=>+(x*100).toFixed(1)+'%', wpInt=x=>Math.max(1,Math.round(x));
// 每回合最多 n 次
const wpLim=(c,k,n=1)=>{ c.wt=c.wt||{}; if((c.wt[k]||0)>=n) return false; c.wt[k]=(c.wt[k]||0)+1; return true; };
const wpSay=(c,txt)=>{ const W=WEAPONS[c.weapon]; floatText(c,W.fx,'info'); log(`⚔ ${c.name}【${W.n}・${W.fx}】${txt||''}`); };
const wpHit=(c,t,m,o={})=>{ if(c.alive&&t&&t.alive) return dealDamage(c,t,m,{extra:true,label:WEAPONS[c.weapon].fx,...o}); };
const wpAll=(c,m,o)=>E().forEach(e=>wpHit(c,e,m,o));
// 疊加型的增益：數值直接改寫，不會被當成重複的 buff 忽略
const wpStack=(u,key,name,turns,mods)=>{ const b=u.buffs.find(x=>x.key===key); if(b){ b.mods=mods; b.turns=Math.max(b.turns,turns); } else addBuff(u,{key,name,turns,good:true,mods}); };
const wpDebuffs=e=>debuffKinds(e);

const WEAPONS={
  marugu:{n:'落花長槍',m:'atk',s:'skillDmg',r:'critDmg',fx:'滿膛',t:p=>`每回合第一次施放攻擊技能或大招後，補上一槍：攻擊×${wpPct(.9*p)}，並驅散目標 1 個增益。`,
    cast(c,p,q,sk){ const t=T(); if(!t||!sk.attack||!wpLim(c,'a')) return; wpSay(c,'補上一槍'); dispel(t,1); wpHit(c,t,.9*p); }},
  wenfu:{n:'血紅酒杯',m:'hp',s:'ultDmg',r:'dmgPct',fx:'飲血',t:p=>`自己每失去一次生命（被打或燒血），傷害 +${wpPct(.03*p)}，最多 10 層，整場有效。`,
    lost(c,p,q){ if((q.n||0)<10){ q.n=(q.n||0)+1; if(q.n%5===0) wpSay(c,`${q.n} 層`); } }, dyn:(c,p,q)=>({dmgPct:(q.n||0)*.03*p})},
  baimo:{n:'象牙塔模型',m:'hp',s:'healPct',r:'critRate',fx:'塔影',t:p=>`每回合第一次有隊友被攻擊時，全隊回復 裝備者生命×${wpPct(.07*p)}。`,
    ahurt(c,p){ if(!wpLim(c,'a')) return; wpSay(c,'全隊回復'); aliveAllies().forEach(a=>heal(c,a,c.maxHp*.07*p)); }},
  mors:{n:'技術記憶匣',m:'atk',s:'ultDmg',r:'critRate',fx:'活用',t:p=>`自己每放一次大招，全隊大招傷害 +${wpPct(.05*p)}，最多 5 層，整場有效。`,
    cast(c,p,q,sk,ult){ if(!ult||(q.n||0)>=5) return; q.n=(q.n||0)+1; wpSay(c,`全隊大招傷害 ${q.n} 層`); aliveAllies().forEach(a=>wpStack(a,'wpMors','活用',9999,{ultDmg:q.n*.05*p})); }},
  ussi:{n:'未完的手稿',m:'atk',s:'ultDmg',r:'critDmg',fx:'續寫',t:p=>`放完大招後返還 1 點大招點，並對目標追加 攻擊×${wpPct(p)} 魔法傷害。每回合一次。`,
    cast(c,p,q,sk,ult){ if(!ult||!wpLim(c,'a')) return; wpSay(c,'返還 1 點大招點'); addUlt(c,1); wpHit(c,T(),p,{type:'magic'}); }},
  bard:{n:'命題羽筆',m:'atk',s:'chaseDmg',r:'critRate',fx:'出題',t:p=>`自己每回合第一次造成傷害時，驅散目標 1 個增益，並讓牠防禦 -${wpPct(.18*p)}，持續兩回合。`,
    hit(c,p,q,t){ if(!t.alive||!wpLim(c,'a')) return; wpSay(c,`${t.name} 防禦下降`); dispel(t,1); addBuff(t,{key:'wpBard',name:'考倒',turns:2,good:false,mods:{defPct:-.18*p}}); }},
  morse:{n:'連發左輪',m:'atk',s:'critRate',r:'critDmg',fx:'補槍',t:p=>`任一隊友追擊後，自己跟著補一槍：攻擊×${wpPct(.4*p)}。每回合最多 3 次。`,
    chase(c,p){ if(!wpLim(c,'a',3)) return; wpSay(c); wpHit(c,T(),.4*p); }},
  mary:{n:'解密法典',m:'atk',s:'chaseDmg',r:'critDmg',fx:'破譯',t:p=>`我方每施放 4 次攻擊技能或大招，對敵方全體造成 攻擊×${wpPct(.9*p)} 魔法傷害。`,
    acast(c,p,q,src,sk){ if(!sk.attack) return; q.n=(q.n||0)+1; if(q.n<4) return; q.n=0; wpSay(c,'全體魔法傷害'); wpAll(c,.9*p,{type:'magic'}); }},
  mitalan:{n:'築夢捕網',m:'atk',s:'chaseDmg',r:'skillDmg',fx:'入夢',t:p=>`這回合自己施放過 2 次技能的話，回合結束時追擊一次：攻擊×${wpPct(1.4*p)}。`,
    end(c,p){ if(((c.wt||{}).casts||0)<2||!T()) return; wpSay(c,'追擊'); dealDamage(c,T(),1.4*p,{chase:true,label:'入夢'}); chaseEvent(c); }},
  crow:{n:'驚雷音叉',m:'atk',s:'pen',r:'dmgPct',fx:'落雷',t:p=>`我方每造成 5 次傷害，落下一道雷：攻擊×${wpPct(.65*p)}，並讓目標疊 2 層負荷（每層物理防禦 -0.75%，最多 40 層）。`,
    ahit(c,p,q){ q.n=(q.n||0)+1; if(q.n<5) return; q.n=0; const t=T(); if(!t) return; wpSay(c); t.load=Math.min(40,(t.load||0)+2); wpHit(c,t,.65*p); }},
  marin:{n:'反射雨傘',m:'atk',s:'counterDmg',r:'ultDmg',fx:'回彈',t:p=>`自己被攻擊時反擊攻擊者：攻擊×${wpPct(.8*p)}。每回合最多 2 次。`,
    hurt(c,p,q,foe){ if(!foe.alive||!wpLim(c,'a',2)) return; wpSay(c,'反擊'); wpHit(c,foe,.8*p,{extra:false,counter:true,wp:true}); }},
  lody:{n:'第二刀鋒',m:'atk',s:'counterDmg',r:'critDmg',fx:'蓄勢',t:p=>`自己每被攻擊一次，攻擊與防禦 +${wpPct(.025*p)}，最多 12 層，整場有效。`,
    hurt(c,p,q){ if((q.n||0)<12){ q.n=(q.n||0)+1; if(q.n%4===0) wpSay(c,`${q.n} 層`); } }, dyn:(c,p,q)=>({atkPct:(q.n||0)*.025*p,defPct:(q.n||0)*.025*p})},
  berlina:{n:'三稜鏡',m:'hp',s:'healPct',r:'dr',fx:'折射',t:p=>`隊友被攻擊後生命低於 50% 時，給他 裝備者生命×${wpPct(.16*p)} 的護盾。每回合最多 2 次。`,
    ahurt(c,p,q,v){ if(!v.alive||v.hp>=v.maxHp*.5||!wpLim(c,'a',2)) return; wpSay(c,`保護 ${v.name}`); giveShield(v,c.maxHp*.16*p); }},
  karl:{n:'老樹枝杖',m:'atk',s:'critRate',r:'dmgPct',fx:'紮根',t:p=>`每回合開始在目標身上種下一層根：受到的傷害 +${wpPct(.03*p)}，最多 5 層，整場有效。`,
    turn(c,p){ const t=T(); if(!t) return; t.wpRoot=Math.min(5,(t.wpRoot||0)+1); const b=t.buffs.find(x=>x.key==='wpKarl'); wpSay(c,`${t.name} ${t.wpRoot} 層`);
      if(b) b.mods={dmgTaken:Math.max(b.mods.dmgTaken,t.wpRoot*.03*p)}; else addBuff(t,{key:'wpKarl',name:'紮根',turns:9999,good:false,mods:{dmgTaken:t.wpRoot*.03*p}}); }},
  tephe:{n:'焰刀',m:'atk',s:'dotDmg',r:'skillDmg',fx:'點燃',t:p=>`自己造成傷害時給目標 ${wpInt(2*p)} 層燃燒（每回合最多 3 次）；對燃燒中的敵人傷害 +${wpPct(.1*p)}。`,
    hit(c,p,q,t){ if(t.alive&&wpLim(c,'a',3)) addBurn(t,wpInt(2*p),c); }, vs:(c,p,t)=>t.burn>0?.1*p:0},
  dobalina:{n:'破碎月輪',m:'atk',s:'ultDmg',r:'critDmg',fx:'獻月',t:p=>`放大招後獻出當前 8% 生命，對敵方全體追加 攻擊×${wpPct(1.1*p)}。每回合一次。`,
    cast(c,p,q,sk,ult){ if(!ult||!wpLim(c,'a')) return; wpSay(c,'獻出生命'); burnHp(c,.08); wpAll(c,1.1*p); }},
  semira:{n:'紀錄儀表',m:'atk',s:'critDmg',r:'pen',fx:'蓄能',t:p=>`這回合自己施放技能不到 2 次的話，下回合傷害 +${wpPct(.35*p)}。`,
    end(c,p){ if(((c.wt||{}).casts||0)<2){ wpSay(c,'下回合增傷'); addBuff(c,{key:'wpSemi',name:'蓄能',turns:2,good:true,mods:{dmgPct:.35*p}}); } }},
  sos:{n:'一拳定音',m:'atk',s:'ultDmg',r:'skillDmg',fx:'提氣',t:p=>`身上每有 1 點大招點，傷害 +${wpPct(.04*p)}（最多算 6 點）。進場時大招點 +1。`,
    start(c){ addUlt(c,1); }, dyn:(c,p)=>({dmgPct:Math.min(6,c.ult||0)*.04*p})},
  beryl:{n:'琉光帳簿',m:'atk',s:'chaseDmg',r:'critDmg',fx:'進帳',t:p=>`每回合開始，我方貝利爾額外獲得 ${wpInt(6*p)} 層薪火；隊伍裡沒有貝利爾時，改成自己追擊傷害 +${wpPct(.2*p)}（一回合）。`,
    turn(c,p){ const b=findAlly('beryl'); if(b&&b.alive){ wpSay(c,'薪火'); byGain(b,wpInt(6*p),'琉光帳簿',true); } else addBuff(c,{key:'wpBeryl',name:'進帳',turns:1,good:true,mods:{chaseDmg:.2*p}}); }},
  maxin:{n:'苦花藥匣',m:'atk',s:'ultDmg',r:'critDmg',fx:'苦花',t:p=>`馬克辛專用：每回合開始，若鱗片已達 15 層，額外獲得 1 張苦苦片。`,
    turn(c,p){ if(c.id!=='maxin'||(c.scale||0)<15) return; c.mxBonus=1; wpSay(c,'苦苦片 +1'); }},
  egret:{n:'冬至長翎',m:'atk',s:'dmgPct',r:'critDmg',fx:'拾光',t:p=>`每回合開始為我方注入 ${wpInt(2*p)} 點餘暉；隊伍裡沒有餘暉時，改成自己傷害 +${wpPct(.12*p)}（一回合）。`,
    turn(c,p){ if(glowOn()){ const n=wpInt(2*p); wpSay(c,`餘暉 +${n}`); addGlow(n,c); } else addBuff(c,{key:'wpEgret',name:'拾光',turns:1,good:true,mods:{dmgPct:.12*p}}); }},
  coconette:{n:'保溫可可壺',m:'hp',s:'skillDmg',r:'dmgPct',fx:'保溫',t:p=>`每回合開始為我方獲得 ${wpInt(4*p)} 層薪火；隊伍裡沒有薪火角色時，改成自己技能傷害 +${wpPct(.12*p)}（一回合）。`,
    turn(c,p){ const f=fireChars().find(a=>a.alive); if(f){ wpSay(c,'薪火'); cocoFire(f,wpInt(4*p),'保溫可可壺'); } else addBuff(c,{key:'wpCoco',name:'保溫',turns:1,good:true,mods:{skillDmg:.12*p}}); }},
  clara:{n:'鐘樓音叉',m:'atk',s:'ultDmg',r:'critDmg',fx:'迴響',t:p=>`我方每放一次大招，自己大招傷害 +${wpPct(.03*p)}，最多 10 層（整場）。`,
    acast(c,p,q,src,sk,ult){ if(ult) q.n=Math.min(10,(q.n||0)+1); }, dyn:(c,p,q)=>({ultDmg:(q.n||0)*.03*p})},
  cain:{n:'無月短刃',m:'atk',s:'skillDmg',r:'critDmg',fx:'夜行',t:p=>`每回合開始，自己獲得 ${wpInt(p)} 顆核石；隊伍沒有位移角色時，改成自己傷害 +${wpPct(.12*p)}（一回合）。`,
    turn(c,p){ if(shiftOn()&&!CHARS[c.id].coreUlt){ wpSay(c,'核石'); addCore(c,wpInt(p)); } else addBuff(c,{key:'wpCain',name:'夜行',turns:1,good:true,mods:{dmgPct:.12*p}}); }},
  agnes:{n:'冬湖提燈',m:'atk',s:'dr',r:'dmgPct',fx:'燈影',t:p=>`自己施放技能後，全隊爆擊傷害 +${wpPct(.12*p)}，持續兩回合。`,
    cast(c,p,q,sk,ult){ if(ult) return; teamBuff({key:'wpAgnes',name:'燈影',turns:2,good:true,mods:{critDmg:.12*p}}); }},
  yushuxin:{n:'百草藥杵',m:'hp',s:'healPct',r:'dotDmg',fx:'研磨',t:p=>`自己每回合第一次施放技能後，敵方全體獲得 ${wpInt(1.5*p)} 層中毒，持續兩回合。`,
    cast(c,p,q,sk,ult){ if(ult||!E().length||!wpLim(c,'a')) return; wpSay(c,'全體中毒'); E().forEach(e=>addPoison(e,wpInt(1.5*p),2,c)); }},
  cotton:{n:'織夢紡錘',m:'hp',s:'dmgPct',r:'critDmg',fx:'織網',t:p=>`每回合開始，我方護盾最少的隊友獲得 攻擊×${wpPct(.6*p)} 的護盾。`,
    turn(c,p){ const t=aliveAllies().sort((a,b)=>(a.shield||0)-(b.shield||0))[0]; if(!t) return; wpSay(c,t.name); giveShield(t,stat(c,'atk')*.6*p); }},
  lucis:{n:'女武神之槍',m:'atk',s:'critDmg',r:'pen',fx:'榮光',t:p=>`我方每消耗 3 點能量，自己攻擊力 +${wpPct(.02*p)}，最多 15 層（整場）。`,
    turn(c,p,q){ const n=Math.min(15,Math.floor((state.enUsedAll||0)/3)); if(n>(q.n||0)){ q.n=n; wpSay(c,`${n} 層`); } }, dyn:(c,p,q)=>({atkPct:(q.n||0)*.02*p})},
  arthur:{n:'誓約之劍',m:'atk',s:'ultDmg',r:'critDmg',fx:'王道',t:p=>`自己放大招時，攻擊力 +${wpPct(.06*p)}，最多疊 5 層（整場）；是亞瑟王時改成每層戰術額外 +${wpPct(.005*p)} 大招傷害。`,
    cast(c,p,q,sk,ult){ if(!ult) return; const b=c.buffs.find(x=>x.key==='wpArthur'); const n=Math.min(5,(b?b.n:0)+1);
      if(b){ b.n=n; b.mods={atkPct:.06*p*n}; } else addBuff(c,{key:'wpArthur',name:'王道',turns:9999,good:true,n,mods:{atkPct:.06*p*n}}); wpSay(c,`攻擊 +${Math.round(6*p*n)}%`); },
    dyn:(c,p)=>c.id==='arthur'?{ultDmg:(c.tactic||0)*.005*p}:{}},
  balloon:{n:'甜心彩帶',m:'atk',s:'dmgPct',r:'critDmg',fx:'打氣',t:p=>`每回合開始，攻擊力最高的隊友爆擊傷害 +${wpPct(.25*p)}（一回合）；是魔法傷害角色時再 ×2。`,
    turn(c,p){ const t=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]; if(!t) return; wpSay(c,'打氣'); addBuff(t,{key:'wpBalloon',name:'打氣',turns:1,good:true,mods:{critDmg:.25*p*(typeof balIsMagic==='function'&&balIsMagic(t.id)?2:1)}}); }},
  pearl:{n:'剝削者之斧',m:'atk',s:'ultDmg',r:'dotDmg',fx:'血火',t:p=>`自己放大招時，敵方全體獲得 ${wpInt(5*p)} 層燃燒；目標燃燒滿 10 層時，自己對牠傷害 +${wpPct(.15*p)}。`,
    cast(c,p,q,sk,ult){ if(!ult) return; wpSay(c,'全體燃燒'); E().forEach(e=>addBurn(e,wpInt(5*p),c)); }, vs:(c,p,t)=>(t.burn||0)>=10?.15*p:0},
  napo:{n:'波波鴿笛',m:'hp',s:'dr',r:'healPct',fx:'奉還',t:p=>`自己被攻擊時，把受到傷害的 ${wpPct(.5*p)} 反彈回去（無視防禦）。`,
    hurt(c,p,q,foe,dmg){ if(dmg>0&&foe.alive) rawDamage(c,foe,dmg*.5*p,'奉還'); }},
  disco:{n:'水晶燈球',m:'atk',s:'skillDmg',r:'critRate',fx:'聚光',t:p=>`每回合開始照亮自己和一名隨機隊友：技能傷害 +${wpPct(.22*p)}，持續一回合。`,
    turn(c,p){ const o=aliveAllies().filter(a=>a!==c), a=o.length&&pick(o); wpSay(c,a?`照亮 ${a.name}`:''); [c,a].forEach(u=>u&&addBuff(u,{key:'wpDisco',name:'聚光',turns:1,good:true,mods:{skillDmg:.22*p}})); }},
  leno:{n:'地核鑽機',m:'atk',s:'dmgPct',r:'critDmg',fx:'鑽探',t:p=>`每回合第一次施放攻擊技能或大招後，對目標補上一鑽：攻擊×${wpPct(.8*p)} 魔法傷害，並注入 ${wpInt(3*p)} 點力場。`,
    cast(c,p,q,sk){ const t=T(); if(!t||!sk.attack||!wpLim(c,'a')) return; wpSay(c,'補上一鑽'); wpHit(c,t,.8*p,{type:'magic'}); addField(wpInt(3*p)); }},
  raykon:{n:'磁電瓶',m:'atk',s:'dmgPct',r:'critDmg',fx:'餘電',t:p=>`每回合結束時，若本回合發動過磁爆，獲得 ${wpInt(4*p)} 點電荷。`,
    end(c,p){ if(c.id!=='raykon'||c.rkFired!==state.turn) return; wpSay(c,`電荷 +${wpInt(4*p)}`); rkStore(c,wpInt(4*p)); }},
  jupiter:{n:'沼心木杖',m:'atk',s:'dotDmg',r:'critRate',fx:'淤積',t:p=>`敵人身上的中毒每結算一次，自己造成的燃燒／中毒傷害 +${wpPct(.02*p)}，最多 8 層（整場）。`,
    dyn:(c,p,q)=>({dotDmg:(q.n||0)*.02*p})},   // 層數在 wpPoison() 累積
  fangh:{n:'催化燒瓶',m:'atk',s:'dotDmg',r:'pen',fx:'滲透',t:p=>`全隊攻擊力 +${wpPct(.08*p)}。自己造成傷害時給目標 2 層中毒，持續兩回合，每回合對同一個敵人只觸發一次。`,
    turn(c,p){ teamBuff({key:'wpFangh',name:'滲透',turns:1,good:true,mods:{atkPct:.08*p}}); },
    hit(c,p,q,t){ if(t.alive&&wpLim(c,'fh'+t.uid)) addPoison(t,2,2,c); }},
  fur:{n:'金幣天秤',m:'def',s:'dmgPct',r:'dr',fx:'分紅',t:p=>`每回合開始，全隊獲得 裝備者防禦×${wpPct(.9*p)} 的護盾。`,
    turn(c,p){ const n=stat(c,'def')*.9*p; wpSay(c,'全隊護盾'); aliveAllies().forEach(a=>{ if(a.shield<n*4) giveShield(a,n); }); }},
  lindsay:{n:'蔓延孢囊',m:'atk',s:'dotDmg',r:'pen',fx:'孢子',t:p=>`每回合開始，敵方全體獲得 ${wpInt(1.5*p)} 層中毒（一回合）；對中毒的敵人傷害 +${wpPct(.1*p)}。`,
    turn(c,p){ wpSay(c,'全體中毒'); E().forEach(e=>addPoison(e,wpInt(1.5*p),1,c)); }, vs:(c,p,t)=>poisonN(t)>0?.1*p:0},
  gauss:{n:'誓言指環',m:'atk',s:'chaseDmg',r:'critRate',fx:'相隨',t:p=>`隊伍裡第一名隊友（不含自己）施放技能後，自己追擊一次：攻擊×${wpPct(.7*p)} 魔法傷害。每回合一次。`,
    acast(c,p,q,src){ if(src!==allies.find(a=>a!==c)||!T()||!wpLim(c,'a')) return; wpSay(c,`跟隨 ${src.name}`); dealDamage(c,T(),.7*p,{type:'magic',chase:true,label:'相隨'}); chaseEvent(c); }},
  michiko:{n:'燈下花傘',m:'atk',s:'skillDmg',r:'critDmg',fx:'成雙',t:p=>`同一回合把兩個技能各放過一次，大招點 +1，且傷害 +${wpPct(.18*p)}，持續到下回合結束。`,
    cast(c,p,q,sk,ult){ if(ult) return; const s=c.wt.kinds=c.wt.kinds||new Set(); s.add(sk.name); if(s.size<2||!wpLim(c,'a')) return; wpSay(c,'大招點 +1'); addUlt(c,1); addBuff(c,{key:'wpMichi',name:'成雙',turns:2,good:true,mods:{dmgPct:.18*p}}); }},
  flower:{n:'混亂收音機',m:'atk',s:'dmgPct',r:'pen',fx:'雜訊',t:p=>`自己每回合第一次造成傷害時，隨機賦予目標一種負面狀態；目標每有一種負面狀態，自己對牠傷害 +${wpPct(.04*p)}（最多 5 種）。`,
    hit(c,p,q,t){ if(t.alive&&wpLim(c,'a')){ wpSay(c); chaosApply(c,t,1); } }, vs:(c,p,t)=>Math.min(5,wpDebuffs(t))*.04*p},
  mandy:{n:'千兆觸鏡',m:'atk',s:'skillDmg',r:'dmgPct',fx:'門檻',t:p=>`敵人生命首次低於 75%／50%／25% 時，各對牠追加一次 攻擊×${wpPct(1.1*p)} 魔法傷害。`,
    ahit(c,p,q,src,t){ if(!t.alive) return; const g=t.hp/t.maxHp, n=g<.25?3:g<.5?2:g<.75?1:0; t.wpGate=t.wpGate||0; if(n<=t.wpGate) return; const k=n-t.wpGate; t.wpGate=n; wpSay(c,`${t.name} 跌破門檻`); for(let i=0;i<k;i++) wpHit(c,t,1.1*p,{type:'magic'}); }},
  limobai:{n:'舞龍長棍',m:'atk',s:'chaseDmg',r:'pen',fx:'趁亂',t:p=>`我方每賦予敵人 4 次負面狀態，追加一擊 攻擊×${wpPct(.9*p)}，自己穿透 +${wpPct(.02*p)}（最多 5 層，整場有效）。`,
    debuff(c,p,q){ q.n=(q.n||0)+1; if(q.n<4) return; q.n=0; q.k=Math.min(5,(q.k||0)+1); wpSay(c,`穿透 ${q.k} 層`); wpHit(c,T(),.9*p); }, dyn:(c,p,q)=>({pen:(q.k||0)*.02*p})},
  mibai:{n:'混色調色盤',m:'atk',s:'critRate',r:'critDmg',fx:'靈感',t:p=>`我方每施放 ${wpInt(17-5*p)} 次技能或大招，下回合行動格 +1。`,
    acast(c,p,q){ q.n=(q.n||0)+1; }, turn(c,p,q){ const k=wpInt(17-5*p); if((q.n||0)<k) return; q.n-=k; state.ap++; state.turnAP=state.ap; wpSay(c,'行動格 +1'); }},
  lolita:{n:'陰陽鬼牌',m:'hp',s:'healPct',r:'ultDmg',fx:'還魂',t:p=>`自己受到致命傷時不會倒下，回復到 ${wpPct(Math.min(.9,.4*p))} 生命。每場一次。`,
    save(c,p,q){ if(q.used) return 0; q.used=true; return Math.min(.9,.4*p); }},
  samik:{n:'再現留聲機',m:'atk',s:'ultDmg',r:'critRate',fx:'回放',t:p=>`自己每放 2 次大招，回放一次：對敵方全體造成 攻擊×${wpPct(1.5*p)}。`,
    cast(c,p,q,sk,ult){ if(!ult) return; q.n=(q.n||0)+1; if(q.n<2) return; q.n=0; wpSay(c,'全體傷害'); wpAll(c,1.5*p); }},
  mick:{n:'償還彈匣',m:'hp',s:'critDmg',r:'healPct',fx:'背水',t:p=>`自己生命低於 60% 時，傷害 +${wpPct(.22*p)}，且每次施放技能回復最大生命×${wpPct(.06*p)}。`,
    cast(c,p){ if(c.hp<c.maxHp*.6){ wpSay(c); heal(c,c,c.maxHp*.06*p); } }, dyn:(c,p)=>({dmgPct:c.hp<c.maxHp*.6?.22*p:0})},
  melanie:{n:'審裁光弓',m:'atk',s:'critRate',r:'critDmg',fx:'光矢',t:p=>`我方每施放一次技能或大招存一支光矢（最多 6 支），回合結束時全部射出，每支 攻擊×${wpPct(.22*p)}，隨機目標。`,
    acast(c,p,q){ q.n=Math.min(6,(q.n||0)+1); }, end(c,p,q){ const n=q.n||0; q.n=0; if(!n||!E().length) return; wpSay(c,`${n} 支`); for(let i=0;i<n&&E().length;i++) wpHit(c,pick(E()),.22*p); }},
  sarah:{n:'救護紅刀',m:'hp',s:'healPct',r:'dotDmg',fx:'急救',t:p=>`每回合開始，清掉全隊的負面狀態，並為生命比例最低的隊友回復 裝備者生命×${wpPct(.16*p)}。`,
    turn(c,p){ const t=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0], bad=aliveAllies().some(a=>a.buffs.some(b=>!b.good)); if(!bad&&t.hp>=t.maxHp) return; wpSay(c); purify(); if(t.hp<t.maxHp) heal(c,t,c.maxHp*.16*p); }},
  stone:{n:'地基巨錘',m:'atk',s:'counterDmg',r:'critDmg',fx:'夯實',t:p=>`敵方每攻擊一次疊一層地基（最多 10 層），回合結束時全部消耗，對敵方全體反擊，每層 攻擊×${wpPct(.09*p)}。`,
    ahurt(c,p,q){ q.n=Math.min(10,(q.n||0)+1); }, end(c,p,q){ const n=q.n||0; q.n=0; if(!n||!E().length) return; wpSay(c,`${n} 層`); E().forEach(e=>wpHit(c,e,n*.09*p,{extra:false,counter:true,wp:true})); }},
  horace:{n:'灌鉛骰子',m:'atk',s:'critRate',r:'dmgPct',fx:'第三擲',t:p=>`自己每第 3 次造成傷害，追加一擊 攻擊×${wpPct(.55*p)} 真實傷害（無視防禦）。`,
    hit(c,p,q,t){ q.n=(q.n||0)+1; if(q.n%3||!t.alive) return; wpSay(c); wpHit(c,t,.55*p,{trueDmg:true}); }},
  duming:{n:'渡河船槳',m:'atk',s:'ultDmg',r:'critDmg',fx:'餘波',t:p=>`任一隊友放大招後，全隊攻擊 +${wpPct(.09*p)}，持續兩回合。`,
    acast(c,p,q,src,sk,ult){ if(!ult) return; wpSay(c,'全隊攻擊提升'); teamBuff({key:'wpDuming',name:'餘波',turns:2,good:true,mods:{atkPct:.09*p}}); }},
  hollow:{n:'分裂腦模',m:'atk',s:'dmgPct',r:'critDmg',fx:'分裂',t:p=>`自己每回合第一次施放攻擊技能或大招後，把其中最高一次傷害的 ${wpPct(.35*p)} 複製給隨機敵人（無視防禦）。`,
    hit(c,p,q,t,info){ q.top=Math.max(q.top||0,info.dmg||0); }, cast(c,p,q){ const d=q.top||0; q.top=0; if(!d||!E().length||!wpLim(c,'a')) return; wpSay(c); rawDamage(c,pick(E()),d*.35*p,'分裂'); }},
  fanny:{n:'重塑水晶瓶',m:'atk',s:'skillDmg',r:'critDmg',fx:'潮汐',t:p=>`奇數回合：自己爆擊傷害 +${wpPct(.35*p)}。偶數回合：全隊攻擊 +${wpPct(.1*p)}。`,
    turn(c,p){ if(state.turn%2){ wpSay(c,'爆擊傷害提升'); addBuff(c,{key:'wpFanA',name:'漲潮',turns:1,good:true,mods:{critDmg:.35*p}}); } else{ wpSay(c,'全隊攻擊提升'); teamBuff({key:'wpFanB',name:'退潮',turns:1,good:true,mods:{atkPct:.1*p}}); } }},
  belle:{n:'招財寶石匣',m:'atk',s:'chaseDmg',r:'healPct',fx:'進帳',t:p=>`任一隊友追擊後，全隊回復 裝備者攻擊×${wpPct(.18*p)}。每回合最多 3 次。`,
    chase(c,p){ if(!wpLim(c,'a',3)) return; wpSay(c,'全隊回復'); aliveAllies().forEach(a=>heal(c,a,stat(c,'atk')*.18*p)); }},
  haina:{n:'命運骰盅',m:'atk',s:'ultDmg',r:'critDmg',fx:'轉運',t:p=>`每回合開始，隨機一名隊友（含自己）攻擊 +${wpPct(.3*p)}，持續一回合。`,
    turn(c,p){ const a=pick(aliveAllies()); wpSay(c,a.name); addBuff(a,{key:'wpHaina',name:'轉運',turns:1,good:true,mods:{atkPct:.3*p}}); }},
  moss:{n:'老式電報機',m:'atk',s:'healPct',r:'dmgPct',fx:'電報',t:p=>`自己施放技能後，為生命比例最低的隊友回復 攻擊×${wpPct(.5*p)} 生命。每回合最多 2 次。`,
    cast(c,p,q,sk,ult){ const t=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; if(ult||t.hp>=t.maxHp||!wpLim(c,'a',2)) return; wpSay(c,t.name); heal(c,t,stat(c,'atk')*.5*p); }},
  jasmine:{n:'雷紋花簪',m:'atk',s:'skillDmg',r:'critDmg',fx:'電光',t:p=>`自己每回合第 2 次施放技能或大招後，對隨機敵人追加 攻擊×${wpPct(p)}。`,
    cast(c,p){ if(c.wt.casts!==2||!wpLim(c,'a')) return; wpSay(c); wpHit(c,pick(E()),p); }},
};

// ---------- 接到戰鬥 ----------
// 機制強度：1 級 50%、滿級 100%；原主人裝備（共鳴）再 ×1.5
const WP_RESONANCE=1.5;
const wpPower=(id,w,own)=>w?(.5+.5*(w-1)/(GROWTH.maxWp-1))*(own?WP_RESONANCE:1):0;
// 執行裝備者的某個時機；武器 0 級（未取得）沒有效果
function wpRun(c,ev,...args){ const W=c.wp&&WEAPONS[c.weapon]; if(W&&W[ev]&&c.alive){ c.wt=c.wt||{}; W[ev](c,c.wp,c.wq,...args); } }
const wpHas=(c,ev)=>!!(c.wp&&c.alive&&WEAPONS[c.weapon][ev]);
// core.js 的 hook() 會轉進來：把遊戲事件對應到武器時機
function wpHook(name,c,a){
  if(!c.wp) return; const go=(ev,...x)=>{ if(WEAPONS[c.weapon][ev]) react(()=>{ if(E().length) wpRun(c,ev,...x); }); };
  switch(name){
    case 'onCast': if(a[0]===c){ if(!a[2]){ c.wt=c.wt||{}; c.wt.casts=(c.wt.casts||0)+1; } go('cast',a[1],a[2]); } go('acast',a[0],a[1],a[2]); break;
    case 'onDamage': if(a[2].extra||a[2].dot||a[2].wp) break; if(a[0]===c) go('hit',a[1],a[2]); go('ahit',a[0],a[1],a[2]); break;
    case 'onChase': go('chase',a[0]); break;
    case 'onAttacked': if(a[0]===c) go('hurt',a[1],a[3]); go('ahurt',a[0],a[1]); break;
    case 'onDebuff': go('debuff',a[0]); break;
  }
}
const wpPoison=()=>aliveAllies().forEach(a=>{ if(a.wp&&a.weapon==='jupiter') a.wq.n=Math.min(8,(a.wq.n||0)+1); });   // 沼心木杖：一次完整的中毒結算
const wpDyn=(u,k)=>{ const f=WEAPONS[u.weapon].dyn; return f&&f(u,u.wp,u.wq)[k]||0; };
const wpVs=(c,t)=>{ const f=c.wp&&WEAPONS[c.weapon].vs; return f?f(c,c.wp,t):0; };
// 致命傷保命（陰陽鬼牌）
function wpSave(t){ const W=t.wp&&WEAPONS[t.weapon]; if(!W||!W.save) return false; const k=W.save(t,t.wp,t.wq); if(!k) return false;
  t.alive=true; t.hp=Math.max(1,Math.round(t.maxHp*k)); wpSay(t,'擋下致命傷'); return true; }

CHAR_ORDER.forEach(id=>{ const W=WEAPONS[id]; if(!W||!WP_MAIN[W.m]||!WP_FX[W.s]||!WP_FX[W.r]) console.error(`專武資料有誤：${id}`); });

;
'use strict';
// ====================== 怪異調查：打不死的 BOSS（六個案件，第六個是群怪），累積積分，積分越高越難 ======================
// BOSS 的血條＝「到下一級威脅」的進度：打空就升一級並補滿，溢出的傷害會算進下一條。
// 積分＝對 BOSS 造成的傷害；威脅等級只由積分決定。打滿 ENDLESS.turns 回合、全隊倒下或按「結算」時結束。
const ENDLESS={
  turns:25,                                                    // 回合上限：第 25 回合敵方行動後自動結算
  atkUp:1.03,
  bar:lv=>Math.round((3000+1200*(lv-1))*NUMK*edCur().bar),          // 第 lv 級的血條長度
  atk:lv=>Math.round(210*NUMK*Math.pow(ENDLESS.atkUp,lv-1)*edCur().atk),     // 攻擊每級 ×atkUp（複利）
  def:lv=>Math.round((90+6*(lv-1))*NUMK*edCur().def),
  traits:[                                   // 到達該等級時獲得，永久、不可驅散（Lv.15 的名字依案件不同）
    {lv:3, key:'edTri',  name:'三連噬', desc:'普通攻擊多打 1 人'},
    {lv:6, key:'edFree', name:'不受控', desc:'免疫控制'},
    {lv:12,key:'edTwice',name:'雙重行動', desc:'每回合行動 2 次'},
    {lv:15,key:'edTide', name:'狂化',   desc:'大招傷害 +50%'},
  ],
};
// ---------- 怪異調查：六個案件，各一隻打不死的 BOSS ----------
// mobs：群怪案件的隨從。會被打倒，下回合開始補滿；打牠們的傷害也算積分並推進威脅（edMobHit）
// hit：普攻打幾人；act(e,ult,k)：k＝大招倍率（有 Lv.15 狂化時 ×1.5）
const ED_HIT=(e,n,k,deb)=>aliveAllies().sort(()=>Math.random()-.5).slice(0,n+(endlessHas(e,'edTri')?1:0)).forEach(a=>enemyHit(e,a,k,deb));
const ED_CASES=[
  { id:'eternal', no:'檔案 01', name:'不滅吞月者', title:'吞月之夜', ult:'永夜潮汐', s:'全體', bar:1, atk:1, def:1, tide:'深潮', hit:2,
    intro:'會吞掉月亮的深淵巨獸。大招讓全隊之後兩回合受到的傷害 +20%。',
    act(e,ult,k){ if(ult){ say('「永夜潮汐！全體挨打，接下來兩回合受到的傷害還會變高。」'); aliveAllies().forEach(a=>enemyHit(e,a,1.1*k,{key:'abyssMark',name:'永夜',turns:2,good:false,mods:{dmgTaken:.2}})); } else ED_HIT(e,2,1); } },
  { id:'edPuppet', no:'檔案 02', name:'無面人偶師', title:'午夜人偶劇場', ult:'斷線', s:'全體・驅散', bar:1.1, atk:.95, def:1, tide:'傀儡劇場', hit:1,
    intro:'沒有臉的操偶師。普攻用絲線專挑攻擊力最高的人重擊；大招打全體並驅散每人兩個增益。',
    act(e,ult,k){ if(ult){ say('「斷線！全體挨打，身上的增益被扯掉兩個。」'); aliveAllies().forEach(a=>{ enemyHit(e,a,.95*k); if(a.alive) dispel(a,2); }); }
      else { const ts=aliveAllies().sort((a,b)=>stat(b,'atk')-stat(a,'atk')).slice(0,endlessHas(e,'edTri')?2:1); ts.forEach(a=>enemyHit(e,a,1.6)); } } },
  { id:'edRain', no:'檔案 03', name:'紅傘的雨女', title:'雨夜的紅傘', ult:'豪雨', s:'全體・護盾', bar:.9, atk:.9, def:.9, tide:'百年梅雨', hit:2,
    intro:'雨夜站在路口的紅傘女人。普攻讓目標「濕冷」（受到傷害 +10%，三回合）；大招打全體並替自己撐起血條 15% 的雨幕護盾（護盾吸收的傷害不算積分）。',
    act(e,ult,k){ if(ult){ say('「豪雨！全體挨打，牠撐起了雨幕護盾。」'); aliveAllies().forEach(a=>enemyHit(e,a,1*k)); { const s=Math.round(e.maxHp*.15); e.shield=(e.shield||0)+s; floatText(e,'🛡'+s,'info'); } }
      else ED_HIT(e,2,.85,{key:'edWet',name:'濕冷',turns:3,good:false,mods:{dmgTaken:.1}}); } },
  { id:'edClock', no:'檔案 04', name:'鐘樓的倒數者', title:'停不下的鐘', ult:'零時', s:'全體・越來越痛', bar:1, atk:.9, def:1.1, tide:'永劫回歸', hit:2, emax:4,
    intro:'住在廢棄鐘樓裡的指針怪物。大招比較慢（4 格能量），但每放一次「零時」，之後的零時傷害就 +25%。',
    act(e,ult,k){ if(ult){ e.edZero=(e.edZero||0)+1; say(`「零時！第 ${e.edZero} 次報時，傷害一次比一次高。」`); aliveAllies().forEach(a=>enemyHit(e,a,(1.1+.25*(e.edZero-1))*k)); }
      else ED_HIT(e,2,.95); } },
  { id:'edMirror', no:'檔案 05', name:'鏡中的另一個你', title:'不要看鏡子', ult:'鏡像反轉', s:'全體・減傷', bar:1.2, atk:1, def:.9, tide:'鏡界侵蝕', hit:2,
    intro:'從鏡子裡爬出來、長得跟你一樣的東西。普攻專打攻擊力最高的兩人；大招打全體，並讓自己下一回合受到的傷害 -40%。',
    act(e,ult,k){ if(ult){ say('「鏡像反轉！全體挨打，牠下一回合受到的傷害大減。」'); aliveAllies().forEach(a=>enemyHit(e,a,1.05*k)); addBuff(e,{key:'edMirror',name:'鏡像反轉',turns:2,good:true,mods:{dmgTaken:-.4}}); }
      else aliveAllies().sort((a,b)=>stat(b,'atk')-stat(a,'atk')).slice(0,endlessHas(e,'edTri')?3:2).forEach(a=>enemyHit(e,a,1)); } },
  { id:'edPack', no:'檔案 06', name:'夜行之主', title:'百鬼夜行', ult:'夜行令', s:'全體・隨從越多越痛', bar:2.2, atk:.8, def:.9, tide:'永夜行軍', hit:1, art:'eclipseking', size:3.1, rank:3,
    mobs:['emberwolf','lantern','coral'],
    intro:'群怪環境。打不死的首領帶著三隻隨從：隨從打得倒，但每次輪到你行動前都會補滿；打隨從的傷害也算積分。同一回合清光三隻會「破陣」，首領受到的傷害 +25%，持續到下回合結束。大招「夜行令」打全體，場上每多一隻隨從傷害 +15%。評級門檻是其他案件的三倍。',
    act(e,ult,k){ if(ult){ const n=E().filter(x=>x.edMob).length; say(`「夜行令！場上還有 ${n} 隻隨從，每一隻都讓這招更痛。」`); aliveAllies().forEach(a=>enemyHit(e,a,(.8+.15*n)*k)); } else ED_HIT(e,1,1); } },
];
// 隨從的數值跟著威脅等級走
const edMobKeys=()=>edCur().mobs||[];
function edMobStats(m,lv){ m.edMob=true; m.maxHp=m.hp=Math.round(ENDLESS.bar(lv)*.25); m.atk=Math.round(ENDLESS.atk(lv)*.45); m.def=Math.round(ENDLESS.def(lv)*.7); return m; }
function edRespawn(){   // 我方回合開始、以及輪到玩家排行動時：補滿倒下的隨從（開場被動清光也還有怪可打）
  if(!isEndless()||!edMobKeys().length) return; const b=enemies[0]; let n=0; state.edBroke=false;
  enemies.forEach((m,i)=>{ if(m.edMob&&!m.alive){ enemies[i]=edMobStats(makeFoe(edMobKeys()[i-1],i,'t'+state.turn+state.phase),b.level); n++; } });
  if(n) log(`🌘 ${b.name}：${n} 隻隨從重新加入夜行（威脅 Lv.${b.level}）`,'en');
}
function edMobHit(m,n){   // 隨從受到的傷害：扣牠的血，同時計入積分
  m.hp=Math.max(0,m.hp-n); const b=enemies[0]; endlessHit(b,n);
  if(!state.edBroke&&enemies.every(x=>!x.edMob||x.hp<=0)){ state.edBroke=true;
    addBuff(b,{key:'edBroke',name:'破陣',turns:2,good:false,dispellable:false,mods:{dmgTaken:.25}}); floatText(b,'破陣','info'); log(`⚔ 三隻隨從全滅【破陣】：${b.name} 受到的傷害 +25%，持續到下回合結束`); }
}
let edCase=0; try{ edCase=Math.max(0,Math.min(ED_CASES.length-1,+localStorage.getItem('w3022.edCase')||0)); }catch(err){}
const edCur=()=>ED_CASES[edCase]||ED_CASES[0];
function edSetCase(i){ edCase=(i+ED_CASES.length)%ED_CASES.length; try{ localStorage.setItem('w3022.edCase',edCase); }catch(err){}
  STAGES.endless.waves=[[edCur().id,...edMobKeys()]]; STAGES.endless.name='怪異調查・'+edCur().name; if(stageKey==='endless') setStage('endless'); }
// 評級：依積分（群怪案件一次打四個，門檻 ×3）
const ED_RANKS=[['SSS+',12500000],['SSS',8000000],['SS',5000000],['S',3000000],['A',1500000],['B',500000],['C',0]];
const edRank=(s,i=edCase)=>(ED_RANKS.find(r=>s>=r[1]*(ED_CASES[i].rank||1))||ED_RANKS[ED_RANKS.length-1])[0];
const edBadge=(s,i)=>{ const r=edRank(s,i); return `<span class="edbadge r${r.replace('+','p')}">${r}</span>`; };

const isEndless=()=>stageKey==='endless';
const endlessHas=(e,key)=>!!e.endless&&hasBuff(e,key);
const endlessActs=e=>endlessHas(e,'edTwice')?2:1;
function endlessInit(e){ state.score=0; state.newRecord=false; e.level=1; e.edZero=0; if(edCur().emax) e.emax=edCur().emax; endlessStats(e); e.hp=e.maxHp; state.edBroke=false; enemies.forEach(m=>{ if(m!==e) edMobStats(m,1); }); }
function endlessStats(e){ e.maxHp=ENDLESS.bar(e.level); e.atk=ENDLESS.atk(e.level); e.def=ENDLESS.def(e.level); }
// 取代一般的扣血：加積分、血條打空就升級
function endlessHit(e,n){
  n=Math.round(n); if(!(n>0)) return;
  state.score+=n;
  const from=e.level; let hp=e.hp-n;
  while(hp<=0){ e.level++; hp+=ENDLESS.bar(e.level); }
  e.hp=hp;
  if(e.level===from) return;
  endlessStats(e);
  banner(`威脅 Lv.${e.level}`,'#f87171',true);
  log(`▲ 威脅升到 Lv.${e.level}：${e.name} 攻擊 ${e.atk}、防禦 ${e.def}`,'en');
  ENDLESS.traits.filter(t=>t.lv>from&&t.lv<=e.level).forEach(t0=>{
    const t=t0.key==='edTide'?{...t0,name:edCur().tide}:t0;
    addBuff(e,{key:t.key,name:t.name,turns:9999,good:true,dispellable:false,mods:{}});
    floatText(e,t.name,'info'); log(`${e.name} 獲得【${t.name}】：${t.desc}`,'en'); say(`「威脅 ${e.level} 級！牠學會【${t.name}】了：${t.desc}。」`); });
}
function endlessAct(e){
  const ult=e.energy>=e.emax&&!hasBuff(e,'seal'), C=edCur();
  if(ult){ e.energy=0; log(`${e.name} 釋放大招【${C.ult}】！`,'en'); }
  C.act(e,ult,endlessHas(e,'edTide')?1.5:1);
}

// ---------- 最高紀錄（前 5 名，存在這台裝置） ----------
// 數值 ×5 之前的紀錄換算成新分數，只做一次
try{ if(!localStorage.getItem('w3022.x5')){ ED_CASES.forEach((C,i)=>{ const k=i?'w3022.endless.'+C.id:'w3022.endless', r=JSON.parse(localStorage.getItem(k)||'null'); if(Array.isArray(r)) localStorage.setItem(k,JSON.stringify(r.map(x=>x&&x.score>0?{...x,score:x.score*NUMK}:x))); }); localStorage.setItem('w3022.x5','1'); } }catch(e){}
const edKey=()=>edCase?'w3022.endless.'+edCur().id:'w3022.endless';
function endlessRecords(){ try{ const r=JSON.parse(localStorage.getItem(edKey())||'[]'); return Array.isArray(r)?r.filter(x=>x&&x.score>0):[]; }catch(e){ return []; } }
const endlessBest=()=>(endlessRecords()[0]||{score:0}).score;
function edBest(i){ const o=edCase; edCase=i; const b=endlessBest(); edCase=o; return b; }
function endlessSave(){
  const e=enemies[0], rec={score:state.score,level:e.level,turn:state.turn,team:allies.map(a=>a.id)};
  state.newRecord=rec.score>endlessBest(); state.lastRec=rec;
  if(!rec.score) return;
  try{ localStorage.setItem(edKey(),JSON.stringify([...endlessRecords(),rec].sort((a,b)=>b.score-a.score).slice(0,5))); }catch(err){}
}
function endlessResultHtml(){
  const r=state.lastRec, same=x=>x.score===r.score&&x.turn===r.turn&&x.team.join()===r.team.join();
  return `<div class="edscore"><small>${edCur().no}・${edCur().name}　積分</small>${edBadge(r.score)}<b>${r.score.toLocaleString()}</b>${state.newRecord?'<em>新紀錄！</em>':''}
      <span>威脅 Lv.${r.level}・第 ${r.turn} 回合</span></div>
    <div class="edrank">${endlessRecords().map((x,i)=>`<div class="${same(x)?'me':''}"><i>${i+1}</i>${edBadge(x.score)}<b>${x.score.toLocaleString()}</b><span>Lv.${x.level}・${x.turn} 回合</span>
      <span class="t">${x.team.filter(id=>CHARS[id]).map(id=>CHARS[id].name).join('、')}</span></div>`).join('')}</div>`;
}

// 敵人定義：其餘案件的 BOSS（數值由上面依威脅等級決定）
function edBoot(){ ED_CASES.slice(1).forEach(C=>{ ENEMY_DEFS[C.id]={ name:C.name, maxHp:3000, atk:260, def:90, ai:'endless', boss:true, emax:C.emax||3, noScale:true, endless:true, art:C.art||C.id, ...(C.size?{size:C.size}:{}) }; });
edSetCase(edCase); }   // enemies.js 載入後呼叫

;
'use strict';
// ====================== 敵人 / 波次 ======================
const ENEMY_DEFS = {
  slime:  { name:'潮汐史萊姆', maxHp:1000, atk:200, def:30, ai:'basic', emax:0 },
  knight: { name:'鏽蝕騎士',   maxHp:1600, atk:240, def:70, ai:'guard', emax:3 },
  priest: { name:'深淵祭司',   maxHp:1200, atk:180, def:40, ai:'buffer', emax:0 },
  boss:   { name:'月蝕魔像',   maxHp:9000, atk:330, def:80, ai:'boss', boss:true, emax:4 },
  abyss:  { name:'深淵吞月者', maxHp:60000, atk:300, def:90, ai:'abyss', boss:true, emax:3, noScale:true },
  // 征途／迷宮的敵人。fallback＝還沒有立繪時借用的外型，size＝場上大小
  emberwolf: { name:'燼火狼',   maxHp:1100, atk:190, def:35, ai:'pack', emax:0, fallback:'slime', size:1.8 },
  coral:     { name:'珊瑚守衛', maxHp:2000, atk:170, def:100, ai:'warden', emax:3, fallback:'knight', size:2.1 },
  lantern:   { name:'幽燈幻影', maxHp:1000, atk:200, def:30, ai:'wisp', emax:2, fallback:'priest', size:2.1 },
  forgelord: { name:'熔爐巨像', maxHp:10000, atk:300, def:100, ai:'forge', boss:true, emax:3, fallback:'boss', size:3.1 },
  leviathan: { name:'深海祭龍', maxHp:11000, atk:280, def:80, ai:'tide', boss:true, emax:3, fallback:'abyss', size:3.2 },
  eclipseking:{ name:'月蝕君王', maxHp:16000, atk:320, def:90, ai:'king', boss:true, emax:3, fallback:'boss', size:3.3 },
  eternal:{ name:'不滅吞月者', maxHp:3000, atk:260, def:90, ai:'endless', boss:true, emax:3, noScale:true, endless:true, art:'abyss' },   // 數值由 js/systems/endless.js 依威脅等級決定
};
// 關卡：一般／高難。高難前兩波敵人生命 ×1.6、攻擊 ×1.3，第三波是單體大魔王
const STAGES={
  normal:{ name:'一般', waves:[ ['slime','slime','slime'], ['knight','priest','slime'], ['priest','boss','knight'] ], hp:1, atk:1 },
  hard:  { name:'高難・深淵', waves:[ ['knight','priest','knight'], ['priest','boss','priest'], ['abyss'] ], hp:1.6, atk:1.3 },
  endless:{ name:'怪異調查・積分', waves:[ ['eternal'] ], hp:1, atk:1 },
};
let stageKey='normal';
try{ const k=STAGES[localStorage.getItem('w3022.stage')]; if(k&&!k.hidden) stageKey=localStorage.getItem('w3022.stage'); }catch(e){}
const WAVES=[];
function setStage(k){ stageKey=k; WAVES.length=0; STAGES[k].waves.forEach(w=>WAVES.push(w)); if(!STAGES[k].hidden) try{ localStorage.setItem('w3022.stage',k); }catch(e){} }
edBoot(); setStage(stageKey);
Object.values(ENEMY_DEFS).forEach(d=>{ d.maxHp*=NUMK; d.atk*=NUMK; d.def*=NUMK; });   // 上表寫 ×1 的數字
function makeFoe(k,n,wave){
  const st=STAGES[stageKey], d=ENEMY_DEFS[k], t=tierOf(stageKey), hk=(d.noScale?1:st.hp)*GROWTH.foeHp(t), ak=(d.noScale?1:st.atk)*GROWTH.foeAtk(t);   // t＝難度
    return {...d, maxHp:Math.round(d.maxHp*hk), atk:Math.round(d.atk*ak), key:d.art||(d.fallback&&!hasArt(k)?d.fallback:k), uid:k+n+'w'+wave, hp:Math.round(d.maxHp*hk),
    critRate:.05, critDmg:.5, buffs:[], shield:0, alive:true, isAlly:false, energy:0, load:0,
    burn:0, poison:[], charm:0, stun:false, tree:teamHas('karl')?0:null};
}
function spawnWave(i){
  const st=STAGES[stageKey];
  enemies=WAVES[i].map((k,n)=>makeFoe(k,n,i));
  if(enemies[0].endless) endlessInit(enemies[0]);
  if(st.onWave) st.onWave(i);
  rollIntent(); state.target=0;
}

// ====================== 敵人意圖：我方排程時就看得到下一步 ======================
// 騎士的隨機架盾在我方回合開始前先擲好（e.roll），顯示的和實際會做的一致
function rollIntent(){ enemies.forEach(e=>e.roll=Math.random()); }
const FOE_ULT={guard:['鏽蝕重斬','單體'],boss:['月蝕崩落','全體'],abyss:['永夜潮汐','全體'],endless:['永夜潮汐','全體'],warden:['珊瑚壁壘','護盾'],wisp:['奪燈','全體'],forge:['熔爐爆發','全體'],tide:['深海祭禮','全體'],king:['日蝕斬','重擊']};
function intentOf(e){
  if(!e.alive) return null;
  if(e.stun&&!endlessHas(e,'edFree')) return {k:'stun',t:'無法行動'};
  if(e.emax&&e.energy+1>=e.emax&&!hasBuff(e,'seal')){ const u=e.endless?[edCur().ult,edCur().s]:FOE_ULT[e.ai]||['大招','']; return {k:'ult',t:u[0],s:u[1]}; }
  if(e.ai==='guard'&&e.roll<.4) return {k:'def',t:'架盾'};
  return {k:'atk',t:'攻擊',s:{buffer:'＋增益',abyss:'2 人',tide:'2 人',king:'全體',pack:'2 連擊',endless:`${edCur().hit+(endlessHas(e,'edTri')?1:0)} 人`}[e.ai]||''};
}

;
'use strict';
// ====================== 征途：4 章 24 關，三星評價 ======================
// 關卡用 STAGES.camp 這個隱藏關卡跑，選關時把波次與倍率換成那一關的；星數存在 localStorage『w3022.camp』
const CAMP=[
  { n:'星海遺跡', bg:'ruins', rule:null, nodes:[
    ['墜星碼頭',[['slime','slime']]], ['碎月長廊',[['slime','slime','slime'],['knight','slime']]], ['無聲拱門',[['lantern','slime'],['knight','lantern']]],
    ['守夜人',[['knight','knight'],['lantern','knight','lantern']]], ['祭司的低語',[['priest','slime','slime'],['priest','knight','lantern']]], ['月蝕魔像',[['knight','priest'],['lantern','boss','lantern']]] ] },
  { n:'熔岩礦脈', bg:'ember', rule:{n:'灼熱',t:'我方爆傷 +25%，敵方攻擊 +15%',ally:{critDmg:.25},foe:{atkPct:.15}}, nodes:[
    ['礦脈入口',[['emberwolf','emberwolf']]], ['狼群',[['emberwolf','emberwolf','emberwolf'],['emberwolf','knight','emberwolf']]], ['廢棄熔爐',[['knight','emberwolf'],['priest','emberwolf','knight']]],
    ['黑曜橋',[['lantern','emberwolf','lantern'],['knight','knight','emberwolf']]], ['餘燼祭壇',[['priest','emberwolf','priest'],['emberwolf','emberwolf','emberwolf','emberwolf']]], ['熔爐巨像',[['emberwolf','knight','emberwolf'],['priest','forgelord','emberwolf']]] ] },
  { n:'深海神殿', bg:'abyss', rule:{n:'深壓',t:'我方大招傷害 +30%，敵方防禦 +30%',ally:{ultDmg:.3},foe:{defPct:.3}}, nodes:[
    ['沉沒階梯',[['coral','slime']]], ['珊瑚林',[['coral','slime','slime'],['coral','lantern']]], ['幽燈迴廊',[['lantern','lantern','lantern'],['coral','priest','lantern']]],
    ['潮汐之門',[['coral','coral'],['coral','knight','priest']]], ['祭龍巢穴',[['coral','priest','coral'],['lantern','coral','lantern','slime']]], ['深海祭龍',[['coral','lantern','coral'],['coral','leviathan','priest']]] ] },
  { n:'月蝕王庭', bg:'eclipse', rule:{n:'蝕日',t:'我方攻擊 +20%，敵方每波開始帶 20% 生命的護盾',ally:{atkPct:.2},foeShield:.2}, nodes:[
    ['黑旗大道',[['knight','knight','emberwolf']]], ['處刑台',[['knight','lantern','knight'],['emberwolf','coral','priest']]], ['雙生巨像',[['priest','knight'],['boss','forgelord']]],
    ['沉沒王座',[['coral','lantern','coral'],['coral','leviathan','lantern']]], ['吞月之夜',[['priest','boss','priest'],['abyss']]], ['月蝕君王',[['knight','priest','knight'],['forgelord','leviathan'],['eclipseking']]] ] },
];
const campIdx=(c,i)=>c*6+i, campId=(c,i)=>`${c+1}-${i+1}`;
let campStars={}; try{ const s=JSON.parse(localStorage.getItem('w3022.camp')||'{}'); if(s&&typeof s==='object') campStars=s; }catch(e){}
const starOf=(c,i)=>growInt(campStars[campId(c,i)],0,3);
const campOpen=(c,i)=>campIdx(c,i)===0||(i?starOf(c,i-1):starOf(c-1,5))>0;       // 前一關過了就開
const campTotal=()=>CAMP.reduce((s,_,c)=>s+[0,1,2,3,4,5].reduce((t,i)=>t+starOf(c,i),0),0);
const campTurns=(c,i)=>CAMP[c].nodes[i][1].length*3+(i===5?3:1);               // 第三顆星的回合上限
const campScale=(c,i)=>{ const k=campIdx(c,i); return {hp:+(.8+k*.14).toFixed(2),atk:+(.75+k*.065).toFixed(3)}; };
const campLv=(c,i)=>Math.min(60,1+Math.round(campIdx(c,i)*2.6));               // 建議等級
const campPay=(c,i)=>800+campIdx(c,i)*220;
let campAt=[0,0];

function campSelect(c,i){
  const N=CAMP[c].nodes[i], s=campScale(c,i); campAt=[c,i];
  Object.assign(STAGES.camp,{name:`${campId(c,i)} ${N[0]}`,waves:N[1],hp:s.hp,atk:s.atk,bg:CAMP[c].bg});
  setStage('camp');
}
STAGES.camp={ name:'征途', hidden:true, waves:[['slime']], hp:1, atk:1,
  onStart(){ const r=CAMP[campAt[0]].rule; if(r) allies.forEach(a=>addBuff(a,{key:'rule',name:r.n,turns:9999,good:true,dispellable:false,mods:r.ally})); },
  onWave(){ const r=CAMP[campAt[0]].rule; if(!r) return;
    enemies.forEach(e=>{ if(r.foe) addBuff(e,{key:'rule',name:r.n,turns:9999,good:true,dispellable:false,mods:r.foe}); if(r.foeShield) e.shield=Math.round(e.maxHp*r.foeShield); }); },
  // 星：通關／沒人倒下／回合數內。首次通關雙倍，每顆新的星再給一份
  reward(win){ const [c,i]=campAt, pay=campPay(c,i); if(!win) return {n:pay*.25*state.wave/WAVES.length};
    const got=[true,allies.every(a=>a.alive),state.turn<=campTurns(c,i)], n=got.filter(Boolean).length, old=starOf(c,i), first=!old;
    if(n>old){ campStars[campId(c,i)]=n; try{ localStorage.setItem('w3022.camp',JSON.stringify(campStars)); }catch(e){} }
    return {n:pay+(first?pay*2:0)+Math.max(0,n-old)*500,
      extra:`<div class="starRow">${['通關','無人倒下',`${campTurns(c,i)} 回合內`].map((t,k)=>`<span class="${got[k]?'on':''}"><i>★</i>${t}</span>`).join('')}</div>${first?'<em>首次通關獎勵</em>':''}`}; },
};

;
'use strict';
// ====================== 星軌迷宮：10 層隨機冒險，每戰後三選一祝福 ======================
// 一趟冒險存在 localStorage『w3022.maze』，中途關掉可以接著走；生命會帶到下一層
const MAZE_TOP=10;   // 星軌迷宮的層數；其他迷宮見 MAZES
// r：稀有度 1 藍／2 紫／3 金；mods 直接疊成增益，其餘是特殊效果（見 mazeHas 的使用處）
const BLESS={
  atk:{n:'獵戶之矢',r:1,t:'攻擊 +15%',mods:{atkPct:.15}}, def:{n:'天盾座',r:1,t:'防禦 +25%',mods:{defPct:.25}}, cr:{n:'銳角星',r:1,t:'爆擊率 +12%',mods:{critRate:.12}},
  cd:{n:'超新星',r:1,t:'爆傷 +30%',mods:{critDmg:.3}}, skill:{n:'織女之弦',r:1,t:'技能傷害 +22%',mods:{skillDmg:.22}}, ult:{n:'終章彗星',r:1,t:'大招傷害 +28%',mods:{ultDmg:.28}},
  chase:{n:'雙子追光',r:1,t:'追擊傷害 +40%',mods:{chaseDmg:.4}}, counter:{n:'鏡面星環',r:1,t:'反擊傷害 +40%',mods:{counterDmg:.4}}, dot:{n:'餘燼星雲',r:1,t:'燃燒／中毒傷害 +40%',mods:{dotDmg:.4}},
  heal:{n:'水瓶之淚',r:1,t:'每回合開始全隊回復 5% 生命',regen:.05}, shield:{n:'月暈護壁',r:2,t:'每場戰鬥開始獲得 20% 生命的護盾',shield:.2},
  pen:{n:'破曉之針',r:2,t:'防禦穿透 +18%',mods:{pen:.18}}, dr:{n:'靜默星域',r:2,t:'受到的傷害 -15%',mods:{dr:.15}}, all:{n:'銀河共振',r:2,t:'所有傷害 +20%',mods:{dmgPct:.2}},
  start:{n:'先驅者',r:2,t:'每場戰鬥開始全隊大招點 +2',ult:2}, after:{n:'星塵繃帶',r:2,t:'每次戰鬥勝利回復 15% 生命',after:.15},
  ap:{n:'第六顆星',r:3,t:'每回合行動格 +1',ap:1,max:1}, glass:{n:'燃盡之星',r:3,t:'所有傷害 +45%，受到的傷害 +15%',mods:{dmgPct:.45,dr:-.15}}, trinity:{n:'三位一體',r:3,t:'攻擊 +15%、爆擊率 +10%、爆傷 +25%',mods:{atkPct:.15,critRate:.1,critDmg:.25}},
};
const MZ_DOOR={ fight:['戰鬥','一般敵人，勝利後選一個祝福'], elite:['強敵','敵人更強，勝利後必出紫色以上的祝福'], rest:['星光泉','不戰鬥，全隊回復 40% 生命'], boss:['首領','這一層的守門人'],
  event:['命運之門','不戰鬥，遇到一件隨機事件：寶箱、祭壇、商人……'] };
const MZ_FOES=[['slime','slime','knight'],['emberwolf','emberwolf','slime'],['lantern','knight','lantern'],['coral','slime','slime'],['priest','knight','slime'],['emberwolf','priest','emberwolf'],['coral','lantern','priest'],['knight','knight','priest']];
const MZ_BOSS={5:['forgelord','leviathan','boss'],10:['eclipseking']};
let maze=null; try{ /* m：迷宮代號（舊存檔沒有＝star） */ const m=JSON.parse(localStorage.getItem('w3022.maze')||'null'); if(m&&Array.isArray(m.team)&&m.team.length&&m.team.length<=TEAM_SIZE&&m.team.every(id=>CHARS[id])) maze=m; }catch(e){}
let mazeBest=0; try{ mazeBest=growInt(localStorage.getItem('w3022.mazeBest'),0,MAZE_TOP); }catch(e){}
let mazeBests={}; try{ mazeBests=JSON.parse(localStorage.getItem('w3022.mazeBests')||'{}')||{}; }catch(e){}
function mazeSave(){ try{ maze?localStorage.setItem('w3022.maze',JSON.stringify(maze)):localStorage.removeItem('w3022.maze'); localStorage.setItem('w3022.mazeBest',mazeBest); localStorage.setItem('w3022.mazeBests',JSON.stringify(mazeBests)); }catch(e){} }
// maze：{team,floor,hp:{id:0~1},bless:{key:層數},doors,offer,dust}；offer 有值＝正在選祝福
function mazeNew(m='star'){ maze={m,team:[...picked],floor:1,hp:Object.fromEntries(picked.map(id=>[id,1])),bless:{},curse:{},wins:0,doors:null,offer:null,dust:0}; mazeDoors(); mazeSave(); }
function mazeDoors(){ if(maze.m&&maze.m!=='star') return mzDoors2(); const f=maze.floor;
  maze.doors=MZ_BOSS[f]?[{k:'boss',w:[[pick(MZ_BOSS[f])]]}]
    :[{k:'fight',w:[pick(MZ_FOES)]},...(f>1?[{k:'elite',w:[pick(MZ_FOES),pick(MZ_FOES)]}]:[{k:'fight',w:[pick(MZ_FOES)]}]),...(f%3===0?[{k:'rest'}]:[])]; }
function mazeOffer(elite){ if(maze.m&&maze.m!=='star') return mzOffer2(elite);
  const pool=Object.keys(BLESS).filter(k=>!BLESS[k].x&&(maze.bless[k]||0)<(BLESS[k].max||3)), out=[];
  while(out.length<3&&pool.length){ const x=Math.random(), want=elite?(x<.35?3:2):x<.08?3:x<.35?2:1, c=pool.filter(k=>BLESS[k].r===want&&!out.includes(k));
    const left=pool.filter(k=>!out.includes(k)); if(!left.length) break; out.push(pick(c.length?c:left)); }
  maze.offer=out; }
function mazeTake(k){ if(!maze||!maze.offer||!maze.offer.includes(k)) return; if(k.startsWith('ev:')) return mzEvent(k.slice(3)); maze.bless[k]=(maze.bless[k]||0)+1; maze.offer=null; if(BLESS[k].take&&BLESS[k].take()) return mazeSave(); mazeNext(); }
function mazeNext(){ maze.floor++; mazeDoors(); mazeSave(); }
function mazeHeal(p){ maze.team.forEach(id=>maze.hp[id]=Math.min(1,maze.hp[id]+p)); }
const mazeSum=f=>Object.entries(maze.bless).reduce((s,[k,n])=>s+(BLESS[k]&&BLESS[k][f]||0)*n,0);
const mazeOn=()=>stageKey==='maze'&&!!maze;
const mazeAP=()=>mazeOn()?mazeSum('ap')-(state.turn===1&&maze.curse&&maze.curse.slow?maze.curse.slow:0):0;      // startPlayerTurn 用
function mazeTurn(){ if(mazeOn()) mzTurn2(); const p=mazeOn()?mazeSum('regen'):0; if(p) aliveAllies().forEach(a=>{ const n=Math.min(a.maxHp-a.hp,Math.round(a.maxHp*p)); if(n>0){ a.hp+=n; floatText(a,'+'+n,'heal'); } }); }
// 走進一扇門；回傳 true＝要開戰
function mazeEnter(i){
  const d=maze&&!maze.offer&&maze.doors[i]; if(!d) return false;
  if(d.k==='rest'){ mazeHeal(mzCfg().spring||.4); mazeNext(); return false; }
  if(d.k==='event'){ mzEventOffer(); mazeSave(); return false; }
  const f=maze.floor, s=d.k==='elite'?1.3:1, lv=maze.team.reduce((t,id)=>t+lvOf(id),0)/maze.team.length/GROWTH.maxLv;   // lv：隊伍平均等級 0～1，敵人跟著變強
  const C=mzCfg(), g=mzGrow();
  Object.assign(STAGES.maze,{name:`${C.n} 第 ${f} 層`,waves:d.w,kind:d.k,hp:(.9+f*.3)*s*(.7+lv*1.9)*g.hp,atk:(.75+f*.13)*s*(.85+lv*.9)*g.atk,bg:C.bg?C.bg(f):f<=3?'ruins':f<=5?'ember':f<=8?'abyss':'eclipse'});
  picked=[...maze.team]; setStage('maze'); return true;
}
STAGES.maze={ name:'星軌迷宮', hidden:true, waves:[['slime']], hp:1, atk:1,
  onStart(){ const mods={}; Object.entries(maze.bless).forEach(([k,n])=>Object.entries(BLESS[k].mods||{}).forEach(([m,v])=>mods[m]=(mods[m]||0)+v*n));
    const sh=mazeSum('shield'), u=mazeSum('ult');
    allies.forEach(a=>{ if(Object.keys(mods).length) addBuff(a,{key:'bless',name:'祝福',turns:9999,good:true,dispellable:false,mods});
      a.hp=Math.max(1,Math.round(a.maxHp*(maze.hp[a.id]||1))); if(sh) giveShield(a,a.maxHp*sh); if(u) addUlt(a,u); }); mzStart2(); },
  reward(win){ const f=maze.floor, run=maze, C=mzCfg(), top=C.top, star=run.m==='star', best=v=>{ if(star) mazeBest=Math.max(mazeBest,v); else mazeBests[run.m]=Math.max(mazeBests[run.m]||0,v); };
    if(!win){ best(f-1); maze=null; mazeSave(); return {n:200*f*C.pay,extra:`<em>冒險結束・抵達 ${C.n} 第 ${f} 層</em>`}; }
    run.wins=(run.wins||0)+1;
    allies.forEach(a=>run.hp[a.id]=a.alive?a.hp/a.maxHp:.3); mazeHeal(mazeSum('after'));
    const kind=STAGES.maze.kind, n=Math.round((500+f*250)*(kind==='elite'?1.6:kind==='boss'?2.5:1)*C.pay*(1+mazeSum('greed'))); run.dust+=n; best(f); track('floor',1);
    if(f>=top){ maze=null; mazeSave(); track('clear',1); return {n:n+10000*C.pay,extra:`<em>${C.n} 通關！</em>`}; }
    mazeOffer(kind!=='fight'); mazeSave(); return {n,extra:'<em>選一個祝福，繼續往上</em>'}; },
};

;
'use strict';
// ====================== 更多迷宮：五座更難的肉鴿迷宮＋機制卡牌、詛咒、命運之門 ======================
// 星軌迷宮（star）維持原樣；其他迷宮的設定在 MAZES。maze.m＝目前這趟走的迷宮
// 規則 rule：heat 灼熱／mirror 鏡像／erode 侵蝕／rage 狂怒／chaos 混沌（每層隨機一個詛咒）
const MAZES={
  star:{n:'星軌迷宮',top:10,stars:1,pay:1,hp:1,atk:1,desc:'十層隨機戰鬥，入門用。',rule:null},
  forge:{n:'熔爐深淵',top:12,stars:2,pay:1.4,hp:1.25,atk:1.15,rule:'heat',ruleT:'灼熱：每回合開始，全隊失去 4% 生命',desc:'火焰與熔岩的十二層，越打越燙。',
    foes:[['emberwolf','emberwolf','slime'],['forgelord','emberwolf'],['emberwolf','lantern','emberwolf'],['knight','emberwolf','priest']],boss:{6:['forgelord'],12:['forgelord','boss']},bg:f=>f<=6?'ember':'abyss'},
  mirror:{n:'鏡之迴廊',top:12,stars:3,pay:1.7,hp:1.35,atk:1.2,rule:'mirror',ruleT:'鏡像：我方每次攻擊，敵人反彈 12% 傷害給出手者',desc:'每一刀都會割回自己身上，要會控血。',
    foes:[['knight','knight','priest'],['lantern','coral','lantern'],['priest','priest','knight'],['coral','knight','lantern']],boss:{6:['leviathan'],12:['leviathan','eclipseking']},bg:f=>f<=6?'ruins':'eclipse'},
  void:{n:'虛空之井',top:15,stars:3,pay:2,hp:1.3,atk:1.2,rule:'erode',ruleT:'侵蝕：每往下一層，敵人生命與攻擊再 +6%',desc:'十五層的長途，祝福要疊得夠快。',
    foes:[['abyss','slime','slime'],['coral','abyss'],['priest','abyss','lantern'],['abyss','knight','abyss']],boss:{5:['boss'],10:['abyss','leviathan'],15:['eclipseking','abyss']},bg:f=>f<=5?'abyss':f<=10?'ember':'eclipse'},
  sand:{n:'時之沙漏',top:12,stars:4,pay:2.3,hp:1.45,atk:1.25,rule:'rage',ruleT:'狂怒：敵人每回合攻擊 +10%（可疊），拖越久越危險',desc:'速戰速決，否則會被越來越兇的敵人淹沒。',
    foes:[['knight','emberwolf','knight'],['priest','lantern','emberwolf'],['coral','coral','priest'],['emberwolf','knight','lantern']],boss:{6:['boss','forgelord'],12:['eclipseking']},bg:f=>f<=6?'ruins':'eclipse'},
  throne:{n:'深淵王座',top:20,stars:5,pay:3,hp:1.6,atk:1.35,rule:'chaos',ruleT:'混沌：每一層隨機附加一個詛咒；星光泉只回 20%；祝福四選一',desc:'最終試煉。二十層、隨機詛咒，敵人全面強化。',spring:.2,offer:4,
    foes:[['abyss','knight','priest'],['emberwolf','abyss','lantern'],['coral','priest','abyss'],['forgelord','priest'],['leviathan','slime']],boss:{5:['forgelord','boss'],10:['leviathan','abyss'],15:['eclipseking','forgelord'],20:['eclipseking','leviathan','abyss']},bg:f=>['ruins','ember','abyss','eclipse'][Math.min(3,Math.floor((f-1)/5))]},
};
const MAZE_ORDER=Object.keys(MAZES);
const mzCfg=()=>MAZES[maze&&maze.m]||MAZES.star;
// 詛咒：n 層疊加
const CURSE={
  frail:{n:'脆弱',t:'受到的傷害 +15%'}, slow:{n:'遲緩',t:'每場戰鬥第一回合行動格 -1'}, bleed:{n:'失血',t:'每回合開始失去 3% 生命'},
  fury:{n:'敵人狂暴',t:'敵人傷害 +15%'}, thick:{n:'厚皮',t:'敵人生命 +20%'}, dull:{n:'鈍化',t:'爆擊率 -10%'},
};
const mzCurse=k=>maze&&maze.curse&&maze.curse[k]||0;
// 機制卡牌（x:true＝只在新迷宮出現）；數值型的跟星軌迷宮共用
Object.assign(BLESS,{
  chain:{n:'連鎖星爆',r:2,x:1,t:'擊殺敵人時，對其他敵人造成擊殺者 攻擊×80% 傷害',max:2},
  vamp:{n:'血月契約',r:2,x:1,t:'我方造成傷害的 6% 回復給出手者',max:2},
  exec:{n:'處刑星',r:2,x:1,t:'對生命低於 35% 的敵人傷害 +40%'},
  opener:{n:'先發制人',r:1,x:1,t:'每場戰鬥第 1 回合，所有傷害 +50%'},
  thorns:{n:'荊棘星冠',r:1,x:1,t:'受到攻擊時，反彈 25% 傷害'},
  dice:{n:'命運骰子',r:2,x:1,t:'每回合擲骰：1＝攻擊 -20%；2~5＝攻擊 +20%；6＝攻擊 +70%（一回合）',max:1},
  snow:{n:'雪崩',r:2,x:1,t:'這趟每贏一場，所有傷害再 +3%',max:1},
  crush:{n:'重力井',r:1,x:1,t:'戰鬥開始時，敵人防禦 -30%'},
  phoenix:{n:'鳳凰羽',r:3,x:1,t:'每場戰鬥第一位倒下的隊友，以 40% 生命復活',max:1},
  greed:{n:'貪婪金幣',r:1,x:1,t:'星塵獎勵 +60%，但受到的傷害 +8%',greed:.6},
  sacrifice:{n:'血之獻祭',r:2,x:1,t:'立刻全隊失去 30% 生命，再選一張金色卡牌',max:9,take(){ maze.team.forEach(id=>maze.hp[id]=Math.max(.05,maze.hp[id]-.3)); mzOffer2(true,3); return true; }},
  echo:{n:'回響之星',r:3,x:1,t:'我方每施放一次大招，全隊大招點 +1',max:1},
  combo:{n:'連擊印記',r:2,x:1,t:'每回合每施放一個技能，該回合所有傷害 +6%（疊加）'},
  overkill:{n:'溢傷轉移',r:2,x:1,t:'擊殺時，溢出的傷害轉給隨機一名敵人',max:1},
  coin:{n:'雙面硬幣',r:3,x:1,t:'每次攻擊 50% 傷害 ×2、50% 傷害 ×0.6',max:1},
  seventh:{n:'第七顆星',r:3,x:1,t:'每回合行動格 +1，但受到的傷害 +20%',ap:1,max:1},
  purify:{n:'淨化之光',r:1,x:1,t:'移除一個詛咒，全隊回復 20% 生命',max:9,take(){ mzCleanse(); mazeHeal(.2); return false; }},
});
const mzB=k=>maze&&maze.bless&&maze.bless[k]||0;
function mzCleanse(){ const k=Object.keys(maze.curse||{}).find(k=>maze.curse[k]>0); if(k){ if(--maze.curse[k]<=0) delete maze.curse[k]; toast&&toast(`移除詛咒：${CURSE[k].n}`); } }
function mzAddCurse(k){ k=k||pick(Object.keys(CURSE)); maze.curse=maze.curse||{}; maze.curse[k]=(maze.curse[k]||0)+1; return k; }
// 敵人強化倍率（迷宮基礎×侵蝕×厚皮）
function mzGrow(){ const C=mzCfg(), f=maze.floor, er=C.rule==='erode'?1+.06*(f-1):1;
  return {hp:C.hp*er*(1+.2*mzCurse('thick')),atk:C.atk*er}; }
function mzDoors2(){ const C=mzCfg(), f=maze.floor, P=C.foes||MZ_FOES, late=f>C.top/2;
  if(C.rule==='chaos'&&f>1) toast&&toast(`混沌詛咒：${CURSE[mzAddCurse()].n}`);
  const fight=()=>late?[pick(P),pick(P)]:[pick(P)];
  if(C.boss[f]){ maze.doors=[{k:'boss',w:[...(late?[pick(P)]:[]),C.boss[f]]}]; return; }
  const d=[{k:'fight',w:fight()}, f>1?{k:'elite',w:[pick(P),pick(P),...(late?[pick(P)]:[])]}:{k:'fight',w:fight()}];
  if(f%3===0) d.push({k:'rest'}); else if(Math.random()<.45) d.push({k:'event'});
  maze.doors=d; }
function mzOffer2(elite,force){ const C=mzCfg(), N=C.offer||3, pool=Object.keys(BLESS).filter(k=>(maze.bless[k]||0)<(BLESS[k].max||3)), out=[];
  while(out.length<N){ const left=pool.filter(k=>!out.includes(k)); if(!left.length) break; const x=Math.random();
    const want=force||(elite?(x<.4?3:2):x<.12?3:x<.45?2:1), c=left.filter(k=>BLESS[k].r===want); out.push(pick(c.length?c:left)); }
  maze.offer=out; }
// ---------- 命運之門 ----------
const MZ_EVENT={
  chest:{n:'詛咒寶箱',r:3,t:'獲得一張金色卡牌，但附上一個隨機詛咒',go(){ const k=mzAddCurse(); toast(`詛咒：${CURSE[k].n}`); mzOffer2(true,3); return true; }},
  altar:{n:'鮮血祭壇',r:2,t:'全隊失去 25% 生命，獲得一張紫色以上卡牌',go(){ maze.team.forEach(id=>maze.hp[id]=Math.max(.05,maze.hp[id]-.25)); mzOffer2(true); return true; }},
  spring:{n:'淨化泉',r:1,t:'移除一個詛咒，全隊回復 25% 生命',go(){ mzCleanse(); mazeHeal(.25); }},
  gamble:{n:'賭徒的骰子',r:2,t:'50%：獲得兩張卡牌；50%：附上兩個詛咒',go(){ if(Math.random()<.5){ maze.extra=1; mzOffer2(false); toast('好運！可以連選兩次'); return true; } mzAddCurse(); mzAddCurse(); toast('運氣不好：附上兩個詛咒'); }},
  merchant:{n:'星塵商人',r:1,t:'交出這趟一半的星塵，換一張紫色卡牌',go(){ maze.dust=Math.floor(maze.dust/2); mzOffer2(false,2); return true; }},
  rest:{n:'離開',r:1,t:'什麼都不做，繼續往前',go(){}},
};
function mzEventOffer(){ const ks=Object.keys(MZ_EVENT).filter(k=>k!=='rest').sort(()=>Math.random()-.5).slice(0,2); maze.offer=[...ks,'rest'].map(k=>'ev:'+k); }
function mzEvent(k){ maze.offer=null; const more=MZ_EVENT[k].go(); if(more) return mazeSave(); mazeNext(); }
// 連選兩次（賭徒）
const _mzTake=mazeTake; mazeTake=function(k){ const ex=maze&&maze.extra&&maze.offer&&!k.startsWith('ev:'); _mzTake(k); if(ex&&maze){ maze.extra=0; if(!maze.offer){ maze.floor--; mzOffer2(false); mazeSave(); } } };
// ---------- 戰鬥中的效果 ----------
function mzStart2(){ if(!maze||maze.m==='star') return; state.mzFall=false;
  if(mzB('crush')) E().forEach(e=>addBuff(e,{key:'mzCrush',name:'重力井',turns:9999,good:false,dispellable:false,mods:{defPct:-.3*mzB('crush')}}));
  if(mzCurse('dull')) allies.forEach(a=>addBuff(a,{key:'mzDull',name:'鈍化',turns:9999,good:false,dispellable:false,mods:{critRate:-.1*mzCurse('dull')}})); }
function mzTurn2(){ if(maze.m==='star') return; const C=mzCfg(); state.mzCombo=0;
  const lose=p=>aliveAllies().forEach(a=>{ const n=Math.min(a.hp-1,Math.round(a.maxHp*p)); if(n>0){ a.hp-=n; floatText(a,'-'+n,''); } });
  if(C.rule==='heat'){ lose(.04); log('🔥【灼熱】全隊失去 4% 生命'); }
  if(mzCurse('bleed')) lose(.03*mzCurse('bleed'));
  if(C.rule==='rage'&&state.turn>1) E().forEach(e=>{ e.mzRage=(e.mzRage||0)+1; floatText(e,'狂怒','info'); });
  if(mzB('dice')){ const r=1+Math.floor(Math.random()*6), v=r===1?-.2:r===6?.7:.2; aliveAllies().forEach(a=>addBuff(a,{key:'mzDice',name:`骰子 ${r}`,turns:1,good:v>0,mods:{atkPct:v}})); log(`🎲【命運骰子】擲出 ${r}：攻擊 ${v>0?'+':''}${Math.round(v*100)}%`); } }
function mazeDmg(src,tgt,opt){ if(!mazeOn()||maze.m==='star') return 0; let b=0;
  if(src.isAlly&&!tgt.isAlly){
    if(mzB('exec')&&tgt.hp<tgt.maxHp*.35) b+=.4*mzB('exec');
    if(mzB('opener')&&state.turn===1) b+=.5*mzB('opener');
    if(mzB('snow')) b+=.03*(maze.wins||0);
    if(mzB('combo')) b+=.06*mzB('combo')*(state.mzCombo||0);
    if(mzB('coin')&&!opt.dot) b+=Math.random()<.5?1:-.4;
  }
  if(!src.isAlly&&tgt.isAlly){
    b+=.15*mzCurse('frail')+.15*mzCurse('fury')+(mzB('greed')?.08:0)+(mzB('seventh')?.2:0);
    if(src.mzRage) b+=.1*src.mzRage;
  }
  return b; }
function mazeHit(src,tgt,dmg,opt,killed,hpBefore){ if(!mazeOn()||maze.m==='star'||dmg<=0||opt.mz) return;
  if(src.isAlly&&!tgt.isAlly){
    if(mzB('vamp')&&!opt.dot&&src.alive){ const n=Math.round(dmg*.06*mzB('vamp')); if(n>0){ src.hp=Math.min(src.maxHp,src.hp+n); } }
    if(mzCfg().rule==='mirror'&&!opt.dot&&src.alive){ const n=Math.min(src.hp-1,Math.round(dmg*.12)); if(n>0){ src.hp-=n; floatText(src,'🪞-'+n,''); } }
    if(killed){
      if(mzB('chain')) react(()=>E().forEach(e=>dealDamage(src.alive?src:aliveAllies()[0],e,.8*mzB('chain'),{extra:true,mz:true,label:'連鎖星爆'})));
      if(mzB('overkill')){ const over=dmg-hpBefore; if(over>0) react(()=>{ const t=E().length&&pick(E()); if(t) rawDamage(src,t,over,'溢傷轉移'); }); }
    }
  }
  if(!src.isAlly&&tgt.isAlly&&mzB('thorns')&&src.alive&&!opt.dot) rawDamage(tgt,src,dmg*.25*mzB('thorns'),'荊棘星冠');
}
function mazeRevive(t){ if(!mazeOn()||!mzB('phoenix')||state.mzFall) return false; state.mzFall=true;
  t.alive=true; t.hp=Math.round(t.maxHp*.4); floatText(t,'鳳凰復活','heal'); log(`🔥【鳳凰羽】${t.name} 以 40% 生命復活`); return true; }
// 施放技能／大招（回響、連擊）
const _mzHook=hook; hook=function(name,...a){ _mzHook(name,...a);
  if(name==='onCast'&&mazeOn()&&maze.m!=='star'){ const isUlt=a[2]; state.mzCombo=(state.mzCombo||0)+1;
    if(isUlt&&mzB('echo')) aliveAllies().forEach(x=>addUlt(x,1)); } };

;
'use strict';
// ====================== 每日任務與成就 ======================
// track(事件,次數) 累計；存在 localStorage『w3022.quest』。事件：win 勝場、ult 大招、kill 擊倒、floor 迷宮層數、clear 迷宮通關、login 登入天數
const DAILY=[['login',1,1500,'今天來報到'],['win',2,2500,'贏得 2 場戰鬥'],['ult',10,2000,'施放 10 次大招'],['kill',20,2000,'擊倒 20 個敵人'],['floor',3,3000,'攻略迷宮 3 層']];
const FEATS=[['login',7,10000,'累積登入 7 天'],['win',10,5000,'累積 10 勝'],['win',50,20000,'累積 50 勝'],['win',200,60000,'累積 200 勝'],['ult',100,8000,'施放 100 次大招'],['ult',1000,50000,'施放 1,000 次大招'],
  ['kill',100,6000,'擊倒 100 個敵人'],['kill',1000,40000,'擊倒 1,000 個敵人'],['floor',30,15000,'攻略迷宮 30 層'],['clear',1,20000,'星軌迷宮通關'],['star',18,10000,'征途 18 顆星'],['star',45,30000,'征途 45 顆星'],['star',72,80000,'征途 72 顆星（全滿）']];
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };
let quest=(()=>{ let q=null; try{ q=JSON.parse(localStorage.getItem('w3022.quest')); }catch(e){} q=q&&typeof q==='object'?q:{}; return {day:q.day||'',now:{...q.now},all:{...q.all},got:{...q.got},feat:{...q.feat}}; })();
function questSave(){ try{ localStorage.setItem('w3022.quest',JSON.stringify(quest)); }catch(e){} }
function questDay(){ if(quest.day===today()) return; quest.day=today(); quest.now={}; quest.got={}; track('login',1); }
function track(k,n){ if(quest.day!==today()&&k!=='login') questDay(); quest.now[k]=(quest.now[k]||0)+n; quest.all[k]=(quest.all[k]||0)+n; questSave(); }
const questVal=(feat,k)=>k==='star'?campTotal():(feat?quest.all:quest.now)[k]||0;
const questReady=feat=>(feat?FEATS:DAILY).filter(([k,n],i)=>questVal(feat,k)>=n&&!(feat?quest.feat:quest.got)[k+n]).length;
function questClaim(feat,i){ const q=(feat?FEATS:DAILY)[i], box=feat?quest.feat:quest.got; if(!q||box[q[0]+q[1]]||questVal(feat,q[0])<q[1]) return 0;
  box[q[0]+q[1]]=1; grow.dust+=q[2]; growSave(); questSave(); return q[2]; }
questDay();

;
'use strict';
// 每張牌：p＝花幾點、aim＝拉到誰身上（foe 敵人／ally 我方全體／one 指定我方一人／mate 指定一名隊友，不含自己／both 敵人或指定隊友／self 哪裡都行）、crop＝牌面取立繪的哪一塊（x,y,寬,高，比例）
// 由 Godot 版 data/heroes 匯出；沒列到的牌：技能 2 點、大招 3 點、能量卡 1 點
const CARD22={
 rkS1:{p:2,fx:'單體',aim:'foe',crop:[0.712, 0.026, 0.257, 0.243]},
 rkS2:{p:1,fx:'增益',aim:'self',crop:[0.28, 0.43, 0.227, 0.215]},
 rkUlt:{p:3,fx:'單體',aim:'foe'},
 agS1:{p:2,fx:'增益',aim:'one',crop:[0.104, 0.567, 0.231, 0.203]},
 agS2:{p:2,fx:'群體',aim:'foe',crop:[0.654, 0.15, 0.231, 0.203]},
 agUlt:{p:3,fx:'增益',aim:'self'},
 arS1:{p:2,fx:'單體',aim:'foe',crop:[0.169, 0.183, 0.229, 0.223]},
 arS2:{p:2,fx:'群體',aim:'foe',crop:[0.02, 0.417, 0.229, 0.223]},
 arUlt:{p:3,fx:'群體',aim:'foe'},
 bmS1:{p:1,fx:'增益',aim:'ally',crop:[0.69, 0.15, 0.255, 0.247]},
 bmS2:{p:2,fx:'治療',aim:'ally',crop:[0.09, 0.15, 0.255, 0.247]},
 bmUlt:{p:3,fx:'群體',aim:'foe'},
 balS1:{p:1,fx:'增益',aim:'one',crop:[0.005, 0.267, 0.302, 0.297]},
 balS2:{p:2,fx:'群體',aim:'foe',crop:[0.624, 0.15, 0.302, 0.297]},
 balUlt:{p:3,fx:'增益',aim:'self'},
 bdS1:{p:2,fx:'單體',aim:'foe',crop:[0.011, 0.283, 0.289, 0.26]},
 bdS2:{p:2,fx:'群體',aim:'foe',crop:[0.626, 0.183, 0.289, 0.26]},
 bdUlt:{p:3,fx:'單體',aim:'foe'},
 beS1:{p:2,fx:'單體',aim:'foe',crop:[0.637, 0.233, 0.264, 0.257]},
 beS2:{p:1,fx:'治療',aim:'self',crop:[0.09, 0.233, 0.264, 0.257]},
 beUlt:{p:3,fx:'單體',aim:'foe'},
 blS1:{p:2,fx:'治療',aim:'one',crop:[0.072, 0.683, 0.36, 0.217]},
 blS2:{p:1,fx:'增益',aim:'ally',crop:[0.072, 0.467, 0.36, 0.217]},
 blUlt:{p:3,fx:'單體',aim:'foe'},
 byS1:{p:1,fx:'增益',aim:'self',crop:[0.109, 0.183, 0.212, 0.187]},
 byS2:{p:2,fx:'單體',aim:'foe',crop:[0.734, 0.417, 0.212, 0.187]},
 byUlt:{p:3,fx:'群體',aim:'foe'},
 kzS1:{p:2,fx:'單體',aim:'foe',crop:[0.142, 0.567, 0.244, 0.233]},
 kzS2:{p:1,fx:'增益',aim:'mate',crop:[0.685, 0.633, 0.188, 0.177]},
 kzUlt:{p:3,fx:'單體',aim:'foe'},
 clS1:{p:2,fx:'單體',aim:'both',crop:[0.077, 0.617, 0.194, 0.183]},
 clS2:{p:1,fx:'增益',aim:'ally',crop:[0.638, 0.483, 0.194, 0.183]},
 clUlt:{p:3,fx:'群體',aim:'foe'},
 ccS1:{p:2,fx:'單體',aim:'foe',crop:[0.643, 0.683, 0.227, 0.203]},
 ccS2:{p:2,fx:'增益',aim:'self',crop:[0.049, 0.633, 0.227, 0.203]},
 ccUlt:{p:3,fx:'增益',aim:'self'},
 ctS1:{p:2,fx:'防護',aim:'ally',crop:[0.02, 0.383, 0.206, 0.197]},
 ctS2:{p:2,fx:'單體',aim:'foe',crop:[0.171, 0.117, 0.206, 0.197]},
 ctUlt:{p:3,fx:'防護',aim:'foe'},
 crS1:{p:2,fx:'單體',aim:'foe',crop:[0.13, 0.333, 0.239, 0.213]},
 crS2:{p:1,fx:'增益',aim:'ally',crop:[0.62, 0.2, 0.239, 0.213]},
 crUlt:{p:3,fx:'增益',aim:'self'},
 dsS1:{p:2,fx:'增益',aim:'ally',crop:[0.618, 0.067, 0.261, 0.25]},
 dsS2:{p:2,fx:'單體',aim:'foe',crop:[0.116, 0.217, 0.261, 0.25]},
 dsUlt:{p:3,fx:'群體',aim:'foe'},
 dbS1:{p:2,fx:'單體',aim:'foe',crop:[0.691, 0.6, 0.27, 0.233]},
 dbS2:{p:1,fx:'增益',aim:'mate',crop:[0.045, 0.6, 0.27, 0.233]},
 dbUlt:{p:3,fx:'增益',aim:'ally'},
 dmS1:{p:2,fx:'增益',aim:'self',crop:[0.091, 0.317, 0.249, 0.237]},
 dmS2:{p:2,fx:'群體',aim:'foe',crop:[0.675, 0.517, 0.249, 0.237]},
 dmUlt:{p:3,fx:'增益',aim:'self'},
 egS1:{p:2,fx:'單體',aim:'foe',crop:[0.731, 0.533, 0.203, 0.193]},
 egS2:{p:2,fx:'群體',aim:'foe',crop:[0.655, 0.2, 0.203, 0.193]},
 egUlt:{p:3,fx:'增益',aim:'self'},
 fhS1:{p:2,fx:'單體',aim:'foe',crop:[0.02, 0.55, 0.333, 0.237]},
 fhS2:{p:2,fx:'削弱',aim:'foe',crop:[-0.048, 0.1, 0.333, 0.237]},
 fhUlt:{p:3,fx:'群體',aim:'foe'},
 fnS1:{p:0,fx:'群體',aim:'ally',crop:[0.662, 0.4, 0.254, 0.247]},
 fnS2:{p:0,fx:'群體',aim:'foe',crop:[0.114, 0.4, 0.254, 0.247]},
 fnUlt:{p:3,fx:'群體',aim:'foe'},
 flS1:{p:2,fx:'單體',aim:'foe',crop:[0.637, 0.183, 0.259, 0.24]},
 flS2:{p:2,fx:'防護',aim:'ally',crop:[0.067, 0.2, 0.259, 0.24]},
 flUlt:{p:3,fx:'群體',aim:'foe'},
 fuS1:{p:2,fx:'防護',aim:'ally',crop:[0.088, 0.717, 0.28, 0.26]},
 fuS2:{p:2,fx:'單體',aim:'foe',crop:[0.399, 0.8, 0.28, 0.26]},
 fuUlt:{p:3,fx:'防護',aim:'ally'},
 gsS1:{p:2,fx:'單體',aim:'foe',crop:[0.092, 0.267, 0.26, 0.247]},
 gsS2:{p:1,fx:'增益',aim:'self',crop:[0.628, 0.333, 0.26, 0.247]},
 gsUlt:{p:3,fx:'群體',aim:'foe'},
 hnS1:{p:2,fx:'增益',aim:'ally',crop:[0.04, 0.4, 0.255, 0.247]},
 hnS2:{p:1,fx:'增益',aim:'self',crop:[0.64, 0.417, 0.255, 0.247]},
 hnUlt:{p:3,fx:'單體',aim:'foe'},
 hoS1:{p:2,fx:'群體',aim:'foe',crop:[0.078, 0.533, 0.257, 0.223]},
 hoS2:{p:2,fx:'群體',aim:'foe',crop:[0.693, 0.6, 0.257, 0.223]},
 hoUlt:{p:3,fx:'增益',aim:'self'},
 hrS1:{p:1,fx:'增益',aim:'self',crop:[0.066, 0.3, 0.263, 0.25]},
 hrS2:{p:2,fx:'群體',aim:'foe',crop:[0.672, 0.283, 0.263, 0.25]},
 hrUlt:{p:3,fx:'增益',aim:'self'},
 jsS1:{p:2,fx:'增益',aim:'foe',crop:[0.567, 0.083, 0.373, 0.363]},
 jsS2:{p:1,fx:'單體',aim:'self',crop:[0.617, 0.45, 0.373, 0.363]},
 jsUlt:{p:3,fx:'群體',aim:'foe'},
 jpS1:{p:2,fx:'單體',aim:'foe',crop:[0.043, 0.017, 0.255, 0.233]},
 jpS2:{p:2,fx:'單體',aim:'foe',crop:[0.122, 0.3, 0.255, 0.233]},
 jpUlt:{p:3,fx:'增益',aim:'self'},
 kaS1:{p:2,fx:'單體',aim:'foe',crop:[0.605, 0.267, 0.355, 0.26]},
 kaS2:{p:2,fx:'單體',aim:'foe',crop:[-0.053, 0.5, 0.355, 0.26]},
 kaUlt:{p:3,fx:'削弱',aim:'self'},
 lnS1:{p:2,fx:'單體',aim:'foe',crop:[0.005, 0.075, 0.361, 0.348]},
 lnS2:{p:1,fx:'增益',aim:'foe',crop:[0.659, 0.443, 0.332, 0.32]},
 lnUlt:{p:3,fx:'單體',aim:'foe'},
 lmS1:{p:2,fx:'單體',aim:'foe',crop:[0.01, 0.6, 0.272, 0.267]},
 lmS2:{p:2,fx:'單體',aim:'foe',crop:[0.678, 0.45, 0.272, 0.267]},
 lmUlt:{p:3,fx:'增益',aim:'self'},
 lsS1:{p:2,fx:'單體',aim:'foe',crop:[0.02, 0.267, 0.34, 0.24]},
 lsS2:{p:2,fx:'群體',aim:'foe',crop:[-0.014, 0.583, 0.34, 0.24]},
 lsUlt:{p:3,fx:'群體',aim:'foe'},
 loS1:{p:2,fx:'群體',aim:'self',crop:[0.609, 0.233, 0.233, 0.227]},
 loS2:{p:2,fx:'群體',aim:'foe',crop:[0.114, 0.45, 0.233, 0.227]},
 loUlt:{p:3,fx:'群體',aim:'foe'},
 loliS1:{p:1,fx:'增益',aim:'ally',crop:[0.715, 0.4, 0.265, 0.257]},
 loliS2:{p:2,fx:'治療',aim:'ally',crop:[0.065, 0.517, 0.265, 0.257]},
 loliUlt:{p:3,fx:'增益',aim:'mate'},
 lcS1:{p:0,fx:'增益',aim:'self',crop:[0.223, 0.267, 0.193, 0.187]},
 lcS2:{p:0,fx:'增益',aim:'self',crop:[0.149, 0.067, 0.193, 0.187]},
 lcUlt:{p:3,fx:'群體',aim:'foe'},
 mdS1:{p:2,fx:'單體',aim:'foe',crop:[0.065, 0.45, 0.293, 0.26]},
 mdS2:{p:2,fx:'增益',aim:'self',crop:[0.663, 0.283, 0.293, 0.26]},
 mdUlt:{p:3,fx:'增益',aim:'self'},
 maS1:{p:2,fx:'防護',aim:'ally',crop:[0.606, 0.317, 0.246, 0.24]},
 maS2:{p:2,fx:'單體',aim:'foe',crop:[0.039, 0.3, 0.246, 0.24]},
 maUlt:{p:3,fx:'群體',aim:'foe'},
 mS1:{p:2,fx:'單體',aim:'foe',crop:[0.55, 0.03, 0.44, 0.42]},
 mS2:{p:1,fx:'增益',aim:'self',crop:[0.0, 0.5, 0.36, 0.35]},
 mUlt:{p:3,fx:'單體',aim:'foe'},
 mrS1:{p:2,fx:'增益',aim:'ally',crop:[0.07, 0.35, 0.27, 0.24]},
 mrS2:{p:2,fx:'群體',aim:'foe',crop:[0.638, 0.267, 0.27, 0.24]},
 mrUlt:{p:3,fx:'增益',aim:'ally'},
 xnS1:{p:2,fx:'單體',aim:'foe',crop:[0.657, 0.417, 0.192, 0.183]},
 xnS2:{p:1,fx:'增益',aim:'self',crop:[0.076, 0.633, 0.192, 0.183]},
 xnUlt:{p:3,fx:'群體',aim:'foe'},
 meS1:{p:1,fx:'增益',aim:'self',crop:[0.163, 0.083, 0.233, 0.227]},
 meS2:{p:2,fx:'增益',aim:'foe',crop:[0.658, 0.167, 0.233, 0.227]},
 meUlt:{p:3,fx:'增益',aim:'self'},
 mbS1:{p:1,fx:'增益',aim:'ally',crop:[0.657, 0.267, 0.274, 0.267]},
 mbS2:{p:2,fx:'單體',aim:'foe',crop:[0.06, 0.383, 0.274, 0.267]},
 mbUlt:{p:3,fx:'群體',aim:'foe'},
 mcE1:{p:2,fx:'單體',aim:'foe',crop:[0.69, 0.617, 0.265, 0.257]},
 mcS1:{p:2,fx:'單體',aim:'foe',crop:[0.69, 0.617, 0.265, 0.257]},
 mcE2:{p:2,fx:'削弱',aim:'foe',crop:[0.315, 0.8, 0.265, 0.257]},
 mcS2:{p:2,fx:'削弱',aim:'foe',crop:[0.315, 0.8, 0.265, 0.257]},
 mcUltX:{p:3,fx:'單體',aim:'foe'},
 mcUlt:{p:3,fx:'單體',aim:'foe'},
 mkS1:{p:2,fx:'增益',aim:'self',crop:[0.046, 0.517, 0.291, 0.247]},
 mkS2:{p:2,fx:'單體',aim:'foe',crop:[0.389, 0.833, 0.291, 0.247]},
 mkUlt:{p:3,fx:'單體',aim:'foe'},
 miS1:{p:2,fx:'單體',aim:'foe',crop:[0.02, 0.5, 0.218, 0.207]},
 miS2:{p:1,fx:'增益',aim:'self',crop:[0.249, 0.383, 0.218, 0.207]},
 miUlt:{p:3,fx:'增益',aim:'self'},
 msS1:{p:2,fx:'單體',aim:'foe',crop:[0.613, 0.833, 0.304, 0.247]},
 msS2:{p:2,fx:'削弱',aim:'foe',crop:[-0.042, 0.25, 0.304, 0.247]},
 msUlt:{p:3,fx:'群體',aim:'foe'},
 moS1:{p:2,fx:'單體',aim:'self',crop:[0.223, 0.25, 0.234, 0.223]},
 moS2:{p:1,fx:'增益',aim:'mate',crop:[0.706, 0.183, 0.234, 0.223]},
 moUlt:{p:3,fx:'群體',aim:'self'},
 mxUlt:{p:3,fx:'單體',aim:'foe'},
 nbS1:{p:2,fx:'防護',aim:'ally',crop:[0.086, 0.367, 0.274, 0.26]},
 nbS2:{p:2,fx:'群體',aim:'foe',crop:[0.645, 0.383, 0.274, 0.26]},
 nbUlt:{p:3,fx:'群體',aim:'ally'},
 prS1:{p:2,fx:'單體',aim:'foe',crop:[0.091, 0.233, 0.268, 0.257]},
 prS2:{p:1,fx:'增益',aim:'self',crop:[0.697, 0.267, 0.268, 0.257]},
 prUlt:{p:3,fx:'群體',aim:'foe'},
 skS1:{p:2,fx:'單體',aim:'foe',crop:[0.63, 0.217, 0.249, 0.217]},
 skS2:{p:2,fx:'單體',aim:'foe',crop:[0.575, 0.85, 0.249, 0.217]},
 skUlt:{p:3,fx:'群體',aim:'foe'},
 saS1:{p:2,fx:'群體',aim:'ally',crop:[0.141, 0.05, 0.263, 0.25]},
 saS2:{p:2,fx:'單體',aim:'foe',crop:[0.318, 0.35, 0.263, 0.25]},
 saUlt:{p:3,fx:'群體',aim:'foe'},
 smS1:{p:2,fx:'單體',aim:'foe',crop:[0.518, 0.8, 0.251, 0.24]},
 smS2:{p:2,fx:'群體',aim:'foe',crop:[0.116, 0.8, 0.251, 0.24]},
 smUlt:{p:3,fx:'增益',aim:'self'},
 soS1:{p:2,fx:'單體',aim:'foe',crop:[0.097, 0.283, 0.276, 0.247]},
 soS2:{p:1,fx:'增益',aim:'self',crop:[0.638, 0.533, 0.276, 0.247]},
 soUlt:{p:3,fx:'單體',aim:'foe'},
 stS1:{p:2,fx:'增益',aim:'self',crop:[0.015, 0.567, 0.244, 0.233]},
 stS2:{p:2,fx:'單體',aim:'foe',crop:[0.675, 0.65, 0.244, 0.233]},
 stUlt:{p:3,fx:'防護',aim:'self'},
 tpS1:{p:2,fx:'單體',aim:'foe',crop:[0.115, 0.133, 0.265, 0.257]},
 tpS2:{p:1,fx:'增益',aim:'self',crop:[0.665, 0.333, 0.265, 0.257]},
 tpUlt:{p:3,fx:'群體',aim:'foe'},
 usS1:{p:2,fx:'單體',aim:'foe',crop:[0.015, 0.2, 0.26, 0.247]},
 usS2:{p:2,fx:'群體',aim:'foe',crop:[0.031, 0.483, 0.332, 0.313]},
 usUlt:{p:3,fx:'單體',aim:'foe'},
 wS1:{p:2,fx:'單體',aim:'foe',crop:[0.145, 0.2, 0.205, 0.197]},
 wS2:{p:2,fx:'群體',aim:'foe',crop:[0.52, 0.85, 0.205, 0.197]},
 wUlt:{p:3,fx:'群體',aim:'foe'},
 yxS1:{p:2,fx:'群體',aim:'foe',crop:[0.107, 0.25, 0.225, 0.193]},
 yxS2:{p:1,fx:'增益',aim:'self',crop:[0.022, 0.483, 0.225, 0.193]},
 yxUlt:{p:3,fx:'群體',aim:'foe'},
};

;
'use strict';
function makeAlly(id){
  const d=CHARS[id], g=growStats(id), w=weaponOf(id);   // 等級與武器（js/systems/growth.js、weapons.js）
  const c={ id, name:d.name, star:d.star, elem:d.elem, maxHp:g.hp, hp:g.hp, atk:g.atk, def:g.def, wmods:g.mods, hpGrow:g.hp/d.hp,
    weapon:w, wp:wpPower(w,wpLv(w),w===id), wq:{}, wt:{}, critRate:d.cr, critDmg:d.cd,
    skills:d.skills, ultKey:d.ult, ult:0, actions:0, shield:0, buffs:[], alive:true, isAlly:true, upB:0, fancy:0,
    stats:{dealt:0, taken:0, healed:0, shielded:0} };
  c.crystal=crystalOn.has(id);
  c.shape=stoneShapeOf(id);
  if(d.init) d.init(c);
  return c;
}
let allies=[], enemies=[];

// ====================== 行動 ======================
const isFreeSk=(c,key,s)=>{ const f=SKILLS[key]&&SKILLS[key].free; return typeof f==='function'?!!f(c,s):!!f; };
function ultFree(c){ return !!SKILLS[c.ultKey].freeUlt||(c.id==='tephe'&&c.crystal)||allies.some(u=>u.id==='duming'&&u.alive&&hasBuff(u,'dmDark'))||(c.id==='ussi'&&c.crystal)||allies.some(u=>u.id==='ussi'&&u.crystal&&u.alive&&u.critLayers>=5); }
function freeFor(c,kind,key,s){ if(kind==='ult') return ultFree(c)?'ult':dsSlip(c); if(SKILLS[key].energy) return 'energy';   // 芬妮：用能量施放，不佔行動格
  if(c.id==='marugu'&&c.lucky>0) return 'lucky'; if(s.freeNext) return 'next'; if(isFreeSk(c,key,s)&&!s.free) return 'first'; return dsSlip(c); }
// 晶化水晶迪斯可【告解】：大招與卡牌點數各 -1，每回合第一張不佔格（點數照付）
const dsVow=c=>c.id==='disco'&&hasBuff(c,'dsVow'), dsSlip=c=>dsVow(c)&&c.slip?'slip':null;

// ---------- 插卡：行動軸＋全隊共用點數，出一張就生效一張（3022） ----------
// state.axis：這回合的行動軸 [{mine, foe, by}]；state.at：輪到第幾格；state.pts／rolled：還剩／擲到幾點
// state.ap：行動軸上還剩幾格「我」。角色機制直接改 state.ap（行動格 ±1）就好，syncAxis 會補上或拿掉格子與點數
const ROLL=[10,16], ROLL_EXTRA=3, ULT_PTS=3;
const AXIS={1:['我我我敵我我我','我我敵我我我我'],2:['我我敵我敵我我我','我我敵我我敵我我'],3:['我敵我我敵我敵我我','我我敵我敵我我敵我'],4:['我敵我敵我我敵我敵我','我我敵我敵我敵我敵我']};
function buildAxis(){
  const acts=[]; for(let k=0;k<2;k++) E().forEach(e=>{ if(endlessActs(e)>k) acts.push(e); });
  const n=acts.length, foe={mine:false}; let line=AXIS[n]&&AXIS[n][(state.turn-1)%2];
  if(!line){ line=''; for(let i=0,k=0;i<TEAM_AP;i++){ line+='我'; while(k<n&&(k+1)*TEAM_AP/(n+1)<=i+1){ line+='敵'; k++; } } }
  let k=0; state.axis=[...line].map(c=>c==='我'?{mine:true}:{...foe,foe:acts[k++]}); state.at=0;
  state.rolled=state.pts=ROLL[0]+Math.floor(Math.random()*(ROLL[1]-ROLL[0]+1));
}
const slotsLeft=()=>state.axis.slice(state.at).filter(s=>s.mine).length;
function syncAxis(){
  for(let d=Math.max(0,state.ap)-slotsLeft();d;d+=d>0?-1:1){
    if(d>0){ state.axis.push({mine:true,more:true}); state.pts+=ROLL_EXTRA; state.rolled+=ROLL_EXTRA; }
    else { let i=state.axis.length-1; while(!state.axis[i].mine) i--; state.axis.splice(i,1); state.pts=Math.max(1,state.pts-ROLL_EXTRA); state.rolled=Math.max(1,state.rolled-ROLL_EXTRA); }
  }
}
const myTurn=()=>state.phase==='plan';
const fixPlan=()=>{};                       // 舊版排程用的，角色檔案還會呼叫
function projection(){                      // 目前狀態（每個角色的次數、大招點、是否睡著、免費行動是否用掉）與能量序列的推算
  const pj=new Map(), en=enProj(); let hits={};
  allies.forEach(a=>{ const s={acts:a.actions,ult:a.ult,sleep:!!a.sleep,emp:hasBuff(a,'mitaEmp'),free:!!a.freeUsed,freeNext:!!a.freeNext};
    if(CHARS[a.id].projInit) CHARS[a.id].projInit(a,s,en); pj.set(a,s); });
  if(myTurn()) hits=enSim(en,new Map([...pj].map(([a,s])=>[a,{...s}])));
  return {pj,hits,en:state.en||0};
}
// 這張牌要花幾點。大招就算「免費」也照付點數，只是不占行動格；渡冥歌【暗助】、晶化烏斯西在場都讓全隊大招 −2（可疊，最低 0）
function cardPts(c,kind,key,free){
  if(free&&free!=='ult'&&free!=='slip') return 0; const off=dsVow(c)?1:0;
  if(kind==='ult') return Math.max(0,ULT_PTS-(allies.some(u=>u.id==='duming'&&u.alive&&hasBuff(u,'dmDark'))?2:0)-(allies.some(u=>u.id==='ussi'&&u.crystal&&u.alive)?2:0)-off);
  return SKILLS[key].cardIdx!=null?1:Math.max(0,(CARD22[key]?.p??2)-off);
}
const cardAim=(c,kind,key)=>{ const k=kind==='ult'?c.ultKey:key, sk=SKILLS[k]; return sk.cardIdx!=null?'self':CARD22[k]?.aim||(sk.attack?'foe':'self'); };
// 現在為什麼不能出這張；空字串＝可以
function whyNot(c,kind,key){
  if(!myTurn()) return '還沒輪到我方'; if(!c.alive) return `${c.name} 倒下了`; if(kind!=='ult'&&SKILLS[key].energy) return '能量技能會自動施放';
  const s=projection().pj.get(c), usk=SKILLS[c.ultKey], ksk=SKILLS[kind==='ult'?c.ultKey:key], free=freeFor(c,kind,key,s);
  if(s.sleep) return `${c.name} 睡著了`;
  if(ksk.planOk&&!ksk.planOk(c,s)) return '這張現在不能用';
  if(kind==='ult'){ if(usk.auto) return '這個大招會自動施放'; if(usk.noRecast&&usk.noRecast(c)) return '效果還在，不能重放'; if(s.ult<ultCost(c)) return '大招點還沒滿'; }
  else { if(!ksk.energy&&!ksk.noAct&&free!=='lucky'&&s.acts>=maxActs(c)) return `${c.name} 這回合出手 ${maxActs(c)} 次了`; if(ksk.oncePerTurn&&c.onceUsed===state.turn+':'+key) return '這張每回合只能用一次'; }
  if(ksk.canUse&&!ksk.canUse(c)) return '這張現在不能用';
  if(!free&&state.ap<1) return '行動格用完了';
  if(cardPts(c,kind,key,free)>state.pts) return '點數不夠';
  return '';
}
const canPlan=(c,kind,key)=>!whyNot(c,kind,key);
const canAddAny=()=>aliveAllies().some(c=>c.skills.some(k=>canPlan(c,'skill',k))||canPlan(c,'ult'))||SPECIAL_CARDS.some(s=>s.ok());

// 出一張牌：立刻生效，再往下走行動軸
async function playCard(c,kind,key,target,ally,copy){
  const no=copy?(myTurn()?'':'還沒輪到我方'):whyNot(c,kind,key); if(no){ toast(no); return false; }
  const free=copy?'copy':freeFor(c,kind,key,projection().pj.get(c)), p={c,kind,key,target:target||T(),ally:ally||null,free,pts:cardPts(c,kind,key,free)};
  state.phase='exec'; state.execQueue=[p]; state.execIdx=0;
  await doAction(p);
  state.execQueue=null; syncAxis();
  if(kind!=='ult'&&SKILLS[key].cardIdx!=null) await enRun();
  await walkAxis(); return true;
}
async function skipSlot(){                  // 跳過這一格；行動軸已經走完就是結束回合
  if(!myTurn()) return; state.phase='exec';
  if(!state.axis[state.at]) return endRound();   // 還有免費的牌也照樣結束
  state.axis[state.at].by='skip'; state.at++; state.ap--;
  await walkAxis();
}
// 往下走：敵人的格子自己跑，輪到我方就停下來等出牌
async function walkAxis(){
  for(;;){
    if(state.phase==='over') return;
    if(!aliveAllies().length) return gameOver(false);
    if(!E().length) return waveCleared();
    const s=state.axis[state.at];
    if(s&&!s.mine){ await foeSlot(s); continue; }
    state.phase='plan'; state.acting=null;
    if(canAddAny()){ render(); return; }     // 走到底了但還有免費的牌：停一下，按「結束回合」才收尾
    state.phase='exec';
    if(s){ s.by='skip'; state.at++; state.ap--; continue; }
    return endRound();
  }
}
async function foeSlot(s){
  const e=s.foe; state.at++; if(!e||!e.alive) return;
  state.phase='enemy'; state.acting=e; render(); await wait(320);
  if(e.stun&&endlessHas(e,'edFree')){ e.stun=false; floatText(e,'免疫控制','info'); }
  if(e.stun||e.stunTurn===state.turn){ e.stun=false; e.stunTurn=state.turn; floatText(e,'💫無法行動','info'); log(`${e.name} 被控制，無法行動`,'en'); render(); await wait(380); }
  else { enemyAct(e); render(); await wait(480); await flush(); }
  state.acting=null; syncAxis();
}

// ---------- 依序施放 ----------
async function doAction(p){
  const c=p.c;
  if(!c.alive||!E().length) return;
  const isUlt=p.kind==='ult', key=isUlt?c.ultKey:p.key, sk=SKILLS[key];
  const free=(p.free==='first'&&!c.freeUsed)||(p.free==='next'&&c.freeNext)||(p.free==='ult')||(p.free==='energy')||(p.free==='copy')||(p.free==='lucky'&&c.lucky>0)||(p.free==='slip'&&!!c.slip);
  const ok=c.alive&&!c.sleep&&(free||state.ap>=1)&&(isUlt?c.ult>=ultCost(c):(sk.energy||sk.noAct||p.free==='copy'||p.free==='lucky'||c.actions<maxActs(c)))&&(!sk.canUse||sk.canUse(c));
  if(!ok){ p.off=true; log(`（${c.name}【${sk.name}】無法施放）`); return; }
  if(p.target&&p.target.alive) state.target=enemies.indexOf(p.target);
  if(isUlt) for(const a of aliveAllies()){ await CHARS[a.id].beforeUlt?.(a,c); if(!E().length) return; }   // 高斯諾娃晶化：搶在綁定隊友前放大招
  state.acting=c; c.castKey=key; state.actSeq=(state.actSeq||0)+1; render();
  if(isUlt) await playUltCast(c,sk);
  else {
    banner(`${sk.noAct?'全隊':c.name}・${sk.name}`,CHARS[c.id].color,false);
    requestAnimationFrame(()=>vfxCast(c));
    anim(c,sk.attack?'lunge':'cast');
    await wait(300);
  }
  if(p.free==='copy') cocoUse(c);
  state.pts=Math.max(0,state.pts-(p.pts||0));
  if(!free){ state.ap--; if(state.axis[state.at]?.mine) state.axis[state.at++].by=c.id; } else if(p.free==='first') c.freeUsed=true; else if(p.free==='next') c.freeNext=false; else if(p.free==='lucky') mgLucky(c); if(c.slip) c.slip=false;
  if(c.afterlight>0){ addGlow(c.afterlight,c); log(`${c.name} 的 ${c.afterlight} 點餘光轉為餘暉`); c.afterlight=0; }
  const d0=state.debuffSeq||0;
  if(sk.attack&&c.apb>0){ c.apb--; c.castPen=.32; }
  let lv=1;
  if(isUlt){ track('ult',1); if(!sk.keepUlt) c.ult-=ultCost(c); c.casting='ult'; log(`★ ${c.name} 施放大招【${sk.name}】`); }
  else {
    if(!sk.energy&&!sk.noAct&&p.free!=='copy'&&p.free!=='lucky') c.actions++; if(!sk.noUlt&&p.free!=='copy') addUlt(c,1); lv=adjLevel(c,key); c.curAdj=lv; c.casting='skill';
    let tmul=adjMult(lv,c);
    log(`▶ ${sk.noAct?'全隊':c.name} 施放【${sk.name}】${sk.energy?`（能量 ${sk.energy}）`:p.free==='copy'?'（複製品）':free?'（免費）':''}${lv>1?`（調節${ADJ_NAME[lv]}：倍率 ×${tmul.toFixed(2)}）`:''}`);
    if(sk.attack&&c.upB>0){ c.upB--; tmul*=1.2; bulletUsed(c); log('（升級子彈：倍率 +20%）'); }
    c.tempMult=tmul;
  }
  if(sk.oncePerTurn) c.onceUsed=state.turn+':'+key;
  state.allyPick=p.ally&&p.ally.alive?p.ally:null;   // 玩家點選的隊友（增益對象）
  sk.use(c); state.allyPick=null; c.tempMult=0; c.casting=null; c.castPen=0;
  if(!isUlt){ adjUsed(c,lv);
    c.castType=c.id==='limobai'?(key==='lmS1'?'atk':'deb'):((state.debuffSeq||0)>d0?'deb':sk.attack?'atk':null);
    if(c.castType) state.castCount[c.castType]++; }
  if(sk.attack&&c.repay>0&&E().length){ c.repay--; const m=findAlly('mick')||c;
    log(`💸 ${c.name} 消耗償還子彈`); dealDamage(m,T(),.18,{base:m.maxHp,label:'償還子彈'});
    aliveAllies().forEach(a=>burnHp(a,.1)); teamBuff({key:'repayCr',name:'償還',turns:2,good:true,mods:{critRate:.3}}); }
  if(c.id==='wenfu') wenfuAuto(c);
  if(sk.attack){ if(c.vision>0) c.vision--; if(c.secret>0) c.secret--; }
  hook('onCast',c,sk,isUlt,false); state.lastActor=c;
  render(); await wait((isUlt&&CHARFX[c.id]?.ultRecovery)||480);
  await flush();
  state.acting=null; render();
}
function playUltCast(c,sk){
  vfxCutin(c,sk.name);
  anim(c,'ultcast');
  const fx=CHARFX[c.id];
  return wait(fx?.windup?.(c)||fx?.ultWait||1000);
}
// 行動軸走完：能量序列、我方收尾、餘暉、燃燒、狀態倒數
async function endRound(){
  state.phase='exec'; render();
  await enRun();
  for(const a of aliveAllies()){
    const h=CHARS[a.id].endTurn;
    if(h&&a.alive&&E().length){
      const f=fxCount; state.acting=a; render();
      const pending=h(a);
      if(pending?.then) await pending;
      render();
      if(!pending?.then&&fxCount!==f) await wait(420);
      await flush();
    }
  }
  state.acting=null;
  if(E().length) await glowFire();
  if(!E().length) return waveCleared();
  state.phase='enemy'; burnDecay(); render();
  await roundEnd();
  if(!aliveAllies().length) return gameOver(false);
  tickBuffs(allies); tickBuffs(enemies);
  if(!E().length) return waveCleared();
  await startPlayerTurn();
}
async function waveCleared(){ state.phase='wave'; track('kill',enemies.length); state.acting=null; render(); await wait(700); return nextWave(); }
async function nextWave(){
  if(state.phase==='over') return;
  state.wave++;
  if(state.wave>=WAVES.length) return gameOver(true);
  log(`—— 第 ${state.wave+1} 波 ——`,'turn');
  spawnWave(state.wave);
  banner(`第 ${state.wave+1} 波`,'#f5d99a',true);
  if(WAVES[state.wave].includes('abyss')) say('「深淵吞月者登場！單體三十萬血、會越打越痛，血掉一半還會暴怒。爆發隊的時間到了。」'); else
  say(WAVES[state.wave].some(k=>ENEMY_DEFS[k].boss&&k!=='boss')?`「${enemies.find(e=>e.boss).name}登場！注意看牠頭上的意圖，大招那回合要先準備。」`:WAVES[state.wave].includes('boss')?'「王出來了，月蝕魔像會疊增益、存大招能量。驅散跟偷大招點的角色該上工了。」':'「下一波！行動格規劃要開始吃腦了。」');
  await startPlayerTurn(true);
}

// ====================== 回合流程 ======================
async function startPlayerTurn(advance=true){
  if(state.phase==='over') return;
  if(advance&&isEndless()&&state.turn>=ENDLESS.turns){ log(`⏱ 打滿 ${ENDLESS.turns} 回合，調查結束`,'turn'); return gameOver(false); }
  if(advance) state.turn++;
  if(state.turn>1) edRespawn();
  const mb=findAlly('mibai');
  state.phase='start'; state.ap=TEAM_AP+(mb&&mb.atmo>=30?1:0)+(yxDetox()?1:0)+shiftAP()+mazeAP(); rollIntent(); state.turnAP=state.ap; state.plan=[]; buildAxis(); syncAxis();
  state.lostTurn=0; state.glowCapBonus=0;
  if(mb&&mb.atmo>=30) log('🎨 米白油畫【藝術氣氛】本回合多一格行動');
  state.lastActor=null;
  allies.forEach(a=>{ a.wt={}; a.actions=0; a.freeUsed=false; a.lostThisTurn=0; a.afterlight=0; a.flameUsed=false; a.adjUltGot=false;
    a.adj=a.adjNext||0; a.adjNext=0; a.dsAdj=0; if(a.dsLong&&!--a.dsLongT) a.dsLong=0; a.evoI=!!a.evoINext; a.evoII=!!a.evoIINext; a.evoINext=a.evoIINext=false; });
  log(`═══ 第 ${state.turn} 回合 ═══`,'turn');
  mazeTurn(); render(); await wait(300);
  // 美妙子彈
  aliveAllies().forEach(a=>{ if(a.fancy>0){ a.fancy--; addBuff(a,{key:'fancy',name:'美妙',turns:1,good:true,mods:{dmgPct:.15}}); floatText(a,'美妙子彈','info'); bulletUsed(a); } });
  await flush();
  // 武器的回合開始機制（先於角色被動，加成才吃得到）
  for(const a of aliveAllies()) if(wpHas(a,'turn')&&E().length){ const f=fxCount; wpRun(a,'turn'); render(); if(fxCount!==f) await wait(260); await flush(); }
  // 回合開始的被動（子彈、花槍術……）
  for(const a of aliveAllies()){
    const h=CHARS[a.id].turnStart;
    if(h&&a.alive&&E().length){ const f=fxCount; state.acting=a; render(); h(a); render(); if(fxCount!==f) await wait(480); await flush(); }
  }
  state.acting=null;
  if(!aliveAllies().length) return gameOver(false);
  if(!E().length) return waveCleared();
  edRespawn(); syncAxis();
  await walkAxis();
}
function enemyHit(e,a,mult,debuff){
  if(!a||!a.alive) return;
  const res=dealDamage(e,a,mult);
  if(debuff&&a.alive) addBuff(a,debuff);
  const rf=(hasBuff(a,'napoReflect')?.45:0)+(state.furDomain>0?.25:0);
  if(rf&&res.dmg&&e.alive) rawDamage(a,e,res.dmg*rf,'反傷');
  hook('onAttacked',a,e,atkSeq,res.dmg||0);
}
let atkSeq=0;
const foeUlt=e=>{ if(e.energy<e.emax||hasBuff(e,'seal')) return false; e.energy=0; return true; };
function enemyAct(e){
  atkSeq++;
  anim(e,'lunge');
  const tgt=()=>pick(aliveAllies());
  if(e.emax){ e.energy++; }
  switch(e.ai){
    case 'basic': enemyHit(e,tgt(),1.0); break;
    case 'guard':
      if(e.energy>=e.emax&&!hasBuff(e,'seal')){ e.energy=0; log(`${e.name} 釋放【鏽蝕重斬】！`,'en'); enemyHit(e,tgt(),2.0); }
      else if((e.roll??Math.random())<.4){ addBuff(e,{key:'iron',name:'鐵壁',turns:2,good:true,mods:{defPct:.5}}); floatText(e,'防禦↑','info'); log(`${e.name} 架起鐵壁（防禦 +50%）`,'en'); }
      else enemyHit(e,tgt(),1.1);
      break;
    case 'buffer': {
      const t=pick(E());
      addBuff(t,{key:'dark'+state.turn+e.uid,name:'深淵之力',turns:3,good:true,mods:{atkPct:.25},stack:true});
      floatText(t,'攻擊↑','info'); log(`${e.name} 賦予 ${t.name}「深淵之力」`,'en');
      enemyHit(e,tgt(),.7,{key:'erode',name:'侵蝕',turns:2,good:false,mods:{atkPct:-.15}}); break; }
    case 'boss': {
      addBuff(e,{key:'eclipse'+state.turn,name:'蝕月',turns:4,good:true,mods:{atkPct:.2,defPct:.15},stack:true});
      floatText(e,'蝕月 疊加','info'); log(`${e.name} 疊加「蝕月」`,'en');
      if(e.energy>=e.emax&&!hasBuff(e,'seal')){
        e.energy=0; log(`${e.name} 釋放大招【月蝕崩落】！`,'en'); say('「王大招！全體挨打還被上減益，有淨化的快準備。」');
        aliveAllies().forEach(a=>enemyHit(e,a,1.0,{key:'eclipseDown',name:'蝕',turns:2,good:false,mods:{defPct:-.2}}));
      } else enemyHit(e,tgt(),1.4);
      if(e.buffs.filter(b=>b.good).length>=4) say('「王已經疊到四層了！再不驅散真的會被打穿。」');
      break; }
    case 'abyss': {
      // 每回合疊「吞月」：攻擊 +12%（永久疊加、可驅散）
      addBuff(e,{key:'devour'+state.turn,name:'吞月',turns:99,good:true,mods:{atkPct:.12},stack:true});
      floatText(e,'吞月 疊加','info'); log(`${e.name} 疊加「吞月」`,'en');
      // 生命低於 50%：暴怒，攻擊 +40%（永久、不可驅散）
      if(!e.enraged&&e.hp<e.maxHp*.5){ e.enraged=true; addBuff(e,{key:'abyssRage',name:'暴怒',turns:99,good:true,dispellable:false,mods:{atkPct:.4}});
        log(`${e.name} 進入暴怒！`,'en'); say('「吞月者暴怒了！攻擊大漲，快點收掉它。」'); }
      if(e.energy>=e.emax&&!hasBuff(e,'seal')){
        e.energy=0; log(`${e.name} 釋放大招【永夜潮汐】！`,'en'); say('「永夜潮汐！全體挨打，而且接下來兩回合受到的傷害變高。」');
        aliveAllies().forEach(a=>enemyHit(e,a,1.1,{key:'abyssMark',name:'永夜',turns:2,good:false,mods:{dmgTaken:.2}}));
      } else { const ts=aliveAllies().sort(()=>Math.random()-.5).slice(0,2); ts.forEach(a=>enemyHit(e,a,1.0)); }
      break; }
    case 'endless': endlessAct(e); break;
    case 'pack': { const low=()=>aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; enemyHit(e,low(),.6); enemyHit(e,low(),.6); break; }   // 咬血量比例最低的人兩口
    case 'warden':
      if(foeUlt(e)){ log(`${e.name} 釋放【珊瑚壁壘】！`,'en'); E().forEach(x=>{ const n=Math.round(e.maxHp*.15); x.shield+=n; floatText(x,'🛡'+n,'info'); }); }
      else enemyHit(e,tgt(),.9);
      break;
    case 'wisp':
      if(foeUlt(e)){ log(`${e.name} 釋放【奪燈】！`,'en'); aliveAllies().forEach(a=>{ enemyHit(e,a,.45,{key:'wispMark',name:'幽燈',turns:2,good:false,mods:{dmgTaken:.15}}); }); }
      else enemyHit(e,tgt(),1);
      break;
    case 'forge':
      addBuff(e,{key:'heat'+state.turn,name:'熾熱',turns:5,good:true,mods:{atkPct:.1},stack:true});
      if(foeUlt(e)){ log(`${e.name} 釋放大招【熔爐爆發】！`,'en'); aliveAllies().forEach(a=>enemyHit(e,a,1.15,{key:'melt',name:'熔蝕',turns:2,good:false,mods:{defPct:-.25}})); }
      else enemyHit(e,tgt(),1.5);
      break;
    case 'tide':
      if(foeUlt(e)){ log(`${e.name} 釋放大招【深海祭禮】！`,'en'); aliveAllies().forEach(a=>enemyHit(e,a,.95)); const n=Math.round(e.maxHp*.08); e.shield+=n; floatText(e,'🛡'+n,'info'); }
      else aliveAllies().sort(()=>Math.random()-.5).slice(0,2).forEach(a=>enemyHit(e,a,.9));
      break;
    case 'king':
      if(!e.enraged&&e.hp<e.maxHp*.5){ e.enraged=true; addBuff(e,{key:'kingRage',name:'全蝕',turns:99,good:true,dispellable:false,mods:{atkPct:.3,critRate:.2}}); log(`${e.name} 進入【全蝕】！`,'en'); say('「日全蝕！君王攻擊跟爆擊都上升了，準備決勝負。」'); }
      if(foeUlt(e)){ log(`${e.name} 釋放大招【日蝕斬】！`,'en'); enemyHit(e,aliveAllies().sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0],2.4); }   // 斬攻擊最高的人
      else aliveAllies().forEach(a=>enemyHit(e,a,.65));
      break;
  }
}
function gameOver(win){
  if(win) track('win',1);
  if(isEndless()) endlessSave();
  growReward(win);
  state.phase='over'; render();
  $('ovTitle').textContent=win?'🏆 勝利！':'💀 全滅';
  const team=allies.map(a=>a.name).join('、');
  let stats=`<div style="margin:20px 0;padding:15px;background:rgba(255,255,255,.08);border-radius:8px;line-height:1.6;text-align:left">
    <b>角色統計</b><br>`;
  allies.forEach(a=>{
    stats+=`<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)">
      <b>${a.name}</b><br>
      ⚔️ 傷害：${Math.round(a.stats.dealt).toLocaleString()}　🛡️ 承傷：${Math.round(a.stats.taken).toLocaleString()}<br>
      💚 治療：${Math.round(a.stats.healed).toLocaleString()}　🛡️ 護盾：${Math.round(a.stats.shielded).toLocaleString()}</div>`;
  });
  if(glowOn()) stats+=`<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)">
      <b>✨ 餘暉（全隊共用）</b><br>⚔️ 傷害：${Math.round(state.glowDealt||0).toLocaleString()}</div>`;
  stats+='</div>';
  $('ovText').innerHTML=win
    ?`隊伍【${team}】用了 ${state.turn} 回合打穿【${STAGES[stageKey].name}】三波。主播：「這行動格分配我給過！」${stats}`
    :`隊伍【${team}】撐到第 ${state.wave+1} 波、第 ${state.turn} 回合。主播：「配隊跟行動格都再想想，下一把重來。」${stats}`;
  $('overlay').classList.add('show');
}
