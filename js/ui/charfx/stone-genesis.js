'use strict';
(()=>{
const base=CHARFX.stone,key='stone_genesis',active=()=>skinOf('stone')===key;
const {point,at,cue,sprite,motion,mesh,hoop,beam,pulse,sat}=Choreo;
const gold='#ffd078',blue='#71b8ff',end=4.9,strike=3.88;
const ease=x=>{const y=sat(x);return y*y*(3-2*y);};
let art,loading=false;
function preload(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');
 script.src='assets/bg/stone-genesis.js';
 script.onload=async()=>{
  try{art=Object.fromEntries(await Promise.all(Object.entries(ST_GENESIS_ART).map(async ([k,url])=>[k,rigTex(await rigImg(url))])));}
  catch(error){console.warn('萬象奠基者素材',error);}
 };
 document.head.appendChild(script);
}
T3.hooks.push(()=>{if(active())preload();});
motion('genesis:assemble',1,[[.2,{head:-.13,armLL:.16}],[.55,{armUL:.13,armLR:-.22,y:.11,glow:.82}],[.8,{head:.09,skirt:.13}]]);
motion('genesis:throw',.8,[[.25,{spine:.13,armLL:.15}],[.55,{spine:-.14,armUL:-.19,handL:-.32,x:.11,glow:1}]]);
motion('genesis:counter',.55,[[.28,{armLL:.11,head:-.12}],[.58,{handL:-.34,armLL:-.16,head:.12,glow:.68}]]);
motion('genesis:rise',end,[[.2,{armLL:.22,head:-.14,y:.13}],[.68,{armUL:.14,armLR:-.24,y:.25,glow:.9}],[.88,{spine:-.08,handL:-.3}]]);
function plane(tex,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map:tex,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,fog:false}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
function lattice(p,r,life){
 const geo=new THREE.BoxGeometry(r,r,r);
 const box=mesh(geo,gold,life,(k,m)=>{
  m.position.copy(p);m.rotation.set(.8+k*2,.7+k*3,.26);
  m.scale.setScalar(.15+.85*ease(k*3));
 },5200,.8);
 box.material.wireframe=true;
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 if(!a.anim.act&&!a.anim.dead){
  const t=a.anim.t,b=a.rig.bones;
  b.head.rotation.z+=.055*Math.sin(t*1.6);b.armLL.rotation.z+=.085*Math.sin(t*1.9);
  b.skirt.rotation.z+=.05*Math.cos(t*1.85);
 }
 if(!art)return;
 if(!a.genesis){
  const root=new THREE.Group();a.group.add(root);
  for(let i=0;i<3;i++)root.add(plane(art.stblock,0));
  a.genesis=root;
 }
 const strong=hasBuff(u,'stUlt'),t=a.anim.t;
 a.genesis.visible=u.alive;
 a.genesis.children.forEach((m,i)=>{
  const phase=t*(strong?.81:1.19)+i*2.094, radius=strong?1.42:.59;
  m.renderOrder=a.rig.meshes[0].renderOrder-3;
  m.position.set(radius*Math.cos(phase),.89+.22*Math.sin(phase),.2*Math.sin(phase));
  const h=strong?.43:.15;
  m.scale.set(h*1.5,h,1);m.rotation.z=.21*Math.sin(phase);
  m.material.opacity=strong?.96:.62;
 });
}
function castOne(c){
 stagePlay(c,'genesis:assemble');const p=point(c);if(!p)return;
 for(let i=0;i<6;i++)cue(c,i*.07,()=>{
  const q=at(p,1.45*Math.cos(i*1.047),.61*Math.sin(i*1.047),.35);
  lattice(q,.51,.85);beam(q,p,i%2?gold:blue,.043,.43);
 });
 hoop(at(p,0,-.71),gold,1.46,.94,true);
}
function castTwo(c){
 stagePlay(c,'genesis:throw');const p=point(c);if(!p)return;
 lattice(at(p,.62,.48),.84,.77);hoop(p,blue,1.3,.66);
 if(hasBuff(c,'stUlt'))for(let i=0;i<3;i++)cue(c,i*.1,()=>lattice(at(p,-.84+i*.8,.88),.42,.61));
}
function collapse(c,p,large,hurt){
 const n=large?3:1;
 for(let i=0;i<n;i++)cue(c,.095*i,()=>{
  const from=at(p,-1.84+i*1.25,3.1+i*.6,-.38);
  if(art)sprite(art.stblock,from,large?2.9:2.22,.62,(k,m)=>{
   m.position.lerpVectors(from,p,ease(k*1.54));m.material.rotation=.39-k*1.25;
  },1.5);
  beam(from,p,i%2?blue:gold,.16,.51);
  cue(c,.38,()=>{
   if(i===n-1)pulse(p,gold,hurt,large?2:1.42);
   hoop(at(p,0,-.46),gold,large?1.68:1.12,.59,true);
   for(let j=0;j<6;j++)mesh(new THREE.DodecahedronGeometry(.16+j*.025),j%2?gold:blue,.64,(k,m)=>{
    const t=j*2.4;m.position.copy(at(p,Math.cos(t)*k*2.6,2.1*k-2.7*k*k,Math.sin(t)*k));
    m.rotation.set(j+k*6,k*4,k);
   });
  });
 });
}
function finale(c){
 preload();stagePlay(c,'genesis:rise');
 if(!art){castOne(c);return;}
 const root=new THREE.Group();
 function add(map,z){const m=plane(map,12300+z);root.add(m);return m;}
 const bg=add(art.stworld,0),hero=add(art.stlord,6),flash=add(null,10);
 const core=add(T3.glowTex,4);core.material.color.set(blue);
 const blocks=Array.from({length:11},()=>add(art.stblock,2));
 const ring=add(cfTex('genesisDial',512,512,g=>{
  g.translate(256,256);g.strokeStyle=gold;g.fillStyle=gold;
  for(const r of [147,171,200,224]){
   g.lineWidth=r===200?4:1.5;g.beginPath();g.arc(0,0,r,0,7);g.stroke();
  }
  for(let i=0;i<48;i++){g.rotate(Math.PI/24);g.fillRect(-2,-224,4,i%4===0?19:8);}
 }),5);
 cfFx(root,end,k=>{
  const s=k*end,e=(t,d)=>ease((s-t)/d),cam=T3.cam,w=cam.aspect,span=Math.min(w,1.9);
  const a=e(0,.23)*(1-e(4.32,.59));
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  function show(m,x,y,h,o=1,angle=0){
   const img=m.material.map?.image;m.position.set(x*span,y,0);
   m.scale.set(h*(img?img.width/img.height:1),h,1);m.rotation.z=angle;
   m.material.opacity=o*a;m.visible=m.material.opacity>.001;
  }
  const pan=e(.88,.68),build=e(1.38,1.32),ignite=e(3.37,.55);
  show(bg,-.045*pan,0,Math.max(1,w/1.77)*(1.18-.05*pan+.14*ignite));
  show(hero,-.01-.28*pan,-.15,Math.min(1.36,w*1.03)-.27*pan,1-.26*build,.02*pan);
  show(core,.19,.035,.19+.42*build,.47*e(1.14,.55));
  show(ring,.19,.035,(.52+.48*build)*Math.min(1,w),e(.97,.68),s*.51);
  blocks.forEach((m,i)=>{
   const turn=i*2.4+s*(.28+.42*ignite),pull=e(1.17+i*.095,.96);
   const radius=(.63-.38*pull)+.31*ignite;
   show(m,.19+Math.cos(turn)*radius/span,.04+Math.sin(turn)*radius*.77,
    (.12+i%3*.041)*(1+.55*ignite),e(.9+i*.11,.37),turn*.59);
  });
  show(flash,0,0,1,.48*e(3.82,.1)*(1-e(strike,.41)));flash.scale.x=w;
 },12299);
 cue(c,strike,()=>{const p=point(c);if(p){hoop(p,gold,2.15,.77);cfBurst(p,blue,21,2.82,.15);}});
}
CHARFX.stone={
 ...base,frame,
 get stageOnly(){return active()||base.stageOnly;},
 get ultWait(){return active()&&art&&vfxOn()?strike*1000:base.ultWait;},
 get ultRecovery(){return active()&&art&&vfxOn()?(end-strike)*1000:base.ultRecovery;},
 cast:{...base.cast,stS1:c=>active()?castOne(c):base.cast.stS1(c),
  stS2:c=>active()?castTwo(c):base.cast.stS2(c),stUlt:c=>active()?finale(c):base.cast.stUlt(c)},
 hit(c,t,opt,hurt){
  if(!active())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p||!opt.quake)return false;
  if(opt.label!=='替代工程'&&cfOnce('genesisCounter',180/timeScale()))stagePlay(c,'genesis:counter');
  collapse(c,p,hasBuff(c,'stUlt'),hurt);return true;
 },
 finish(c,t){
  if(!active())return base.finish(c,t);
  const p=point(t);if(!p)return false;
  collapse(c,p,true,()=>stagePlay(t,'crit'));return true;
 }
};
})();
