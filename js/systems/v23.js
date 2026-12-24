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
const fieldBreak=()=>{ if(state.field.lock>0) fieldBack(3); };   // 萊諾大招：立刻結束三階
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
  [10,20,30].forEach(th=>{ if(before<th&&c.atmo>=th) log(`🎨 ${c.name}【藝術氣氛】達到 ${th} 層：${th===10?'全體增傷 15%':th===20?'全體爆率 +35%':'每回合 +1 行動點、可連續行動三次'}`); });
}
const kindle=c=>(c.kindle||0)+E().reduce((s,e)=>s+(e.burn||0),0);
// 救援精神：攻擊時救護之心 N 層 → N 層曙光，每層全隊爆擊率 +7%（上限 49%，整場有效）
function sarahHeart(c){ const n=c.heart; if(!n) return; c.heart=0; state.sarahCr=Math.min(.49,(state.sarahCr||0)+.07*n); log(`${c.name}【救援精神】消耗 ${n} 層救護之心 → ${n} 層曙光：全隊爆擊率 +${Math.round(state.sarahCr*100)}%`); }
const maxActs=c=>{ const m=findAlly('mibai'); let b=m&&m.atmo>=30?3:MAX_ACTIONS; if(c&&c.id==='stone'&&c.rushOn||yxDetox()) b=Math.max(b,3); return c&&hasBuff(c,'soHeat')?Math.max(b,3):b; };   // 米白氛圍≥30 全隊 3 次；索斯熱烈自身 3；雨書欣解毒全隊 3 次
