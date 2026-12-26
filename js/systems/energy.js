'use strict';
// ====================== 能量與能量卡（2.9 芬妮起，全隊共用） ======================
// state.en：全隊共用的能量；enPlayed／enUsed：本回合打出／使用的點數
// 每名能量角色（CHARS[id].energyCard）每回合提供兩張 1～4 點能量卡，放進全隊共用的牌區：打出花 1 行動點，不算任何角色的技能次數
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
  if(c.cardUsed[i]) return;
  const v=c.cards[i]; c.cardUsed[i]=true; state.en+=v; state.enPlayed+=v;
  floatText(c,`能量 +${v}`,'info'); log(`💧 打出 ${v} 點能量卡（全隊能量 ${state.en}）`); hook('onEnergyGain',c,v);
}
// 消耗共用能量；所有能量角色的大招都累積
function fnSpend(c,n){ state.en-=n; state.enUsed+=n; state.enUsedAll=(state.enUsedAll||0)+n; enChars().forEach(a=>addUlt(a,n)); hook('onEnergySpend',c,n); }
// ---------- 能量技能序列 ----------
// 能量角色的技能不進手牌，改為部署到序列：最少「能量卡角色數」張、最多「能量卡角色數×2」張，同一張不能重複部署
// 順序存 enOrder（apwar.enOrder），沒部署的存 enOff（apwar.enOff）
// 本回合最後一張能量卡打出後（沒排能量卡則在行動開始時）由左到右自動施放，放到最右邊還有能量就回到最左邊，直到能量不夠任何一張
const enLoad=k=>{ try{ return JSON.parse(localStorage.getItem(k))||[]; }catch(e){ return []; } };
let enOrder=enLoad('apwar.enOrder'), enOff=enLoad('apwar.enOff');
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
  try{ localStorage.setItem('apwar.enOrder',JSON.stringify(enOrder)); localStorage.setItem('apwar.enOff',JSON.stringify(enOff)); }catch(e){}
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
  desc:c=>`全隊共用的能量卡：花 1 行動點打出，全隊獲得 ${c?c.cards[i]:'1～4'} 點能量，不算任何角色的技能次數。${findAlly('fanny')?'芬妮在場：偶數點我方全體攻擊 +25%（一回合），奇數點芬妮爆傷 +40%。':''}`,
  planOk:(c,s)=>!s.fnCard[i], proj:(s,p)=>{ s.fnCard[i]=true; s.en.e+=p.c.cards[i]; },
  use(c){ enPlay(c,i); } });
// 能量卡的名稱顯示點數（getter 要在 assign 之後定義）
const fnCardNames=(key,id,n=2)=>[...Array(n).keys()].forEach(i=>Object.defineProperty(SKILLS[key+i],'name',{get(){ const f=allies.find(a=>a.id===id); return f?`能量卡 ${f.cards[i]} 點`:'能量卡'; }}));
const enRes=()=>`全隊能量 ${state.en||0}・本回打出 ${state.enPlayed||0}／使用 ${state.enUsed||0}`;
