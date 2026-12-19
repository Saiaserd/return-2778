'use strict';
// ====================== 征途地圖／星軌迷宮／任務 的畫面 ======================
const foeName=k=>ENEMY_DEFS[k].name, foeArt=k=>{ const d=ENEMY_DEFS[k], a=d.art||(d.fallback&&!hasArt(k)?d.fallback:k); return artFace(a); };
const foeRow=waves=>[...new Set(waves.flat())].map(k=>`<span class="foe ${ENEMY_DEFS[k].boss?'boss':''}" title="${foeName(k)}">${foeArt(k)}<small>${foeName(k)}</small></span>`).join('');
const teamRow=(ids,hp)=>ids.map(id=>`<span class="mate">${artFace(id)}<small>${hp?Math.round(hp[id]*100)+'%':'Lv.'+lvOf(id)}</small>${hp?`<i style="width:${hp[id]*100}%"></i>`:''}</span>`).join('');
function toast(t){ const d=document.createElement('div'); d.className='toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2200); }

// ---------- 征途 ----------
let campView=0, campNode=0;
function showCamp(jump=true){
  if(jump){ let best=[0,0]; CAMP.forEach((ch,c)=>ch.nodes.forEach((_,i)=>{ if(campOpen(c,i)) best=[c,i]; })); [campView,campNode]=best; }
  showScreen('camp'); stageSetActors([]); renderCamp();
}
function renderCamp(){
  const ch=CAMP[campView], N=ch.nodes[campNode], open=campOpen(campView,campNode), s=starOf(campView,campNode), lv=campLv(campView,campNode);
  $('camp').style.setProperty('--x',[4,36,66,97][campView]+'%');
  $('campStar').textContent=`${campTotal()} / 72`;
  $('campTabs').innerHTML=CAMP.map((x,c)=>`<button data-c="${c}" aria-pressed="${c===campView}" ${campOpen(c,0)?'':'disabled'}><small>第 ${c+1} 章</small>${x.n}<i>${x.nodes.reduce((t,_,i)=>t+starOf(c,i),0)}/18</i></button>`).join('');
  $('campPath').innerHTML=`<svg viewBox="0 0 600 300" preserveAspectRatio="none"><path d="M50 210 L150 110 L250 190 L350 90 L450 180 L550 80"/></svg>`+ch.nodes.map((n,i)=>{ const st=starOf(campView,i), ok=campOpen(campView,i);
    return `<button class="node ${i===5?'bossNode':''} ${st?'done':''}" data-i="${i}" aria-label="${campId(campView,i)} ${n[0]}" aria-pressed="${i===campNode}" ${ok?'':'disabled'} style="left:${(50+i*100)/6}%;top:${[70,36.7,63.3,30,60,26.7][i]}%"><b>${campId(campView,i)}</b><span>${'★'.repeat(st)}${'☆'.repeat(3-st)}</span></button>`; }).join('');
  const low=picked.length&&picked.reduce((t,id)=>t+lvOf(id),0)/picked.length<lv-6;
  $('campInfo').innerHTML=`<small>${campId(campView,campNode)}${campNode===5?'・首領':''}</small><h3>${N[0]}</h3>
    <p class="rec ${low?'low':''}">建議等級 ${lv}　共 ${N[1].length} 波</p>
    ${ch.rule?`<p class="rule"><b>${ch.rule.n}</b>${ch.rule.t}</p>`:''}
    <div class="foes">${foeRow(N[1])}</div>
    <ul class="goals">${['通關','無人倒下',`${campTurns(campView,campNode)} 回合內通關`].map((t,k)=>`<li class="${s>k?'on':''}">★ ${t}</li>`).join('')}</ul>
    <p class="pay">星塵 <b>${campPay(campView,campNode).toLocaleString()}</b>${s?'':`　首通 <b>+${(campPay(campView,campNode)*2).toLocaleString()}</b>`}</p>
    <button class="teamBtn" id="campTeam">${teamRow(picked)}<em>${picked.length===TEAM_SIZE?'調整隊伍':`編隊 ${picked.length} / ${TEAM_SIZE}`}</em></button>
    <button class="goBig" id="campGo" ${open&&picked.length===TEAM_SIZE?'':'disabled'}>挑戰</button>`;
  $('campTeam').onclick=()=>{ campSelect(campView,campNode); openRoster('skill'); };
  $('campGo').onclick=()=>{ campSelect(campView,campNode); startBattle(); };
}
$('campTabs').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; campView=+b.dataset.c; campNode=0; CAMP[campView].nodes.forEach((_,i)=>{ if(campOpen(campView,i)) campNode=i; }); renderCamp(); };
$('campPath').onclick=e=>{ const b=e.target.closest('button'); if(b){ campNode=+b.dataset.i; renderCamp(); } };
$('campBack').onclick=$('mazeBack').onclick=()=>showLobby();

// ---------- 星軌迷宮 ----------
function showMaze(){ showScreen('maze'); stageSetActors([]); renderMaze(); }
const blessCard=(k,i)=>{
  if(k.startsWith('ev:')){ const e=MZ_EVENT[k.slice(3)]; return `<button class="bless r${e.r} ev" data-k="${k}" style="--d:${i*.08}s"><i>❖</i><b>${e.n}</b><p>${e.t}</p><small>命運</small></button>`; }
  const b=BLESS[k], n=maze.bless[k]||0; return `<button class="bless r${b.r}${b.x?' mech':''}" data-k="${k}" style="--d:${i*.08}s"><i>${b.x?'✧':'✦'}</i><b>${b.n}${n?`<em>Lv.${n+1}</em>`:''}</b><p>${b.t}</p><small>${b.x?'機制・':''}${['','星輝','月華','日耀'][b.r]}</small></button>`; };
let mazePick='star';
const mzBestOf=m=>m==='star'?mazeBest:(mazeBests[m]||0);
function renderMaze(){
  const B=$('mazeBody'), full=picked.length===TEAM_SIZE;
  if(!maze){
    const C=MAZES[mazePick]; $('mazeBest').textContent=`${C.n}・最高 ${mzBestOf(mazePick)} / ${C.top} 層`;
    B.innerHTML=`<div class="mazeIntro"><h3>選擇迷宮</h3>
      <div class="mzList">${MAZE_ORDER.map(m=>{ const c=MAZES[m]; return `<button class="mzPick ${m===mazePick?'on':''}" data-m="${m}"><b>${c.n}</b><span class="mzStar">${'★'.repeat(c.stars)}${'☆'.repeat(5-c.stars)}</span><small>${c.top} 層・最高 ${mzBestOf(m)}</small></button>`; }).join('')}</div>
      <div class="mzInfo"><b>${C.n}</b><p>${C.desc}${C.ruleT?`<br><em>${C.ruleT}</em>`:''}${mazePick!=='star'?'<br>新迷宮有機制卡牌、詛咒與命運之門；獎勵 ×'+C.pay:''}</p></div>
      <p>每次勝利選一張卡牌，效果一路疊到最後；生命會帶進下一層，全隊倒下就結束。</p><div class="teamLine">${teamRow(picked)}</div>
      <button class="goBig" id="mazeGo">${full?'開始冒險':`前往編隊 ${picked.length} / ${TEAM_SIZE}`}</button></div>`;
    B.querySelectorAll('.mzPick').forEach(b=>b.onclick=()=>{ mazePick=b.dataset.m; renderMaze(); });
    $('mazeGo').onclick=()=>{ if(!full) return openRoster('skill'); mazeNew(mazePick); renderMaze(); };
    return;
  }
  const C=mzCfg(), top=C.top, boss=f=>maze.m==='star'?MZ_BOSS[f]:C.boss[f];
  $('mazeBest').textContent=`${C.n}・最高 ${mzBestOf(maze.m||'star')} / ${top} 層`;
  const doors=()=>maze.doors.map((d,i)=>`<button class="door ${d.k}" data-i="${i}" style="--d:${i*.08}s"><b>${MZ_DOOR[d.k][0]}</b><p>${d.k==='rest'&&C.spring?`不戰鬥，全隊回復 ${C.spring*100}% 生命`:MZ_DOOR[d.k][1]}</p>${d.w?`<div class="foes">${foeRow(d.w)}</div><small>${d.w.length} 波</small>`:`<div class="spring">${d.k==='event'?'❖':'✧'}</div>`}</button>`).join('');
  const curses=Object.entries(maze.curse||{}).map(([k,n])=>`<span class="curse" title="${CURSE[k].t}">☠${CURSE[k].n}${n>1?` ×${n}`:''}</span>`).join('');
  const ev=maze.offer&&maze.offer[0]&&maze.offer[0].startsWith('ev:');
  B.innerHTML=`<div class="floors">${Array.from({length:top},(_,i)=>`<i class="${i+1<maze.floor?'done':i+1===maze.floor?'now':''} ${boss(i+1)?'b':''}">${i+1}</i>`).join('')}</div>
    <h3>${ev?'命運之門・選擇一項':maze.offer?'選擇一張卡牌':`${C.n}・第 ${maze.floor} 層・選擇去路`}</h3>${C.ruleT?`<div class="mzRule">${C.ruleT}</div>`:''}
    <div class="choices">${maze.offer?maze.offer.map(blessCard).join(''):doors()}</div>
    <div class="mazeFoot"><div class="teamLine">${teamRow(maze.team,maze.hp)}</div><div class="owned">${curses}${Object.entries(maze.bless).map(([k,n])=>`<span class="r${BLESS[k].r}" title="${BLESS[k].t}">${BLESS[k].n}${n>1?` ×${n}`:''}</span>`).join('')||(curses?'':'還沒有卡牌')}</div><button id="mazeQuit">放棄這趟</button></div>`;
  B.querySelectorAll('.bless').forEach(b=>b.onclick=()=>{ mazeTake(b.dataset.k); renderMaze(); });
  B.querySelectorAll('.door').forEach(b=>b.onclick=()=>{ const k=maze.doors[+b.dataset.i].k; if(mazeEnter(+b.dataset.i)) startBattle(); else{ if(k==='rest') toast(`全隊回復 ${(C.spring||.4)*100}% 生命`); renderMaze(); } });
  let sure=false; $('mazeQuit').onclick=e=>{ if(!sure){ sure=true; e.target.textContent='再按一次放棄'; return; } maze=null; mazeSave(); renderMaze(); };
}

// ---------- 任務 ----------
let questTab=0;
function renderQuest(){
  questDay();
  document.querySelectorAll('#quest [data-q]').forEach(b=>{ b.setAttribute('aria-pressed',String(+b.dataset.q===questTab)); b.classList.toggle('dot',questReady(+b.dataset.q)>0); });
  const list=questTab?FEATS:DAILY, box=questTab?quest.feat:quest.got;
  $('questList').innerHTML=list.map(([k,n,pay,t],i)=>{ const v=Math.min(n,questVal(questTab,k)), got=box[k+n], ok=v>=n&&!got;
    return {o:got?2:ok?0:1,h:`<div class="q ${got?'got':''}"><div><b>${t}</b><div class="qb"><i style="width:${v/n*100}%"></i></div></div><span>${v.toLocaleString()} / ${n.toLocaleString()}</span><button data-i="${i}" ${ok?'':'disabled'}>${got?'已領取':`✦ ${pay.toLocaleString()}`}</button></div>`}; }).sort((a,b)=>a.o-b.o).map(x=>x.h).join('');
  lobbyDots();
}
function lobbyDots(){
  $('homeQuest').classList.toggle('dot',questReady(0)+questReady(1)>0);
  $('campMini').textContent=`★ ${campTotal()} / 72`;
  $('mazeMini').textContent=maze?`${mzCfg().n} 第 ${maze.floor} 層進行中`:`最高 ${mazeBest} 層`;
  $('homeDust').textContent=grow.dust.toLocaleString();
}
$('questList').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const n=questClaim(questTab,+b.dataset.i); if(n){ toast(`獲得星塵 +${n.toLocaleString()}`); sfx('reward'); renderQuest(); } };
document.querySelectorAll('#quest [data-q]').forEach(b=>b.onclick=()=>{ questTab=+b.dataset.q; renderQuest(); });
$('homeQuest').onclick=()=>{ renderQuest(); $('quest').classList.add('show'); };
$('questClose').onclick=()=>$('quest').classList.remove('show');
$('homeCamp').onclick=()=>showCamp();
$('homeMaze').onclick=showMaze;
// 回大廳時離開征途／迷宮的隱藏關卡
function leaveMode(){
  if(STAGES[stageKey].hidden){ let k='normal'; try{ k=localStorage.getItem('apwar.stage')||k; }catch(e){} setStage(STAGES[k]&&!STAGES[k].hidden?k:'normal'); }
  lobbyDots();
}

// ---------- 撤退（按兩下） ----------
let fleeT=0;
$('fleeBtn').onclick=()=>{ if(state.phase!=='plan') return; const b=$('fleeBtn');
  if(!fleeT){ b.textContent='再按一次'; fleeT=setTimeout(()=>{ fleeT=0; b.textContent='撤退'; },2500); return; }
  clearTimeout(fleeT); fleeT=0; b.textContent='撤退'; state.plan=[]; gameOver(false); };

// ---------- 結算按鈕依模式改變 ----------
const _modeOver=gameOver;
gameOver=function(win){
  _modeOver(win);
  const R=$('ovRetry'), B=$('ovBack'), hide=()=>$('overlay').classList.remove('show');
  B.hidden=false; R.textContent='再戰一次'; R.onclick=()=>{ hide(); startBattle(); }; B.textContent='回到編隊'; B.onclick=()=>{ hide(); showSelect(); };
  if(stageKey==='camp'){ const [c,i]=campAt, next=i<5?[c,i+1]:c<3?[c+1,0]:null;
    if(win&&next){ R.textContent='下一關'; R.onclick=()=>{ hide(); campSelect(...next); [campView,campNode]=next; startBattle(); }; }
    B.textContent='回到地圖'; B.onclick=()=>{ hide(); [campView,campNode]=win&&next?next:[c,i]; showCamp(false); }; }
  if(stageKey==='maze'){ R.textContent=maze?'選擇卡牌':'回到迷宮'; R.onclick=()=>{ hide(); showMaze(); }; B.hidden=true; }
};
