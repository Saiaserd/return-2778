'use strict';
// ====================== 進場載入：角色和特效都準備好才開場 ======================
(function(){
  // ---------- 進場載入：角色都到齊才開場；選角時就先偷跑下載 ----------
  let box=null, t0=0, fx0=0, done=true;
  T3.hooks.push(()=>{
    if(T3.mode!=='battle'){ done=false; if(box){ box.remove(); box=null; } return; }
    if(done||!T3.actors.size) return;
    const all=[...T3.actors.values()], ok=all.filter(a=>a.rig||a.failed).length, fx=T3.warming();   // fx：還沒準備好的特效圖
    if((ok<all.length||fx)&&!box){ t0=performance.now(); fx0=0; box=document.createElement('div'); box.id='bload'; box.innerHTML=`<div class="fs">${allies.map(a=>`<div>${artFace(a.id)}</div>`).join('')}</div><div class="ln"><i></i></div><span>角色準備中…</span>`; document.body.append(box); }
    if(box) box.querySelector('i').style.width=Math.round(ok/all.length*(fx?85:100))+'%';
    if(ok===all.length&&!fx0) fx0=performance.now();
    if((ok===all.length&&(!fx||performance.now()-fx0>6000))||(box&&performance.now()-t0>15000)){ done=true; const b=box; box=null; if(b){ b.classList.add('out'); setTimeout(()=>b.remove(),400); }
      setTimeout(()=>preload(WAVES.flat()),1500); }   // 接著先載後面幾波的敵人
  });
  const got=new Set(), preload=ids=>ids.forEach(id=>{ const k=typeof artKey==='function'?artKey(id):id; if(got.has(k)) return; got.add(k); rigLoad(id).catch(()=>{}); });
  window.preload22=preload;   // 編隊頁每加一位就先下載
})();
