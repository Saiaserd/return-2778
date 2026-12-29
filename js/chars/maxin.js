'use strict';
// 馬克辛（3.4下半）木系 男性・異常／大招／增益／輸出
// 碎花常：敵人身上的 debuff 層數（e.mxF，最多 200，不可清除）。我方任何攻擊打到敵人 +1 層（馬克辛自己在「顧花」期間 +2）
//         馬克辛的大招傷害 +0.6%×目標層數
// 異錯卡：每疊一次碎花常 +1 鱗片；鱗片 15/25/35/45/55/65/75 → 每回合開始發 1~7 張特殊卡「苦苦片」
//         有碎花常的敵人處於「幽夢」：受到我方大招與追擊傷害 +25%
// 苦苦片：不佔行動格、視作大招；基礎攻擊×50%（大招後兩回合 65%）魔法傷害，目標每層碎花常 +1% 傷害
const MX_MAX=200, MX_TH=[15,25,35,45,55,65,75];
const mxOn=()=>allies.find(a=>a.id==='maxin'&&a.alive);
const mxCards=c=>MX_TH.filter(t=>c.scale>=t).length;
function mxAdd(c,e,n){
  if(!e||e.isAlly||!e.alive) return;
  const was=e.mxF||0; e.mxF=Math.min(MX_MAX,was+n); c.scale=(c.scale||0)+1;
  if(!was) addBuff(e,{key:'mxFlower',name:'碎花常・幽夢',turns:999,good:false,dispellable:false,silent:true});
}
// 幽夢：有碎花常的敵人受到大招／追擊傷害 +25%
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    if(src&&src.isAlly&&tgt&&!tgt.isAlly&&(tgt.mxF||0)>0&&(opt.ult||opt.ultLike||opt.chase)&&mxOn()) opt={...opt,dmgBonus:(opt.dmgBonus||0)+.25};
    return base(src,tgt,mult,opt);
  }; })();
// 纏繞花：技能附加 基礎攻擊×(層數×20%)% 魔法傷害
function mxVine(c,t){ if(!hasBuff(c,'mxVine')||!t||!t.alive||!(t.mxF>0)) return; dealDamage(c,t,t.mxF*.002,{type:'magic',base:c.atk,extra:true,label:'纏繞花'}); }

CHARS.maxin={ name:'馬克辛', ver:'3.4下半', star:5, elem:'木', gender:'男性', tags:'異常/大招/增益/輸出', color:'#4ade80',
  hp:1000, atk:130, def:50, cr:.12, cd:.6,
  passives:[
    ['碎花常','碎花常是敵人身上的負面狀態，不可被清除，最多 200 層。我方以任何方式攻擊到敵人時疊加一層。目標每有一層碎花常，馬克辛的大招傷害 +0.6%。'],
    ['異錯卡','每疊加一次碎花常，自身獲得一層鱗片。鱗片達 15／25／35／45／55／65／75 層時，每回合開始發給自己 1／2／3／4／5／6／7 張特殊卡「苦苦片」。<br>擁有碎花常的敵人處於「幽夢」：受到大招與追擊傷害 +25%。'] ],
  init:c=>{ Object.assign(c,{scale:0,kk:0}); },
  res:c=>{ const t=T(); return `鱗片 ${c.scale}・苦苦片 ${c.kk} 張（每回合 ${mxCards(c)}）${t&&t.mxF?`・${t.name} 碎花常 ${t.mxF}/200`:''}`; },
  dmgMod:(c,t,opt)=>((opt.ult||opt.ultLike)&&t?.006*(t.mxF||0):0)+(hasBuff(c,'mxUltB')&&(opt.type||'phys')==='magic'?.1:0),
  turnStart(c){ c.kk=mxCards(c)+(c.mxBonus||0); c.mxBonus=0; if(c.kk) log(`🌺 ${c.name}【異錯卡】鱗片 ${c.scale}，獲得 ${c.kk} 張苦苦片`); },
  onDamage(c,src,tgt){ if(!tgt||tgt.isAlly) return; mxAdd(c,tgt,src===c&&hasBuff(c,'mxVine')?2:1); },
  skills:['xnS1','xnS2'], ult:'xnUlt' };

Object.assign(SKILLS,{
  xnS1:{ name:'木棉花', attack:true, desc:()=>'單體 攻擊×200% 魔法傷害，自身獲得「收穫」：穿透 +20%，持續兩回合。',
    use(c){ const t=T(); if(t){ dealDamage(c,t,2,{type:'magic'}); mxVine(c,t); }
      addBuff(c,{key:'mxHarvest',name:'收穫',turns:2,good:true,mods:{pen:.2}}); } },
  xnS2:{ name:'纏繞花', desc:()=>'自身獲得兩回合「顧花」：自己攻擊疊加的碎花常翻倍，且木棉花與大招額外造成 基礎攻擊×(目標碎花常層數×20%)% 的附加魔法傷害。',
    use(c){ addBuff(c,{key:'mxVine',name:'顧花',turns:2,good:true}); log(`🌺 ${c.name}【纏繞花】顧花兩回合`); } },
  xnUlt:{ name:'大招', desc:()=>'群體 攻擊×650% 魔法傷害，並立刻給敵人 +10 層碎花常；敵人防禦 -30%、自身魔法傷害 +10%、苦苦片倍率變為 65%，持續兩回合。',
    use(c){ E().forEach(e=>{ dealDamage(c,e,6.5,{type:'magic',ult:true,label:'大招'}); mxVine(c,e); });
      E().forEach(e=>{ mxAdd(c,e,10); addBuff(e,{key:'mxBreak',name:'碎花・破防',turns:2,good:false,mods:{physDefDown:.3,magDefDown:.3}}); });
      addBuff(c,{key:'mxUltB',name:'大招・碎花',turns:2,good:true}); } },
});

// 特殊卡「苦苦片」
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'maxin', ok:()=>{ const c=findAlly('maxin'); return c&&c.kk>0&&state.phase==='plan'&&!!T(); },
  html:()=>{ const c=findAlly('maxin'), t=T(), p=hasBuff(c,'mxUltB')?65:50;
    return `<button class="card spcard mx-card" title="苦苦片：不佔行動格，視作大招。對 ${t?t.name:'目標'} 造成 基礎攻擊×${p}% 魔法傷害，每層碎花常 +1% 傷害。"><span class="spgem"></span><b>苦苦片 ×${c.kk}</b><small>${t?`${t.name} 碎花 ${t.mxF||0}`:''}</small><em>特殊</em></button>`; },
  use:()=>{ const c=findAlly('maxin'), t=T(); if(!c||!t||c.kk<=0) return; c.kk--;
    if(typeof vfxOn==='function'&&vfxOn()) CHARFX.maxin?.card?.(c,t);
    dealDamage(c,t,hasBuff(c,'mxUltB')?.65:.5,{type:'magic',ult:true,base:c.atk,dmgBonus:.01*(t.mxF||0),label:'苦苦片'});
    if(!E().length){ state.plan=[]; render(); waveCleared(); return; }
    fixPlan(); render(); } });
