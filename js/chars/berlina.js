'use strict';
// 柏琳娜（1.6上半）
CHARS.berlina={ name:'柏琳娜', ver:'1.6上半', star:5, elem:'木', gender:'女性', tags:'減傷/治療/轉移', color:'#4ade80',
  hp:1150, atk:90, def:75, cr:.1, cd:.5,
  passives:[
    ['心理治療','入場生命上限 +50%，柏琳娜在場時我方永久獲得 50% 免傷。'],
    ['移情','柏琳娜替隊友承受敵人傷害的 85%，並於回合結束恢復本回合承受傷害總量的 5%。'] ],
  init:c=>{ c.maxHp=Math.round(c.maxHp*(c.crystal?2:1.5)); c.hp=c.maxHp; c.taken=0; c.prism=0; },
  res:c=>`免傷 50%・本回合承受 ${c.taken||0}${c.crystal?`・反射條 ${c.prism}/${blCap(c)}・全體爆率／爆傷 +${pct(blCrit(c))}`:''}${c.freeUsed?'':'・🆓免費技能'}`,
  // 晶化一：反射條（上限＝柏琳娜生命上限×2），每回合結束反傷 反射條×30%
  endTurn(c){ if(!c.crystal||!c.prism||!E().length) return; log(`🌈 ${c.name}【七彩虹稜鏡】反射條 ${c.prism}：反傷 ${Math.round(c.prism*.3)}`); dealDamage(c,T(),.3,{base:c.prism,type:'magic',label:'反射'}); },
  skills:['blS1','blS2'], ult:'blUlt',
  look:{hair:['#d9f99d','#3f6212'],eye:'#166534',outfit:'#f7fee7',trim:'#65a30d',accent:'#bbf7d0',
    front:`<path d="M80 62 L90 80 L70 80Z" fill="#ecfccb" opacity=".8" stroke="#65a30d"/><path d="M90 80 L98 76 M90 80 L98 82 M90 80 L97 88" stroke="#f472b6" stroke-width="1.2"/>
    <path d="M12 40 q4 -6 8 0 q-4 6 -8 0z" fill="#86efac"/>`} };

const blCap=c=>c.maxHp*2;
const blCrit=c=>c.crystal?.6*Math.min(1,(c.prism||0)/blCap(c)):0;   // 晶化二：反射條比例 → 全體爆率、爆傷，最多 60%
function blRec(c,n){ if(!c.crystal||n<=0) return; c.prism=Math.min(blCap(c),(c.prism||0)+Math.round(n)); blSync(c); }
function blSync(c){ const v=blCrit(c); aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='blPrism'); if(b) b.mods={critRate:v,critDmg:v}; else addBuff(a,{key:'blPrism',name:'虹稜鏡',turns:9999,good:true,dispellable:false,mods:{critRate:v,critDmg:v}}); }); }
Object.assign(SKILLS,{
  blS1:{ name:'辨別自我', free:true, desc:()=>`選擇一名隊友或自身恢復 柏琳娜生命值×50%。本回合首次施放「辨別自我／調劑」不佔行動格，仍獲得一點大招點（兩技能共用一次）。`,
    use(c){ const t=state.allyPick||aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; heal(c,t,c.maxHp*.5);
      if(c.crystal){ addBuff(t,{key:'blAtk',name:'辨別',turns:9999,good:true,mods:{atkPct:.12}}); log(`　${t.name} 攻擊 +12%（晶化三）`); } } },
  blS2:{ name:'調劑', free:true, desc:()=>`清除我方全體各一層減益。本回合首次施放「辨別自我／調劑」不佔行動格，仍獲得一點大招點（兩技能共用一次）。`,
    use(c){ aliveAllies().forEach(a=>{ const i=a.buffs.map(b=>!b.good).lastIndexOf(true); if(i>=0){ const b=a.buffs.splice(i,1)[0]; floatText(a,'清除 '+b.name,'info'); } });
      if(c.crystal){ teamBuff({key:'blDr',name:'調劑',turns:9999,good:true,mods:{dr:.2}}); log('　我方全體免傷 +20%（晶化三）'); } } },
  blUlt:{ name:'三稜鏡的背後', attack:true, desc:c=>c&&c.crystal?`對單體造成 柏琳娜生命值×20%＋反射條×30% 魔法傷害，本次攻擊必定爆擊。`:`對單體造成 柏琳娜生命值×15% 魔法傷害，本次攻擊必定爆擊。`,
    use(c){ if(c.crystal){ dealDamage(c,T(),1,{base:c.maxHp*.2+(c.prism||0)*.3,type:'magic',ult:true,forceCrit:true,label:'大招・虹稜鏡'}); }
      else dealDamage(c,T(),.15,{base:c.maxHp,type:'magic',ult:true,forceCrit:true,label:'大招'}); } },
});
