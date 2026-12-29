'use strict';
// 貝利爾（3.2 限定）：薪火／追擊／輸出
// 設計原文的「天賦1 來財／天賦2 免費的」照內容當成技能 1／2。
const BY_CRYS={
  red:{n:'紅水晶',d:'每回合開始獲得 10 層薪火',col:'#ef4444'},
  green:{n:'綠水晶',d:'水晶掌控所需的累積薪火 −5 層',col:'#22c55e'},
  blue:{n:'藍水晶',d:'薪火上限 +30 層',col:'#3b82f6'},
  purple:{n:'紫水晶',d:'每釋放 3 次水晶掌控，再追擊一次',col:'#a855f7'} };
let byPick=(()=>{ try{ const v=JSON.parse(localStorage.getItem('w3022.beryl')); return Array.isArray(v)&&v.length===2&&v.every(k=>BY_CRYS[k])?v:['red','blue']; }catch(e){ return ['red','blue']; } })();
const byHas=(c,k)=>(c.crys||[]).includes(k);
// 薪火上限 80；隊上每多一名薪火角色 +20；藍水晶 +30
const byCap=c=>fireCap();   // 全隊共用薪火上限（js/systems/v16.js）
const BY_CTRL_MAX=65;   // 消耗貨幣疊的水晶掌控倍率層數上限（每層 +3%）
const byS=c=>(c&&c.shape)||0;   // 璀璨切面（塑造，js/systems/crystal.js SHAPES.beryl）
const byMult=c=>(byS(c)>=2?2.5:2.05)+(byS(c)>=2?.04:.03)*(c.ctrlUp||0);   // 水晶掌控倍率（塑造二：250%、每枚 +4%）
const byNeed=c=>Math.max(5,(byS(c)>=1?15:20)-(byHas(c,'green')?5:0)-(c.byCut||0));
const byEff=()=>{ const n=E().length; return n>=4?1:n===3?1.25:n===2?1.5:2; };   // 敵人越少，疊薪火越快
// 獲得薪火：raw＝固定量（不吃敵人數效率）
function byGain(c,n,why,raw){
  if(!c||!c.alive||n<=0) return;
  const tp=allies.find(a=>a.id==='tephe'&&a.crystal&&a.alive), g=Math.max(1,Math.round(raw?n:n*byEff()*(tp?tpEff(tp):1))), add=Math.min(g,Math.max(0,byCap(c)-c.fire));
  if(tp&&g>add) tp.fireOver=Math.min(40,tp.fireOver+g-add);   // 泰普荷晶化二：溢出儲存
  c.fire+=add; if(tp) tpSync(tp); c.fireTurn+=g; c.fireAcc+=g;
  floatText(c,`薪火 +${add}`,'info'); if(why) log(`🔥 ${c.name}【薪火】+${add}（${why}${add<g?'，已達上限':''}）`);
  byTry(c);
}
function byCoin(c,d){
  c.coin=Math.max(0,c.coin+d);
  if(d<0){ c.coinSpent-=d; c.ctrlUp=Math.min(BY_CTRL_MAX,(c.ctrlUp||0)-d); if(c.coin===0&&c.budget){ c.budget=false; c.overNext=true; log(`💰 ${c.name}【預算】貨幣用完，下回合「超出預算」`); } }
  else byTry(c);
}
// 累積薪火達門檻就花一枚貨幣放水晶掌控
function byTry(c){
  while(c.alive&&E().length&&c.coin>0&&c.fireAcc>=byNeed(c)){ c.fireAcc-=byNeed(c); const m=byMult(c); byCoin(c,-1); react(()=>byControl(c,false,m)); }
}
function byControl(c,extra,mm){
  if(!c.alive||!E().length) return;
  log(`💎 ${c.name}【水晶掌控】${extra?'紫水晶追加':''}`); anim(c,'lunge'); banner(`貝利爾・水晶掌控${extra?'（紫水晶）':''}`,CHARS.beryl.color);
  const m=mm||byMult(c);
  E().forEach(e=>dealDamage(c,e,m,{chase:true,chaseKey:'byControl',label:`水晶掌控 ${Math.round(m*100)}%`}));
  chaseEvent(c);
  if(!extra&&byHas(c,'purple')&&++c.byChain>=3){ c.byChain=0; react(()=>byControl(c,true,mm)); }
}
// v16.js addBurn／burnDecay、core.js 擊殺時呼叫
function berylBurn(e,n){ const b=findAlly('beryl'); if(b&&b.alive&&n>0) byGain(b,n,'燃燒'); }
function berylBurnLost(n){ const b=findAlly('beryl'); if(!b||!b.alive||n<=0||!b.fire) return; const k=Math.min(b.fire,Math.ceil(n*.5)); b.fire-=k; log(`🔥 ${b.name}【薪火】敵方燃燒消退，薪火 −${k}`); }
function berylDeath(e){
  const b=findAlly('beryl'), n=e.burn||0; if(!b||!b.alive||!n) return; e.burn=0;
  const left=E(); if(!left.length) return;
  const t=left.slice().sort((x,y)=>(x.burn||0)-(y.burn||0))[0];
  log(`💎 ${b.name}【破碎水晶】把 ${e.name} 的 ${n} 層燃燒轉移到 ${t.name}`); react(()=>addBurn(t,n,b));
}
// 水晶重亮：手牌最左邊的特殊卡，不佔行動格、不排進行動序列，按下立刻生效
function byRelight(c){ const n=c.relightReady||0; c.relightReady=0; if(!n||!c.alive) return;
  const k=Math.min(c.fire,n); c.fire-=k; c.fireAcc+=k;
  log(`💎 ${c.name}【水晶重亮】${n===50?'高':n===30?'中':'低'}：清除 ${k} 層薪火，算進水晶掌控`); floatText(c,`水晶重亮 −${k}`,'info');
  byTry(c); if(typeof flush==='function') flush(); render(); }
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'beryl', ok:()=>{ const c=findAlly('beryl'); return c&&c.relightReady>0&&state.phase==='plan'; },
  html:()=>{ const c=findAlly('beryl'), n=c.relightReady, lv=n===50?'高':n===30?'中':'低';
    return `<button class="card spcard by-relight lv${lv==='高'?3:lv==='中'?2:1}" title="水晶重亮（${lv}）：清除 ${n} 層薪火並算進水晶掌控的累積。不佔行動格。"><span class="spgem"></span><b>水晶重亮</b><small>${lv}・清除 ${n} 層</small><em>特殊</em></button>`; },
  use:()=>byRelight(findAlly('beryl')) });

// 開場選兩顆水晶
function byPicker(c){
  let sel=(c.crys||byPick).slice(), m=$('byModal');
  if(!m){ m=document.createElement('div'); m.className='modal bymodal'; m.id='byModal'; document.body.appendChild(m); }
  m.classList.toggle('by-christmas',skinOf('beryl')==='beryl_christmas');
  m.classList.toggle('by-vogue',skinOf('beryl')==='beryl_vogue');
  const gem=k=>`<i class="bygem" data-gem="${k}" aria-hidden="true"></i>`;
  m.innerHTML=`<div class="box bybox" role="dialog" aria-modal="true" aria-labelledby="byTitle" aria-describedby="byHint">
    <header class="byhead"><small>貝利爾　◇　BERYL</small><h2 id="byTitle">水晶之心</h2>
      <p id="byHint">選擇兩顆水晶，效果持續整場戰鬥</p></header>
    <div class="bylist">${Object.entries(BY_CRYS).map(([k,v])=>
      `<button class="bycr" data-k="${k}" style="--c:${v.col}">${gem(k)}
        <span class="bytx"><b>${v.n}</b><small>${v.d}</small></span><em aria-hidden="true"></em></button>`).join('')}</div>
    <div class="byfoot"><div class="bysum" aria-live="polite"></div><button class="btn main byok" id="byOk"></button></div></div>`;
  const buttons=m.querySelectorAll('.bycr'), ok=$('byOk');
  const previousFocus=document.activeElement;
  m.onkeydown=e=>{
    if(e.key!=='Tab') return;
    const first=buttons[0], last=ok.disabled?buttons[buttons.length-1]:ok;
    if(e.shiftKey&&e.target===first){ e.preventDefault(); last.focus(); }
    if(!e.shiftKey&&e.target===last){ e.preventDefault(); first.focus(); }
  };
  const draw=()=>{
    buttons.forEach(b=>{
      const i=sel.indexOf(b.dataset.k);
      b.setAttribute('aria-pressed',String(i>=0));
      b.querySelector('em').textContent=i>=0?i+1:'';
    });
    m.querySelector('.bysum').innerHTML=[0,1].map(i=>{
      const k=sel[i];
      return k?`<span>${gem(k)}${BY_CRYS[k].n}</span>`:'<span class="empty">◇　未選</span>';
    }).join('<s>＋</s>');
    ok.disabled=sel.length!==2;
    ok.textContent=ok.disabled?`再選 ${2-sel.length} 顆`:'確認選擇';
  };
  buttons.forEach(b=>b.onclick=()=>{
    const k=b.dataset.k;
    sel=sel.includes(k)?sel.filter(x=>x!==k):[...sel.slice(-1),k];
    draw();
  });
  ok.onclick=()=>{
    if(sel.length!==2) return;
    c.crys=sel.slice(); byPick=sel.slice();
    try{ localStorage.setItem('w3022.beryl',JSON.stringify(byPick)); }catch(e){}
    m.classList.remove('show'); log(`💎 ${c.name}【水晶之心】選擇 ${sel.map(k=>BY_CRYS[k].n).join('＋')}`); render();
    previousFocus?.focus({preventScroll:true});
  };
  draw(); m.classList.add('show');
  buttons[0].focus({preventScroll:true});
}

CHARS.beryl={ name:'貝利爾', ver:'3.2限定', star:5, elem:'光', gender:'女性', tags:'薪火/追擊/輸出', color:'#f5c76b',
  hp:1000, atk:125, def:52, cr:.12, cd:.6,
  passives:[
    ['水晶之心','開場從紅／綠／藍／紫四顆水晶挑兩顆（紅：每回合 +10 薪火；綠：水晶掌控所需 −5；藍：薪火上限 +30；紫：每 3 次水晶掌控再追擊一次）。<br>我方每讓敵人疊一層燃燒，貝利爾獲得一層薪火（上限 80，隊上每多一名薪火角色 +20）；敵方燃燒消退時，薪火減少消退量的一半。每層薪火使貝利爾追擊傷害 +1.4%（追擊攻擊 +0.4%、追擊傷害 +1%）。<br>我方每累積獲得 20 層薪火，消耗一枚貨幣釋放「水晶掌控」：全體 攻擊×205% 物理追擊傷害（來財疊的倍率另外加上去）。'],
    ['破碎水晶','一回合內消耗 2 枚以上貨幣，下回合水晶掌控所需 −5。敵人剩 4／3／2／1 名時，薪火堆疊效率 ×1／1.25／1.5／2。敵人倒下時，牠身上的燃燒轉移給燃燒最少的敵人（照樣給薪火）。<br>回合結束時依本回合疊的薪火（未滿 15／15～34／35 以上）給下回合低／中／高「水晶重亮」：回合開始把 10／30／50 層薪火直接算進水晶掌控的累積。'] ],
  init(c){ Object.assign(c,{fire:0,fireAcc:0,fireTurn:0,coin:0,coinSpent:0,byChain:0,ctrlUp:0,relight:0,byCut:0,byCutNext:0,budget:false,overNext:false,crys:byPick.slice()});
    if(!window.BOT_RUN) setTimeout(()=>{ if(state.phase!=='over'&&findAlly('beryl')===c) byPicker(c); },900); },
  res:c=>`薪火 ${c.fire}/${byCap(c)}・貨幣 ${c.coin}${c.budget?'（預算）':''}・掌控 ${Math.min(c.fireAcc,byNeed(c))}/${byNeed(c)}・${(c.crys||[]).map(k=>BY_CRYS[k].n[0]).join('')}`,
  dmgMod:(c,t,opt)=>opt.chase&&!t.isAlly?c.fire*(byS(c)>=4?.02:.014):0,
  turnStart(c){
    c.fireTurn=0; c.coinSpent=0; c.byCut=c.byCutNext; c.byCutNext=0;
    if(c.overNext){ const n=byS(c)>=3?4:3; c.overNext=false; log(`💰 ${c.name}【超出預算】貨幣 +${n}`); floatText(c,`貨幣 +${n}`,'info'); byCoin(c,n); }
    if(byHas(c,'red')) byGain(c,10,'紅水晶',true);
    c.relightReady=c.relight; c.relight=0;   // 水晶重亮：本回合可用的特殊卡（不佔行動格）
    if(window.BOT_RUN&&c.relightReady) byRelight(c);
  },
  endTurn(c){
    if(byS(c)>=1&&c.coinSpent>=4&&E().length){ log(`💰 ${c.name}【豪擲】本回合花了 ${c.coinSpent} 枚貨幣，免費釋放水晶掌控`); floatText(c,'豪擲','crit'); react(()=>byControl(c,false)); }
    if(c.coinSpent>=2){ c.byCutNext=5; log(`💎 ${c.name}【破碎水晶】本回合用了 ${c.coinSpent} 枚貨幣，下回合水晶掌控所需 −5`); }
    const lv=c.fireTurn>=35?2:c.fireTurn>=15?1:0; c.relight=(byS(c)>=4?[20,40,60]:[10,30,50])[lv];
    log(`💎 ${c.name}【水晶重亮】本回合疊了 ${c.fireTurn} 層薪火 → 下回合${['低','中','高'][lv]}（${c.relight} 層）`);
  },
  skills:['byS1','byS2'], ult:'byUlt',
  look:{hair:['#fff7d6','#e0a93b'],eye:'#d97706',outfit:'#fffaf0',trim:'#d4a017',accent:'#a855f7'} };

Object.assign(SKILLS,{
  byS1:{ name:'來財', desc:c=>`自身獲得 3 枚貨幣並進入「預算」：貨幣全部用完時，下回合「超出預算」再給 3 枚。<br>每消耗一枚貨幣，水晶掌控倍率永久 +3%（最多 ${BY_CTRL_MAX} 層，+195%）。${c?`（目前 ${c.ctrlUp||0} 層，水晶掌控 ${Math.round(byMult(c)*100)}%）`:''}`,
    use(c){ const n=byS(c)>=3?4:3; c.budget=true; floatText(c,`貨幣 +${n}`,'info'); byCoin(c,n); } },
  byS2:{ name:'免費的', attack:true, desc:()=>`單體 攻擊×235% 物理傷害，給目標 8 層燃燒；我方薪火低於上限一半時，自身再 +4 層薪火。`,
    use(c){ const t=T(); if(!t) return; const low=c.fire<byCap(c)/2; dealDamage(c,t,byS(c)>=3?3:2.35); addBurn(t,byS(c)>=3?12:8,c); if(low) byGain(c,4,'免費的',true); } },
  byUlt:{ name:'水晶流行雨', attack:true, desc:c=>`全體 攻擊×(350%＋薪火×2%) 物理傷害，消耗 60% 薪火；消耗幾層，自身爆率與爆傷就 +幾%，持續三回合。<br>施放後自身獲得 5 枚貨幣，攻擊力 +25%。${c?`（目前薪火 ${c.fire}）`:''}`,
    use(c){ const f=c.fire; E().forEach(e=>dealDamage(c,e,(byS(c)>=5?4.5:3.5)+f*.02,{ult:true,label:`大招・薪火×${f}`}));
      const used=Math.floor(f*(byS(c)>=5?.4:.6)); c.fire-=used;
      if(used){ addBuff(c,{key:'byRain',name:'流行雨',turns:3,good:true,mods:{critRate:used/100,critDmg:used/100}}); log(`💎 ${c.name}【水晶流行雨】消耗 ${used} 層薪火：爆率／爆傷 +${used}%（三回合）`); }
      const gc=byS(c)>=5?8:5; byCoin(c,gc); addBuff(c,{key:'byUltAtk',name:'流行雨・攻擊',turns:9999,good:true,dispellable:false,mods:{atkPct:.25}}); floatText(c,`貨幣 +${gc}・攻擊 +25%`,'info'); log(`💰 ${c.name}【水晶流行雨】獲得 ${gc} 枚貨幣，攻擊力 +25%`); } },
});
