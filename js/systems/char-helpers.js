'use strict';
// 「指定一名隊友」的對象：玩家拉到的那位；沒有指定（自動施放）才給攻擊力最高的隊友，沒有隊友就自己
const matePick=c=>{ const p=state.allyPick; return p&&p.alive&&p!==c?p:aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c; };

// ---------- 角色專用小函式 ----------
function ussiRefine(c,ts){ if(!c.crystal) return; ts.forEach(t=>{ if(t&&t.alive) t.refine=(t.refine||0)+1; }); addUlt(c,1); floatText(c,'提煉 大招 +1','info'); }
function consumeBullet(c){ if(c.bullets<=0) return false; c.bullets--; bulletUsed(c); return true; }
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
  const r=dealDamage(c,T(),mult*(miF(c,3)?1+.03*c.miMark:1),{chase:true,label,critDmgBonus:miF(c,5)?.3:0});
  if(miF(c,3)&&c.miMark<miMax(c)) c.miMark++;
  chaseEvent(c); return r;
}
const marinResolve=()=>{ const m=allies.find(a=>a.id==='marin'&&a.crystal); return m?(m.crys2?(ctrNow?ctrNow.res:m.resolve)*.04:m.resolve*.1):0; };   // 瑪琳倒下後仍保留，和協同合作一致
function marinUlt(c,isCounter){
  const n=E().length, bonus=c.pearl*.2+(c.crystal?0:c.resolve*.01);   // 晶化一的決心由全隊共享，在 dealDamage 算（marinResolve）
   c.pearl=0;
  E().forEach(e=>dealDamage(c,e,c.crystal?4.25+(n===1?1.75:0):3.35+(n===1?1.15:0),{type:c.crystal?'phys':'magic',ult:true,counter:true,dmgBonus:bonus,label:isCounter?'如雨咆哮':'大招'}));
  state.teamUlt.marin=c.crystal?Math.min(.33,state.teamUlt.marin+.03):Math.min(.40,state.teamUlt.marin+.02);
}
const lodyRevenge=()=>{ const l=findAlly('lody'); return l&&l.crystal?l.rev*.03:0; };   // 晶化二：復仇每層全隊反擊傷害 +3%
const lodyHitUp=c=>c.hits*(c.crystal?.02:.01);   // 蓄勢待發（晶化一：每層 2%）
function lodyCounter(c,label){
  c.rev=Math.min(20,c.rev+1); c.anger=Math.min(5,c.anger+1); c.permAtk=c.anger*.03;
  E().forEach(e=>dealDamage(c,e,(c.crystal?1.4:.95)+c.rev*.02,{type:'magic',counter:true,dmgBonus:lodyHitUp(c),label:label||'第二刀鋒'}));
  if(c.crystal){ const t=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; if(t&&t.hp<t.maxHp) heal(c,t,stat(c,'atk')*.4); }   // 晶化三：回復血量最低的隊友
  hook('onCounter',c);
}
// ---------- 反擊計次（洛第晶化、瑪琳第二套晶化） ----------
// 一次範圍反擊只算一次：同一人、同一招、同一次敵方攻擊，且目標沒重複，就是同一次
let ctrNow=null;
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    if(!opt.counter||!src||!src.isAlly||!src.alive||!tgt||tgt.isAlly||!tgt.alive) return base(src,tgt,mult,opt);
    const key=[src.id,opt.label||'',atkSeq,state.turn,state.phase].join('|'), m=allies.find(a=>a.id==='marin'&&a.crys2);
    if(!ctrNow||ctrNow.key!==key||ctrNow.done||ctrNow.hits.has(tgt)){
      const b=ctrNow={key,src,hits:new Map(),res:m?m.resolve:0,done:false};
      if(m&&m.alive) m.resolve=Math.min(40,m.resolve+1);   // 決心：這次反擊打完才吃得到新的一層
      Q.unshift(()=>counterDone(b));   // 這次反擊的所有目標都打完後，馬上結算
    }
    const b=ctrNow, r=base(src,tgt,mult,m?{...opt,critRateBonus:(opt.critRateBonus||0)+b.res*.015,critDmgBonus:(opt.critDmgBonus||0)+b.res*.02+(hasBuff(src,'maEcho')?.4:0)}:opt);   // 決心每層：反擊爆率 +1.5%、爆傷 +2%
    b.hits.set(tgt,r.dmg); return r;
  }; })();
function counterDone(b){
  b.done=true; if(ctrNow===b) ctrNow=null;
  aliveAllies().forEach(a=>{ const f=CHARS[a.id].onCounterDone; if(f) f(a,b.src,b); });
}

