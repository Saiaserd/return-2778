'use strict';
// 芙兒（2.1上半）
CHARS.fur={ name:'芙兒', ver:'2.1上半', star:5, elem:'火', gender:'女性', tags:'輔助/增益/護盾', color:'#fbbf24',
  hp:1100, atk:90, def:110, cr:.1, cd:.5,
  passives:[
    ['緊急投資','敵人攻擊我方時，芙兒立即施放技能1分散風險並獲得一點大招點數（每回合最多三次）。護盾可疊加，但每人不超過 芙兒防禦×700%。'],
    ['優秀的市場',`我方每擁有 ${100*NUMK} 點護盾，獲得 2% 爆率與 3.5% 爆傷（最多 20% 爆率、35% 爆傷）。`] ],
  init:c=>{ c.invest=0; c.lastAtk=null; },
  res:c=>`緊急投資 ${c.invest}/3${state.furDomain?`・領域 ${state.furDomain}`:''}`,
  turnStart(c){ c.invest=0; },
  onAttacked(self,victim,enemy,atk){
    if(!self.alive||self.invest>=3||self.lastAtk===atk) return;
    self.lastAtk=atk; self.invest++; log(`💰 ${self.name}【緊急投資】自動施放 分散風險`); anim(self,'lunge');
    furShield(self); addUlt(self,1);
  },
  skills:['fuS1','fuS2'], ult:'fuUlt',
  look:{hair:['#fde68a','#b45309'],eye:'#b45309',outfit:'#fffbeb',trim:'#f59e0b',accent:'#fbbf24',
    front:`<path d="M76 66 h18 v14 q0 12 -9 16 q-9 -4 -9 -16z" fill="#fde68a" stroke="#b45309" stroke-width="1.5"/><text x="80.5" y="84" font-size="11" fill="#b45309">$</text>`} };

Object.assign(SKILLS,{
  fuS1:{ name:'分散風險', desc:()=>`我方全體獲得 芙兒防禦×250% 的護盾（可疊加，每人上限 防禦×700%）。`,
    use(c){ furShield(c); } },
  fuS2:{ name:'融資', attack:true, desc:()=>`單體造成 防禦×200% 傷害，敵人造成的傷害 -15%，持續兩回合。`,
    use(c){ const t=T(); dealDamage(c,t,2.0,{base:stat(c,'def')}); addBuff(t,{key:'furWeak',name:'融資',turns:2,good:false,mods:{dmgPct:-.15}}); } },
  fuUlt:{ name:'市場變化', desc:()=>`製造三回合領域：我方獲得 25% 免傷，敵方造成的傷害以 25% 反彈。`,
    use(c){ state.furDomain=3; log('💹 芙兒展開市場領域（三回合）'); } },
});
