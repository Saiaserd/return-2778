'use strict';
// 雨書欣（3.6上半）木系 男性・中毒／治療／輔助（使用者的設計；基礎數值與武器由 Claude 補）
// 百草 a.yxGrass（最多 2 層）：回合結束消耗一層、生命被打到 40% 以下立刻消耗一層，各回復 雨書欣最大生命×40%；
//   身上有百草時免傷 30%（不看層數；v16.js allyDR）；致命傷時消耗全部層數擋下，回復量減半（每層 20%）
// 藥草學 a.yxHerb（最多 1 層）：前一回合受過百草治療的人，回合開始獲得；下一次攻擊敵人時轉成那名敵人的毒草
// 毒草 e.yxWeed（最多 4 層、不可清除）：每層在回合結束額外結算 10% 中毒（不消耗中毒），受到的真實傷害 +10%（YX_WEEDK；原本 5%）
// 中毒加成走 mods.poisonDmg／poisonCd（v16.js poisonHit）
const YX_GRASS=2, YX_WEED=4, YX_WEEDK=.1, YX_DR=.3;
const yxIn=()=>allies.find(a=>a.id==='yushuxin');
function yxCure(t,n,k,why){
  const c=yxIn(); if(!c||!t.alive) return;
  t.yxGrass-=n; t.yxHealed=true; log(`🌿 ${t.name}【百草】${why}（剩 ${t.yxGrass} 層）`);
  heal(c,t,c.maxHp*.4*n*k);
  if(typeof CHARFX!=='undefined') CHARFX.yushuxin?.cure?.(t,{save:k<1});
}
// 失去生命後低於 40%（v23.js hpLost）；血量歸零的情況交給 yxSave
function yxLow(t){ if(t.yxGrass>0&&t.hp>0&&t.hp<t.maxHp*.4) yxCure(t,1,1,'生命低於 40%'); }
// 致命傷（core.js、v16.js 的倒下判定）
function yxSave(t){ if(!(t.yxGrass>0)||!yxIn()) return false; t.hp=1; floatText(t,'百草護命','info'); yxCure(t,t.yxGrass,.5,'擋下致命傷'); return true; }
// 解毒：從下回合起三回合，行動格 +1、每人可以行動三次
const yxDetox=()=>{ const c=findAlly('yushuxin'); return !!c&&state.turn>=c.yxFrom&&state.turn<=c.yxTo; };

CHARS.yushuxin={ name:'雨書欣', ver:'3.6上半', star:5, elem:'木', gender:'男性', tags:'中毒/治療/輔助', color:'#4fb477',
  hp:1150, atk:105, def:58, cr:.1, cd:.5,
  passives:[
    ['藥草醫學','施放技能1 時，我方每人獲得兩層「百草」（最多兩層），身上有百草時免傷 30%。回合結束時，或生命低於 40% 時，消耗一層回復 雨書欣最大生命×40%。受到致命傷時立刻消耗所有百草擋下，但回復量減半。'],
    ['草毒一體','受過百草治療的人，下回合開始獲得一層「藥草學」（最多一層）。攻擊敵人時消耗，轉成敵人身上不可清除的「毒草」（單一敵人最多四層）：每層在回合結束額外結算 10% 中毒（不消耗中毒），並使牠受到的真實傷害（包含中毒）+10%。'] ],
  init:c=>{ c.yxFrom=0; c.yxTo=0; },
  res:c=>`百草 ${allies.map(a=>a.alive?a.yxGrass||0:'—').join('／')}・毒草 ${E().map(e=>e.yxWeed||0).join('／')}${c.yxTo>state.turn||yxDetox()?`・解毒 ${yxDetox()?c.yxTo-state.turn+1:'下回合'}`:''}`,
  turnStart(c){ aliveAllies().forEach(a=>{ if(!a.yxHealed) return; a.yxHealed=false; if(!a.yxHerb){ a.yxHerb=1; floatText(a,'藥草學','info'); } }); },
  onDamage(self,src,tgt,info){ if(info.dot||!src.yxHerb||tgt.isAlly||!tgt.alive||(tgt.yxWeed||0)>=YX_WEED) return;
    src.yxHerb=0; tgt.yxWeed=(tgt.yxWeed||0)+1; noteDebuff(tgt); floatText(tgt,`毒草 ${tgt.yxWeed}`,'info'); log(`🌱 ${src.name} 的藥草學轉成 ${tgt.name} 的毒草（${tgt.yxWeed}/${YX_WEED}）`); },
  roundEnd(){ aliveAllies().forEach(a=>{ if(a.yxGrass>0) yxCure(a,1,1,'回合結束'); }); },
  skills:['yxS1','yxS2'], ult:'yxUlt',
  look:{hair:['#a7d7b5','#1f5136'],eye:'#2f855a',outfit:'#f3faf4',trim:'#4fb477',accent:'#d9a6e8',
    front:`<path d="M84 58 q12 6 6 20 q-14 -4 -6 -20z" fill="#7bcf96" stroke="#1f5136"/><path d="M16 90 q8 -10 14 2" stroke="#4fb477" stroke-width="3" fill="none"/>`} };

Object.assign(SKILLS,{
  yxS1:{ name:'萬草皆為藥', attack:true, desc:()=>'全體 攻擊×175% 物理傷害，賦予兩層中毒（持續兩回合）。我方中毒傷害 +15%、免傷 15%，持續兩回合。每人獲得兩層百草。',
    use(c){ E().forEach(e=>{ dealDamage(c,e,1.75); addPoison(e,2,2,c); });
      teamBuff({key:'yxS1',name:'草藥',turns:2,good:true,mods:{poisonDmg:.15,dr:.15}});
      aliveAllies().forEach(a=>{ a.yxGrass=YX_GRASS; floatText(a,`百草 ${YX_GRASS}`,'info'); }); } },
  yxS2:{ name:'解毒', desc:()=>'下回合開始，每回合行動格 +1，我方每人可以連續行動三次，持續三回合。',
    use(c){ if(!yxDetox()) c.yxFrom=state.turn+1; c.yxTo=state.turn+3; floatText(c,'解毒','info'); log(`🍵 ${c.name}【解毒】到第 ${c.yxTo} 回合：行動格 +1，每人可以行動三次`); } },
  yxUlt:{ name:'自然之力', attack:true, desc:()=>'全體 攻擊×600% 物理傷害，並立刻結算敵方中毒（方赫的領域內不會消耗）。我方獲得「毒性理解」三回合：中毒傷害 +25%、中毒爆傷 +35%。',
    use(c){ E().forEach(e=>dealDamage(c,e,6,{ult:true,label:'大招'})); E().forEach(e=>poisonSettle(e));
      teamBuff({key:'yxUlt',name:'毒性理解',turns:3,good:true,mods:{poisonDmg:.25,poisonCd:.35}}); } },
});
