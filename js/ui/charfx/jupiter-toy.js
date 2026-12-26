'use strict';
(()=>{
if(typeof THREE==='undefined')return;
const base=CHARFX.jupiter,key='jupiter_toy',wear=()=>skinOf('jupiter')===key;
const {motion,point,at,cue,hoop,sat,cut,glow}=Choreo;
const ruby='#ca1436',gold='#ffbd55',ink='#231731',cream='#fff1c8';
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
let room,requested=false;
function preload(){
 if(requested)return;
 requested=true;
 const script=document.createElement('script');
 script.src='assets/bg/jupiter-toy.js';
 script.onload=()=>rigImg(JP_TOY_ROOM).then(img=>{room=rigTex(img);});
 document.head.append(script);
}
T3.hooks.push(()=>{if(wear())preload();});
motion('toy:command',.88,[
 [.21,{head:-.11,armLL:.38,handL:.36,legLL:.12}],
 [.4,{x:.08,spine:-.07,armLL:-.46,handL:-.37,skirt:.13,glow:.51}],
 [.64,{x:.05,armLL:-.25,head:.06,handL:.14}]
]);
motion('toy:wind',.92,[
 [.18,{head:-.13,armLR:.21,armLL:-.2,handL:-.29}],
 [.38,{x:-.04,head:.05,armLL:.29,handL:.42,legLL:.18}],
 [.55,{x:.095,armLL:-.28,handL:-.34,glow:.71,skirt:-.15}],
 [.8,{head:.08,armLL:.14}]
]);
motion('toy:open',4.21,[
 [.11,{head:-.17,armLL:-.21,handL:-.18,armLR:.12}],
 [.24,{x:.04,y:-.036,armLL:-.36,legLL:.16,spine:-.063}],
 [.35,{x:.08,y:.16,armUL:.21,armLL:.48,handL:.21,head:.13,legUR:-.14,legLL:.21,glow:.68}],
 [.51,{x:.14,y:.24,head:.087,armLL:.32,handL:-.18,legLL:.34,skirt:.13}],
 [.68,{x:.17,y:.17,armLL:-.21,handL:.26,head:-.14,legUL:.19,legLL:.17}],
 [.78,{x:.1,y:.27,armUL:.16,armLL:.39,handL:.28,head:.09,glow:.8,legLL:.3}],
 [.9,{y:.086,armLL:.17,head:.06,legLL:.13}]
]);
motion('toy:tug',.59,[[.23,{head:.08,y:.09,armLL:.27,handL:.3}],[.49,{x:.055,armLL:-.33,handL:-.42,head:-.12,glow:.8}],[.74,{armLL:-.12,skirt:.11}]]);
function part(parent,color,x,y,z,w,h,d,round=false){
 const geo=round?new THREE.CylinderGeometry(w/2,w/2,h,14):new THREE.BoxGeometry(w,h,d);
 const mat=new THREE.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.21,transparent:true,shininess:43});
 mat.color.convertSRGBToLinear();mat.emissive.convertSRGBToLinear();
 const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.renderOrder=4300;parent.add(m);return m;
}
function guard(){
 const body=new THREE.Group(),limbs=[];
 part(body,ruby,0,.59,0,.35,.43,.31,true);
 part(body,cream,0,.93,0,.32,.25,.3,true);
 part(body,ink,0,1.18,0,.38,.31,.31,true);
 for(const y of [.43,.76,1.06,1.34])part(body,gold,0,y,0,.39,.037,.32,true);
 for(let i=0;i<3;i++)part(body,gold,0,.52+i*.078,.18,.052,.045,.04);
 for(const side of [-1,1]){
  part(body,ink,side*.07,.95,.15,.036,.061,.024);
  for(const arm of [true,false]){
   const pivot=new THREE.Group();body.add(pivot);limbs.push(pivot);
   pivot.position.set(side*(arm?.236:.092),arm?.734:.39,0);
   part(pivot,arm?ruby:ink,0,-.15,0,.118,.32,.12,true);
   part(pivot,arm?gold:ink,0,-.32,.031,.135,.114,.18);
  }
 }
 return {body,limbs};
}
function march(c,target){
 const p=point(c,0);
 for(let i=0;i<3;i++){
  const {body,limbs}=guard();
  cfFx(body,1.03,k=>{
   const run=sat((k-.07*i)/.68);
   body.position.lerpVectors(p,target,ease(run));
   body.position.z+=.43+(i-1)*.59;
   body.position.y+=.15*Math.abs(Math.sin(run*14))+.56*ease((run-.74)/.26);
   body.rotation.y=1.06-run*.58;body.rotation.z=-.46*run;
   body.scale.setScalar(.88*ease(run*5)*(1-ease((run-.84)/.16)));
   limbs.forEach((l,j)=>l.rotation.x=(j===1||j===2?-1:1)*.88*Math.sin(run*14));
  },4300);
 }
}
function blocks(q,n){
 for(let i=0;i<n;i++){
  const group=new THREE.Group(),size=.29+i%3*.093;
  part(group,[ruby,ink,gold][i%3],0,0,0,size,size,size);
  part(group,cream,0,0,size*.51,size*.56,size*.56,.022).rotation.z=.785;
  cfFx(group,.81,k=>{
   const a=i*2.4;
   group.position.copy(at(q,Math.cos(a)*k*1.81,k*(1-k)*(3+i%4)+.14,Math.sin(a)*k+.42));
   group.rotation.set(i+4*k,k*5,3*k);group.scale.setScalar(1-ease((k-.54)/.46));
  },4300);
 }
}
function chest(c,p){
 const box=new THREE.Group(),lid=new THREE.Group();
 box.position.copy(at(p,1.39,0,.31));box.add(lid);lid.position.set(0,.91,-.55);
 part(box,ink,0,.1,0,1.88,.18,1.13);
 for(const s of [-1,1]){
  part(box,ruby,0,.54,.55*s,1.86,.81,.08);
  part(box,ruby,.91*s,.54,0,.09,.81,1.1);
  for(const x of [-.83,-.54,.54,.83])part(box,gold,x,.54,.61*s,.059,.89,.051);
 }
 for(const y of [.17,.94])part(box,gold,0,y,0,1.97,.073,1.24);
 part(box,ink,0,.985,0,1.86,.032,1.1);
 for(let i=0;i<7;i++){
  const x=(i-3)*.22;
  const cube=part(box,[gold,ruby,cream][i%3],x,.99,.17*Math.sin(i),.23,.21,.24);
  cube.rotation.z=.31*Math.cos(i);
  const stud=part(box,gold,x,.55,.61,.087,.087,.056);
  stud.rotation.z=Math.PI/4;
 }
 part(lid,ruby,0,.12,.56,1.97,.22,1.23);
 for(const x of [-.82,-.54,.54,.82])part(lid,gold,x,.14,.56,.064,.26,1.26);
 part(lid,gold,0,.035,1.19,.31,.33,.07).rotation.z=.785;
 part(lid,ink,0,.035,1.24,.12,.13,.04);
 cfFx(box,2.36,k=>{
  const t=k*2.36;
  lid.rotation.x=-1.86*ease((t-.98)/.54)+.12*Math.sin(t*19)*ease((t-1.48)/.13)*(1-ease((t-1.61)/.38));
  box.rotation.y=-.37+.39*ease(t/1.84);
  box.scale.setScalar(.91*ease(t/.53)*(1-ease((t-1.89)/.47)));
 },4250);
 cue(c,1.17,()=>{sfx('boilerLatch');glow(at(p,1.18,1.15,.87),gold,2.1,.54);});
}
function show(c){
 const actor=actorOf(c),p=point(c,0);if(!actor||!p)return;
 stagePlay(c,'toy:open');chest(c,p);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 cfFx(new THREE.Group(),4.21,k=>{
  if(reduced||T3.mode!=='battle'||actorOf(c)!==actor)return;
  const t=k*4.21,open=ease((t-.67)/1.19),pull=ease((t-1.85)/1.26);
  const target=at(p,.67+.58*open,1.22-.08*open,.3).lerp(new THREE.Vector3(0,1.15,0),pull);
  const eye=at(target,-.8*(1-open),.31+open*2.29,4.51-1.17*open+8.61*pull+2*Math.max(0,1.3-T3.cam.aspect));
  const weight=ease(t/.5)*(1-ease((t-3.36)/.84));
  T3.cam.position.lerp(eye,weight);
  T3.cam.lookAt(T3.camLook.clone().lerp(target,weight));
  T3.cam.rotateZ(.06*weight+Math.PI*2*ease((t-1.49)/1.09));
  T3.cam.updateMatrixWorld();
 });
 cue(c,1.58,()=>blocks(at(p,1.18,.91),11));
 cue(c,3.26,()=>{
  sfx('boilerLatch');threeShake(.21);
  E().forEach(e=>{const q=point(e,0);if(q)hoop(q,gold,1.07,.59,true);});
 });
}
function theatre(a){
 const stage=new THREE.Group();a.extra.add(stage);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,
  uniforms:{room:{value:room},opacity:{value:0},time:{value:0},aspect:{value:1}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D room;uniform float opacity,time,aspect;
  void main(){
   vec2 crop=vec2(min(1.,aspect/1.77),min(1.,1.77/aspect));
   vec2 uv=.5+(v-.5)*crop*.97+vec2(.012*sin(time*.43),.008*cos(time*.57));
   vec3 color=texture2D(room,uv).rgb;
   color+=vec3(.083,.029,.006)*(.5+.5*sin(time*2.+v.x*5.));
   gl_FragColor=vec4(color,opacity*(.78+.22*smoothstep(.04,.38,v.y)));
  }`
 });
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 wall.frustumCulled=false;wall.renderOrder=12;stage.add(wall);
 const lines=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({
  color:gold,transparent:true,depthWrite:false,depthTest:false
 }));
 lines.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6*3*16),3));
 lines.frustumCulled=false;lines.renderOrder=3890;stage.add(lines);
 const soldiers=[guard(),guard()];
 soldiers.forEach(g=>{g.body.children.forEach(m=>m.renderOrder=120);stage.add(g.body);});
 return {wall,lines,stage,soldiers,fade:0};
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 const c=jpOn()||u,t=a.anim.t,act=a.anim.act,b=a.rig.bones;
 if(!act&&!a.anim.dead){
  const lean=Math.sin(t*1.7),pet=Math.pow((1+Math.cos(t*1.28))/2,6);
  b.head.rotation.z+=.052*lean+.127*pet;
  b.armLR.rotation.z+=.092*pet;
  b.armLL.rotation.z+=.077*lean-.18*pet;
  b.handL.rotation.z+=.17*Math.sin(t*1.7-.7);
  b.skirt.rotation.z+=.064*Math.sin(t*1.7-.95);
  if(c.jpN)a.rig.mesh.position.y+=.067+.034*lean;
 }
 const on=c.alive&&vfxOn()&&(c.jpN||act?.kind==='toy:open'&&act.t>1.65);
 if(!a.toys&&!on)return;
 const f=a.toys||(a.toys=theatre(a)),v=f.wall.material.uniforms;
 f.fade=sat(f.fade+(on?1:-1)*dt*timeScale()*2);
 f.stage.visible=f.fade>0;
 if(!f.stage.visible)return;
 f.stage.position.copy(a.extra.position).multiplyScalar(-1);
 f.wall.visible=!!room;
 v.room.value=room;v.time.value=t;v.opacity.value=f.fade;v.aspect.value=T3.cam.aspect;
 const positions=f.lines.geometry.attributes.position;
 let count=0;
 for(const enemy of E()){
  const target=actorOf(enemy);if(!target)continue;
  const q=target.group.position;
  const high=target.scale*.68;
  for(const side of [-1,0,1]){
   if(count+2>positions.count)break;
   const dx=side*target.scale*.17;
   positions.setXYZ(count++,q.x+dx,q.y+high-.11*Math.abs(side),q.z+.12);
   positions.setXYZ(count++,q.x+dx*1.7+.21*Math.sin(t*2+side),q.y+high+9*ease(f.fade),q.z+.08);
  }
 }
 positions.needsUpdate=true;f.lines.geometry.setDrawRange(0,count);
 f.lines.material.opacity=f.fade*(.54+.15*Math.sin(t*3));
 f.soldiers.forEach(({body,limbs},i)=>{
  const side=i?1:-1;
  body.position.set(side*6.79,.05+.067*Math.abs(Math.cos(t*5)),-2.93);
  body.scale.setScalar(1.46*f.fade);body.rotation.y=-side*.42;
  limbs.forEach((m,j)=>m.rotation.x=(j===1||j===2?-1:1)*.47*Math.sin(t*5+i));
 });
}
function tug(c,e,{layers,sing,boost}){
 if(!wear())return base.rot(c,e,{layers,sing,boost});
 if(!vfxOn()||T3.mode!=='battle')return;
 const a=actorOf(c),target=actorOf(e),p=point(e,0);
 if(!a||!target||!p)return;
 if(!a.anim?.act)stagePlay(c,'toy:tug');
 const mark=target.toyMark={};
 cfFx(new THREE.Group(),.51,k=>{
  if(actorOf(e)!==target||target.anim?.dead||target.toyMark!==mark)return;
  const lift=ease(k/.44)*(1-ease((k-.52)/.25));
  target.group.position.y+=lift*(sing?.7:.23);
  if(target.rig)target.rig.mesh.rotation.z+=.18*lift;
 });
 cue(c,.38,()=>{
  blocks(p,Math.min(8,2+Math.ceil(layers/2)));
  hoop(p,sing?gold:ruby,.81+boost*.14,.4,true);
  if(sing&&cfOnce('toyImpact',170/timeScale())){sfx('boilerHammer');threeShake(.18);}
 });
}
function windup(c){
 stagePlay(c,'toy:wind');
 const hand=cfHand(c,'L'),p=point(T());if(!hand||!p)return;
 const jack=new THREE.Group();
 part(jack,ruby,0,0,0,.55,.52,.48);
 for(const side of [-1,1]){
  part(jack,ink,.12*side,.052,.25,.062,.088,.032);
  part(jack,gold,.15*side,.37,0,.118,.31,.13);
 }
 const spring=new THREE.Group();jack.add(spring);
 for(let i=0;i<6;i++){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.15,.022,5,18),new THREE.MeshBasicMaterial({color:gold,transparent:true}));
  ring.rotation.x=Math.PI/2;ring.position.y=-i*.113;spring.add(ring);
 }
 cfFx(jack,.83,k=>{
  const u=ease(k/.76);
  jack.position.lerpVectors(hand,p,u);jack.position.z+=.39;
  jack.position.y+=Math.abs(Math.sin(u*6.28))*(1.22-.65*u);
  spring.scale.y=.42+.82*Math.abs(Math.sin(u*6.28));
  jack.rotation.z=.32*Math.sin(u*10);jack.scale.setScalar(ease(k/.19)*(1-ease((k-.78)/.22)));
 },4250);
}
CHARFX.jupiter={
 ...base,frame,rot:tug,
 get ultWait(){return wear()&&vfxOn()?3260:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?950:base.ultRecovery;},
 cast:{
  jpS1(c){
   if(!wear())return base.cast.jpS1(c);
   stagePlay(c,'toy:command');const q=point(T(),0);if(q)march(c,q);
  },
  jpS2:c=>wear()?windup(c):base.cast.jpS2(c),
  jpUlt:c=>wear()?show(c):base.cast.jpUlt(c)
 },
 hit(c,t,opt,hurt){
  if(!wear())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p)return false;
  cue(c,opt.skey==='jpS1'?.43:.32,()=>{
   hurt();cut(p,gold,opt.skey==='jpS1'?-.46:.65,1.39,.31);
   cfBurst(p,ruby,9,1.9,.13);sfx('boilerLatch');
  });return true;
 }
};
})();

