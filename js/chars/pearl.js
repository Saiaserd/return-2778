'use strict';
// 珍珠（1.9上半）
CHARS.pearl={ name:'珍珠', ver:'1.9上半', star:5, elem:'光', gender:'女性', tags:'燃燒/大招/範圍/輸出', color:'#fda4af',
  hp:1050, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['斧頭下的秘密','攻擊燃燒達 10／20／30 層的敵人時，自身物理傷害 +15／20／25%。'],
    ['主宰者','自身免疫持續傷害。自身每攜帶 5 層燃燒，穿透 +5%（最高 25%）。'] ],
  init:c=>{ c.burn=0; },
  res:c=>`自身燃燒 ${c.burn}・穿透 +${pct(pearlPen(c))}`,
  dmgMod:(c,t,opt)=>{ if(t.isAlly||(opt.type||'phys')!=='phys') return 0; const b=t.burn||0; return b>=30?.25:b>=20?.2:b>=10?.15:0; },
  turnStart(c){ if(hasBuff(c,'pearlRage')){ c.burn+=2; floatText(c,'🔥+2','info'); } },
  skills:['prS1','prS2'], ult:'prUlt',
  look:{hair:['#fff1f2','#e11d48'],eye:'#be123c',outfit:'#fff7ed',trim:'#fb7185',accent:'#fecdd3',
    front:`<path d="M84 100 L84 34" stroke="#78350f" stroke-width="3"/><path d="M84 36 Q98 40 96 56 Q90 50 84 52Z" fill="#e5e7eb" stroke="#9ca3af"/>`} };

Object.assign(SKILLS,{
  prS1:{ name:'頭骨剝削', attack:true, desc:()=>`單體 攻擊×175% 物理傷害，給敵人 4 層燃燒。敵人燃燒中：本次爆率 +15%。自身燃燒 ≥3：消耗 3 層，本次爆傷 +15%。`,
    use(c){ const t=T(), burning=(t.burn||0)>0, self3=c.burn>=3; if(self3) c.burn-=3;
      dealDamage(c,t,1.75,{pen:pearlPen(c),critRateBonus:burning?.15:0,critDmgBonus:self3?.15:0}); addBurn(t,4,c); } },
  prS2:{ name:'崩潰一線', desc:()=>`自身立即獲得 5 層燃燒；兩回合內每回合開始再獲得 2 層燃燒，防禦 +20%。`,
    use(c){ c.burn+=5; floatText(c,'🔥+5','info'); addBuff(c,{key:'pearlRage',name:'崩潰',turns:2,good:true,mods:{defPct:.2}}); } },
  prUlt:{ name:'以血為歡樂', attack:true, desc:c=>`消耗自身燃燒（最多 10 層），每層倍率 +15%；全體 攻擊×550% 物理傷害，並把主目標最多 10 層燃燒轉移到自己身上。${c?`（目前 ${c.burn} 層）`:''}`,
    use(c){ const n=Math.min(10,c.burn); c.burn-=n; const t=T(), pen=pearlPen(c);
      E().forEach(e=>dealDamage(c,e,5.5+.15*n,{ult:true,pen,label:`大招・燃燒×${n}`}));
      if(t&&t.alive&&t.burn){ const k=Math.min(10,t.burn); t.burn-=k; c.burn+=k; floatText(c,`🔥+${k}`,'info'); log(`${c.name} 吸走 ${t.name} ${k} 層燃燒`); } } },
});
