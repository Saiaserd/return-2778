'use strict';
// 馬爾古（1.0上半）
CHARS.marugu={ name:'馬爾古', ver:'1.0上半', star:5, elem:'水', gender:'女性', tags:'技能/輸出/子彈', color:'#5cc8f5',
  hp:1050, atk:120, def:60, cr:.15, cd:.6,
  passives:[
    ['上膛','每回合固定獲得一顆強化子彈。強化子彈會強化技能1落花槍法，爆擊傷害 +40%。每次消耗任何子彈轉換 2% 爆率（整場永久，上限 20%）。'],
    ['先發制人','每回合開始自動施放一次落花槍法（不佔行動格、不給大招點、不享技能本身 +15% 爆傷），會消耗強化子彈，並驅散目標最多 2 層增益。優先打增益最多的敵人。'] ],
  init:c=>{ c.bullets=0; c.lucky=0; c.loaded=0; },
  res:c=>`強化子彈 ${c.bullets}${c.loaded?`（已裝填 ${c.loaded}）`:''}・幸運子彈 ${c.lucky}・槍術 ${Math.round((c.permCritRate||0)/.03)}/8`,
  // 每回合：強化子彈 +1（晶化 +2，另外自動裝填 2）、幸運子彈 +1
  turnStart(c){ const n=c.crystal?2:1; c.bullets+=n; c.loaded=c.crystal?2:0; c.lucky++; floatText(c,`強化子彈 +${n}・幸運子彈 +1`,'info'); },
  skills:['mS1','mS2'], ult:'mUlt',
  look:{hair:['#8ae6ff','#1d6fb8'],eye:'#0b4f8a',outfit:'#eaf6ff',trim:'#1d6fb8',accent:'#38bdf8',
    front:`<path d="M65 29 q3.5 4.5 0 8 q-3.5 -3.5 0 -8z" fill="#a5f3fc" stroke="#0ea5e9" stroke-width=".6"/>
    <g transform="rotate(-22 82 72)"><rect x="79" y="22" width="5" height="86" rx="2" fill="#475569"/>
    <path d="M81.5 4 L88 24 L75 24Z" fill="#e2e8f0" stroke="#94a3b8"/><rect x="74.5" y="56" width="14" height="8" rx="2" fill="#1d6fb8"/>
    <rect x="77" y="66" width="9" height="4" rx="1" fill="#38bdf8"/></g>`} };

const mgAim=c=>hasBuff(c,'mgAim')?1.25:1;   // 準心：落花槍法倍率 ×1.25
Object.assign(SKILLS,{
  mS1:{ name:'落花槍法', attack:true, desc:()=>'',
    use(c){ const t=T();
      if(c.crystal){ let k=0; while(k<2&&c.loaded+c.bullets>0){ if(c.loaded>0){ c.loaded--; bulletUsed(c); } else consumeBullet(c); k++; } c.loaded=0;
        dealDamage(c,t,[2.0,2.35,2.70][k]*mgAim(c),{critDmgBonus:.35+(k?.3:0),label:`彈夾 ${k} 發`}); return; }
      const enh=consumeBullet(c); dealDamage(c,t,2.0*mgAim(c),{critDmgBonus:.15+(enh?.3:0),label:enh?'強化子彈':''}); } },
  mS2:{ name:'補給資源', desc:()=>'',
    use(c){ c.bullets+=2; addBuff(c,{key:'supply',name:'補給',turns:2,good:true,mods:{critRate:.15,defPct:.15}}); floatText(c,'強化子彈 +2','info'); } },
  mUlt:{ name:'月色一槍', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),c.crystal?7.0:5.5,{ult:true,label:'大招'}); addBuff(c,{key:'mgAim',name:'準心',turns:2,good:true}); } },
});
// 幸運子彈：這張技能不花點數、不佔行動格、不算出手次數；用掉時自身攻擊 +10%（一回合，不疊加）
function mgLucky(c){ c.lucky--; bulletUsed(c); addBuff(c,{key:'mgLuck',name:'幸運子彈',turns:1,good:true,mods:{atkPct:.1}}); }
