'use strict';
// 花窗簾（2.3上半）
CHARS.flower={ name:'花窗簾', ver:'2.3上半', star:5, elem:'光', gender:'女性', tags:'負面狀態/削弱/增益/調節', color:'#facc15',
  hp:1000, atk:115, def:55, cr:.15, cd:.55,
  passives:[
    ['混亂時刻','花窗簾攻擊敵人時，從下列隨機挑兩種賦予敵人（持續一回合）：三層中毒／五層燃燒／四層觸電／兩層污染／防禦 -20%／抗暴 -30%／眩暈／大招封印／僵硬／攻擊傷害 -15%。'],
    ['趁你病要你命','敵人身上超過三種不同負面狀態時陷入「盲目」：受到我方傷害 +15%、防禦 -15%；我方進入「關鍵」：物理傷害 +20%、爆傷 +15%。'] ],
  res:c=>`目標負面 ${T()?debuffKinds(T()):0} 種${adjLevel(c,'flS1')>1?'・調節中':''}`,
  skills:['flS1','flS2'], ult:'flUlt',
  look:{hair:['#fef9c3','#a16207'],eye:'#ca8a04',outfit:'#fffbeb',trim:'#eab308',accent:'#f472b6',
    front:`<path d="M72 26 h24 v58 h-24z" fill="#fde68a" opacity=".35" stroke="#eab308"/><path d="M76 30 q8 10 0 20 q8 10 0 20 M88 30 q-8 10 0 20 q-8 10 0 20" stroke="#f472b6" fill="none" stroke-width="1.2"/>`} };

Object.assign(SKILLS,{
  flS1:{ name:'電波攻擊', attack:true, desc:()=>`單體 攻擊×190% 物理傷害，本次「混亂時刻」改為賦予四種負面狀態；擁有技能調節（調節二以上）時再多兩種。`,
    use(c){ const t=T(); dealDamage(c,t,1.9); chaosApply(c,t,4+(c.curAdj>=2?2:0)); } },
  flS2:{ name:'受到請回答', desc:()=>`我方全體防禦 +35%、攻擊 +15%，持續兩回合。擁有技能調節時，清除我方各一層減益。`,
    use(c){ teamBuff({key:'answerMe',name:'請回答',turns:2,good:true,mods:{defPct:.35,atkPct:.15}});
      if(c.curAdj>=2) aliveAllies().forEach(a=>{ const i=a.buffs.map(b=>!b.good).lastIndexOf(true); if(i>=0) a.buffs.splice(i,1); }); } },
  flUlt:{ name:'瘋狂輻射量', attack:true, desc:()=>`全體 攻擊×375% 物理傷害；敵人負面狀態超過 2／4 種時本次傷害 +15／30%。自身進入兩回合技能調節（調節 +1）。`,
    use(c){ E().forEach(e=>{ const k=debuffKinds(e); dealDamage(c,e,3.75,{ult:true,dmgBonus:k>4?.3:k>2?.15:0,label:'大招'}); chaosApply(c,e,2); });
      c.adj=Math.max(c.adj||0,1); c.adjNext=Math.max(c.adjNext||0,1); floatText(c,'技能調節','info'); } },
});
