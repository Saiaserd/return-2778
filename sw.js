// 網頁 App 用：先抓網路最新版，離線時用快取
const C='r2778';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  // 首頁、程式、樣式每次都跟伺服器核對，避免瀏覽器快取讓新舊檔案混在一起；圖片照常用快取
  const u=new URL(e.request.url), code=u.origin===location.origin&&(e.request.mode==='navigate'||/\.(js|css|webmanifest)$/.test(u.pathname));
  // 網址帶版本號（?v=）的檔案內容不會變：載過一次就直接用手機裡的
  if(u.origin===location.origin&&u.searchParams.has('v')&&e.request.mode!=='navigate'){
    // 存新版時把同一個檔案的舊版刪掉，手機空間才不會越吃越多
    e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{ if(r.ok){const c=r.clone();caches.open(C).then(k=>k.delete(e.request,{ignoreSearch:true}).then(()=>k.put(e.request,c)));} return r; })));
    return;
  }
  e.respondWith((code?fetch(u.href,{cache:'no-cache'}):fetch(e.request)).then(r=>{ if(r.ok){const c=r.clone();caches.open(C).then(k=>k.put(e.request,c));} return r; }).catch(()=>caches.match(e.request)));
});
