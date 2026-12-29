'use strict';
// 溫芙蕾那（1.0下半）
// 塑造「第一夜的酒」／晶化時變成流變「酒已成血」（文字在 js/systems/crystal.js 的 SHAPES.wenfu；c.shape 0～5）
const wfS=(c,n)=>!c.crystal&&(c.shape||0)>=n;    // 塑造（未晶化）
const wfF=(c,n)=>!!c.crystal&&(c.shape||0)>=n;   // 流變（晶化）
const wfTasteMax=()=>12;
const wfSkill=(c,base)=>((c.shape||0)>=2?2.8:base)+(wfF(c,2)?[0,.2,.4,.6][wfStage(c)]:0);   // 技能1、2 倍率
const wfPen=c=>.15+(wfS(c,3)&&c.hp<c.maxHp*.5?.2:0);
function wfTaste(c){ c.taste=Math.min(wfTasteMax(c),c.taste+1); c.permDmg=c.taste*(c.crystal?.04:wfS(c,1)?.08:.05); if(!c.crystal) c.permDef=c.taste*.05; }
CHARS.wenfu={ name:'溫芙蕾那', ver:'1.0下半', star:5, elem:'土', gender:'女性', tags:'燒血/輸出/範圍', color:'#d9a066',
  hp:1100, atk:115, def:65, cr:.1, cd:.6,
  passives:[
    ['一杯之夢','每當失去一次生命值時獲得一層品嚐。每層品嚐 +5% 傷害、+5% 防禦，最多 7 層（整場永久）。'],
    ['孤獨之夢','入場時生命上限 +20%。受到傷害時回復最大生命值 6%。'] ],
  init:c=>{ c.maxHp=Math.round(c.maxHp*(c.crystal?1.5:1.2)); c.hp=c.crystal?Math.round(c.maxHp/2):c.maxHp; c.taste=0; c.wfSt=0; c.wfTasteUlt=0; },
  res:c=>c.crystal?`一杯之夢 ${['0','I','II','III'][wfStage(c)]} 階・全隊燒血 ${Math.round(state.burnTotal||0)}/${wfNeed(c)[Math.min(2,wfStage(c))]}${wfF(c,4)?`・品嚐 ${c.taste}/12`:''}`:`品嚐 ${c.taste}/${wfTasteMax(c)}`,
  turnStart(c){ c.wfUltGot=false; c.wfTasteUlt=0; wenfuCrys(c); },
  onCast(self,src,sk){ if(src===self&&sk.attack&&!self.crystal) wfTaste(self); },   // 出手攻擊一次也疊一層，打幾個人都一樣
  onTeamHpLoss(self){ wenfuCrys(self); },
  onHpLoss(c,byEnemy){
    if(c.crystal){
      if(wfF(c,4)) wfTaste(c);
      if(byEnemy){ const n=Math.round(c.maxHp*(wfF(c,3)?.2:.15)); c.hp=Math.min(c.maxHp,c.hp+n); floatText(c,'+'+n,'heal'); }
      if(!c.wfUltGot&&c.lostThisTurn>c.maxHp*.25){ c.wfUltGot=true; addUlt(c,2); floatText(c,'大招點 +2','info'); }
      wenfuAuto(c); return;
    }
    if(wfS(c,4)&&c.taste>=wfTasteMax(c)&&c.wfTasteUlt<2){ c.wfTasteUlt++; addUlt(c,1); floatText(c,'大招點 +1','info'); }
    wfTaste(c);
    if(byEnemy){ const n=Math.round(c.maxHp*(wfS(c,3)?.1:.06)); c.hp=Math.min(c.maxHp,c.hp+n); floatText(c,'+'+n,'heal'); }
  },
  skills:['wS1','wS2'], ult:'wUlt',
  look:{hair:['#ecd3ad','#8a5a2b'],eye:'#7f1d1d',outfit:'#3b2618',trim:'#b45309',accent:'#dc2626',
    front:`<path d="M16 32 Q0 70 16 108" stroke="#78350f" stroke-width="3" fill="none"/><path d="M16 32 L16 108" stroke="#fef3c7" stroke-width=".7"/>
    <path d="M77 68 L91 68 L87 79 Q85 82 85 85 L85 97 L89 99 L81 99 L85 97 L85 85 Q85 82 83 79Z" fill="#fecaca" opacity=".75" stroke="#fde68a" stroke-width=".8"/><path d="M78.5 70 L89.5 70 L86.5 78 L81.5 78Z" fill="#b91c1c"/>`} };

Object.assign(SKILLS,{
  wS1:{ name:'血紅水', attack:true, desc:()=>`失去當前 10% 生命，單體 攻擊×185% 物理傷害，本次穿透 +15%。`,
    use(c){ burnHp(c,c.crystal?.2:.1); const t=T(); dealDamage(c,t,wfSkill(c,2.25),{pen:wfPen(c)}); addBuff(t,{key:'wfWound',name:'重傷',turns:2,good:false}); } },
  wS2:{ name:'水化箭', attack:true, desc:()=>`失去當前 10% 生命，對兩名敵人 攻擊×185% 物理傷害，本次穿透 +15%。`,
    use(c){ burnHp(c,c.crystal?.2:.1); twoTargets().forEach(t=>dealDamage(c,t,wfSkill(c,1.95),{pen:wfPen(c)})); } },
  wUlt:{ name:'月色下的歌', attack:true, desc:()=>`全體 攻擊×415% 物理傷害，穿透 +15%，恢復最大生命值 60%。`,
    use(c){ const m=c.crystal?4.25*(1+(wfF(c,5)?[0,1,2,4]:[0,.75,1.5,3])[wfStage(c)]):wfS(c,5)?6.5:4.25; /* 晶化二：大招倍率 +75／150／300%（流變五 +100／200／400%） */ const pen=wfPen(c), cdb=wfS(c,5)&&c.taste>=wfTasteMax(c)?.5:0; E().forEach(e=>dealDamage(c,e,m,{pen,critDmgBonus:cdb,ult:true,label:'大招'})); heal(c,c,c.maxHp*.6); } },
});
