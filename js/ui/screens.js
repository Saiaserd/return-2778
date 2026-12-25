'use strict';
// ====================== 畫面切換：標題／編隊／戰鬥／結算 ======================
let picked=[];
try{ const s=JSON.parse(localStorage.getItem('apwar.team')||'[]'); if(Array.isArray(s)) picked=s.filter(id=>CHARS[id]).slice(0,TEAM_SIZE); }catch(e){}
let swapping=false, detailTab='skill';
let viewing=picked[0]||CHAR_ORDER[0], elemTab='全部';
try{ JSON.parse(localStorage.getItem('apwar.crystal')||'[]').forEach(id=>CRYSTALS[id]&&crystalOn.add(id)); }catch(e){}
try{ JSON.parse(localStorage.getItem('apwar.crystalAlt')||'[]').forEach(id=>CRYSTALS[id]&&CRYSTALS[id].alt&&crystalAlt.add(id)); }catch(e){}

function showScreen(name){
  document.body.className=document.body.className.replace(/\bmode-\w+/g,'').trim()+' mode-'+name;
  stageCam(name==='game'?'battle':name);
  if(name!=='game') $('huds').innerHTML='';
}

// ---------- 標題 ----------
function showTitle(){
  showScreen('title');
  stageSetActors([]);
}
$('tStart').onclick=()=>showLobby();
$('tRules').onclick=()=>$('rules').classList.add('show');

// ---------- 編隊 ----------
const ELEMS=['全部','火','水','木','土','光','暗'];
function detailHtml(id){
  const d=CHARS[id];
  const sk=(k,label)=>`<div class="blk"><span class="k">${label}</span><b>${SKILLS[k].name}</b><p>${SKILLS[k].desc(null)}</p></div>`;
  const stat=(n,v)=>`<div><small>${n}</small><b>${v}</b></div>`, g=growStats(id), m=g.mods;
  return `<div style="--c:${d.color};--e:${elemCol(d.elem)}">
    <div class="dh"><span class="el">${d.elem}</span><h3>${d.name}</h3><span class="stars">${'★'.repeat(d.star)}</span></div>
    <div class="sub">${d.ver}・${d.gender}・${d.tags}</div>
    <div class="stats">${stat('生命',g.hp.toLocaleString())}${stat('攻擊',g.atk)}${stat('防禦',g.def)}${stat('爆率',pct(d.cr+(m.critRate||0)))}${stat('爆傷',pct(d.cd+(m.critDmg||0)))}</div>
    <section class="growthPanel">${growHtml(id)}</section><section class="skillPanel">
    ${d.passives.map((p,i)=>`<div class="blk"><span class="k">${d.passives.length>1?'天賦'+(i+1):'被動'}</span><b>${p[0]}</b><p>${p[1]}</p></div>`).join('')}
    ${d.skills.map((k,i)=>sk(k,'技能 '+(i+1))).join('')}${sk(d.ult,'大招')}
    ${skinsOf(id).length?`<div class="blk skin"><span class="k">造型</span><b>${skinOf(id)?SKINS[skinOf(id)].name:'原始造型'}</b>
      <div class="gb skins"><button class="btn sm ${skinOf(id)?'':'on'}" data-skin="">原始造型</button>${skinsOf(id).map(k=>`<button class="btn sm ${skinOf(id)===k?'on':''}" data-skin="${k}">${SKINS[k].rarity?`<small>${SKINS[k].rarity}</small>`:''}${SKINS[k].name}</button>`).join('')}</div>
      ${skinOf(id)?`<p>${SKINS[skinOf(id)].desc}</p>`:''}</div>`:''}
    ${CRYSTALS[id]?`<div class="blk crys ${crystalOn.has(id)?'on':''}"><span class="k">${crysInfo(id).ver} 晶化之心</span><b>${crysInfo(id).name}</b>
      ${CRYSTALS[id].alt?`<div class="gb">${['未晶化','第一套','第二套'].map((t,n)=>`<button class="btn sm crysPick ${crysSet(id)===n?'on':''}" data-n="${n}">${t}</button>`).join('')}</div>`:`<button class="btn sm crysBtn" data-id="${id}">${crystalOn.has(id)?'已晶化・點擊關閉':'未晶化・點擊開啟'}</button>`}<p>${crysInfo(id).lines.join('<br>')}</p></div>`:''}
    ${SHAPES[id]?`<div class="blk shape ${shapeLv(id)?'on':''}"><span class="k">${shapeSet(id).isFlux?'流變':'塑造'}</span><b>${shapeSet(id).name}</b>       <div class="gb shapes">${[0,1,2,3,4,5].map(n=>`<button class="btn sm shapeBtn ${shapeLv(id)===n?'on':''}" data-id="${id}" data-lv="${n}">${n===0?'未塑造':(shapeSet(id).isFlux?'流變':'塑造')+['一','二','三','四','五'][n-1]}</button>`).join('')}</div>       <p>${shapeLv(id)?shapeSet(id).levels.slice(0,shapeLv(id)).join('<br>'):'選擇塑造等級（可累進）。'}${SHAPES[id].flux?`<br><small>${shapeSet(id).isFlux?'已晶化，塑造變成流變；關閉晶化就變回塑造。':'開啟晶化後，同一級塑造會變成流變。'}</small>`:''}</p></div>`:''}
  </section></div>`;
}
// 養成區塊：等級與武器
const wpRow=(k,v,n)=>`<li class="${v?'':'off'}"><span>${k}</span><b>+${wpPct(v)}</b>${n>v?`<i>→ +${wpPct(n)}</i>`:''}</li>`;
// 某把武器給某角色用時的屬性列；lv＝0 時用 1 級的數值預覽
function wpRows(w,id,withNext){ const W=WEAPONS[w], own=w===id, lv=wpLv(w), up=withNext?Math.min(GROWTH.maxWp,lv+1):0, a=wpMods(w,lv,own), b=wpMods(w,up,own), g=GROWTH.wpMain[W.m];
  return wpRow(WP_MAIN[W.m],g*lv,g*up)+wpRow(WP_FX[W.s][0],a[W.s]||0,b[W.s]||0)+(own?wpRow(WP_FX[W.r][0]+'（共鳴）',a[W.r]||0,b[W.r]||0):''); }
const wpFxHtml=(w,id)=>{ const W=WEAPONS[w], lv=wpLv(w); return `<p class="wfx"><em>${W.fx}</em>${W.t(wpPower(w,lv||1,w===id))}</p>`; };
function growHtml(id){
  const lv=lvOf(id), w=weaponOf(id), W=WEAPONS[w], wl=wpLv(w), own=w===id, p10=lvPlan(id,10), pm=lvPlan(id,99), wm=wpPlan(w,99), c1=GROWTH.lvCost(lv), wc=GROWTH.wpCost(wl);
  const btn=(act,txt,cost,dis)=>`<button class="btn sm" data-g="${act}" ${dis?'disabled':''}>${txt}${cost?`<small>${cost.toLocaleString()}</small>`:''}</button>`;
  return `<div class="blk grow"><span class="k">等級</span><b>Lv.${lv}<small>／${GROWTH.maxLv}</small></b><div class="bar"><i style="width:${lv/GROWTH.maxLv*100}%"></i></div>
      <div class="gb">${lv>=GROWTH.maxLv?'<span class="full">已滿級</span>':btn('lv1','+1 級',c1,grow.dust<c1)+btn('lv10',`+${p10.k>1?p10.k:10} 級`,p10.cost,p10.k<2)+btn('lvm','升到最高',pm.cost,!pm.k)}</div></div>
    <div class="blk grow wp ${wl?'on':''}"><span class="k">武器</span><b>${W.n}<small> ${wl?`Lv.${wl}／${GROWTH.maxWp}`:'未取得'}</small></b>${own?'<span class="res">共鳴</span>':`<span class="res no">${CHARS[w].name}的武器</span>`}
      <ul>${wpRows(w,id,true)}</ul>${wpFxHtml(w,id)}
      <div class="gb">${wl>=GROWTH.maxWp?'<span class="full">已滿級</span>':btn('wp1',wl?'強化':'取得',wc,grow.dust<wc)+btn('wpm','升到最高',wm.cost,!wm.k)}${btn('swap','更換武器')}</div></div>`;
}
// 選武器：每把只有一把，拿走別人的會和他互換
function showWeapons(id){
  const cur=weaponOf(id), order=[cur,...(cur===id?[]:[id]),...CHAR_ORDER.filter(w=>w!==cur&&w!==id).sort((a,b)=>wpLv(b)-wpLv(a))];
  $('wpTitle').textContent=`${CHARS[id].name}・更換武器`;
  $('wpList').innerHTML=order.map(w=>{ const W=WEAPONS[w], lv=wpLv(w), h=wpHolder(w), team=picked.includes(h)&&h!==id;
    return `<div class="wpi ${w===cur?'cur':''}" style="--c:${CHARS[w].color};--e:${elemCol(CHARS[w].elem)}"><div class="face">${artFace(w)}</div>
      <div class="wi"><b>${W.n}</b><small>${lv?`Lv.${lv}`:'未取得'}${w===id?'・共鳴':''}${h!==id?`・${CHARS[h].name}持有${team?'（隊伍中）':''}`:''}</small>
        <div class="ws">${WP_MAIN[W.m]} +${wpPct(GROWTH.wpMain[W.m]*(lv||1))}・${WP_FX[W.s][0]} +${wpPct(wpMods(w,lv||1)[W.s])}${w===id?`・${WP_FX[W.r][0]} +${wpPct(WP_FX[W.r][1]*(.4+.6*((lv||1)-1)/(GROWTH.maxWp-1)))}`:''}</div>${wpFxHtml(w,id)}</div>
      ${w===cur?'<span class="full">裝備中</span>':`<button class="btn sm" data-w="${w}">裝備</button>`}</div>`; }).join('');
  $('wpList').scrollTop=0; $('wpModal').classList.add('show');
  document.querySelectorAll('#wpList [data-w]').forEach(b=>b.onclick=()=>{ wpEquip(id,b.dataset.w); $('wpModal').classList.remove('show'); renderSelect(); });
}
function showDetail(id){
  const top=$('detail').dataset.id===id?$('detail').scrollTop:0; $('detail').dataset.id=id;
  $('detail').innerHTML=detailHtml(id); $('detail').scrollTop=top;
  document.querySelectorAll('#detail [data-g]').forEach(b=>b.onclick=()=>{ const a=b.dataset.g;
    if(a==='swap') return showWeapons(id); if(a[0]==='w'?wpUp(weaponOf(id),a==='wp1'?1:99):lvUp(id,a==='lv1'?1:a==='lv10'?10:99)) renderSelect(); });
  const d=CHARS[id]; $('selName').innerHTML=`<small style="color:${elemCol(d.elem)}">${d.elem}・${'★'.repeat(d.star)}</small><b>${d.name}</b>`;
  stageSetActors([{uid:'s-'+id,key:id,unit:null,face:1,x:0,z:0,scale:2.3}]);
  document.querySelectorAll('#detail [data-skin]').forEach(b=>b.onclick=()=>{ setSkin(id,b.dataset.skin); renderSelect(); });
  const b=document.querySelector('#detail .crysBtn');
  if(b) b.onclick=e=>{ e.stopPropagation(); const k=b.dataset.id; crystalOn.has(k)?crystalOn.delete(k):crystalOn.add(k);
    try{ localStorage.setItem('apwar.crystal',JSON.stringify([...crystalOn])); }catch(err){} viewing=k; renderSelect(); };
  document.querySelectorAll('#detail .crysPick').forEach(btn=>btn.onclick=e=>{ e.stopPropagation(); const n=+btn.dataset.n;
    n?crystalOn.add(id):crystalOn.delete(id); n===2?crystalAlt.add(id):crystalAlt.delete(id);
    try{ localStorage.setItem('apwar.crystal',JSON.stringify([...crystalOn])); localStorage.setItem('apwar.crystalAlt',JSON.stringify([...crystalAlt])); }catch(err){} viewing=id; renderSelect(); });
  document.querySelectorAll('#detail .shapeBtn').forEach(btn=>btn.onclick=e=>{ e.stopPropagation(); const k=btn.dataset.id, lv=Number(btn.dataset.lv)||0; shapeOn[k]=lv; if(!lv) delete shapeOn[k];
    try{ localStorage.setItem('apwar.shape',JSON.stringify(shapeOn)); }catch(err){} viewing=k; renderSelect(); });
}
function updateRoster(){
  const query=$('findHero').value.trim().toLowerCase();
  let count=0;
  for(const tile of $('roster').querySelectorAll('.tile')){
    const d=CHARS[tile.dataset.id];
    tile.hidden=!(d.name+' '+d.tags).toLowerCase().includes(query);
    if(!tile.hidden)count++;
  }
  $('heroCount').textContent=count?count+' 名':'無符合角色';
}
$('findHero').oninput=()=>{ updateRoster(); $('roster').scrollTop=0; };
function switchTab(tab){
  detailTab=tab;
  $('detail').dataset.tab=tab;
  for(const id of ['skill','grow'])$(id+'Tab').setAttribute('aria-pressed',String(tab===id));
  $('detail').scrollTop=0;
}
$('skillTab').onclick=()=>switchTab('skill');
$('growTab').onclick=()=>switchTab('grow');
switchTab(detailTab);
function togglePick(){
  const n=picked.indexOf(viewing);
  if(n>=0)picked.splice(n,1);
  else if(picked.length<TEAM_SIZE)picked.push(viewing);
  else swapping=!swapping;
  renderSelect();
}
$('pickHero').onclick=togglePick;
function renderSelect(){
  $('dustNo').textContent=grow.dust.toLocaleString();
  $('elemTabs').innerHTML=ELEMS.map(e=>`<button class="tab ${e===elemTab?'on':''}" data-e="${e}" style="--e:${e==='全部'?'#d9b46a':elemCol(e)}">${e==='—'?'無':e}</button>`).join('');
  document.querySelectorAll('#elemTabs .tab').forEach(b=>b.onclick=()=>{ elemTab=b.dataset.e; renderSelect(); $('roster').scrollTop=0; });
  const list=CHAR_ORDER.filter(id=>elemTab==='全部'||CHARS[id].elem===elemTab);
  $('roster').innerHTML=list.map(id=>{ const d=CHARS[id], n=picked.indexOf(id);
    return `<button type="button" class="tile ${n>=0?'on':''} ${id===viewing?'view':''}" style="--c:${d.color};--e:${elemCol(d.elem)}" data-id="${id}">
      <div class="pf">${artFace(id)}</div>${n>=0?`<span class="num">${n+1}</span>`:''}
      <span class="el">${d.elem==='—'?'無':d.elem}</span>${crystalOn.has(id)?`<span class="cr">晶${crysSet(id)===2?'2':''}</span>`:''}
      <span class="lv">${lvOf(id)}</span><div class="nm">${d.name}</div></button>`; }).join('');
  updateRoster();
  showDetail(viewing);
  $('pickHero').textContent=swapping?'取消替換':picked.includes(viewing)?'移出隊伍':picked.length===TEAM_SIZE?'替換隊員':'加入隊伍';
  $('slots').classList.toggle('swapping',swapping);
  $('goBtn').textContent=swapping?'點選替換位置':!picked.length?'選擇隊員':picked.length<TEAM_SIZE?`${picked.length} 人出擊  ›`:'出擊  ›';
  $('goBtn').disabled=swapping||!picked.length;
  $('slots').innerHTML=Array.from({length:TEAM_SIZE},(_,i)=>{ const id=picked[i];
    return id?`<div class="slot filled" style="--c:${CHARS[id].color}" data-i="${i}" title="點擊移出">${artFace(id)}<span>${i+1}・${CHARS[id].name}<small>Lv.${lvOf(id)}${wpOf(id)?`・武 ${wpOf(id)}`:''}</small></span></div>`
      :`<div class="slot"><span>${i+1}</span></div>`; }).join('');
  $('stageBtn').innerHTML=`關卡：${STAGES[stageKey].name}${isEndless()?`<small>最高 ${endlessBest().toLocaleString()} 分 ${edRank(endlessBest())}</small>`:''}`; $('stageBtn').className=`btn stage ${stageKey}`;
  const tn=$('tierBtn'); tn.hidden=isEndless()||!!STAGES[stageKey].hidden; tn.innerHTML=`難度 ${tierOf(stageKey)}<small>已解鎖 ${tierOpen(stageKey)}／${GROWTH.maxTier}</small>`; tn.disabled=tierOpen(stageKey)<2;

  document.querySelectorAll('#roster .tile').forEach(el=>{
    el.onclick=()=>{ const id=el.dataset.id;
      if(viewing!==id){ swapping=false; viewing=id; renderSelect(); return; }       // 第一次點：看介紹；再點一次：加入或移出隊伍
      togglePick(); };
    el.ondblclick=e=>e.preventDefault();
  });
  document.querySelectorAll('#slots .slot.filled').forEach(el=>el.onclick=()=>{ if(swapping)picked[+el.dataset.i]=viewing; else picked.splice(+el.dataset.i,1); swapping=false; renderSelect(); });
}
function showSelect(){ showScreen('select'); stageBg('ruins'); renderSelect(); }
$('selBack').onclick=()=>stageKey==='camp'?showCamp(false):showLobby();
$('stageBtn').onclick=()=>{ if(isEndless()&&edCase<ED_CASES.length-1){ edSetCase(edCase+1); renderSelect(); return; } const ks=Object.keys(STAGES).filter(k=>!STAGES[k].hidden), n=ks[(ks.indexOf(stageKey)+1)%ks.length]; if(n==='endless') edSetCase(0); setStage(n); renderSelect(); };
$('tierBtn').onclick=()=>{ tierStep(); renderSelect(); };
$('goBtn').onclick=()=>startBattle();

// ---------- 戰鬥 ----------
function startBattle(){
  if(!picked.length) return;
  try{ localStorage.setItem('apwar.team',JSON.stringify(picked)); }catch(e){}
  showScreen('game');
  T3.actors.forEach((a,uid)=>stageDrop(uid));
  $('log').innerHTML='';
  allies=picked.map(makeAlly);
  battleStart();
  $('overlay').classList.remove('show');
  state.turn=1; state.wave=0; state.phase='wave';
  spawnWave(0); if(STAGES[stageKey].onStart) STAGES[stageKey].onStart();
  stageBg(STAGES[stageKey].bg||{normal:'ruins',hard:'abyss',endless:'eclipse'}[stageKey]);
  log(`隊伍：${allies.map(a=>a.name).join('、')}`);
  log(isEndless()?`—— 怪異調查・${edCur().no} ${edCur().title} ——`:'—— 第 1 波 ——','turn');
  say(isEndless()?'「這隻打不死！每點傷害就是一分，分數越高牠越兇，看你能撐到哪。」':`「好，觀眾帶了 ${allies.map(a=>a.name).join('、')} 上場。來看看這隊怎麼分五點。」`);
  startPlayerTurn(false);
}
$('endTurn').onclick=runPlan;
$('undoPlan').onclick=()=>removePlan(state.plan.length-1);
$('clearPlan').onclick=()=>{ if(state.phase==='plan'){ state.plan=[]; render(); } };
// 怪異調查：自己收手結算（按兩下確認）
let settleT=0;
const settleReset=()=>{ clearTimeout(settleT); settleT=0; $('settleBtn').textContent='結算'; };
$('settleBtn').onclick=()=>{ if(state.phase!=='plan'||!isEndless()) return;
  if(!settleT){ $('settleBtn').textContent='再按一次結算'; settleT=setTimeout(settleReset,2500); return; }
  settleReset(); state.plan=[]; gameOver(false); };
$('speedBtn').onclick=()=>{ state.speed=state.speed===1?.5:state.speed===.5?.25:1; $('speedBtn').textContent=`速度 ×${1/state.speed}`; };
$('logBtn').onclick=()=>$('logPanel').classList.toggle('open');
$('rulesBtn').onclick=()=>$('rules').classList.add('show');
document.addEventListener('keydown',e=>{
  if(!document.body.classList.contains('mode-game')){ if(e.key==='Escape') ['rules','wpModal'].forEach(k=>$(k).classList.remove('show')); return; }
  if(document.querySelector('.modal.show')){ if(e.key==='Escape') $('rules').classList.remove('show'); return; }
  if(e.key==='Escape') $('logPanel').classList.remove('open');
  if(!e.repeat&&state.phase==='plan'&&/^[1-9]$/.test(e.key))document.querySelectorAll('#hand .card')[Number(e.key)-1]?.click();
  if(e.key==='Enter'&&e.target.tagName!=='BUTTON') runPlan(); if(e.key==='Backspace'&&state.phase==='plan'&&state.plan.length){ state.plan.pop(); render(); } if(e.key==='Escape') $('rules').classList.remove('show'); });

// ---------- 結算 ----------
const _gameOver=gameOver;
gameOver=function(win){
  _gameOver(win);
  if(win) allies.filter(a=>a.alive).forEach((a,i)=>setTimeout(()=>stagePlay(a,'victory'),i*120));
  const max=Math.max(1,...allies.map(a=>a.stats.dealt));
  const team=allies.map(a=>a.name).join('、');
  $('ovTitle').innerHTML=`<small>${STAGES[stageKey].name}${STAGES[stageKey].hidden?'':`・難度 ${state.reward?state.reward.tier:1}`}</small>${win?'勝利':'全滅'}`;
  $('overlay').querySelector('.box').className='box result '+(win?'win':'lose');
  if(isEndless()){ $('ovTitle').innerHTML=`<small>${STAGES[stageKey].name}</small>挑戰結束`; $('overlay').querySelector('.box').className='box result win'; }
  $('ovText').innerHTML=`${isEndless()?endlessResultHtml():`<p class="cast">${win?`「${team}，${state.turn} 回合打穿 ${WAVES.length} 波，這行動點分配我給過！」`:`「撐到第 ${state.wave+1} 波、第 ${state.turn} 回合。配隊跟行動點都再想想。」`}</p>`}${growRewardHtml()}
    <div class="rows">${allies.map(a=>{ const s=a.stats, d=CHARS[a.id];
      return `<div class="row" style="--c:${d.color}"><div class="face">${artFace(a.id)}</div><div class="who"><b>${a.name}</b>
        <div class="dbar"><i style="width:${s.dealt/max*100}%"></i></div></div>
        <div class="nums"><span><small>傷害</small>${Math.round(s.dealt).toLocaleString()}</span><span><small>承傷</small>${Math.round(s.taken).toLocaleString()}</span>
        <span><small>治療</small>${Math.round(s.healed).toLocaleString()}</span><span><small>護盾</small>${Math.round(s.shielded).toLocaleString()}</span></div></div>`; }).join('')}
      ${glowOn()?`<div class="row glow"><div class="who"><b>餘暉（全隊共用）</b></div><div class="nums"><span><small>傷害</small>${Math.round(state.glowDealt||0).toLocaleString()}</span></div></div>`:''}</div>`;
};
$('ovRetry').onclick=()=>{ $('overlay').classList.remove('show'); startBattle(); };
$('ovBack').onclick=()=>{ $('overlay').classList.remove('show'); showSelect(); };

// threeInit() 與 showTitle() 在 index.html 最後呼叫（要等 modes.js、audio.js 載入）
