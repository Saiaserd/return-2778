'use strict';
// 甜心氣球（3.2下半）暗系 女性・輔助／增益／調節
// 甜心夢：每回合隨機一個技能得到調節二；每次獲得調節，全隊基礎攻擊 +15%（不疊加、整場有效）
// 同步歡樂：魔法傷害隊友拿到甜心氣球的增益 ×2；每名魔法傷害隊友讓她開局 +1 大招點
// 調節的「雙倍效果」：有調節 ×2、大招期間 ×4（再疊魔法隊友 ×2）
const balMagicCache={};
function balIsMagic(id){   // 技能／大招說明裡寫「魔法傷害」就算魔法傷害角色
  if(id in balMagicCache) return balMagicCache[id];
  const d=CHARS[id]; let txt='';
  [...d.skills,d.ult].forEach(k=>{ const s=SKILLS[k]; if(!s) return; try{ txt+=typeof s.desc==='function'?s.desc(null):s.desc||''; }catch(e){} });
  return balMagicCache[id]=/魔法傷害/.test(txt);
}
const balUlt=c=>hasBuff(c,'balUlt');
const balAdj=(c,key)=>balUlt(c)||c.balAdj===key;            // 這次施放有沒有調節
const balK=(c,key)=>balAdj(c,key)?(balUlt(c)?4:2):1;         // 調節的倍數效果
const balAllyK=a=>a.id!=='balloon'&&balIsMagic(a.id)?2:1;     // 同步歡樂：魔法傷害隊友 ×2
// 甜心夢：獲得調節 → 全隊基礎攻擊 +15%（魔法隊友 30%）
function balDream(c){
  aliveAllies().forEach(a=>{ const v=.15*balAllyK(a); const b=a.buffs.find(x=>x.key==='balDream');
    if(b) b.mods={atkPct:v}; else addBuff(a,{key:'balDream',name:'甜心夢',turns:9999,good:true,dispellable:false,mods:{atkPct:v}}); });
}
// 調節等級：隨機到的技能是調節二；大招期間兩個技能都有調節，全隊也獲得調節二
(function(){ const base=adjLevel;
  adjLevel=function(c,key){ let lv=base(c,key);
    if(c.id==='balloon'&&balAdj(c,key)) lv=Math.max(lv,2);
    else if(c.id!=='michiko'&&allies.some(a=>a.id==='balloon'&&a.alive&&balUlt(a))) lv=Math.max(lv,2);
    return Math.min(dsSteps(c)?4:3,lv); }; })();

CHARS.balloon={ name:'甜心氣球', ver:'3.2下半', star:5, elem:'暗', gender:'女性', tags:'輔助/增益/調節', color:'#f0abfc',
  hp:1000, atk:110, def:55, cr:.1, cd:.5,
  passives:[
    ['甜心夢','每回合開始，技能1 或技能2 隨機一個獲得調節二。每當獲得調節時，我方全體基礎攻擊力 +15%（不疊加，整場有效）。'],
    ['同步歡樂','魔法傷害隊友獲得甜心氣球的增益為兩倍。每有一名魔法傷害隊友，開局甜心氣球大招點 +1。'] ],
  init:c=>{ c.balAdj=null; c.balCard=false; c.balBack=false; },
  res:c=>`調節：${balUlt(c)?'兩技能（四倍）':c.balAdj?SKILLS[c.balAdj].name:'無'}${c.balCard?'・甜心氣球卡可用':''}・魔法隊友 ${allies.filter(a=>a!==c&&balIsMagic(a.id)).length} 名`,
  battleStart(c){ const n=allies.filter(a=>a!==c&&balIsMagic(a.id)).length;
    if(n){ addUlt(c,n); log(`🎈 ${c.name}【同步歡樂】${n} 名魔法傷害隊友，大招點 +${n}`); } },
  turnStart(c){
    if(c.balBack&&!balUlt(c)){ c.balBack=false; addUlt(c,1); floatText(c,'大招點 +1','info'); log(`🎈 ${c.name}【歡樂氣球】結束，返還一點大招點`); }
    c.balAdj=c.skills[Math.random()<.5?0:1]; c.balCard=balUlt(c);
    log(`🎈 ${c.name}【甜心夢】本回合 ${SKILLS[c.balAdj].name} 獲得調節二`); balDream(c);
  },
  skills:['balS1','balS2'], ult:'balUlt' };

// 白氣球的對象：玩家點選的隊友；沒選就給攻擊力最高的隊友（同分優先魔法傷害），沒有就自己
const balPick=c=>state.allyPick||aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')*balAllyK(b)-stat(a,'atk')*balAllyK(a))[0]||c;

Object.assign(SKILLS,{
  balS1:{ name:'白氣球', desc:c=>`指定一名隊友（點隊友頭像選擇；沒選就給攻擊力最高者）獲得 魔法攻擊 +12%、爆擊率 +15%、爆擊傷害 +20%，持續兩回合。有調節時效果 ×2（大招期間 ×4），魔法傷害隊友再 ×2。${c&&c.balAdj==='balS1'?'（本回合有調節）':''}`,
    use(c){ const t=balPick(c), k=balK(c,'balS1')*balAllyK(t);
      addBuff(t,{key:'balWhite',name:'白氣球',turns:2,good:true,mods:{atkPct:.12*k,critRate:.15*k,critDmg:.2*k}});
      log(`🎈 ${t.name} 獲得白氣球 ×${k}：攻擊 +${Math.round(12*k)}%、爆率 +${Math.round(15*k)}%、爆傷 +${Math.round(20*k)}%`); } },
  balS2:{ name:'黑氣球', attack:true, desc:c=>`群體 攻擊×200% 魔法傷害，敵人魔法防禦 -10%、造成的傷害 -10%，持續兩回合。有調節時負面效果 ×2（大招期間 ×4）。${c&&c.balAdj==='balS2'?'（本回合有調節）':''}`,
    use(c){ const k=balK(c,'balS2');
      E().forEach(e=>{ dealDamage(c,e,2,{type:'magic'}); if(e.alive) addBuff(e,{key:'balBlack',name:'黑氣球',turns:2,good:false,mods:{magDefDown:.1*k,dmgPct:-.1*k}}); });
      if(k>1) log(`🎈 黑氣球調節 ×${k}：敵人魔防 -${10*k}%、傷害 -${10*k}%`); } },
  balUlt:{ name:'歡樂氣球', desc:()=>`自身進入兩回合「歡樂氣球」：兩個技能必定有調節，且調節效果從兩倍變成四倍；我方全體也獲得調節二效果。期間每回合可以打出一張特殊卡「甜心氣球」（不佔行動格），給一名隊友一點大招點。結束後返還一點大招點。`,
    use(c){ addBuff(c,{key:'balUlt',name:'歡樂氣球',turns:2,good:true,dispellable:false}); c.balCard=true; c.balBack=true; balDream(c);
      banner('甜心氣球・歡樂氣球',CHARS.balloon.color,true); log(`🎈 ${c.name} 進入【歡樂氣球】：兩技能必定調節（四倍）、全隊調節二`); } },
});

// 特殊卡「甜心氣球」：給玩家點選的隊友；沒選就給大招點最接近滿的隊友（還沒滿的）一點大招點
const balCardOk=u=>!CHARS[u.id].coreUlt&&u.ult<ultCap(u);
const balCardTarget=c=>{ const s=state.allyTarget; return s&&s!==c&&s.alive&&allies.includes(s)&&balCardOk(s)?s:aliveAllies().filter(a=>a!==c&&balCardOk(a)).sort((a,b)=>(b.ult/ultCost(b))-(a.ult/ultCost(a)))[0]; };
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'balloon', aim:()=>'mate', mateOk:balCardOk, ok:()=>{ const c=findAlly('balloon'); return c&&c.balCard&&state.phase==='plan'&&!!balCardTarget(c); },
  html:()=>{
    return `<button class="card spcard bal-card" title="甜心氣球：給一名隊友一點大招點。不佔行動格。"><span class="spgem"></span><b>甜心氣球</b><small>隊友大招點 +1</small><em>特殊</em></button>`; },
  use:()=>{ const c=findAlly('balloon'), t=balCardTarget(c); if(!c||!t) return; c.balCard=false; addUlt(t,1);
    if(typeof vfxOn==='function'&&vfxOn()) CHARFX.balloon?.card?.(c,t);
    floatText(t,'大招點 +1','info'); log(`🎈 特殊卡【甜心氣球】${t.name} 大招點 +1`); fixPlan(); render(); } });
