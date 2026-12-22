'use strict';
// 三款史詩造型沿用角色的施放節奏，換裝時切換演出，不改動傷害或被動流程。
(()=>{
const {tau,at,point,team,foes,cue,sprite,mesh,path,arc,hoop,beam,cut,glow,texture,scatter,pulse,motion}=Choreo;
let scenes,loading=false;
function preload(){
 if(loading)return;
 loading=true;
 const s=document.createElement('script');
 s.src='assets/bg/stage-epics.js';
 s.onload=()=>{rigImg(EPIC_SCENES).then(img=>{scenes=img;['ussi_luna','disco_arcade','hollow_ink'].forEach((k,i)=>skinOf(SKINS[k].char)===k&&backdropTex(i));});};
 document.head.appendChild(s);
}
// 圖一載好就先切，放招時才不會卡
function backdropTex(i){
 return cfTex('epicStage'+i,1254,412,g=>{
  g.drawImage(scenes,0,[2,420,838][i],1254,412,0,0,1254,412);
  const fade=g.createLinearGradient(0,335,0,412);
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,1254,412);
 });
}
function backdrop(i,life){
 if(!scenes)return;
 const map=backdropTex(i);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,transparent:true,depthWrite:false,depthTest:false,fog:false}));
 cfFx(m,life,k=>{
  const cam=T3.cam,u=4*Math.tan(cam.fov*Math.PI/360);
  m.position.set(0,.158*u,-2).applyQuaternion(cam.quaternion).add(cam.position);
  m.quaternion.copy(cam.quaternion);
  m.scale.set(Math.max(cam.aspect,2.07)*u*(1+.04*k),.69*u,1);
  m.material.opacity=cfFade(k);
 },12);
}
function epic(key,cast,hit,frame){
 const id=SKINS[key].char,base=CHARFX[id],active=()=>skinOf(id)===key;
 CHARFX[id]={
  ...base,
  get ultWait(){return base.ultWait;},
  get ultRecovery(){return base.ultRecovery;},
  cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>active()?cast[k](c):base.cast[k](c)])),
  hit(c,t,o,hurt){
   if(!active())return base.hit(c,t,o,hurt);
   const p=point(t),a=cfHand(c);
   if(!p||!a)return false;
   return hit(c,o,hurt,a,p);
  },
  frame(a,u,dt){
   if(a.rk!==key)return base.frame?.(a,u,dt);
   preload();
   if(!a.anim.act&&!a.anim.dead)frame(a.rig.bones,a.anim.t+a.anim.seed);
  }
 };
}
// 月下指揮席
const silver='#c8f7ff',iris='#8f9bff',gold='#ffda88';
const tip=c=>{
 const bone=actorOf(c)?.rig?.bones.handL;
 return bone?bone.localToWorld(new THREE.Vector3(163/1536,206/1536,.035)):point(c,.95);
};
function crescent(){
 return texture('silverLuna',g=>{
  const l=g.createLinearGradient(-98,90,94,-101);l.addColorStop(0,'#6675e4');l.addColorStop(.5,'#ebffff');l.addColorStop(1,gold);
  g.fillStyle=l;g.fill(new Path2D('M23 -114 A116 116 0 1 0 109 39 C-6 106 -84 -52 23 -114Z'));
  g.fillStyle=gold;g.fill(new Path2D('M52 -71L59 -30L90 -22L59 -17L52 24L45 -17L14 -22L45 -30Z'));
 });
}
function stave(a,p,life){
 for(let i=-2;i<=2;i++){
  const pts=Array.from({length:32},(_,j)=>{
   const f=j/31,q=a.clone().lerp(p,f);
   q.y+=.125*i+Math.sin(f*tau)*.62;q.z+=.38*Math.sin(f*Math.PI);return q;
  });
  path(pts,i?iris:gold,.012,life,.63);
 }
 for(let i=0;i<8;i++)sprite(cfGlyphTex(i%2?'♪':'♫',silver),a,.52,life,(k,m)=>{
  const f=Math.min(1,k*.93+.071*i);m.position.lerpVectors(a,p,f);
  m.position.y+=.12*(i%4-2)+Math.sin(f*tau)*.62;m.position.z+=.35;m.material.rotation=.3*Math.cos(f*tau);
 });
}
epic('ussi_luna',{
 usS1(c){
  stagePlay(c,'ussi:beat');const q=point(T());if(!q)return;
  for(let i=0;i<3;i++)cue(c,.08+i*.155,()=>{
   const a=tip(c);if(!a)return;
   arc(a,q,i%2?silver:iris,i%2?-.5:.57,.02,.32);
   sprite(crescent(),a,.48,.29,(k,m)=>{m.position.lerpVectors(a,q,k);m.position.y+=(i%2?-.5:.57)*Math.sin(k*Math.PI);m.material.rotation=5*k;});
  });
 },
 usS2(c){stagePlay(c,'ussi:flick');const p=tip(c);if(p)glow(p,gold,1.3,.53);},
 usUlt(c){
  stagePlay(c,'ussi:finale');const p=point(T());if(!p)return;
  backdrop(0,3.43);cfFocus(-.8,.17,-1,1.45);
  const a=tip(c);if(!a)return;
  for(let i=0;i<12;i++){
   const theta=i*tau/12;
   sprite(crescent(),a,.62,2.68,(k,m)=>{
    const f=theta+4*k,r=Math.sin(Math.PI*k)*2.35;
    m.position.lerpVectors(a,p,k);m.position.x+=r*Math.cos(f);m.position.y+=r*.68*Math.sin(f)+.97*Math.sin(k*Math.PI);
    m.material.rotation=f;
   });
  }
  cue(c,.44,()=>stave(a,p,2.21));
  cue(c,1.56,()=>{
   cfFocus(p.x*.46,.15,-1.24,1.47);
   sprite(crescent(),p,3.3,1.46,(k,m)=>{m.material.rotation=-k*2.6;m.scale.setScalar(3.3*Math.sin(Math.PI*k));});
   for(let i=0;i<6;i++)cue(c,.095*i,()=>beam(at(p,-1.8+i*.68,4.3),p,i%2?silver:iris,.084,.62));
  });
 }
},(c,o,h,a,p)=>{
 if(o.ult){scatter(crescent(),p,13,.43,.73,2.45);pulse(p,silver,h,1.7);threeShake(.4);return true;}
 if(o.skey==='usS2')stave(a,p,.43);
 else if(o.skey!=='usS1')return false;
 cue(c,.29,()=>{cut(p,gold,.7,.78);pulse(p,iris,h);});return true;
},(b,t)=>{b.handL.rotation.z+=.115*Math.sin(2*t);b.armLL.rotation.z+=.054*Math.sin(2*t-.55);b.skirt.rotation.z+=.04*Math.sin(t);});

// 滿分滑行
const neon=['#ff369f','#23f6ff','#ffe23b','#a674ff'];
function pixel(i){
 return texture('arcade'+i,g=>{
  const mask=['01100110','11111111','11111111','11111111','01111110','00111100','00011000'];
  mask.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='0')return;
   const a=x*27-108,b=y*27-95;g.fillStyle='#26164f';g.fillRect(a-6,b-6,39,39);
  }));
  mask.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='1'){g.fillStyle=y===1&&x===1?'white':neon[i];g.fillRect(x*27-108,y*27-95,27,27);}
  }));
 });
}
function cubes(p,n){
 for(let i=0;i<n;i++)mesh(new THREE.BoxGeometry(.115,.115,.115),neon[i%4],.54,(k,m)=>{
  m.position.copy(at(p,Math.sin(i*2.4)*k*1.22,k*(2.5+Math.cos(i*2.4))-2.1*k*k,k*Math.cos(i)));
  m.rotation.set(k*7,k*4,i);
 });
}
motion('ds:skate',.79,[[.2,{sy:.91,legLR:.15}],[.48,{x:.33,y:.09,spine:-.15,legUR:-.12,skirt:.12}],[.74,{x:.18,head:.08}]]);
epic('disco_arcade',{
 dsS1(c){
  stagePlay(c,'ds:step');team((p,i)=>cue(c,.065*i,()=>{
   sprite(pixel(i%4),p,.66,.72,(k,m)=>m.position.y+=.34+k*.91);
   hoop(at(p,0,-.77),neon[i%4],.86,.61,true);
  }));
 },
 dsS2(c){stagePlay(c,'ds:skate');const p=point(allies[0]);if(p)scatter(pixel(2),p,5,.29,.62);},
 dsUlt(c){
  stagePlay(c,'ds:floor');backdrop(1,2.9);cfFocus(0,.35,-.84,1.79);
  const q=new THREE.Vector3(0,2.74,-.7);
  sprite(pixel(0),q,1.83,2.51,(k,m)=>{m.scale.setScalar(1.62+.21*Math.sin(24*k));m.position.y+=.16*Math.sin(12*k);});
  for(let i=0;i<6;i++){
   const z=i*.79-2;
   path([at(q,-7,-2.67,z),at(q,7,-2.67,z)],neon[i%4],.022,2.65,.36,54);
   for(let j=0;j<5;j++)mesh(new THREE.BoxGeometry(.31,.03,.28),neon[i%4],2.48,(k,m)=>{
    m.position.set((j*2.6+18*k)%13-6.5,.07,z-.3);m.rotation.y=Math.PI/4;
   },55);
  }
  for(let i=0;i<12;i++)sprite(pixel(i%4),q,.38,2.19,(k,m)=>{
   const t=i*tau/12+k*5,r=Math.sin(k*Math.PI)*3.4;
   m.position.x+=r*Math.cos(t);m.position.y+=r*.41*Math.sin(t)-.61*k;m.position.z+=r*.5*Math.sin(t);
  });
  cue(c,1.73,()=>foes((p,i)=>{beam(q,p,neon[i%4],.18,.62);beam(q,p,'#ffffff',.066,.55);}));
 }
},(c,o,h,a,p)=>{
 if(o.ult){cubes(p,14);pulse(p,neon[0],h,1.25);return true;}
 if(o.skey!=='dsS2')return false;
 for(let i=0;i<3;i++)sprite(pixel(i),a,.49,.41,(k,m)=>{
  m.position.lerpVectors(a,p,k);m.position.y+=(i-1)*.82*Math.sin(k*Math.PI);
 });
 cue(c,.29,()=>{cubes(p,9);pulse(p,neon[2],h);});return true;
},(b,t)=>{b.spine.rotation.z+=.04*Math.sin(3*t);b.legLR.rotation.z+=.093*Math.cos(t*3);b.head.rotation.z+=.05*Math.cos(3*t);});

// 紙上雲山
const red='#ed482e',ink='#152733',paper='#fff1cf';
function crane(){
 return texture('foldBird',g=>{
  const faces=[
   ['#b42317','M-119 -16L-71 -39L-30 29L-56 27L-75 -22Z'],
   ['#ffa36a','M-44 31L-63 -91L20 5Z'],
   ['#d93c28','M-43 34L-8 -26L46 31Z'],
   ['#ff7050','M-12 15L77 -98L34 33Z'],
   ['#8e1a19','M-38 35L11 4L116 44L42 36Z'],
   ['#fa503d','M-36 34L38 34L-5 65Z']
  ];
  for(const [col,d] of faces){const shape=new Path2D(d);g.fillStyle=col;g.strokeStyle=paper;g.lineWidth=2;g.fill(shape);g.stroke(shape);}
 });
}
function flock(a,b,n,life){
 for(let i=0;i<n;i++)sprite(crane(),a,.54+i%3*.12,life,(k,m)=>{
  const t=Math.min(1,k*1.21),f=Math.sin(t*Math.PI);
  m.position.lerpVectors(a,b,t);m.position.y+=f*(.83+Math.sin(i*4)*1.31);
  m.position.z+=f*Math.cos(i*2.4);m.scale.x=-(.54+i%3*.12);m.material.rotation=.43*Math.cos(t*Math.PI);
 });
}
epic('hollow_ink',{
 hoS1(c){stagePlay(c,'ho:melt');const a=cfHand(c);if(a)foes(p=>flock(a,p,2,.56));},
 hoS2(c){stagePlay(c,'ho:invert');const a=point(c);if(a)foes(p=>{arc(p,a,red,1,.024,.64);flock(p,a,2,.71);});},
 hoUlt(c){
  stagePlay(c,'ho:mind');backdrop(2,2.86);
  const a=cfHand(c);if(!a)return;
  const q=new THREE.Vector3(0,2.01,-3);
  cfFocus(-.25,.32,-.92,1.8);
  for(let i=0;i<15;i++){
   const p=at(q,-6+i*.88,.82*Math.sin(i*1.7),1.65);
   cue(c,i*.058,()=>flock(a,p,1,1.48));
  }
  cue(c,1.57,()=>foes(p=>{flock(at(p,1.61,2.92),p,3,.82);hoop(p,red,1,.65);}));
 }
},(c,o,h,a,p)=>{
 const second=o.label?.includes('2');
 cue(c,second?.21:.09,()=>{
  cut(p,second?red:ink,second?-.76:.76,.96);scatter(crane(),p,4,.26,.53);
  pulse(p,second?red:paper,h,.75);
 });return true;
},(b,t)=>{b.armLL.rotation.z+=.036*Math.sin(1.7*t);b.skirt.rotation.z+=.048*Math.sin(t);b.head.rotation.z+=.041*Math.cos(t);});
})();
