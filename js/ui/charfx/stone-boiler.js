'use strict';
(()=>{
const base=CHARFX.stone,key='stone_boiler',wear=()=>skinOf('stone')===key;
const {at,point,sat,cue,sprite,hoop,motion,mesh}=Choreo;
const copper='#ff9e49',brass='#ffd897',steel='#94d8df',hitAt=4.28,duration=5.52;
const ease=x=>{const v=sat(x);return v*v*(3-2*v);};
let art,requested=false;
function preload(){
 if(requested)return;
 requested=true;
 const script=document.createElement('script');script.src='assets/bg/stone-boiler.js';
 script.onload=async()=>{
  try{
   const maps=Object.fromEntries(await Promise.all(Object.entries(ST_BOILER_ART).filter(([k])=>k!=='boilclose'&&k!=='boilpipe').map(async ([k,url])=>[k,rigTex(await rigImg(url))])));
   const image=maps.boilhammer.image;
   maps.parts=[
    [0.43,.01,.33,.31,'M2 54L53 0H219L256 63L247 236L213 256H19L0 205Z'],
    [.36,.32,.24,.29,'M191 0L256 22L129 256L0 235L119 8Z'],
    [.01,.69,.78,.30,'M28 103L99 54L155 17L239 0L256 191L237 256H12L0 191Z']
   ].map(([x,y,w,h,outline],i)=>cfTex('boilerMachinery'+i,256,256,g=>{
    g.clip(new Path2D(outline));
    g.drawImage(image,x*image.width,y*image.height,w*image.width,h*image.height,0,0,256,256);
   }));
   art=maps;
  }
  catch(error){console.warn('零號鍋爐素材',error);}
 };
 document.head.appendChild(script);
}
T3.hooks.push(()=>{if(wear())preload();});
// 先屈膝、轉肩，再放出機械臂。手腕和衣尾比肘部晚一拍收回。
function stroke(name,seconds,poses){
 motion('boiler:'+name,seconds,poses.map(([k,drive,brace,lever,glow=0])=>[k,{
  x:.069*drive,y:-.042*brace,legUL:-.115*brace,legLL:.21*brace,legUR:.08*brace,legLR:-.13*brace,
  spine:-.105*drive,head:.054*drive-.112*brace,armUR:-.14*drive,armLR:-.55*drive,
  handR:.19*drive-.13*brace,armLL:-.29*lever,handL:.35*lever,skirt:-.14*drive,glow
 }]));
}
stroke('assemble',.91,[[.16,-.44,.56,.4],[.39,1,.08,-.52,.68],[.57,.68,.32,-.9],[.81,.12,0,.37]]);
stroke('load',.83,[[.21,.22,.1,-.85],[.4,-.42,.94,1,.74],[.62,.47,0,.73],[.83,.2,.16,-.16]]);
stroke('counter',.7,[[.19,.84,.13,-.3],[.38,1,0,.36],[.53,-.64,1,1,.87],[.69,-.36,.63,.68],[.86,.14,.08,.12]]);
stroke('final',duration,[
 [.065,-.38,.61,-.8],[.09,-.49,.75,1,.48],[.17,.84,.02,.65],[.23,1.15,0,-.33,.76],
 [.28,.49,.46,-.57],[.39,.24,.16,.37],[.58,.85,.06,-.6],[.704,1.21,0,-.88,.54],
 [.741,1.06,.12,.22],[.776,-.7,1.13,1,1],[.803,-.51,.88,.87,.35],[.883,.23,.04,-.27],[.96,.05,.2,.04]
]);
// 把前臂與鍋爐分開綁定，手肘轉動時背上的吊車保持剛性。
function bindPress(r){
 const body=r.meshes[0],sk=body.skeleton,idx=n=>sk.bones.indexOf(r.bones[n]);
 const geo=body.geometry.clone(),arm=new THREE.SkinnedMesh(geo,rigMaterial(body.material.map,r.uni));
 const shape=new Path2D('M0 504H181L219 501Q235 420 338 416Q432 411 448 521L427 577L378 614L382 699L305 762H0Z');
 for(const m of [body,arm]){
  const front=m===arm;
  m.material.alphaMap=cfTex('boilerArm'+front,1024,1536,g=>{
   g.fillStyle=front?'black':'white';g.fillRect(0,0,1024,1536);
   g.fillStyle=front?'white':'black';g.fill(shape);
  });
  m.material.needsUpdate=true;
  const {uv,skinWeight:w,skinIndex:id}=m.geometry.attributes;
  for(let i=0;i<uv.count;i++){
   const x=1024*uv.getX(i),y=1536*(1-uv.getY(i));
   if(front){
    const wrist=ease((276-x)/83);
    id.setXYZW(i,idx('armLR'),idx('handR'),0,0);w.setXYZW(i,1-wrist,wrist,0,0);
   }else if(x<462&&y<690){
    id.setXYZW(i,idx('chest'),0,0,0);w.setXYZW(i,1,0,0,0);
   }else if(x<460&&y>=690){
    const tail=ease((y-690)/390);
    id.setXYZW(i,idx('spine'),idx('skirt'),0,0);w.setXYZW(i,1-tail,tail,0,0);
   }
  }
  id.needsUpdate=w.needsUpdate=true;
 }
 arm.bind(sk,new THREE.Matrix4());arm.frustumCulled=false;arm.userData.layer=1;
 r.mesh.add(arm);r.meshes.push(arm);r.pressBound=true;
}
function plate(map,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
function gauge(){
 return cfTex('boilerGauge',384,384,g=>{
  g.translate(192,192);
  const metal=g.createLinearGradient(-154,-154,154,154);
  metal.addColorStop(0,'#fff3c9');metal.addColorStop(.48,'#cc803b');metal.addColorStop(1,'#5f301c');
  g.fillStyle=metal;g.beginPath();g.arc(0,0,171,0,7);g.fill();
  g.fillStyle='#231921';g.beginPath();g.arc(0,0,145,0,7);g.fill();
  for(let i=0;i<11;i++){
   g.save();g.rotate(-2.19+i*.438);g.fillStyle=i>7?'#ff675a':'#ffe2a6';
   g.fillRect(-3,-129,6,i%2?13:22);g.restore();
  }
  g.fillStyle='#ffe3ad';g.font='21px serif';g.textAlign='center';g.fillText('PRESSURE',0,87);
 });
}
function needle(){
 return cfTex('boilerNeedle',384,384,g=>{
  g.translate(192,192);g.fillStyle='#ff8351';g.fill(new Path2D('M0 -128L-8 22L8 22Z'));
  g.fillStyle='#f7bf75';g.beginPath();g.arc(0,0,16,0,7);g.fill();
 });
}
function steamMap(){
 return cfTex('boilerSteam',240,240,g=>{
  for(let i=0;i<11;i++){
   const x=120+Math.sin(i*2.4)*52,y=120+Math.cos(i*3.1)*48,r=36+i%5*8;
   const fill=g.createRadialGradient(x,y,3,x,y,r);
   fill.addColorStop(0,'#d8f9ff95');fill.addColorStop(.54,'#99b9cb66');fill.addColorStop(1,'#9fb4bc00');
   g.fillStyle=fill;g.fillRect(x-r,y-r,r*2,r*2);
  }
 });
}
function steam(p,spread=1,count=8){
 for(let i=0;i<count;i++)sprite(steamMap(),p,.7,.78,(k,m)=>{
  m.position.x+=Math.cos(i*2.4)*k*spread;
  m.position.z+=Math.sin(i*2.4)*k*.4;
  m.position.y+=(.28+(i%5)*.19)*k;
  m.scale.setScalar(.32+1.01*k);m.material.rotation=i+k*.54;m.material.opacity*=.61;
 });
}
function exhaust(a){
 const root=a.group;
 if(!root)return;
 root.updateMatrixWorld(true);
 for(const [x,y] of [[-.175,.932],[.026,.9]]){
  const vent=root.localToWorld(new THREE.Vector3(x,y,.045));
  steam(vent,.34,3);
 }
}
function pressure(p,full=false){
 for(const [i,map] of [gauge(),needle()].entries())sprite(map,p,1.24,.81,(k,m)=>{
  m.scale.setScalar(.96+.41*ease(k*4));
  if(i)m.material.rotation=2.19-(full?4.38:2.91)*ease(k*1.8);
  m.position.z+=i*.02;
 },1,5600+i);
}
// 大地工程存續期間，保留可實際作戰的鑄造廠背景與地板。
function foundryField(actor,powered,dt){
 if(!actor.foundry&&!powered)return;
 if(!actor.foundry){
  const material=new THREE.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,
   uniforms:{panorama:{value:art.boilfactory},ratio:{value:1},clock:{value:0},fade:{value:0}},
   vertexShader:`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,.99,1.);}`,
   fragmentShader:`varying vec2 vUv;
    uniform sampler2D panorama;
    uniform float ratio,clock,fade;
    void main(){
     vec2 uv=vUv;
     float xWidth=min(1.,ratio/1.7778);
     uv.x=.5+.24*(1.-xWidth)+(uv.x-.5)*xWidth;
     uv.y=.05+uv.y*.94;
     vec3 city=texture2D(panorama,uv).rgb;
     float smoke=sin(uv.x*13.+uv.y*16.-clock*.65)+.46*sin(uv.x*29.-uv.y*8.+clock*.51);
     float haze=smoothstep(.15,1.25,smoke)*(1.-smoothstep(.22,.59,uv.y));
     vec2 furnace=(uv-vec2(.752,.74))*vec2(1.8,1.);
     float heat=exp(-dot(furnace,furnace)*115.)*(.51+.49*sin(clock*3.5));
     city=city*.86+vec3(.95,.26,.035)*heat*.26+vec3(.26,.36,.43)*haze*.14;
     gl_FragColor=vec4(city,fade*smoothstep(.06,.45,vUv.y));
    }`
  });
  const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  backdrop.renderOrder=10;backdrop.frustumCulled=false;
  const deck=new THREE.GridHelper(14,12,0xf5ac66,0xbb731f);
  deck.position.y=.04;deck.renderOrder=12;
  deck.material.transparent=true;deck.material.depthWrite=false;
  actor.extra.add(backdrop,deck);
  actor.foundry={backdrop,deck};
 }
 const {backdrop,deck}=actor.foundry,uniforms=backdrop.material.uniforms;
 uniforms.ratio.value=T3.cam.aspect;uniforms.clock.value+=dt;
 uniforms.fade.value+=((powered?1:0)-uniforms.fade.value)*sat(dt*(powered?6:3.5));
 backdrop.visible=uniforms.fade.value>.01;
 deck.visible=backdrop.visible;
 deck.position.x=-actor.extra.position.x;deck.position.z=-actor.extra.position.z;
 deck.material.opacity=uniforms.fade.value*(.25+.06*Math.sin(uniforms.clock.value*2.7));
 if(powered&&vfxOn()&&cfOnce('boilerFloorSteam',460/timeScale())){
  steam(new THREE.Vector3(rnd2(-6,6),.08,rnd2(-3,-1.7)),2.1,3);
 }
}
function frame(a,u,dt){
 if(a.rk!==key){base.frame(a,u,dt);return;}
 if(!a.rig.pressBound)bindPress(a.rig);
 const t=a.anim.t;
 if(!a.anim.act&&!a.anim.dead){
  const b=a.rig.bones,cycle=t%5.4,turn=ease((cycle-2.4)/.83)-ease((cycle-3.5)/.69);
  b.head.rotation.z+=.049*Math.sin(t*1.72)-.108*turn;
  b.armLR.rotation.z+=.073*Math.sin(t*1.72-.6)-.32*turn;
  b.handR.rotation.z+=.17*Math.sin(t*1.72-1.4)+.25*turn;
  b.armLL.rotation.z-=.18*turn;
  a.rig.bones.handL.rotation.z+=.11*Math.sin(t*1.72-.44);
  a.rig.bones.skirt.rotation.z+=.034*Math.cos(t*2);
 }
 if(!art)return;
 if(!a.boiler){
  a.boiler=new THREE.Group();a.group.add(a.boiler);
  for(let i=0;i<3;i++)a.boiler.add(plate(art.boilhammer,0));
 }
 const stone=findAlly('stone');
 const powered=!!(stone?.alive&&hasBuff(stone,'stUlt'));
 foundryField(a,powered||a.anim.act?.kind==='boiler:final',dt);
 a.boiler.visible=powered;
 if(!powered)return;
 a.boiler.children.forEach((m,i)=>{
  m.renderOrder=a.rig.meshes[0].renderOrder-6;
  m.position.set(-.74+i*.64,.83+.055*Math.sin(t*3+i),-.05);
  m.rotation.z=(i-1)*.13;m.scale.set(.46,.73,1);
  m.material.opacity=.68+.2*Math.sin(t*2+i)**2;
 });
 if(vfxOn()&&cfOnce('boilerIdleExhaust',760/timeScale()))exhaust(a);
}
function construct(c){
 const p=point(c);if(!p)return;
 stagePlay(c,'boiler:assemble');
 for(let i=0;i<3;i++)cue(c,.04+i*.083,()=>{
  const q=at(p,(i-1)*1.14,.16+(2-i)*.47,.38);
  const slot=at(p,1.02,.17+(2-i)*.58,.29);
  if(art)sprite(art.parts[i],q,.89,.58,(k,m)=>{
   m.position.lerpVectors(q,slot,ease(k*1.76));m.position.y+=.42*Math.sin(Math.PI*k);
   m.material.rotation=(i-1)*.98*(1-ease(k*2));
  });
  sfx('boilerLatch');cfBurst(q,brass,5,1.16,.079);
 });
 if(art)cue(c,.33,()=>sprite(art.boilhammer,at(p,.98,.4),2.22,.73,(k,m)=>{
  m.position.y+=.68*ease(k*3);m.material.rotation=-.31+.29*ease(k*3);
 },.67));
 cue(c,.42,()=>steam(at(p,.64,.11),1.01));
}
function charge(c){
 const p=point(c);if(!p)return;
 stagePlay(c,'boiler:load');
 pressure(at(p,.71,.88,.47),hasBuff(c,'stUlt'));
 hoop(at(p,0,-.64),copper,1.23,.67,true);
 cue(c,.32,()=>{
  sfx('boilerVent');cfFlash(at(p,.32,.16,.42),copper,1.15,.24);
  const actor=actorOf(c);if(actor)exhaust(actor);
  steam(at(p,.34,.09),1.43,10);
 });
}
function powerHammer(q,heavy,index){
 const height=heavy?3.3:2.81;
 const geometry=new THREE.PlaneGeometry(height*.67,height,1,18);
 const m=plate(art.boilhammer,5530);
 m.geometry.dispose();m.geometry=geometry;
 const rest=geometry.attributes.position.array.slice(),pos=geometry.attributes.position;
 cfFx(m,.76,k=>{
  const drop=ease((k-.11)/.36),rebound=ease((k-.53)/.36),extension=drop*(1-rebound);
  m.quaternion.copy(T3.cam.quaternion);
  m.rotateZ((index-1)*.15*(1-drop));
  m.position.copy(at(q,.2,2.23+.61*(1-drop)-.12*rebound));
  for(let n=0;n<pos.count;n++){
   const x=rest[n*3],y=rest[n*3+1],plunger=1-ease((y/height+.47)/.88);
   pos.setXYZ(n,x-.17*extension*plunger,y-(heavy?1.23:1.49)*extension*plunger,0);
  }
  pos.needsUpdate=true;
  m.material.opacity=ease(k/.15)*(1-ease((k-.71)/.29));
 },5530);
}
function hammer(c,p,count,hurt){
 for(let i=0;i<count;i++)cue(c,i*.21,()=>{
  const heavy=count>1,last=i===count-1,q=at(p,heavy?(i-1)*.36:0,0,.25);
  const ground=at(q,0,-.66);
  hoop(ground,i%2?steel:copper,heavy?1.47:1.15,.53,true);
  if(art)powerHammer(q,heavy,i);
  cue(c,.37,()=>{
   if(last)hurt();
   sfx('boilerHammer');
   cfFlash(q,copper,last?2.48:1.22,.22);
   cfBurst(q,brass,last?17:8,2.62,.11);
   steam(ground,heavy?2.42:1.62);
   if(last&&cfOnce('boilerImpact',180/timeScale()))threeShake(heavy?.38:.24);
  });
 });
}
function cinematic(c){
 preload();
 if(!art){construct(c);return;}
 stagePlay(c,'boiler:final');
 cue(c,.46,()=>sfx('boilerLatch'));
 cue(c,1.29,()=>sfx('boilerVent'));
 for(let i=0;i<3;i++)cue(c,2.38+i*.43,()=>sfx('boilerHammer'));
 const actor=actorOf(c),base=point(c,0),anvil=at(base,1.85,0,-.15);
 const press=new THREE.Group(),wheel=new THREE.Group(),ram=new THREE.Group();
 wheel.renderOrder=ram.renderOrder=3100;
 press.position.copy(anvil);press.add(wheel,ram);wheel.position.set(0,3.29,0);
 const iron='#253347',bronze='#b65b26',rim='#ffc665',hot='#ff7824';
 const mats=new Map();
 function part(parent,geometry,color,x,y,z){
  if(!mats.has(color))mats.set(color,new THREE.ShaderMaterial({
   transparent:true,depthWrite:true,
   uniforms:{base:{value:new THREE.Color(color)},heat:{value:color===hot?1:0}},
   vertexShader:`varying vec3 N,P,local;varying float height;
    void main(){
     vec4 pos=modelViewMatrix*vec4(position,1.);
     height=(modelMatrix*vec4(position,1.)).y;P=pos.xyz;N=normalMatrix*normal;local=position;
     gl_Position=projectionMatrix*pos;
    }`,
   fragmentShader:`varying vec3 N,P,local;varying float height;
    uniform vec3 base;uniform float heat;
    void main(){
     if(height<0.)discard;
     vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
     float grain=fract(sin(dot(floor(local.xy*390.),vec2(12.9898,78.233)))*43758.54);
     float brushed=sin(local.y*531.+grain*1.5)*.042+grain*.084;
     float key=max(0.,dot(n,normalize(vec3(-.57,.81,.38))));
     float stripe=pow(max(0.,1.-abs(r.y-.32+r.x*.34)),13.);
     float edge=pow(1.-max(0.,dot(v,n)),3.);
     vec3 metal=base*(.13+.62*key+brushed)+vec3(.94,.72,.42)*stripe*.75;
     metal+=vec3(.46,.7,.87)*edge*.61+base*max(0.,-r.y)*.35;
     metal+=min(heat,1.)*vec3(.96,.34,.03)+max(0.,heat-1.)*vec3(.08,.14,.07);
     gl_FragColor=vec4(metal,1.);
    }`
  }));
  const o=new THREE.Mesh(geometry,mats.get(color));parent.add(o);
  o.position.set(x,y,z);o.renderOrder=3100;return o;
 }
 const box=(parent,x,y,z,w,h,d,col)=>part(parent,new THREE.BoxGeometry(w,h,d),col,x,y,z);
 const drum=(parent,y,r,h,col)=>part(parent,new THREE.CylinderGeometry(r,r,h,12),col,0,y,0);
 const shadow=plate(T3.glowTex,150);
 shadow.material.color.set('#130805');shadow.scale.set(4.1,3.2,1);shadow.rotation.x=-Math.PI/2;
 shadow.position.y=.015;press.add(shadow);
 // 鍛床及雙導軌
 for(const [y,r,h,col] of [[.11,1.09,.22,iron],[.24,1.01,.06,rim],[.31,.89,.09,bronze],[.38,.74,.06,hot]])drum(press,y,r,h,col);
 for(const side of [-1,1]){
  box(press,.85*side,1.68,-.31,.16,2.93,.25,bronze);
  box(press,.85*side,1.69,-.16,.062,2.68,.06,rim);
  for(const y of [.48,2.86,3.15])box(press,.85*side,y,-.31,.33,.15,.41,iron);
 }
 for(const [r,tint,tube] of [[.91,bronze,.12],[.83,rim,.037],[.67,hot,.03],[.31,rim,.048]]){
  part(wheel,new THREE.TorusGeometry(r,tube,8,48),tint,0,0,.09);
 }
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10;
  box(wheel,Math.sin(a)*1.03,Math.cos(a)*1.03,0,.16,.18,.23,i%5?bronze:rim).rotation.z=-a;
  if(i%4===0)box(wheel,Math.sin(a)*.46,Math.cos(a)*.46,0,.13,.87,.12,rim).rotation.z=-a;
 }
 const hub=part(wheel,new THREE.CylinderGeometry(.29,.29,.29,12),iron,0,0,.09);
 hub.rotation.x=Math.PI/2;
 const cap=part(wheel,new THREE.CylinderGeometry(.18,.18,.33,6),bronze,0,0,.13);
 cap.rotation.x=Math.PI/2;
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,dx=Math.cos(a),dy=Math.sin(a);
  const bolt=part(wheel,new THREE.CylinderGeometry(.049,.049,.09,6),rim,.93*dx,.93*dy,.191);
  bolt.rotation.x=Math.PI/2;
  box(ram,.553*dx,.12,.553*dy,.069,.23,.07,bronze).rotation.y=-a;
  box(press,1.066*dx,.11,1.066*dy,.083,.19,.087,bronze).rotation.y=-a;
 }
 for(const side of [-1,1]){
  const pipe=part(press,new THREE.CylinderGeometry(.095,.095,2.35,10),iron,1.08*side,1.54,-.27);
  for(const y of [.46,.63,2.33,2.6])part(press,new THREE.CylinderGeometry(.124,.124,.084,12),rim,pipe.position.x,y,-.27);
 }
 const pin=part(wheel,new THREE.CylinderGeometry(.134,.134,.38,12),rim,0,.62,.32);
 pin.rotation.x=Math.PI/2;
 const rod=box(press,0,0,.38,.18,1,.14,bronze);
 for(const [y,r,h,col] of [[.51,.22,.67,rim],[.31,.51,.15,bronze],[.12,.56,.23,iron],[-.04,.58,.09,hot],[-.18,.64,.19,bronze],[-.31,.66,.07,rim]])drum(ram,y,r,h,col);
 // 同一剛體上的固定零件按材質合批。連桿、活塞、曲柄仍各自運動。
 for(const group of [press,wheel,ram])for(const mat of mats.values()){
  const parts=group.children.filter(m=>m.material===mat&&m!==rod);
  if(parts.length<2)continue;
  const pos=[],norm=[];
  for(const m of parts){
   m.updateMatrix();
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
   g.applyMatrix4(m.matrix);
   pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
   group.remove(m);g.dispose();if(g!==m.geometry)m.geometry.dispose();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  const fixed=new THREE.Mesh(geo,mat);fixed.renderOrder=3100;group.add(fixed);
 }
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const look=base.clone(),eye=base.clone();
 cfFx(press,duration,k=>{
  if(T3.mode!=='battle'||actorOf(c)!==actor)return;
  const t=k*duration,e=(s,d)=>ease((t-s)/d),rise=e(.86,1.28),exit=e(4.69,.81);
  press.position.y=-4.52*(1-rise+exit);
  press.rotation.y=.32-.54*e(1.45,2.74);
  // 曲柄銷與活塞只有一條定長連桿。最後一次鎖在上死點，再落錘。
  const rev=e(1.67,.71)+e(2.38,.43)+e(2.81,.43);
  const angle=Math.PI*(1+2*rev+e(3.24,.59)+e(3.96,.32)+.19*Math.sin((t-hitAt)*18)*e(hitAt,.08)*(1-e(4.36,.38)));
  wheel.rotation.z=angle;
  const x=-.62*Math.sin(angle),y=3.29+.62*Math.cos(angle),joint=y-Math.sqrt(1.19**2-x*x);
  ram.position.y=joint-.72;
  rod.position.set(x/2,(y+joint)/2,.38);rod.scale.y=1.19;rod.rotation.z=Math.atan2(-x,y-joint);
  mats.get(hot).uniforms.heat.value=.75+1.8*e(2.21,1.81)+2*Math.exp(-Math.abs(t-hitAt)*12);
  // 視線由掌心轉向曲柄，跟著錘頭下壓，再回到隊伍。
  if(reduce)return;
  const cam=T3.cam,track=e(.88,1.41),wind=e(3.19,.69),slam=e(3.94,.39),out=e(4.34,.93);
  look.lerpVectors(base,anvil,track);
  look.y=1.54+.55*track+.18*wind-1.2*slam+.38*out;
  look.x-=.25+.56*track;
  eye.copy(look);eye.x+=-1.1+2.45*e(.08,2.3)-2.06*e(2.36,2.04);
  eye.y+=.46-.94*track+1.25*slam;
  eye.z+=2.56+3.84*track-.67*wind+.27*slam+Math.max(0,1.4-cam.aspect)*2.6;
  const weight=e(0,.62)*(1-e(4.42,1.06));
  cam.position.lerp(eye,weight);
  cam.lookAt(T3.camLook.clone().lerp(look,weight));cam.rotateZ(.054*Math.sin(t*2.1)*weight);cam.updateMatrixWorld();
 },3100);
 cue(c,.86,()=>{cfFlash(cfHand(c,'R'),brass,1,.37);steam(anvil,1.12,9);});
 for(const t of [2.38,2.81,3.24,hitAt])cue(c,t,()=>{
  const p=at(anvil,0,.43,.26),final=t===hitAt;
  cfBurst(p,brass,final?46:13,final?4.6:2.55,.092);
  cfFlash(p,copper,final?3:.91,.21);hoop(p,brass,final?4.2:1.26,.46,true);
  for(const side of [-1,1])steam(at(anvil,side*1.08,2.73,-.27),.49,final?8:3);
  if(final)steam(p,2.7,17);
 });
 cue(c,hitAt,()=>{
  const p=point(c,.3);if(!p)return;
  sfx('boilerVent');steam(p,2.3,14);hoop(at(p,0,-.37),copper,2.31,.83,true);threeShake(.35);
 });
}
CHARFX.stone={
 ...base,frame,
 get stageOnly(){return wear()||base.stageOnly;},
 get ultWait(){return wear()&&art&&vfxOn()?hitAt*1000:base.ultWait;},
 get ultRecovery(){return wear()&&art&&vfxOn()?(duration-hitAt)*1000:base.ultRecovery;},
 cast:{...base.cast,stS1:c=>wear()?construct(c):base.cast.stS1(c),
  stS2:c=>wear()?charge(c):base.cast.stS2(c),stUlt:c=>wear()?cinematic(c):base.cast.stUlt(c)},
 hit(c,t,opt,hurt){
  if(!wear())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p||!opt.quake)return false;
  if(opt.label!=='替代工程'&&cfOnce('boilerCounter',190/timeScale()))stagePlay(c,'boiler:counter');
  hammer(c,p,hasBuff(c,'stUlt')?3:1,hurt);return true;
 },
 finish(c,t){
  if(!wear())return base.finish(c,t);
  const p=point(t);if(!p)return false;
  hammer(c,p,3,()=>stagePlay(t,'crit'));return true;
 }
};
})();
