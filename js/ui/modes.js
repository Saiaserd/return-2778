'use strict';
// ====================== 任務、撤退、結算按鈕 ======================
function toast(t){ const d=document.createElement('div'); d.className='toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2200); }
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
$('questList').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const n=questClaim(questTab,+b.dataset.i); if(n){ toast(`獲得星塵 +${n.toLocaleString()}`); sfx('reward'); renderQuest(); } };
document.querySelectorAll('#quest [data-q]').forEach(b=>b.onclick=()=>{ questTab=+b.dataset.q; renderQuest(); });
$('lbQuest').onclick=()=>{ renderQuest(); $('quest').classList.add('show'); };
$('questClose').onclick=()=>$('quest').classList.remove('show');
// ---------- 撤退（按兩下） ----------
let fleeT=0;
$('fleeBtn').onclick=()=>{ if(state.phase!=='plan') return; const b=$('fleeBtn');
  if(!fleeT){ b.textContent='再按一次'; fleeT=setTimeout(()=>{ fleeT=0; b.textContent='‹ 撤退'; },2500); return; }
  clearTimeout(fleeT); fleeT=0; b.textContent='‹ 撤退'; state.plan=[]; gameOver(false); };

// ---------- 結算按鈕依模式改變 ----------
const _modeOver=gameOver;
gameOver=function(win){
  _modeOver(win);
  const R=$('ovRetry'), B=$('ovBack'), hide=()=>$('overlay').classList.remove('show');
  B.hidden=false; R.textContent='再戰一次'; R.onclick=()=>{ hide(); startBattle(); }; B.textContent='回到編隊'; B.onclick=()=>{ hide(); showSortie('team'); };
  if(stageKey==='camp'){ const [c,i]=campAt, next=i<5?[c,i+1]:c<3?[c+1,0]:null;
    if(win&&next){ R.textContent='下一關'; R.onclick=()=>{ hide(); campSelect(...next); [chap22,node22]=next; startBattle(); }; }
    B.textContent='選關卡'; B.onclick=()=>{ hide(); [chap22,node22]=win&&next?next:[c,i]; showSortie('pick','camp'); }; }
  if(stageKey==='maze'){ R.textContent=maze?'選擇卡牌':'回到迷宮'; R.onclick=()=>{ hide(); showSortie('pick','maze'); }; B.hidden=true; }
};
