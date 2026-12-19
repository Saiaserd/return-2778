'use strict';
// 水晶迪斯可（2.0上半）
CHARS.disco={ name:'水晶迪斯可', ver:'2.0上半', star:5, elem:'光', gender:'女性', tags:'輔助/調節/增益', color:'#e879f9',
  hp:1000, atk:110, def:55, cr:.15, cd:.55,
  passives:[
    ['能量獲取','我方所有技能被賦予「調節」：調節一＝原倍率、調節二＝倍率 ×1.15、調節三＝倍率 ×1.3（調節只持續一回合）。我方以調節二／三施放技能時，迪斯可獲得 1／2 點大招點。'],
    ['夜光迪斯可','黑夜能量超過 10／20／30 時，我方技能與追擊傷害 +15／25／35%。'] ],
  init:c=>{ c.night=0; c.nightT=0; },
  res:c=>`黑夜 ${c.night}${c.nightT?`（剩 ${c.nightT} 回）`:''}・增傷 ${pct(discoNight(c))}`,
  skills:['dsS1','dsS2'], ult:'dsUlt',
  look:{hair:['#f5d0fe','#a21caf'],eye:'#c026d3',outfit:'#1e1b4b',trim:'#e879f9',accent:'#fde047',
    front:`<circle cx="84" cy="30" r="9" fill="#cbd5e1" stroke="#64748b"/><path d="M75 30 h18 M84 21 v18 M78 24 l12 12 M90 24 l-12 12" stroke="#f0abfc" stroke-width=".7"/>
    <path d="M84 21 V8" stroke="#94a3b8"/>`} };

Object.assign(SKILLS,{
  dsS1:{ name:'與我同行', desc:()=>`我方全體爆率 +25%；自身獲得 7 層黑夜能量（持續三回合，再次施放會疊加並重新計算回合）。`,
    use(c){ teamBuff({key:'discoCr',name:'同行',turns:999,good:true,mods:{critRate:.25}}); c.night+=7; c.nightT=3; floatText(c,'黑夜 +7','info'); } },
  dsS2:{ name:'不醉不歸', attack:true, desc:()=>`單體 攻擊×195% 魔法傷害，並使我方一號位調節 +1（持續一回合）。`,
    use(c){ dealDamage(c,T(),1.95,{type:'magic'}); const f=allies[0]; if(f&&f.alive){ f.adj=Math.min(2,(f.adj||0)+1); floatText(f,'調節 +1','info'); } } },
  dsUlt:{ name:'環狀光線下的狂歡', attack:true, desc:()=>`全體 攻擊×400% 魔法傷害，我方全體調節 +2（本回合），並驅散敵方所有增益。`,
    use(c){ E().forEach(e=>dealDamage(c,e,4.0,{type:'magic',ult:true,label:'大招'})); aliveAllies().forEach(a=>{ a.adj=2; floatText(a,'調節Ⅲ','info'); }); E().forEach(e=>dispel(e,99)); } },
});
