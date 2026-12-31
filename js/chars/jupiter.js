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
