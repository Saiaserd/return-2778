'use strict';
// 馬爾古（1.0上半）
CHARS.marugu={ name:'馬爾古', ver:'1.0上半', star:5, elem:'水', gender:'女性', tags:'技能/輸出/子彈', color:'#5cc8f5',
  hp:1050, atk:120, def:60, cr:.15, cd:.6,
  passives:[
    ['上膛','每回合固定獲得一顆強化子彈。強化子彈會強化技能1落花槍法，爆擊傷害 +40%。每次消耗任何子彈轉換 2% 爆率（整場永久，上限 20%）。'],
    ['先發制人','每回合開始自動施放一次落花槍法（不耗行動點、不給大招點、不享技能本身 +15% 爆傷），會消耗強化子彈，並驅散目標最多 2 層增益。優先打增益最多的敵人。'] ],
  init:c=>{ c.bullets=0; },
  res:c=>`${'<span class="bullet"></span>'.repeat(c.bullets)}<span style="margin-left:auto">爆+${Math.round((c.permCritRate||0)*100)}%</span>`,
  turnStart(c){
    if(c.crystal){ c.bullets+=2; c.loaded=2; floatText(c,'子彈 +2・裝填 2','info'); return; }
    c.bullets++; floatText(c,'子彈 +1','info');
    const es=E(); if(!es.length) return;
    const best=es.reduce((a,b)=>b.buffs.filter(x=>x.good).length>a.buffs.filter(x=>x.good).length?b:a,T());
    log(`⚡ ${c.name}【先發制人】自動開槍 → ${best.name}`); anim(c,'lunge'); banner('馬爾古・先發制人',CHARS.marugu.color);
    dispel(best,2);
    const enh=consumeBullet(c);
    dealDamage(c,best,2.0,{critDmgBonus:enh?.40:0,dmgBonus:brokenBonus(best),label:'先發制人'+(enh?'・強化':'')});
  },
  skills:['mS1','mS2'], ult:'mUlt',
  look:{hair:['#8ae6ff','#1d6fb8'],eye:'#0b4f8a',outfit:'#eaf6ff',trim:'#1d6fb8',accent:'#38bdf8',
    front:`<path d="M65 29 q3.5 4.5 0 8 q-3.5 -3.5 0 -8z" fill="#a5f3fc" stroke="#0ea5e9" stroke-width=".6"/>
    <g transform="rotate(-22 82 72)"><rect x="79" y="22" width="5" height="86" rx="2" fill="#475569"/>
    <path d="M81.5 4 L88 24 L75 24Z" fill="#e2e8f0" stroke="#94a3b8"/><rect x="74.5" y="56" width="14" height="8" rx="2" fill="#1d6fb8"/>
    <rect x="77" y="66" width="9" height="4" rx="1" fill="#38bdf8"/></g>`} };

Object.assign(SKILLS,{
  mS1:{ name:'落花槍法', attack:true, desc:c=>`單體 攻擊×200% 物理傷害，本次爆傷 +15% 並消耗一顆強化子彈（爆傷再 +40%）。對破碎目標傷害 +35%。${c&&c.bullets===0?'<br>⚠ 目前沒有強化子彈':''}`,
    use(c){ const t=T();
      if(c.crystal){ let k=0; while(k<2&&(c.loaded>0||c.bullets>0)){ if(c.loaded>0){ c.loaded--; bulletUsed(c); } else consumeBullet(c); k++; } c.loaded=0;
        dealDamage(c,t,[2.0,2.35,2.70][k],{critDmgBonus:.35+(k?.40:0),dmgBonus:brokenBonus(t),label:`彈夾 ${k} 發`}); return; }
      const enh=consumeBullet(c); dealDamage(c,t,2.0,{critDmgBonus:.15+(enh?.40:0),dmgBonus:brokenBonus(t),label:enh?'強化子彈':''}); } },
  mS2:{ name:'補給資源', desc:()=>`獲得兩顆強化子彈，自身爆率 +15%、防禦 +15%，持續兩回合。`,
    use(c){ c.bullets+=2; addBuff(c,{key:'supply',name:'補給',turns:2,good:true,mods:{critRate:.15,defPct:.15}}); floatText(c,'子彈 +2','info'); } },
  mUlt:{ name:'月色一槍', attack:true, desc:()=>`單體 攻擊×550% 物理傷害，給予敵人兩回合「破碎」：受到落花槍法傷害 +35%。`,
    use(c){ const t=T(); dealDamage(c,t,c.crystal?7.0:5.5,{ult:true,label:'大招'}); addBuff(t,{key:'broken',name:'破碎',turns:2,good:false}); } },
});
