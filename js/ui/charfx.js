'use strict';
// ====================== 角色專屬演出 ======================
// 有登錄的角色用自己的動作與特效，沒登錄的照舊走 fx3d.js／skillfx.js 的共用演出。
// CHARFX[id]={
//   cast:{ 技能key:c=>{} }      施放瞬間（取代共用施法動作）；大招用大招的 key，切入畫面仍會出現
//   hit(src,tgt,opt,hurt)      每一下傷害；回傳 true＝已處理，false＝交回共用演出。opt.skey＝造成傷害的技能 key；hurt()＝播放受擊
//   frame(actor,unit,dt)       每幀更新（環繞物等常駐效果），只在戰鬥中呼叫
// }
// 專屬動作直接加進 ANIM，名稱用「id:動作」。
// 每個角色一個檔：js/ui/charfx/<id>.js；這裡放共用零件。
const CHARFX={};
const cfxOf=u=>u&&u.isAlly?CHARFX[u.id]:null;

// ---------- 共用零件 ----------
const cfLife=s=>s/timeScale();
const cfFx=(obj,life,step,order)=>{ T3.scene.add(obj); T3.fx.push({obj,t:0,life:cfLife(life),step,order}); };
// 岩石外觀：頂點打歪＋每一面自己的明暗，面朝左上較亮；gold＝部分面變成發光的金色礦脈
function cfStone(g,{jit=.05,gold=0,baseGlow=0,h=1}={}){
  const p=g.attributes.position, seen=new Map();
  for(let i=0;i<p.count;i++){ const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join(); let o=seen.get(key); if(!o) seen.set(key,o=[rnd2(-jit,jit),rnd2(-jit,jit)*1.4,rnd2(-jit,jit)]);
    p.setXYZ(i,p.getX(i)+o[0],p.getY(i)+o[1],p.getZ(i)+o[2]); }
  const q=g.index?g.toNonIndexed():g; q.computeVertexNormals(); const n=q.attributes.normal, r=q.attributes.position, col=[], dark=new THREE.Color('#1c130c'), lit=new THREE.Color('#8a6a48'), au=new THREE.Color('#ffb020').convertSRGBToLinear(), c=new THREE.Color();
  for(let i=0;i<r.count;i+=3){ const l=clamp(.42+(-n.getX(i)*.35+n.getY(i)*.55+n.getZ(i)*.25)*.6+rnd2(-.08,.08),0,1), vein=Math.random()<gold;
    for(let k=0;k<3;k++){ c.copy(dark).lerp(lit,l*l).convertSRGBToLinear().multiplyScalar(1.5); if(vein) c.lerp(au,.8); if(baseGlow) c.lerp(au,baseGlow*Math.pow(clamp(.5-r.getY(i+k)/h,0,1),3)); col.push(c.r,c.g,c.b); } }
  q.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return new THREE.Mesh(q,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
}
// 岩柱從地底頂出來再沉回去；剛頂出來時發亮，之後變暗
function cfRock(x,z,{h=1.4,r=.28,tilt=0,turn=0,life=.9,gi=.3}={}){
  r*=1.15; const gold=gi>.6, m=cfStone(new THREE.CylinderGeometry(r*rnd2(.3,.5),r,h,6,3),{jit:r*.22,gold:gold?.16:.04,baseGlow:gold?1.6:.8,h});
  m.rotation.set(0,turn,tilt); m.position.set(x,-h,z);
  cfFx(m,life,k=>{ const up=k<.12?1-Math.pow(1-k/.12,3):k>.72?1-(k-.72)/.28:1; m.position.y=-h*.55+up*h; m.material.color.setScalar(1+(gold?1.6:1)*Math.max(0,1-k*4)); });
}
// 地面裂縫：從 a 一路裂到 b
function cfCrack(a,b,col,life=.9,w=.1){
  const n=14, pos=[], idx=[], dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz)||1, nx=-dz/L, nz=dx/L;
  for(let i=0;i<=n;i++){ const t=i/n, j=(i%2?1:-1)*(i===0||i===n?0:rnd2(.05,.2)), ww=w*(1-.5*Math.abs(t-.5)), x=a.x+dx*t+nx*j, z=a.z+dz*t+nz*j;
    pos.push(x-nx*ww,.05,z-nz*ww, x+nx*ww,.05,z+nz*ww); if(i<n){ const q=i*2; idx.push(q,q+1,q+2,q+1,q+3,q+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,sfxMat(col)); m.frustumCulled=false;
  cfFx(m,life,k=>{ g.setDrawRange(0,Math.ceil(Math.min(1,k/.25)*n)*6); m.material.opacity=k>.5?(1-k)*2:1; });
}
// 箭：沿弧線飛，方向跟著轉，命中後呼叫 onHit；through＝貫穿後再往前飛的距離
function cfArrow(a,b,{col='#d40602',core='#ff8a80',len=1.1,w=.07,life=.2,arc=0,through=0,onHit}={}){
  const g=new THREE.Group(), L=b.clone().sub(a), end=b.clone().add(L.clone().setY(0).normalize().multiplyScalar(through)), total=1+through/Math.max(.1,L.length());
  const body=new THREE.Mesh(new THREE.ConeGeometry(w*1.5,len,8,1,true),sfxMat(col,null,.9)), mid=new THREE.Mesh(new THREE.ConeGeometry(w*.6,len*1.1,6,1,true),sfxMat(core,null,1));
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); halo.scale.set(len*.9,len*.9,1);
  g.add(body,mid,halo); const at=t=>{ const p=t<=1?a.clone().lerp(b,t):b.clone().lerp(end,(t-1)/Math.max(1e-3,total-1)); if(t<1) p.y+=Math.sin(t*Math.PI)*arc; return p; };
  let hit=false, drop=0;
  cfFx(g,life*total,k=>{ const t=k*total, p=at(t), q=at(Math.min(total,t+.03)), d=q.sub(p); g.position.copy(p);
    if(d.lengthSq()>1e-8) g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    if(++drop%2===0) sfxParticles(2,col,.16,.35,()=>({p:[p.x,p.y,p.z],v:[rnd2(-.3,.3),rnd2(-.4,.2),0]}),{grav:2});
    if(t>1&&!hit){ hit=true; onHit&&onHit(); } if(t>1) [body,mid,halo].forEach(o=>o.material.opacity=Math.max(0,(total-t)/(total-1))); });
  if(!through) setTimeout(()=>{ if(!hit){ hit=true; onHit&&onHit(); } },cfLife(life)*1000);
}
// 鏡頭暫時靠近某處（大招用）
const cfFocus=(x,y,z,t)=>{ T3.focus={x,y,z,t:cfLife(t)}; };

// 同 sfxMat，但顏色先轉線性，畫面上才不會被洗白
const cfMat=(col,op=1)=>{ const m=sfxMat(col,null,op); m.color.convertSRGBToLinear(); return m; };
const cfFade=k=>k<.16?k/.16:k>.8?(1-k)/.2:1;
// 整片背景暗下來（大招用）
function cfSky(col,life=2.4,op=.78){
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(60,34),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false,fog:false})); sky.position.set(0,5,-5.2);
  cfFx(sky,life,k=>{ sky.material.opacity=cfFade(k)*op; },-20);
}
// 手繪小圖當貼圖（同名只畫一次）；畫布 w×h
const CF_TEX={};
function cfTex(name,w,h,draw){ if(CF_TEX[name]) return CF_TEX[name]; const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return CF_TEX[name]=t; }
// 發光文字／符號
const cfGlyphTex=(ch,col)=>cfTex('g'+ch+col,128,128,g=>{ g.font='bold 84px "Noto Serif TC",Georgia,"Segoe UI Symbol",serif'; g.textAlign='center'; g.textBaseline='middle'; g.shadowColor=col; g.shadowBlur=11; g.fillStyle=col; g.fillText(ch,64,68); g.shadowBlur=0; g.fillStyle='rgba(255,255,255,.45)'; g.fillText(ch,64,68); });
// 面向鏡頭的小圖片；move(k,sprite) 每幀更新，預設淡入淡出
function cfSprite(tex,size,life,move,{aspect=1,add=false,fade=true}={}){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending})); s.scale.set(size*aspect,size,1);
  cfFx(s,life,k=>{ if(fade) s.material.opacity=cfFade(k); move(k,s); }); move(0,s); return s;
}
const cfHand=(u,side='L')=>{ const a=actorOf(u), b=a&&a.rig&&a.rig.bones&&a.rig.bones['hand'+side]; if(!b) return stagePoint(u,.6); a.group.updateMatrixWorld(true); return b.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,0,.08)); };
// 粒子從 a 流向 b
const cfFlow=(a,b,col,n=24,life=.6,o={})=>{ if(!a||!b) return; const L=cfLife(life); sfxParticles(n,col,o.size||.2,L,()=>({p:[a.x+rnd2(-.35,.35),a.y+rnd2(-.35,.35),a.z+.15],v:[(b.x-a.x)/L+rnd2(-.2,.2),(b.y-a.y)/L+rnd2(-.2,.2),(b.z-a.z)/L]}),o); };
const cfBurst=(p,col,n=24,spd=3,size=.22,o={grav:6})=>p&&sfxParticles(n,col,size,.75,()=>{ const a=Math.random()*6.28; return {p:[p.x,p.y,p.z+.25],v:[Math.cos(a)*rnd2(.3,1)*spd,Math.sin(a)*rnd2(.3,1)*spd+1,rnd2(-.5,.5)]}; },o);
function cfFlash(p,col,size=1.6,life=.28){ if(p) cfSprite(T3.glowTex,1,life,(k,s)=>{ s.position.set(p.x,p.y,p.z+.4); s.scale.setScalar(size*(.6+k*1.2)); s.material.opacity=1-k; s.material.color.set(col); },{add:true,fade:false}); }
// 線框幾何圖形（3＝三角、4＝方形、6＝六角），面向鏡頭
function cfPoly(p,n,col,{r=1,from=1.8,to=1,spin=1.5,life=.6,z=.4,flat=false}={}){
  if(!p) return; const m=new THREE.Mesh(new THREE.RingGeometry(r*.93,r,n),cfMat(col)); m.position.set(p.x,p.y,p.z+z); if(flat) m.rotation.x=-Math.PI/2;
  cfFx(m,life,k=>{ const e=1-Math.pow(1-k,3); m.scale.setScalar(from+(to-from)*e); m.rotation.z=(1-e)*spin+(n===4?.785:n===3?1.57:0); m.material.opacity=cfFade(k); }); }
// 捲浪：手繪浪形貼圖疊三層，從 a 捲到 b；cols＝[深,中,浪頭]
function cfWave(a,b,{cols=['#7a1200','#ff5a1f','#fff1c1'],h=2.6,life=.8,onHit}={}){
  const tex=cfTex('wave'+cols.join(),384,256,g=>{
    const body=()=>{ g.beginPath(); g.moveTo(0,256); g.bezierCurveTo(70,236,110,150,170,74); g.bezierCurveTo(210,24,290,10,338,52); g.bezierCurveTo(366,78,362,112,336,120); g.bezierCurveTo(342,84,300,70,270,96); g.bezierCurveTo(232,130,262,220,352,256); g.closePath(); };
    const r=g.createLinearGradient(0,256,150,20); r.addColorStop(0,cols[0]); r.addColorStop(.55,cols[1]); r.addColorStop(1,cols[2]); body(); g.fillStyle=r; g.fill();
    g.save(); body(); g.clip(); g.strokeStyle=cols[2]; g.globalAlpha=.55; for(let i=0;i<8;i++){ g.lineWidth=2+i%3; g.beginPath(); g.moveTo(20+i*16,256); g.bezierCurveTo(100+i*12,215,130+i*14,140,196+i*13,70+i*9); g.stroke(); } g.restore();
    g.strokeStyle=cols[2]; g.lineWidth=6; g.shadowColor=cols[1]; g.shadowBlur=14; g.beginPath(); g.moveTo(96,190); g.bezierCurveTo(130,130,160,84,176,68); g.bezierCurveTo(214,24,290,12,336,54); g.bezierCurveTo(360,78,358,106,338,118); g.stroke();
    g.fillStyle=cols[2]; [[348,130,7],[330,140,5],[362,104,5],[300,30,5],[250,14,4],[372,84,4]].forEach(([x,y,q])=>{ g.beginPath(); g.arc(x,y,q,0,6.29); g.fill(); }); });
  const dir=b.x>=a.x?1:-1, hitK=.62, L=cfLife(life); let hit=false, n=0;
  for(let i=0;i<3;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide,color:i===1?'#ffffff':'#d8d8e0'}));
    cfFx(m,life,k=>{ const u=Math.max(0,k-i*.04)/hitK, e=u<1?u*u*(3-2*u):1+(u-1)*.35, g=Math.min(1,u*1.6), H=h*(.35+g*.65)*(1-i*.12)*(k>.75?1-(k-.75)*1.6:1), x=a.x+(b.x-a.x)*e-dir*i*.45;
      m.scale.set(dir*H,H,1); m.position.set(x,H*.46+Math.sin(k*18+i*2)*.05,a.z+(b.z-a.z)*Math.min(1,e)+.55-i*.35); m.material.opacity=k<.1?k*10:k>.72?Math.max(0,(1-k)/.28):1;
      if(i===0){ if(++n%2===0) sfxParticles(4,cols[2],.18,.5,()=>({p:[x+dir*H*.5,H*.85,m.position.z+.1],v:[dir*rnd2(.5,2),rnd2(.5,2),rnd2(-.3,.3)]}),{grav:7}); } },9e4-i); }
  setTimeout(()=>{ if(!hit){ hit=true; onHit&&onHit(); } },L*hitK*1000);
}
// 花瓣／羽毛／紙頁飄落：n 張小圖從 spawn() 的位置飄走
function cfFlutter(tex,n,size,life,spawn,o={}){ for(let i=0;i<(T3.mobile?n/2:n);i++){ const {p,v}=spawn(i), w=rnd2(-4,4), ph=rnd2(0,6);
  cfSprite(tex,size*rnd2(.7,1.2),life*rnd2(.75,1),(k,s)=>{ const t=k*life; s.position.set(p[0]+v[0]*t+Math.sin(t*5+ph)*.1,p[1]+v[1]*t-(o.grav||0)*t*t/2,p[2]+v[2]*t); s.material.rotation=ph+w*t; },{aspect:o.aspect||1,add:o.add}); } }
// 短時間內只做一次（同一招打多個目標時，出手動作不重播）
const CF_ONCE={}; const cfOnce=(key,ms=250)=>{ const n=performance.now(); if(n-(CF_ONCE[key]??-1e9)<ms) return false; CF_ONCE[key]=n; return true; };
// 環繞身邊的小物件：顯示 n 個（最多 max），make() 產生一個物件
function cfOrbit(a,dt,n,max,make,{r=.95,y=1.05,speed=1.2,scale=1}={}){
  if(!a.orbit){ if(!n) return; a.orbit=[]; for(let i=0;i<max;i++){ const m=make(i); m.scale.setScalar(.001); a.extra.add(m); a.orbit.push(m); } }
  a.orbT=(a.orbT||0)+dt*speed;
  a.orbit.forEach((m,i)=>{ const q=m.userData.q=(m.userData.q||0)+((i<n?1:0)-(m.userData.q||0))*Math.min(1,dt*8), t=a.orbT+i/max*6.28; m.visible=q>.02; m.scale.set(scale*q*(m.userData.ax||1),scale*q,scale*q); m.position.set(Math.cos(t)*r,y+Math.sin(t*1.7+i)*.12,Math.sin(t)*r*.5); });
}

const CF_MOON={
  blood:{sky:'#0b0002',halo:['rgba(255,40,60,.75)','rgba(190,10,40,.35)','rgba(120,0,20,0)'],body:['#ff8a8a','#d91f3c','#7a0820'],pit:'rgba(90,0,20,.32)'},
  ice:{sky:'#010616',halo:['rgba(160,220,255,.7)','rgba(60,140,255,.3)','rgba(0,40,120,0)'],body:['#ffffff','#bfe6ff','#5aa2e0'],pit:'rgba(60,120,190,.28)'},
};
// 夜空變色，背後升起一輪大月亮
function cfMoon(kind='blood',life=2.6){
  const M=CF_MOON[kind];
  if(!M.tex){ const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d');
    let r=g.createRadialGradient(256,256,120,256,256,256); r.addColorStop(0,M.halo[0]); r.addColorStop(.35,M.halo[1]); r.addColorStop(1,M.halo[2]); g.fillStyle=r; g.fillRect(0,0,512,512);
    r=g.createRadialGradient(225,225,20,256,256,150); r.addColorStop(0,M.body[0]); r.addColorStop(.5,M.body[1]); r.addColorStop(1,M.body[2]); g.fillStyle=r; g.beginPath(); g.arc(256,256,148,0,6.29); g.fill();
    g.save(); g.clip(); g.fillStyle=M.pit; [[200,210,34],[300,190,22],[285,300,46],[190,310,24],[345,265,18],[240,255,15],[260,370,26]].forEach(([x,y,q])=>{ g.beginPath(); g.arc(x,y,q,0,6.29); g.fill(); }); g.restore();
    M.tex=new THREE.CanvasTexture(c); M.tex.encoding=THREE.sRGBEncoding; }
  cfSky(M.sky,life);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:M.tex,transparent:true,opacity:0,depthWrite:false,fog:false}));
  cfFx(m,life,k=>{ const u=1-Math.pow(1-Math.min(1,k/.35),3); m.position.set(.2,1.5+u*3.4,-5); m.scale.setScalar(.6+u*.15); m.material.opacity=cfFade(k); },-19);
}
// ---------- 接上共用演出 ----------
(function(){
  const _beam=fxBeam; fxBeam=function(src,tgt,opt={}){ return _beam(src,tgt,{...opt,skey:src&&src.casting?(src.casting==='ult'?src.ultKey:src.castKey):null}); };
  const _atk=vfxAttack; vfxAttack=function(src,tgt,opt={}){ const f=cfxOf(src);
    if(f&&f.hit&&tgt&&vfxOn()&&!opt.dot&&(!opt.extra||f.extraHit?.(opt))){ sfxInit();
      const hurt=()=>{ if(tgt.alive!==false||tgt.hp>0) stagePlay(tgt,opt.crit||opt.ult?'crit':'hurt'); };
      if(f.hit(src,tgt,opt,hurt)) return; }
    return _atk(src,tgt,opt); };
  const own=(u,key)=>{ const f=cfxOf(u); return vfxOn()&&f&&f.cast&&f.cast[key]; };
  const _cast=vfxCast; vfxCast=function(u,key=u&&u.castKey){ const f=own(u,key); if(!f) return _cast(u); sfxInit(); sfxCastCircle(unitEl(u),CHARS[u.id].elem,false); f(u); };
  const _cut=vfxCutin; vfxCutin=function(c,skill){ _cut(c,skill); const f=own(c,c.ultKey); if(f){ c.cutAt=performance.now(); sfxInit(); f(c); } };
  // 施放時的共用舉手動作：有專屬演出就不播。晶化自動大招沒有切入畫面，專屬演出從這裡開始
  const _anim=anim; anim=function(u,kind){ const f=own(u,kind==='ultcast'?u.ultKey:u&&u.castKey); if(!f) return _anim(u,kind);
    if(kind==='ultcast'&&performance.now()-(u.cutAt||-1e9)>1500){ sfxInit(); f(u); } };
  T3.hooks.push(dt=>{ if(T3.mode!=='battle') return; T3.actors.forEach(a=>{ const f=cfxOf(a.unit); if(!f||!f.frame||!a.rig) return;
    if(!a.extra){ a.extra=new THREE.Group(); T3.scene.add(a.extra); } a.extra.position.set(a.group.position.x,0,a.group.position.z); f.frame(a,a.unit,dt); }); });
})();
