'use strict';
// ====================== 2D 骨架（分層＋網格蒙皮） ======================
// 每個角色拆成「身體／左手臂／右手臂」三層（tools/rig/layers.py 用 SAM 分割、手臂底下的身體已補畫），
// 三層共用一副骨架：手臂層只跟手臂骨走，所以手臂可以大幅擺動而不會把身體拉壞。
// 沒有拆層的角色（或非人形）退回整張圖變形。
// 座標：立繪像素 (x 往右, y 往下)；建模時換成「以腳底中心為原點、整張圖高度 1」的世界單位 (y 往上)。

const RIG_BONES=[
  // 名稱, 父骨, 起點, 終點, 影響半徑(相對身高), 類別
  ['root',  null,   'hipC','hipC', .0,  'core'],
  ['spine', 'root', 'hipC','chest',.13, 'core'],
  ['chest', 'spine','chest','neck',.12, 'core'],
  ['head',  'chest','neck','headT',.10, 'head'],
  ['armUL', 'chest','shoL','elbL', .06, 'armL'],
  ['armLL', 'armUL','elbL','wriL', .05, 'armL'],
  ['handL', 'armLL','wriL','fingL',.07, 'armL'],
  ['armUR', 'chest','shoR','elbR', .06, 'armR'],
  ['armLR', 'armUR','elbR','wriR', .05, 'armR'],
  ['handR', 'armLR','wriR','fingR',.07, 'armR'],
  ['legUL', 'root', 'hipL','kneL', .05, 'leg'],
  ['legLL', 'legUL','kneL','ankL', .045,'leg'],
  ['legUR', 'root', 'hipR','kneR', .05, 'leg'],
  ['legLR', 'legUR','kneR','ankR', .045,'leg'],
  ['skirt', 'root', 'hipC','kneC', .11, 'skirt'],
];
const RIG_CACHE=new Map();
const RIG_ROOT=()=>typeof RIG_BASE!=='undefined'?RIG_BASE:'';

function rigPoints(j){
  const P=n=>({x:j[n][0],y:j[n][1]}), mid=(a,b,t=.5)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const p={}; ['nose','shoL','shoR','elbL','elbR','wriL','wriR','hipL','hipR','kneL','kneR','ankL','ankR'].forEach(n=>p[n]=P(n));
  p.neck=mid(p.shoL,p.shoR); p.hipC=mid(p.hipL,p.hipR); p.chest=mid(p.hipC,p.neck,.55);
  p.kneC=mid(p.kneL,p.kneR);
  const up={x:p.nose.x-p.neck.x,y:p.nose.y-p.neck.y};
  p.headT={x:p.nose.x+up.x*.9,y:p.nose.y+up.y*.9};
  const ext=(a,b,k)=>({x:b.x+(b.x-a.x)*k,y:b.y+(b.y-a.y)*k});
  p.fingL=ext(p.elbL,p.wriL,.4); p.fingR=ext(p.elbR,p.wriR,.4);
  return p;
}
function rigBlobJoints(W,H){
  // 非人形（史萊姆、深淵）：沿中線放一條假骨架，動作只用伸縮彈跳
  const c=W/2, J=(x,y)=>[x,y,1], s=W*.18;
  return {nose:J(c,H*.25),shoL:J(c+s,H*.42),shoR:J(c-s,H*.42),elbL:J(c+s*1.6,H*.55),elbR:J(c-s*1.6,H*.55),wriL:J(c+s*2,H*.68),wriR:J(c-s*2,H*.68),
    hipL:J(c+s*.5,H*.72),hipR:J(c-s*.5,H*.72),kneL:J(c+s*.5,H*.85),kneR:J(c-s*.5,H*.85),ankL:J(c+s*.5,H*.97),ankR:J(c-s*.5,H*.97)};
}
function segDist(px,py,a,b){
  const dx=b.x-a.x, dy=b.y-a.y, L=dx*dx+dy*dy;
  const t=L?Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/L)):0;
  return Math.hypot(px-(a.x+dx*t),py-(a.y+dy*t));
}
// 讀立繪的透明度。W、H＝骨架座標的尺寸；手機用的半尺寸圖會自動換算
function rigAlpha(img,W=img.width,H=img.height){
  const c=document.createElement('canvas'), w=c.width=img.width, h=c.height=img.height;
  const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(img,0,0); const d=g.getImageData(0,0,w,h).data, a=new Uint8Array(w*h);
  for(let i=0,k=3;i<a.length;i++,k+=4) a[i]=d[k];
  const kx=w/W, ky=h/H;
  return (x,y)=>{ x=(x*kx)|0; y=(y*ky)|0; return a[(y<0?0:y>=h?h-1:y)*w+(x<0?0:x>=w?w-1:x)]; };
}

// 沿圖形內部走的距離（測地距離）：連在手上的武器會跟著手，不會被分給旁邊的腿
let rigHeapD=new Float64Array(0), rigHeapK=new Int32Array(0);   // 重複使用的堆積，不必每次配置
function rigGeoFields(A,W,H,gc,p,boneIdx){
  // 外圍多留一圈（值 2＝牆），鄰格就不用檢查邊界
  const gx=Math.ceil(W/gc), gy=Math.ceil(H/gc), sx=gx+2, n=sx*(gy+2), solid=new Uint8Array(n).fill(2);
  for(let j=0;j<gy;j++) for(let i=0;i<gx;i++) solid[(j+1)*sx+i+1]=A(i*gc+gc/2,j*gc+gc/2)>60?1:0;
  if(rigHeapD.length<n*9){ rigHeapD=new Float64Array(n*9); rigHeapK=new Int32Array(n*9); }
  const hd=rigHeapD, hk=rigHeapK, step=[1,-1,sx,-sx,sx+1,1-sx,sx-1,-sx-1], len=[1,1,1,1,1.414,1.414,1.414,1.414], fields={};
  boneIdx.forEach(bi=>{
    const [,, a,b]=RIG_BONES[bi], D=new Float64Array(n).fill(1e9); let size=0;
    const push=(k,d)=>{ let i=size++; while(i>0){ const q=(i-1)>>1; if(hd[q]<=d) break; hd[i]=hd[q]; hk[i]=hk[q]; i=q; } hd[i]=d; hk[i]=k; };
    for(let j=0;j<gy;j++) for(let i=0;i<gx;i++){ const k=(j+1)*sx+i+1; if(solid[k]!==1) continue;
      const d=segDist(i*gc+gc/2,j*gc+gc/2,p[a],p[b]); if(d<gc*1.5){ D[k]=d; push(k,d); } }
    if(!size){ fields[bi]=null; return; }
    while(size){
      const d=hd[0], k=hk[0], ld=hd[--size], lk=hk[size];
      let i=0; for(;;){ let m=2*i+1; if(m>=size) break; if(m+1<size&&hd[m+1]<hd[m]) m++; if(hd[m]>=ld) break; hd[i]=hd[m]; hk[i]=hk[m]; i=m; }
      hd[i]=ld; hk[i]=lk;
      if(d>D[k]) continue;
      for(let q=0;q<8;q++){ const kk=k+step[q], s=solid[kk]; if(s===2) continue;
        const nd=d+len[q]*gc*(s?1:6); if(nd<D[kk]){ D[kk]=nd; push(kk,nd); } } }
    fields[bi]=D;
  });
  return (bi,x,y)=>{ const D=fields[bi]; if(!D) return 1e9;
    const i=Math.min(gx-1,Math.max(0,Math.floor(x/gc))), j=Math.min(gy-1,Math.max(0,Math.floor(y/gc)));
    let m=1e9; for(let dj=-1;dj<=0;dj++) for(let di=-1;di<=0;di++){ const ii=i+di, jj=j+dj; if(ii>=0&&jj>=0) m=Math.min(m,D[(jj+1)*sx+ii+1]); } return m; };
}

function rigMaterial(tex,uni){
  const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.04,side:THREE.DoubleSide,depthWrite:false,skinning:true});
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uni);
    sh.fragmentShader='uniform float uFlash,uDark,uGlow; uniform vec3 uGlowCol;\n'+sh.fragmentShader.replace('#include <dithering_fragment>',
      `#include <dithering_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.0),uFlash*.85);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11)))*.35,uDark);
      gl_FragColor.rgb+=uGlowCol*uGlow*(1.0-smoothstep(.3,.95,gl_FragColor.a))*1.6+uGlowCol*uGlow*.12;`);
  };
  return mat;
}

// 一個圖層的蒙皮網格。kinds＝這層可以被哪些類別的骨頭帶動
function rigLayerGeo(img,ctx,kinds,soft){
  const {W,H,p,bodyH,toW}=ctx, A=img===ctx.full?ctx.A:rigAlpha(img,W,H);
  const boneIdx=RIG_BONES.map((b,i)=>i).filter(i=>RIG_BONES[i][0]!=='root'&&kinds.includes(RIG_BONES[i][5]));
  const cell=Math.max(8,Math.round(H/72)), nx=Math.ceil(W/cell), ny=Math.ceil(H/cell);
  const geoAt=rigGeoFields(A,W,H,typeof T3!=='undefined'&&T3.mobile?Math.max(3,Math.round(cell*.75)):Math.max(3,cell>>1),p,boneIdx);
  const keep=new Uint8Array(nx*ny);
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
    let hit=0; for(let yy=0;yy<cell&&!hit;yy+=3) for(let xx=0;xx<cell&&!hit;xx+=3) if(A(i*cell+xx,j*cell+yy)>8) hit=1;
    keep[j*nx+i]=hit;
  }
  const torsoL=Math.min(p.shoL.x,p.shoR.x,p.hipL.x,p.hipR.x), torsoR=Math.max(p.shoL.x,p.shoR.x,p.hipL.x,p.hipR.x), tPad=(torsoR-torsoL)*.12;
  const inTorso=(x,y)=>x>torsoL+tPad&&x<torsoR-tPad&&y>p.neck.y&&y<p.hipC.y+bodyH*.05;
  const vid=new Int32Array((nx+1)*(ny+1)).fill(-1), pos=[], uv=[], si=[], sw=[], idx=[];
  const vert=(i,j)=>{ const k=j*(nx+1)+i; if(vid[k]>=0) return vid[k];
    const x=Math.min(W,i*cell), y=Math.min(H,j*cell), w=toW(x,y);
    pos.push(w.x,w.y,0); uv.push(x/W,1-y/H);
    const ws=boneIdx.map(bi=>{
      const [n,,a,b,r,kind]=RIG_BONES[bi];
      const d=Math.max(segDist(x,y,p[a],p[b]),Math.min(geoAt(bi,x,y),bodyH*3))/bodyH;
      let v=1/Math.pow(d/Math.max(.02,r)+.08,soft?4:6);
      if(soft&&kind.startsWith('arm')&&inTorso(x,y)) v*=.08;
      if(kind==='leg'){ const between=Math.abs(x-p.hipC.x)<Math.abs(p.hipL.x-p.hipR.x)*.35; if(between) v*=.3; }
      if(kind==='skirt'&&(y<p.hipC.y||Math.abs(x-p.hipC.x)>bodyH*.25)) v*=.2;
      return [bi,v];
    }).sort((u,v)=>v[1]-u[1]).slice(0,4);
    while(ws.length<4) ws.push([0,0]);
    let tot=ws.reduce((s,q)=>s+q[1],0);
    if(tot<1e-6){ ws[0]=[boneIdx[0],1]; tot=1; }
    ws.forEach(q=>{ si.push(q[0]); sw.push(q[1]/tot); });
    vid[k]=pos.length/3-1; return vid[k]; };
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) if(keep[j*nx+i]){
    const a=vert(i,j), b=vert(i+1,j), c=vert(i,j+1), d=vert(i+1,j+1);
    idx.push(a,c,b, b,c,d);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  geo.setIndex(idx);
  return geo;
}

// 建網格很花時間：每個角色只算一次，之後都用 cache 裡的原稿複製（特效會直接改網格，所以不能共用同一份）
// rig＝json；imgs＝{full, body?, armL?, armR?} 已載入的 Image；texs 同結構的貼圖
function rigBuild(rig,imgs,texs,cache={}){
  const W=rig.w, H=rig.h, p=rigPoints(rig.type==='blob'?rigBlobJoints(W,H):rig.joints);
  const bodyH=Math.max(1,(Math.max(p.ankL.y,p.ankR.y)-p.headT.y));
  // 腳底＝圖裡最下面有像素的那一列（長裙角色的腳踝常偵測不到，不能拿腳踝當地面）
  let baseY=cache.baseY, A=null;
  if(baseY==null){ A=rigAlpha(imgs.full,W,H); baseY=H; } if(A) for(let y=H-1;y>0;y-=2){ let hit=0; for(let x=0;x<W;x+=4) if(A(x,y)>40){ hit=1; break; } if(hit){ baseY=y; break; } }
  cache.baseY=baseY;
  const S=1/H, cx=p.hipC.x;
  const toW=(x,y)=>new THREE.Vector3((x-cx)*S,(baseY-y)*S,0);
  const ctx={W,H,p,bodyH,toW,A,full:A&&imgs.full}, geos=cache.geos||(cache.geos=[]);

  const root=new THREE.Group(), bones=[], byName={};
  RIG_BONES.forEach(([n,par,a])=>{
    const b=new THREE.Bone(); b.name=n; const wp=toW(p[a].x,p[a].y);
    if(par){ const pw=byName[par].userData.w; b.position.set(wp.x-pw.x,wp.y-pw.y,0); byName[par].add(b); }
    else b.position.copy(wp);
    b.userData.w=wp; byName[n]=b; bones.push(b);
  });
  root.add(bones[0]); root.updateMatrixWorld(true);   // 綁定前骨頭的世界矩陣要先算好，否則逆矩陣是單位矩陣、整個圖會偏移
  const skel=new THREE.Skeleton(bones);
  const uni={uFlash:{value:0},uDark:{value:0},uGlow:{value:0},uGlowCol:{value:new THREE.Color('#f5d99a')}};
  const layers=(rig.layers||[]).filter(l=>imgs[l]);
  const meshes=[], add=(img,tex,kinds,soft,order)=>{
    const n=meshes.length, m=new THREE.SkinnedMesh((geos[n]||(geos[n]=rigLayerGeo(img,ctx,kinds,soft))).clone(),rigMaterial(tex,uni));
    m.frustumCulled=false; m.renderOrder=order; m.userData.layer=order; root.add(m); m.bind(skel); return m; };
  if(layers.length&&imgs.body){
    // 身體層不受手臂骨影響（沒拆出來的那隻手臂例外，退回軟蒙皮）
    const kinds=['core','head','leg','skirt',...['armL','armR'].filter(s=>!layers.includes(s))];
    // 畫面右側的手臂（armL）在後面、左側（armR）在前面，正面圖兩隻手臂都畫在身體前面
    if(layers.includes('armL')) meshes.push(add(imgs.armL,texs.armL,['armL'],false,2));
    meshes.push(add(imgs.body,texs.body,kinds,true,0));
    if(layers.includes('armR')) meshes.push(add(imgs.armR,texs.armR,['armR'],false,2));
  }else meshes.push(add(imgs.full,texs.full,['core','head','armL','armR','leg','skirt'],true,0));
  root.updateMatrixWorld(true);
  bones.forEach(b=>{ b.userData.rest=b.rotation.z; b.userData.restPos=b.position.clone(); });
  return {mesh:root,meshes,bones:byName,type:rig.type,layered:layers.length>0,layers,armK:rig.armK||{},uni,aspect:W/H,points:p,bodyH:bodyH*S,
    headY:(baseY-p.headT.y)*S, handY:(baseY-(p.wriL.y+p.wriR.y)/2)*S};
}

let rigPackP=null;
function rigPack(){ return rigPackP||(rigPackP=typeof RIG_PACK!=='undefined'?Promise.resolve(RIG_PACK):new Promise((ok,ng)=>{
  const sc=document.createElement('script'); sc.src=`${RIG_ROOT()}assets/rig/pack.js`; sc.onload=()=>ok(RIG_PACK); sc.onerror=ng; document.head.appendChild(sc); })); }
function rigImg(src){ return new Promise((ok,ng)=>{ const im=new Image(); im.onload=()=>ok(im); im.onerror=ng; im.src=src; }); }
function rigTex(img){ const t=new THREE.Texture(img); t.needsUpdate=true; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; return t; }
// 非同步載入：json＋各圖層 → 建好的骨架（圖片與貼圖快取，網格每次新建）
function rigLoad(key){
  if(typeof artKey==='function') key=artKey(key);   // 換了造型就載入造型的骨架與立繪
  let c=RIG_CACHE.get(key);
  if(!c&&(location.protocol==='file:'||window.RIG_USE_PACK)){
    // 直接開檔（file://）：WebGL 不能讀本機圖檔，改用打包好的 data URI（tools/rig/pack.py）
    c=rigPack().then(P=>{ const e=P[key]; if(!e) throw new Error('no rig '+key);
      const ks=Object.keys(e.img);
      return Promise.all(ks.map(k=>rigImg(e.img[k]))).then(arr=>{ const imgs={}, texs={}; ks.forEach((k,i)=>{ imgs[k]=arr[i]; texs[k]=rigTex(arr[i]); }); return {rig:e.rig,imgs,texs}; }); });
    RIG_CACHE.set(key,c);
  }
  if(!c){
    const v=(typeof ART_META!=='undefined'&&ART_META[key]&&ART_META[key].v)||1, B=RIG_ROOT();
    // 手機先用半尺寸的圖（發布時由 tools/art/small.py 產生，window.SMALL_ART 才有）：下載、解碼、顯示記憶體都約 1/4
    const small=window.SMALL_ART&&typeof T3!=='undefined'&&T3.mobile;
    const img=async(dir,name,q)=>{ if(small) try{ return await rigImg(`${B}assets/small/${dir}/${name}.webp?v=${q}`); }catch(e){} return rigImg(`${B}assets/${dir}/${name}.webp?v=${q}`); };
    c=fetch(`${B}assets/rig/${key}.json?v=${window.BUILD_V||Date.now()}`).then(r=>{ if(!r.ok) throw new Error('no rig '+key); return r.json(); }).then(rig=>{
      const want={full:['chars',key,v]}, lv=rig.lv||v;
      if((rig.layers||[]).length){ want.body=['rig',key+'_body',lv]; rig.layers.forEach(l=>want[l]=['rig',`${key}_${l}`,lv]); }
      const ks=Object.keys(want);
      return Promise.all(ks.map(k=>img(...want[k]))).then(arr=>{ const imgs={}, texs={}; ks.forEach((k,i)=>{ imgs[k]=arr[i]; texs[k]=rigTex(arr[i]); }); return {rig,imgs,texs}; });
    });
    RIG_CACHE.set(key,c); c.catch(()=>RIG_CACHE.get(key)===c&&RIG_CACHE.delete(key));   // 網路失敗：下次再試，不要一直記著失敗
  }
  RIG_CACHE.delete(key); RIG_CACHE.set(key,c);   // 移到最後面＝最近用過
  rigTrim();
  return c.then(async e=>{
    e.cache=e.cache||{};
    if(!e.cache.geos) await (rigQueue=rigQueue.then(()=>new Promise(r=>setTimeout(r,0))));   // 一次只建一個角色，中間讓畫面更新
    return rigBuild(e.rig,e.imgs,e.texs,e.cache); });
}
let rigQueue=Promise.resolve();
// 只留最近用過的角色，其他的釋放顯示記憶體（場上的不動）；手機記憶體少，留得比較少
function rigTrim(){
  if(typeof T3==='undefined') return;
  const max=T3.mobile?14:40; if(RIG_CACHE.size<=max) return;
  const used=new Set([...T3.actors.values()].map(a=>a.rk));
  for(const [k,c] of RIG_CACHE){ if(RIG_CACHE.size<=max) break; if(used.has(k)) continue;
    RIG_CACHE.delete(k); c.then(e=>Object.values(e.texs).forEach(t=>t.dispose())).catch(()=>{}); }
}
