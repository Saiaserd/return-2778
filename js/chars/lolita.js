'use strict';
// 羅麗塔（2.5上半）
CHARS.lolita={ name:'羅麗塔', ver:'2.5上半', star:5, elem:'土', gender:'女性', tags:'生存/燒血/增益', color:'#c4b5fd',
  hp:1150, atk:100, def:70, cr:.1, cd:.5,
  passives:[
    ['鬼玩人',`開局獲得三層鬼魂。我方全體每失去共 ${2000*HPK} 點血量獲得一層鬼魂；敵方累積造成 ${2000*HPK} 點傷害也獲得一層。新回合開始時消耗兩層鬼魂，為全隊恢復 羅麗塔生命值×20%。（設計稿為 2000，依本作血量換算）`],
    ['陰陽平衡','我方全體生命上限 +10%，入場時我方全體損失當前 20% 生命。每消耗一層鬼魂，我方最大生命 +5%（最多 +50%）。隊友生命歸零且鬼魂大於 5 時，復活該隊友並恢復 最大生命×30%。'] ],
  init:c=>{ c.ghost=3; c.lossAcc=0; c.enemyAcc=0; c.exorAcc=0; c.ghostUsed=0; },
  battleStart(c){ state.teamHpPct=.1; recalcAllHp(); log(`👻 ${c.name}【陰陽平衡】全隊生命上限 +10%，入場損失 20% 生命`); allies.forEach(a=>burnHp(a,.2)); },
  res:c=>`鬼魂 ${c.ghost}・全隊生命 +${pct(state.teamHpPct||0)}${hasBuff(c,'exorcise')?'・除魔':''}`,
  onTeamHpLoss(self,who,n,byEnemy){
    const step=2000*HPK;
    self.lossAcc+=n; while(self.lossAcc>=step){ self.lossAcc-=step; self.ghost++; floatText(self,'鬼魂 +1','info'); }
    if(byEnemy){ self.enemyAcc+=n; while(self.enemyAcc>=step){ self.enemyAcc-=step; self.ghost++; floatText(self,'鬼魂 +1','info'); } }
    if(hasBuff(self,'exorcise')){ self.exorAcc+=n; while(self.exorAcc>=step){ self.exorAcc-=step; addUlt(self,1); floatText(self,'大招點 +1','info'); } }
    if(hasBuff(who,'lolJoy')) who.lolCd=(who.lolCd||0)+n/(100*HPK)*.005;
  },
  turnStart(c){
    if(c.ghost<2) return; c.ghost-=2; c.ghostUsed+=2;
    state.teamHpPct=.1+Math.min(.5,c.ghostUsed*.05); recalcAllHp();
    log(`👻 ${c.name}【鬼玩人】消耗兩層鬼魂，全隊回復`); aliveAllies().forEach(a=>heal(c,a,c.maxHp*.2));
  },
  skills:['loliS1','loliS2'], ult:'loliUlt',
  look:{hair:['#ede9fe','#5b21b6'],eye:'#dc2626',outfit:'#1e1b4b',trim:'#c4b5fd',accent:'#f9a8d4',
    front:`<path d="M80 60 q6 -10 12 0 v16 l-3 -3 l-3 3 l-3 -3 l-3 3z" fill="#f5f3ff" opacity=".85" stroke="#a78bfa"/><circle cx="84" cy="64" r="1.2"/><circle cx="88" cy="64" r="1.2"/>`} };

Object.assign(SKILLS,{
  loliS1:{ name:'鬼抓人', desc:()=>`我方全體失去當前 10% 生命，全體攻擊 +20%、穿透 +15%，持續兩回合。`,
    use(c){ aliveAllies().forEach(a=>burnHp(a,.1)); teamBuff({key:'tag',name:'鬼抓人',turns:2,good:true,mods:{atkPct:.2,pen:.15}}); } },
  loliS2:{ name:'人處鬼', desc:()=>`我方全體恢復 20% 生命，並進入三回合「除魔」：我方每損失 ${2000*HPK} 點血量，羅麗塔獲得一點大招點數。`,
    use(c){ aliveAllies().forEach(a=>heal(c,a,a.maxHp*.2)); addBuff(c,{key:'exorcise',name:'除魔',turns:3,good:true}); } },
  loliUlt:{ name:'歡樂在此', desc:()=>`一名隊友（自動選攻擊最高者）獲得三回合增益：最大生命 +15%、大招傷害 +25%，每損失 ${100*HPK} 點血量爆傷 +0.5%。`,
    use(c){ const o=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
      o.lolCd=0; addBuff(o,{key:'lolJoy',name:'歡樂',turns:3,good:true,mods:{hpPct:.15,ultDmg:.25}}); recalcHp(o); log(`${c.name} 把「歡樂在此」給了 ${o.name}`); } },
});
