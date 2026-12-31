'use strict';
// 羅麗塔（2.5上半）
const LO_STEP=400*NUMK, LO_MAX=16, LO_TURN=6;   // 每 400×NUMK 點血量一層鬼魂，最多持有 16 層，每回合最多獲得 6 層
function loGain(c){ if(c.ghost>=LO_MAX||c.ghostTurn>=LO_TURN) return; c.ghost++; c.ghostTurn++; floatText(c,'鬼魂 +1','info'); }   // 超過的部分不保留
CHARS.lolita={ name:'羅麗塔', ver:'2.5上半', star:5, elem:'土', gender:'女性', tags:'生存/燒血/增益', color:'#c4b5fd',
  hp:1150, atk:100, def:70, cr:.1, cd:.5,
  passives:[
    ['鬼玩人',`開局獲得三層鬼魂。我方全體每失去共 ${LO_STEP} 點血量獲得一層鬼魂；敵方累積造成 ${LO_STEP} 點傷害也獲得一層。每回合最多獲得 ${LO_TURN} 層，最多持有 ${LO_MAX} 層。新回合開始時持續消耗鬼魂，直到全隊生命補滿或鬼魂用完；每層鬼魂為全隊恢復 羅麗塔生命值×10%。`],
    ['陰陽平衡','我方全體生命上限 +10%，入場時我方全體損失當前 20% 生命。每消耗一層鬼魂，我方最大生命 +5%（最多 +50%）。只要還有鬼魂，我方角色生命歸零時不會倒下，立刻消耗鬼魂補血，直到該角色補滿或鬼魂用完。'] ],
  init:c=>{ c.ghost=3; c.ghostTurn=0; c.lossAcc=0; c.enemyAcc=0; c.exorAcc=0; c.ghostUsed=0; },
  battleStart(c){ state.teamHpPct=.1; recalcAllHp(); log(`👻 ${c.name}【陰陽平衡】全隊生命上限 +10%，入場損失 20% 生命`); allies.forEach(a=>burnHp(a,.2)); },
  res:c=>`鬼魂 ${c.ghost}/${LO_MAX}・全隊生命 +${pct(state.teamHpPct||0)}${hasBuff(c,'exorcise')?'・除魔':''}`,
  onTeamHpLoss(self,who,n,byEnemy){
    const step=2000*HPK;   // 除魔的大招點
    self.lossAcc+=n; while(self.lossAcc>=LO_STEP){ self.lossAcc-=LO_STEP; loGain(self); }
    if(byEnemy){ self.enemyAcc+=n; while(self.enemyAcc>=LO_STEP){ self.enemyAcc-=LO_STEP; loGain(self); } }
    if(hasBuff(self,'exorcise')){ self.exorAcc+=n; while(self.exorAcc>=step){ self.exorAcc-=step; addUlt(self,1); floatText(self,'大招點 +1','info'); } }
    if(hasBuff(who,'lolJoy')) who.lolCd=(who.lolCd||0)+n/(100*HPK)*.005;
  },
  turnStart(c){
    c.ghostTurn=0;
    const n=loGhostHeal(c,aliveAllies()); if(n) log(`👻 ${c.name}【鬼玩人】消耗 ${n} 層鬼魂，為全隊補血`);
  },
  skills:['loliS1','loliS2'], ult:'loliUlt',
  look:{hair:['#ede9fe','#5b21b6'],eye:'#dc2626',outfit:'#1e1b4b',trim:'#c4b5fd',accent:'#f9a8d4',
    front:`<path d="M80 60 q6 -10 12 0 v16 l-3 -3 l-3 3 l-3 -3 l-3 3z" fill="#f5f3ff" opacity=".85" stroke="#a78bfa"/><circle cx="84" cy="64" r="1.2"/><circle cx="88" cy="64" r="1.2"/>`} };

// 消耗鬼魂補血：一層一層用，直到 who 裡的人都補滿或鬼魂用完；每層全隊都恢復 羅麗塔生命 ×10%。回傳用掉的層數
function loGhostHeal(c,who){
  const k=1+(c.wmods?mod(c,'healPct')+(c.healUp||0):0); let n=0, sum=0;
  while(c.ghost>0&&who.some(a=>a.hp+sum*k<a.maxHp)){
    c.ghost--; c.ghostUsed++; n++;
    state.teamHpPct=.1+Math.min(.5,c.ghostUsed*.05); recalcAllHp();   // 生命上限增加時，現有生命也一起增加
    sum+=c.maxHp*.1;
  }
  if(n){ floatText(c,`鬼魂 -${n}`,'info'); aliveAllies().forEach(a=>{ if(a.hp<a.maxHp) heal(c,a,Math.min(sum,(a.maxHp-a.hp)/k)); }); }
  return n;
}
// 生命歸零時：還有鬼魂就不倒下（羅麗塔自己也算）
function loGhostSave(t){
  const c=allies.find(a=>a.id==='lolita'&&a.alive); if(!c||c.ghost<1) return false;
  const n=loGhostHeal(c,[t]); log(`👻 ${c.name}【陰陽平衡】消耗 ${n} 層鬼魂，${t.name} 沒有倒下`); return true;
}

Object.assign(SKILLS,{
  loliS1:{ name:'鬼抓人', desc:()=>`我方全體失去當前 10% 生命，全體攻擊 +20%、穿透 +15%，持續兩回合。`,
    use(c){ aliveAllies().forEach(a=>burnHp(a,.1)); teamBuff({key:'tag',name:'鬼抓人',turns:2,good:true,mods:{atkPct:.2,pen:.15}}); } },
  loliS2:{ name:'人處鬼', desc:()=>`我方全體恢復 20% 生命，並進入三回合「除魔」：我方每損失 ${2000*HPK} 點血量，羅麗塔獲得一點大招點數。`,
    use(c){ aliveAllies().forEach(a=>heal(c,a,a.maxHp*.2)); addBuff(c,{key:'exorcise',name:'除魔',turns:3,good:true}); } },
  loliUlt:{ name:'歡樂在此', desc:()=>`一名隊友（自動選攻擊最高者）獲得三回合增益：最大生命 +15%、大招傷害 +25%，每損失 ${100*HPK} 點血量爆傷 +0.5%。`,
    use(c){ const o=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
      o.lolCd=0; addBuff(o,{key:'lolJoy',name:'歡樂',turns:3,good:true,mods:{hpPct:.15,ultDmg:.25}}); recalcHp(o); log(`${c.name} 把「歡樂在此」給了 ${o.name}`); } },
});
