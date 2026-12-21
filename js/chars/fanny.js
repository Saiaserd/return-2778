'use strict';
// 芬妮（2.9下半）——能量卡角色：用行動點打能量卡存能量，技能改用能量施放
// 能量與能量卡全隊共用，系統在 js/systems/energy.js
CHARS.fanny={ name:'芬妮', ver:'2.9下半', star:5, elem:'水', gender:'女性', tags:'副輸出/能量點數', color:'#38bdf8',
  hp:1000, atk:115, def:50, cr:.15, cd:.6,
  energyCard:true, ultCost:10, ultMax:30,   // 大招靠「累積消耗能量點」：滿 10 點可放
  passives:[
    ['水與平衡','無法直接釋放技能1、2，改由「能量技能序列」自動施放：部署能量卡角色數～角色數×2 張技能，由左到右消耗全隊共用的能量，放完一輪還有能量就從頭再來。每回合提供兩張 1～4 點能量卡給全隊共用，打出要花 1 行動點，不算任何角色的技能次數。我方打出偶數點：全體攻擊 +25%（一回合）；打出奇數點：自身爆傷 +40%。'],
    ['以水重塑','每回合開始，若全隊能量卡總點數低於「能量卡角色數×3」，改寫其中一張，使它不會是 1 點。'] ],
  init:c=>{ c.cards=[0,0]; c.cardUsed=[true,true]; },
  res:c=>`${enRes()}・大招 ${Math.min(c.ult,10)}/10${hasBuff(c,'fnEcho')?'・再現':''}${hasBuff(c,'fnSync')?'・協調':''}`,
  turnStart(){ enDeal(); },
  onEnergyGain(c,who,v){
    if(v%2===0){ teamBuff({key:'fnEven',name:'水衡',turns:1,good:true,mods:{atkPct:.25}}); log('　偶數點：我方全體攻擊 +25%（一回合）'); }
    else { addBuff(c,{key:'fnOdd',name:'水衡・奇',turns:999,good:true,mods:{critDmg:.4}}); log('　奇數點：芬妮爆傷 +40%'); }
  },
  projInit:enProjInit,
  skills:['fnC0','fnC1','fnS1','fnS2'], ult:'fnUlt' };

function fnWrath(c,echo){
  const boost=state.enUsed>fnEnergyChars()*2, m=2.05*(boost?1.45:1);
  E().forEach(e=>dealDamage(c,e,m,{type:'magic',base:c.atk,label:(echo?'再現':'')+(boost?'・倍率 +45%':'')}));
}

Object.assign(SKILLS,{
  fnC0:fnCardSkill(0), fnC1:fnCardSkill(1),
  fnS1:{ name:'水換', ...enCost(2), enOnce:true,
    desc:c=>`消耗 2 點全隊能量（不耗行動點）。一卡：每回合只放一次。我方全體爆率 +35%，並依本回合打出的能量點數（最多 12）×3% 獲得穿透，持續兩回合。${c?`（能量 ${state.en}・本回打出 ${state.enPlayed}）`:''}`,
    use(c){ fnSpend(c,2); const pen=Math.min(12,state.enPlayed)*.03;
      teamBuff({key:'fnSwap',name:'水換',turns:2,good:true,mods:{critRate:.35,pen}}); log(`　我方爆率 +35%、穿透 +${pct(pen)}（兩回合）`); } },
  fnS2:{ name:'水怒', ...enCost(3), attack:true,
    desc:c=>`消耗 3 點全隊能量（不耗行動點）。群體 基礎攻擊×205% 魔法傷害；本回合使用的能量超過「能量卡角色數×2」時倍率提高 45%。${c&&hasBuff(c,'fnEcho')?'（再現中：釋放後自動再放一次）':''}`,
    use(c){ fnSpend(c,3); fnWrath(c,false);
      if(hasBuff(c,'fnEcho')&&E().length){ log(`💧 ${c.name}【再現】水怒自動再放一次`); fnWrath(c,true); } } },
  fnUlt:{ name:'浪潮之息', attack:true, freeUlt:true,
    desc:()=>`（累積消耗能量 10 點可釋放，不耗行動點）全體 攻擊×500% 魔法傷害；我方獲得兩回合「協調」（分配的能量卡 +1 點），且自身獲得兩回合「再現」（期間每次釋放技能2 都自動再放一次）。`,
    use(c){ E().forEach(e=>dealDamage(c,e,5,{type:'magic',ult:true,label:'大招'}));
      teamBuff({key:'fnSync',name:'協調',turns:2,good:true}); addBuff(c,{key:'fnEcho',name:'再現',turns:2,good:true,dispellable:false}); log('　我方獲得協調（能量卡 +1 點），水怒獲得再現，皆兩回合'); } },
});
fnCardNames('fnC','fanny');
