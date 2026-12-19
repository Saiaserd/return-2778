'use strict';
// 溫芙蕾那（1.0下半）
CHARS.wenfu={ name:'溫芙蕾那', ver:'1.0下半', star:5, elem:'土', gender:'女性', tags:'燒血/輸出/範圍', color:'#d9a066',
  hp:1100, atk:115, def:65, cr:.1, cd:.6,
  passives:[
    ['一杯之夢','每當失去一次生命值時獲得一層品嚐。每層品嚐 +5% 傷害、+5% 防禦，最多 7 層（整場永久）。'],
    ['孤獨之夢','入場時生命上限 +20%。受到傷害時回復最大生命值 6%。'] ],
  init:c=>{ c.maxHp=Math.round(c.maxHp*(c.crystal?1.5:1.2)); c.hp=c.crystal?Math.round(c.maxHp/2):c.maxHp; c.taste=0; c.wfSt=0; },
  res:c=>c.crystal?`一杯之夢 ${['0','I','II','III'][wfStage()]} 階・全隊燒血 ${Math.round(state.burnTotal||0)}/${[20000,50000,80000][Math.min(2,wfStage())]*HPK}`:`品嚐 ${c.taste}/7`,
  turnStart(c){ c.wfUltGot=false; wenfuCrys(c); },
  onTeamHpLoss(self){ wenfuCrys(self); },
  onHpLoss(c,byEnemy){
    if(c.crystal){
      if(byEnemy){ const n=Math.round(c.maxHp*.15); c.hp=Math.min(c.maxHp,c.hp+n); floatText(c,'+'+n,'heal'); }
      if(!c.wfUltGot&&c.lostThisTurn>c.maxHp*.25){ c.wfUltGot=true; addUlt(c,2); floatText(c,'大招點 +2','info'); }
      wenfuAuto(c); return;
    }
    c.taste=Math.min(7,c.taste+1); c.permDmg=c.permDef=c.taste*.05;
    if(byEnemy){ const n=Math.round(c.maxHp*.06); c.hp=Math.min(c.maxHp,c.hp+n); floatText(c,'+'+n,'heal'); }
  },
  skills:['wS1','wS2'], ult:'wUlt',
  look:{hair:['#ecd3ad','#8a5a2b'],eye:'#7f1d1d',outfit:'#3b2618',trim:'#b45309',accent:'#dc2626',
    front:`<path d="M16 32 Q0 70 16 108" stroke="#78350f" stroke-width="3" fill="none"/><path d="M16 32 L16 108" stroke="#fef3c7" stroke-width=".7"/>
    <path d="M77 68 L91 68 L87 79 Q85 82 85 85 L85 97 L89 99 L81 99 L85 97 L85 85 Q85 82 83 79Z" fill="#fecaca" opacity=".75" stroke="#fde68a" stroke-width=".8"/><path d="M78.5 70 L89.5 70 L86.5 78 L81.5 78Z" fill="#b91c1c"/>`} };

Object.assign(SKILLS,{
  wS1:{ name:'血紅水', attack:true, desc:()=>`失去當前 10% 生命，單體 攻擊×185% 物理傷害，本次穿透 +15%。`,
    use(c){ burnHp(c,c.crystal?.2:.1); dealDamage(c,T(),1.85,{pen:.15}); } },
  wS2:{ name:'水化箭', attack:true, desc:()=>`失去當前 10% 生命，對兩名敵人 攻擊×185% 物理傷害，本次穿透 +15%。`,
    use(c){ burnHp(c,c.crystal?.2:.1); twoTargets().forEach(t=>dealDamage(c,t,1.85,{pen:.15})); } },
  wUlt:{ name:'月色下的歌', attack:true, desc:()=>`全體 攻擊×415% 物理傷害，穿透 +15%，恢復最大生命值 60%。`,
    use(c){ const m=c.crystal?1+[0,.75,1.5,3][wfStage()]:1; /* 晶化二：大招倍率 +75／150／300% */ E().forEach(e=>dealDamage(c,e,4.15*m,{pen:.15,ult:true,label:'大招'})); heal(c,c,c.maxHp*.6); } },
});
