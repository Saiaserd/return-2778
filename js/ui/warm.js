'use strict';
// ====================== 特效預熱 ======================
// 第一次放大招會卡，是因為大張特效圖要當場解碼、送進顯示卡，著色器也要當場編譯。
// 這裡提早做完：特效圖一載好就排隊，一格只送一張；共用材質先編譯好。各角色的特效檔不用改。
// 手機的進場載入畫面會等 T3.warming() 變成 0 才開場（battle-touch.js）。
T3.warming=()=>0;
if(typeof THREE!=='undefined') (function(){
  const Q=[]; let pending=0, todo=null, keep=null;   // pending＝下載或解碼中的特效圖
  const add=t=>{ Q.push(t); t.addEventListener('dispose',()=>{ const i=Q.indexOf(t); if(i>=0) Q.splice(i,1); }); };
  T3.warming=()=>pending+Q.length+(todo?todo.length:0);
  T3.warm=add;   // 特效檔自己複製出來的貼圖，可以手動排隊

  // 特效圖包成 assets/bg/<名稱>.js，用 <script> 載入：下載期間也算還沒準備好
  const append=document.head.appendChild;
  document.head.appendChild=function(el){
    if(el.tagName==='SCRIPT'&&/assets\/bg\//.test(el.src)){ pending++; ['load','error'].forEach(k=>el.addEventListener(k,()=>pending--,{once:true})); }
    return append.call(this,el); };
  // 特效檔都用 TextureLoader 載圖：先在背景解碼，再交給特效檔，最後排隊送進顯示卡
  const load=THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load=function(url,ok,prog,fail){ pending++;
    return load.call(this,url,async t=>{ try{ await t.image.decode(); }catch(e){}
      pending--; add(t); if(ok) ok(t); },prog,e=>{ pending--; if(fail) fail(e); }); };
  // 立繪與造型特效走 rig.js 的 rigImg／rigTex
  const _img=rigImg; rigImg=async src=>{ pending++; try{ const im=await _img(src); try{ await im.decode(); }catch(e){} return im; }finally{ pending--; } };
  const _rt=rigTex; rigTex=img=>{ const t=_rt(img); add(t); return t; };
  // 進場時切割、拼貼出來的圖也排隊（放招當下才做的會馬上用到，不會重複送）
  const _tex=cfTex; cfTex=function(name,w,h,draw){ const had=CF_TEX[name], t=_tex(name,w,h,draw); if(!had) add(t); return t; };

  // 共用材質的各種組合。材質要一直留著，釋放掉著色器就跟著沒了
  function materials(){
    const g=new THREE.PlaneGeometry(1,1), o={transparent:true,depthWrite:false}, sides=[THREE.FrontSide,THREE.DoubleSide], list=[], mesh=m=>list.push(new THREE.Mesh(g,m));
    g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(12).fill(1),3));
    const tex=e=>{ const t=new THREE.CanvasTexture(document.createElement('canvas')); t.encoding=e; return t; };
    [null,tex(THREE.LinearEncoding),tex(THREE.sRGBEncoding)].forEach(map=>[true,false].forEach(fog=>{
      sides.forEach(side=>[false,true].forEach(vertexColors=>mesh(new THREE.MeshBasicMaterial({...o,map,fog,side,vertexColors}))));
      list.push(new THREE.Sprite(new THREE.SpriteMaterial({...o,map,fog})));
      [false,true].forEach(vertexColors=>list.push(new THREE.Points(g,new THREE.PointsMaterial({...o,map,fog,vertexColors})))); }));
    sides.forEach(side=>[false,true].forEach(vertexColors=>[false,true].forEach(flatShading=>mesh(new THREE.MeshStandardMaterial({side,vertexColors,flatShading})))));
    list.push(new THREE.Line(g,new THREE.LineBasicMaterial(o)));
    return list;
  }
  T3.hooks.push(()=>{
    if(T3.mode!=='battle') return;
    const R=T3.renderer;
    if(!keep){ keep=new THREE.Group(); keep.visible=false; todo=materials(); }
    if(typeof state!=='undefined'&&state.phase==='exec') return;   // 演出中不插隊
    if(todo.length){ T3.scene.add(keep); keep.add(...todo.splice(0,6)); R.compile(T3.scene,T3.cam); T3.scene.remove(keep); }
    if(Q.length){ const t=Q.shift(); if(t.image) R.initTexture(t); }
  });
})();
