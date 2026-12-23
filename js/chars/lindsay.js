'use strict';
// 林賽（2.1下半）
// 晶化【瘋狂狂歡】：纏繞 e.lsTangle（最多 10 層，層數不會消失），每層結算 5% 中毒
const LS_TANGLE=10;
const lsCrys=()=>{ const c=findAlly('lindsay'); return c&&c.crystal?c:null; };
const lsSick=()=>{ const c=findAlly('lindsay'); return !!c&&hasBuff(c,'lsSick'); };   // 百病纏身：中毒結算 +15%（v16.js poisonHit）
// 觸發纏繞：晶化二起不消耗中毒，所以晶化後一律只結算（晶化是一次全開）
function lsTangle(e,max){ const n=Math.min(max,e.lsTangle||0); if(n&&lsCrys()&&poisonN(e)) poisonHit(e,`纏繞×${n}`,.05*n); }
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
  turnStart(c){ E().forEach(e=>{ addPoison(e,1,1,c,true); if(e.lsMark){ e.lsMark=false; addPoison(e,1,2,c,true); } });
    if(c.crystal) E().forEach(e=>lsTangle(e,6)); },
  async endTurn(c){ if(!c.crystal||!E().length) return;
    log(`🌿 ${c.name}【瘋狂狂歡】自動釋放 ${SKILLS.lsS1.name}`); banner(`${c.name}・${SKILLS.lsS1.name}`,CHARS.lindsay.color,false);
    c.castKey='lsS1'; vfxCast(c); anim(c,'lunge'); await wait(300);
    c.casting='skill'; SKILLS.lsS1.use(c); c.casting=null; addUlt(c,1); render(); await wait(480); },
  skills:['lsS1','lsS2'], ult:'lsUlt',
  look:{hair:['#d9f99d','#365314'],eye:'#4d7c0f',outfit:'#1a2e05',trim:'#84cc16',accent:'#a3e635',short:true,
    front:`<path d="M86 60 q8 12 0 18 q-8 -6 0 -18z" fill="#a3e635" stroke="#365314"/><path d="M14 92 q6 -10 12 0" stroke="#84cc16" stroke-width="3" fill="none"/>`} };

Object.assign(SKILLS,{
  lsS1:{ name:'大地踩踏', attack:true, desc:()=>`單體 攻擊×200% 物理傷害；敵人中毒超過 3／6 層時倍率 +25／50%。賦予一層中毒（持續兩回合）。`,
    use(c){ const t=T(), n=poisonN(t); lsHit(c,t,2.0+(n>6?.5:n>3?.25:0)); addPoison(t,1,2,c); } },
  lsS2:{ name:'歡樂聚焦', attack:true, ultGain:1, desc:()=>`對兩名敵人 攻擊×180% 物理傷害；中毒超過 3／6 層時倍率 +15／30%。賦予一層中毒（持續兩回合），並額外獲得一點大招點。`,
    use(c){ twoTargets().forEach(t=>{ const n=poisonN(t); lsHit(c,t,1.8+(n>6?.3:n>3?.15:0)); addPoison(t,1,2,c); }); addUlt(c,1); } },
  lsUlt:{ name:'不准離開', attack:true, desc:()=>`全體 攻擊×400% 物理傷害；中毒超過 3／6 層時倍率 +50／100%。之後結算敵方中毒層數（立即造成中毒傷害並清空；方赫的領域內不會清空），下一回合給被結算的敵人一層中毒（持續兩回合）。`,
    use(c){ E().forEach(e=>{ const n=poisonN(e); lsHit(c,e,4.0+(n>6?1:n>3?.5:0),{ult:true,label:'大招'}); });
      E().forEach(e=>{ if(!poisonN(e)) return; lsTangle(e,LS_TANGLE); if(poisonSettle(e)) e.lsMark=true; }); } },
});
