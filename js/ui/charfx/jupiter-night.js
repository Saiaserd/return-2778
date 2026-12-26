'use strict';
(()=>{
if(typeof THREE==='undefined')return;
const base=CHARFX.jupiter,key='jupiter_night',wear=()=>skinOf('jupiter')===key;
const {point,at,cue,hoop,path,sprite,motion,glow,sat,cut,texture}=Choreo;
const mint='#52ffdf',amber='#ffbe54',red='#fc4734';
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
let fox,sky,loading=false;
function load(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');
 script.src='assets/bg/jupiter-night.js';
 script.onload=async()=>{[fox,sky]=await Promise.all(JP_NIGHT.map(async url=>rigTex(await rigImg(url))));};
 document.head.append(script);
}
T3.hooks.push(()=>{if(wear())load();});
motion('night:scroll',.91,[
 [.19,{armLR:.38,head:.12,spine:.05,legLL:.12}],
 [.43,{x:.07,armLR:-.58,armUR:-.22,head:-.11,skirt:.15,glow:.66}],
 [.67,{x:.03,armLR:-.28,armLL:.22,skirt:-.09}]
]);
motion('night:seal',.84,[
 [.2,{head:-.13,armLL:.29,handL:.36}],
 [.45,{x:.098,spine:-.12,armLL:-.44,handL:-.31,legLL:.19,glow:.75}],
 [.74,{armLL:-.16,handL:.18,skirt:-.13}]
]);
motion('night:parade',3.68,[
 [.13,{head:.16,armLR:.42,armLL:-.21,y:-.024}],
 [.26,{x:-.05,head:-.08,spine:.09,armUR:.21,armLR:.49,legLL:.19}],
 [.38,{x:.11,armUR:-.26,armLR:-.48,armLL:.31,y:.115,skirt:.16,glow:.78}],
 [.56,{x:.16,head:.12,armLL:.48,handL:.27,legLL:.33,legUR:-.13,y:.26,skirt:-.11}],
 [.7,{x:.19,y:.21,head:.07,armLL:.27,handL:.39,legLL:.24}],
 [.79,{x:.22,y:.048,spine:-.11,armLL:-.46,handL:-.35,head:-.14,glow:.93,skirt:.19}],
 [.92,{x:.05,y:.061,armLL:-.13,head:.06}]
]);
const fire=texture('nightFlame',g=>{
 g.shadowColor=mint;g.shadowBlur=21;g.fillStyle='#23caa5';
 g.fill(new Path2D('M0 103C-115 73 -28 0 -43 -54Q-27 -44 -17 -19Q11 -45 4 -110C104 9 76 91 0 103'));
 g.fillStyle='#ecffdf';g.fill(new Path2D('M0 86Q-52 66 0 -28Q66 70 0 86'));
});
const parasol=texture('nightUmbrella',g=>{
 g.strokeStyle='#ffc461';g.lineWidth=11;g.stroke(new Path2D('M0 -79V83L33 96'));
 g.fillStyle='#ce2d28';g.fill(new Path2D('M-111 6L0 -104L111 6Q72 -9 50 11Q24 -8 0 12Q-29 -7 -51 11Q-84 -8 -111 6'));
 g.lineWidth=4;g.stroke(new Path2D('M-96 -6L0 -99L97 -6M-52 2L0 -99L52 2'));
 g.fillStyle='#ffebbd';g.beginPath();g.arc(0,-33,25,0,7);g.fill();
 g.fillStyle='#221223';g.beginPath();g.arc(7,-33,13,0,7);g.fill();
});
const badger=texture('nightTanuki',g=>{
 const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
 for(const s of [-1,1]){disc(s*44,81,21,'#381f26');disc(s*55,-82,24,'#4c2931');}
 disc(0,35,65,'#a55d37');disc(1,41,47,'#ffe2ae');disc(0,-38,74,'#bc7546');
 for(const s of [-1,1]){disc(s*30,-37,27,'#392532');disc(s*31+4,-39,9,'#ffde78');}
 disc(0,-13,20,'#fff2c7');disc(0,-21,9,'#261c2b');
 g.fillStyle='#6bc657';g.fill(new Path2D('M0 -95Q-62 -132 -71 -88Q-24 -70 0 -95'));
});
function run(map,start,end,life,height,size,order=3900){
 return sprite(map,start,size,life,(k,m)=>{
  const travel=k*k*(2-k);
  m.position.lerpVectors(start,end,travel);
  m.position.y+=Math.sin(Math.PI*k)*height;
  m.material.rotation=map===fox?.43-k*.92:.23*Math.sin(k*13);
  if(map!==fox)m.position.y+=.13*Math.abs(Math.sin(k*11));
 },map===fox?map.image.width/map.image.height:1,order);
}
function flames(c){
 const hand=cfHand(c,'L'),q=point(T());if(!hand||!q)return;
 for(let i=0;i<5;i++){
  const mid=at(hand.clone().lerp(q,.5),0,.32+i*.27,(i-2)*.34);
  path([hand,mid,q],i%2?amber:mint,.014,.59,.67);
  sprite(fire,hand,.31,.62,(k,m)=>{
   m.position.lerp(q,ease(k));m.position.y+=Math.sin(Math.PI*ease(k))*(.32+i*.27);
   m.position.z+=Math.sin(Math.PI*ease(k))*(i-2)*.34;
  });
 }
}
// 尾巴從腰後伸出，根部固定，尾尖的擺動比中段晚半拍。
function tail(){
 const fur=cfTex('nightFur',128,512,g=>{
  const gradient=g.createLinearGradient(0,0,128,0);
  ['#387389','#82cdd6','#fffbed','#fffbeb','#87caca','#27678b'].forEach((c,i)=>gradient.addColorStop(i/5,c));
  g.fillStyle=gradient;g.fillRect(0,0,128,512);
  for(let i=0;i<98;i++){
   const x=(i*17)%128,y=(i*41)%512;
   g.strokeStyle=i%3?'#fffde475':'#08475c60';
   g.lineWidth=1+i%3;g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+12,y+28,x-3,y+67);g.stroke();
  }
  g.strokeStyle='#ffb754';g.lineWidth=9;
  for(const y of [365,383]){
   g.beginPath();g.moveTo(0,y);g.lineTo(64,y+41);g.lineTo(128,y);g.stroke();
  }
 });
 const geo=new THREE.PlaneGeometry(1,1,1,22);
 const colors=[];
 for(let i=0;i<=22;i++)for(let j=0;j<2;j++){
  const tip=ease((i/22-.55)/.24);
  colors.push(.11+.89*tip,.77+.21*tip,.74-.17*tip);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:fur,vertexColors:true,transparent:true,opacity:.93,depthWrite:false,side:THREE.DoubleSide}));
 m.frustumCulled=false;return m;
}
function fan(m,t,index,count){
 const pos=m.geometry.attributes.position;
 const theta=.21+(index-(count-1)/2)*.319+.064*Math.sin(t*2+index);
 const angle=count===1?.24:theta;
 const dx=-Math.cos(angle),dy=Math.sin(angle);
 for(let i=0;i<=22;i++){
  const u=i/22,wave=u*(.105*Math.sin(6*u-2.6*t+index*.86)+.16*u);
  const width=.084*Math.sin(Math.PI*u)**.66;
  for(let j=0;j<2;j++){
   const d=wave+(j?width:-width);
   pos.setXYZ(i*2+j,dx*u*.79-dy*d,dy*u*.79+dx*d,0);
  }
 }
 pos.needsUpdate=true;
}
function realm(a){
 const mat=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
  uniforms:{art:{value:sky},fade:{value:0},clock:{value:0},aspect:{value:1}},
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 st;uniform sampler2D art;uniform float clock,fade,aspect;
  void main(){
   vec2 p=(st-.5)*vec2(min(1.,aspect/1.77),min(1.,1.77/aspect));
   p*=.96-.16*(1.-fade);p.x+=.011*sin(clock*.43);
   vec3 col=texture2D(art,p+.5).rgb;
   col+=vec3(.012,.047,.04)*sin(p.x*16.+clock)*smoothstep(.32,.8,st.y);
   gl_FragColor=vec4(col,fade*(.72+.28*smoothstep(.06,.35,st.y)));
  }`});
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 screen.renderOrder=12;screen.frustumCulled=false;a.extra.add(screen);
 return {screen,tails:[],fade:0};
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 const c=jpOn()||u,t=a.anim.t,act=a.anim.act,b=a.rig.bones;
 const chanting=c.alive&&vfxOn()?c.jpN:0;
 const on=chanting||act?.kind==='night:parade'&&act.t>.65;
 if(!act&&!a.anim.dead){
  b.head.rotation.z+=.067*Math.sin(t*1.61);
  b.armLR.rotation.z+=.083*Math.sin(t*1.61-.6);
  b.armLL.rotation.z+=.106*Math.cos(t*1.61);
  b.handL.rotation.z+=.17*Math.sin(t*2.14);
  b.skirt.rotation.z+=.06*Math.cos(t*1.61-.87);
  if(chanting)a.rig.mesh.position.y+=.055+.028*Math.sin(t*2);
 }
 if(!a.night)a.night=realm(a);
 const f=a.night,v=f.screen.material.uniforms;
 f.fade=sat(f.fade+(on?1:-1)*dt*timeScale()*1.86);
 f.screen.visible=!!sky&&f.fade>0;
 v.art.value=sky;v.fade.value=f.fade;v.clock.value=t;v.aspect.value=T3.cam.aspect;
 const count=chanting||Number(!!on);
 while(f.tails.length<count){
  const m=tail();m.scale.setScalar(0);a.group.add(m);f.tails.push(m);
 }
 f.tails.forEach((m,i)=>{
  m.scale.setScalar(sat(m.scale.x+(i<count?1:-1)*dt*timeScale()*3.1));
  m.visible=m.scale.x>0;if(!m.visible)return;
  m.position.set(-.04,.49+a.rig.mesh.position.y,-.035);
  m.renderOrder=a.rig.meshes[0].renderOrder-4;fan(m,t,i,count);
 });
 if(!a.fires){
  a.fires=Array.from({length:3},()=>{
   const m=new THREE.Sprite(new THREE.SpriteMaterial({map:fire,depthWrite:false,transparent:true}));
   m.renderOrder=4100;b.handL.add(m);return m;
  });
 }
 a.fires.forEach((m,i)=>{
  const angle=t*2+i*2.094;
  m.position.set(.069*Math.cos(angle),.12+.054*Math.sin(angle),.04);
  m.scale.setScalar(.067+.013*Math.sin(4*t+i));m.visible=vfxOn()&&c.alive;
 });
}
function parade(c){
 const p=point(c,0),a=actorOf(c);if(!p||!a)return;
 stagePlay(c,'night:parade');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced)cfFx(new THREE.Group(),3.68,k=>{
  if(T3.mode!=='battle'||actorOf(c)!==a)return;
  const t=k*3.68,pan=ease((t-.77)/1.64),weight=ease(t/.47)*(1-ease((t-2.93)/.72));
  const aim=at(p,-.14,1.28).lerp(new THREE.Vector3(.28,1.54,-.6),pan);
  const eye=at(aim,-.93+1.78*pan,.14+.95*pan,3.32+5.94*pan+2.6*Math.max(0,1.46-T3.cam.aspect));
  T3.cam.position.lerp(eye,weight);T3.cam.lookAt(T3.camLook.clone().lerp(aim,weight));
  T3.cam.rotateZ(.048*Math.sin(t*2.3)*weight);T3.cam.updateMatrixWorld();
 });
 cue(c,.42,()=>{sfx('camelotBell');glow(cfHand(c,'R'),amber,1.25,.49);});
 for(let i=0;i<10;i++)cue(c,.79+i*.148,()=>{
  const start=cfHand(c,'R'),end=new THREE.Vector3(5.4,.36+i%3*.18,-1.2+i%3*.73);
  start.z-=.42;
  run([parasol,badger,fox||fire][i%3],start,end,1.42,.51+.55*(i%3),i%3===2?1.6:1.09,172);
 });
 for(let i=0;i<8;i++)cue(c,1.19+i*.14,()=>{
  for(const d of [-1,1]){
   const q=new THREE.Vector3(d*(1.45+.55*i),.28,-4.4+i*.81);
   sprite(fire,q,.58,1.51,(k,m)=>{m.position.y+=k*1.97;m.position.x+=.21*Math.sin(i+k*6);},1,226);
  }
 });
 cue(c,2.82,()=>{
  sfx('camelotBell');hoop(p,mint,3.88,.8,true);
  E().forEach(e=>{const q=point(e,0);if(q)hoop(q,amber,1.25,.58,true);});
  threeShake(.19);
 });
}
function ambush(c,e,info){
 if(!wear())return base.rot(c,e,info);
 const q=point(e,0);if(!q||!vfxOn())return;
 const a=actorOf(c);
 if(a?.anim&&!a.anim.act)stagePlay(c,'night:seal');
 const size=1.03+.055*info.layers+.093*info.sing;
 const shadow=Choreo.mesh(new THREE.CircleGeometry(1,36),'#180f34',.71,(k,m)=>{
  m.position.copy(at(q,0,.065,.12));m.rotation.x=-Math.PI/2;
  m.scale.set(size*ease(k*6),.49,1);
 },164,.92);
 shadow.material.depthTest=false;
 hoop(q,red,size*.86,.51,true);
 run(fox||fire,at(q,-.69,.06,.41),at(q,1.27,1.27,.62),.58,.56,size);
 cue(c,.26,()=>{
  cut(at(q,0,.92,.63),mint,.64,1.85,.41);
  cfBurst(at(q,0,.71),amber,12,2.05,.08);
  if(cfOnce('jpFox',154/timeScale())){sfx('camelotClash');threeShake(.15);}
 });
}
CHARFX.jupiter={
 ...base,frame,rot:ambush,
 get ultWait(){return wear()&&vfxOn()?2820:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?860:base.ultRecovery;},
 cast:{
  jpS1(c){
   if(!wear())return base.cast.jpS1(c);
   stagePlay(c,'night:scroll');
   const end=point(T(),0);if(!end)return;
   cue(c,.13,()=>run(parasol,cfHand(c,'R'),at(end,0,.31,.34),.58,.69,1.21));
   cue(c,.24,()=>run(badger,cfHand(c,'R'),at(end,.37,.31,.54),.56,.35,.92));
  },
  jpS2(c){
   if(!wear())return base.cast.jpS2(c);
   stagePlay(c,'night:seal');cue(c,.16,()=>flames(c));
  },
  jpUlt:c=>wear()?parade(c):base.cast.jpUlt(c)
 },
 hit(c,t,opt,hurt){
  if(!wear())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p)return false;
  cue(c,.34,()=>{hurt();glow(p,mint,1.47,.38);cfBurst(p,amber,10,1.63,.1);});
  return true;
 }
};
})();

