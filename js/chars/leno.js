'use strict';
// 萊諾（3.8下半）土系 男性・力場／主C／單體魔法／長線爆發（Claude 設計；使用者指定要單體長線爆發）
// 沉積 c.lnS：我方每注入 10 點力場一層（溢出也算，餘數 c.lnR 留到下次），每層自身傷害 +4%（獨立乘區，60 層 ×3.4），最多 60 層，永久
// 斷層 c.lnF：力場三階每結束一次一道，自身傷害 ×1.85 連乘（core.js dmgMul）、免傷 +8%（v16.js allyDR），最多五道，永久
// 二階沒升上去而退回一階不算；大招在三階中施放會呼叫 fieldBreak() 立刻結束三階
const LN_SMAX=60, LN_FMAX=5, LN_ULT=2;
// 倍率是照使用者要求調的：要超過貝利爾、追上毒隊（檔案 06 約 1400～1600 萬），不要自行下修
const lnMul=c=>Math.pow(1.85,c.lnF||0);
CHARS.leno={ name:'萊諾', ver:'3.8下半', star:5, elem:'土', gender:'男性', tags:'力場/主C/魔法/單體', color:'#b7793f',
  hp:1100, atk:128, def:65, cr:.15, cd:.6,
  passives:[
    ['沉積','我方每注入 10 點力場（溢出的也算），獲得一層「沉積」：自身傷害 +4%（獨立相乘，60 層 ×3.4），最多 60 層，整場有效。每回合開始為我方注入 6 點力場。<br>力場：我方共用，30／65／100 點進入一／二／三階；三階持續兩回合，結束後退回一階並保留 30 點。'],
    ['斷層','力場三階每結束一次，獲得一道「斷層」，最多五道，整場有效。每道使自身傷害 ×1.85（連乘，五道 ×21.7）、免傷 +8%，獲得時回復 15% 最大生命。'] ],
  init:c=>{ Object.assign(c,{lnS:0,lnR:0,lnF:0}); },
  res:c=>`${fieldTxt()}・沉積 ${c.lnS}/${LN_SMAX}・斷層 ${c.lnF}/${LN_FMAX}`,
  dmgMul:c=>lnMul(c)*(1+.04*c.lnS),
  turnStart(c){ addField(6); },
  onField(c,n){ c.lnR+=n; const k=Math.floor(c.lnR/10); c.lnR-=k*10; c.lnS=Math.min(LN_SMAX,c.lnS+k); },
  onFieldReset(c,had){ if(had!==3||c.lnF>=LN_FMAX) return; c.lnF++;
    floatText(c,`斷層 ${c.lnF}`,'info'); log(`⛰️ ${c.name}【斷層】第 ${c.lnF} 道：自身傷害 ×${lnMul(c).toFixed(2)}、免傷 ${c.lnF*8}%`); heal(c,c,c.maxHp*.15); },
  skills:['lnS1','lnS2'], ult:'lnUlt',
  look:{hair:['#c9a27a','#4a2f1d'],eye:'#d97706',outfit:'#3b2a20',trim:'#b7793f',accent:'#fbbf24',short:true,
    front:`<path d="M74 78 l10 -16 l10 16z" fill="#b7793f" stroke="#fbbf24"/><path d="M72 84 h24 M74 89 h20" stroke="#fbbf24" stroke-width="1.5"/>`} };

Object.assign(SKILLS,{
  lnS1:{ name:'鑿岩', attack:true, desc:c=>`單體 攻擊×175% 魔法傷害，並注入 12 點力場。每有一道斷層，追加一段 攻擊×35% 魔法傷害${c&&c.lnF?`（現在 ${c.lnF} 段）`:''}。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,{type:'magic'}); for(let i=0;i<c.lnF&&t.alive;i++) dealDamage(c,t,.35,{type:'magic',label:`斷層 ${i+1}`});
      addField(12); floatText(c,'力場 +12','info'); } },
  lnS2:{ name:'地鳴', attack:true, desc:()=>`單體 攻擊×230% 魔法傷害，並注入 8 點力場。力場一／二／三階時，無視敵人 10／20／30% 防禦。`,
    use(c){ dealDamage(c,T(),2.3,{type:'magic',pen:fieldStage()*.1}); addField(8); floatText(c,'力場 +8','info'); } },
  // 大招：主擊＋每道斷層一次「崩落」重擊；目標倒下時剩下的重擊轉打下一個
  lnUlt:{ name:'板塊崩落', attack:true, desc:c=>`單體 攻擊×500% 魔法傷害，每層沉積倍率 +5%${c&&c.lnS?`（現在 ${500+c.lnS*5}%）`:'（60 層時 800%）'}。每有一道斷層，追加一次 攻擊×${LN_ULT*100}% 的崩落重擊。力場三階中施放會先結束三階並立刻獲得一道斷層，這次大招就吃得到；斷層已滿五道時，改為三階延長一回合。`,
    use(c){ const f=state.field;
      if(f.lock>0){ if(c.lnF<LN_FMAX) fieldBreak(); else { f.lock++; log(`⛰️ ${c.name}【板塊崩落】力場三階延長一回合`); } }
      dealDamage(c,T(),5+c.lnS*.05,{type:'magic',ult:true,label:`沉積 ${c.lnS}`});
      for(let i=0;i<c.lnF&&E().length;i++) dealDamage(c,T(),LN_ULT,{type:'magic',ult:true,label:`崩落 ${i+1}`}); } },
});
