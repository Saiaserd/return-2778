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
