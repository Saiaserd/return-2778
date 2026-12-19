'use strict';
// 摩斯（3.1上半）土系 男性・185 公分・26 歲・能量／治療。和莫爾斯（morse）是不同角色
// 能量與能量卡全隊共用，系統在 js/systems/energy.js；技能改用能量施放
const MX_TIER=[15,30,45,60];
function mxPower(c){ const k=MX_TIER.filter(n=>c.enTotal>=n).length; if(!k) return;
  aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='mxCode'); if(b) b.mods={atkPct:k*.03}; else addBuff(a,{key:'mxCode',name:'破解',turns:9999,good:true,dispellable:false,mods:{atkPct:k*.03}}); });
  if(k>c.enTier){ c.enTier=k; log(`📡 ${c.name}【破解】累積 ${c.enTotal} 點能量：全體攻擊 +${k*3}%`); } }
const mxHeal=(c,m)=>aliveAllies().forEach(a=>heal(c,a,stat(c,'atk')*m));

CHARS.moss={ name:'摩斯', ver:'3.1上半', star:5, elem:'土', gender:'男性', tags:'能量點數/治療', color:'#b08d57',
  hp:1050, atk:112, def:60, cr:.1, cd:.5, energyCard:true, ultCost:6, ultMax:18,   // 大招：累積消耗 6 點能量
  passives:[
    ['回聲','無法直接釋放技能1、2，改由「能量技能序列」自動施放：部署能量卡角色數～角色數×2 張技能，由左到右消耗全隊共用的能量，放完一輪還有能量就從頭再來。每回合提供兩張 1～4 點能量卡給全隊共用，打出要花 1 行動點，不算任何角色的技能次數。我方每消耗 1 點能量，自身治療量 +1%（最多 30%）；我方每次獲得治療，能量角色傷害 +10%（一回合，不疊加）。'],
    ['破解','我方打出的能量點數累積到 15／30／45／60 時，全體攻擊力 +3／6／9／12%。'] ],
  init:c=>{ c.cards=[0,0]; c.cardUsed=[true,true]; c.enSpent=0; c.enTotal=0; c.enTier=0; c.healUp=0; },
  res:c=>`${enRes()}・大招 ${Math.min(c.ult,6)}/6・累積 ${c.enTotal}/60・治療 +${pct(c.healUp)}`,
  turnStart(c){ recalcAllHp(); enDeal(); mxPower(c); },   // recalcAllHp：【加密】的生命上限到期後收回
  onEnergyGain(c,who,n){ c.enTotal+=n; mxPower(c); },
  onEnergySpend(c,who,n){ c.enSpent+=n; c.healUp=Math.min(.3,c.enSpent*.01); if(hasBuff(c,'mxUlt')) mxHeal(c,.35); },
  projInit:enProjInit,
  skills:['mxC0','mxC1','mxS1','mxS2'], ult:'mxUlt' };

const mxSkill=o=>({ ...enCost(2), ...o });
Object.assign(SKILLS,{
  mxC0:fnCardSkill(0), mxC1:fnCardSkill(1),
  mxS1:mxSkill({ name:'加密', desc:c=>`消耗 2 點全隊能量（不耗行動點）。我方全體生命上限 +8%（兩回合），並回復 攻擊×100% 生命。${c?`（能量 ${state.en}）`:''}`,
    use(c){ fnSpend(c,2); teamBuff({key:'mxHp',name:'加密',turns:2,good:true,mods:{hpPct:.08}}); recalcAllHp(); mxHeal(c,1); } }),
  mxS2:mxSkill({ name:'解密', desc:c=>`消耗 2 點全隊能量（不耗行動點）。敵方全體對我方傷害 -20%、防禦 -10%，整場有效。${c?`（能量 ${state.en}）`:''}`,
    use(c){ fnSpend(c,2); E().forEach(e=>addBuff(e,{key:'mxWeak',name:'解密',turns:9999,good:false,mods:{dmgPct:-.2,defPct:-.1}})); } }),
  mxUlt:{ name:'摩斯電碼', attack:true, freeUlt:true, desc:()=>'（累積消耗能量 6 點可釋放，不耗行動點）對單體造成 攻擊×400% 物理傷害。三回合內我方每消耗一次能量，全體回復 攻擊×35% 生命。',
    use(c){ dealDamage(c,T(),4,{ult:true,label:'大招'}); addBuff(c,{key:'mxUlt',name:'摩斯電碼',turns:3,good:true,dispellable:false}); } },
});
fnCardNames('mxC','moss');
