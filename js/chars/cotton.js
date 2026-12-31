'use strict';
// 碎棉絲（3.4上半）水系 女性・餘暉／生存／增益
// 細拿之絲：在場時餘暉上限 +5，開場立即 +3 餘暉；我方任何方式獲得餘暉時，自動施放一次技能1（每回合最多三次）
// 棉絲構織網：我方護盾總量每 500 點，我方全體爆率 +2%、爆傷 +3.5%（最多 35%／60%）；
//             每補兩次盾（建構網，自動施放也算）自身大招點 +1
//             回合結束時護盾總量 ≥1500／3500／6000，下回合開始注入 2／4／6 點餘暉
// 自動施放的技能1 不算行動、不給大招點
const ctOn=()=>allies.find(a=>a.id==='cotton'&&a.alive);
const ctShield=()=>aliveAllies().reduce((s,a)=>s+(a.shield||0),0);
const ctCrit=()=>{ const k=Math.floor(ctShield()/(100*NUMK)); return {cr:Math.min(.35,k*.02),cd:Math.min(.6,k*.035)}; };
// 傷害掛勾：棉絲構織網的爆擊、庫柏的增傷（物理、魔法都算）、交錯的命運的餘暉增傷
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const c=ctOn();
    if(c&&src&&tgt&&!tgt.isAlly){
      if(src.isAlly){ const k=ctCrit(); if(k.cr||k.cd) opt={...opt,critRateBonus:(opt.critRateBonus||0)+k.cr,critDmgBonus:(opt.critDmgBonus||0)+k.cd};
        if(hasBuff(tgt,'ctKoob')) opt={...opt,dmgBonus:(opt.dmgBonus||0)+.15}; }
      if((src.isGlow||opt.glow)&&hasBuff(tgt,'ctFate')) opt={...opt,dmgBonus:(opt.dmgBonus||0)+.15};
    }
    return base(src,tgt,mult,opt);
  }; })();
// 細拿之絲：我方獲得餘暉 → 自動施放技能1
(function(){ const base=addGlow;
  addGlow=function(n,from){ const g0=state.glow; base(n,from); const c=ctOn();
    if(!c||state.glow<=g0||c.ctAuto) return;
    if(c.ctTurn!==state.turn){ c.ctTurn=state.turn; c.ctN=0; }
    if(c.ctN>=3) return; c.ctN++;
    react(()=>{ if(!c.alive) return; c.ctAuto=true; log(`🕸 ${c.name}【細拿之絲】我方獲得餘暉，自動施放 建構網（本回合 ${c.ctN}/3）`); SKILLS.ctS1.use(c); c.ctAuto=false; });
  }; })();
// 保護夢：無法被上負面狀態
(function(){ const base=addBuff;
  addBuff=function(u,b){ if(u&&u.isAlly&&b&&b.good===false&&hasBuff(u,'ctDream')){ floatText(u,'保護夢','info'); return; } return base(u,b); }; })();

CHARS.cotton={ name:'碎棉絲', ver:'3.4上半', star:5, elem:'水', gender:'女性', tags:'餘暉/生存/增益', color:'#7dd3fc',
  hp:1050, atk:115, def:55, cr:.1, cd:.5,
  passives:[
    ['細拿之絲','在場時我方餘暉上限 +5，入場立即獲得三點餘暉。我方以任何方式獲得餘暉時，碎棉絲立刻自動施放一次技能1（每回合最多三次）。'],
    ['棉絲構織網','我方護盾總量每 500 點，我方全體爆擊率 +2%、爆擊傷害 +3.5%（最多 35%／60%）。回合結束時依護盾總量（≥1500／3500／6000）在下回合開始注入 2／4／6 點餘暉。<br>碎棉絲每補兩次盾（施放建構網，自動施放也算），自身大招點 +1。'] ],
  init:c=>{ Object.assign(c,{ctN:0,ctTurn:-1,ctAuto:false,ctNext:0,ctShields:0}); },
  res:c=>{ const k=ctCrit(); return `餘暉 ${state.glow||0}/${glowCap()}・護盾 ${ctShield()}（爆率 +${Math.round(k.cr*100)}%、爆傷 +${(k.cd*100).toFixed(1)}%）・自動建構網 ${c.ctTurn===state.turn?c.ctN:0}/3・補盾 ${c.ctShields||0}/2${c.ctNext?`・下回合餘暉 +${c.ctNext}`:''}`; },
  battleStart(c){ addGlow(3,c); log(`🕸 ${c.name}【細拿之絲】入場，餘暉上限 +5、餘暉 +3`); },
  turnStart(c){
    if(hasBuff(c,'ctDream')){ state.glowCapBonus=(state.glowCapBonus||0)+5; log(`🕸 ${c.name}【保護夢】餘暉上限 +5`); addGlow(2,c); }
    if(c.ctNext){ const n=c.ctNext; c.ctNext=0; log(`🕸 ${c.name}【棉絲構織網】護盾轉為 ${n} 點餘暉`); addGlow(n,c); }
  },
  roundEnd(c){ const s=ctShield(); c.ctNext=s>=1200*NUMK?6:s>=700*NUMK?4:s>=300*NUMK?2:0; },
  skills:['ctS1','ctS2'], ult:'ctUlt' };

Object.assign(SKILLS,{
  ctS1:{ name:'建構網', desc:()=>'給予我方全體 攻擊×200% 的護盾（每人護盾最多 攻擊×1050%），並注入兩點餘暉。',
    use(c){ const a=stat(c,'atk'), cap=a*10.5;
      aliveAllies().forEach(t=>giveShield(t,Math.max(0,Math.min(a*2,cap-(t.shield||0)))));
      if(++c.ctShields>=2){ c.ctShields=0; addUlt(c,1); log(`🕸 ${c.name}【棉絲構織網】補盾兩次，大招點 +1`); }
      addGlow(2,c); } },
  ctS2:{ name:'庫柏', attack:true, desc:()=>'單體 攻擊×190% 魔法傷害；敵人物理與魔法防禦 -20%，且我方對牠的物理與魔法傷害 +15%，持續兩回合。注入兩點餘暉。',
    use(c){ const t=T(); if(t){ dealDamage(c,t,1.9,{type:'magic'}); if(t.alive) addBuff(t,{key:'ctKoob',name:'庫柏',turns:2,good:false,mods:{magDefDown:.2,physDefDown:.2}}); } addGlow(2,c); } },
  ctUlt:{ name:'交錯的命運', desc:()=>'清除我方所有負面狀態，給予我方全體三回合「保護夢」：無法被上負面狀態，每回合開始餘暉上限 +5 並注入兩點餘暉。敵方全體抗暴率 -20%（我方對牠爆率 +20%），且餘暉對牠的傷害 +15%，持續三回合。',
    use(c){ purify(); aliveAllies().forEach(a=>addBuff(a,{key:'ctDream',name:'保護夢',turns:3,good:true,dispellable:false}));
      E().forEach(e=>addBuff(e,{key:'ctFate',name:'交錯的命運',turns:3,good:false,mods:{critResDown:.2}}));
      log(`🕸 ${c.name}【交錯的命運】淨化我方，保護夢三回合；敵方抗暴 -20%、餘暉傷害 +15%`); } },
});
