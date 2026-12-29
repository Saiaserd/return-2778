'use strict';
// 美智子（2.2下半）
CHARS.michiko={ name:'美智子', ver:'2.2下半', star:5, elem:'土', gender:'女性', tags:'調節/副輸出', color:'#f472b6',
  hp:1000, atk:125, def:60, cr:.15, cd:.6,
  passives:[
    ['預備籌劃','開局獲得一次調節（第一回合 +1 階）。以調節二／三施放技能時，該次技能傷害 +20／40%。'],
    ['紅色燈下的花','釋放完大招再獲得一層調節（下一回合 +1 階）。每回合第一次以調節二／三施放技能時，額外獲得一點大招能量。'] ],
  init:c=>{ c.adjNext=1; c.freeS1=false;
    if(c.crystal) Object.assign(c,{ adjNext:0, energyCard:true, skills:['mcC0','mcC1','mcE1','mcE2'], ultKey:'mcUltX', ultCostX:12, ultMaxX:36,
      cards:[0,0], cardUsed:[true,true], mAdj:0, mAdjT:0, mCap:5, cardUp:0, upTurn:0, rain:false, rainUp:0, higan:null }); },
  dmgMod:(c,t,opt)=>c.casting!=='skill'||opt.chase?0:c.crystal?.2*(c.mAdj||0):[0,0,.2,.4][c.curAdj||1],
  res:c=>c.crystal?`${enRes()}・調節 ${c.mAdj?mcRoman(c.mAdj)+`（剩 ${c.mAdjT} 回合）`:'無'}／上限 ${mcRoman(c.mCap)}・大招 ${Math.min(c.ult,12)}/12${c.rainUp?`・下次技能 +${pct(c.rainUp)}`:''}${c.cardUp?`・下回合能量卡 +${c.cardUp}`:''}${c.higan?`・彼岸 +${pct(c.higan.pts*.2)}`:''}`:`調節 ${['','Ⅰ','Ⅱ','Ⅲ'][adjLevel(c,'mcS1')]}${c.evoI?'・進化Ⅰ':''}${c.evoII?'・進化Ⅱ':''}${c.freeS1?'・下回合免費技能1':''}`,
  turnStart(c){
    if(c.crystal){ if(c.mAdjT>0&&--c.mAdjT===0&&c.mAdj){ log(`🌂 ${c.name} 的調節結束`); c.mAdj=0; } enDeal(); return; }
    if(!c.freeS1||!E().length) return; c.freeS1=false;
    const lv=adjLevel(c,'mcS1'); if(lv<2) return;
    log(`🌂 ${c.name}【致命溫柔】調節中，額外施放技能1（不佔行動格、不給大招點）`); anim(c,'lunge'); banner('美智子・小雨與拍打（免費）',CHARS.michiko.color);
    c.casting='skill'; c.curAdj=lv; c.tempMult=adjMult(lv,c); SKILLS.mcS1.use(c); c.tempMult=0; c.casting=null; adjUsed(c,lv,true);
  },
  // ---- 晶化：彼岸等待 ----
  onEnergyGain(c){ if(!c.crystal) return; c.mAdj=Math.min(c.mCap,c.mAdj+1); c.mAdjT=2; floatText(c,`調節 ${mcRoman(c.mAdj)}`,'info'); },
  onEnergySpend(c,who,n){ if(!c.crystal) return;
    if(c.rain&&who!==c){ c.rainUp+=.2; }   // 晶化三：小雨之後，每消耗一次能量下一次技能 +20%
    if(c.higan) c.higan.pts+=n; },
  async endTurn(c){ if(!c.crystal) return; c.rain=false; c.rainUp=0;
    if(c.higan&&E().length){ const m=6.5+c.higan.pts*.2; log(`🌂 ${c.name}【彼岸】回合結束，打出 致命溫柔（期間消耗 ${c.higan.pts} 點能量，倍率 ${Math.round(m*100)}%）`);
      banner('美智子・彼岸 致命溫柔',CHARS.michiko.color,true);
      const show=typeof vfxOn==='function'&&vfxOn();
      if(show){
        await playUltCast(c,SKILLS.mcUltX);
        if(!allies.includes(c)||!c.alive||!E().length)return;
      }
      c.higan=null;
      c.casting='ult'; dealDamage(c,T(),m,{ult:true,label:'彼岸'}); c.casting=null;
      if(c.mCap<7){ c.mCap=7; log(`🌂 ${c.name}【晶化二】解鎖調節六／七`); }
      render();await wait(show?CHARFX.michiko.ultRecovery:420);
    } },
  projInit(a,s,en){ if(a.crystal) enProjInit(a,s,en); },
  skills:['mcS1','mcS2'], ult:'mcUlt',
  look:{hair:['#3f3f46','#09090b'],eye:'#be185d',outfit:'#fdf2f8',trim:'#db2777',accent:'#ef4444',
    front:`<path d="M70 40 Q84 24 98 40Z" fill="#ef4444" stroke="#7f1d1d"/><path d="M84 40 L84 100" stroke="#7f1d1d" stroke-width="1.5"/>
    <circle cx="16" cy="40" r="5" fill="#fca5a5" opacity=".8"/><path d="M16 45 v4" stroke="#7f1d1d"/>`} };

const mcRoman=n=>['','一','二','三','四','五','六','七'][n]||n;
// 晶化：調節 n 的倍率（一＝原倍率，之後每階 +0.15）；施放時結算晶化二、三
function mcCast(c){
  const lv=c.mAdj||0, m=(lv>1?1+.15*(lv-1):1)*(1+(c.rainUp||0));
  if(lv>1||c.rainUp) log(`　調節${lv?mcRoman(lv):'無'}：倍率 ×${m.toFixed(2)}${c.rainUp?`（含小雨 +${pct(c.rainUp)}）`:''}、技能增傷 +${lv*20}%`);
  c.rainUp=0;
  if(lv>4&&c.upTurn!==state.turn){ c.upTurn=state.turn; c.cardUp=1+Math.floor(Math.random()*2); log(`🌂 ${c.name}【晶化二】調節${mcRoman(lv)}施放：下回合能量卡升點 +${c.cardUp}`); }
  return m;
}
Object.assign(SKILLS,{
  mcC0:fnCardSkill(0), mcC1:fnCardSkill(1),
  mcE1:{ name:'小雨與拍打', ...enCost(2), attack:true,
    desc:c=>`消耗 2 點全隊能量（不佔行動格）。單體 攻擊×200% 物理傷害（吃調節倍率與增傷）。之後本回合我方每消耗一次能量，下一次技能倍率 +20%（回合結束清空）。${c&&c.mAdj!=null?`（調節 ${mcRoman(c.mAdj)||'無'}・能量 ${state.en}）`:''}`,
    use(c){ fnSpend(c,2); const m=mcCast(c); dealDamage(c,T(),2.0*m); c.rain=true; } },
  mcE2:{ name:'美人看破', ...enCost(1), enOnce:true,
    desc:()=>`消耗 1 點全隊能量（不佔行動格）。一卡：每回合只放一次。敵方全體物理防禦 -30%，自身物理傷害 +60%（永久，不疊加）。調節二以上：穿透 +30% 一回合；調節三以上：再驅散敵方所有增益。`,
    use(c){ fnSpend(c,1); const lv=c.mAdj||0; mcCast(c);
      E().forEach(e=>{ addBuff(e,{key:'mcBreak',name:'看破',turns:999,good:false,mods:{physDefDown:.3}}); floatText(e,'物防↓','info'); });
      addBuff(c,{key:'mcPhys',name:'看破',turns:999,good:true,mods:{physDmg:.6}});
      if(lv>=2) addBuff(c,{key:'mcPen',name:'穿透',turns:1,good:true,mods:{pen:.3}});
      if(lv>=3) E().forEach(e=>dispel(e,99)); } },
  mcUltX:{ name:'致命溫柔', freeUlt:true,
    desc:()=>'（累積消耗能量 12 點可釋放，不佔行動格）進入「彼岸」：回合結束時才對單體造成 攻擊×650% 物理傷害，期間我方每消耗 1 點能量倍率 +20%。不再提供調節；打出後解鎖調節六／七。',
    use(c){ if(c.higan){ log(`🌂 ${c.name} 已在彼岸中`); return; } c.higan={pts:0}; addBuff(c,{key:'mcHigan',name:'彼岸',turns:1,good:true,dispellable:false}); log(`🌂 ${c.name} 進入【彼岸】，回合結束打出大招`); } },
  mcS1:{ name:'小雨與拍打', attack:true, desc:()=>`單體 攻擊×200% 物理傷害。調節二：倍率 ×1.15，下回合技能1 獲得「調節進化Ⅰ」（至少調節二）。調節三：倍率 ×1.3，下回合所有技能獲得「調節進化Ⅱ」（調節三）。`,
    use(c){ dealDamage(c,T(),2.0); if(c.curAdj===2) c.evoINext=true; if(c.curAdj>=3) c.evoIINext=true; } },
  mcS2:{ name:'美人看破', desc:()=>`敵方全體物理防禦 -30%，自身物理傷害 +30%（沒寫回合＝永久，不疊加）。調節二：額外 +15% 穿透一回合；調節三：驅散敵方所有增益。`,
    use(c){ E().forEach(e=>{ addBuff(e,{key:'mcBreak',name:'看破',turns:999,good:false,mods:{physDefDown:.3}}); floatText(e,'物防↓','info'); });
      addBuff(c,{key:'mcPhys',name:'看破',turns:999,good:true,mods:{physDmg:.3}});
      if(c.curAdj===2) addBuff(c,{key:'mcPen',name:'穿透',turns:1,good:true,mods:{pen:.15}});
      if(c.curAdj>=3) E().forEach(e=>dispel(e,99)); } },
  mcUlt:{ name:'致命溫柔', attack:true, desc:()=>`單體 攻擊×650% 物理傷害；下一回合 +1 階調節，回合開始若處在調節下，額外施放一次技能1（不佔行動格、不給大招點）。`,
    use(c){ dealDamage(c,T(),6.5,{ult:true,label:'大招'}); c.adjNext=(c.adjNext||0)+1; c.freeS1=true; } },
});
fnCardNames('mcC','michiko');
