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
