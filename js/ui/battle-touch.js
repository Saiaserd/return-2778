'use strict';
// ====================== 手機戰鬥介面（排版在 css/battle-touch.css） ======================
(function(){
  const mq=matchMedia('(max-width:820px),(max-height:520px)'), on=()=>mq.matches, buzz=n=>{ try{ navigator.vibrate&&navigator.vibrate(n); }catch(e){} };
  const inBattle=()=>document.body.classList.contains('mode-game');
  const _render=render;
  render=window.render=function(){ _render(); if(on()&&state.phase!=='select') regroup(); };
  const sync=()=>{ document.body.classList.toggle('tb',on()); if(inBattle()&&allies.length) render(); };
  mq.addEventListener('change',sync); addEventListener('resize',()=>{ if(on()) sync(); }); sync();

  // ---------- 牌依角色分組，隊友面板搬到自己的牌上面 ----------
  function regroup(){
    const hand=$('hand'), cards=[...hand.querySelectorAll('.card')], pcs=[...$('party').querySelectorAll('.pc')];
    hand.textContent='';
    const sp=cards.filter(b=>b.dataset.sp!=null);
    if(sp.length){ const r=document.createElement('div'); r.className='spRow'; r.append(...sp); hand.append(r); }
    allies.forEach((a,i)=>{ const g=document.createElement('div'), pc=pcs[i], row=document.createElement('div'); g.className='grp'; row.className='gc';
      const nm=pc.querySelector('.nm'); nm.insertAdjacentHTML('beforeend',`<em>${a.hp.toLocaleString()}${a.shield>0?`＋${a.shield.toLocaleString()}`:''}</em>`);
      pc.onclick=()=>allySheet(a);
      cards.filter(b=>b.dataset.sp==null&&+b.dataset.c===i).forEach(b=>{ row.append(b);
        // 停用的按鈕在手機上收不到長按：改成看起來變暗，點了說明原因
        if(b.disabled){ b.disabled=false; b.classList.add('off'); b.setAttribute('aria-disabled','true'); b.onclick=()=>{ buzz(30); toast(plannedAP()>=state.ap?'行動點用完了，可以按「撤回」重排':`${a.name} 這張牌現在不能用`); }; }
        else b.addEventListener('click',()=>buzz(10)); });
      g.append(pc,row); hand.append(g); });
    const btn=$('endTurn');
    // 人少時行動點用不完：只寫實際還能排的張數
    if(state.phase==='plan'){ let left=state.ap-plannedAP();
      if(!enChars().length){ const {pj}=projection(); left=Math.max(1,Math.min(left,aliveAllies().reduce((n,c)=>n+Math.max(0,maxActs(c)-pj.get(c).acts),0))); } btn.innerHTML=btn.disabled?`再選<br>${left} 張`:'開始<br>行動'; if(innerHeight>innerWidth) btn.innerHTML=btn.innerHTML.replace('<br>',' '); }
    // 橫拿：排程列放在上排的空位；空位不夠就往下一排
    const row=document.querySelector('#game .planrow'), l=document.querySelector('#game .chips').getBoundingClientRect().right+8, r=innerWidth-document.querySelector('#game .tools').getBoundingClientRect().left+8;
    row.style.setProperty('--pl',l+'px'); row.style.setProperty('--pr',r+'px'); row.classList.toggle('low',innerWidth-l-r<235);
  }
  $('endTurn').addEventListener('click',()=>buzz(22));

  // ---------- 說明：長按牌、敵人；點頭像 ----------
  function sheet(html){ closeSheet(); const d=document.createElement('div'); d.id='sheet'; d.innerHTML=`<div class="sb">${html}</div>`; d.onclick=closeSheet; document.body.append(d); }
  function closeSheet(){ const d=document.getElementById('sheet'); if(d) d.remove(); }
  const buffs=u=>{ const h=buffHtml(u); return h?`<h4>目前狀態</h4>${h}`:''; };
  function allySheet(a){ const d=CHARS[a.id], res=d.res?d.res(a):'';
    sheet(`<b>${a.name}</b><small>${d.elem}・生命 ${a.hp.toLocaleString()}／${a.maxHp.toLocaleString()}${a.shield>0?`・護盾 ${a.shield.toLocaleString()}`:''}・大招點 ${a.ult}／${ultCost(a)}</small>${barHtml(a,false)}${res?`<h4>角色資源</h4>${res}`:''}${buffs(a)}
      ${d.passives.length?'<h4>天賦</h4>'+d.passives.map(p=>`<p><b>${p[0]}</b>　${p[1]}</p>`).join(''):''}`); }
  function foeSheet(u){ const it=state.phase==='plan'&&intentOf(u);
    sheet(`<b>${u.name}</b><small>生命 ${u.hp.toLocaleString()}／${u.maxHp.toLocaleString()}${u.shield>0?`・護盾 ${u.shield.toLocaleString()}`:''}</small>${barHtml(u,false)}${it?`<h4>下一步</h4>${it.t}${it.s?`　${it.s}`:''}`:''}${buffs(u)}`); }
  let timer=0, sx=0, sy=0, eat=false;
  const what=t=>{ const card=t.closest('#hand .card:not([data-sp])'); if(card) return ()=>sheet(cardDesc(allies[+card.dataset.c],card.dataset.kind,card.dataset.k));
    const en=t.closest('#enSeq .enCard'); if(en){ const {on:a,off}=enLists(), q=[...a,...off][[...document.querySelectorAll('#enSeq .enCard')].indexOf(en)]; return q&&(()=>sheet(cardDesc(q.c,'skill',q.key))); }
    const h=t.closest('#huds .hud.enemy'), u=h&&enemies.find(e=>uidOf(e)===h.dataset.uid); return u&&u.alive&&(()=>foeSheet(u)); };
  document.addEventListener('pointerdown',e=>{ eat=false; clearTimeout(timer); if(!on()||!inBattle()) return; const f=what(e.target); if(!f) return;
    sx=e.clientX; sy=e.clientY; timer=setTimeout(()=>{ eat=true; buzz(15); f(); },340); },true);
  document.addEventListener('pointermove',e=>{ if(Math.hypot(e.clientX-sx,e.clientY-sy)>10) clearTimeout(timer); },true);
  ['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,()=>clearTimeout(timer),true));
  document.addEventListener('click',e=>{ if(eat){ eat=false; e.stopPropagation(); e.preventDefault(); } },true);   // 長按放開的那一下不算點擊
  document.addEventListener('contextmenu',e=>{ if(on()&&inBattle()) e.preventDefault(); });

  // ---------- 鏡頭：把角色放在上排和牌之間的空位（T3.view 在 stage.js 套用） ----------
  T3.hooks.push(()=>{
    if(T3.mode!=='battle'||!on()){ T3.view=null; return; }
    if(T3.focus||T3.shake>0) return;
    const v=T3.view||(T3.view={zoom:1,y:0,tz:1,ty:0}), H=innerHeight, land=innerWidth>H, plan=state.phase==='plan';
    const foot=stageScreen(new THREE.Vector3(0,0,.55)), cmd=document.querySelector('#game .cmd').offsetHeight;
    const goal=H-cmd-(land?plan?8:16:H*(plan?.05:.12)), ty=foot.y+v.y-goal;
    if(Math.abs(ty-v.ty)>3) v.ty=Math.max(-H*.25,ty);
    v.tz=land?.72:.76;
  });

  // ---------- 進場載入：角色都到齊才開場；選角時就先偷跑下載 ----------
  let box=null, t0=0, fx0=0, done=true;
  T3.hooks.push(()=>{
    if(T3.mode!=='battle'){ done=false; if(box){ box.remove(); box=null; } return; }
    if(done||!on()||!T3.actors.size) return;
    const all=[...T3.actors.values()], ok=all.filter(a=>a.rig||a.failed).length, fx=T3.warming();   // fx：還沒準備好的特效圖
    if((ok<all.length||fx)&&!box){ t0=performance.now(); fx0=0; box=document.createElement('div'); box.id='bload'; box.innerHTML=`<div class="fs">${allies.map(a=>`<div>${artFace(a.id)}</div>`).join('')}</div><div class="ln"><i></i></div><span>角色準備中…</span>`; document.body.append(box); }
    if(box) box.querySelector('i').style.width=Math.round(ok/all.length*(fx?85:100))+'%';
    if(ok===all.length&&!fx0) fx0=performance.now();
    if((ok===all.length&&(!fx||performance.now()-fx0>6000))||(box&&performance.now()-t0>15000)){ done=true; const b=box; box=null; if(b){ b.classList.add('out'); setTimeout(()=>b.remove(),400); }
      setTimeout(()=>preload(WAVES.flat()),1500); }   // 接著先載後面幾波的敵人
  });
  const got=new Set(), preload=ids=>ids.forEach(id=>{ const k=typeof artKey==='function'?artKey(id):id; if(got.has(k)) return; got.add(k); rigLoad(id).catch(()=>{}); });
  const _toggle=togglePick; togglePick=window.togglePick=function(){ _toggle.apply(this,arguments); if(on()) preload(picked); };
})();
