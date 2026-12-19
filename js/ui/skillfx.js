'use strict';
// ====================== 3D 技能特效（依屬性） ======================
// 火：火焰往上竄＋焦痕　水：冰刺從地面刺出＋水花　木：藤蔓螺旋＋葉片　土：岩刺隆起
// 光：天降光柱＋光屑　暗：黑洞漩渦＋暗煙　敵人：紅色爪痕衝擊
// 施放技能時腳下浮出屬性魔法陣；大招放大版。
const SFX={};
function sfxInit(){
  if(SFX.ok||!T3.on) return;
  SFX.soft=new THREE.CanvasTexture(drawGlow('#ffffff'));
  SFX.leaf=new THREE.CanvasTexture(sfxDraw(g=>{ g.fillStyle='#fff'; g.beginPath(); g.ellipse(32,32,12,26,.6,0,Math.PI*2); g.fill(); }));
  SFX.smoke=new THREE.CanvasTexture(sfxDraw(g=>{ for(let i=0;i<6;i++){ const r=g.createRadialGradient(20+Math.random()*24,20+Math.random()*24,0,32,32,30); r.addColorStop(0,'rgba(255,255,255,.5)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=r; g.fillRect(0,0,64,64); } }));
  SFX.circle={};
  SFX.ok=true;
}
function sfxDraw(fn){ const c=document.createElement('canvas'); c.width=c.height=64; fn(c.getContext('2d')); return c; }
function sfxCircleTex(col){
  if(SFX.circle[col]) return SFX.circle[col];
  const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d'); g.translate(256,256);
  g.strokeStyle=col; g.fillStyle=col; g.shadowColor=col; g.shadowBlur=18;
  [240,222,150,138].forEach((r,i)=>{ g.lineWidth=i%2?3:6; g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.stroke(); });
  for(let k=0;k<2;k++){ g.beginPath(); for(let i=0;i<=3;i++){ const a=i/3*Math.PI*2+k*Math.PI/3-Math.PI/2; g.lineTo(Math.cos(a)*222,Math.sin(a)*222); } g.lineWidth=3; g.stroke(); }
  g.font='bold 26px serif'; const rs='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ';
  for(let i=0;i<16;i++){ g.save(); g.rotate(i/16*Math.PI*2); g.fillText(rs[i],-9,-176); g.restore(); }
  return SFX.circle[col]=new THREE.CanvasTexture(c);
}
const sfxAdd=(obj,life,step)=>{ T3.scene.add(obj); T3.fx.push({obj,t:0,life,step}); };
const sfxMat=(col,tex,op=1)=>new THREE.MeshBasicMaterial({color:col,map:tex||null,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});

// 通用粒子：spawn(i) 回傳 {p:[x,y,z], v:[vx,vy,vz]}
function sfxParticles(n,col,size,life,spawn,o={}){
  n=Math.max(1,Math.round(T3.mobile?n*.5:n));
  const pos=new Float32Array(n*3), vel=[];
  for(let i=0;i<n;i++){ const s=spawn(i); pos.set(s.p,i*3); vel.push(s.v); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  size*=1.7;
  const m=new THREE.PointsMaterial({size,color:col,map:o.tex||SFX.soft,transparent:true,depthWrite:false,blending:o.normal?THREE.NormalBlending:THREE.AdditiveBlending,sizeAttenuation:true});
  const pts=new THREE.Points(g,m);
  sfxAdd(pts,life,(k,dt)=>{ const a=g.attributes.position.array;
    for(let i=0;i<n;i++){ const v=vel[i]; v[1]-=(o.grav||0)*dt; if(o.drag){ v[0]*=1-o.drag*dt; v[1]*=1-o.drag*dt; v[2]*=1-o.drag*dt; }
      if(o.swirl){ const x=a[i*3]-o.swirl.x, z=a[i*3+2]-o.swirl.z; a[i*3]=o.swirl.x+x*Math.cos(o.swirl.w*dt)-z*Math.sin(o.swirl.w*dt); a[i*3+2]=o.swirl.z+x*Math.sin(o.swirl.w*dt)+z*Math.cos(o.swirl.w*dt); }
      a[i*3]+=v[0]*dt; a[i*3+1]=Math.max(.02,a[i*3+1]+v[1]*dt); a[i*3+2]+=v[2]*dt; }
    g.attributes.position.needsUpdate=true; m.opacity=k<.15?k/.15:(1-k)/(.85); m.size=size*(o.grow?1+k*o.grow:1); });
}
const rnd2=(a,b)=>a+Math.random()*(b-a);

function sfxElem(el,elem,big){
  if(!T3.on||!el) return; sfxInit();
  const pt=threeFloorAt(el.querySelector('.feet')||el); if(!pt) return;
  const S=big?1.7:1, cols=ELEM_COL[elem]||['#f5d99a','#fff1c1','#ffffff'], [c0,c1,c2]=cols, X=pt.x, Z=pt.z;
  switch(elem){
    case '火': {
      sfxParticles(70*S,c0,.7*S,1,()=>{ const a=Math.random()*6.28, r=Math.random()*.55*S; return {p:[X+Math.cos(a)*r,rnd2(.05,1.2),Z+Math.sin(a)*r*.6+.3],v:[rnd2(-.3,.3),rnd2(1.5,3.5)*S,rnd2(-.3,.3)]}; },{drag:1.2,grow:-.5});
      sfxParticles(30*S,'#ff2a00',1*S,.8,()=>({p:[X+rnd2(-.4,.4),rnd2(.1,.8),Z+.35],v:[rnd2(-.2,.2),rnd2(.8,2),0]}),{grow:-.7});
      sfxParticles(26*S,c1,.32*S,.7,()=>({p:[X+rnd2(-.3,.3),.2,Z],v:[rnd2(-1.5,1.5),rnd2(3,6)*S,rnd2(-1,1)]}),{grav:3});
      const scorch=new THREE.Mesh(new THREE.CircleGeometry(.9*S,32),sfxMat(c0,SFX.soft,.9)); scorch.rotation.x=-Math.PI/2; scorch.position.set(X,.04,Z);
      sfxAdd(scorch,.9,k=>{ scorch.scale.setScalar(.4+k*1.4); scorch.material.opacity=(1-k)*.9; });
      break; }
    case '水': {
      const n=big?9:6;
      for(let i=0;i<n;i++){ const a=i/n*6.28+Math.random()*.4, r=rnd2(.15,.7)*S, h=rnd2(1,2)*S;
        const sp=new THREE.Mesh(new THREE.ConeGeometry(.13*S,h,5),new THREE.MeshBasicMaterial({color:c1,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
        sp.position.set(X+Math.cos(a)*r,-h/2,Z+Math.sin(a)*r*.6); sp.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);
        sfxAdd(sp,.85,k=>{ const up=k<.2?k/.2:1; sp.position.y=-h/2+up*h*.95; sp.material.opacity=k>.6?(1-k)/.4*.9:.9; }); }
      sfxParticles(34*S,c2,.22*S,.8,()=>{ const a=Math.random()*6.28; return {p:[X,.2,Z],v:[Math.cos(a)*rnd2(1,3),rnd2(2,5),Math.sin(a)*rnd2(1,2)]}; },{grav:9});
      const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,48),sfxMat(c0)); ring.rotation.x=-Math.PI/2; ring.position.set(X,.05,Z);
      sfxAdd(ring,.7,k=>{ ring.scale.setScalar(1+k*2.5*S); ring.material.opacity=1-k; });
      break; }
    case '木': {
      sfxParticles(40*S,c0,.3*S,1.1,i=>{ const a=i*.5; return {p:[X+Math.cos(a)*.7*S,.05+i*.02,Z+Math.sin(a)*.45*S],v:[0,rnd2(1.2,2.4)*S,0]}; },{swirl:{x:X,z:Z,w:5}});
      sfxParticles(18*S,c1,.4*S,1.2,()=>({p:[X+rnd2(-.6,.6),rnd2(.5,2),Z+rnd2(-.3,.3)],v:[rnd2(-1,1),rnd2(-.2,.8),rnd2(-.5,.5)]}),{tex:SFX.leaf,grav:.6,normal:false});
      for(let i=0;i<3;i++){ const v=new THREE.Mesh(new THREE.TorusGeometry(.5*S-i*.1,.03,6,40,Math.PI*1.6),sfxMat(c0,null,.9)); v.rotation.x=-Math.PI/2; v.position.set(X,.1+i*.4,Z);
        sfxAdd(v,1,k=>{ v.rotation.z+=.15; v.position.y=.1+i*.4+k*.8; v.material.opacity=(1-k)*.9; }); }
      break; }
    case '土': {
      const n=big?8:5;
      for(let i=0;i<n;i++){ const a=i/n*6.28, r=rnd2(.2,.8)*S, h=rnd2(.7,1.5)*S;
        const rock=new THREE.Mesh(new THREE.ConeGeometry(.28*S,h,4),new THREE.MeshStandardMaterial({color:'#6b5a46',roughness:1,emissive:c0,emissiveIntensity:.25,flatShading:true}));
        rock.position.set(X+Math.cos(a)*r,-h/2,Z+Math.sin(a)*r*.6); rock.rotation.set(rnd2(-.3,.3),Math.random()*3,rnd2(-.3,.3));
        sfxAdd(rock,1,k=>{ const up=k<.15?k/.15:k>.75?1-(k-.75)/.25:1; rock.position.y=-h/2+up*h*.9; }); }
      sfxParticles(30*S,c1,.25*S,.8,()=>{ const a=Math.random()*6.28; return {p:[X,.1,Z],v:[Math.cos(a)*rnd2(1,2.5),rnd2(1.5,3.5),Math.sin(a)*rnd2(.6,1.5)]}; },{grav:8});
      sfxParticles(10*S,'#8a7a66',1.1*S,1,()=>({p:[X+rnd2(-.5,.5),.2,Z],v:[rnd2(-.4,.4),rnd2(.2,.6),0]}),{tex:SFX.smoke,normal:true,grow:1});
      threeShake(big?.4:.15);
      break; }
    case '光': {
      const col=new THREE.Mesh(new THREE.CylinderGeometry(.35*S,.5*S,10,20,1,true),sfxMat(c1,null,0)); col.position.set(X,5,Z);
      sfxAdd(col,.8,k=>{ col.material.opacity=Math.sin(k*Math.PI)*.75; col.scale.set(1-k*.5,1,1-k*.5); });
      const core=new THREE.Mesh(new THREE.CylinderGeometry(.12*S,.16*S,10,12,1,true),sfxMat(c2,null,0)); core.position.set(X,5,Z);
      sfxAdd(core,.6,k=>{ core.material.opacity=Math.sin(k*Math.PI); });
      sfxParticles(36*S,c0,.28*S,1,()=>({p:[X+rnd2(-.6,.6),rnd2(0,3),Z+rnd2(-.3,.3)],v:[rnd2(-.4,.4),rnd2(.5,1.5),rnd2(-.2,.2)]}),{});
      const ring=new THREE.Mesh(new THREE.RingGeometry(.3,.5,48),sfxMat(c1)); ring.rotation.x=-Math.PI/2; ring.position.set(X,.05,Z);
      sfxAdd(ring,.6,k=>{ ring.scale.setScalar(1+k*3*S); ring.material.opacity=1-k; });
      break; }
    case '暗': {
      const vtx=new THREE.Mesh(new THREE.RingGeometry(.15,1.1*S,48,1,0,Math.PI*1.7),sfxMat(c0,SFX.soft,.9)); vtx.rotation.x=-Math.PI/2; vtx.position.set(X,.06,Z);
      sfxAdd(vtx,1,k=>{ vtx.rotation.z-=.25; vtx.scale.setScalar(1.3-k*.9); vtx.material.opacity=Math.sin(k*Math.PI)*.9; });
      sfxParticles(44*S,c0,.35*S,1,()=>{ const a=Math.random()*6.28, r=rnd2(.8,1.4)*S; return {p:[X+Math.cos(a)*r,rnd2(.2,2.2),Z+Math.sin(a)*r*.6],v:[-Math.cos(a)*r*1.1,rnd2(-.6,.2),-Math.sin(a)*r*.7]}; },{swirl:{x:X,z:Z,w:-4}});
      sfxParticles(14*S,'#2a1640',1.2*S,1.1,()=>({p:[X+rnd2(-.5,.5),rnd2(.3,1.8),Z],v:[rnd2(-.3,.3),rnd2(-.2,.3),0]}),{tex:SFX.smoke,normal:true,grow:.8});
      break; }
    case 'foe': {
      for(let i=0;i<3;i++){ const s=new THREE.Mesh(new THREE.PlaneGeometry(.08,1.6),sfxMat('#ff2d3d',null,0)); s.position.set(X+(i-1)*.25,1.2,Z+.3); s.rotation.z=.7;
        sfxAdd(s,.4,k=>{ s.material.opacity=Math.sin(k*Math.PI); s.scale.y=.3+k*1.2; }); }
      sfxParticles(20,'#ff6b6b',.3,.5,()=>{ const a=Math.random()*6.28; return {p:[X,1,Z],v:[Math.cos(a)*3,Math.sin(a)*3,0]}; },{drag:3});
      break; }
    default: {
      sfxParticles(30*S,c0,.3*S,.8,()=>{ const a=Math.random()*6.28; return {p:[X,1,Z],v:[Math.cos(a)*rnd2(1,3),rnd2(-1,3),Math.sin(a)*rnd2(1,2)]}; },{grav:4});
    }
  }
  if(big){ T3.zoom=Math.max(T3.zoom,.6); threeShake(.35); }
}

// 施放技能：腳下浮出屬性魔法陣
function sfxCastCircle(el,elem,big){
  if(!T3.on||!el) return; sfxInit();
  const pt=threeFloorAt(el.querySelector('.feet')||el); if(!pt) return;
  const col=(ELEM_COL[elem]||['#f5d99a','#fff1c1'])[1];
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.4),new THREE.MeshBasicMaterial({map:sfxCircleTex(col),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.rotation.x=-Math.PI/2; m.position.set(pt.x,.05,pt.z);
  const S=big?1.6:1;
  sfxAdd(m,big?1.4:1,k=>{ m.rotation.z+=.04; const s=(k<.2?k/.2:1)*S; m.scale.set(s,s,s); m.material.opacity=k>.7?(1-k)/.3:1; });
  sfxParticles(24*S,col,.2,1,()=>{ const a=Math.random()*6.28, r=rnd2(.3,1.1)*S; return {p:[pt.x+Math.cos(a)*r,.05,pt.z+Math.sin(a)*r*.6],v:[0,rnd2(1.5,3),0]}; },{});
}

(function(){
  const elemOf=u=>u&&u.isAlly&&CHARS[u.id]?CHARS[u.id].elem:null;
  const _atk=vfxAttack;
  vfxAttack=function(src,tgt,opt={}){ const r=_atk.apply(this,arguments);
    if(T3.on&&vfxOn()&&tgt&&!opt.dot&&!opt.extra){
      const el=unitEl(tgt), e=src&&src.isGlow?'光':src&&!src.isAlly?'foe':elemOf(src);
      const key=(src&&(src.isAlly?src.id:src.uid))+'>'+(tgt.isAlly?tgt.id:tgt.uid), now=performance.now();
      if(now-(SFX.last&&SFX.last[key]||0)>180){ (SFX.last=SFX.last||{})[key]=now; vfxLater(opt.type==='magic'?220:90,()=>sfxElem(el,e,!!opt.ult)); }
    }
    return r; };
  const _cast=vfxCast; vfxCast=function(u){ const r=_cast.apply(this,arguments); if(T3.on&&vfxOn()) sfxCastCircle(unitEl(u),elemOf(u),false); return r; };
  const _cut=vfxCutin; vfxCutin=function(c){ const r=_cut.apply(this,arguments); if(T3.on&&vfxOn()&&!CHARFX[c.id]?.stageOnly) vfxLater(450,()=>sfxCastCircle(unitEl(c),elemOf(c),true)); return r; };
})();
