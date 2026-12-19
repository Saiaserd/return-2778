'use strict';
// 林賽（2.1下半）
CHARS.lindsay={ name:'林賽', ver:'2.1下半', star:5, elem:'—', gender:'—', tags:'中毒/群體/輸出', color:'#84cc16',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['蔓延','每回合開始給全體敵人一層中毒（持續一回合）。攻擊帶有 2／4／6 層以上中毒的敵人時，自身物理傷害 +10／20／35%。'],
    ['趁虛而入','林賽賦予敵人中毒時，自身爆傷 +35%，持續一回合。'] ],
  res:c=>`敵方中毒 ${E().map(e=>poisonN(e)).join('／')}`,
  dmgMod:(c,t,opt)=>{ if(t.isAlly||(opt.type||'phys')!=='phys') return 0; const n=poisonN(t); return n>=6?.35:n>=4?.2:n>=2?.1:0; },
  turnStart(c){ E().forEach(e=>{ addPoison(e,1,1,c,true); if(e.lsMark){ e.lsMark=false; addPoison(e,1,2,c,true); } }); },
  skills:['lsS1','lsS2'], ult:'lsUlt',
  look:{hair:['#d9f99d','#365314'],eye:'#4d7c0f',outfit:'#1a2e05',trim:'#84cc16',accent:'#a3e635',short:true,
    front:`<path d="M86 60 q8 12 0 18 q-8 -6 0 -18z" fill="#a3e635" stroke="#365314"/><path d="M14 92 q6 -10 12 0" stroke="#84cc16" stroke-width="3" fill="none"/>`} };

Object.assign(SKILLS,{
  lsS1:{ name:'大地踩踏', attack:true, desc:()=>`單體 攻擊×200% 物理傷害；敵人中毒超過 3／6 層時倍率 +25／50%。賦予一層中毒（持續兩回合）。`,
    use(c){ const t=T(), n=poisonN(t); dealDamage(c,t,2.0+(n>6?.5:n>3?.25:0)); addPoison(t,1,2,c); } },
  lsS2:{ name:'歡樂聚焦', attack:true, ultGain:1, desc:()=>`對兩名敵人 攻擊×180% 物理傷害；中毒超過 3／6 層時倍率 +15／30%。賦予一層中毒（持續兩回合），並額外獲得一點大招點。`,
    use(c){ twoTargets().forEach(t=>{ const n=poisonN(t); dealDamage(c,t,1.8+(n>6?.3:n>3?.15:0)); addPoison(t,1,2,c); }); addUlt(c,1); } },
  lsUlt:{ name:'不准離開', attack:true, desc:()=>`全體 攻擊×400% 物理傷害；中毒超過 3／6 層時倍率 +50／100%。之後結算敵方中毒層數（立即造成中毒傷害並清空），下一回合給被結算的敵人一層中毒（持續兩回合）。`,
    use(c){ E().forEach(e=>{ const n=poisonN(e); dealDamage(c,e,4.0+(n>6?1:n>3?.5:0),{ult:true,label:'大招'}); });
      E().forEach(e=>{ if(poisonN(e)){ poisonHit(e,'中毒結算'); e.poison=[]; e.lsMark=true; } }); } },
});
