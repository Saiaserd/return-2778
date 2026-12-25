'use strict';
// 瑪琳（1.5上半）
CHARS.marin={ name:'瑪琳', ver:'1.5上半', star:5, elem:'暗', gender:'女性', tags:'反擊/大招/範圍/副輸出', color:'#c084fc',
  hp:1000, atk:115, def:55, cr:.1, cd:.55,
  passives:[
    ['反應紀錄','每當自身進入反擊時疊加三層決心（上限 50），每層 +1% 反擊傷害。'],
    ['協同合作','瑪琳每釋放一次大招，我方大招傷害 +2%（上限 20 層）。以反擊方式釋放大招額外獲得一點大招能量。'] ],
  init:c=>{ c.resolve=0; c.pearl=0; c.counterUsed=false; c.crys2=c.crystal&&crysSet('marin')===2; if(c.crys2){ c.ultKey='maUlt2'; c.ctrN=0; c.echoN=0; } },   // crys2：第二套晶化「雨中回聲」
  res:c=>c.crys2?`決心 ${c.resolve}/40（全隊反擊 +${c.resolve*4}%・爆率 +${c.resolve*1.5}%・爆傷 +${c.resolve*2}%）・回聲 ${c.echoN}/${maEchoNeed(c)}${hasBuff(c,'marinStance')?`・🛡反擊預備 ${3-c.ctrN}/3`:''}`:`決心 ${c.resolve}${c.crystal&&c.resolve?`（全隊反擊 +${c.resolve*10}%）`:''}・明珠 ${c.pearl}${hasBuff(c,'marinStance')?'・🛡反擊預備':''}`,
  turnStart(c){ c.counterUsed=false; c.ctrN=0; },
  onCounterDone(self,src,b){   // 晶化二：每反擊 4 次（大招期間 2 次）觸發一次回聲
    if(!self.crys2||++self.echoN<maEchoNeed(self)) return;
    self.echoN=0; log(`🌧 ${self.name}【雨中回聲】重現 ${src.name} 的反擊`); if(src.alive) floatText(src,'回聲','info');
    b.hits.forEach((d,e)=>rawDamage(src,e,d*.6,'回聲'));
  },
  async onAttacked(self){
    if(self.crys2){
      if(!hasBuff(self,'marinStance')||self.ctrN>=3||!E().length) return;
      if(++self.ctrN>1){ E().forEach(e=>dealDamage(self,e,1.6,{type:'phys',counter:true,label:'反射動作'})); hook('onCounter',self); return; }   // 每回合第一次反擊放大招（下面），之後兩次是一般反擊
    }
    if(!hasBuff(self,'marinStance')||self.counterUsed||!E().length) return;
    self.counterUsed=true; if(!self.crys2) self.resolve=self.crystal?Math.min(5,self.resolve+1):Math.min(50,self.resolve+3);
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

const maEchoNeed=c=>hasBuff(c,'maEcho')?2:4;
Object.assign(SKILLS,{
  maS1:{ name:'反射動作', desc:c=>c&&c.crys2?`進入三回合反擊預備：每回合我方第一次被攻擊時，反擊釋放大招如雨咆哮（不耗大招點）；之後兩次被攻擊，對全體反擊 攻擊×160% 物理傷害。期間全隊免傷 25%。`:`進入兩回合反擊預備：我方任一人被攻擊時釋放一次大招如雨咆哮（一回合一次，不耗大招點）。期間全體受到傷害 -25%。`,
    use(c){ const tn=c.crystal?3:2; addBuff(c,{key:'marinStance',name:'反擊預備',turns:tn,good:true,dispellable:false});
      if(c.crys2){ teamBuff({key:'reflex',name:'免傷',turns:3,good:true,mods:{dr:.25}}); return; }
      if(c.crystal){ teamBuff({key:'reflex',name:'免傷',turns:3,good:true,mods:{dmgTaken:-.4}}); return; }
      teamBuff({key:'reflex',name:'免傷',turns:2,good:true,mods:{dmgTaken:-.25}}); } },
  maS2:{ name:'弱點攻擊', attack:true, desc:c=>c&&c.crys2?`單體 攻擊×150% 物理傷害，目標受到的反擊傷害 +30%，持續兩回合。`:`單體 攻擊×150% 物理傷害，獲得一層明珠：下次如雨咆哮傷害 +20%。`,
    use(c){ const t=T(); dealDamage(c,t,1.5); if(!c.crys2){ c.pearl++; return; } if(t&&t.alive) addBuff(t,{key:'maWeak',name:'弱點',turns:2,good:false,mods:{counterTaken:.3}}); } },
  maUlt:{ name:'如雨咆哮', attack:true, desc:()=>`全體 攻擊×335% 傷害，敵人只剩一名時倍率再 +115%。視為反擊傷害。`,
    use(c){ marinUlt(c,false); } },
  maUlt2:{ name:'雨中回聲', attack:true, desc:()=>`釋放如雨咆哮：全體 攻擊×425% 物理傷害，敵人只剩一名時倍率再 +175%，視為反擊傷害。並在三回合內全隊反擊爆傷 +40%，且每反擊 2 次就觸發一次回聲。`,
    use(c){ teamBuff({key:'maEcho',name:'雨中回聲',turns:3,good:true,dispellable:false}); marinUlt(c,false); } },
});
