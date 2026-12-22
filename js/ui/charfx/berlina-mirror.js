'use strict';
// 柏琳娜・鏡國的白夜。只在選用造型時讀取鏡框、王座和宮殿。
(()=>{
const {tau,sat,at,point,cue,mesh,sprite,glow,texture,team,arc,motion}=Choreo;
const base=CHARFX.berlina,key='berlina_mirror',wear=()=>skinOf('berlina')===key;
const jade='#6dffe2',pearl='#ecdaff',ease=x=>{const u=sat(x);return u*u*(3-2*u);};
let sheet,hall,loading=false;
function load(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');
 script.src='assets/bg/berlina-mirror.js';
 script.onload=()=>{
  const loader=new THREE.TextureLoader();
  loader.load(BL_MIRROR_ART[0],t=>{sheet=t.image;t.dispose();});
  loader.load(BL_MIRROR_ART[1],t=>{t.encoding=THREE.sRGBEncoding;hall=t;});
 };
 document.head.appendChild(script);
}
function throne(){
 return cfTex('blThrone',704,1254,g=>g.drawImage(sheet,0,0,704,1254,0,0,704,1254));
}
function imageOf(u){
 const r=(typeof u==='string'?T3.actors.get(u):actorOf(u))?.rig;
 return r?.meshes.find(m=>!m.userData.layer)?.material.map;
}
// 依照場上角色取像，身體和鏡中半身像採不同構圖。
function glass(u,mode='full'){
 const a=typeof u==='string'?T3.actors.get(u):actorOf(u),map=imageOf(u);
 if(!sheet)return map||T3.glowTex;
 const img=map?.image;
 return cfTex('blLookingGlass_'+(img?a.rk:'empty')+mode,550,1254,g=>{
  g.drawImage(sheet,704,0,550,1254,0,0,550,1254);
  g.save();g.beginPath();g.ellipse(275,606,201,410,0,0,tau);g.clip();
  g.translate(550,0);g.scale(-1,1);
  if(mode==='smile')g.drawImage(sheet,139,149,384,542,0,148,550,844);
  else if(mode==='queen'&&img)g.drawImage(img,258,0,505,757,0,179,550,873);
  else if(img){
   const scale=Math.min(548/img.width,791/img.height);
   g.drawImage(img,275-img.width*scale/2,593-img.height*scale*.5,img.width*scale,img.height*scale);
  }
  g.restore();
  if(mode==='broken'){
   g.strokeStyle='#edffff';g.shadowColor=jade;g.shadowBlur=9;
   for(let j=0;j<11;j++){
    let x=275,y=580;const angle=tau*j/11;
    g.beginPath();g.moveTo(x,y);
    for(let i=1;i<7;i++){
     x+=Math.cos(angle)*29+Math.sin(7*i+j)*18;y+=Math.sin(angle)*60;
     g.lineTo(x,y);
    }
    g.lineWidth=j%3?2:6;g.stroke();
   }
  }
 });
}
function plane(map,w,h,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,fog:false,side:THREE.DoubleSide}));
 m.frustumCulled=false;m.renderOrder=order;return m;
}
motion('mirror:touch',.81,[[.22,{head:-.09,armUR:.11,handR:.22}],[.48,{x:-.081,armUR:-.14,armLR:-.09,head:.11,glow:.81}],[.78,{armUR:-.052,skirt:.06}]]);
motion('mirror:fan',.86,[[.19,{spine:.065,head:.12}],[.44,{armUR:-.17,armLR:-.16,handR:-.18,y:.09,glow:.75}],[.77,{armUR:.08,skirt:-.11,head:-.08}]]);
motion('mirror:veil',3.32,[[.11,{armUR:-.18,handR:.17,head:.08}],[.21,{head:-.17,skirt:.13,glow:1}],[.77,{head:.12,armUR:.12,glow:.72}],[.92,{head:-.051}]]);
function idle(a){
 if(!sheet||!a.rig||!a.anim)return;
 if(!a.lookingGlass){
  const root=a.lookingGlass=new THREE.Object3D();
  a.group.add(root);
  for(const kind of ['queen','smile']){
   const m=plane(glass(a.unit||a.uid,kind),.367,.829,188+root.children.length);
   root.add(m);
  }
 }
 const root=a.lookingGlass,t=a.anim.t+a.anim.seed;
 root.visible=!a.anim.dead;
 const gesture=ease((Math.sin(t*1.32)-.13)*1.55);
 root.position.set(.325,1.056+.024*Math.sin(t*1.8),-.084);
 root.rotation.set(.06,-.22+.14*Math.sin(t),-.095+.09*gesture);
 const dark=a.anim.act?.kind==='mirror:veil';
 root.children[0].material.opacity=dark?0:.87;
 root.children[1].material.opacity=dark?0:gesture;
 if(!a.anim.act){
  const b=a.rig.bones;
  b.head.rotation.z=.055*Math.sin(t*1.32-.91);
  b.armUR.rotation.z=-.092*gesture;b.handR.rotation.z=.14*gesture;
  b.skirt.rotation.z=.047*Math.sin(t*1.32-.42);
 }
}
function petals(q,n,life){
 const petal=texture('blSwanPetal',g=>{
  const grad=g.createLinearGradient(-88,-52,80,62);
  grad.addColorStop(0,'#96ebd9');grad.addColorStop(.51,'white');grad.addColorStop(1,'#c4a3e6');
  g.fillStyle=grad;g.fill(new Path2D('M-97 47Q-47 -111 99 -48Q66 77 -97 47'));
 });
 for(let j=0;j<n;j++)sprite(petal,q,.12+.043*(j%4),life,(k,m)=>{
  const angle=j*2.4+k*2;
  m.position.x+=Math.cos(angle)*k*1.8;m.position.z+=Math.sin(angle)*k;
  m.position.y+=k*(1.72+Math.sin(j*12))-1.78*k*k;
  m.material.rotation=angle+k*3;m.scale.y*=.28+.72*Math.abs(Math.cos(11*k+j));
 });
}
function butterflies(p){
 const wing=texture('blBlackWing',g=>{
  const d=new Path2D('M-92 14Q-72 -110 102 -98Q111 -11 31 1Q111 104 -6 77L-72 112Z');
  g.fillStyle='#130d25';g.fill(d);g.strokeStyle='#8bf9f4';g.lineWidth=7;g.stroke(d);
  g.stroke(new Path2D('M-92 14L64 -66M-92 14L5 54'));
 });
 for(let i=0;i<3;i++)for(const side of [-1,1]){
  const m=mesh(new THREE.PlaneGeometry(.25,.28).translate(.1,0,0),'white',.76,(k,m)=>{
   m.position.copy(at(p,(i-1)*(.35+k*.6)+.17*Math.sin(7*k+i),-.61+k*2.24,.35));
   m.rotation.set(-.53,side*(.35+.91*Math.sin(23*k+i)),.23*Math.sin(i+k*7));
   m.scale.x=side;
  });
  m.material.map=wing;
 }
}
function shards(q,size=1){
 const n=T3.mobile?14:25;
 for(let i=0;i<n;i++){
  const ang=i*2.4,s=size*(.045+i%4*.022);
  const geo=new THREE.OctahedronGeometry(s);
  mesh(geo,[pearl,jade,'#65779f','#fafaff'][i%4],.72,(k,m)=>{
   const d=(1-(1-k)**3)*size*(.58+i%7*.24);
   m.position.copy(at(q,d*Math.cos(ang),d*Math.sin(ang)+k-1.91*k*k,.9*k*Math.sin(i)));
   m.rotation.set(i+7*k,6*k,ang+3*k);m.scale.set(.8,2.65,.18);
  },5900,.86);
 }
}
function defend(c,t){
 if(!wear()||!vfxOn())return;
 const p=point(t),q=point(c);if(!p||!q)return;
 sprite(glass(c,'queen'),at(p,.32,.22,.3),2.63,.67,(k,m)=>{
  if(k>.32)m.material.map=glass(c,'broken');
  m.position.x+=.12*Math.sin(k*Math.PI);m.material.rotation=-.12*k;
 },.44);
 cue(c,.21,()=>{shards(p,.55);arc(p,q,jade,.42,.018,.46);});
}

// 鏡面從戰場翻入宮殿。王座、敵人倒影和荊棘共用相機座標，保留直式畫面的安全範圍。
function court(c,t){
 const q=point(t);if(!q)return;
 const group=new THREE.Object3D(),life=3.42;
 const add=(map,w,h,order)=>{const m=plane(map,w,h,order);group.add(m);return m;};
 const bg=add(hall||T3.glowTex,2,1,12000);
 const queen=add(sheet?throne():imageOf(c),.51,.91,12005);
 const target=add(glass(t),.37,.84,12006);
 const double=add(glass(c,'smile'),.34,.77,12003);
 const thorn=texture('blThorn',g=>{
  const grad=g.createLinearGradient(-26,0,26,0);
  grad.addColorStop(0,'#b7f9df');grad.addColorStop(.27,'#2f1539');grad.addColorStop(.63,'#050419');grad.addColorStop(1,'#59d2b7');
  g.fillStyle=grad;g.strokeStyle='#a9efeb';g.lineWidth=2;
  const d=new Path2D('M-27 127L-15 51L-51 12L-11 28L-4 -43L-27 -81L-3 -59L0 -127L12 -21L44 -42L15 1L28 127Z');
  g.fill(d);g.stroke(d);
 });
 const spikes=Array.from({length:11},(_,i)=>add(thorn,.24,.8,12007+i));
 const cracks=add(glass(t,'broken'),.37,.84,12021);
 const broken=[];
 // 鏡片用同一個場景的 UV 切割，碎裂後能看見原本戰場。
 for(let i=0;i<22;i++){
  const a=i*tau/22,b=(i+1)*tau/22;
  const m=add(bg.material.map,1,1,12025);
  const g=m.geometry,xy=g.attributes.position,uv=g.attributes.uv;
  [[0,0],[Math.cos(a)*1.18,Math.sin(a)*.59],[Math.cos(b)*1.18,Math.sin(b)*.59]].forEach(([x,y],j)=>{
   xy.setXYZ(j,x,y,0);uv.setXY(j,sat(.5+x*.5),sat(.5+y));
  });
  g.setIndex([0,1,2]);broken.push(m);
 }
 cfFx(group,life,k=>{
  const s=k*life,cam=T3.cam,aspect=cam.aspect,unit=4*Math.tan(cam.fov*Math.PI/360);
  group.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  group.quaternion.copy(cam.quaternion);group.scale.setScalar(unit);
  const intro=ease(s/.44),pan=ease((s-1.28)/.82),breakup=ease((s-2.71)/.67);
  const horizontal=Math.min(aspect,1.85),fit=Math.min(1,aspect*1.36);
  const alpha=intro*(1-breakup);
  bg.scale.setScalar(Math.max(1,aspect/2)*(1.16-.12*intro+.08*pan));
  bg.rotation.z=Math.PI*(1-intro);bg.material.opacity=alpha*(1-ease((s-2.66)/.23));
  queen.position.set(horizontal*(.49-.49*intro-.25*pan),-.044,0);
  queen.scale.setScalar(fit*(1.24-.28*pan));queen.material.opacity=alpha;
  double.position.set(-.31*horizontal,.06,0);double.material.opacity=alpha*(1-pan);
  target.position.set(horizontal*(.68-.56*pan),.012,0);target.scale.setScalar(fit*(.7+.39*pan));
  target.material.opacity=alpha*pan;
  cracks.position.copy(target.position);cracks.scale.copy(target.scale);
  cracks.material.opacity=alpha*ease((s-2.42)/.2);
  spikes.forEach((m,i)=>{
   const a=i*2.4,reach=ease((s-1.96-i*.037)/.33);
   const dist=.76-.52*reach;
   m.position.set(target.position.x+dist*Math.sin(a),target.position.y-dist*Math.cos(a),0);
   m.rotation.z=a;m.scale.y=.7+.35*reach;m.material.opacity=alpha*reach;
  });
  broken.forEach((m,i)=>{
   const a=i*tau/22;
   m.visible=s>=2.7;m.material.opacity=(1-breakup)*.83;
   m.position.set(Math.cos(a)*breakup,Math.sin(a)*breakup,0);
   m.rotation.set(breakup*i*.27,breakup*3,breakup*Math.sin(i));
  });
 },11990);
}
const cast={
 blS1(c){
  stagePlay(c,'mirror:touch');
  const target=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0],p=point(target);if(!p)return;
  const q=at(p,-.95,.21,-.24);
  sprite(glass(target),q,2.78,.84,(k,m)=>m.material.rotation=.16*(1-k),.44,193);
  const map=imageOf(target);
  if(map)sprite(map,q,2.02,.79,(k,m)=>{
   m.position.lerpVectors(q,p,ease((k-.12)/.64));m.material.color.set(jade);m.material.opacity*=.68;
  },map.image.width/map.image.height);
  cue(c,.44,()=>{petals(p,10,.75);glow(p,jade,1.85,.61);});
 },
 blS2(c){
  stagePlay(c,'mirror:fan');team((p,i)=>cue(c,i*.058,()=>{
   butterflies(p);cue(c,.36,()=>{petals(p,9,.79);glow(p,pearl,1.56,.39);});
  }));
 },
 blUlt(c){
  stagePlay(c,'mirror:veil');
  const t=T();if(!t)return;
  const p=point(c);if(p)petals(p,15,1.09);
  court(c,t);
 }
};
const dispatch={};
for(const k of Object.keys(cast))dispatch[k]=c=>{
 if(!wear())return base.cast[k](c);
 load();cast[k](c);
};
CHARFX.berlina={
 ...base,cast:dispatch,transfer:defend,
 get ultWait(){return wear()&&vfxOn()?2720:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?740:base.ultRecovery;},
 hit(c,t,o,hurt){
  if(!wear())return base.hit(c,t,o,hurt);
  const q=point(t);if(!q)return false;
  if(o.label==='反射'){
   const p=point(c);if(!p)return false;
   sprite(glass(c,'broken'),p,2.3,.49,null,.44,209);
   arc(p,q,jade,.57,.037,.42);
   cue(c,.2,()=>{shards(q,.79);hurt();});return true;
  }
  if(!o.ult)return false;
  threeShake(.46);hurt();cue(c,.18,()=>{shards(q,1.46);petals(q,14,.88);cfFlash(q,pearl,2.75,.38);});
  return true;
 }
};
T3.hooks.push(()=>{
 for(const a of T3.actors.values())if(a.rk===key){load();idle(a);}
});
})();
