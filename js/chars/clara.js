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
