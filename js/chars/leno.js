'use strict';
// 萊諾（3.8下半）土系 男性・力場／主C／單體魔法／長線
// 使用者指定：機制參考《重返未來1999》告死鳥，名詞改用自己的地層主題
//   對照：琥珀光＝電弧光、沉積＝顫動電弧、裂隙＝斷裂點、礦脈＝高溫焊合、鑽掘＝縫合、崩岩＝暴力縫合、力場＝涌動電場
// 琥珀光 c.lnA（最多 60）、沉積 c.lnV（最多 240，永久）：每層攻擊 +0.3%（lnSet 同步到 permAtk）、傷害 +LN_K（獨立乘區，core.js dmgMul）
//   力場三階結束時，琥珀光全部轉成沉積（1:1），每 2 層再注入 1 點力場
// 礦脈 e.lnWeld（全場只有一個目標）：被我方攻擊時萊諾 +1 琥珀光；魔法攻擊再 +1，且目標魔法防禦 -1%（最多 -50%）
// 裂隙 e.lnK：崩岩命中時消耗一層，觸發該力場階數的額外效果
// 鑽掘 c.lnSew：剩餘回合數（可疊加），每次我方回合結束自動打一次「崩岩」（lnStrike）
const LN_A=60, LN_V=240, LN_K=.03;   // 使用者定：砍到 .008 是測法誤判，2026-12-29 調回 3%，不要自行下修
// 改層數一律走 lnSet，攻擊加成才會同步
function lnSet(c,a,v){ a=Math.min(LN_A,a); v=Math.min(LN_V,v); c.permAtk=(c.permAtk||0)+.003*(a+v-c.lnA-c.lnV); c.lnA=a; c.lnV=v; }
const lnArc=(c,n)=>lnSet(c,c.lnA+n,c.lnV);
const lnWelded=()=>E().find(e=>e.lnWeld);
function lnWeld(c,e){ enemies.forEach(x=>{ if(x!==e&&x.lnWeld){ x.lnWeld=false; x.buffs=x.buffs.filter(b=>b.key!=='lnWeld'); } });
  e.lnWeld=true; addBuff(e,{key:'lnWeld',name:'礦脈',turns:9999,good:false,dispellable:false,n:0,mods:{magDefDown:0}}); }
// 礦脈的目標倒下：轉給生命比例最低的敵人（首領優先），裂隙一起帶過去
function lnPass(c){ const d=enemies.find(e=>e.lnWeld&&!e.alive); if(!d) return; const k=d.lnK||0; d.lnWeld=false; d.lnK=0;
  const boss=e=>e.endless||e.boss?1:0, t=E().slice().sort((a,b)=>boss(b)-boss(a)||a.hp/a.maxHp-b.hp/b.maxHp)[0]; if(!t) return;
  lnWeld(c,t); t.lnK=(t.lnK||0)+k; floatText(t,'礦脈','info'); log(`⛰️ ${c.name}【礦脈共鳴】礦脈轉移到 ${t.name}（裂隙 ${t.lnK}）`); }
function lnStrike(c,why){
  lnPass(c); const t=lnWelded()||T(); if(!t||!t.alive) return;
  const st=Math.max(1,fieldStage()), brk=t.lnK>0; let m=4;
  if(brk){ t.lnK--; if(st===1) lnArc(c,3); else if(st===2) m+=2+c.lnA*.05; else m+=6+(c.lnA+c.lnV)*.05; }
  log(`⛰️ ${c.name}【崩岩】${why}：力場 ${['','I','II','III'][st]} 階${brk?'，消耗一層裂隙':''}，倍率 ${Math.round(m*100)}%`);
  dealDamage(c,t,m,{type:'magic',ultLike:true,label:`崩岩 ${['','I','II','III'][st]}`});
  addField(20);
}
CHARS.leno={ name:'萊諾', ver:'3.8下半', star:5, elem:'土', gender:'男性', tags:'力場/主C/魔法/單體', color:'#b7793f',
  hp:1100, atk:128, def:65, cr:.15, cd:.6,
  passives:[
    ['地層沉積','入場時爆率 +10%。「琥珀光」最多 60 層、「沉積」最多 240 層（永久）：每層自身攻擊 +0.3%、傷害 +'+(LN_K*100)+'%（獨立相乘）。<br>力場三階結束時，所有琥珀光轉成等量的沉積，並且每 2 層再注入 1 點力場。進入三階時獲得三點大招點，三階期間大招點上限 +5。<br>力場：我方共用，30／65／100 點進入一／二／三階；三階持續兩回合。'],
    ['礦脈共鳴','帶有「礦脈」的敵人（同時只有一名）受到我方攻擊時，萊諾獲得一層琥珀光；魔法攻擊再多一層，並使牠魔法防禦 -1%（最多 -50%）。礦脈的敵人倒下時，礦脈與裂隙轉移給生命比例最低的敵人（首領優先）。<br><b>崩岩</b>：處於「鑽掘」時，每回合我方行動結束自動攻擊礦脈的敵人，攻擊×400% 魔法傷害（吃大招加成），並注入 20 點力場。目標有「裂隙」時消耗一層：一階 琥珀光 +3；二階 倍率 +200%，每層琥珀光再 +5%；三階 倍率 +600%，每層琥珀光與沉積再 +5%。'] ],
  init:c=>{ Object.assign(c,{lnA:0,lnV:0,lnSew:0}); c.permCritRate=(c.permCritRate||0)+.1; },
  res:c=>{ const w=lnWelded(); return `${fieldTxt()}・琥珀光 ${c.lnA}/${LN_A}・沉積 ${c.lnV}/${LN_V}${c.lnSew?`・鑽掘 ${c.lnSew} 回合`:''}${w?`・裂隙 ${w.lnK||0}`:''}`; },
  dmgMul:c=>1+LN_K*(c.lnA+c.lnV),
  onDamage(self,src,tgt,info){
    if(tgt.isAlly||!tgt.lnWeld) return;
    if(!info.dot){ lnArc(self,info.type==='magic'?2:1);
      if(info.type==='magic'){ const b=tgt.buffs.find(x=>x.key==='lnWeld'); if(b&&b.n<50){ b.n++; b.mods={magDefDown:.01*b.n}; } } }
    if(!tgt.alive) lnPass(self);
  },
  turnStart(c){ lnPass(c); },
  onFieldLock(c){ c.ultMaxX=0; c.ultMaxX=ultCap(c)+5; addUlt(c,3); floatText(c,'大招點 +3','info'); },
  onFieldReset(c,had){ if(had!==3) return; c.ultMaxX=0; c.ult=Math.min(ultCap(c),c.ult);
    const n=c.lnA; if(!n) return; lnSet(c,0,c.lnV+n);
    floatText(c,`沉積 ${c.lnV}`,'info'); log(`⛰️ ${c.name}【地層沉積】三階結束：${n} 層琥珀光轉成沉積（${c.lnV}/${LN_V}）`); addField(Math.floor(n/2)); },
  async endTurn(c){ if(!(c.lnSew>0)||!E().length) return; c.lnSew--;
    banner(`${c.name}・崩岩`,CHARS.leno.color,false); c.castKey='lnS1'; vfxCast(c); anim(c,'lunge'); await wait(300);
    c.casting='skill'; lnStrike(c,'回合結束'); c.casting=null; render(); await wait(400); },
  skills:['lnS1','lnS2'], ult:'lnUlt',
  look:{hair:['#c9a27a','#4a2f1d'],eye:'#d97706',outfit:'#3b2a20',trim:'#b7793f',accent:'#fbbf24',short:true,
    front:`<path d="M74 78 l10 -16 l10 16z" fill="#b7793f" stroke="#fbbf24"/><path d="M72 84 h24 M74 89 h20" stroke="#fbbf24" stroke-width="1.5"/>`} };

const lnFeed=c=>{ addField(10); floatText(c,'力場 +10','info'); };   // 每次主動行動注入 10 點
const lnBreak=t=>{ if(t.alive){ t.lnK=(t.lnK||0)+1; floatText(t,`裂隙 ${t.lnK}`,'info'); } };
Object.assign(SKILLS,{
  lnS1:{ name:'鑿岩', attack:true, desc:()=>'單體 攻擊×300% 魔法傷害，獲得四層琥珀光，並給目標一層裂隙。注入 10 點力場。',
    use(c){ const t=T(); lnArc(c,4); dealDamage(c,t,3,{type:'magic'}); lnBreak(t); lnFeed(c); } },
  lnS2:{ name:'探脈', desc:()=>'使一名敵人帶上「礦脈」，自身進入「鑽掘」兩回合（重複施放時回合數相加）。目標已經帶有礦脈時，改為再獲得四層琥珀光並給牠一層裂隙。注入 10 點力場。',
    use(c){ const t=T(); if(t.lnWeld){ lnArc(c,4); lnBreak(t); } else lnWeld(c,t);
      c.lnSew+=2; floatText(c,`鑽掘 ${c.lnSew} 回合`,'info'); lnFeed(c); } },
  lnUlt:{ name:'板塊崩落', attack:true, desc:()=>'單體 攻擊×700% 魔法傷害，給目標一層裂隙，並立刻觸發一次崩岩（不消耗鑽掘回合）。注入 10 點力場。',
    use(c){ const t=T(); dealDamage(c,t,7,{type:'magic',ult:true,label:'大招'}); lnBreak(t); lnStrike(c,'大招'); lnFeed(c); } },
});
