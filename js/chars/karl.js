'use strict';
// 卡爾（1.6下半）
CHARS.karl={ name:'卡爾', ver:'1.6下半', star:5, elem:'光', gender:'男性', tags:'增益/輔助', color:'#bef264',
  hp:1000, atk:110, def:60, cr:.1, cd:.5,
  passives:[
    ['綠樹盎然','敵人入場獲得一顆幼苗（不可驅散、不可免疫），分五階段且效果累加：初長 我方對其爆率 +5%／發育 改為 +15%／小樹 我方魔法傷害 +10%／成樹 改為 +20%／老樹 全部效果翻倍。'],
    ['植物標記','我方攻擊成樹（含老樹）階段的敵人，爆擊傷害 +20%。'] ],
  res:c=>`幼苗：${E().map(e=>TREE[e.tree||0]).join('・')}`,
  skills:['kaS1','kaS2'], ult:'kaUlt',
  look:{hair:['#fef08a','#a16207'],eye:'#4d7c0f',outfit:'#ecfccb',trim:'#84cc16',accent:'#fde047',short:true,
    front:`<path d="M84 104 L84 80" stroke="#65a30d" stroke-width="2"/><path d="M84 86 q-9 -4 -10 -12 q9 2 10 12z M84 82 q8 -5 9 -13 q-9 3 -9 13z" fill="#84cc16"/>
    <rect x="77" y="100" width="14" height="8" rx="2" fill="#a16207"/>`} };

Object.assign(SKILLS,{
  kaS1:{ name:'呵護', attack:true, desc:()=>`單體 攻擊×185% 魔法傷害，並使該敵人的幼苗進入下一階段。`,
    use(c){ const t=T(); dealDamage(c,t,1.85,{type:'magic'}); treeGrow(t,1); } },
  kaS2:{ name:'強化植被', attack:true, desc:()=>`單體 攻擊×185% 魔法傷害；若敵人處在老樹階段，防禦 -13%，持續兩回合。`,
    use(c){ const t=T(); dealDamage(c,t,1.85,{type:'magic'}); if(t.alive&&t.tree>=5){ addBuff(t,{key:'karlDef',name:'植被',turns:2,good:false,mods:{defPct:-.13}}); floatText(t,'防禦↓','info'); } } },
  kaUlt:{ name:'養分供給', desc:()=>`敵方全體的幼苗立刻提高三個階段。`,
    use(c){ E().forEach(e=>treeGrow(e,3)); } },
});
