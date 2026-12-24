'use strict';
// ====================== 戰鬥畫面：頂欄、手牌、排程 ======================
function render(){
  if(state.phase==='select') return;
  $('turnNo').textContent=isEndless()?`${state.turn}/${ENDLESS.turns}`:state.turn;
  const ed=isEndless()&&enemies[0];
  $('waveLbl').textContent=ed?'威脅':'波次';
  $('waveNo').textContent=ed?`Lv.${ed.level}`:`${Math.min(state.wave+1,WAVES.length)}/${WAVES.length}`;
  $('scoreChip').hidden=$('settleBtn').hidden=!ed;
  if(ed){ $('scoreNo').innerHTML=state.score.toLocaleString()+' '+edBadge(state.score); $('bestNo').textContent=Math.max(endlessBest(),state.score).toLocaleString(); $('settleBtn').disabled=state.phase!=='plan'; }
  const planned=state.phase==='plan'?plannedAP():0;
  $('apdots').innerHTML=Array.from({length:Math.max(TEAM_AP,state.ap)},(_,i)=>`<span class="orb ${i<state.ap-planned?'on':i<state.ap?'planned':''}"></span>`).join('');
  const ready=planReady();
  $('endTurn').disabled=!ready;
  $('endTurn').classList.toggle('ready',ready);
  $('endTurn').innerHTML={plan:ready?'開始<br>行動':'排程中',exec:'行動中',enemy:'敵方<br>行動',start:'回合<br>開始',wave:'下一波',over:'結束'}[state.phase]||'開始<br>行動';
  $('undoPlan').disabled=$('clearPlan').disabled=state.phase!=='plan'||!state.plan.length;
  $('game').dataset.phase=state.phase;
  $('phaseHint').textContent=state.phase==='plan'
    ?(ready?(canAddAny()?'可追加免費技能':'排程完成 · 開始行動'):`剩 ${state.ap-planned} 點 · ${curTarget()?.name||'選擇目標'}`)
    :({exec:'我方行動中…',enemy:'敵方行動中…',start:'回合開始…',wave:'清場！準備下一波…'}[state.phase]||'');
  stageSetActors(battleFormation());
  hudSync();
  $('party').innerHTML=partyHtml()+fireHud();
  $('gauges').innerHTML=allies.map(a=>CHARS[a.id].gauge?CHARS[a.id].gauge(a):'').join('');
  renderPlan();
  renderHand();
  renderEnSeq();
}
function cardHtml(c,kind,key,pj){
  const dis=!canPlan(c,kind,key), s=pj.get(c), free=!!freeFor(c,kind,key,s), lv=kind==='skill'?adjLevel(c,key):1, d=CHARS[c.id];
  const sk=SKILLS[key], sub=kind==='ult'?'大招':sk.cardIdx!=null?'能量卡':(c.skills.indexOf(key)===0?'技能一':'技能二');
  return `<button class="card ${kind==='ult'?'ult':''}" style="--c:${d.color};--e:${elemCol(d.elem)}" ${dis?'disabled':''}
      data-c="${allies.indexOf(c)}" data-kind="${kind}" data-k="${key}">
    <span class="cost ${free?'free':''}"><i>${free?0:1}</i></span>
    <div class="face">${sk.cardIdx!=null?`<div class="ecard"><b>${c.cards[sk.cardIdx]}</b><small>能量</small></div>`:artFace(c.id)}</div>
    <div class="sk">${SKILLS[key].name}</div>
    <div class="meta"><span>${sub}${lv>1?`・調節${lv===2?'二':'三'}`:''}</span>
    ${kind==='skill'?`<span class="used">${s.sleep?'睡夢':sk.noAct?'共用':`${s.acts}/${s.heat?Math.max(3,maxActs(c)):maxActs(c)}`}</span>`:''}</div>
    <div class="who">${sk.noAct?'全隊':c.name}</div></button>`;
}
function cardDesc(c,kind,key){
  const sk=SKILLS[key];
  return `<b>${sk.name}</b><small>${sk.noAct?'全隊':c.name}・${kind==='ult'?(sk.auto?'大招・自動釋放':'大招'):'技能'}・${sk.energy?`${sk.energy} 點能量`:kind==='ult'&&ultFree(c)?'不耗行動點':isFreeSk(c,key)?'首次免費':'1 行動點'}</small>${sk.desc(c)}`;
}
function renderHand(){
  const {pj}=projection(), alive=aliveAllies();
  const ults=alive.filter(c=>!SKILLS[c.ultKey].auto&&(pj.get(c).ult>=ultCost(c)||state.plan.some(p=>p.c===c&&p.kind==='ult')));
  let html='';
  alive.forEach(c=>c.skills.filter(k=>!SKILLS[k].energy).forEach(k=>html+=cardHtml(c,'skill',k,pj)));
  if(ults.length){ html+='<span class="sep"></span>'; ults.forEach(c=>html+=cardHtml(c,'ult',c.ultKey,pj)); }
  const sp=SPECIAL_CARDS.filter(s=>s.ok());
  if(sp.length) html=sp.map((s,i)=>s.html().replace('<button ',`<button data-sp="${SPECIAL_CARDS.indexOf(s)}" `)).join('')+'<span class="sep"></span>'+html;
  $('hand').innerHTML=html;
  document.querySelectorAll('#hand [data-sp]').forEach(b=>b.onclick=()=>SPECIAL_CARDS[+b.dataset.sp].use());
  $('hand').classList.toggle('locked',state.phase!=='plan');
  const cards=[...document.querySelectorAll('#hand .card:not([data-sp])')];
  cards.forEach((b,i)=>{
    const c=allies[+b.dataset.c], kind=b.dataset.kind, k=b.dataset.k;
    if(i<9)b.dataset.shortcut=i+1;
    const show=()=>{ $('tip').innerHTML=cardDesc(c,kind,k); $('tip').classList.add('show'); };
    const hide=()=>$('tip').classList.remove('show');
    let timer,preview=false;
    b.onpointerdown=e=>{
      preview=false;
      if(e.pointerType!=='mouse')timer=setTimeout(()=>{ preview=true; show(); },370);
    };
    b.onpointercancel=b.onpointerup=()=>{ clearTimeout(timer); hide(); };
    b.oncontextmenu=e=>e.preventDefault();
    b.onclick=()=>{ hide(); if(!preview)addPlan(c,kind,k); preview=false; };
    b.onpointerenter=e=>{ if(e.pointerType==='mouse')show(); };
    b.onpointerleave=b.onblur=hide;
    b.onfocus=()=>{ if(b.matches(':focus-visible'))show(); };
  });
}
function renderPlan(){
  const exec=state.phase==='exec'&&state.execQueue, list=exec?state.execQueue:(state.phase==='plan'?state.plan:[]);
  $('plan').innerHTML=Array.from({length:Math.max((state.turnAP||TEAM_AP)+list.filter(x=>x.free).length,list.length)},(_,i)=>{
    const p=list[i];
    if(!p) return `<div class="step ${i<(exec?state.turnAP||TEAM_AP:state.ap)+list.filter(x=>x.free).length?'':'off'}"><span class="no">${i+1}</span></div>`;
    const key=p.kind==='ult'?p.c.ultKey:p.key;
    return `<div class="step filled ${p.kind==='ult'?'ult':''} ${p.free?'free':''} ${exec?(i<state.execIdx?'done':i===state.execIdx?'now':''):''}" style="--c:${CHARS[p.c.id].color}" data-i="${i}" title="點擊移除">
      <span class="no">${i+1}</span><div class="mini">${SKILLS[key].cardIdx!=null?`<div class="ecard"><b>${p.c.cards[SKILLS[key].cardIdx]}</b></div>`:artFace(p.c.id)}</div>
      <div class="txt"><b>${SKILLS[key].name}</b><small>${p.free?'免費・':''}${p.target?'→ '+p.target.name:''}</small></div></div>`;
  }).join('');
  document.querySelectorAll('#plan .step.filled').forEach(el=>el.onclick=()=>removePlan(+el.dataset.i));
}
// ---------- 能量技能序列（戰場上方）：點一下部署／撤下，拖曳調整順序 ----------
function renderEnSeq(){
  const box=$('enSeq'), {on,off}=enLists(), all=[...on,...off]; box.hidden=!all.length; if(!all.length) return;
  const plan=state.phase==='plan', pr=plan?projection():null;
  const n=plan?Object.values(pr.hits).reduce((a,b)=>a+b,0):0;
  box.classList.toggle('locked',!plan);
  const card=(q,i)=>{ const h=plan&&i<on.length?pr.hits[q.key]||0:0, out=i>=on.length;
    return `<button class="enCard ${out?'out':plan&&!h?'idle':''} ${state.enNow===q.key?'now':''}" style="--c:${CHARS[q.c.id].color}" aria-pressed="${!out}" aria-label="${SKILLS[q.key].name}：${out?'未部署':`第 ${i+1} 個`}">
      <span class="no">${out?'＋':i+1}</span><span class="en">⚡${SKILLS[q.key].energy}</span>${SKILLS[q.key].enOnce?'<span class="once" title="一卡：每回合只放一次">一卡</span>':''}<span class="face">${artFace(q.c.id)}</span><b>${SKILLS[q.key].name}</b>${h?`<em>×${h}</em>`:''}</button>`; };
  box.innerHTML=`<div class="enHead"><b>能量技能 ${on.length}/${enMin()*2}<small>最少 ${enMin()}</small></b><span>${plan?(n?`預計施放 ${n} 次・剩 ${pr.en} 點`:`能量 ${pr.en}・先排能量卡`):`能量 ${state.en||0}`}</span></div>
    <div class="enRow">${on.map(card).join('<i>›</i>')}<i class="loop" title="還有能量就從最左邊再來一輪">↺</i>${off.length?`<span class="enBench">${off.map((q,i)=>card(q,i+on.length)).join('')}</span>`:''}</div>`;
  const cards=[...box.querySelectorAll('.enCard')], bench=box.querySelector('.enBench');
  cards.forEach((b,i)=>{
    const q=all[i], hide=()=>$('tip').classList.remove('show');
    let x0=null,moved=false;
    b.onpointerenter=e=>{ if(e.pointerType==='mouse'&&x0===null){ $('tip').innerHTML=cardDesc(q.c,'skill',q.key); $('tip').classList.add('show'); } };
    b.onpointerleave=hide;
    b.onpointerdown=e=>{ if(state.phase!=='plan'||e.button) return; x0=e.clientX; moved=false; b.setPointerCapture(e.pointerId); };
    b.onpointermove=e=>{ if(x0===null) return; const dx=e.clientX-x0; if(Math.abs(dx)>6){ moved=true; hide(); b.classList.add('drag'); } if(moved) b.style.transform=`translateX(${dx}px)`; };
    b.onpointercancel=()=>{ x0=null; b.style.transform=''; b.classList.remove('drag'); };
    b.onpointerup=e=>{
      if(x0===null) return; x0=null; if(!moved) return;
      if(bench&&e.clientX>bench.getBoundingClientRect().left) return i<on.length?enPlace(q.key,-1):renderEnSeq();   // 拖到右側未部署區＝撤下
      enPlace(q.key,cards.slice(0,on.length).filter((o,k)=>k!==i&&(r=>r.left+r.width/2)(o.getBoundingClientRect())<e.clientX).length);
    };
    b.onclick=()=>{ if(moved){ moved=false; return; } hide(); enPlace(q.key,i<on.length?-1:on.length); };
  });
}
// 手機直拿：目標列跟著下方指令區的高度往上排（css/modes.css 的 --cmdH）
if(window.ResizeObserver){ const cmd=document.querySelector('#game .cmd'); if(cmd) new ResizeObserver(()=>document.documentElement.style.setProperty('--cmdH',cmd.offsetHeight+'px')).observe(cmd); }
