'use strict';
// 茉莉花（3.1下半）位移副 C。屬性、性別未定，先填無屬性
// 站位、核石與閃電石在 js/systems/shift.js（state.bolts：各位置的核石中有幾顆是閃電石）
const JS_TIER=[[12,.4],[8,.25],[4,.15]];
const jsTier=c=>(JS_TIER.find(([n])=>c.jsTotal>=n)||[0,0])[1];
function jsPower(c){ const k=jsTier(c); if(!k) return;
  aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='jsPhys'); if(b) b.mods={physDmg:k}; else addBuff(a,{key:'jsPhys',name:'換位',turns:9999,good:true,dispellable:false,mods:{physDmg:k}}); });
  if(k>c.jsLv){ c.jsLv=k; log(`⚡ ${c.name} 我方累積位移 ${c.jsTotal} 次：全隊物理傷害 +${pct(k)}`); } }

CHARS.jasmine={ name:'茉莉花', ver:'3.1下半', star:5, elem:'—', gender:'未定', tags:'位移/副輸出', color:'#f2e58a',
  hp:980, atk:122, def:48, cr:.15, cd:.6, shifter:true,
  passives:[
    ['閃電石','每回合開始把場上兩顆核石改寫成閃電石（只改種類，數量不變）。拾取到閃電石的隊友技能傷害 +35%（兩回合）。'],
    ['換位','我方累積位移 4／8／12 次時，全隊物理傷害 +15／25／40%（整場累積）。'] ],
  init:c=>{ c.jsTotal=0; c.jsTurn=0; c.jsLv=0; },
  res:c=>`累積位移 ${c.jsTotal}/12・本回合 ${c.jsTurn}・閃電石 ${(state.bolts||[]).join('/')}${hasBuff(c,'jsUlt')?'・位移算兩次':''}`,
  turnStart(c){ c.jsTurn=0; jsPower(c);
    let n=0; for(;n<2;n++){ const o=state.cores.map((v,i)=>i).filter(i=>state.bolts[i]<state.cores[i]); if(!o.length) break; state.bolts[pick(o)]++; }
    if(n){ floatText(c,`閃電石 +${n}`,'info'); log(`⚡ ${c.name}【閃電石】改寫 ${n} 顆核石`); } },
  onShift(c,moved){ const n=moved.length*(hasBuff(c,'jsUlt')?2:1); c.jsTotal+=n; c.jsTurn+=n; jsPower(c); },
  endTurn(c){ const n=Math.min(12,c.jsTurn); if(!hasBuff(c,'jsS2')||!n) return;
    log(`⚡ ${c.name}【${SKILLS.jsS2.name}】本回合位移 ${c.jsTurn} 次，攻擊 ${n} 次`); anim(c,'lunge'); c.casting='skill';
    for(let i=0;i<n&&E().length;i++) dealDamage(c,T(),.75,{label:SKILLS.jsS2.name});
    c.casting=null; },
  skills:['jsS1','jsS2'], ult:'jsUlt' };

Object.assign(SKILLS,{
  jsS1:{ name:'破綻', desc:()=>'目標防禦 -30%，我方全體爆擊率 +20%、爆傷 +45%（皆兩回合），自身向前一格。',
    use(c){ const t=T(); if(t) addBuff(t,{key:'jsDef',name:'破綻',turns:2,good:false,mods:{defPct:-.3}});
      teamBuff({key:'jsCrit',name:'破綻・爆擊',turns:2,good:true,mods:{critRate:.2,critDmg:.45}}); shiftMove(c,1); } },
  jsS2:{ name:'連環閃擊', desc:c=>`持續兩回合：我方行動結束時，依本回合位移次數攻擊目標，每次 攻擊×75% 物理傷害（最多 12 次）。${c?`（本回合已位移 ${c.jsTurn} 次）`:''}`,
    use(c){ addBuff(c,{key:'jsS2',name:'連環閃擊',turns:2,good:true,dispellable:false}); } },
  jsUlt:{ name:'雷霆換位', attack:true, desc:()=>'群體 攻擊×450% 物理傷害，場上核石全部改寫成閃電石。兩回合內，位移對「換位」與「連環閃擊」都算兩次，閃電石的技能傷害加成提高到 +50%。',
    use(c){ E().forEach(e=>dealDamage(c,e,4.5,{ult:true,label:'大招'})); state.bolts=state.cores.slice();
      addBuff(c,{key:'jsUlt',name:'雷霆換位',turns:2,good:true,dispellable:false}); } },
});
