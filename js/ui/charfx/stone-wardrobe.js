'use strict';
// 基礎石的三套造型共用反擊判定與跳字時間，換裝只切換演出。
(()=>{
const {tau,sat,point,at,team,cue,sprite,mesh,hoop,beam,arc,path,cut,glow,texture,motion}=Choreo;
const {motif,travel,spin,burst}=StageProps;
const gold='#ffda81',frost='#dffaff',aqua='#72ffe6';
// 圖集只在史詩造型上場時讀入。以同一張畫布更新貼圖，兼容直接開檔。
let loading=false,panels;
const cells=[[0,0,767,510],[773,0,762,511],[0,542,833,482],[815,512,721,512]];
function icon(i){
 const [, ,w,h]=cells[i];
 return cfTex('stEpic'+i,w,h,()=>{});
}
function loadEpic(){
 if(loading)return;
 loading=true;
 const sc=document.createElement('script');
 sc.src='assets/bg/stone-epics.js';
 sc.onload=()=>{
  const img=new Image();
  img.onload=()=>cells.forEach(([x,y,w,h],i)=>{
   const tex=icon(i),g=tex.image.getContext('2d');
   g.drawImage(img,x,y,w,h,0,0,w,h);
   if(i===2)g.clearRect(789,211,44,271);
   if(i===3)g.clearRect(0,0,24,190);
   tex.needsUpdate=true;
  });
  img.src=STONE_EPICS[0];
  new THREE.TextureLoader().load(STONE_EPICS[1],tex=>{panels=tex;});
 };
 document.head.appendChild(sc);
}
const deer=()=>icon(0),parcel=()=>icon(1),whale=()=>icon(2),jelly=()=>icon(3);
function snow(){return texture('stSnow',g=>{
 g.strokeStyle=frost;g.lineWidth=7;g.shadowColor='#59c3ff';g.shadowBlur=12;
 for(let i=0;i<6;i++){g.stroke(new Path2D('M0 0V-109M-28 -85L0 -58L28 -85M-21 -33L0 -17L21 -33'));g.rotate(tau/6);}
});}
function star(){return texture('stGoldLight',g=>{
 g.fillStyle='#fff8c1';g.shadowColor='#ff9f0d';g.shadowBlur=24;
 g.fill(new Path2D('M0 -115Q9 -9 73 0Q9 9 0 115Q-9 9 -73 0Q-9 -9 0 -115'));
});}
function bubble(){return texture('stBubble',g=>{
 const light=g.createRadialGradient(-12,-10,26,0,0,104);
 light.addColorStop(0,'#0084ff00');light.addColorStop(.75,'#65e5ff38');light.addColorStop(1,'#95faffdd');
 g.fillStyle=light;g.beginPath();g.arc(0,0,104,0,tau);g.fill();
 g.strokeStyle='#efffff';g.lineWidth=13;g.beginPath();g.arc(0,0,81,3.68,4.46);g.stroke();
});}
function backdrop(sea){
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{map:{value:panels||T3.glowTex},clock:{value:0},fade:{value:0},sea:{value:sea?1:0},aspect:{value:1}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D map;uniform float clock,fade,aspect,sea;
   void main(){
    vec2 uv=(v-.5)*min(vec2(1.),vec2(aspect*.5,2./aspect))+.5;
    float t=clock;
    float r=sin(uv.x*23.+uv.y*9.+t*1.6)+sin(uv.y*47.+t*1.3);
    uv.x+=sea*.0023*r;
    vec3 col=texture2D(map,vec2(clamp(uv.x,.003,.997),.5*(1.-sea+clamp(uv.y,.008,.992)))).rgb;
    float ray=pow(.5+.5*sin(uv.x*35.-uv.y*13.+t+.32*r),5.);
    col+=mix(vec3(1.,.48,.08),vec3(.14,.88,1.),sea)*ray*(.024+sea*.13)*uv.y;
    col*=.65+.3*smoothstep(.22,.85,v.y);
    gl_FragColor=vec4(col,fade);
   }`
 });
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 m.renderOrder=10;m.frustumCulled=false;return m;
}
// 緞帶的翻面有金色織邊。海流沿波峰滾動，在回捲處留下泡沫。
function trail(sea,life,width,curve,order=216){
 const n=58,geo=new THREE.PlaneGeometry(1,1,n,1),pos=geo.attributes.position;
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{k:{value:0},sea:{value:sea?1:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float k,sea;
   void main(){
    float d=v.y,x=v.x-k*.71;
    float edge=smoothstep(.39,.45,abs(d-.5));
    float foam=smoothstep(.73,1.,d+.063*sin(x*79.)+.085*sin(x*129.+d*11.));
    vec3 silk=mix(vec3(.62,.012,.072)+vec3(.39,.12,.14)*sin(x*28.+d),vec3(1.,.81,.39),edge);
    vec3 tide=mix(vec3(.065,.16,.65),vec3(.05,.95,.97),d)+foam*.78;
    float a=mix(.96,.25+.51*d+foam*.18,sea);
    gl_FragColor=vec4(mix(silk,tide,sea),a*smoothstep(.0,.1,k)*(1.-smoothstep(.7,1.,k)));
   }`
 });
 const band=new THREE.Mesh(geo,material);band.frustumCulled=false;
 cfFx(band,life,k=>{
  material.uniforms.k.value=k;
  const head=sat(k*1.86),tail=sat((k-.49)*1.96);
  for(let j=0;j<=n;j++){
   const u=j/n,t=tail+(head-tail)*u,p=curve(t,k);
   const w=width*Math.sin(Math.PI*u)**.64,twist=sea?.21:Math.sin(10*t-6*k)*1.4;
   for(const s of [0,1]){
    const dy=w*(s?-.5:.5);
    pos.setXYZ(j+s*(n+1),p.x,p.y+dy*Math.cos(twist),p.z+dy*Math.sin(twist));
   }
  }
  pos.needsUpdate=true;
 },order);
}
function swirl(p,sea,r,life){
 trail(sea,life,sea?.48:.21,(t,k)=>{
  const a=t*tau*1.65+k*3.8;
  return at(p,r*Math.cos(a),-.86+1.92*t,.61*r*Math.sin(a));
 });
 fxRing(at(p,0,-p.y),sea?aqua:gold,r*1.33,life*.74);
}
function pearls(p,n,r,life){
 for(let i=0;i<n;i++){
  const x=r*Math.cos(i*2.4)*(.36+i%4*.22);
  sprite(bubble(),p,.08+i%5*.044,life,(k,m)=>{
   m.position.x+=x*(.26+k)+.14*Math.sin(k*7+i);
   m.position.y+=k*r*(1.16+i%4*.32)-.31;m.position.z+=.47*Math.sin(i);
  });
 }
}
function globe(p,life){
 const m=mesh(new THREE.SphereGeometry(1,40,24),frost,life,(k,m)=>{
  m.position.copy(p);m.scale.setScalar(.09+2.17*(1-(1-sat(k*1.65))**3)+.32*k);
 },4310);
 m.material.side=THREE.FrontSide;m.material.blending=THREE.AdditiveBlending;
 m.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 norm;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnorm=normalMatrix*normal;');
  shader.fragmentShader='varying vec3 norm;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
   vec3 n=normalize(norm);
   float highlight=pow(max(0.,dot(n,normalize(vec3(-.5,.65,.48)))),72.);
   gl_FragColor.a*=.035+.86*pow(1.-abs(n.z),2.6)+.76*highlight;`);
 };
}

// 每套獨立骨架關鍵幀。聖誕款雙手捧球，主要動作由膝蓋與身體重心帶動。
motion('noel:wind',.83,[[.28,{sy:.93,head:-.12}],[.61,{y:.12,legLL:.2,skirt:.08,glow:.75}]]);
motion('noel:hop',.71,[[.19,{sy:.9}],[.42,{x:.14,y:.17,legLL:-.15}],[.71,{x:.08,sy:.94}]]);
motion('noel:globe',2.93,[[.16,{head:-.12,sy:.94}],[.28,{y:.13,head:.09}],[.42,{y:.05,skirt:.1}],[.58,{y:.24,legLL:.21,glow:1}],[.76,{sy:.93,head:-.08}],[.9,{y:.09}]]);
motion('sea:light',.83,[[.28,{armUL:.14,head:.11}],[.59,{y:.17,armUR:-.18,glow:.8}]]);
motion('sea:dive',.8,[[.23,{y:.15,spine:.08}],[.53,{spine:-.16,x:.22,skirt:.19}],[.8,{x:.11}]]);
motion('sea:call',3.18,[[.17,{y:.13,head:.1,armUL:.11}],[.36,{y:.25,x:-.1,legLR:.14}],[.54,{y:.34,armUR:-.22,skirt:.17}],[.74,{y:.12,spine:-.15,x:.22,glow:1}],[.92,{y:.04}]]);
motion('noel:counter',.39,[[.4,{y:.083,head:.08,legLL:.13}]]);
motion('sea:counter',.39,[[.46,{spine:-.1,armUR:-.13,x:.12}]]);
function snowstorm(c,p){
 for(let i=0;i<48;i++)cue(c,i*.035,()=>{
  const q=at(p,rnd2(-5,5),3.7,rnd2(-2,1));
  travel(snow,q,at(q,.92,-5),rnd2(.1,.37),1.55,0,3);
 });
}
const winter={
 name:'noel',color:gold,token:parcel,wait:2450,
 stS1(c,p){
  stagePlay(c,'noel:wind');swirl(p,false,1.1,1.04);
  team(q=>{spin(snow,q,1.36,.82,2);glow(q,gold,1.36,.58);burst(star,q,5,.28);});
 },
 stS2(c,p){
  stagePlay(c,'noel:hop');
  const t=T(),q=t&&point(t);
  const end=hasBuff(c,'stUlt')||!q?at(p,.15,1.04):q;
  trail(false,.78,.27,t=>{const v=p.clone().lerp(end,t);v.y+=1.34*Math.sin(Math.PI*t);return v;},4300);
  burst(star,p,8,.36);cue(c,.37,()=>spin(parcel,end,1.18,.49,-.45));
 },
 stUlt(c,p){
  stagePlay(c,'noel:globe');cfFocus(p.x*.78,.22,-2.23,1.24);
  globe(at(p,0,.19),2.31);snowstorm(c,p);swirl(p,false,1.87,1.45);
  cue(c,.54,()=>{
   const origin=new THREE.Vector3(-9,2.03,-1.56);
   const fly=t=>at(origin,t*18,1.54*Math.sin(t*Math.PI)+.39*Math.sin(t*10));
   sprite(deer(),origin,3.66,2.08,(k,m)=>{
    m.position.copy(fly(k));m.material.rotation=.12*Math.cos(k*7);
   },1.5,178);
   trail(false,2.27,.32,t=>fly(t));
   for(let i=0;i<20;i++)cue(c,i*.09,()=>burst(star,fly(i*.044),3,.32));
  });
  cue(c,1.06,()=>{cfFocus(-.33,.32,.37,1.69);team((q,i)=>cue(c,i*.085,()=>{
   const top=at(q,0,3.35);
   sprite(parcel(),top,.93,1.28,(k,m)=>{m.position.y-=3.35*k*k;m.material.rotation=.39*Math.cos(k*6);},1.5);
  }));});
  cue(c,2.32,()=>team(q=>{burst(snow,q,6,.46);glow(q,gold,1.54,.48);}));
 },
 strike(p,life,heavy,i){
  const q=at(p,(i%2?1:-1)*(heavy?.66:1.24),heavy?3.36:2.21);
  sprite(heavy?parcel():snow(),q,heavy?1.23:.79,life+.06,(k,m)=>{
   const f=sat(k*(life+.06)/life);
   m.position.lerpVectors(q,p,f*f);m.material.rotation=(1-f)*1.87;
  },heavy?1.5:1);
  if(heavy)trail(false,life+.16,.16,t=>{const v=q.clone().lerp(p,t);v.x+=.38*Math.sin(t*tau);return v;});
 },
 impact(p){
  burst(snow,p,5,.39);burst(star,p,6,.32);fxRing(at(p,0,-p.y),gold,1.47,.38);
 },
 finish(p){
  swirl(p,false,1.12,.66);burst(star,p,11,.5);
  spin(snow,p,2.57,.57,1.24,205);
 }
};
const ocean={
 name:'sea',color:aqua,token:jelly,wait:2690,
 stS1(c,p){
  stagePlay(c,'sea:light');swirl(p,true,1.15,1.15);pearls(p,11,1.63,1.04);
  for(let i=-1;i<=1;i++)travel(jelly,at(p,i*.74,-1),at(p,i*1.03,1.47),1.05,1.11,.27);
 },
 stS2(c,p){
  stagePlay(c,'sea:dive');
  const t=T(),q=t&&point(t);
  if(!q||hasBuff(c,'stUlt')){swirl(p,true,1.68,.88);pearls(p,12,1.46,.93);return;}
  trail(true,.91,.79,(t,k)=>{const v=p.clone().lerp(q,t);v.y+=Math.sin(t*5.45-k*3)*.72;return v;});
  pearls(q,8,1.34,.83);
 },
 stUlt(c,p){
  stagePlay(c,'sea:call');cfFocus(p.x*.71,.16,-1.92,1.28);
  pearls(p,19,2.57,1.67);
  for(let i=0;i<9;i++)cue(c,.074*i,()=>{
   const q=at(p,Math.sin(3.53*i)*2.25,-1,i%2?-.53:.17);
   sprite(jelly(),q,.73+i%3*.27,1.84,(k,m)=>{
    m.position.y+=4*k;m.position.x+=.33*Math.sin(5*k+i);
    m.material.rotation=.15*Math.sin(9*k+i);
   },1.4,i%3?186:4100);
  });
  cue(c,.66,()=>{
   cfFocus(.15,.52,.64,2.19);
   const start=new THREE.Vector3(-10,1.05,-2.04);
   sprite(whale(),start,4.74,2.48,(k,m)=>{
    m.position.x+=20*k;m.position.y+=2.06*Math.sin(k*Math.PI);m.material.rotation=.38*Math.cos(k*Math.PI)-.12;
   },1.74,147);
   for(let i=0;i<3;i++)trail(true,2.34,.48+i*.19,(t,k)=>new THREE.Vector3(-9+t*18,1.12+i*.32+.53*Math.sin(9*t-6*k+i),-1.1+i*.38));
   for(let i=0;i<11;i++)cue(c,i*.16,()=>pearls(at(start,i*1.47),4,1.6,1.04));
  });
  cue(c,2.37,()=>team(q=>{swirl(q,true,.96,.83);glow(q,aqua,1.68,.57);}));
 },
 strike(p,life,heavy,i){
  const side=i%2?1:-1;
  if(heavy){
   trail(true,life+.31,1.06,(t,k)=>at(p,side*(t*3.65-1.83),-1.08+1.46*Math.sin(t*Math.PI)+k*.64,.25));
   sprite(jelly(),at(p,0,-1.21),1.23,life+.21,(k,m)=>{m.position.y+=k*2.15;m.position.x+=side*.34*Math.sin(k*6);},1.4,204);
  }else{
   const start=at(p,side*1.37,-1.08);
   arc(start,p,i%2?aqua:'#ab9cff',.75,.027,life+.06);
   travel(bubble,start,p,.46,life,.75);
  }
 },
 impact(p){
  pearls(p,6,1.08,.55);cfBurst(p,aqua,8,2,.134,{grav:2});
  fxRing(at(p,0,-p.y),aqua,1.42,.44);
 },
 finish(p){
  pearls(p,11,1.35,.88);
  for(const side of [-1,1])trail(true,.89,.79,t=>at(p,side*(1.35-t*1.86),-.91+2.84*t*t));
 }
};

const archive=StoneInversion;
const variants={stone_noel:winter,stone_abyss:ocean,stone_archive:archive};
const theme=()=>variants[skinOf('stone')];
function pose(a,v){
 if(v===archive)return StoneGesture.pose(a);
 const anim=a.anim;
 if(!anim||anim.dead||anim.act)return;
 const t=anim.t+anim.seed,b=a.rig.bones;
 const idle=(k,angle)=>{b[k].rotation.z=b[k].userData.rest+angle;};
 const sw=Math.sin(t*1.76);
 idle('head',.038*sw);idle('skirt',.038*Math.sin(t*1.86-.43));
 if(v===winter){
  for(const k of ['armUL','armUR','armLL','armLR'])idle(k,0);
  idle('legLL',.084*sw);
 }else{
  a.rig.mesh.position.y=.046+.038*sw;
  idle('armUL',.023*sw);idle('armLL',.04*Math.sin(t));
  idle('armUR',.056*Math.cos(t));idle('armLR',.028*sw);
 }
}
function token(v){
 const obj=new THREE.Sprite(new THREE.SpriteMaterial({map:v.token(),transparent:true,depthWrite:false,fog:false}));
 obj.userData.ax=1;obj.renderOrder=116;return obj;
}
function frame(a,u,dt,v){
 pose(a,v);
 if(v!==archive)loadEpic();
 if(v===archive){
  v.preloadCity();a.rig.uni.uGlowCol.value.set(v.color);
  if(a.psiSeed?.parent)a.psiSeed.position.copy(at(cfHand(u,'R'),-.21,.075));
  else a.psiSeed=null;
 }
 const active=u.alive&&hasBuff(u,'stUlt'),stance=u.alive&&hasBuff(u,'stStance');
 cfOrbit(a,dt,stance?u.alter:0,5,()=>token(v),{r:1.07,y:1.28,speed:active?2.65:1.04,scale:active?.47:.34});
 if(!a.skinWall){
  a.skinWall=Array.from({length:6},()=>{const m=token(v);a.extra.add(m);return m;});
 }
 a.skinWall.forEach((m,i)=>{
  m.visible=u.alive&&u.subOn&&i<u.subLayers;
  const r=(i-2.5)*.42;
  m.position.set(1.18*Math.cos(r),.62+.09*Math.cos(T3.t*3+i),1.23*Math.sin(r));
  m.scale.setScalar(.36);m.material.rotation=r;
 });
 const on=u.alive&&(active||performance.now()<(a.revealUntil||0));
 if(v===archive)return v.field(a,on,active,dt);
 if(!a.panorama&&!on)return;
 if(!a.panorama){a.panorama=backdrop(v===ocean);a.extra.add(a.panorama);}
 const m=a.panorama,uniforms=m.material.uniforms;
 if(panels)uniforms.map.value=panels;
 uniforms.aspect.value=T3.cam.aspect;uniforms.clock.value+=dt;
 const alpha=on&&panels?(performance.now()<a.revealUntil?1:.9):0;
 uniforms.fade.value+=(alpha-uniforms.fade.value)*sat(dt*6*timeScale());
 m.visible=uniforms.fade.value>.01;
 if(!on||!vfxOn())return;
 a.motes=(a.motes||0)+dt;
 if(a.motes>.15){
  a.motes=0;
  const start=new THREE.Vector3(rnd2(-6,6),v===winter?4.7:0,rnd2(-3,1));
  travel(v===winter?snow:bubble,start,at(start,.84,v===winter?-5:4.7),rnd2(.11,.24),2.64,.21,3);
 }
}
const base=CHARFX.stone;
const cast={};
for(const [key,original] of Object.entries(base.cast)){
 cast[key]=function(c){
  const v=theme();if(!v)return original.call(base.cast,c);
  const p=point(c),a=actorOf(c);if(!p||!a)return;
  if(v!==archive)loadEpic();
  if(key==='stUlt')a.revealUntil=performance.now()+cfLife(v.wait/1000+.13)*1000;
  v[key](c,p);
 };
}
CHARFX.stone={
 ...base,cast,
 get stageOnly(){return !!theme()||base.stageOnly;},
 get ultWait(){return theme()?.wait||base.ultWait;},
 frame(a,u,dt){
  const v=variants[a.rk];if(!v)return base.frame(a,u,dt);
  frame(a,u,dt,v);
 },
 hit(c,t,opt,hurt){
  const v=theme();if(!v)return base.hit(c,t,opt,hurt);
  const p=point(t);if(!opt.quake||!p)return false;
  const sub=opt.label==='替代工程',boost=hasBuff(c,'stUlt');
  const times=boost?ST_RAIN(sub?ST_HITS+2:ST_HITS):[sub?350:235];
  if(v===archive&&!sub)return v.riposte(c,t,p,times,hurt);
  if(!sub&&cfOnce('stWardrobe',180/timeScale()))stagePlay(c,v.name+':counter');
  if(v===archive)v.suspend(t,times[times.length-1]/1000,boost?.52:.32,-.19);
  times.forEach((ms,i)=>{
   const last=i===times.length-1,fly=Math.min(ms,boost?185:310);
   const aim=v===archive&&!last?at(p,-.19,.52):p;
   cue(c,(ms-fly)/1000,()=>v.strike(aim,fly/1000,last,i));
   cue(c,ms/1000,()=>{
    cfFlash(aim,v.color,last?1.84:.66,.18);
    if(v===archive)v.impact(aim,last,i);
    else if(last){v.impact(p);if(cfOnce('stEpicHit',128/timeScale()))threeShake(boost?.31:.17);}
    if(!i||last)hurt();
   });
  });
  return true;
 },
 finish(c,t){
  const v=theme(),p=point(t);if(!v||!p)return false;
  v.finish(p,c);cfFlash(p,v.color,v===archive?1.45:2.81,.41);stagePlay(t,'crit');
  if(v!==archive&&cfOnce('stWardrobeFinal'))threeShake(.55);
  return true;
 }
};
T3.hooks.push(()=>{
 if(T3.mode==='battle')return;
 for(const a of T3.actors.values())if(variants[a.rk])pose(a,variants[a.rk]);
});
})();
