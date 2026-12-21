'use strict';
// 烏斯西（1.2上半）
// 晶化：結構性文法的爆率／爆傷由我方全體共享（每層 8%／16%，最多 5 層）
const ussiShare=k=>allies.reduce((s,a)=>s+(a.id==='ussi'&&a.crystal&&a.alive?a.critLayers*(k==='cr'?.08:.16):0),0);
CHARS.ussi={ name:'烏斯西', ver:'1.2上半', star:5, elem:'火', gender:'男性', tags:'輸出/大招', color:'#f87171',
  hp:980, atk:125, def:50, cr:.15, cd:.6,
  passives:[
    ['創作靈感','每次釋放大招 +1 層（大招傷害 +10%），上限 5 層。'],
    ['結構性文法','隊友或自身每釋放一次大招，獲得 4% 爆率、8% 爆傷，上限 7 層。'] ],
  init:c=>{ c.ultLayers=0; c.critLayers=0; c.insp=0; },
  res:c=>`靈感 ${c.ultLayers}/5・文法 ${c.critLayers}/7・破壞 ${c.insp}`,
  dmgMod:(c,t,opt)=>opt.ult&&!c.crystal?c.ultLayers*.1:0,
  onCast(self,user,sk,isUlt){
    if(!isUlt) return;
    if(self.crystal){ self.critLayers=Math.min(5,self.critLayers+1); }   // 晶化：改由 ussiShare 給全隊
    else { self.critLayers=Math.min(7,self.critLayers+1); self.permCritRate=self.critLayers*.04; self.permCritDmg=self.critLayers*.08; }
    if(user===self) self.ultLayers=Math.min(5,self.ultLayers+1);
  },
  skills:['usS1','usS2'], ult:'usUlt',
  look:{hair:['#fca5a5','#991b1b'],eye:'#fbbf24',outfit:'#111827',trim:'#ef4444',accent:'#f59e0b',short:true,
    front:`<path d="M76 66 L94 40" stroke="#fef3c7" stroke-width="2.2" stroke-linecap="round"/><circle cx="76" cy="66" r="2.5" fill="#f59e0b"/>
    <text x="10" y="66" font-size="13" fill="#fca5a5">♪</text><text x="18" y="86" font-size="11" fill="#fca5a5">♫</text>`} };

Object.assign(SKILLS,{
  usS1:{ name:'1 2 3', attack:true, desc:()=>`單體 攻擊×170% 魔法傷害。若擁有破壞靈感，消耗一層偷走敵方一點大招能量。`,
    use(c){ const t=T(); dealDamage(c,t,1.7,{type:'magic'}); ussiRefine(c,[t]);
      if(c.insp>0&&t.alive&&t.energy>0){ c.insp--; t.energy--; addUlt(c,1); floatText(t,'能量 -1','info'); log(`${c.name} 偷走 ${t.name} 一點大招能量`); } } },
  usS2:{ name:'小技巧', attack:true, desc:()=>`對兩名敵人 攻擊×150% 魔法傷害。若擁有破壞靈感，消耗一層恢復 15% 生命。`,
    use(c){ const ts=twoTargets(); ts.forEach(t=>dealDamage(c,t,1.5,{type:'magic'})); ussiRefine(c,ts); if(c.insp>0){ c.insp--; heal(c,c,c.maxHp*.15); } } },
  usUlt:{ name:'瘋狂的浪潮', attack:true, desc:()=>`單體 攻擊×650% 魔法傷害，獲得兩層破壞靈感。`,
    use(c){ const t=T(); dealDamage(c,t,6.5,{type:'magic',ult:true,label:'大招'}); c.insp+=2; ussiRefine(c,[t]); } },
});
