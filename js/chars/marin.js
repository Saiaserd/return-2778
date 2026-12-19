'use strict';
// 瑪琳（1.5上半）
CHARS.marin={ name:'瑪琳', ver:'1.5上半', star:5, elem:'暗', gender:'女性', tags:'反擊/大招/範圍/副輸出', color:'#c084fc',
  hp:1000, atk:115, def:55, cr:.1, cd:.55,
  passives:[
    ['反應紀錄','每當自身進入反擊時疊加三層決心（上限 50），每層 +1% 反擊傷害。'],
    ['協同合作','瑪琳每釋放一次大招，我方大招傷害 +2%（上限 20 層）。以反擊方式釋放大招額外獲得一點大招能量。'] ],
  init:c=>{ c.resolve=0; c.pearl=0; c.counterUsed=false; },
  res:c=>`決心 ${c.resolve}${c.crystal&&c.resolve?`（全隊反擊 +${c.resolve*10}%）`:''}・明珠 ${c.pearl}${hasBuff(c,'marinStance')?'・🛡反擊預備':''}`,
  turnStart(c){ c.counterUsed=false; },
  async onAttacked(self){
    if(!hasBuff(self,'marinStance')||self.counterUsed||!E().length) return;
    self.counterUsed=true; self.resolve=self.crystal?Math.min(5,self.resolve+1):Math.min(50,self.resolve+3);
    log(`🌧 ${self.name}【反射動作】反擊釋放大招！`); banner('瑪琳・反擊 如雨咆哮',CHARS.marin.color,true);
    const show=typeof vfxOn==='function'&&vfxOn();
    if(show){
      await playUltCast(self,SKILLS.maUlt);
      if(!self.alive||!allies.includes(self)||!E().length)return;
    }
    marinUlt(self,true); addUlt(self,self.crystal?2:1); hook('onCast',self,SKILLS.maUlt,true,true);
    say('「瑪琳反擊大招！完全不吃大招點，這就是披著反擊皮的大招流派。」');
    render();
    await wait(show?CHARFX.marin.ultRecovery:400);
  },
  skills:['maS1','maS2'], ult:'maUlt',
  look:{hair:['#ddd6fe','#3b0764'],eye:'#7e22ce',outfit:'#1e1b2e',trim:'#a855f7',accent:'#e9d5ff',
    front:`<circle cx="82" cy="80" r="6.5" fill="#f5f3ff" stroke="#a855f7"/><circle cx="80" cy="78" r="2" fill="#fff"/>
    <path d="M10 28 L6 40 M18 20 L14 32 M90 16 L86 28 M94 36 L90 48" stroke="#a5b4fc" stroke-width="1.3"/>`} };

Object.assign(SKILLS,{
  maS1:{ name:'反射動作', desc:()=>`進入兩回合反擊預備：我方任一人被攻擊時釋放一次大招如雨咆哮（一回合一次，不耗大招點）。期間全體受到傷害 -25%。`,
    use(c){ const tn=c.crystal?3:2; addBuff(c,{key:'marinStance',name:'反擊預備',turns:tn,good:true,dispellable:false});
      if(c.crystal){ teamBuff({key:'reflex',name:'免傷',turns:3,good:true,mods:{dmgTaken:-.4}}); return; }
      teamBuff({key:'reflex',name:'免傷',turns:2,good:true,mods:{dmgTaken:-.25}}); } },
  maS2:{ name:'弱點攻擊', attack:true, desc:()=>`單體 攻擊×150% 物理傷害，獲得一層明珠：下次如雨咆哮傷害 +20%。`,
    use(c){ dealDamage(c,T(),1.5); c.pearl++; } },
  maUlt:{ name:'如雨咆哮', attack:true, desc:()=>`全體 攻擊×335% 傷害，敵人只剩一名時倍率再 +115%。視為反擊傷害。`,
    use(c){ marinUlt(c,false); } },
});
