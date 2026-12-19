'use strict';
// 渡冥歌（2.9上半）暗系 男性・力場／輔助／增益
// 輓歌：力場每階所需點數 -4（設計稿 72 點制的 -8；本作 36 點制換算），三階提早到 24 點，但上限 36 不變；每升一階我方獲得波紋曲（攻擊 +15%，兩回合，重複取得延長，最多五回合）
// 渡河：力場每溢出一點轉一層電波魂（最多 50 層）：我方爆率 +2%、爆傷 +1%／層；溢出的爆率 1:1 轉大招傷害（最多 20%）
// 冥界：我方兩回合暗助（大招不耗行動點）；自身疊 6 點反斗，力場歸零時直接 +6 點並移除反斗；注入 4 點力場
// 黑手：全體 攻擊×185% 魔法，力場 1／2／3 階倍率 +10／20／40%，電波魂 1:1 轉技能傷害；注入 4 點力場
// 渡鴉散聚離帶苦：三回合內不獲得大招點；每回合開始自動打出冥界＋黑手；力場倒數額外 +1 回合
const dmRipple=()=>aliveAllies().forEach(a=>{
  const b=a.buffs.find(x=>x.key==='dmRipple');
  if(b) b.turns=Math.min(5,b.turns+2); else addBuff(a,{key:'dmRipple',name:'波紋曲',turns:2,good:true,mods:{atkPct:.15}});
});

CHARS.duming={ name:'渡冥歌', ver:'2.9上半', star:5, elem:'暗', gender:'男性', tags:'力場/輔助/增益', color:'#6d28d9',
  hp:1050, atk:112, def:60, cr:.15, cd:.55,
  passives:[
    ['輓歌','力場每個階段所需點數 -4（設計稿為 -8，依本作 36 點制換算：8／16／24 點進入一／二／三階），但上限 36 點不變。力場每成功升一階，我方獲得波紋曲：攻擊 +15%，持續兩回合，重複取得延長兩回合（最多五回合）。'],
    ['渡河','力場每溢出一點轉為一層電波魂（最多 50 層），每層我方爆率 +2%、爆傷 +1%。溢出的爆率以 1% 換 1% 轉成我方大招傷害（最多 20%）。'] ],
  init:c=>{ c.fandou=0; c.lockBonus=false; },
  res:c=>`力場 ${state.field.pts}/${fieldCap()}・${['—','I','II','III'][fieldStage()]} 階${state.field.lock?`・鎖定 ${state.field.lock}`:''}・電波魂 ${state.dmSoul||0}/50${c.fandou?`・反斗 ${c.fandou}`:''}${hasBuff(c,'dmDark')?'・暗助':''}${hasBuff(c,'dmUlt')?'・渡鴉':''}`,
  onStageUp(c,st){ dmRipple(); floatText(c,'波紋曲','info'); log(`🎼 ${c.name}【輓歌】力場升到 ${['','I','II','III'][st]} 階：我方獲得波紋曲（攻擊 +15%）`); },
  onFieldOverflow(c,n){
    const before=state.dmSoul||0; state.dmSoul=Math.min(50,before+n);
    if(state.dmSoul>before){ floatText(c,`電波魂 +${state.dmSoul-before}`,'info'); log(`📻 ${c.name}【渡河】力場溢出 ${n} 點：電波魂 ${state.dmSoul} 層`); }
  },
  onFieldLock(c){ if(c.lockBonus){ c.lockBonus=false; state.field.lock++; log(`🐦‍⬛ ${c.name}【渡鴉散聚離帶苦】力場倒數 +1 回合`); } },
  onFieldReset(c){ if(c.fandou>0){ c.fandou=0; log(`🌀 ${c.name}【冥界・反斗】力場歸零，直接 +6 點`); addField(6); } },
  turnStart(c){
    if(!hasBuff(c,'dmUlt')||!E().length) return;
    log(`🐦‍⬛ ${c.name}【渡鴉散聚離帶苦】回合開始自動打出 冥界＋黑手`); vfxCast(c,'dmS1');
    SKILLS.dmS1.use(c);
    c.casting='skill'; SKILLS.dmS2.use(c); c.casting=null;
  },
  skills:['dmS1','dmS2'], ult:'dmUlt',
  look:{hair:['#1e1b4b','#020617'],eye:'#a78bfa',outfit:'#0f0a1f',trim:'#6d28d9',accent:'#c4b5fd',
    front:`<path d="M80 62 q-6 6 0 14 q6 -2 8 -8 q4 6 10 4 q-2 -8 -10 -10z" fill="#111827" stroke="#a78bfa" stroke-width=".7"/>
    <circle cx="86" cy="66" r=".9" fill="#c4b5fd"/>
    <path d="M8 74 q4 -6 8 0 q4 6 8 0" stroke="#a78bfa" stroke-width="1.1" fill="none"/><path d="M8 82 q4 -6 8 0 q4 6 8 0" stroke="#6d28d9" stroke-width="1.1" fill="none"/>`} };

Object.assign(SKILLS,{
  dmS1:{ name:'冥界', desc:()=>`我方進入兩回合「暗助」：大招不再消耗行動點。自身疊加 6 點反斗：力場重新歸零時直接 +6 點並移除反斗。注入四點力場。`,
    use(c){ addBuff(c,{key:'dmDark',name:'暗助',turns:2,good:true}); c.fandou=6; floatText(c,'暗助・反斗 6','info'); addField(4); } },
  dmS2:{ name:'黑手', attack:true, desc:()=>`全體 攻擊×185% 魔法傷害；力場一／二／三階時倍率 +10／20／40%；電波魂每層 +1% 技能傷害。注入四點力場。`,
    use(c){ const m=1.85*(1+[0,.1,.2,.4][fieldStage()]), b=(state.dmSoul||0)*.01;
      E().forEach(e=>dealDamage(c,e,m,{type:'magic',dmgBonus:b})); addField(4); } },
  dmUlt:{ name:'渡鴉散聚離帶苦', desc:()=>`持續三回合：期間不再獲得大招點數；每回合開始自動打出 冥界＋黑手（不耗行動點、不給大招點）；力場倒數額外 +1 回合。`,
    use(c){ addBuff(c,{key:'dmUlt',name:'渡鴉',turns:4,good:true,dispellable:false});
      if(state.field.lock>0){ state.field.lock++; log(`🐦‍⬛ ${c.name} 力場倒數 +1 回合`); } else c.lockBonus=true;
      banner('渡冥歌・渡鴉散聚離帶苦',CHARS.duming.color,true); } },
});
