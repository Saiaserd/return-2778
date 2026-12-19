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
const shiftAP=()=>state.hnFrom&&state.turn>=state.hnFrom&&state.turn<=state.hnTo?1:0;   // 【絕對機率】行動點 +1
