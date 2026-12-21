'use strict';
// 海納（3.0下半）暗系 女性・170 公分・35 歲・位移／輔助
// 站位與核石在 js/systems/shift.js；持有的核石存在 c.ult（大招不用大招點，消耗 9 顆核石）
CHARS.haina={ name:'海納', ver:'3.0下半', star:5, elem:'暗', gender:'女性', tags:'位移/輔助', color:'#8b7cf6',
  hp:1000, atk:118, def:50, cr:.12, cd:.6, shifter:true, coreUlt:true, ultCost:9, ultMax:99,
  passives:[
    ['黑砂','四個位置腳下各有核石，我方位移到新位置時拾取：攻擊力 +50%（一回合），原位置重新生成一顆核石。'],
    ['幸運','自己或隊友每被位移一次獲得一層換新：自身爆擊率 +1%、爆傷 +2%（最多 25 層）。每累積五次，隨機一個位置的核石翻倍。'] ],
  init:c=>{ c.luck=0; c.shiftN=0; },
  res:c=>`核石 ${c.ult}・換新 ${c.luck}/25・腳下 ${(state.cores||[]).join('/')}${shiftAP()?'・行動點 +1':''}`,
  turnStart(c){ if(shiftAP()) teamBuff({key:'hnPen',name:'絕對機率',turns:1,good:true,mods:{pen:.25}}); },
  onShift(c,moved){
    c.luck=Math.min(25,c.luck+moved.length); c.permCritRate=c.luck*.01; c.permCritDmg=c.luck*.02;
    const k=Math.floor((c.shiftN+moved.length)/5)-Math.floor(c.shiftN/5); c.shiftN+=moved.length;
    for(let n=0;n<k;n++){ const i=Math.floor(Math.random()*state.cores.length); state.cores[i]*=2; state.bolts[i]*=2; log(`🎲 ${c.name}【幸運】${i+1} 號位的核石翻倍（${state.cores[i]} 顆）`); }
  },
  // 大招後的幸運星：持有核石的隊友攻擊後隨機前後位移
  onCast(self,c,sk){ if(c===self||!sk.attack||!hasBuff(c,'hnStar')||!c.alive) return;
    const i=lineIdx(c), d=i===0?-1:i===state.line.length-1?1:Math.random()<.5?1:-1; floatText(c,'幸運星','info'); shiftMove(c,d); },
  skills:['hnS1','hnS2'], ult:'hnUlt' };

Object.assign(SKILLS,{
  hnS1:{ name:'相對機率', noUlt:true, desc:()=>'全隊技能與大招傷害 +25%（兩回合），自身向前一格。持有超過兩顆核石時消耗兩顆，場上其他位置各隨機多出 1～2 顆。',
    proj:s=>{ if(s.ult>2) s.ult-=2; },
    use(c){ teamBuff({key:'hnOdds',name:'相對機率',turns:2,good:true,mods:{skillDmg:.25,ultDmg:.25}}); shiftMove(c,1);
      if(c.ult>2){ addCore(c,-2); const me=lineIdx(c); state.cores=state.cores.map((n,i)=>i===me?n:n+1+Math.floor(Math.random()*2)); log(`　場上核石：${state.cores.join('／')}`); } } },
  hnS2:{ name:'絕對機率', noUlt:true, desc:()=>'自身向後兩格，被擠動的隊友各得三顆核石。下回合起兩回合內，我方行動點 +1、全體穿透 +25%。',
    use(c){ shiftMove(c,-2).forEach(a=>{ if(a!==c) addCore(a,3); });
      if(state.hnTo<=state.turn) state.hnFrom=state.turn+1; state.hnTo=state.turn+2; } },
  hnUlt:{ name:'幸運星', attack:true, desc:()=>'（不用大招點，消耗九顆核石）對單體造成 攻擊×700% 物理傷害，全隊隨機位移。之後兩回合拾取核石額外 +1 顆，持有核石的隊友獲得幸運星：攻擊後隨機前後位移一格，物理傷害 +25%。',
    use(c){ dealDamage(c,T(),7,{ult:true,label:'大招'});
      addBuff(c,{key:'hnUlt',name:'拾取 +1',turns:2,good:true,dispellable:false});
      const old=state.line; let l; do l=old.slice().sort(()=>Math.random()-.5); while(l.join()===old.join()); shiftTo(l);
      aliveAllies().forEach(a=>{ if(a!==c&&coreOf(a)>0) addBuff(a,{key:'hnStar',name:'幸運星',turns:2,good:true,mods:{physDmg:.25}}); }); } },
});
