'use strict';
// 莫爾斯（1.3上半）
CHARS.morse={ name:'莫爾斯', ver:'1.3上半', star:5, elem:'水', gender:'男性', tags:'輸出/輔助/子彈', color:'#60a5fa',
  hp:1000, atk:110, def:55, cr:.12, cd:.55,
  passives:[
    ['穩定投資','莫爾斯每次追擊後，我方全體獲得一顆升級子彈：下一次攻擊技能倍率 +20%。'],
    ['火藥庫','我方每消耗一次子彈，莫爾斯獲得 1 層成果（上限 8），每層 +3% 爆擊傷害。'] ],
  init:c=>{ c.chaseB=0; c.fruit=0; },
  res:c=>`追擊彈 ${c.chaseB}・成果 ${c.fruit}/8`,
  turnStart(c){
    if(c.chaseB<=0||!E().length) return;
    c.chaseB--; log(`🔫 ${c.name}【花槍術】追擊子彈`); anim(c,'lunge'); banner('莫爾斯・花槍術 追擊',CHARS.morse.color);
    dealDamage(c,T(),1.8,{chase:true}); bulletUsed(c); chaseEvent(c);
  },
  onChase(self,src){ if(src!==self) return; aliveAllies().forEach(a=>{ a.upB=(a.upB||0)+1; }); floatText(self,'全隊升級子彈 +1','info'); },
  onBulletUsed(self){ self.fruit=Math.min(8,self.fruit+1); self.permCritDmg=self.fruit*.03; },
  skills:['moS1','moS2'], ult:'moUlt',
  look:{hair:['#93c5fd','#1e3a8a'],eye:'#1e40af',outfit:'#1e293b',trim:'#38bdf8',accent:'#e2e8f0',short:true,
    front:`<path d="M36 76 L64 100" stroke="#b45309" stroke-width="3.5"/><path d="M40 80 l3 -2 M46 85 l3 -2 M52 90 l3 -2 M58 95 l3 -2" stroke="#fbbf24" stroke-width="2"/>
    <g transform="translate(72 70) rotate(-15)"><rect width="22" height="6" rx="1" fill="#475569"/><rect x="2" y="5" width="6" height="13" rx="1" fill="#78350f"/><circle cx="12" cy="4" r="3.2" fill="#94a3b8"/></g>`} };

Object.assign(SKILLS,{
  moS1:{ name:'花槍術', desc:()=>`自身獲得 3 顆追擊子彈，每回合開始消耗一顆追擊射出 單體 攻擊×180% 物理傷害。`,
    use(c){ c.chaseB+=3; floatText(c,'追擊彈 +3','info'); } },
  moS2:{ name:'計畫B', desc:()=>`使一名隊友（自動選攻擊最高者）獲得 3 顆美妙子彈：每回合開始消耗一顆，該隊友傷害 +15% 一回合。`,
    use(c){ const o=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c; o.fancy+=3; floatText(o,'美妙子彈 +3','info'); log(`${c.name} 把美妙子彈交給 ${o.name}`); } },
  moUlt:{ name:'數數', attack:true, desc:c=>`消耗自身所有子彈，對敵方全體造成 子彈數 次 攻擊×60% 物理傷害（上限 8 次）。${c?`（目前 ${Math.min(8,c.chaseB+c.upB)} 次）`:''}`,
    use(c){ const n=Math.min(8,c.chaseB+c.upB); c.chaseB=0; c.upB=0;
      if(!n) log(`${c.name} 沒有子彈可以數……`);
      for(let i=0;i<n&&E().length;i++){ E().forEach(e=>dealDamage(c,e,.6,{ult:true,roundIndex:i+1,label:`數數 ${i+1}`})); bulletUsed(c); } } },
});
