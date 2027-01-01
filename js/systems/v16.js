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
