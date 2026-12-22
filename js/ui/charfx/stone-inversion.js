'use strict';
// 萬有逆引。時間皆為一倍速秒數，僅修改渲染層。
const StoneInversion=(()=>{
const {tau,sat,point,at,team,cue,sprite,mesh,beam,arc}=Choreo;
const {motif}=StageProps;
const mint='#54ffc2',gold='#ffcb66';
const ease=x=>{const u=sat(x);return u*u*(3-2*u);};
// file:// 也可載入城市貼圖，只有這套造型上場才會下載。
let loadingCity=false,city;
function preloadCity(){
 if(loadingCity)return;
 loadingCity=true;
 loadCounterArt();
 const script=document.createElement('script');
 script.src='assets/bg/stone-inversion.js';
 script.onload=()=>new THREE.TextureLoader().load(STONE_INVERSION,map=>{
  map.encoding=THREE.sRGBEncoding;
  city=map;
 });
 document.head.appendChild(script);
}



// 城市與地面共用一個全螢幕材質，沿著風眼扭曲天際線。地面以反向取樣形成倒影。
const screenVertex=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,.999,1.);}
`;
function skyline(){
 const material=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{sky:{value:T3.glowTex},time:{value:0},alpha:{value:0},force:{value:0},aspect:{value:1}},
  vertexShader:screenVertex,
  fragmentShader:`
   uniform sampler2D sky;
   uniform float time,alpha,force,aspect;
   varying vec2 vUv;
   float hash(vec2 v){return fract(sin(dot(v,vec2(41.23,82.71)))*3491.7);}
   void main(){
    vec2 q=vec2((vUv.x-.5)*min(2.15,aspect),vUv.y-.393);
    float d=abs(q.y);
    vec2 st=vec2(.5+.424*q.x,.252+d*1.19);
    if(q.y<0.){
     float f=sin(117.*d+q.x*15.-4.*time)+.62*sin(251.*d-31.*q.x+time*2.);
     st.x+=.012*f+.035*d*hash(floor(q*vec2(23.,342.)));
     st.y+=.026*f;
    }
    vec2 p=(st-vec2(.69,.705))*vec2(2.,1.);
    float r=length(p);
    float twist=(.32+.25*force)*exp(-3.*r)*sin(time*1.4-r*6.);
    st+=vec2(-p.y*.5,p.x)*twist;
    vec3 col=texture2D(sky,clamp(st,.002,.998)).rgb;
    col*=.8+.16*force;
    if(q.y<0.){
     float rip=length(vec2(q.x-.18,q.y*3.8));
     float b=sin(rip*28.-time*3.+sin(q.x*23.));
     col=col*vec3(.28,.46,.59)+vec3(.01,.052,.094);
     col+=vec3(.09,.65,.49)*pow(.5+.5*b,9.)*.52*exp(-1.2*rip);
    }
    col+=vec3(.06,.42,.34)*exp(-18.*d);
    col*=1.-.62*smoothstep(.23,.78,length(vUv-.5));
    gl_FragColor=vec4(col,alpha);
   }`
 });
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 m.renderOrder=10;m.frustumCulled=false;return m;
}

// 用同一個引力透鏡畫指尖小核心、夾擊點和大招的黑洞。盤面與光子環分開著色。
function lens(p,r,life,tilt,order=180){
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{time:{value:0},fade:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 vUv;
   uniform float time,fade;
   void main(){
    vec2 p=(vUv-.5)*vec2(7.,4.);
    float r=length(p),a=atan(p.y,p.x);
    float rim=abs(r-.79);
    float side=sin(a*3.+time*7.+sin(a*7.-time*8.));
    float halo=exp(-4.5*rim)*(.73+.24*side)+1.2*exp(-56.*rim);
    float mask=smoothstep(.73,.8,r);
    vec2 v=vec2(p.x,(p.y-.16*exp(-2.*p.x*p.x))*4.5);
    float d=length(v),phi=atan(v.y,v.x);
    float swirl=phi*4.-d*13.+time*11.;
    float noise=sin(swirl+sin(swirl*2.25+d*19.))*.5+.5;
    float bands=.5+.5*sin(d*59.+sin(phi*5.-time*9.)+noise*3.);
    float disc=exp(-abs(d-1.27)*1.38)*(.24+noise*.72+pow(bands,4.)*.84);
    float beam=exp(-abs(p.y)*29.)*smoothstep(.75,1.1,r)*(1.-smoothstep(1.,3.4,r));
    float corona=exp(-abs(r-.83-.055*side)*18.)*mask;
    disc+=.47*exp(-abs(r-.96)*7.)*pow(.5+.5*sin(107.*r+a*4.-time*7.+side),3.);
    vec3 c=vec3(.003,.008,.035)+vec3(.045,1.,.72)*(halo+corona*.43);
    c+=vec3(1.,.73,.23)*(disc*.84+.94*beam)*mask;
    c+=vec3(.88,1.,.94)*(exp(-rim*87.)+max(0.,disc-.62)*1.6)*mask;
    float alpha=max(1.-mask,halo*1.8+corona+disc+beam);
    gl_FragColor=vec4(c,fade*min(1.,alpha)*(1.-smoothstep(1.61,2.,abs(p.y))));
   }`
 });
 const m=new THREE.Mesh(new THREE.PlaneGeometry(7,4),mat);
 m.position.copy(p);m.rotation.z=tilt;
 cfFx(m,life,k=>{
  const open=1-(1-sat(k*3.6))**3,collapse=ease((k-.79)/.21);
  m.scale.setScalar(r*open*(1-collapse));
  m.rotation.z=tilt-.21*k+.25*collapse;
  mat.uniforms.time.value=k*life;
  mat.uniforms.fade.value=sat(k*9)*sat((1-k)*12);
 },order);
 return m;
}

// 高亮的十字星與細長衍射光，分別用於抓取瞬間和地面衝擊。
function flare(p,r,life,angle=0){
 const tex=cfTex('psiFlare',1024,256,(g,w,h)=>{
  g.translate(w/2,h/2);
  for(const [rot,len,width,c] of [[0,510,19,'#10ffbb'],[0,454,3,'#fff2a9'],[1.47,122,3,'#fffadc'],[-.72,85,1,'#98ffe0'],[.56,84,1,'#ffbc55']]){
   g.save();g.rotate(rot);g.scale(len,width);
   const light=g.createRadialGradient(0,0,0,0,0,1);
   light.addColorStop(0,'white');light.addColorStop(.14,c);light.addColorStop(1,'transparent');
   g.fillStyle=light;g.fillRect(-1,-1,2,2);g.restore();
  }
 });
 sprite(tex,p,r,life,(k,m)=>{
  m.material.rotation=angle;const s=1-(1-k)**5;
  m.scale.set(r*(.33+s)*4,r*(1-k*.63),1);
  m.material.opacity=sat(k*12)*(1-k*k);
 },4,6100).material.blending=THREE.AdditiveBlending;
}
function fragments(p,size,life,inward=false){
 const n=T3.mobile?46:98,geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(n*9),3),colors=[];
 for(let i=0;i<n;i++){
  const c=i%4?new THREE.Color(mint):new THREE.Color(gold);
  colors.push(c.r,c.g,c.b,.94,1,.86,c.r*.2,c.g*.3,c.b*.32);
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const m=mesh(geo,'white',life,(k,o)=>{
  o.position.copy(p);
  for(let i=0;i<n;i++){
   const u=sat((k-i%9*.017)*1.2),f=inward?1-u*u:1-(1-u)**3;
   const a=i*2.4+(inward?u*1.8:.12*f),x=Math.cos(a),y=Math.sin(a);
   const d=size*(.29+i*31%67/92)*f,w=.006+size*.002*(i%3),z=Math.sin(i*35)*d*.66;
   const l=size*(i%5?.08:.25)*Math.sin(Math.PI*u);
   pos.setXYZ(i*3,x*d-y*w,y*d+x*w,z);
   pos.setXYZ(i*3+1,x*d+y*w,y*d-x*w,z);
   pos.setXYZ(i*3+2,x*(d+l),y*(d+l),z);
  }
  pos.needsUpdate=true;
 },5130);
 m.frustumCulled=false;m.material.vertexColors=true;m.material.blending=THREE.AdditiveBlending;
}

// 收束的弧形衝擊面，外緣亮、中心半透明。弧上分叉的電流隨位移拖出殘影。
function pressure(p,angle,r,life,closing,order=5220){
 const tex=cfTex('psiCrescent',512,512,g=>{
  g.translate(256,256);
  for(let i=0;i<54;i++){
   const t=i/54,a=.61+.62*Math.sin(i*3.61)**2,d=218-84*t*t;
   g.beginPath();g.arc(0,0,d,-a+i%5*.086,a-i%4*.07);
   g.lineWidth=i===0?5:i%4?1:9;
   g.strokeStyle=i===0?'#ffffff':i%7?'#21ffbc':'#ffe882';
   g.globalAlpha=i===0?1:(1-t)**2*(i%4?.87:.25);g.shadowColor='#00ffbb';g.shadowBlur=i===0?19:5;g.stroke();
  }
  g.globalAlpha=.66;g.lineWidth=1.5;g.strokeStyle='white';
  for(let i=0;i<8;i++){
   g.rotate(.23);g.beginPath();g.moveTo(145,-141);
   for(let j=1;j<10;j++)g.lineTo(145-5*j+9*Math.sin(i+j*11),-141+5*j+12*Math.sin(i*j*7));
   g.stroke();
  }
 });
 sprite(tex,p,r,life,(k,m)=>{
  const d=closing?1-k**2:1-(1-k)**4;
  m.scale.setScalar(r*(.26+2.18*d));
  m.material.rotation=angle+(closing?1-d:d)*.32;
  m.material.opacity=.78*sat(k*8)*sat((1-k)*7);
 },1,order).material.blending=THREE.AdditiveBlending;
}
// 落雷從地表分叉向上，保留中心的金白亮線。
function bolt(p,h,life){
 const tex=cfTex('psiBolt',384,1024,(g,w,height)=>{
  g.translate(w/2,height);g.lineJoin='round';
  for(let i=0;i<12;i++){
   const branch=new Path2D(),dir=i%2?1:-1;
   branch.moveTo(0,0);
   for(let j=1;j<=48;j++){
    const f=j/48;
    const n=(Math.sin(j*.63)+.52*Math.cos(j*1.6)+.41*Math.sin(j*3.57))*19;
    const split=i?dir*Math.max(0,f-(i%6)*.11)*(120+Math.cos(i*34)*110)+Math.sin(j*2.51+i)*11:0;
    branch.lineTo((n+split)*Math.min(1,f*7),-height*f);
   }
   for(const [c,width,blur] of [[i%3?mint:gold,i?3:14,21],['#fffce5',i?1:4,5]]){
    g.strokeStyle=c;g.shadowColor=c;g.shadowBlur=blur;g.lineWidth=width;g.stroke(branch);
   }
  }
 });
 sprite(tex,at(p,0,h/2),h,life,(k,m)=>{
  m.scale.set(h*.42*(1-.55*k),h,1);
  m.material.opacity=(1-k)**2*(.8+.2*Math.cos(k*19));
 },.42,5350).material.blending=THREE.AdditiveBlending;
}
function shield(p,life){
 const m=mesh(new THREE.SphereGeometry(1,48,28),mint,life,(k,o)=>{
  const u=1-(1-sat(k*2.9))**3;o.position.copy(p);
  o.scale.set(1.31*u,1.57*u,1.22*u);
  o.material.opacity*=.78;
 },4080);
 m.material.side=THREE.FrontSide;m.material.blending=THREE.AdditiveBlending;
 m.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 nv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnv=normalMatrix*normal;');
  s.fragmentShader='varying vec3 nv;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`
   vec3 n=normalize(nv);
   float rim=pow(1.-abs(n.z),2.5);
   float wave=pow(.5+.5*sin(39.*n.y+6.*n.x),12.);
   gl_FragColor.rgb+=vec3(.84,.38,.14)*wave;
   gl_FragColor.a*=.048+rim*2.42+wave*.14;`);
 };
}
function camera(c,p,center,life){
 const a=actorOf(c),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const target=p.clone(),eye=p.clone(),look=p.clone();
 // 視線隨手勢越過隊列，再沿重力井下墜。相機的軌道和注視點分開求值。
 cfFx(new THREE.Group(),life,k=>{
  if(reduce||T3.mode!=='battle'||actorOf(c)!==a)return;
  const cam=T3.cam,t=k*life,e=(start,d)=>ease((t-start)/d);
  const push=e(0,.86),flight=e(.87,.94),orbit=e(1.42,1.22),drop=e(2.51,.36),back=e(2.85,.62);
  const hand=cfHand(c,'R');
  target.copy(p);target.y+=.67;
  if(hand)target.lerp(hand,.38*push);
  target.lerp(at(center,0,1.84+.69*orbit-1.72*drop),flight);
  const angle=-.29+.46*push+.21*flight-.78*orbit+.42*drop;
  const dist=4.36-1.88*push+5.99*flight-2.33*orbit+1.37*drop+3.6*back+Math.max(0,1.38-cam.aspect)*2.2;
  eye.copy(target);eye.x+=Math.sin(angle)*dist;eye.z+=Math.cos(angle)*dist;
  eye.y+=.47-.82*push+1.42*flight+1.61*orbit-1.8*drop+back;
  const weight=e(0,.46)*(1-e(2.89,.58));
  cam.position.lerp(eye,weight);cam.lookAt(look.copy(T3.camLook).lerp(target,weight));
  cam.rotateZ((.054-.14*push+.21*flight-.32*orbit+.2*drop)*weight);
  cam.updateMatrixWorld();
 });
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,vertexShader:screenVertex,uniforms:{t:{value:0}},
  fragmentShader:`varying vec2 vUv;uniform float t;
   void main(){
    vec2 p=vUv-.5;
    float a=atan(p.y,p.x),d=length(p);
    float lines=pow(.5+.5*sin(a*172.+sin(71.*a)*6.+t*9.),10.);
    float fade=smoothstep(0.,.24,t)*(1.-smoothstep(2.95,3.46,t));
    float border=smoothstep(.5-.061*fade,.502-.061*fade,abs(p.y));
    float pressure=smoothstep(2.26,2.72,t)*(1.-smoothstep(2.72,2.86,t));
    float impact=exp(-abs(t-2.84)*10.);
    float speed=lines*smoothstep(.19,.66,d)*(.16+impact);
    vec3 color=mix(vec3(.002,.005,.02),vec3(.25,1.,.72),min(1.,speed+impact));
    gl_FragColor=vec4(color*(1.-border),max(border,fade*(.62*smoothstep(.23,.75,d)+pressure*.39+impact*.23+speed)));
   }`
 });
 const bars=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 bars.frustumCulled=false;
 cfFx(bars,life,k=>mat.uniforms.t.value=k*life,150000);
}
function field(a,on,active,dt){
 if(!a.panorama&&!on)return;
 if(!a.panorama){a.panorama=skyline();a.extra.add(a.panorama);}
 const m=a.panorama,u=m.material.uniforms;
 if(city)u.sky.value=city;
 u.force.value=active?.32:1;u.aspect.value=T3.cam.aspect;
 u.time.value+=dt*(active?.56:timeScale());
 u.alpha.value+=((on&&city?(active?.96:1):0)-u.alpha.value)*sat(dt*timeScale()*8);
 m.visible=u.alpha.value>.01;
 if(!on||!vfxOn())return;
 a.stDust=(a.stDust||0)+dt;
 if(a.stDust>.12){
  a.stDust=0;
  const start=new THREE.Vector3(rnd2(-6.7,6.7),.05,rnd2(-2,1.6));
  sprite(T3.glowTex,start,.14,1.95,(k,s)=>{
   s.position.y+=k*k*3.6;s.position.x+=Math.sin(3*k)*.59;
   s.material.color.set(start.x>0?gold:mint);s.scale.set(.067,.29,.1);s.material.rotation=.2-.6*k;
  });
 }
}
const shard=motif('psiShard',['#09283c','M-86 16L-46 -80L40 -99L87 12L-10 98Z'],
 ['#4ab9a1','M-86 16L-46 -80L40 -99L-15 -8Z'],[mint,'M-86 16L-46 -80L40 -99L87 12L-10 98ZM-86 16L-15 -8L40 -99M-15 -8L-10 98',9]);
function rock(life,size,i,move){
 const geo=new THREE.DodecahedronGeometry(1),pos=geo.attributes.position,colors=[];
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
  const scale=.92+.26*Math.sin(6*x+3*y+8*z+i);
  pos.setXYZ(j,scale*x,scale*y,scale*z);
  const light=geo.attributes.normal.getY(j)*.5+.5;
  colors.push(.006+.22*light**6,.014+.48*light**5,.048+.32*light**4);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const m=mesh(geo,'#ffffff',life,(k,o)=>{
  o.scale.set(size,size*(.47+i%4*.19),size*.73);
  o.rotation.set(i*.55+k*3,i+k*4,i*2.2-k*3);
  move(k,o);
  o.children.forEach(edge=>edge.material.opacity=o.material.opacity*.56);
 },4800);
 m.material.vertexColors=true;m.material.side=THREE.FrontSide;
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo,62),new THREE.LineBasicMaterial({color:i%4?mint:gold,transparent:true,opacity:0,depthWrite:false,fog:false}));
 edges.renderOrder=4801;m.add(edges);
}
// Ribbon vertices spiral up from the floor and fold inwards as the hand closes.
function vortex(p,r,h,life,count){
 const n=48;
 for(let i=0;i<count;i++){
  const geo=new THREE.PlaneGeometry(1,1,n,1),pos=geo.attributes.position;
  const band=mesh(geo,i%3?mint:'#d7fff5',life,(k,m)=>{
   m.position.copy(p);
   const open=sat(k*3.6)*(1-sat((k-.78)/.22)**2);
   for(let j=0;j<=n;j++){
    const u=j/n,f=(i%4+u*2.4)/5.4,angle=i*2.4+u*5.1+8*k+6*k*k;
    const radius=r*(.46+.65*f)*open,thickness=r*(i%3?.012:.005)*Math.sin(u*Math.PI);
    const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius*.67;
    const y=h*open*(f+.08*Math.cos(angle*2+k*4))+.06;
    pos.setXYZ(j,x,y+thickness,z);pos.setXYZ(j+n+1,x,y-thickness,z);
   }
   pos.needsUpdate=true;
  },i%3?160:4900,i%3?.51:.68);
  band.material.blending=THREE.AdditiveBlending;band.frustumCulled=false;
 }
}
function uproot(p,r,h,life,n){
 for(let i=0;i<n;i++){
  const a=i*2.4,d=r*(.55+.5*(i*17%23)/23),lift=h*(.27+.72*(i*13%19)/19);
  rock(life,r*(i%5===0?.132:.032+.018*(i%4)),i,(k,m)=>{
   const u=sat((k-.016*(i%8))*2.74),fall=sat((k-.76)/.24)**2;
   const angle=a+4.2*k*k+1.4*k,rad=d*(1-.31*u+.33*fall);
   m.position.set(p.x+Math.cos(angle)*rad,p.y-.14+((1-(1-u)**3)*lift+.13*Math.sin(10*k+i))*(1-fall),p.z+Math.sin(angle)*rad*.62);
  });
 }
}
// Stage rebuilds these transforms every frame. Never change combat positions or statuses.
function suspend(t,life,height,dx){
 const a=actorOf(t);if(!a)return;
 cfFx(new THREE.Group(),life,k=>{
  if(actorOf(t)!==a||a.anim?.dead)return;
  const rise=sat(k*2.5),fall=sat((k-.73)/.27);
  const u=rise*rise*(3-2*rise)*(1-fall**3);
  a.group.position.y+=height*u;
  a.group.position.x+=dx*u;
  if(life>1.5){
   const phase=k*5.1+dx*1.25;
   a.group.position.z+=.68*Math.sin(phase)*u;
   a.group.position.x+=.51*Math.cos(phase)*u;
   a.group.position.y+=.23*Math.sin(phase*1.6)*u;
  }
  if(a.rig){
   a.rig.mesh.rotation.z+=u*(dx*.38+.14*Math.sin(7*k));
   a.rig.uni.uGlowCol.value.set(mint);a.rig.uni.uGlow.value=Math.max(a.rig.uni.uGlow.value,u);
  }
 });
}
function quake(q,r){
 fxRing(q,mint,r,.49);
 for(let i=0;i<6;i++){
  const a=i*tau/6+.14;
  cfCrack(q,at(q,Math.cos(a)*r,0,Math.sin(a)*r*.67),mint,.72,.046);
 }
 cfBurst(q,mint,16,3,.16,{grav:7});
}
// 每輪反擊共享一次鏡頭和一個落點，只有受擊動作和跳字逐敵人處理。
const gestures=['pluck','sweep','drop'];
let counterSheet;
function loadCounterArt(){
 const sc=document.createElement('script');
 sc.src='assets/bg/stone-riposte.js';
 sc.onload=()=>new THREE.TextureLoader().load(STONE_RIPOSTE,tex=>{
  tex.minFilter=THREE.LinearFilter;
  tex.generateMipmaps=false;
  counterSheet=tex;
 });
 document.head.appendChild(sc);
}
// 一棟樓分成數個可獨立斷裂的樓段。窗戶、柱、樓板和天台裝置合併成每段一個網格。
let cube;
function storey(level,count,style){
 if(!cube)cube=new THREE.BoxGeometry(1,1,1).toNonIndexed();
 const {position,normal,uv}=cube.attributes,xyz=[],normals=[],coords=[],tints=[];
 const w=1.04+(style===1?.18:0),d=.9,h=.78;
 function box(x,y,z,sx,sy,sz,tint,glass=false){
  for(let i=0;i<position.count;i++){
   const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
   xyz.push(x+position.getX(i)*sx,y+position.getY(i)*sy,z+position.getZ(i)*sz);
   normals.push(nx,ny,nz);
   if(glass&&!ny){
    const u=uv.getX(i)*(nx?.7:1)+.1*((level*3+style)%7);
    coords.push(u,(level+uv.getY(i))*.5);
   }else coords.push(-1,-1);
   tints.push(...tint);
  }
 }
 const steel=[.075,.15,.22],rim=[.35,.59,.63],light=[.22,1,.74];
 box(0,0,0,w,h,d,steel,true);
 box(0,h*.5,0,w+.042,.042,d+.045,steel);
 for(const s of [-1,1]){
  for(const t of [-1,1])box(s*w/2,0,t*d/2,.044,h,.044,rim);
  box(w/2*s,0,0,.05,h,.073,steel);
  box(-.31*w*s,0,d*.5,.047,h,.042,steel);
  if(style===1)box(w*.5*s,.24,0,.072,.042,d+.08,rim);
  if(style===2)box(0,.2,s*d/2,.104,.4,.09,steel);
 }
 if(level===count-1){
  // 天台女兒牆、機房、航空障礙燈。
  box(0,.41,0,w+.066,.044,d+.07,light);
  box(0,.48,0,w*.82,.14,d*.86,steel);
  box(-.12,.62,-.08,.52,.17,.46,rim);
  for(let j=0;j<4;j++)box(.28,.56,-.32+j*.19,.18,.09,.13,steel);
  for(const s of [-1,1]){
   box(.28*s,.8,-.15,.026,.63,.025,rim);
   box(.28*s,1.12,-.15,.042,.064,.042,[1,.12,.033]);
  }
  if(style!==1){
   box(0,.93,.08,.074,.67,.064,steel);box(0,1.36,.08,.025,.33,.025,rim);
   box(0,1.53,.08,.052,.065,.052,[1,.18,.06]);
  }
 }else if(!level){
  box(0,-.41,0,w+.12,.12,d+.12,steel);
  for(let j=0;j<8;j++){
   const length=.12+.23*(j*7%5)/5;
   box((j%4-1.5)*.29,-.43-length/2,j<4?.34:-.34,.039,length,.045,rim);
  }
 }else if(level%2===0){
  box(0,.335,0,w+.058,.025,d+.061,light);
 }
 const geo=new THREE.BufferGeometry();
 for(const [key,data,n] of [['position',xyz,3],['normal',normals,3],['uv',coords,2],['color',tints,3]])
  geo.setAttribute(key,new THREE.Float32BufferAttribute(data,n));
 return geo;
}
function towerMaterial(style){
 return new THREE.ShaderMaterial({
  uniforms:{facade:{value:counterSheet||T3.glowTex},pulse:{value:0},opacity:{value:1},variant:{value:style}},
  transparent:true,depthWrite:false,vertexColors:true,
  vertexShader:`
   varying vec2 st;varying vec3 paint,n;varying float alt;
   void main(){
    st=uv;paint=color;n=normalize(normalMatrix*normal);
    vec4 world=modelMatrix*vec4(position,1.);alt=world.y;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   uniform sampler2D facade;uniform float pulse,opacity,variant;
   varying vec2 st;varying vec3 paint,n;varying float alt;
   void main(){
    if(alt<0.)discard;
    vec3 col=paint;
    if(st.x>=0.){
     vec3 tex=texture2D(facade,fract(st)).rgb;
     col=mix(tex,tex.bgr,variant*.18);
     col+=vec3(.01,.08,.12)*smoothstep(.6,.96,fract(st.x*.43-st.y*.87));
    }
    col*=.56+.48*max(0.,dot(n,normalize(vec3(-.49,.65,.58))));
    float sweep=exp(-abs(alt-pulse*5.)*5.);
    col+=vec3(.05,1.,.61)*(.16*sweep+.36*pow(1.-abs(n.z),3.));
    gl_FragColor=vec4(col,opacity);
   }`
 });
}
// 先按整棟樓的局部座標取姿勢，碰撞時鎖定各段的位置，接著分別做拋物線運動。
function skyscraper(p,beat,life,side,scale){
 const style=beat===3?(side===1?1:2):beat,count=style===1?6:5;
 const mat=towerMaterial(style),root=new THREE.Object3D(),blocks=[];
 const duration=life+(beat===3?.69:.4),spin=new THREE.Quaternion();
 const lean=new THREE.Euler(0,0,0,'ZXY'),axis=new THREE.Vector3(0,1,0);
 const mid=p.clone(),offset=new THREE.Vector3();
 for(let j=0;j<count;j++){
  const m=new THREE.Mesh(storey(j,count,style),mat);
  m.frustumCulled=false;
  root.add(m);blocks.push(m);
 }
 // 外輪廓有一層念力，沿著樓層帶出光痕。
 const edgeMat=new THREE.LineBasicMaterial({color:mint,transparent:true,depthWrite:false});
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(style===1?1.29:1.11,.78*count,.97)),edgeMat);
 edge.renderOrder=295;root.add(edge);
 cfFx(root,duration,k=>{
  const t=k*duration,f=sat(t/life),after=Math.max(0,t-life);
  const wind=ease(f/.48),fall=sat((f-.47)/.53)**2;
  let x,y,z,roll;
  if(beat===0){
   // 拔地而起，在頂點傾斜，屋頂橫貫敵陣。
   x=1.65-.57*wind-1.15*fall;y=.66+2.07*wind-2.14*fall;
   z=-1.8+.95*fall;roll=.14+.45*wind+.95*fall;
  }else if(beat===1){
   // 橫甩一棟公寓，從遠處旋入鏡頭。
   x=-4.22+4.96*f;y=2.8+.54*Math.sin(f*Math.PI)-2.09*f*f;
   z=-3.6+2.85*f;roll=-.92-.54*wind-.33*fall;
  }else if(beat===2){
   // 屋頂朝下，從高處沿斜線急墜。
   x=1.21-.6*wind-.84*fall;y=4.41-.79*wind-2.5*fall;
   z=-2.15+1.39*f;roll=2.61+.17*wind-.46*fall;
  }else{
   // 最後兩棟從左右對撞，斷面向外翻落。
   x=side*(3.24-1.88*f*f);y=2.48+.26*wind-1.55*fall;
   z=-1.54+side*.27;roll=side*(.28+.53*wind+.55*fall);
  }
  mid.set(p.x+x,p.y+y,p.z+z);
  lean.set(.18+.22*Math.sin(f*4+side),.52+side*f*.69,roll);
  spin.setFromEuler(lean);axis.set(0,1,0).applyQuaternion(spin);
  mat.uniforms.opacity.value=sat(t/.047)*(1-ease((k-.78)/.22));
  mat.uniforms.pulse.value=1-f;
  edge.position.copy(mid);edge.quaternion.copy(spin);edge.scale.setScalar(scale);
  edgeMat.opacity=.9*sat(t/.04)*(1-sat(after/.06));
  for(let j=0;j<count;j++){
   const m=blocks[j],d=j-(count-1)/2;
   const b=Math.max(0,after-.013*Math.abs(d));
   const dir=Math.sin(j*14.6+beat);
   offset.copy(axis).multiplyScalar(d*.78*scale);
   m.position.copy(mid).add(offset);
   m.position.x+=(d*1.96+dir*2.7)*b;
   m.position.y=Math.max(.06,m.position.y+(dir*2.86+1.5)*b-24*b*b);
   m.position.z+=Math.cos(7.2*j)*3.4*b;
   m.scale.setScalar(scale*(1-.45*ease(b/.33)));
   m.quaternion.copy(spin);m.rotateZ(dir*b*5.8);m.rotateX(b*(j-2)*3.5);
   m.renderOrder=206+Math.round(m.position.z*8);
  }
 },196);
}
// 靈壓持續到最後一輪收招，連發中避免反覆切鏡、重疊暗幕。
function pressureField(a,center,life,beat,solo){
 let f=a.psiField;
 if(!f?.screen.parent){
  const u={amount:{value:0},warm:{value:0},time:{value:0},origin:{value:new THREE.Vector2()},aspect:{value:1}};
  const mat=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:false,uniforms:u,vertexShader:screenVertex,
   fragmentShader:`
    varying vec2 vUv;
    uniform vec2 origin;
    uniform float amount,warm,time,aspect;
    void main(){
     vec2 p=(vUv-origin)*vec2(aspect,1.);
     float a=atan(p.y,p.x),d=length(p);
     float r=sin(117.*a+sin(39.*a)*3.+d*1.6);
     float rays=pow(.5+.5*r,14.)*(.42+.58*pow(.5+.5*sin(31.*a+time*8.),3.));
     float mask=smoothstep(.19,1.07,length(vUv-.5)*1.85);
     vec3 tint=mix(vec3(.06,.86,.61),vec3(.98,.55,.09),warm);
     vec3 col=vec3(.008,.016,.069)+tint*(rays*.59*mask+.37*exp(-5.*d));
     gl_FragColor=vec4(col,amount*(.36+.53*mask));
    }`
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  screen.frustumCulled=false;
  f=a.psiField={screen,u,focus:center.clone(),amount:0,elapsed:0};
  // 每輪刷新同一個倒數，讓舞台照常回收網格。
  cfFx(screen,life+.51,()=>{},49);
  const fx=f.fx=T3.fx[T3.fx.length-1];
  fx.step=(k,dt)=>{
   if(T3.mode!=='battle'||!T3.actors.has(a.uid)){screen.visible=false;return;}
   const step=dt*timeScale();
   f.elapsed+=step;
   f.amount=Math.min(1,f.amount+step*7.4);
   const power=f.amount*ease((1-k)*2.26);
   f.focus.lerp(f.goal,sat(step*10));
   const cam=T3.cam,portrait=cam.aspect<1;
  const zoom=power*(portrait?.36:1)*(f.solo?1.95:1.38);
   cam.position.z-=zoom;
   const pan=power*(portrait?.12:.32)*f.focus.x;
   cam.position.x+=pan;
   cam.lookAt(at(T3.camLook,pan,.32*power));
   cam.rotateZ(.027*power*Math.sin(f.elapsed*6.7));
   cam.updateMatrixWorld();
   const ndc=at(f.focus,0,1.43).project(cam);
   u.origin.value.set(.5+.5*ndc.x,.5+.5*ndc.y);
   u.amount.value=power;u.time.value=f.elapsed;u.aspect.value=cam.aspect;
   u.warm.value+=(f.warm-u.warm.value)*sat(step*13);
  };
 }
 f.goal=center;f.solo=solo;f.warm=beat===1?1:0;
 f.fx.t=0;f.fx.life=cfLife(life+.51);
}

// 衝擊掀起的岩片繞敵陣公轉，最後循拋物線落回地面。
function eject(p,r,life,boost){
 const count=T3.mobile?10:boost?23:16;
 for(let i=0;i<count;i++){
  const a=i*2.4,h=(.44+1.34*(i*13%21)/21)*(boost?1.25:1);
  rock(life,.045+.12*(i%7)/7,i,(k,m)=>{
   const f=sat((k-.012*(i%8))*1.11),angle=a+.73*f;
   const d=r*(.21+(.6+.31*Math.sin(i*5))*f);
   m.position.set(p.x+d*Math.cos(angle),.02+4*h*f*(1-f),p.z+d*Math.sin(angle)*.69);
   m.scale.y*=1.72;
  });
 }
}

// 碎玻璃共用一個幾何，按拋射角和重力分散。
function wreckage(p,width,final){
 const n=T3.mobile?44:96,geo=new THREE.BufferGeometry();
 const pos=new THREE.Float32BufferAttribute(new Float32Array(n*9),3),colors=[];
 for(let j=0;j<n;j++){
  const c=j%3===0?[.96,.66,.25]:[.51,1,.96];
  colors.push(...c,...c,.05,.18,.27);
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const shards=mesh(geo,'white',final?.76:.51,k=>{
  for(let j=0;j<n;j++){
   const angle=2.4*j,d=(.2+(.41+j%7*.059)*k)*width*.64;
   const x=p.x+Math.cos(angle)*d,y=.08+Math.max(0,k*(2+j%11-10*k)),z=p.z+Math.sin(angle)*d*.62;
   const a=angle+12*k,w=.016+.009*(j%4);
   pos.setXYZ(j*3,x,y,z);pos.setXYZ(j*3+1,x+w*Math.sin(a),y+w*Math.cos(a),z+w);
   pos.setXYZ(j*3+2,x+w*2*Math.cos(a),y-w*2*Math.sin(a),z);
  }
  pos.needsUpdate=true;
 },4880,.93);
 shards.material.vertexColors=true;shards.frustumCulled=false;
 const dust=cfTex('psiDust',256,256,g=>{
  for(let i=0;i<36;i++){
   const x=128+Math.cos(i*2.4)*i*2,y=128+Math.sin(i*2.4)*i*1.6;
   const s=g.createRadialGradient(x,y,0,x,y,54);
   s.addColorStop(0,'#bdd3e5b0');s.addColorStop(.52,'#58647766');s.addColorStop(1,'#27395300');
   g.fillStyle=s;g.fillRect(0,0,256,256);
  }
 });
 for(let i=-4;i<=4;i++){
  sprite(dust,p,1,final?.8:.49,(k,m)=>{
   m.position.x+=i*width*(.052+.084*k);m.position.y+=.19+k*(.66+.26*Math.sin(i*13));
   m.material.rotation=i+k*.56;m.material.opacity*=.74*(1-k);
   m.scale.setScalar(.61+2.34*k);
  },1,i%2?3900:314);
 }
}
function wave(c,targets,beat,life,boost){
 const a=actorOf(c);if(!a||!targets.length||T3.mode!=='battle')return;
 const center=targets.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).divideScalar(targets.length);
 center.y=0;
 const span=Math.max(...targets.map(p=>Math.abs(p.x-center.x)));
 const width=Math.min(8,Math.max(5.35,span*2+4.23));
 pressureField(a,center,life,beat,targets.length===1);
 for(const dir of beat===3?[-1,1]:[beat===1?-1:1]){
  skyscraper(center,beat,life,dir,Math.min(1.12,.95+span*.074));
 }
 for(let j=0;j<3;j++){
  const start=at(center,beat===1?-5:2.6-j*.53,beat===0?.1:4.65,-1.3);
  stream([start,at(start,0,beat===0?3.7:-1),at(center,-2+j*2,3.41,-1),at(center,j-1,.24)],life+.14,.045,false,188);
 }
 if(beat===0)eject(center,width*.42,life+.14,boost);
 cue(c,life,()=>{
  wreckage(center,width,beat===3);
  quake(center,width*.52);
  flare(at(center,0,.41),width*.35,.29,.03);
  threeShake(beat===3?.56:beat===2?.43:.27);
 });
}
// 同步結算的所有目標先收齊，再於本幀結束前播放一次大範圍演出。
function gather(c,p,life,boost,final=false){
 const a=actorOf(c);if(!a)return 0;
 const key=final?'psiFinal':'psiRound';
 if(!a[key]){
  const beat=final?3:a.psiNext||0;
  const targets=a[key]={beat,points:[]};
  if(!final){
   a.psiNext=(beat+1)%3;
   stagePlay(c,'psi:'+gestures[beat]);
   cue(c,.082,()=>{
    flare(cfHand(c,beat===1?'L':'R'),.89,.26,beat===1?.15:-.34);
    if(beat===2)flare(cfHand(c,'L'),.71,.27,.43);
   });
  }
  const collect=final?fn=>setTimeout(fn,0):queueMicrotask;
  collect(()=>{
   a[key]=null;
   if(actorOf(c)===a)wave(c,targets.points,beat,life,boost);
  });
 }
 a[key].points.push(p.clone());
 return a[key].beat;
}
// 沿三次曲線推進帶狀光刃。切線決定寬度方向，尾端收細，亮邊和暗部採不同顏色。
function stream(points,life,width,warm=false,order=5100){
 const curve=new THREE.CubicBezierCurve3(...points),n=28,geo=new THREE.PlaneGeometry(1,1,n,2);
 const pos=geo.attributes.position,colors=[];
 for(let i=0;i<3;i++)for(let j=0;j<=n;j++){
  if(i===1)colors.push(1,1,.86);
  else if(warm)colors.push(.87,.25,.014);
  else colors.push(.01,.74,.48);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const p=new THREE.Vector3(),t=new THREE.Vector3();
 const band=mesh(geo,'white',life,(k,m)=>{
  const head=1-(1-sat(k/.72))**2,tail=ease((k-.21)/.79);
  for(let j=0;j<=n;j++){
   const u=j/n,q=tail+(head-tail)*u;
   curve.getPoint(q,p);curve.getTangent(q,t);
   const w=width*Math.sin(Math.PI*u)*(.12+u)*Math.min(1,(head-tail)*5);
   for(let i=0;i<3;i++)pos.setXYZ(i*(n+1)+j,p.x+(i-1)*t.y*w,p.y-(i-1)*t.x*w,p.z);
  }
  pos.needsUpdate=true;
 },order,.76);
 band.frustumCulled=false;band.material.vertexColors=true;
 band.material.blending=THREE.AdditiveBlending;
}
// 三方向拉扯只借用每幀重設的模型座標。反擊間隔比末段飄字短，下一輪不繼承上輪位移。
function tug(t,beat,life){
 const a=actorOf(t);if(!a)return;
 const mark=a.psiTug={};
 const duration=life+.19;
 cfFx(new THREE.Group(),duration,progress=>{
  if(actorOf(t)!==a||a.anim?.dead||a.psiTug!==mark)return;
  const k=sat(progress*duration/life);
  const rise=ease(k*2.5),drop=1-ease((k-.68)/.32),w=rise*drop;
  a.group.position.y+=w*[1.14,.56,.73][beat];
  a.group.position.x+=w*[-.33,.47,-.08][beat];
  if(a.rig){
   a.rig.mesh.rotation.z+=w*[.23,-.27,.075][beat];
   a.rig.uni.uFlash.value=Math.min(.17,a.rig.uni.uFlash.value);
   a.rig.uni.uGlowCol.value.set(beat===1?gold:mint);
   a.rig.uni.uGlow.value=Math.max(w,a.rig.uni.uGlow.value);
  }
 });
}
function riposte(c,t,p,times,hurt){
 const life=times[times.length-1]/1000,boost=times.length>1;
 const a=actorOf(t);
 if(a){p.x=a.home.x+a.off.x;p.y-=a.group.position.y-(a.lift||0);}
 const beat=gather(c,p,life,boost);
 const q=at(p,[-.33,.47,-.08][beat],[1.14,.56,.73][beat]);
 const hand=cfHand(c,beat===1?'L':'R');
 tug(t,beat,life);

 if(beat!==2){
  stream([hand,at(hand,1.02,.8),at(q,-1.44,-1),q],.35,.037,beat===1,213);
 }
 times.forEach((ms,i)=>{
  const last=i===times.length-1,aim=last?p:q;
  if(!last)cue(c,(ms-117)/1000,()=>{
   const angle=beat*.93+i*2.16,dx=Math.cos(angle),dy=Math.sin(angle);
   stream([at(q,1.37*dx,1.37*dy),at(q,dx-dy*.55,dy+dx*.55),q,at(q,-.46*dx,-.46*dy)],.196,.049,i%2===1);
  });
  cue(c,ms/1000,()=>{
   const col=mint;
   if(last){
    cfBurst(aim,col,12,2.6,.13);
    flare(aim,1.13,.31,[1.18,-.17,0][beat]);
   }
   cfFlash(aim,col,last?.82:.39,.13);
   if(!i||last)hurt();
  });
 });
 return true;
}
return {
 name:'psi',color:mint,token:shard,wait:3280,preloadCity,field,suspend,riposte,
 stS1(c,p){
  stagePlay(c,'psi:lift');
  const ground=point(c,0),core=at(p,0,.18);
  fragments(core,2.28,.43,true);
  vortex(ground,1.35,2.44,1.08,5);
  cue(c,.21,()=>{
   shield(core,.94);uproot(ground,1.78,2.17,.97,10);
   flare(cfHand(c,'R'),1.64,.57,-.07);quake(ground,2.1);
   for(let i=0;i<3;i++)pressure(core,tau*i/3,1.66,.65,false,195);
  });
 },
 stS2(c,p){
  stagePlay(c,hasBuff(c,'stUlt')?'psi:store':'psi:grip');
  const hand=cfHand(c,'R');
  if(hasBuff(c,'stUlt')){
   lens(hand,.39,.69,-.26,4620);fragments(hand,2.58,.55,true);
   for(let i=0;i<3;i++)pressure(hand,i*tau/3,1.37,.57,true);
   cue(c,.51,()=>{flare(hand,2.22,.45,.23);fragments(hand,1.18,.39);});
  }else{
   const t=T(),q=t&&point(t,.62);if(!q)return;
   flare(hand,1.49,.4,.03);
   for(const dir of [-1,1]){
    arc(hand,q,dir===1?mint:gold,dir*.56,.022,.38);
    pressure(q,dir===1?-.3:Math.PI-.3,2.31,.65,true);
   }
   lens(q,.86,.71,.46);fragments(q,2.44,.63,true);
  }
 },
 stUlt(c,p){
  stagePlay(c,'psi:invert');
  const base=point(c,0),foes=E().map(t=>[t,point(t,0)]).filter(pair=>pair[1]);
  const center=foes.reduce((sum,[,q])=>sum.add(q),new THREE.Vector3()).divideScalar(foes.length||1);
  const core=at(center,0,2.74,-1.02);
  camera(c,p,center,3.48);
  const seed=lens(cfHand(c,'R'),.209,1.44,-.24,5100);
  actorOf(c).psiSeed=seed;
  fragments(at(p,0,.48),2.54,.89,true);
  cue(c,.74,()=>flare(cfHand(c,'R'),.97,.36,-.15));
  cue(c,1.02,()=>{
   quake(base,2.37);
   const actor=actorOf(c),from=seed.position.clone();
   actor.psiSeed=null;
   const path=[from,at(from,.64,1.68,1.21),at(core,-2.37,.82,1.52),core];
   const arc=new THREE.CubicBezierCurve3(...path);
   stream(path,.63,.084,false,5099);
   cfFx(new THREE.Group(),.42,k=>arc.getPoint(1-(1-k)**2,seed.position));
   // 沿著碎石的螺旋拔起整排樓群，最後連同目標一起墜地。
   for(let i=0;i<7;i++){
    const block=new THREE.Group(),style=i%3,mat=towerMaterial(style);
    for(let j=0;j<5;j++){
     const floor=new THREE.Mesh(storey(j,5,style),mat);
     floor.renderOrder=75+i;floor.position.y=(j-2)*.775;block.add(floor);
    }
    const scale=.47+.12*(i%4);
    block.scale.setScalar(scale);
    cfFx(block,1.79,k=>{
     const lift=ease((k-.037*i)/.49),fall=sat((k-.77)/.23)**2;
     const theta=(i-3)*.44-.61+1.19*k*k;
     const radius=5.1-1.34*lift-1.83*fall;
     block.position.set(center.x+Math.sin(theta)*radius,-1.86+(3.17+.46*(i%3))*lift-3.56*fall,center.z-1.32-Math.cos(theta)*radius*.56);
     block.rotation.set(-.23*lift,theta+k,.84*Math.sin(theta)*lift+fall);
     mat.uniforms.pulse.value=k;mat.uniforms.opacity.value=.87*lift*(1-fall);
    },0);
   }
   fragments(core,5.75,1.63,true);
   for(const [t,q] of foes){
    suspend(t,1.8,1.54,(center.x-q.x)*.46-.22);
    cfCrack(base,q,mint,.71,.067);
    fxRing(q,mint,1.5,.56);
    beam(q,at(q,0,3),mint,.056,.46);
   }
   uproot(center,3.97,4.85,1.8,26);
   vortex(center,3.82,4.49,1.8,7);
  });
  cue(c,1.38,()=>lens(core,2.03,1.42,.31));
  cue(c,1.89,()=>{
   for(let i=0;i<3;i++)pressure(core,i*tau/3,3.06,.82,true,198);
   fragments(core,4.21,.81,true);
  });
  cue(c,2.57,()=>{
   flare(core,3.15,.36,.085);
   beam(core,center,'#e0fff0',.21,.42);
  });
  cue(c,2.8,()=>{
   threeShake(.63);
   quake(center,4.62);fragments(at(center,0,.61),5.29,.74);
   flare(at(center,0,.51),4.48,.56);
   for(let i=0;i<3;i++)pressure(at(center,0,.38),tau*i/3,4.33,.65,false);
   for(const [,q] of foes){
    bolt(q,5.4,.41);
    cfFlash(q,mint,2.33,.31);
   }
   team(q=>shield(q,.76));
  });
 },
 strike(p,life,heavy,i){
  const angle=i*1.91+.19;
  for(const dir of [-1,1]){
   const start=at(p,dir*2.13*Math.cos(angle),dir*1.42*Math.sin(angle)+.38);
   rock(life+.073,heavy?.41:.22,i+dir+2,(k,m)=>{
    const u=sat(k*(life+.073)/life);
    m.position.lerpVectors(start,p,u*u);m.position.y+=Math.sin(u*Math.PI)*.3;
   });
   arc(start,p,i%2?gold:mint,.28,.019,life+.06);
  }
  if(heavy)fragments(p,1.9,life,true);
 },
 impact(p,heavy,i){
  flare(p,heavy?1.35:.71,heavy?.34:.21,i*1.91+.19);
  if(!heavy)return;
  fragments(p,1.56,.46);
  pressure(p,1.12,1.24,.33,false);
  pressure(p,4.26,1.24,.33,false);
  if(cfOnce('psiCrush',170/timeScale()))threeShake(.36);
 },
 finish(p,c){
  gather(c,p,.21,true,true);
  const floor=at(p,0,-p.y);
  cfCrack(floor,at(floor,.94,0,.36),mint,.42,.042);
  fragments(p,2.1,.52);
 }
};
})();
