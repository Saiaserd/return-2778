'use strict';
// ====================== 畫面切換：標題／戰鬥／結算 ======================
let picked=[];
try{ const s=JSON.parse(localStorage.getItem('w3022.team')||'[]'); if(Array.isArray(s)) picked=s.filter(id=>CHARS[id]).slice(0,TEAM_SIZE); }catch(e){}
try{ JSON.parse(localStorage.getItem('w3022.crystal')||'[]').forEach(id=>CRYSTALS[id]&&crystalOn.add(id)); }catch(e){}
try{ JSON.parse(localStorage.getItem('w3022.crystalAlt')||'[]').forEach(id=>CRYSTALS[id]&&CRYSTALS[id].alt&&crystalAlt.add(id)); }catch(e){}

function showScreen(name){
  document.body.className=document.body.className.replace(/\bmode-\w+/g,'').trim()+' mode-'+name;
  stageCam(name==='game'?'battle':name);
  if(name!=='game') $('huds').innerHTML='';
}

// ---------- 標題 ----------
function showTitle(){
  showScreen('title');
  stageSetActors([]);
  Title22.open();
}
$('tStart').onclick=()=>Title22.go();
$('tRules').onclick=()=>$('rules').classList.add('show');

// ---------- 戰鬥 ----------
function startBattle(){
  if(!picked.length) return;
  try{ localStorage.setItem('w3022.team',JSON.stringify(picked)); }catch(e){}
  showScreen('game');
  T3.actors.forEach((a,uid)=>stageDrop(uid));
  $('log').innerHTML='';
  allies=picked.map(makeAlly);
  battleStart();
  $('overlay').classList.remove('show');
  state.turn=1; state.wave=0; state.phase='wave';
  spawnWave(0); if(STAGES[stageKey].onStart) STAGES[stageKey].onStart();
  B22.cards.forEach(el=>el.remove()); B22.cards.clear(); Object.assign(B22,{list:[],held:null,chosen:null,peek:null,over:null,turnKey:'',pts:null,drag:false}); stageSky22();
  log(`隊伍：${allies.map(a=>a.name).join('、')}`);
  log(isEndless()?`—— 怪異調查・${edCur().no} ${edCur().title} ——`:'—— 第 1 波 ——','turn');
  say(isEndless()?'「這隻打不死！每點傷害就是一分，分數越高牠越兇，看你能撐到哪。」':`「好，觀眾帶了 ${allies.map(a=>a.name).join('、')} 上場。」`);
  startPlayerTurn(false);
}
$('endTurn').onclick=()=>{ B22.chosen=null; skipSlot(); };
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
  if(!document.body.classList.contains('mode-game')){ if(e.key==='Escape') ['rules','quest'].forEach(k=>$(k).classList.remove('show')); return; }
  if(document.querySelector('.modal.show')){ if(e.key==='Escape') $('rules').classList.remove('show'); return; }
  if(e.key==='Escape') $('logPanel').classList.remove('open');
  key22(e); if(e.key==='Escape') $('rules').classList.remove('show'); });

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
  $('ovText').innerHTML=`${isEndless()?endlessResultHtml():`<p class="cast">${win?`「${team}，${state.turn} 回合打穿 ${WAVES.length} 波，這行動格分配我給過！」`:`「撐到第 ${state.wave+1} 波、第 ${state.turn} 回合。配隊跟行動格都再想想。」`}</p>`}${growRewardHtml()}
    <div class="rows">${allies.map(a=>{ const s=a.stats, d=CHARS[a.id];
      return `<div class="row" style="--c:${d.color}"><div class="face">${artFace(a.id)}</div><div class="who"><b>${a.name}</b>
        <div class="dbar"><i style="width:${s.dealt/max*100}%"></i></div></div>
        <div class="nums"><span><small>傷害</small>${Math.round(s.dealt).toLocaleString()}</span><span><small>承傷</small>${Math.round(s.taken).toLocaleString()}</span>
        <span><small>治療</small>${Math.round(s.healed).toLocaleString()}</span><span><small>護盾</small>${Math.round(s.shielded).toLocaleString()}</span></div></div>`; }).join('')}
      ${glowOn()?`<div class="row glow"><div class="who"><b>餘暉（全隊共用）</b></div><div class="nums"><span><small>傷害</small>${Math.round(state.glowDealt||0).toLocaleString()}</span></div></div>`:''}</div>`;
};
$('ovRetry').onclick=()=>{ $('overlay').classList.remove('show'); startBattle(); };
$('ovBack').onclick=()=>{ $('overlay').classList.remove('show'); showSortie('team'); };

// threeInit() 與 showTitle() 在 index.html 最後呼叫（要等 modes.js、audio.js 載入）
