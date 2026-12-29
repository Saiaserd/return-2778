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
  let tick=0;
  if(typeof T3!=='undefined') T3.hooks.push(()=>{ if(T3.mode!=='battle'||!document.body.classList.contains('tb')) return;
    if(tick++%6) return;   // 讀版面高度很貴：一秒量 10 次就夠
    const top=document.querySelector('#game .top').offsetHeight+4;
    [...document.querySelectorAll('#huds .hud.enemy')].map(el=>{ const tag=el.querySelector('.tag'); return el._y==null||!tag?null:[el,Math.round(Math.max(0,top-(el._y-4-tag.offsetHeight)))]; })
      .forEach(q=>{ if(q&&q[0]._drop!==q[1]){ q[0]._drop=q[1]; q[0].style.setProperty('--drop',q[1]+'px'); } }); });

  // ---------- 版本號與更新提醒 ----------
  const ver=document.querySelector('meta[name=build]')?.content||'dev', tag=document.createElement('small');
  tag.id='verTag'; tag.textContent='版本 '+(ver==='dev'?'開發中':ver); document.getElementById('title').appendChild(tag);
  // 從背景切回來時看看有沒有新版；戰鬥中不打擾
  let seen=0;
  const check=async()=>{ if(ver==='dev'||document.hidden||Date.now()-seen<60000||document.getElementById('newVer')) return; seen=Date.now();
    try{ const t=await (await fetch(location.pathname,{cache:'no-cache'})).text(), m=/name="build" content="([^"]+)"/.exec(t); if(!m||m[1]===ver) return;
      const b=document.createElement('button'); b.id='newVer'; b.className='btn main'; b.textContent='有新版本，點這裡更新'; b.onclick=()=>location.reload(); document.body.appendChild(b); }catch(e){} };
  document.addEventListener('visibilitychange',check); setTimeout(check,3000);

  // ---------- 畫面測試：點標題右下角的版本號打開，用來找安卓上方白條的原因（找到後就刪） ----------
  tag.onclick=()=>{ if(window.barTest) return; window.barTest=1;
    const root=document.documentElement, vp=document.querySelector('meta[name=viewport]'), th=document.querySelector('meta[name=theme-color]'), vp0=vp.content, th0=th.content, box=document.createElement('div'); let last='';
    const full=()=>root.requestFullscreen({navigationUI:'hide'}), T={
      '1 取消鏡頭區延伸':()=>{ vp.content=vp0.replace(',viewport-fit=cover',''); },
      '2 離開全螢幕':()=>document.fullscreenElement&&document.exitFullscreen(),
      '3 進全螢幕':full,
      '4 取消延伸＋重進':async()=>{ vp.content=vp0.replace(',viewport-fit=cover',''); if(document.fullscreenElement) await document.exitFullscreen(); await new Promise(r=>setTimeout(r,400)); await full(); },
      '5 解除橫向鎖定':()=>screen.orientation.unlock(),
      '6 狀態列改橘色':()=>{ th.content='#e27a26'; },
      '關閉':()=>{ vp.content=vp0; th.content=th0; clearInterval(tm); box.remove(); window.barTest=0; } };
    box.id='barTest'; box.innerHTML='<pre></pre>'+Object.keys(T).map(k=>`<button>${k}</button>`).join('');
    box.onclick=async e=>{ e.stopPropagation(); const b=e.target.closest('button'); if(!b) return; last=b.textContent; try{ await T[last](); last+=' ✓'; }catch(x){ last+=' ✗ '+x.name; } show(); };
    const show=()=>{ const cs=getComputedStyle(root), v=window.visualViewport, mode=['fullscreen','standalone','minimal-ui','browser'].find(m=>matchMedia(`(display-mode:${m})`).matches);
      box.firstChild.textContent=`${ver}　${mode}　全螢幕:${document.fullscreenElement?'是':'否'}　${last}\n視窗 ${innerWidth}×${innerHeight}　外框 ${outerWidth}×${outerHeight}　螢幕 ${screen.width}×${screen.height}　可見 ${v?Math.round(v.width)+'×'+Math.round(v.height)+' y'+Math.round(v.offsetTop):'-'}\n安全區 上${cs.getPropertyValue('--st')} 右${cs.getPropertyValue('--sr')} 下${cs.getPropertyValue('--sb')} 左${cs.getPropertyValue('--sl')}　倍率 ${devicePixelRatio}　${(ua.match(/(Chrome|SamsungBrowser)\/[\d.]+/g)||[]).join(' ')}`; };
    document.body.appendChild(box); show(); const tm=setInterval(show,700); };

  // ---------- 加入主畫面 ----------
  const ua=navigator.userAgent, ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1), android=/Android/.test(ua);
  const app=navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||/; wv\)/.test(ua);
  const inApp=/\bLine\/|FBAN|FBAV|Instagram|MicroMessenger|Threads/i.test(ua), URL0='https://saiaserd.github.io/return-2778/';
  // LINE 內建瀏覽器：加這個參數會直接改用手機本來的瀏覽器開
  if(/\bLine\//i.test(ua)&&location.protocol==='https:'&&!/openExternalBrowser/.test(location.search)){ location.replace(location.pathname+'?openExternalBrowser=1'); return; }

  // ---------- 手機只玩橫向：直拿時蓋一張「請轉橫」；安卓可以直接全螢幕並鎖成橫的（iPhone 不開放網頁鎖方向） ----------
  if((ios||android)&&Math.min(screen.width,screen.height)<600){
    document.body.classList.add('phone');
    const lock=async()=>{ try{ if(!app&&!document.fullscreenElement) await document.documentElement.requestFullscreen({navigationUI:'hide'}); }catch(e){} try{ await screen.orientation.lock('landscape'); }catch(e){} };
    const turn=document.createElement('div'); turn.id='turn';
    turn.innerHTML=`<svg viewBox="0 0 120 120"><rect x="42" y="18" width="36" height="66" rx="6"/><path d="M52 76h16"/></svg><b>請把手機轉成橫的</b><p>${android?'點一下畫面可以直接切成橫向全螢幕':'轉了沒反應？從螢幕右上角往下滑，關掉「直向鎖定」'}</p>`;
    document.body.appendChild(turn);
    if(android){ turn.onclick=lock; if(!app) document.getElementById('tStart').addEventListener('click',lock);
      else{ lock();
        // manifest 不用 display:fullscreen：安卓 Chrome 會藏起狀態列卻留一條白的。改成 standalone，由這裡進全螢幕。
        // 點畫面時若畫面沒佔滿螢幕，就改成真正的全螢幕
        if(!/; wv\)/.test(ua)) addEventListener('click',()=>{ if(!window.barTest&&!document.fullscreenElement&&(screen.height-innerHeight>2||screen.width-innerWidth>2)) document.documentElement.requestFullscreen({navigationUI:'hide'}).then(lock).catch(()=>{}); },true); } }
  }
  if(app||!(ios||android)) return;
  let ask=null;
  const btn=document.createElement('button'); btn.id='installBtn'; btn.className='btn on'; btn.textContent=ios?'加到主畫面':'安裝成 App';
  document.querySelector('#title .menu').appendChild(btn);
  addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); ask=e; });
  const share='<svg viewBox="0 0 24 24"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/></svg>', plus='<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8m-4-4h8"/></svg>';
  const steps=inApp?['點畫面角落的「⋯」或分享圖示，選「用瀏覽器開啟」'+(ios?'（Safari）':''),'開好以後，再按一次這個「'+btn.textContent+'」按鈕']
    :ios?[`點 Safari 的分享圖示 ${share}（沒看到就先點網址列旁的「⋯」）`,`往下滑，選「加入主畫面」 ${plus}`,'按右上角「加入」，回到桌面點「基本世界」圖示開始玩']
    :['點瀏覽器右上角的「⋮」','選「加到主畫面」或「安裝應用程式」','回到桌面點「基本世界」圖示開始玩'];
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
