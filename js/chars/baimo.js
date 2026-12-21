'use strict';
// 白沫（1.1上半）
CHARS.baimo={ name:'白沫', ver:'1.1上半', star:5, elem:'木', gender:'女性', tags:'生存/淨化', color:'#86efac',
  hp:1150, atk:85, def:60, cr:.15, cd:.5,
  passives:[
    ['象牙塔','入場獲得 3 顆象牙塔，之後每回合開始 +1。當我方任一角色被攻擊時消耗 1 顆（同一次攻擊最多 1 顆），恢復全體 白沫生命值×9%。'],
    ['真理白','白沫的治療可以爆擊，並依爆率轉換 25% 治療量提升。每累積消耗 2 顆象牙塔獲得 1 點大招能量。'] ],
  init:c=>{ c.towers=3; c.used=0; },
  res:c=>`象牙塔 ${c.towers}`,
  turnStart(c){ c.towers++; c.towerTurn=0; },
  onAttacked(self,victim,enemy,atk){ if(self.alive&&self.towers>0&&self.lastAtk!==atk){ self.lastAtk=atk; self.towers--; towerEffect(self); } },
  skills:['bmS1','bmS2'], ult:'bmUlt',
  look:{hair:['#ffffff','#a7f3d0'],eye:'#047857',outfit:'#f0fdf4',trim:'#10b981',accent:'#6ee7b7',
    front:`<path d="M62 28 q6 -4 8 2 q-6 2 -8 -2z" fill="#4ade80"/>
    <g transform="translate(82 70)"><rect x="-5" y="0" width="10" height="28" fill="#fefce8" stroke="#d6d3d1"/><path d="M-7 0 L0 -11 L7 0Z" fill="#a7f3d0" stroke="#10b981"/><rect x="-2" y="7" width="4" height="5" fill="#10b981"/></g>`} };

Object.assign(SKILLS,{
  bmS1:{ name:'蒐集狂', desc:()=>`立即獲得兩顆象牙塔，我方全體爆率 +15%，持續兩回合。`,
    use(c){ c.towers+=2; teamBuff({key:'collect',name:'蒐集',turns:2,good:true,mods:{critRate:.15}});
      if(c.crystal){ addGlow(2,c); c.glowPen=.1*aliveAllies().filter(a=>a!==c).length; } } },
  bmS2:{ name:'變相買賣', free:c=>c&&c.crystal, desc:c=>`立即消耗兩顆象牙塔並觸發象牙塔效果（每顆全體回復 白沫生命×9%），我方全體防禦 +15%，持續兩回合。${c?`（目前 ${c.towers} 顆）`:''}`,
    use(c){ const n=Math.min(2,c.towers); c.towers-=n; for(let i=0;i<n;i++) towerEffect(c); teamBuff({key:'trade',name:'買賣',turns:2,good:true,mods:{defPct:.15}});
      if(c.crystal){ state.glowCapBonus=10; log('本回合餘暉上限 +10'); } } },
  bmUlt:{ name:'狂熱潮', attack:true, desc:()=>`對敵方全體造成 白沫生命值×20% 魔法傷害，淨化我方所有減益，並獲得兩顆象牙塔。`,
    use(c){ E().forEach(e=>{ dealDamage(c,e,.2,{base:c.maxHp,type:'magic',ult:true,label:'大招'}); if(c.crystal) addBuff(e,{key:'balance',name:'餘暉均衡',turns:2,good:false}); }); purify(); c.towers+=2; } },
});
