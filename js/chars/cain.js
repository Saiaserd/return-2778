'use strict';
// 凱因（3.7上半）暗系 男性・位移／主C（Claude 設計）
// 影子 c.kzS[站位]：離開前半站位留「刃影」、後半站位留「霧影」；我方行動結束時一起出手，兩種都有就追加「無月斬」
// 夜步 c.kzN：累積取得的核石，5／10／15 顆解鎖三階。站位系統在 js/systems/shift.js
const KZ_NEED=[5,10,15];
const kzTier=c=>KZ_NEED.filter(n=>c.kzN>=n).length;
const kzHalf=()=>allies.length<2?1:Math.ceil(allies.length/2);   // 站位 < kzHalf ＝ 前半
const kzCount=c=>{ const h=kzHalf(); return [c.kzS.slice(0,h).reduce((a,b)=>a+b,0),c.kzS.slice(h).reduce((a,b)=>a+b,0)]; };
function kzShadow(c,i){ const cap=kzTier(c)>=2?2:1; if(c.kzS[i]>=cap) return; c.kzS[i]++; floatText(c,i<kzHalf()?'刃影':'霧影','info'); }
// 核石會從換位、隊友技能、武器進來，統一用差額計算
function kzSync(c){ const n=coreOf(c); if(n>c.kzSeen){ const a=kzTier(c); c.kzN+=n-c.kzSeen; const b=kzTier(c); if(b>a){ floatText(c,`夜步 ${'ⅠⅡⅢ'[b-1]}`,'info'); log(`🌑 ${c.name}【夜步】累積 ${c.kzN} 顆核石，解鎖第 ${b} 階`); } } c.kzSeen=n; }
function kzStrike(c,why){
  const [a,b]=kzCount(c); if(!a&&!b||!E().length) return;
  log(`🌑 ${c.name}【雙影】${why}：刃影 ${a}、霧影 ${b}`); c.kzS=[0,0,0,0]; if(typeof CHARFX!=='undefined') CHARFX.cain?.shadows?.(c,{blade:a,mist:b,finish:!!(a&&b),target:T(),foes:E().slice()});
  const o={noCrit:kzTier(c)<1,dmgBonus:c.kzUp||0}, was=c.casting; c.casting='skill';
  for(let i=0;i<b&&E().length;i++) E().forEach(e=>{ dealDamage(c,e,.9,{...o,label:'霧影'}); kzMist(e); });
  for(let i=0;i<a&&E().length;i++) dealDamage(c,T(),1.8,{...o,label:'刃影'});
  if(a&&b&&E().length) (kzTier(c)>=3?E():[T()]).forEach(e=>dealDamage(c,e,4,{dmgBonus:c.kzUp||0,label:'無月斬'}));
  c.casting=was;
}
function kzMist(e){ if(!e.alive) return; const b=e.buffs.find(x=>x.key==='kzMist'), n=Math.min(3,(b?b.n:0)+1); if(b){ b.n=n; b.turns=2; b.mods={defPct:-.08*n}; } else addBuff(e,{key:'kzMist',name:'霧影',turns:2,good:false,n,mods:{defPct:-.08}}); }

CHARS.cain={ name:'凱因', ver:'3.7上半', star:5, elem:'暗', gender:'男性', tags:'位移/主C/單體', color:'#7c6bb0',
  hp:980, atk:132, def:48, cr:.18, cd:.65, shifter:true,
  passives:[
    ['雙影','自己離開一個站位時（被隊友擠動也算）在原地留下影子，每格最多一道：前半站位留「刃影」，後半站位留「霧影」。我方行動結束時影子一起出手：刃影 單體 攻擊×180%；霧影 群體 攻擊×90%，敵人防禦 -8%（兩回合，最多三層）。兩種影子都有時，追加「無月斬」：單體 攻擊×400%。皆為物理傷害。'],
    ['夜步','累積取得 5／10／15 顆核石時依序解鎖（整場）：影子可以爆擊／每格可以留兩道影子／無月斬改為打全體。'] ],
  init:c=>{ Object.assign(c,{kzS:[0,0,0,0],kzN:0,kzSeen:0,kzPos:0,kzUp:0,kzCut:0,kzAlt:0}); },
  battleStart(c){ c.kzPos=lineIdx(c); },
  res:c=>{ const [a,b]=kzCount(c); return `刃影 ${a}・霧影 ${b}・核石 ${coreOf(c)}・夜步 ${c.kzN}（${kzTier(c)} 階）${c.kzUp?`・影子傷害 +${Math.round(c.kzUp*100)}%`:''}${hasBuff(c,'kzNight')?`・無月之夜 ${c.kzCut}/8`:''}`; },
  turnStart(c){ kzSync(c); c.kzUp=0; c.kzCut=0; },
  onShift(c,moved){
    if(moved.includes(c)){ kzShadow(c,c.kzPos); c.kzPos=lineIdx(c); } kzSync(c);
    if(hasBuff(c,'kzNight')) moved.forEach(()=>{ if(c.kzCut>=8) return; c.kzCut++; react(()=>{ if(c.alive&&E().length) dealDamage(c,T(),1.2,{label:'無月之夜'}); }); });
  },
  endTurn(c){ kzSync(c); if(kzCount(c).some(Boolean)){ anim(c,'lunge'); banner(`${c.name}・雙影`,CHARS.cain.color,false); kzStrike(c,'一起出手'); } },
  skills:['kzS1','kzS2'], ult:'kzUlt',
  look:{hair:['#4b4660','#17141f'],eye:'#a78bfa',outfit:'#1b1826',trim:'#7c6bb0',accent:'#c4b5fd',short:true,
    front:`<path d="M80 60 l4 26 l4 -26z" fill="#c4b5fd" stroke="#2e2a44"/><rect x="78" y="86" width="12" height="3" fill="#7c6bb0"/>`} };

// 只有一個人出戰時沒辦法換位，改成施放技能就輪流留下兩種影子
const kzAlone=c=>{ if(allies.length>1) return false; kzShadow(c,c.kzAlt); c.kzAlt^=1; return true; };
Object.assign(SKILLS,{
  kzS1:{ name:'斷影', attack:true, desc:()=>'自身向前一格（已在最前時繞到最後），單體 攻擊×210% 物理傷害。踩到自己留下的影子時吸收一道，倍率 +120%。',
    use(c){ let m=2.1;
      if(!kzAlone(c)&&shiftOn()){ if(lineIdx(c)>0) shiftMove(c,1); else shiftTo([...state.line.slice(1),c.id]);
        const i=lineIdx(c); if(c.kzS[i]>0){ c.kzS[i]--; m+=1.2; floatText(c,'吸收影子','info'); } }
      dealDamage(c,T(),m,{label:m>3?'吸收影子':''}); } },
  kzS2:{ name:'替身', desc:()=>'和指定的隊友交換站位（沒指定時選最遠的隊友），兩人原本的位置都留下影子。消耗最多五顆核石，每顆使本回合影子與無月斬傷害 +15%。',
    use(c){ if(!kzAlone(c)&&shiftOn()){ const i=lineIdx(c), p=state.allyPick, u=p&&p!==c&&p.alive?p:aliveAllies().filter(a=>a!==c).sort((a,b)=>Math.abs(lineIdx(b)-i)-Math.abs(lineIdx(a)-i))[0];
        if(u){ const j=lineIdx(u), l=state.line.slice(); l[i]=u.id; l[j]=c.id; shiftTo(l); kzShadow(c,j); } }
      kzSync(c); const n=Math.min(5,coreOf(c)); if(n){ addCore(c,-n); c.kzSeen=coreOf(c); c.kzUp=Math.min(.75,(c.kzUp||0)+n*.15); log(`🌑 ${c.name}【替身】消耗 ${n} 顆核石，影子傷害 +${Math.round(c.kzUp*100)}%`); } } },
  kzUlt:{ name:'千影歸一', attack:true, desc:()=>'單體 攻擊×700% 物理傷害，並立刻引爆場上所有影子。之後兩回合「無月之夜」：我方每有一人位移，凱因立刻補一刀 攻擊×120%，每回合最多八刀。',
    use(c){ dealDamage(c,T(),7,{ult:true,label:'大招'}); kzStrike(c,'引爆'); addBuff(c,{key:'kzNight',name:'無月之夜',turns:2,good:true,dispellable:false}); } },
});
