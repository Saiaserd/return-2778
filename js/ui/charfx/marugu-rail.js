'use strict';
(()=>{
const base=CHARFX.marugu, key='marugu_rail', wears=()=>skinOf('marugu')===key;
const {at,point,sat,cue,sprite,texture,motion,path,hoop,pulse,scatter}=Choreo;
const amber='#ffc46b', blue='#7fe7ff', impact=2.51, end=3.16;
const ease=x=>{const k=sat(x);return k*k*(3-2*k);};
// 正面立繪中的槍口與彈巢，相對持槍手腕的像素偏移。
const muzzleOffset=[153,350], chamberOffset=[25,170];
let art,loading=false;
function preload(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');script.src='assets/bg/marugu-rail.js';
 script.onload=async()=>{
  try{
   art=Object.fromEntries(await Promise.all(Object.entries(MARUGU_RAIL_ART).map(async ([name,url])=>[name,rigTex(await rigImg(url))])));
  }catch(error){console.warn('零點末班車素材載入失敗',error);}
 };
 document.head.appendChild(script);
}
T3.hooks.push(()=>{if(wears())preload();});
motion('rail:quick',.46,[[.24,{armLL:-.23,spine:-.04}],[.46,{armLL:-.32,handL:.06,glow:.54}],[.59,{armLL:-.11,head:.053}]]);
motion('rail:fire',.67,[[.19,{armLL:-.18,head:-.075,spine:-.055}],[.43,{armLL:-.42,armUL:-.12,spine:-.08,glow:.5}],[.61,{armLL:-.18,handL:.14,x:-.048}]]);
motion('rail:load',.82,[[.24,{armLL:-.31,armLR:.15,head:-.14}],[.46,{armLL:-.22,armLR:.24,handL:-.14}],[.69,{armLL:-.11,armLR:.14,head:.066}]]);
motion('rail:final',end,[[.44,{head:-.06,armLL:-.14}],[.75,{armLL:-.36,glow:.61}],[.82,{armLL:-.15,x:-.07,glow:.9}]]);
function weaponPoint(c,offset){
 const hand=actorOf(c)?.rig?.bones.handL;
 if(!hand)return point(c,.76);
 return hand.localToWorld(new THREE.Vector3(offset[0]/1536,offset[1]/1536,.045));
}
function cartridge(){
 return texture('railRound',g=>{
  const metal=g.createLinearGradient(-41,0,41,0);
  metal.addColorStop(0,'#75412b');metal.addColorStop(.46,'#fff1b4');metal.addColorStop(1,'#b97933');
  g.fillStyle=metal;g.fill(new Path2D('M-40 89V-25Q-29 -78 0 -116Q29 -78 40 -25V89Z'));
  g.fillStyle='#e7fffb';g.fillRect(-40,-11,80,18);g.fillStyle='#52adbc';g.fillRect(-44,94,88,20);
 });
}
function signal(green){
 return texture('railSignal'+green,g=>{
  g.fillStyle='#12212a';g.strokeStyle='#9f8366';g.lineWidth=5;
  g.beginPath();g.roundRect(-63,-110,126,221,34);g.fill();g.stroke();
  [false,true].forEach((isGreen,i)=>{
   g.fillStyle=green===isGreen?(green?'#a1ffd5':'#ff684d'):'#304747';
   g.shadowBlur=green===isGreen?20:0;g.shadowColor=g.fillStyle;
   g.beginPath();g.arc(0,88*i-44,30,0,7);g.fill();
  });
 });
}
function stamp(color){
 return texture('railStamp'+color,g=>{
  g.strokeStyle=color;g.fillStyle='#0c1a2bcf';g.lineWidth=4;
  g.beginPath();g.arc(0,0,106,0,Math.PI*2);g.fill();g.stroke();
  for(let i=0;i<12;i++){
   g.rotate(Math.PI/6);g.fillStyle=color;
   g.fillRect(-2,-100,4,i%3===0?21:10);
  }
  g.lineWidth=5;g.beginPath();g.arc(0,0,58,0,Math.PI*2);g.stroke();
  g.moveTo(-25,-36);g.lineTo(-25,36);g.moveTo(25,-36);g.lineTo(25,36);
  for(const y of [-25,0,25]){g.moveTo(-38,y);g.lineTo(38,y);}
  g.stroke();
 });
}
function splashTexture(){
 return texture('railWaterCrescent',g=>{
  const fill=g.createLinearGradient(-103,50,79,-100);
  fill.addColorStop(0,'#087ce600');fill.addColorStop(.42,'#18a9ffb0');fill.addColorStop(1,'#e6ffff');
  const crest=new Path2D('M-114 91Q-62 92 -39 45Q-27 15 -38 -18Q6 -8 10 -53Q19 -104 69 -111Q50 -72 83 -75Q62 -48 86 -34Q45 -26 49 3Q36 72 -114 91Z');
  g.fillStyle=fill;g.fill(crest);g.strokeStyle='#c3f8ff';g.lineWidth=3;g.stroke(crest);
  g.fillStyle='#d8ffff';
  for(const [x,y,r] of [[28,-83,4],[90,-90,5],[100,-65,3],[-31,-55,5],[-63,8,4],[108,-26,4]]){
   g.beginPath();g.ellipse(x,y,r,r*2,.37,0,7);g.fill();
  }
 });
}
function reload(c){
 stagePlay(c,'rail:load');
 const belt=point(c,.53);if(!belt)return;
 const badge=at(belt,.45,.73,.58);
 sprite(stamp(amber),badge,1.03,.76,(k,m)=>{
  m.material.rotation=-.27+k*.4;
  m.scale.setScalar(.78+.33*ease(k*4));
 });
 const ground=stagePoint(c,0);
 if(ground){hoop(at(ground,0,.035),amber,.92,.74,true);hoop(at(ground,0,.04),blue,1.22,.69,true);}
 for(let i=0;i<2;i++)cue(c,.11+i*.18,()=>{
  const start=at(belt,i?.76:-.58,.29,.51);
  sprite(cartridge(),start,.73,.43,(k,m)=>{
   const cylinder=weaponPoint(c,chamberOffset);if(!cylinder)return;
   m.position.lerpVectors(start,cylinder,ease(k));
   m.position.y+=.86*Math.sin(k*Math.PI);m.position.z+=.3*Math.sin(k*Math.PI);
   m.material.rotation=(i?1:-1)*2.7*k;
  },.48);
  cue(c,.3,()=>{
   const cylinder=weaponPoint(c,chamberOffset);if(!cylinder)return;
   cfFlash(cylinder,amber,1.12,.22);
   cfBurst(cylinder,amber,9,1.35,.092);
  });
 });
}
function frame(actor,unit,dt){
 if(actor.rk!==key){base.frame(actor,unit,dt);return;}
 const {anim,rig}=actor,t=anim.t;
 if(!anim.act&&!anim.dead){
  rig.bones.head.rotation.z+=.057*Math.sin(t*1.4);
  rig.bones.armLL.rotation.z+=.039*Math.sin(t*1.4-.5);
  rig.bones.skirt.rotation.z+=.046*Math.cos(t*1.4);
 }
 cfOrbit(actor,dt,unit.alive?Math.min(6,unit.bullets||0):0,6,()=>
  new THREE.Sprite(new THREE.SpriteMaterial({map:cartridge(),depthWrite:false,transparent:true})),
  {r:.74,y:.76,speed:.91,scale:.19});
 if(actor.orbit)for(const [i,m] of actor.orbit.entries())m.userData.ax=.44+.15*Math.cos(2*t+i);
}
function shoot(c,target,opt,hurt){
 if(!wears())return base.hit(c,target,opt,hurt);
 const p=point(target);if(!p)return false;
 if(opt.ult){pulse(p,blue,hurt,1.25);hoop(at(p,0,-.6),blue,1.04,.44,true);return true;}
 const auto=opt.label?.startsWith('先發制人');
 if(!auto&&opt.skey!=='mS1')return false;
 const a=point(c,.69);if(!a)return false;
 if(auto){
  stagePlay(c,'rail:quick');
  const q=at(a,.46,.95,.58);
  sprite(signal(false),q,.89,.19);
  cue(c,.145,()=>{
   sprite(signal(true),q,.89,.47);
   hoop(at(q,0,-.04), '#8affce',.54,.39);
  });
 }
 const double=opt.label==='彈夾 2 發',victim=actorOf(target),delay=auto?.19:.015;
 for(let i=0;i<(double?2:1);i++)cue(c,delay+i*.16,()=>{
  if(actorOf(target)!==victim)return;
  const start=weaponPoint(c,muzzleOffset);if(!start)return;
  const end=at(p,0,i*.16,.14);
  const middle=start.clone().lerp(end,.5);
  path([start,middle,end],'#178bfb',auto?.087:.117,.39,.36,5505);
  path([start,middle,end],blue,.055,.36,.36,5506);
  path([start,middle,end],'#fff4d6',.029,.31,.36,5510);
  path([start,at(middle,0,.24,.19),end],blue,.024,.43,.42,5511);
  cfFlash(start,amber,1.31,.21);
  cfBurst(start,amber,10,1.46,.112);
  cue(c,.129,()=>{
   if(actorOf(target)!==victim)return;
   pulse(end,blue,i===0?hurt:()=>{},1.19);
   for(const side of [-1,1])sprite(splashTexture(),end,1.52,.54,(k,m)=>{
    m.position.x+=side*(.16+ease(k)*.57);m.position.y+=.5*ease(k)-.2;
    m.scale.x=side*(.72+.86*ease(k*2));m.scale.y=.76+.97*ease(k*2);
    m.material.rotation=side*(.31+.44*k);
   });
   scatter(splashTexture(),end,6,.22,.55,1.38);
   const ground=stagePoint(target,0);
   if(ground)hoop(at(ground,0,.045),blue,1.15,.59,true);
  });
 });
 return true;
}
function finale(c){
 preload();
 const target=T();
 if(!art||!target){base.cast.mUlt(c);return;}
 stagePlay(c,'rail:final');
 const root=new THREE.Group(),started=performance.now(),speed=timeScale();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layer(map,order,col='white'){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
   map,color:col,transparent:true,depthTest:false,depthWrite:false,fog:false,side:THREE.DoubleSide
  }));
  m.frustumCulled=false;m.renderOrder=12800+order;root.add(m);return m;
 }
 const bg=layer(art.railscene,0),portrait=layer(art.railaim,2);
 const cars=[layer(art.railtrain,1),layer(art.railtrain,1)];
 const targetMap=actorOf(target)?.rig?.meshes.find(m=>!m.userData.layer)?.material.map;
 const victim=layer(targetMap||T3.glowTex,3);
 const tint=layer(T3.glowTex,3,amber),beam=layer(T3.glowTex,7,blue);
 const ring=layer(T3.ringTex,8,blue),glint=layer(T3.glowTex,8,'#e6fcff'),flash=layer(null,9,'#d5eeff');
 const droplets=Array.from({length:25},()=>layer(T3.glowTex,8,'#b7f5ff'));
 const ui=['game','huds','banner','fx'].map(id=>$(id)?.animate([
  {opacity:1},{opacity:.06,offset:.12},{opacity:.06,offset:.78},{opacity:1}
 ],end*1000/speed));
 const rainGeo=new THREE.BufferGeometry(),rainPos=new THREE.BufferAttribute(new Float32Array(100*6),3);
 rainGeo.setAttribute('position',rainPos);
 const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({
  color:'#90d6ff',transparent:true,depthTest:false,depthWrite:false
 }));
 rain.renderOrder=12806;rain.frustumCulled=false;root.add(rain);
 cfFx(root,end,k=>{
  const sec=Math.max(k*end,(performance.now()-started)*speed/1000);
  const e=(x,d)=>ease((sec-x)/d),alpha=e(0,.21)*(1-e(2.75,.4));
  const cam=T3.cam,w=cam.aspect,span=Math.min(w,1.84),fit=Math.min(1,w/1.22);
  const unit=4*Math.tan(cam.fov*Math.PI/360);
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(unit);
  function show(m,x,y,h,opacity=1,rot=0){
   const img=m.material.map?.image;
   m.position.set(x*span,y,0);m.scale.set(h*(img?img.width/img.height:1),h,1);
   m.rotation.z=rot;m.material.opacity=alpha*opacity;m.visible=m.material.opacity>.001;
  }
  const opening=e(.42,.56),track=e(1.7,.66),travel=e(2.24,.27),splash=e(impact,.36);
  show(bg,reduced?0:-.07*travel,0,Math.max(1,w/1.77)*(1.12+.1*travel));
  show(portrait,-.195-.21*travel,-.076,(1.1-.17*opening)*fit,1-travel,.016);
  show(victim,.25-.049*travel,-.247+.065*splash,.265*fit,e(1.85,.39),-.29*splash);
  const carMotion=sat((sec-.39)/1.85);
  cars.forEach((car,i)=>show(car,1.33-3.1*carMotion+i*.53,-.042,.32,e(.39,.26)));
  const windowLight=(.5+.5*Math.cos(sec*27))**3;
  show(tint,-.18,-.05,.81,.37*windowLight*e(.29,.28)*(1-track));
  const muzzleX=-.195*span+.661*.93*fit,muzzleY=-.076+.052*.93*fit;
  const targetX=.201*span,targetY=-.247;
  const dx=targetX-muzzleX,dy=targetY-muzzleY;
  show(beam,(muzzleX+dx*travel*.5)/span,muzzleY+dy*travel*.5,.036,
   .98*e(2.24,.075)*(1-e(impact,.15)),Math.atan2(dy,dx));
  beam.scale.x=Math.hypot(dx,dy)*travel;
  show(glint,muzzleX/span,muzzleY,.32,.92*e(2.23,.05)*(1-e(2.32,.12)));
  show(ring,.201,-.199,.28+.77*splash,e(impact,.075)*(1-splash));ring.scale.y*=.33;
  droplets.forEach((m,i)=>{
   const t=Math.max(0,sec-impact),angle=i*2.4;
   show(m,.201+Math.cos(angle)*t*.7,-.19+t*(.29+.73*Math.sin(angle)**2)-.71*t*t,
    .022+.01*(i%4),e(impact,.045)*(1-e(2.78,.29)));
   m.scale.y*=2.25;
  });
  show(flash,0,0,1,(reduced?.16:.47)*e(2.44,.07)*(1-e(impact,.14)));flash.scale.x=w;
  for(let i=0;i<100;i++){
   const y=((i*.217-(reduced?0:sec*.9))%1+1)%1-.5;
   const x=((i*.618)%1-.5)*w+y*.21;
   rainPos.setXYZ(i*2,x,y,0);rainPos.setXYZ(i*2+1,x+.024,y+.075+(i%4)*.008,0);
  }
  rainPos.needsUpdate=true;rain.material.opacity=.3*alpha;
 },12799);
 setTimeout(()=>{
  ui.forEach(a=>a?.cancel());root.traverse(o=>o.material?.dispose());
 },end*1000/speed+85);
}
const cast={mS1:c=>stagePlay(c,'rail:fire'),mS2:reload,mUlt:finale};
CHARFX.marugu={
 ...base,frame,hit:shoot,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wears()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return wears()&&vfxOn()&&art?impact*1000:base.ultWait;},
 get ultRecovery(){return wears()&&vfxOn()&&art?(end-impact)*1000:480;}
};
})();
