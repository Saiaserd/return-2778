'use strict';
// 泰普荷・鳳舞千燈
(()=>{
const base=CHARFX.tephe,key='tephe_phoenix',wear=()=>skinOf('tephe')===key;
const {at,sat,tau,point,team,cue,sprite,path,arc,hoop,cut,glow,texture,scatter,pulse,motion}=Choreo;
const fire='#ff602a',gold='#ffd678',jade='#37e4cd',strike=3.92,duration=5.08;
const ease=x=>{const f=sat(x);return f*f*(3-2*f);};
let art,loading=false;
function preload(){
 if(loading||art)return;
 loading=true;
 const s=document.createElement('script');s.src='assets/bg/tephe-phoenix.js';
 s.onerror=()=>{loading=false;};
 s.onload=async()=>{
  const maps={};
  try{
   await Promise.all(Object.entries(TP_PHOENIX_ART).map(async([id,url])=>{
    maps[id]=rigTex(await rigImg(url));
   }));
   const bird=maps.tpfire.image;
   // 翼根沿肩部羽毛交疊，避開尾翎和鳳冠。
   const edges=['M0 0H523L638 298L721 356L667 480L526 570H0Z',
    'M1536 0H1060L936 296L851 354L895 457L1059 578H1536Z'];
   maps.wings=edges.map((d,i)=>cfTex('tpWing'+i,768,584,g=>{
    g.translate(-768*i,0);g.clip(new Path2D(d));g.drawImage(bird,0,0);
   }));
   maps.body=cfTex('tpBody',1536,1024,g=>{
    g.drawImage(bird,0,0);g.globalCompositeOperation='destination-out';
    for(const [i,d] of edges.entries()){
     g.save();g.translate(i?66:-66,0);g.fill(new Path2D(d));g.restore();
    }
   });
   maps.plume=cfTex('tpPlume',360,356,g=>{
    g.clip(new Path2D('M8 319Q69 95 317 19Q315 264 8 319'));g.drawImage(bird,-1044,-85);
   });
   maps.tpfire.dispose();   // 只用切好的
   art=maps;
  }catch(e){console.warn('鳳舞千燈素材載入失敗',e);}
 };
 document.head.appendChild(s);
}
T3.hooks.push(()=>{if(!loading&&wear())preload();});
function plane(map,order,geo=new THREE.PlaneGeometry(1,1)){
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,
  transparent:true,depthWrite:false,depthTest:false,fog:false}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
// 以身高為單位。肩關節控制抬翼，腕關節帶動外翼，翼尖略晚收攏。
function phoenix(parent,order,onlyWings=false){
 const root=new THREE.Object3D();parent.add(root);
 const body=onlyWings?null:plane(art.body,order+1);
 if(body){body.scale.x=1.5;root.add(body);}
 const arms=art.wings.map((map,i)=>{
  const side=i?1:-1,pivot=new THREE.Object3D();
  pivot.position.set(side*.097,.111,0);root.add(pivot);
  const geometry=new THREE.PlaneGeometry(.75,584/1024,28,1);
  const m=plane(map,order,geometry);
  m.position.set(side*(.375-.097),.389-292/1024,0);
  pivot.add(m);
  return {m,side,pivot,rest:geometry.attributes.position.array.slice()};
 });
 function flap(t,fold,alpha){
  if(body)body.material.opacity=alpha;
  for(const {m,side,pivot,rest} of arms){
   m.material.opacity=alpha;
   pivot.rotation.z=side*(.19*Math.sin(t)-.78*fold);
   pivot.rotation.y=side*(.09*Math.cos(t)+.54*fold);
   const pos=m.geometry.attributes.position;
   const bend=.28*Math.sin(t-.89)-.47*fold;
   for(let i=0;i<pos.count;i++){
    const x=rest[3*i],y=rest[3*i+1],r=x*side-.029;
    if(r<=0)continue;
    const angle=bend*ease(r/.225),a=y-.085;
    pos.setXYZ(i,side*(.029+r*Math.cos(angle)-a*Math.sin(angle)),.085+r*Math.sin(angle)+a*Math.cos(angle),-.28*r*fold);
   }
   pos.needsUpdate=true;
  }
 }
 return {root,flap};
}
motion('phoenix:fan',.81,[[.18,{armUL:.135,head:.08,x:-.052,skirt:.11}],
 [.39,{x:.16,armLL:-.42,armUL:-.17,spine:-.12,handL:-.24,glow:.7}],
 [.62,{x:.07,armLL:-.18,head:-.09,skirt:-.115}],[.83,{sy:.96}]]);
motion('phoenix:leap',1.01,[[.15,{sy:.92,skirt:-.09}],[.43,{y:.27,spine:.1,armLL:.12}],
 [.72,{y:.14,armUR:-.17,skirt:.12}],[.87,{sy:.95}]]);
motion('phoenix:rise',duration,[[.08,{head:.1,handL:.19}],[.28,{y:.18,skirt:.12}],
 [.76,{y:.27,armUL:.18}],[.85,{y:.11,spine:-.13,armLL:-.22}],[.94,{sy:.94,glow:.45}]]);
function frame(a,u,dt){
 if(a.rk!==key)return base.frame?.(a,u,dt);
 preload();
 const t=a.anim.t,act=a.anim.act,kind=act?.kind,k=act?sat(act.t/act.def.dur):0;
 if(!act){
  const b=a.rig.bones;
  b.handL.rotation.z+=.135*Math.sin(2.4*t);
  b.armLL.rotation.z+=.083*Math.sin(2.4*t-.5);
  b.armUR.rotation.z+=.052*Math.cos(2*t);b.head.rotation.z+=.04*Math.sin(2*t);
  b.skirt.rotation.z+=.051*Math.sin(2*t-.8);
 }
 if(!art)return;
 const order=a.rig.meshes[0].renderOrder;
 const win=kind==='victory',air=win||kind==='phoenix:leap'&&k>.17&&k<.81;
 if(!a.flight){a.flight=plane(art.tpleap,order);a.group.add(a.flight);}
 const m=a.flight;
 m.visible=!a.anim.dead&&air;a.rig.mesh.visible=!m.visible;
 if(m.visible){
  const jump=win?.61+.09*Math.sin(2*t):Math.sin(k*Math.PI);
  m.renderOrder=order;m.position.set(-.1+.14*jump,.51+.24*jump,0);
  m.scale.setScalar(.89+.08*jump);m.rotation.z=win?.021*Math.sin(t):.39-.78*k;
 }
 if(u.hot&&!a.wings){
  a.wings=phoenix(a.group,order-2,true);a.fired=t;
  if(vfxOn()){const p=point(u);if(p)scatter(art.plume,p,13,.36,.94);}
 }
 if(a.wings){
  const {root,flap}=a.wings,spread=ease((t-a.fired)/.58);
  root.visible=!a.anim.dead;
  root.position.set(-.02,air?.59:.48,-.01);root.scale.setScalar((.34+.59*spread)*(win?1.21:1));
  root.children.forEach(b=>b.children[0].renderOrder=order-2);
  flap(t*3.3,(1-spread)*.74,spread*.9);
 }
}
function lotus(){
 return texture('tpLotus',g=>{
  g.translate(0,69);
  for(let i=-3;i<=3;i++){
   g.save();g.rotate(i*.426);g.strokeStyle=gold;g.lineWidth=4;
   const r=g.createLinearGradient(0,-135,0,0);r.addColorStop(0,'#fff7a4');r.addColorStop(.45,'#ff9428');r.addColorStop(1,'#c92124');
   g.fillStyle=r;const d=new Path2D('M0 0Q-44 -61 0 -130Q44 -61 0 0');
   g.fill(d);g.stroke(d);g.restore();
  }
 });
}
function fan(c){
 stagePlay(c,'phoenix:fan');const p=cfHand(c);
 if(!p)return;glow(p,gold,1.46,.37);
 for(let j=0;j<3;j++){
  const pts=Array.from({length:28},(_,i)=>{
   const a=1.59-i*.102,r=.96-j*.118;
   return at(p,r*Math.cos(a),r*Math.sin(a)-.53,.18);
  });
  path(pts,[gold,fire,jade][j],.032,.59,.62);
 }
}
function dance(c){
 stagePlay(c,'phoenix:leap');
 const p=point(c,.16);if(!p)return;
 for(let i=0;i<3;i++){
  const pts=Array.from({length:52},(_,j)=>{
   const f=j/51,t=i*tau/3+f*7.91;
   return at(p,1.16*Math.cos(t),2.64*f,.77*Math.sin(t));
  });
  path(pts,[gold,jade,fire][i],.045,.97,.69);
 }
 team((q,i)=>cue(c,.22+i*.081,()=>{
  sprite(lotus(),q,.96,.89,(k,m)=>{m.position.y+=k*1.49-.35;m.scale.setScalar(.38+Math.sin(Math.PI*k)*.82);});
  hoop(at(q,0,-.83),gold,.93,.61,true);
 }));
}
function hit(c,t,o,hurt){
 if(!wear())return base.hit(c,t,o,hurt);
 const p=point(t);if(!p)return false;
 if(o.ult){pulse(p,gold,hurt,1.45);return true;}
 if(o.skey!=='tpS1')return false;
 const a=cfHand(c);if(!a)return false;
 for(let i=-1;i<=1;i++){
  arc(a,p,i?fire:gold,i*.69,.034,.38);
  if(art)sprite(art.plume,a,.56,.35,(k,m)=>{
   m.position.lerpVectors(a,p,k);m.position.y+=i*.69*Math.sin(k*Math.PI);
   m.material.rotation=-.83+i*.39*Math.cos(k*Math.PI);
  });
 }
 cue(c,.24,()=>{
  cut(p,gold,-.89,1.21);if(c.hot)cut(p,fire,.89,1.13);
  pulse(p,fire,hurt,1.14);
 });
 return true;
}
// 黑夜的光明。燈火匯向扇尖，金鳳展翼後沿湖面俯衝，最後回到原戰場。
function festival(c){
 preload();stagePlay(c,'phoenix:rise');
 if(!art){base.cast.tpUlt(c);return;}
 const root=new THREE.Object3D(),start=performance.now(),speed=timeScale();
 function add(map,z){const m=plane(map,12000+z);root.add(m);return m;}
 const bg=add(art.tpnight,0),eyes=add(art.tpgaze,10),leap=add(art.tpleap,8);
 const bird=phoenix(root,12005),sun=add(T3.glowTex,3);
 sun.material.color.set(gold);sun.material.blending=THREE.AdditiveBlending;
 const lamp=cfTex('phoenixLamp',96,128,g=>{
  const r=g.createRadialGradient(48,88,2,48,76,49);
  r.addColorStop(0,'#fffed6');r.addColorStop(.45,'#ffcc4c');r.addColorStop(1,'#dc3214');
  g.fillStyle=r;g.strokeStyle='#ffe7a5';g.lineWidth=3;
  const d=new Path2D('M12 20Q48 4 84 20L73 100Q48 114 23 100Z');
  g.fill(d);g.stroke(d);g.fillStyle='#fff8ab';g.beginPath();g.ellipse(48,100,23,6,0,0,tau);g.fill();
 });
 const lights=Array.from({length:38},(_,i)=>add(lamp,i%5?2:9));
 const feathers=Array.from({length:32},()=>add(art.plume,11));
 const flash=add(null,12);flash.material.color.set('#fff6cf');
 const victims=E().map(u=>actorOf(u)?.rig?.meshes.find(m=>!m.userData.layer)?.material.map).filter(Boolean).map(tex=>add(tex,4));
 let landed=false;
 cfFx(root,duration,k=>{
  const s=Math.max(k*duration,(performance.now()-start)*speed/1000);
  const e=(x,d)=>ease((s-x)/d),alpha=e(0,.18)*(1-e(4.51,.55));
  const cam=T3.cam,w=cam.aspect,span=Math.min(w,1.84),fit=Math.min(1,w/1.42);
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  function show(m,x,y,h,o=1,angle=0){
   const img=m.material.map?.image;
   m.position.set(x*span,y,0);m.scale.set(h*(img?img.width/img.height:1),h,1);
   m.rotation.z=angle;m.material.opacity=alpha*o;m.visible=m.material.opacity>.001;
  }
  const open=e(.67,.47),turn=e(1.1,1.15),call=e(1.94,.67),spread=e(2.26,.75);
  const dive=e(3.18,.74),burst=e(strike,.51),returning=e(4.06,.58);
  show(bg,0,0,Math.max(1,w/1.77)*(1.16-.15*open+.14*dive));
  show(eyes,-.06+.055*open,-.042-.88*open,Math.max(1.16,w/1.47)*(1.12-.1*e(0,.73)),1-open);
  const jump=.72+.21*turn;
  show(leap,-.46+.39*open-.135*turn-.44*call,-.19+.18*open+.071*Math.sin(turn*Math.PI),jump*fit,open*(1-call),.24-.47*turn);
  const seedX=-.205+.39/Math.max(1.3,span)*fit;
  show(sun,seedX*(1-spread),.28-.31*spread,.24+.99*call,call*(1-dive));
  lights.forEach((m,i)=>{
   const f=(i*.61803)%1,flow=(.25+(i*.291)%1+s*(.098+i%4*.031))%1;
   const gather=e(1.63+.013*i,.58),fade=e(2.27+i*.006,.22);
   show(m,(f-.5)*(1-gather)+seedX*gather,(flow-.55)*(1-gather)+.28*gather,
    (.026+i%5*.014)*(1-.66*gather),(1-fade)*open,.21*Math.sin(3*s+i));
  });
  const size=(.06+.70*spread+.59*dive)*fit;
  bird.root.visible=s>2.1&&s<4.39;
  bird.root.scale.setScalar(size);
  bird.root.position.set(span*(seedX*(1-spread)-.106*spread+.27*dive),.29-.286*spread-.38*dive-.61*burst,0);
  bird.root.rotation.z=.062-.34*dive;
  bird.flap((s-2.56)*6.5,.96*(1-spread)+.72*dive,alpha*e(2.1,.24)*(1-burst));
  victims.forEach((m,i)=>{
   const f=(i-(victims.length-1)/2)/Math.max(victims.length,1);
   show(m,.265+.46*f,-.34+f*.09,.204*fit,e(2.88,.42)*(1-e(3.92,.13)));
  });
  feathers.forEach((m,i)=>{
   const a=i*2.4,dt=Math.max(0,s-strike),r=dt*(.54+i%6*.24);
   show(m,.2+r*Math.cos(a)/span,-.27+r*(.83+Math.sin(a))-.56*dt*dt,
    .037+.018*(i%5),e(strike,.09)*(1-returning*.5),a+dt*(i%2?6:-5));
  });
  if(s>4.03)show(leap,-.24+.13*returning,.055-.09*returning,.91*fit,returning,.17-.24*returning);
  show(flash,0,0,1,.68*e(3.85,.08)*(1-e(3.94,.29))+.31*e(2.19,.09)*(1-e(2.29,.18)));
  flash.scale.x=w;
  if(!landed&&s>=strike){
   landed=true;threeShake(.46);
   for(const u of E()){const p=point(u);if(p){cfBurst(p,fire,19,2.3,.2);hoop(p,gold,1.26,.62);}}
  }
 },11998);
}
const cast={tpS1:fan,tpS2:dance,tpUlt:festival};
CHARFX.tephe={
 ...base,frame,hit,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wear()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return wear()&&art&&vfxOn()?strike*1000:base.ultWait;},
 get ultRecovery(){return wear()&&art&&vfxOn()?(duration-strike)*1000:base.ultRecovery;}
};
})();
