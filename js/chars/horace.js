'use strict';
// 堀萊斯（2.8下半）男性・餘暉／輔助
// 不會隨機的骰子：本回合餘暉曾疊到 6／13／20 層時，我方全體攻擊 +10／22／40%（當回合）；餘暉每第 3 的倍數發穿透 +50%
// 保障機制：餘暉發射清空後返還 10%（無條件進位）；堀萊斯在場時餘暉上限 +5
// 控制棋：之後兩回合行動點 +1；兩回合內，站在堀萊斯前方的隊友每放一次技能注入三點餘暉，後方隊友放技能則當回合我方餘暉傷害 +15%
// 滅：兩名敵人 攻擊×175% 魔法傷害，注入三點餘暉
// 多方視角：本回合餘暉每打出一發，倍率遞增 1%；餘暉爆率 +25%（以堀萊斯的爆傷計算）
const HO_STEPS=[[20,.4],[13,.22],[6,.1]];
function horaceDice(){
  const ho=findAlly('horace'); if(!ho) return;
  const hit=HO_STEPS.find(([n])=>state.glow>=n); if(!hit) return;
  const cur=allies[0]&&allies[0].buffs.find(b=>b.key==='hrDice');
  if(cur&&cur.mods.atkPct>=hit[1]) return;
  allies.forEach(a=>{ a.buffs=a.buffs.filter(b=>b.key!=='hrDice'); });
  teamBuff({key:'hrDice',name:'不會隨機的骰子',turns:1,good:true,mods:{atkPct:hit[1]}});
  floatText(ho,`全隊攻擊 +${Math.round(hit[1]*100)}%`,'info');
  log(`🎲 ${ho.name}【不會隨機的骰子】餘暉達 ${hit[0]} 層：我方全體攻擊 +${Math.round(hit[1]*100)}%`);
}
const horaceSide=(ho,c)=>{ const i=allies.indexOf(ho), j=allies.indexOf(c); return j<i?'front':j>i?'back':null; };

CHARS.horace={ name:'堀萊斯', ver:'2.8下半', star:5, elem:'—', gender:'男性', tags:'餘暉/輔助', color:'#fcd34d',
  hp:1050, atk:110, def:60, cr:.15, cd:.6,
  passives:[
    ['不會隨機的骰子','我方餘暉疊到 6／13／20 層時，我方全體攻擊 +10／22／40%（當回合）。餘暉每打到第 3 的倍數發時穿透 +50%。<br>堀萊斯在場時也會開啟餘暉：我方共用的獨立輸出，我方回合結束時每一點打一次 全隊平均攻擊×95%。'],
    ['保障機制','餘暉清空時返還 10% 的餘暉點數；堀萊斯在場時餘暉上限永久 +5。'] ],
  init:c=>{ c.apTurns=0; },
  res:c=>`餘暉 ${state.glow}/${glowCap()}${c.apTurns?`・行動點 +1（剩 ${c.apTurns} 回合）`:''}${hasBuff(c,'hrChess')?'・控制棋':''}${hasBuff(c,'hrUlt')?'・多方視角':''}`,
  turnStart(c){
    if(c.apTurns>0){ c.apTurns--; state.ap++; state.turnAP++; floatText(c,'行動點 +1','info'); log(`♟ ${c.name}【控制棋】本回合行動點 +1`); }
  },
  onCast(self,user,sk,isUlt){
    if(isUlt||user===self||!hasBuff(self,'hrChess')) return;
    const side=horaceSide(self,user);
    if(side==='front'){ addGlow(3,user); log(`♟ ${user.name} 在堀萊斯前方放技能：注入三點餘暉`); }
    else if(side==='back'&&state.hrBack!==state.turn){ state.hrBack=state.turn; floatText(user,'餘暉傷害 +15%','info'); log(`♟ ${user.name} 在堀萊斯後方放技能：本回合餘暉傷害 +15%`); }
  },
  skills:['hrS1','hrS2'], ult:'hrUlt',
  look:{hair:['#fef3c7','#92400e'],eye:'#d97706',outfit:'#1f2937',trim:'#fcd34d',accent:'#f8fafc',
    front:`<rect x="78" y="70" width="12" height="12" rx="2" fill="#f8fafc" stroke="#92400e" stroke-width=".8" transform="rotate(-12 84 76)"/>
    <circle cx="81.5" cy="73.5" r="1.1" fill="#1f2937"/><circle cx="84" cy="76" r="1.1" fill="#1f2937"/><circle cx="86.5" cy="78.5" r="1.1" fill="#1f2937"/>
    <path d="M10 76 L14 70 L18 76 L16 78 L18 86 L10 86 L12 78Z" fill="#fcd34d" stroke="#92400e" stroke-width=".7"/>`} };

Object.assign(SKILLS,{
  hrS1:{ name:'控制棋', desc:()=>`之後兩回合，我方行動點 +1。兩回合內：站在堀萊斯前方的隊友每放一次技能，額外注入三點餘暉；後方隊友放技能時，當回合我方全體餘暉傷害 +15%。`,
    use(c){ c.apTurns=2; addBuff(c,{key:'hrChess',name:'控制棋',turns:2,good:true}); floatText(c,'控制棋','info'); } },
  hrS2:{ name:'滅', attack:true, desc:()=>`對兩名敵人 攻擊×175% 魔法傷害，為我方注入三點餘暉。`,
    use(c){ twoTargets().forEach(t=>dealDamage(c,t,1.75,{type:'magic'})); addGlow(3,c); } },
  hrUlt:{ name:'多方視角', desc:()=>`本回合：餘暉每打出一發，之後的倍率累積遞增 1%；餘暉爆率 +25%（以堀萊斯的爆傷計算）。`,
    use(c){ addBuff(c,{key:'hrUlt',name:'多方視角',turns:1,good:true}); banner('堀萊斯・多方視角',CHARS.horace.color,true); } },
});
