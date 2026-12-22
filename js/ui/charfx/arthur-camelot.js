'use strict';
(()=>{
const key='arthur_camelot',base=CHARFX.arthur;
const wearing=()=>skinOf('arthur')===key;
const {point,at,cue,sat,hoop,cut,motion,beam}=Choreo;
const gold='#ffce80',red='#e34b3a',light='#fff4cc';
const smooth=x=>{x=sat(x);return x*x*(3-2*x);};
const long={duration:4.12,hit:3.26,cuts:[
 {t:1.85,a:-.52,from:.62,to:-1.91,r:1.43},
 {t:2.25,a:.52,from:-2.0,to:.8,r:1.51},
 {t:2.67,a:-.17,from:.92,to:-1.68,r:1.63},
 {t:3.26,a:-.67,from:-.33,to:-2.39,r:2.7}
]};
const short={duration:1.14,hit:.74,cuts:[
 {t:.27,a:-.51,from:.59,to:-1.8,r:1.21},
 {t:.49,a:.47,from:-1.88,to:.76,r:1.31},
 {t:.74,a:-.43,from:.98,to:-2.23,r:1.96}
]};
function comboMotion(name,sequence){
 const full=sequence===long;
 const frames=full?[
  [.31,{x:-.08,y:-.039,head:-.14,spine:-.09,armLL:.32,legLL:.14}],
  [1.18,{x:-.03,y:.04,head:.12,armUL:.2,armLL:.68,handL:.24,skirt:-.09}]
 ]:[];
 sequence.cuts.forEach((strike,i)=>{
  const dir=i===1?-1:1,fin=i===sequence.cuts.length-1;
  const push=full?.09*(i+1):.055*(i+1);
  frames.push(
   [strike.t-(fin&&full?.25:full?.17:.102),{
    x:push-.12,y:-.045,spine:-.14*dir,head:-.08*dir,armUL:.22*dir,
    armLL:.46*dir,handL:.24*dir,legLL:.2,legUR:-.12,skirt:.105*dir
   }],
   [strike.t,{
    x:push+.07,y:fin?-.025:.016,spine:.115*dir,head:.054*dir,armUL:-.24*dir,
    armLL:-.51*dir,handL:-.27*dir,legUL:.16,legUR:-.17,skirt:-.19*dir,glow:fin?1:.59
   }],
   [strike.t+(full?.09:.045),{
    x:push+.045,spine:.07*dir,armLL:-.31*dir,handL:-.14*dir,
    legUL:.12,legUR:-.11,skirt:-.23*dir,glow:fin?.56:.28
   }]
  );
 });
 frames.push([sequence.duration-.12,{x:.028,armLL:.12,skirt:.065}]);
 motion(name,sequence.duration,frames.map(([time,pose])=>[time/sequence.duration,pose]));
}
comboMotion('camelot:draw',long);
comboMotion('camelot:quick',short);
motion('camelot:lunge',.72,[[.28,{x:-.05,armLL:.34}],[.54,{x:.16,armLL:-.27,spine:.08,skirt:-.14}],[.79,{x:.07,armLL:-.13}]]);
motion('camelot:guard',.83,[[.25,{armUL:.19,armLL:.41,head:-.08}],[.56,{armLL:-.32,legLL:.13,skirt:-.15,glow:.5}],[.78,{armLL:-.12}]]);
let bridge,excalibur,loading=false;
const rest=2.96;   // 平時的角度：劍尖朝下，和立繪一致
function loadBridge(){
 if(loading)return;
 loading=true;
 const source=document.createElement('script');
 source.src='assets/bg/arthur-camelot.js';
 source.onload=()=>rigImg(CAMELOT_BRIDGE).then(img=>bridge=rigTex(img)).catch(()=>{});
 document.head.append(source);
 const blade=document.createElement('script');
 blade.src='assets/bg/arthur-sword.js';
 blade.onload=()=>rigImg(CAMELOT_SWORD).then(img=>excalibur=rigTex(img)).catch(()=>{});
 document.head.append(blade);
}
T3.hooks.push(()=>{if(wearing())loadBridge();});
// 劍用 GPT 畫的聖劍（assets/bg/arthur-sword.js），原點在握把，劍尖朝 +y；單位與立繪相同（1536px＝1）
function sword(){
 const u=1/1536,geo=new THREE.PlaneGeometry(210*u,925*u);
 geo.rotateZ(Math.PI);geo.translate(5*u,317.5*u,0);
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:excalibur,transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:false}));
 m.frustumCulled=false;m.renderOrder=3430;
 const g=new THREE.Group();g.add(m);
 return g;
}
function bridgeView(life){
 const mat=new THREE.ShaderMaterial({
  depthWrite:false,depthTest:false,transparent:true,
  uniforms:{art:{value:bridge},amount:{value:0},t:{value:0},aspect:{value:T3.cam.aspect}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D art;uniform float amount,t,aspect;
  void main(){
   vec2 p=v-.5;float zoom=1.06+.13*smoothstep(.6,2.7,t);
   vec2 uv=.5+p/zoom*vec2(min(1.,aspect/1.55),1.)+vec2(.027*sin(t*.75),0.);
   vec3 c=texture2D(art,uv).rgb;
   float morning=smoothstep(3.05,3.49,t),fog=.49+.18*sin(12.*uv.x+5.*uv.y+t*.7);
   c=mix(c,c*vec3(1.28,1.06,.83)+vec3(.11,.063,.01),morning);
   c=mix(c,vec3(.43,.48,.61),fog*.25*(1.-smoothstep(.3,.6,v.y)));
   gl_FragColor=vec4(c,amount*smoothstep(.03,.44,v.y));
  }`
 });
 const surface=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 surface.frustumCulled=false;
 cfFx(surface,life,k=>{
  const t=k*life;
  mat.uniforms.art.value=bridge;
  mat.uniforms.aspect.value=T3.cam.aspect;
  mat.uniforms.t.value=t;
  mat.uniforms.amount.value=bridge?smooth((t-.42)/.68)*(1-smooth((t-3.56)/.56)):0;
 },11);
}
function retainSword(a){
 if(!excalibur)return loadBridge();
 if(!a.camelotSword){
  a.camelotSword=sword();a.group.add(a.camelotSword);
 }
 const grip=cfHand(a.unit,'L'),s=a.camelotSword,b=a.rig.bones,act=a.anim.act;
 if(!grip)return;
 const t=act?.t||0,kind=act?.kind;
 const full=kind==='camelot:draw',quick=kind==='camelot:quick';
 const sequence=full?long:quick?short:null;
 let angle=rest,pitch=0,yaw=0;
 if(sequence){
  const cuts=sequence.cuts;
  let elapsed=full?.36:0,from=angle;
  for(const strike of cuts){
   const wind=strike.t-(full?.158:.103);
   if(t<=strike.t){
    const phase=smooth((t-wind)/(strike.t-wind));
    angle=t<wind?from+(strike.from-from)*smooth((t-elapsed)/Math.max(.03,wind-elapsed)):strike.from+(strike.to-strike.from)*phase;
    pitch+=Math.sin(phase*Math.PI)*.57;
    yaw+=strike.a*phase;
    break;
   }
   angle=from=strike.to;elapsed=strike.t;
  }
  if(t>sequence.hit){
   const back=smooth((t-sequence.hit)/(sequence.duration-sequence.hit));
   angle+=(rest-angle)*back;
  }
 }
 s.visible=!a.anim.dead;
 s.position.copy(a.group.worldToLocal(grip));
 s.rotation.set(pitch,yaw,angle);
 if(kind==='camelot:lunge')s.rotation.z=rest-4.52*Math.sin(Math.PI*sat(t/.72));
 if(kind==='camelot:guard')s.rotation.z=rest-3.78*Math.sin(Math.PI*sat(t/.83));
 if(!act)b.head.rotation.z+=.02*Math.sin(a.anim.t*1.2);
}
function spirits(c,p){
 const paper=cfTex('camelotRetinue',192,256,g=>{
  g.translate(96,128);
  g.fillStyle='#1b2039';g.strokeStyle='#ffcc84';g.lineWidth=3;
  const body=new Path2D('M-24 -68L-18 -102L7 -115L24 -91L25 -59L51 -42L48 -16L32 71L34 114L12 118L0 59L-10 116L-33 116L-29 63L-46 -17L-47 -39Z');
  g.fill(body);g.stroke(body);
  g.fillStyle='#331d31';g.fill(new Path2D('M12 -38L48 -32L57 34L31 73L9 27Z'));
  g.stroke(new Path2D('M16 -34L46 -28L52 33L31 66L15 26ZM33 -16L39 36M23 10L44 5M-15 -80H11'));
  g.stroke(new Path2D('M-72 65L-60 -106L-53 -120L-47 -103L-62 67'));
 });
 for(let i=0;i<11;i++){
  const left=i<5?-1:1,row=i%5;
  const q=at(p,1.5+row*1.41,.81,-2.0-left*1.03-row*.22);
  Choreo.sprite(paper,q,1.7,3.26,(k,s)=>{
   const t=k*3.26,enter=smooth((t-.78-row*.074)/.57),exit=smooth((t-2.71)/.52);
   s.position.x+=1.48*enter+.52*exit;
   s.position.y+=Math.sin(t*12-row)*.047*enter;
   s.material.opacity=.74*enter*(1-exit);
  },.7,65);
 }
}
function impact(c,t,hurt,p){
 hurt();cut(p,gold,-.28,1.77,.38);hoop(at(p,0,-.73),red,1.42,.45,true);cfBurst(at(p,0,-.2),gold,13,2.8,.078);
 return true;
}
// Each cut carries a curved edge from the sword hand into the enemy formation.
function sweep(c,center,strike,fin,auto){
 const start=cfHand(c,'L');
 if(!start)return;
 const end=at(center,auto?.25:.59,strike.a>0?.94:.63,.55);
 const travel=new THREE.Vector3().subVectors(end,start);
 const horizontal=new THREE.Vector3(1,strike.a,.12).normalize();
 const normal=new THREE.Vector3(-horizontal.y,horizontal.x,0);
 const segments=32,geo=new THREE.PlaneGeometry(1,1,segments,2);
 const attrs=geo.attributes.position,colors=[];
 for(let row=0;row<3;row++)for(let i=0;i<=segments;i++){
  colors.push(...(row===1?[1,.88,.58]:[.99,fin?.39:.24,.07]));
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,
  blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false});
 const ribbon=new THREE.Mesh(geo,mat);
 ribbon.frustumCulled=false;
 const position=new THREE.Vector3();
 cfFx(ribbon,fin?.43:.28,k=>{
  const reach=1-(1-k)**3,tail=smooth((k-.1)/.9)*.83;
  for(let i=0;i<=segments;i++){
   const u=i/segments,q=tail+u*(reach-tail),bend=Math.sin(Math.PI*q);
   position.copy(start).addScaledVector(travel,q).addScaledVector(normal,bend*(strike.a>0?-.75:.7)*strike.r);
   for(let j=0;j<3;j++){
    const offset=(j-1)*Math.sin(Math.PI*u)*(fin?.33:.19)*(1-.65*k);
    attrs.setXYZ(j*(segments+1)+i,position.x+normal.x*offset,position.y+normal.y*offset,position.z);
   }
  }
  attrs.needsUpdate=true;mat.opacity=sat(k*14)*(1-k)**1.5;
 },3440);
 sfx('camelotClash');threeShake(fin?(auto?.17:.42):.08);
 if(!fin)return;
 beam(at(start,0,-.19),end,light,auto?.07:.11,.21);
 for(let i=0;i<(auto?2:6);i++)cue(c,.028*i,()=>{
  const p=start.clone().lerp(end,(i+1)/(auto?2:6));
  hoop(at(p,0,-.52),gold,auto?.92:1.34,.4,true);
  cfFlash(p,gold,auto?.79:1.21,.22);
 });
}
function ultimate(c){
 const auto=c.arAutoCast,scene=auto?short:long,actor=actorOf(c),p=point(c,0);
 if(!actor||!p)return;
 stagePlay(c,auto?'camelot:quick':'camelot:draw');
 const enemies=E().map(e=>point(e,0)).filter(Boolean);
 const center=enemies.length?enemies.reduce((s,v)=>s.add(v),new THREE.Vector3()).divideScalar(enemies.length):at(p,4);
 if(!auto){
  loadBridge();bridgeView(scene.duration);spirits(c,p);
  const grip=cfHand(c,'L');
  const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.61,0),new THREE.MeshPhongMaterial({
   color:'#586070',emissive:'#393440',transparent:true,depthWrite:false
  }));
  stone.position.set(grip.x,.23,grip.z-.04);
  stone.rotation.set(.24,.49,-.11);stone.scale.set(1.02,.61,.82);
  cfFx(stone,1.72,k=>{
   stone.material.opacity=smooth(k/.17)*(1-smooth((k-.63)/.37));
   stone.position.y=.22-.38*smooth((k-.69)/.31);
  },155);
  cue(c,1.11,()=>sfx('camelotBell'));
  cue(c,.18,()=>sfx('camelotBell'));
  cue(c,.61,()=>{
   sfx('boilerLatch');
   cfBurst(at(cfHand(c,'L'),0,-.23),gold,19,1.91,.088);
   hoop(p,gold,1.36,.69,true);
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced)cfFx(new THREE.Group(),scene.duration,k=>{
   if(actorOf(c)!==actor||T3.mode!=='battle')return;
   const t=k*scene.duration,track=smooth((t-1.3)/1.36),swing=smooth((t-1.68)/1.54);
   const cam=T3.cam,q=at(p,-.07,1.25).lerp(at(center,-1.1,1.14),.49*track+.29*swing);
   const eye=at(q,-.86+1.21*track, .08+1.06*track,3.7+2.89*track+.72*swing+Math.max(0,1.4-cam.aspect)*3);
   const w=smooth(t/.49)*(1-smooth((t-3.4)/.68));
   cam.position.lerp(eye,w);cam.lookAt(T3.camLook.clone().lerp(q,w));cam.rotateZ((.045-.09*swing)*w);cam.updateMatrixWorld();
  });
 }
 scene.cuts.forEach((strike,i)=>cue(c,strike.t,()=>sweep(c,center,strike,i===scene.cuts.length-1,auto)));
 if(!auto)cue(c,3.83,()=>sfx('boilerLatch'));
}
CHARFX.arthur={
 ...base,
 windup(c){return wearing()&&vfxOn()?1000*(c.arAutoCast?short:long).hit:base.ultWait;},
 get ultRecovery(){return wearing()&&vfxOn()?(actorOf(findAlly('arthur'))?.anim?.act?.kind==='camelot:draw'?860:400):base.ultRecovery;},
 frame(a){if(a.rk===key)retainSword(a);},
 cast:{
  ...base.cast,arUlt:c=>wearing()?ultimate(c):base.cast.arUlt(c),
  arS1(c){if(!wearing())return base.cast.arS1(c);stagePlay(c,'camelot:lunge');},
  arS2(c){if(!wearing())return base.cast.arS2(c);stagePlay(c,'camelot:guard');}
 },
 hit(c,t,opt,hurt){const p=point(t);if(!wearing()||!p)return base.hit(c,t,opt,hurt);
  if(opt.ult)return impact(c,t,hurt,p);
  hurt();cut(p,opt.skey==='arS1'?light:red,opt.skey==='arS1'?.17:-.72,1.36,.31);
  if(opt.skey==='arS2')hoop(at(p,0,-.66),gold,.87,.39,true);
  return true;}
};
})();

