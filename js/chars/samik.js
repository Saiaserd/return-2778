'use strict';
// 薩米克（2.5下半）
CHARS.samik={ name:'薩米克', ver:'2.5下半', star:5, elem:'水', gender:'—', tags:'輸出/群體/大招', color:'#60a5fa',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['再現','自身每累積釋放兩次大招，立刻再釋放一次大招，本次爆傷 +50%。'],
    ['知識萃取','我方每釋放一次大招，轟炸派對倍率 +50%（最多 +500%，永久）。'] ],
  init:c=>{ c.ultCount=0; c.party=0; c.refund=false; },
  res:c=>`轟炸派對 +${Math.round(c.party*100)}%・再現 ${c.ultCount%2}/2${hasBuff(c,'focus')?'・專注':''}`,
  onCast(self,user,sk,isUlt,passive){
    if(!isUlt) return;
    self.party=Math.min(5,self.party+.5);
    if(user===self&&!passive&&++self.ultCount%2===0&&E().length){
      log(`🎉 ${self.name}【再現】立刻再釋放一次大招`); banner('薩米克・再現 轟炸派對',CHARS.samik.color,true);
      return samikEncore(self);
    }
  },
  skills:['skS1','skS2'], ult:'skUlt',
  look:{hair:['#bfdbfe','#1e3a8a'],eye:'#1d4ed8',outfit:'#0f172a',trim:'#60a5fa',accent:'#fbbf24',short:true,
    front:`<path d="M80 60 l4 -8 l4 8 l8 1 l-6 5 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -5z" fill="#fbbf24"/><path d="M12 40 l4 4 M18 34 l2 6 M8 50 l6 2" stroke="#93c5fd" stroke-width="1.4"/>`} };

async function samikEncore(c){
  c.echo=true;
  const show=typeof vfxOn==='function'&&vfxOn();
  try{
    if(show) await playUltCast(c,SKILLS.skUlt);
    if(!c.alive||!E().length||!allies.includes(c)) return;
    c.casting='ult';
    SKILLS.skUlt.use(c);
  }finally{ c.casting=null; c.echo=false; }
  hook('onCast',c,SKILLS.skUlt,true,true);
  render(); await wait(show?CHARFX.samik.ultRecovery:400);
}
Object.assign(SKILLS,{
  skS1:{ name:'萃取', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，敵人獲得兩層「萃取」：我方攻擊它時消耗一層，攻擊者獲得一點大招能量。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,{type:'magic'}); if(t.alive){ t.extract=(t.extract||0)+2; floatText(t,'萃取 +2','info'); } } },
  skS2:{ name:'歷練', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，自身獲得「專注」：大招傷害 +30%（只對大招選定的目標）。`,
    use(c){ dealDamage(c,T(),1.75,{type:'magic'}); addBuff(c,{key:'focus',name:'專注',turns:999,good:true}); } },
  skUlt:{ name:'轟炸派對', attack:true, desc:c=>`全體 攻擊×600% 魔法傷害，選定目標倍率再 +150%；下一次大招返還一點大招能量。${c?`（知識萃取 +${Math.round(c.party*100)}%）`:''}`,
    use(c){ const t=T(), foc=hasBuff(c,'focus');
      E().forEach(e=>dealDamage(c,e,6.0+c.party+(e===t?1.5:0),{type:'magic',ult:true,critDmgBonus:c.echo?.5:0,dmgBonus:e===t&&foc?.3:0,label:c.echo?'再現':'大招'}));
      if(c.refund){ addUlt(c,1); floatText(c,'返還 +1','info'); } c.refund=true; } },
});
