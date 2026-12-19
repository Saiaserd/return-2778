'use strict';
// 塞米菈（1.8嘉年華限定）
CHARS.semira={ name:'塞米菈', ver:'1.8嘉年華限定', star:5, elem:'水', gender:'女性', tags:'輸出/單體/爆發', color:'#38bdf8',
  hp:980, atk:125, def:50, cr:.15, cd:.6,
  passives:[
    ['紀錄儀表','擁有 10 格靈光，每施放一次技能 +1 格。每消耗 1 格靈光，自身爆傷 +7%（當回合疊加，下一回合消失）。'],
    ['儲存裝置','回合結束時，本回合沒有施放的技能1／技能2 會被儲存；每儲存一個技能 +1 格靈光。'] ],
  init:c=>{ c.light=0; c.stored=[]; c.semiCd=0; c.cast1=false; c.cast2=false; c.s2Store=false; },
  res:c=>`靈光 ${c.light}/10・存 距離×${c.stored.filter(k=>k==='S1').length} 尺標×${c.stored.filter(k=>k==='S2').length}`,
  turnStart(c){ c.semiCd=0; c.cast1=c.cast2=false; c.s2Store=false; },
  onCast(self,user,sk,isUlt,passive){
    if(user!==self||passive||isUlt) return;
    self.light=Math.min(10,self.light+1); if(sk===SKILLS.smS1) self.cast1=true; else self.cast2=true;
  },
  endTurn(c){ if(!c.cast1) semiStore(c,'S1'); if(!c.cast2) semiStore(c,'S2'); },
  skills:['smS1','smS2'], ult:'smUlt',
  look:{hair:['#bae6fd','#0369a1'],eye:'#0ea5e9',outfit:'#f0f9ff',trim:'#0284c7',accent:'#7dd3fc',
    front:`<g transform="rotate(-30 84 70)"><rect x="80" y="40" width="7" height="56" fill="#e0f2fe" stroke="#0284c7"/>
    <path d="M80 48 h3 M80 56 h4 M80 64 h3 M80 72 h4 M80 80 h3 M80 88 h4" stroke="#0369a1" stroke-width=".8"/></g>`} };

Object.assign(SKILLS,{
  smS1:{ name:'距離', attack:true, desc:()=>`本次爆率 +20%，單體 攻擊×155% 魔法傷害。（大招中打出時，每打出一發倍率再疊加 +10%）`,
    use(c){ dealDamage(c,T(),1.55,{type:'magic',critRateBonus:.2}); } },
  smS2:{ name:'尺標', attack:true, desc:()=>`對兩名敵人 攻擊×120% 魔法傷害，給予兩回合「裂痕」：魔法防禦 -20%。並額外儲存一次技能1（每回合一次）。`,
    use(c){ twoTargets().forEach(t=>{ dealDamage(c,t,1.2,{type:'magic'}); crack(t); }); if(!c.s2Store){ c.s2Store=true; semiStore(c,'S1'); } } },
  smUlt:{ name:'釋放靈性', attack:true, desc:c=>`本回合爆率 +25%，把儲存的技能依序打出來，每打出一個消耗一格靈光，直到沒有儲存或沒有靈光。${c?`（目前 ${c.stored.length} 個、靈光 ${c.light}）`:''}`,
    use(c){ addBuff(c,{key:'semiUlt',name:'靈性',turns:1,good:true,mods:{critRate:.25}});
      let n=0, k=0; c.casting='skill';
      while(c.stored.length&&c.light>0&&E().length){ const s=c.stored.shift(); c.light--; c.semiCd+=.07; k++; semiraFire(c,s,s==='S1'?++n:0,k-1); }
      c.casting='ult'; log(`${c.name} 打出 ${k} 個儲存技能`); } },
});
