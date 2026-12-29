'use strict';
// ====================== 3D 舞台 ======================
// 標題、編隊、戰鬥共用一個 three.js 場景。角色是骨架角色（rig.js＋anim.js），站在地上的陣型位置；
// 頭上的血條等 HUD 由 hud.js 依投影座標貼上去。THREE 沒載入時 T3.failed=true，畫面退回純 DOM。
const T3={on:false,actors:new Map(),fx:[],hooks:[],shake:0,zoom:0,t:0,mode:'title'};
const CAMS={
  title: {pos:[0,1.9,8.4], look:[0,1.75,0], fov:38},
  select:{pos:[0,1.5,6.6], look:[0,1.35,0], fov:34},
  battle:{pos:[0,2.3,11.2], look:[0,1.45,0], fov:40},
};
// 近戰角色：攻擊時衝到敵人面前揮擊；其他角色原地施放
const MELEE=new Set(['arthur','cain','marugu','marin','lody','tephe','sos','pearl','mors','limobai','knight','boss','slime','abyss']);

function threeInit(){
  if(T3.on||T3.failed) return;
  if(typeof THREE==='undefined'){ T3.failed=true; document.body.classList.add('no3d'); return; }
  const host=$('world');
  let renderer;
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<600;
  // 手機螢幕像素很密，解析度拉高就不需要反鋸齒，省下來的效能拿去換清晰度
  try{ renderer=new THREE.WebGLRenderer({antialias:!(mobile&&devicePixelRatio>=2),alpha:false,powerPreference:'high-performance'}); }
  catch(e){ T3.failed=true; document.body.classList.add('no3d'); return; }
  renderer.setPixelRatio(Math.min(mobile?2:1.75,devicePixelRatio||1));
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.debug.checkShaderErrors=/^(localhost|127\.)/.test(location.hostname);   // 檢查錯誤會讓畫面停下來等編譯，只在開發時開
  const cv=renderer.domElement; cv.id='stage3d'; host.prepend(cv);

  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#0b1738');
  scene.fog=new THREE.FogExp2('#16284e',.031);
  const cam=new THREE.PerspectiveCamera(40,1,.1,200);
  scene.add(new THREE.HemisphereLight('#8d84c9','#1b1320',.75));
  const moonLight=new THREE.DirectionalLight('#cdd6ff',.55); moonLight.position.set(-6,10,-8); scene.add(moonLight);
  const allyLight=new THREE.PointLight('#f5d99a',1.1,12,2); allyLight.position.set(-4,2.2,2.5); scene.add(allyLight);
  const foeLight=new THREE.PointLight('#c026d3',1.0,12,2); foeLight.position.set(4,2.2,2.5); scene.add(foeLight);

  const floorTex=new THREE.CanvasTexture(drawRuneFloor()); floorTex.encoding=THREE.sRGBEncoding; floorTex.anisotropy=4;
  const floor=new THREE.Mesh(new THREE.CircleGeometry(22,96),new THREE.MeshStandardMaterial({map:floorTex,roughness:.92,metalness:.05}));
  floor.rotation.x=-Math.PI/2; scene.add(floor);
  const glyph=new THREE.Mesh(new THREE.PlaneGeometry(13,13),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(drawGlyphRing()),transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));
  glyph.rotation.x=-Math.PI/2; glyph.position.y=.02; scene.add(glyph);

  const moon=new THREE.Mesh(new THREE.CircleGeometry(2.2,48),new THREE.MeshBasicMaterial({color:'#f3ead8',fog:false}));
  moon.position.set(-19,10,-32); scene.add(moon); const scenery=[floor,moon];
  const glowTex=new THREE.CanvasTexture(drawGlow('#ffe9b0'));
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(drawGlow('#c9b8ff')),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:.7}));
  halo.scale.set(14,14,1); halo.position.copy(moon.position); scene.add(halo); scenery.push(halo);
  const stoneMat=new THREE.MeshStandardMaterial({color:'#3b3448',roughness:1});
  for(let i=0;i<14;i++){
    const a=Math.PI*(1.04+i/13*.92), r=13+Math.random()*4, h=2.5+Math.random()*5;
    const p=new THREE.Mesh(new THREE.CylinderGeometry(.35+Math.random()*.25,.55,h,7),stoneMat);
    p.position.set(Math.cos(a)*r,h/2-.2,Math.sin(a)*r-4); p.rotation.z=(Math.random()-.5)*.12; scene.add(p); scenery.push(p);
    if(Math.random()<.5){ const cap=new THREE.Mesh(new THREE.BoxGeometry(1.4,.3,1.4),stoneMat); cap.position.set(p.position.x,h-.1,p.position.z); scene.add(cap); scenery.push(cap); }
  }
  const hillMat=new THREE.MeshBasicMaterial({color:'#1d1729'});
  for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.ConeGeometry(6+Math.random()*6,6+Math.random()*7,5),hillMat);
    m.position.set(-36+i*12,1,-40-Math.random()*8); scene.add(m); scenery.push(m); }
  const N=mobile?160:380, pos=new Float32Array(N*3), seed=new Float32Array(N);
  for(let i=0;i<N;i++){ pos[i*3]=(Math.random()-.5)*26; pos[i*3+1]=Math.random()*7; pos[i*3+2]=(Math.random()-.5)*16-2; seed[i]=Math.random()*10; }
  const mg=new THREE.BufferGeometry(); mg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const motes=new THREE.Points(mg,new THREE.PointsMaterial({size:.09,map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:'#f5d99a'}));
  scene.add(motes);

  Object.assign(T3,{on:true,renderer,scene,scenery,cam,floor,glyph,motes,seed,mobile,glowTex,ringTex:new THREE.CanvasTexture(drawRing()),
    allyLight,foeLight,camPos:new THREE.Vector3(...CAMS.title.pos),camLook:new THREE.Vector3(...CAMS.title.look),fov:CAMS.title.fov});
  const resize=()=>{ const w=innerWidth, h=innerHeight; renderer.setSize(w,h,false); cv.style.width=w+'px'; cv.style.height=h+'px';
    cam.aspect=w/Math.max(1,h); cam.updateProjectionMatrix(); bgFit(); };
  resize(); addEventListener('resize',resize); T3.resize=resize;
  let last=performance.now();
  // 手機真的跑不動才降低 3D 解析度：2 → 1.75 → 1.5（再低人物就糊了），順了會升回去
  // 看每 90 格的中位數，偶爾一次卡頓不算；角色還在載入、不在戰鬥時也不算
  const PR=[2,1.75,1.5].map(v=>Math.min(v,devicePixelRatio||1)), ms=[]; let lv=0, slow=0, fast=0, ups=0;
  const setLv=n=>{ lv=n; slow=fast=0; renderer.setPixelRatio(PR[lv]); resize(); };
  const autoRes=d=>{ if(d>250||T3.mode!=='battle'||[...T3.actors.values()].some(a=>!a.rig&&!a.failed)){ ms.length=0; return; }
    ms.push(d); if(ms.length<90) return; const mid=ms.sort((a,b)=>a-b)[45]; ms.length=0;
    slow=mid>26?slow+1:0; fast=mid<18?fast+1:0;
    if(slow>=3&&lv<PR.length-1) setLv(lv+1); else if(fast>=8&&lv>0&&ups<2){ ups++; setLv(lv-1); } };
  const loop=now=>{ requestAnimationFrame(loop); if(document.hidden||T3.mode==='title'||!CAMS[T3.mode]) return;
    if(mobile&&now-last<10) return;   // 120Hz 螢幕也只畫 60 格，省電、不發燙
    if(mobile) autoRes(now-last);
    const dt=Math.min(.05,(now-last)/1000); last=now; threeFrame(dt); };
  requestAnimationFrame(loop);
}

// ---------- 場景背景圖 assets/bg/<key>.webp ----------
// 圖的地平線在 60% 高度；放大後往上推，讓地平線落在畫面 BG_Y 處，角色才會踩在圖的地面上
const BG_Y=.44, BG_H=1.4;
function stageBg(key){
  if(!T3.on||T3.bg===key) return; T3.bg=key;
  new THREE.TextureLoader().load(`assets/bg/${key}.webp`,tex=>{ if(T3.bg!==key) return;
    tex.encoding=THREE.sRGBEncoding; tex.minFilter=THREE.LinearFilter; tex.generateMipmaps=false;
    const old=T3.bgTex; T3.bgTex=tex; T3.scene.background=tex; T3.scenery.forEach(o=>o.visible=false); bgFit(); if(old) old.dispose(); },undefined,()=>{});   // 沒有圖就維持原本的 3D 場景
}
function bgFit(){
  const t=T3.bgTex; if(!t) return;
  const view=innerWidth/Math.max(1,innerHeight), art=t.image.width/t.image.height, h=Math.max(BG_H,view/art);
  t.repeat.set(Math.min(1,view/(art*h)),1/h); t.offset.x=(1-t.repeat.x)/2;
  t.offset.y=T3.bgOff=Math.max(0,Math.min(1-t.repeat.y,1-(.6-BG_Y/h)-t.repeat.y));
}

// 3022 的戰場：琥珀天空、碎裂的黑太陽和海面，由 title22.js 畫，當成場景背景
function stageSky22(){
  if(!T3.on) return; T3.bg='sky22'; const cv=Title22.backdrop(); if(!cv) return;
  if(!T3.sky22){ const t=T3.sky22=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; t.minFilter=t.magFilter=THREE.LinearFilter; t.generateMipmaps=false; }
  T3.sky22.needsUpdate=true; T3.bgTex=null; T3.scene.background=T3.sky22; T3.scenery.forEach(o=>o.visible=false); T3.glyph.visible=false; T3.scene.fog.color.set('#d9a640'); T3.scene.fog.density=.012; T3.motes.material.color.set('#fff4cf');
}

// ---------- 角色 ----------
// spec：{uid,key,unit,face(1 面右/-1 面左),x,z,scale}
function stageSetActors(specs){
  if(!T3.on) return;
  const want=new Set(specs.map(s=>s.uid));
  T3.actors.forEach((a,uid)=>{ if(!want.has(uid)) stageDrop(uid); });
  specs.forEach(s=>{
    let a=T3.actors.get(s.uid); const rk=typeof artKey==='function'?artKey(s.key):s.key;
    if(a&&(a.key!==s.key||a.rk!==rk)){ stageDrop(s.uid); a=null; }
    if(!a){
      a={uid:s.uid,key:s.key,rk,group:new THREE.Group(),anim:null,home:new THREE.Vector3(),off:new THREE.Vector3(),dash:null,face:1,scale:2};
      const sh=new THREE.Mesh(new THREE.CircleGeometry(.5,32),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.38,depthWrite:false}));
      sh.rotation.x=-Math.PI/2; sh.position.y=.012; a.shadow=sh; T3.scene.add(sh);
      const ring=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:T3.ringTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
      ring.rotation.x=-Math.PI/2; ring.position.y=.03; a.ring=ring; T3.scene.add(ring);
      T3.scene.add(a.group); T3.actors.set(s.uid,a);
      rigLoad(s.key).then(rig=>{ if(T3.actors.get(s.uid)!==a) return; a.group.add(rig.mesh); a.anim=animActor(rig); a.rig=rig;
        if(a.pending){ animPlay(a.anim,a.pending.kind,a.pending.speed); a.pending=null; } if(a.wantDead) animPlay(a.anim,'death',50); })
        .catch(e=>{ console.warn('rig',s.key,e); a.failed=true; });
    }
    a.unit=s.unit; a.face=s.face; a.scale=s.scale; if(a.goal) a.goal.set(s.x,0,s.z); else{ a.goal=new THREE.Vector3(s.x,0,s.z); a.home.copy(a.goal); }
  });
}
function stageDrop(uid){ const a=T3.actors.get(uid); if(!a) return; [a.group,a.shadow,a.ring,a.extra].forEach(o=>o&&T3.scene.remove(o)); T3.actors.delete(uid);
  // 釋放顯示卡上的網格與骨頭資料（立繪貼圖由 rig.js 的 rigTrim 管）
  [a.shadow,a.ring].forEach(o=>{ o.geometry.dispose(); o.material.dispose(); });
  if(a.rig) a.rig.meshes.forEach(m=>{ m.geometry.dispose(); m.skeleton.dispose(); }); }
const uidOf=u=>u?(u.isAlly?'a-'+u.id:'e-'+u.uid):'';
const actorOf=u=>T3.actors.get(uidOf(u));

// 播放動作；melee 攻擊時衝到目標面前
function stagePlay(u,kind,tgt){
  const a=actorOf(u); if(!a) return;
  const sp=1/Math.max(.25,Math.min(1,(typeof state!=='undefined'&&state.speed)||1));
  if((kind==='attack'||ANIM[kind]&&ANIM[kind].dash)&&tgt&&MELEE.has(a.key)){ const b=actorOf(tgt);
    if(b){ const dx=b.home.x-a.home.x, dz=b.home.z-a.home.z, L=Math.hypot(dx,dz)||1, stop=.95*Math.max(1,b.scale/2);
      a.dash={to:new THREE.Vector3(dx-dx/L*stop,0,dz-dz/L*stop+.45),t:0,go:.18/sp,hold:.55/sp,back:.25/sp}; } }
  if(!a.anim){ a.pending={kind,speed:sp}; return; }
  animPlay(a.anim,kind,sp);
}
function stageDead(u,dead){ const a=actorOf(u); if(!a) return; a.wantDead=dead;
  if(a.anim){ if(dead&&!a.anim.dead) animPlay(a.anim,'death',1); if(!dead&&a.anim.dead) animReset(a.anim); } }

// 世界座標：角色某高度（0＝腳底，1＝頭頂）的點
function stagePoint(u,h=.55){
  const a=typeof u==='string'?T3.actors.get(u):actorOf(u); if(!a) return null;
  const top=a.rig?a.rig.headY:.85;
  return new THREE.Vector3(a.group.position.x,a.group.position.y+top*a.scale*h,a.group.position.z);
}
// 前手（面向敵人那隻手）的世界座標：遠程彈體、施法光芒從這裡發出；沒有骨架時退回胸口高度
function stageHand(u){
  const a=typeof u==='string'?T3.actors.get(u):actorOf(u); if(!a) return null;
  const b=a.rig&&a.rig.bones&&(a.rig.bones.handL||a.rig.bones.armLL);
  if(!b) return stagePoint(u,.62);
  a.group.updateMatrixWorld(true); return b.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,0,.05));
}
// 螢幕座標（相對於視窗）
function stageScreen(v){
  if(!v) return null; const p=v.clone().project(T3.cam);
  return {x:(p.x+1)/2*innerWidth, y:(1-p.y)/2*innerHeight, z:p.z};
}
// 舊介面相容：skillfx.js 用 threeFloorAt(元素) 找腳下位置
function threeFloorAt(el,lift=0){
  const uid=el&&(el.dataset&&el.dataset.uid||el.closest&&el.closest('[data-uid]')&&el.closest('[data-uid]').dataset.uid); if(!uid) return null;
  const a=T3.actors.get(uid); if(!a) return null;
  return new THREE.Vector3(a.group.position.x,lift,a.group.position.z);
}

function stageCam(mode){ T3.mode=mode; }

function threeFrame(dt){
  const S=T3; S.t+=dt;
  if(S.mode==='battle'&&S.bg==='sky22'&&(S.skyN=(S.skyN||0)+1)%2===0) stageSky22();
  // 鏡頭平滑移到目前模式的位置
  const C=CAMS[S.mode]||CAMS.battle, k=1-Math.exp(-dt*3);
  // focus＝專屬大招暫時移動鏡頭（charfx.js）
  let f=S.mode==='battle'&&S.focus; if(f&&(f.t-=dt)<=0) f=S.focus=null;
  const fx=f?f.x:0, fy=f?f.y:0, fz=f?f.z:0;
  S.camPos.lerp(new THREE.Vector3(C.pos[0]+fx,C.pos[1]+fy,C.pos[2]+fz),k); S.camLook.lerp(new THREE.Vector3(C.look[0]+fx,C.look[1]+fy,C.look[2]),k); S.fov+=(C.fov-S.fov)*k;
  const aspect=innerWidth/Math.max(1,innerHeight), rad=Math.PI/180,
    // 直拿手機：戰鬥時依寬度反推視角，讓兩邊角色都進得了畫面
    fov=S.mode==='battle'&&aspect<1?Math.min(95,2*Math.atan(Math.tan(S.fov*rad/2)*1.38/aspect)/rad):S.fov*(aspect<1.2?1.35:1);
  // S.view＝手機戰鬥的取景：zoom 拉近、y 把整個畫面往上推幾個像素（js/ui/battle-touch.js 決定數值）
  const V=S.mode==='battle'&&S.view; if(V){ V.zoom+=(V.tz-V.zoom)*k; V.y+=(V.ty-V.y)*k; }
  const fv=V?2*Math.atan(Math.tan(fov*rad/2)*V.zoom)/rad:fov, vy=V?Math.round(V.y):0;
  if(Math.abs(S.cam.fov-fv)>.01||vy!==(S.viewY||0)||S.viewH!==innerHeight){ S.cam.fov=fv; S.viewY=vy; S.viewH=innerHeight;
    if(vy) S.cam.setViewOffset(innerWidth,innerHeight,0,vy,innerWidth,innerHeight); else S.cam.clearViewOffset();
    S.cam.updateProjectionMatrix(); if(S.bgTex) S.bgTex.offset.y=S.bgOff-vy/innerHeight*S.bgTex.repeat.y; }
  S.shake=Math.max(0,S.shake-dt*2.2); S.zoom=Math.max(0,S.zoom-dt*.9);
  const sh=S.shake*S.shake*.35;
  S.cam.position.set(S.camPos.x+Math.sin(S.t*.23)*.25+(Math.random()-.5)*sh, S.camPos.y+Math.sin(S.t*.31)*.08+(Math.random()-.5)*sh, S.camPos.z-S.zoom*2);
  S.cam.lookAt(S.camLook);
  S.glyph.rotation.z+=dt*.05;
  const p=S.motes.geometry.attributes.position;
  for(let i=0;i<p.count;i++){ let y=p.array[i*3+1]+dt*(.12+.1*Math.sin(S.seed[i])); if(y>7) y=0; p.array[i*3+1]=y; p.array[i*3]+=Math.sin(S.t*.6+S.seed[i])*dt*.08; }
  p.needsUpdate=true;
  // 角色
  S.actors.forEach(a=>{
    if(a.goal) a.home.lerp(a.goal,1-Math.exp(-dt*9));   // 位移時滑到新站位
    if(a.dash){ const d=a.dash; d.t+=dt; const T=d.go+d.hold+d.back;
      const f=d.t<d.go?d.t/d.go:d.t<d.go+d.hold?1:Math.max(0,1-(d.t-d.go-d.hold)/d.back);
      a.off.copy(d.to).multiplyScalar(f<1?f*f*(3-2*f):1); if(d.t>=T){ a.dash=null; a.off.set(0,0,0); } }
    a.group.position.set(a.home.x+a.off.x,a.lift||0,a.home.z+a.off.z);   // lift＝飄在空中的高度（專屬演出）
    a.group.scale.set(a.scale*a.face,a.scale,a.scale);
    if(a.anim){
      const stop=Math.min(a.hitPause||0,dt);
      a.hitPause=Math.max(0,(a.hitPause||0)-stop);
      animUpdate(a.anim,dt-stop);
    }
    // 前後順序：越靠近鏡頭越後畫；同一角色內 身體＜手臂
    if(a.rig){ const base=Math.round((a.group.position.z+6)*100)*4; a.rig.meshes.forEach(m=>m.renderOrder=base+(m.userData.layer||0)); }
    const dead=a.anim&&a.anim.dead, w=(a.rig?a.rig.aspect:.5)*a.scale*.55*(1-Math.min(.45,(a.lift||0)*.4));
    a.shadow.position.set(a.group.position.x,.012,a.group.position.z); a.shadow.scale.set(w,w*.32,1); a.shadow.material.opacity=dead?.15:.38;
    const u=a.unit, acting=u&&typeof state!=='undefined'&&state.acting===u, tgt=u&&!u.isAlly&&typeof curTarget==='function'&&S.mode==='battle'&&state.phase==='plan'&&curTarget()===u;
    const mark=S.mode==='battle'&&typeof B22!=='undefined'?B22.marks.get(a.uid)||0:0; a.ring.visible=!dead&&(S.mode==='battle'?mark>0:acting||tgt); if(a.ring.material.blending!==THREE.NormalBlending){ a.ring.material.blending=THREE.NormalBlending; a.ring.material.needsUpdate=true; }
    a.ring.position.set(a.group.position.x,.03,a.group.position.z);
    const rs=w*1.9*(acting?1.2+Math.sin(S.t*8)*.05:1); a.ring.scale.set(rs,rs*.4,1);
    a.ring.material.color.set(mark?(mark===2?'#e27a26':'#fff4cf'):tgt?'#ff5a4d':acting?(u.isAlly?CHARS[u.id].color:'#ff9b9b'):u&&!u.isAlly?'#a3306a':'#d9b46a');
    a.ring.material.opacity=mark?1:acting?1:tgt?.85+Math.sin(S.t*6)*.15:.35;
    if(a.anim) a.anim.hl=acting?.55+Math.sin(S.t*7)*.25:0;
    if(a.rig) a.rig.uni.uGlowCol.value.set(u&&u.isAlly?CHARS[u.id].color:'#ff6b6b');
  });
  // 特效
  const fxs=S.fx; S.fx=[];   // 特效的 step 裡可能再新增特效，先換新清單才不會漏掉
  const keep=fxs.filter(f=>{ f.t+=dt; f.obj.renderOrder=f.order??1e5; const kk=f.t/f.life; if(kk>=1){ S.scene.remove(f.obj); f.obj.traverse(o=>o.geometry&&!o.isSprite&&o.geometry.dispose()); return false; } f.step(kk,dt); return true; }); S.fx=keep.concat(S.fx);
  S.hooks.forEach(f=>f(dt));
  S.renderer.render(S.scene,S.cam);
}

// ---------- 程式繪製貼圖 ----------
function drawRuneFloor(){
  const c=document.createElement('canvas'); c.width=c.height=1024; const g=c.getContext('2d');
  const grd=g.createRadialGradient(512,512,40,512,512,512); grd.addColorStop(0,'#3a3046'); grd.addColorStop(.55,'#272030'); grd.addColorStop(1,'#141019');
  g.fillStyle=grd; g.fillRect(0,0,1024,1024);
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=2;
  for(let r=80;r<520;r+=70){ g.beginPath(); g.arc(512,512,r,0,Math.PI*2); g.stroke();
    const n=Math.round(r/14); for(let i=0;i<n;i++){ const a=i/n*Math.PI*2+(r%140?0:.2); g.beginPath(); g.moveTo(512+Math.cos(a)*r,512+Math.sin(a)*r); g.lineTo(512+Math.cos(a)*(r+70),512+Math.sin(a)*(r+70)); g.stroke(); } }
  for(let i=0;i<2600;i++){ g.fillStyle=`rgba(${Math.random()<.5?255:0},${Math.random()<.5?240:0},220,${Math.random()*.05})`; g.fillRect(Math.random()*1024,Math.random()*1024,2+Math.random()*5,2+Math.random()*5); }
  return c;
}
function drawGlyphRing(){
  const c=document.createElement('canvas'); c.width=c.height=1024; const g=c.getContext('2d'); g.translate(512,512);
  g.strokeStyle='rgba(245,217,154,.85)'; g.shadowColor='#f5d99a'; g.shadowBlur=14;
  [470,440,300,280].forEach((r,i)=>{ g.lineWidth=i%2?2:4; g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.stroke(); });
  g.font='34px serif'; g.fillStyle='rgba(245,217,154,.9)'; const runes='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for(let i=0;i<24;i++){ g.save(); g.rotate(i/24*Math.PI*2); g.fillText(runes[i],-10,-448); g.restore(); }
  g.lineWidth=2; g.beginPath(); for(let i=0;i<=6;i++){ const a=i/6*Math.PI*2*2; g.lineTo(Math.cos(a)*280,Math.sin(a)*280); } g.stroke();
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; g.beginPath(); g.arc(Math.cos(a)*370,Math.sin(a)*370,26,0,Math.PI*2); g.stroke(); }
  return c;
}
function drawGlow(col){
  const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d');
  const grd=g.createRadialGradient(32,32,0,32,32,32); grd.addColorStop(0,'#fff'); grd.addColorStop(.25,col); grd.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grd; g.fillRect(0,0,64,64); return c;
}
function drawRing(){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d');
  const grd=g.createRadialGradient(128,128,40,128,128,128); grd.addColorStop(0,'rgba(255,255,255,0)'); grd.addColorStop(.62,'rgba(255,255,255,.35)');
  grd.addColorStop(.8,'rgba(255,255,255,1)'); grd.addColorStop(.86,'rgba(255,255,255,.4)'); grd.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grd; g.fillRect(0,0,256,256); return c;
}
