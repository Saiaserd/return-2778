'use strict';
// ====================== 手機版：戰鬥選單、加入主畫面（全螢幕 App）引導 ======================
(function(){
  // ---------- 戰鬥右上角 ☰：結算／撤退／音效／日誌／規則 ----------
  const tools=document.querySelector('#game .tools'), menu=document.createElement('button'), shade=document.createElement('div');
  menu.id='menuBtn'; menu.className='btn sm'; menu.textContent='☰'; menu.setAttribute('aria-label','選單'); menu.setAttribute('aria-expanded','false');
  shade.className='toolShade'; tools.after(shade); tools.appendChild(menu);
  const toggle=on=>{ let i=0; [...tools.children].forEach(b=>{ if(b!==menu&&b.id!=='speedBtn'&&!b.hidden) b.style.setProperty('--i',i++); });
    tools.classList.toggle('open',on); shade.classList.toggle('on',on); menu.setAttribute('aria-expanded',String(on)); };
  menu.onclick=e=>{ e.stopPropagation(); toggle(!tools.classList.contains('open')); };
  shade.onclick=()=>toggle(false);
  // 結算、撤退要再按一次確認，所以不關選單；其他按完就收起來
  tools.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b&&!['menuBtn','speedBtn','settleBtn','fleeBtn'].includes(b.id)) toggle(false); });
  new MutationObserver(()=>{ if(!document.body.classList.contains('mode-game')) toggle(false); }).observe(document.body,{attributes:true,attributeFilter:['class']});

  // 敵人很高時，名牌會被上排（直拿還有能量列）遮住：往下推到看得見
  if(typeof T3!=='undefined') T3.hooks.push(()=>{ if(T3.mode!=='battle'||!document.body.classList.contains('tb')) return;
    const seq=$('enSeq'), top=(innerHeight>innerWidth&&!seq.hidden?seq.getBoundingClientRect().bottom:document.querySelector('#game .top').offsetHeight)+4;
    document.querySelectorAll('#huds .hud.enemy').forEach(el=>{ const m=/,\s*([-\d.]+)px\)/.exec(el.style.transform), tag=el.querySelector('.tag'); if(!m||!tag) return;
      el.style.setProperty('--drop',Math.max(0,top-(+m[1]-4-tag.offsetHeight))+'px'); }); });

  // ---------- 版本號與更新提醒 ----------
  const ver=document.querySelector('meta[name=build]')?.content||'dev', tag=document.createElement('small');
  tag.id='verTag'; tag.textContent='版本 '+(ver==='dev'?'開發中':ver); document.getElementById('title').appendChild(tag);
  // 從背景切回來時看看有沒有新版；戰鬥中不打擾
  let seen=0;
  const check=async()=>{ if(ver==='dev'||document.hidden||Date.now()-seen<60000||document.getElementById('newVer')) return; seen=Date.now();
    try{ const t=await (await fetch(location.pathname,{cache:'no-cache'})).text(), m=/name="build" content="([^"]+)"/.exec(t); if(!m||m[1]===ver) return;
      const b=document.createElement('button'); b.id='newVer'; b.className='btn main'; b.textContent='有新版本，點這裡更新'; b.onclick=()=>location.reload(); document.body.appendChild(b); }catch(e){} };
  document.addEventListener('visibilitychange',check); setTimeout(check,3000);

  // ---------- 加入主畫面 ----------
  const ua=navigator.userAgent, ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1), android=/Android/.test(ua);
  const app=navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||/; wv\)/.test(ua);
  const inApp=/\bLine\/|FBAN|FBAV|Instagram|MicroMessenger|Threads/i.test(ua), URL0='https://saiaserd.github.io/return-2778/';
  // LINE 內建瀏覽器：加這個參數會直接改用手機本來的瀏覽器開
  if(/\bLine\//i.test(ua)&&location.protocol==='https:'&&!/openExternalBrowser/.test(location.search)){ location.replace(location.pathname+'?openExternalBrowser=1'); return; }
  if(app||!(ios||android)) return;
  // 安卓瀏覽器可以直接全螢幕，不用安裝：按「進入遊戲」自動進全螢幕，被返回鍵退出時可再按「全螢幕」（iPhone 的 Safari 不支援，只能加到主畫面）
  const root=document.documentElement;
  if(android&&root.requestFullscreen&&document.fullscreenEnabled){
    const full=async()=>{ if(document.fullscreenElement) return; try{ await root.requestFullscreen({navigationUI:'hide'}); }catch(e){ console.warn('無法全螢幕',e); } };
    const mk=(host,ref)=>{ const b=document.createElement('button'); b.className='btn fsBtn'; b.textContent='全螢幕'; b.onclick=full; b.setAttribute('aria-label','全螢幕'); return host.insertBefore(b,ref||null); };
    mk(document.querySelector('#title .menu')); mk(document.querySelector('#lobby .homeBar'),document.getElementById('homeView')).textContent='⛶'; mk(tools,menu);
    document.getElementById('tStart').addEventListener('click',full);
    document.addEventListener('fullscreenchange',()=>root.classList.toggle('isFull',!!document.fullscreenElement));
  }
  let ask=null;
  const btn=document.createElement('button'); btn.id='installBtn'; btn.className='btn on'; btn.textContent=ios?'加到主畫面':'安裝成 App';
  document.querySelector('#title .menu').appendChild(btn);
  addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); ask=e; });
  const share='<svg viewBox="0 0 24 24"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/></svg>', plus='<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8m-4-4h8"/></svg>';
  const steps=inApp?['點畫面角落的「⋯」或分享圖示，選「用瀏覽器開啟」'+(ios?'（Safari）':''),'開好以後，再按一次這個「'+btn.textContent+'」按鈕']
    :ios?[`點 Safari 的分享圖示 ${share}（沒看到就先點網址列旁的「⋯」）`,`往下滑，選「加入主畫面」 ${plus}`,'按右上角「加入」，回到桌面點「重返未來」圖示開始玩']
    :['點瀏覽器右上角的「⋮」','選「加到主畫面」或「安裝應用程式」','回到桌面點「重返未來」圖示開始玩'];
  const box=document.createElement('div'); box.className='modal'; box.id='install';
  box.innerHTML=`<div class="box"><h2>全螢幕玩</h2>加到主畫面後，就會像一般 App 一樣開啟，沒有網址列，畫面比較大。
    <ol>${steps.map(s=>`<li>${s}</li>`).join('')}</ol>${window.top!==window?`<p class="note">先用手機瀏覽器開這個網址：<br><a href="${URL0}" target="_blank" rel="noopener" style="color:#7dd3fc">${URL0}</a></p>`:''}
    <p class="note">${ios?'主畫面版和 Safari 的存檔是分開的，建議先加好再開始玩。':'裝好之後，從桌面圖示開啟。'}</p>
    <div class="mbtns"><button class="btn main" id="installOk">知道了</button></div></div>`;
  document.body.appendChild(box);
  box.querySelector('#installOk').onclick=()=>box.classList.remove('show');
  btn.onclick=async()=>{ if(ask){ const p=ask; ask=null; try{ await p.prompt(); return; }catch(e){} } box.classList.add('show'); };
  addEventListener('appinstalled',()=>btn.remove());
})();
