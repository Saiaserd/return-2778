'use strict';

// ---------- 角色專用小函式 ----------
function ussiRefine(c,ts){ if(!c.crystal) return; ts.forEach(t=>{ if(t&&t.alive) t.refine=(t.refine||0)+1; }); addUlt(c,1); floatText(c,'提煉 大招 +1','info'); }
function consumeBullet(c){ if(c.bullets<=0) return false; c.bullets--; bulletUsed(c); return true; }
const brokenBonus=t=>hasBuff(t,'broken')?.35:0;
function towerEffect(c){
  log(`🗼 ${c.name}【象牙塔】全體回復`);
  aliveAllies().forEach(a=>heal(c,a,c.maxHp*.09));
  c.used++; if(c.used%2===0){ addUlt(c,1); floatText(c,'大招點 +1','info'); }
  if(c.crystal){ c.towerTurn=(c.towerTurn||0)+1; addGlow(1,c); }
}
function bardTest(c,isChase){
  twoTargets().forEach(t=>{ dealDamage(c,t,1.65,{type:'magic',chase:isChase}); if(t.alive) dispel(t,99); });
  teamBuff({key:'bardPen',name:'反饋結果',turns:2,good:true,mods:{pen:.2,critDmg:.2}});
  if(isChase) chaseEvent(c);
}
function maryLight(c,fromChase){
  c.light++;
  if(fromChase) teamBuff({key:'answer',name:'答案',turns:1,good:true,mods:{atkPct:.2}});
  if(c.light>=5){ c.light=0; react(()=>{
    if(!c.alive||!E().length) return;
    log(`🔮 ${c.name}【解密技巧】`); anim(c,'lunge'); banner('瑪麗・解密技巧',CHARS.mary.color);
    E().forEach(e=>dealDamage(c,e,2.15,{type:'magic',chase:true,label:'解密技巧'}));
    teamBuff({key:'decrypt',name:'解密',turns:1,good:true,mods:{chaseDmg:.25}});
    chaseEvent(c);
  }); }
}
function mitaConsume(c,n){ const k=Math.min(n,c.dream), r0=c.real; c.dream-=k; c.real=Math.min(3,c.real+k);
  // 晶化二：每累積一層寫實夢境，觸發一次巴黎之夢
  if(c.crystal) for(let i=r0;i<c.real;i++) react(()=>{ if(c.alive&&E().length&&c.dream>=1){ log(`🌙 ${c.name}【再續巴黎火花】寫實夢境觸發巴黎之夢`); mitaParis(c); } }); }
// 天賦1 巴黎之夢：消耗築夢追擊（晶化一：195→220%、225→270%）
function mitaParis(c){
  if(c.dream>=2){ mitaConsume(c,2); mitaHit(c,c.crystal?2.7:2.25,'巴黎之夢'); }
  else if(c.dream>=1){ mitaConsume(c,1); mitaHit(c,c.crystal?2.2:1.95,'巴黎之夢'); }
}
function mitaHit(c,mult,label){
  if(!E().length) return null;
  const r=dealDamage(c,T(),mult,{chase:true,label}); chaseEvent(c); return r;
}
const marinResolve=()=>{ const m=allies.find(a=>a.id==='marin'&&a.crystal); return m?m.resolve*.1:0; };   // 瑪琳倒下後仍保留，和協同合作一致
function marinUlt(c,isCounter){
  const n=E().length, bonus=c.pearl*.2+(c.crystal?0:c.resolve*.01);   // 晶化一的決心由全隊共享，在 dealDamage 算（marinResolve）
   c.pearl=0;
  E().forEach(e=>dealDamage(c,e,c.crystal?4.25+(n===1?1.75:0):3.35+(n===1?1.15:0),{type:c.crystal?'phys':'magic',ult:true,counter:true,dmgBonus:bonus,label:isCounter?'如雨咆哮':'大招'}));
  state.teamUlt.marin=c.crystal?Math.min(.33,state.teamUlt.marin+.03):Math.min(.40,state.teamUlt.marin+.02);
}
function lodyCounter(c,label){
  c.rev=Math.min(20,c.rev+1); c.anger=Math.min(5,c.anger+1); c.permAtk=c.anger*.03;
  E().forEach(e=>dealDamage(c,e,.95+c.rev*.02,{type:'magic',counter:true,dmgBonus:c.hits*.01,label:label||'第二刀鋒'}));
  hook('onCounter',c);
}
