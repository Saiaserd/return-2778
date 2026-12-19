'use strict';
// 高斯諾娃（2.2半週年）
CHARS.gauss={ name:'高斯諾娃', ver:'2.2半週年', star:5, elem:'暗', gender:'女性', tags:'追擊/副輸出/控制', color:'#a78bfa',
  hp:1000, atk:120, def:55, cr:.15, cd:.6,
  passives:[
    ['與你相遇','綁定一名隊友（隊伍裡排第一個不是自己的角色）。綁定隊友每主動施放技能或大招，自動追擊施放一次「愛心～撕碎～」；每次追擊使綁定隊友與自身爆率 +4%（上限 12 層），並獲得一點大招點。'],
    ['不同機緣巧合','依綁定隊友屬性：土／水 追擊變範圍、兩人穿透 +15%；火／木 回合結束額外追擊一次、兩人追擊傷害 +20%；光／暗 追擊再 +1 大招點、兩人大招傷害 +25%。'] ],
  init:c=>{ c.gsStack=0; c.oath=0; c.bond=null; },
  battleStart(c){
    c.bond=allies.find(a=>a!==c)||null; if(!c.bond) return;
    const el=c.bond.elem, m=(el==='土'||el==='水')?{pen:.15}:(el==='火'||el==='木')?{chaseDmg:.2}:(el==='光'||el==='暗')?{ultDmg:.25}:null;
    if(m) [c,c.bond].forEach(a=>addBuff(a,{key:'gsBond',name:'機緣',turns:999,good:true,dispellable:false,mods:m}));
    log(`💞 ${c.name} 綁定 ${c.bond.name}（${el}系）`);
  },
  res:c=>`綁定 ${c.bond?c.bond.name:'—'}・相遇 ${c.gsStack}/12${hasBuff(c,'gsVow')?`・誓言 ${c.oath}/6`:''}`,
  onCast(self,user,sk,isUlt,passive){ if(!passive&&user===self.bond&&self.alive) gsChase(self); },
  endTurn(c){ const el=c.bond&&c.bond.elem; if((el==='火'||el==='木')&&E().length) gsChase(c,'回合結束追擊'); },
  skills:['gsS1','gsS2'], ult:'gsUlt',
  look:{hair:['#ddd6fe','#4c1d95'],eye:'#7c3aed',outfit:'#0f0a1f',trim:'#a78bfa',accent:'#f0abfc',
    front:`<path d="M84 84 l-8 -8 a4.5 4.5 0 0 1 8 -5 a4.5 4.5 0 0 1 8 5z" fill="#f472b6" stroke="#831843"/><path d="M84 71 l-2 6 l3 2 l-2 6" stroke="#0f0a1f" stroke-width="1" fill="none"/>`} };

Object.assign(SKILLS,{
  gsS1:{ name:'愛心～撕碎～', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，賦予一層魅惑；累積三層時被控制一回合。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,{type:'magic'}); gsCharm(t); } },
  gsS2:{ name:'累積誓言', desc:()=>`自身進入增幅狀態：每追擊一次 +1 層誓言，滿 6 層強化天賦2——土／水 追擊必定爆擊；火／木 追擊傷害 +15%；光／暗 大招後我方全體攻擊 +15%。`,
    use(c){ addBuff(c,{key:'gsVow',name:'誓言',turns:999,good:true,dispellable:false}); } },
  gsUlt:{ name:'黑色的眼神使你恐懼', attack:true, auto:true, desc:()=>`無法主動釋放，大招點滿 4 點自動釋放：全體 攻擊×400% 魔法傷害、必定爆擊；敵人 50% 機率被控制，並 100% 失去兩點大招能量。`,
    use(c){ E().forEach(e=>{ dealDamage(c,e,4.0,{type:'magic',ult:true,forceCrit:true,label:'大招'});
        if(e.alive){ if(Math.random()<.5){ e.stun=true; floatText(e,'💫控制','info'); } if(e.energy){ e.energy=Math.max(0,e.energy-2); floatText(e,'能量 -2','info'); } } });
      const el=c.bond&&c.bond.elem; if(c.oath>=6&&(el==='光'||el==='暗')) teamBuff({key:'gsAtk',name:'眼神',turns:999,good:true,mods:{atkPct:.15}}); } },
});
