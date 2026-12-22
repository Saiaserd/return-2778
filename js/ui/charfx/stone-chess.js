'use strict';
(()=>{
const base=CHARFX.stone,key='stone_chess',wear=()=>skinOf('stone')===key;
const {at,point,cue,motion,sat}=Choreo;
const gold='#ffce70',red='#f13554',ground=.046;
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
const powered=c=>c?.alive&&hasBuff(c,'stUlt');
const mobile=()=>innerWidth<=820||innerHeight<=520;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const effects=new Set();
// 棋具由本檔持有。舞台會 dispose T3.fx 內的幾何，因此只透過舞台 hook 更新。
function play(c,group,life,step,cleanup){
 const actor=actorOf(c);
 if(!actor||T3.mode!=='battle')return;
 T3.scene.add(group);
 effects.add({actor,c,group,life:cfLife(life),time:0,step,cleanup});
 step(0);
}
T3.hooks.push(dt=>{
 for(const fx of effects){
  fx.time+=dt;
  if(fx.time>=fx.life||T3.mode!=='battle'||actorOf(fx.c)!==fx.actor){
   T3.scene.remove(fx.group);effects.delete(fx);fx.cleanup?.();
  }else fx.step(fx.time/fx.life);
 }
});

let assets;
const stoneGLSL=`
 float hash(vec3 p){p=fract(p*.3183099+vec3(.17,.53,.81))*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);
 }
 float veins(vec3 p){
  float n=noise(p*2.4),fine=noise(p*9.4);
  float band=abs(sin(7.7*p.y+3.2*p.x+4.4*p.z+5.4*n+fine*.75));
  return (1.-smoothstep(.025,.32,band))*(.32+.68*n);
 }
 // 以反射向量取樣虛擬棚燈，一面中性柔光，另一面是夕陽金光。
 vec3 environment(vec3 r,float gloss){
  float soft=pow(max(0.,dot(r,normalize(vec3(-.52,.76,.52)))),gloss);
  float rim=pow(max(0.,dot(r,normalize(vec3(.62,.41,-.69)))),gloss*.66);
  float strip=exp(-abs(r.x+.22)*32.)*smoothstep(-.08,.44,r.y)*smoothstep(.05,.48,r.z);
  return vec3(.035,.042,.055)+soft*vec3(1.25,1.20,1.08)+rim*vec3(1.78,.88,.32)+strip*vec3(.62,.67,.72);
 }`;
const surfaceVertex=`
 varying vec3 localP,worldP,viewN;
 void main(){
  localP=position;worldP=(modelMatrix*vec4(position,1.)).xyz;
  viewN=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
 }`;
function stoneMaterial(kind){
 return new THREE.ShaderMaterial({
  transparent:true,uniforms:{kind:{value:kind},mist:{value:0},clipFloor:{value:0}},vertexShader:surfaceVertex,
  fragmentShader:`
   varying vec3 localP,worldP,viewN;uniform float kind,mist,clipFloor;
   ${stoneGLSL}
   void main(){
    if(clipFloor>.5&&worldP.y<.037)discard;
    vec3 n=normalize((vec4(viewN,0.)*viewMatrix).xyz),v=normalize(cameraPosition-worldP);
    vec3 r=reflect(-v,n);
    float light=max(0.,dot(n,normalize(vec3(-.48,.81,.33))));
    float edge=pow(1.-max(0.,dot(v,n)),3.);
    float vein=veins(localP);
    vec3 diffuse,reflection;
    if(kind<.5){
     diffuse=mix(vec3(.005,.007,.012),vec3(.017,.023,.032),vein)*(.56+light);
     reflection=environment(r,35.)*(.17+edge*.42);
     reflection+=vec3(.33,.16,.053)*edge*smoothstep(-.35,.83,n.x-n.z);
    }else if(kind<1.5){
     diffuse=mix(vec3(.76,.68,.53),vec3(.38,.33,.25),vein*.43)*(.57+.43*light);
     reflection=environment(r,27.)*(.065+edge*.11);
    }else if(kind<2.5){
     diffuse=vec3(.093,.043,.009)*(.25+.75*light);
     reflection=environment(r,23.)*vec3(.92,.57,.21)*(.92+edge*.25);
    }else{
     diffuse=vec3(.11,.023,.012)*(.6+light);
     reflection=environment(r,18.)*.15;
    }
    vec3 color=diffuse+reflection;
   float haze=mist*smoothstep(4.,20.,distance(cameraPosition,worldP));
    color=mix(color,vec3(.23,.115,.112),haze);
    gl_FragColor=vec4(color,1.);
    #include <encodings_fragment>
   }`
 });
}
// 將同材質零件合成一個網格，保留每塊零件的曲面法線。
function combine(parts){
 const positions=[],normals=[],indices=[];
 for(const g of parts){
  const {position,normal}=g.attributes,offset=positions.length/3;
  for(let i=0;i<position.count;i++){
   positions.push(position.getX(i),position.getY(i),position.getZ(i));
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
  }
  if(g.index)for(const i of g.index.array)indices.push(offset+i);
  else for(let i=0;i<position.count;i++)indices.push(offset+i);
  g.dispose();
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 g.setIndex(indices);return g;
}
const foot=[[0,0],[.34,0],[.35,.055],[.32,.105],[.258,.15],[.249,.21]];
const kingProfile=[...foot,[.204,.253],[.146,.32],[.115,.47],[.13,.65],[.174,.79],[.157,.855],
 [.183,.91],[.215,.96],[.197,1.015],[.128,1.065],[0,1.065]];
const lathe=(profile,n=16)=>new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),n);
const box=(x,y,z,w,h,d)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const oval=(x,y,z,w,h,d,tilt=0,n=12)=>new THREE.SphereGeometry(1,n,8).scale(w,h,d).rotateZ(tilt).translate(x,y,z);
const ring=(y,r,w)=>new THREE.TorusGeometry(r,w,5,16).rotateX(Math.PI/2).translate(0,y,0);
function loft(sections,n=12){
 const vertices=[],faces=[];
 sections.forEach(([x,y,z,rx,rz,tilt],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,f=Math.cos(a)*rx;
   vertices.push(x+f*Math.cos(tilt),y+f*Math.sin(tilt),z+rz*Math.sin(a));
   if(i){
    const p=(i-1)*n+j,q=(i-1)*n+(j+1)%n;
    faces.push(p,p+n,q,q,p+n,q+n);
   }
  }
 });
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(faces);g.computeVertexNormals();
 return g;
}
function horse(){
 const neck=loft([[-.045,.53,0,.17,.14,0],[-.04,.67,0,.22,.179,0],[-.108,.82,0,.185,.164,.23],
  [-.12,1.014,0,.16,.142,.3],[-.021,1.18,0,.147,.116,-.07],[.055,1.25,0,.06,.078,0],[.06,1.268,0,0,0,0]]);
 // 鼻樑和下顎向前收窄，眼窩及鼻孔放在口鼻兩側。
 const stone=[lathe([...foot,[.216,.252],[.139,.324],[.111,.467],[.161,.54],[.19,.574],[0,.574]]),neck,
  oval(.112,1.105,0,.197,.124,.133,-.54),oval(.249,.994,0,.158,.075,.093,-.58),
  oval(.326,.954,0,.083,.07,.105,-.33),oval(.143,1.024,0,.119,.1,.137,.28)];
 const goldParts=[ring(.061,.337,.012),ring(.225,.234,.015),ring(.54,.163,.019)];
 const dark=[];
 for(const z of [-1,1]){
  stone.push(oval(.026,1.275,z*.086,.046,.137,.039,-.24,9));
  dark.push(oval(.036,1.308,z*.104,.022,.071,.023,-.24,8),
   oval(.113,1.14,z*.112,.061,.039,.024,-.39,9),oval(.36,.977,z*.087,.029,.022,.015,-.55,8));
  goldParts.push(oval(.119,1.139,z*.128,.022,.018,.011,0,8));
 }
 stone.push(loft([[-.19,.56,0,.06,.075,0],[-.268,.72,0,.107,.121,.36],[-.265,.93,0,.10,.122,.26],
  [-.208,1.104,0,.096,.101,-.25],[-.115,1.22,0,.08,.066,-.55],[-.036,1.248,0,0,0,0]]));
 for(let i=0;i<5;i++)goldParts.push(oval(-.293+.008*i*i,.71+.103*i,0,.044,.025,.127-.009*i,.24,8));
 return [combine(stone),combine(goldParts),combine(dark)];
}
motion('court:place',.88,[[.21,{head:-.11,armLL:.26,handL:.19}],[.48,{spine:-.064,armLL:-.36,handL:-.38,skirt:.09,glow:.6}],[.73,{armLL:-.16,handL:.11}]]);
motion('court:order',.68,[[.22,{armLL:-.17,head:-.08}],[.47,{armLL:.33,handL:.31,head:.07,glow:.6}],[.7,{armLL:.14,handL:-.18}]]);
motion('court:mate',4.6,[[.11,{head:-.11,armLL:-.19}],[.21,{armLL:.36,handL:.17,head:.06,glow:.7}],[.42,{armLL:.15,skirt:.14,y:.11}],[.64,{armLL:.27,handL:.16}],[.72,{armLL:-.29,handL:-.4,head:-.08,glow:1}],[.84,{armLL:-.13,head:.06}]]);
function flatMaterial(fragment,options={}){
 return new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{amount:{value:0},phase:{value:0},size:{value:1}},
  vertexShader:`varying vec2 uvP;void main(){uvP=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 uvP;uniform float amount,phase,size;void main(){${fragment}}`,...options
 });
}
function loadAssets(){
 if(assets)return assets;
 const rookFoot=[lathe([...foot,[.218,.245],[0,.245]]),combine([ring(.06,.344,.013),ring(.211,.25,.012)])];
 const rookTower=[lathe([[0,.241],[.222,.241],[.229,.292],[.177,.345],[.17,.525],[.216,.674],[0,.674]]),
  combine([ring(.282,.219,.014),ring(.65,.205,.017)])];
 const merlons=Array.from({length:6},(_,i)=>box(0,.807,.221,.145,.17,.111).rotateY(i*Math.PI/3));
 const rookTop=[combine([lathe([[0,.671],[.224,.671],[.27,.702],[.27,.752],[.194,.755],[.194,.716],[0,.716]]),...merlons]),
  ring(.751,.268,.012)];
 const rookParts=[rookFoot,rookTower,rookTop];
 const king=[lathe(kingProfile),combine([ring(.057,.344,.014),ring(.224,.237,.014),ring(.896,.18,.014)])];
 const crown=combine([box(0,-.015,0,.091,.306,.087),box(0,.03,0,.298,.081,.093)]);
 const knight=horse();
 const rook=[0,1].map(i=>combine(rookParts.map(parts=>parts[i].clone())));
 const geometry={rook:[rook],tower:rookParts,king:[king,[null,crown]],knight:[knight]};
 const unitPlane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const reflection=new THREE.ShaderMaterial({
  transparent:true,side:THREE.DoubleSide,depthWrite:false,
  uniforms:{amount:{value:0},tint:{value:new THREE.Color()}},
  vertexShader:`
   varying float height,valid,haze;
   void main(){
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    height=p.y-.046;valid=step(.07,cameraPosition.y);
    haze=1.-smoothstep(7.,22.,distance(cameraPosition,p));
    float f=(cameraPosition.y-.046)/max(.05,cameraPosition.y-.046+height);
    p=mix(cameraPosition,vec3(p.x,.046-height,p.z),clamp(f,0.,1.));
    p.y=.048;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float height,valid,haze;uniform float amount;uniform vec3 tint;
   void main(){
    float fade=exp(-max(0.,height)*1.9)*smoothstep(-.025,.03,height)*valid;
    gl_FragColor=vec4(tint,amount*fade*haze);
   }`
 });
 const shadow=flatMaterial(`
  float d=length((uvP-.5)*2.);
  gl_FragColor=vec4(.048,.023,.022,amount*exp(-4.5*d*d)*(1.-smoothstep(.65,1.,d)));
 `);
 const grid=flatMaterial(`
  vec2 p=(uvP-.5)*size,c=floor(p+.5),q=abs(fract(p+.5)-.5);
  float wave=smoothstep(-.5,.12,phase-abs(c.x)-abs(c.y));
  float stroke=smoothstep(.445,.475,max(q.x,q.y))*(1.-smoothstep(.476,.499,max(q.x,q.y)));
  gl_FragColor=vec4(1.,.67,.26,amount*wave*(.16+.54*stroke));
 `,{blending:THREE.AdditiveBlending});
 const pulse=flatMaterial(`
  float d=length((uvP-.5)*2.);
  float w=d-phase*.78-.08;
  float glow=exp(-w*w*1300.)+.24*exp(-w*w*130.);
  gl_FragColor=vec4(1.,.68,.29,amount*glow*(1.-smoothstep(.83,1.,d)));
 `,{blending:THREE.AdditiveBlending});
 const crack=cfTex('stoneChessCrack',128,128,(g,w,h)=>{
  g.translate(w/2,h/2);g.lineJoin='miter';g.lineCap='round';
  const paths=[[[0,0],[-12,9],[-15,23],[-46,38],[-55,54]],[[0,0],[14,4],[22,19],[46,22],[59,42]],
   [[0,0],[4,-11],[22,-21],[30,-37],[49,-53]],[[0,0],[-16,-8],[-29,-24],[-51,-33]],
   [[-29,-24],[-36,-43],[-30,-54]],[[-15,23],[-3,32],[3,54]],[[22,19],[34,10],[54,6]]];
  for(const [color,width] of [['#251620',5],['#ffd476',1.6]]){
   g.strokeStyle=color;g.lineWidth=width;
   for(const path of paths){
    g.beginPath();for(const [x,y] of path)g.lineTo(x,y);g.stroke();
   }
  }
 });
 const cracks=flatMaterial('',{uniforms:{amount:{value:0},map:{value:crack}},fragmentShader:`
  varying vec2 uvP;uniform float amount;uniform sampler2D map;
  void main(){vec4 ink=texture2D(map,uvP);gl_FragColor=vec4(ink.rgb,ink.a*amount);}
 `});
 assets={geometry,crown,unitPlane,reflection,shadow,grid,pulse,cracks,stone:[0,1,2,3].map(stoneMaterial)};
 return assets;
}
function uniforms(mesh,values){
 const names=Object.keys(values);
 mesh.onBeforeRender=()=>{
  for(const name of names)mesh.material.uniforms[name].value=values[name];
  mesh.material.uniformsNeedUpdate=true;
 };
 return values;
}
function piece(kind,white=false,order=3320,haze=0,clipFloor=0){
 const a=loadAssets(),root=new THREE.Group(),parts=[];
 for(const [i,geos] of a.geometry[kind].entries()){
  const group=new THREE.Group();root.add(group);parts.push(group);
  if(kind==='king'&&i===1)group.position.y=1.19;
  geos.forEach((geo,j)=>{
   if(!geo)return;
   const m=new THREE.Mesh(geo,a.stone[j===0?Number(white):j+1]);
   m.renderOrder=order;group.add(m);uniforms(m,{mist:haze,clipFloor});
  });
 }
 return {root,parts,white};
}
function plane(mat,order){
 const m=new THREE.Mesh(loadAssets().unitPlane,mat);m.renderOrder=order;return m;
}
function onGround(group,token,reflect=true){
 const a=loadAssets(),shadow=plane(a.shadow,31),shade=uniforms(shadow,{amount:0});
 group.add(shadow);
 // 使用同一個輪廓的鏡像頂點，沿視線投到棋盤上，沒有額外的場景 render。
 const reflections=token.parts.flatMap(part=>{
  if(!reflect||!part.children[0])return [];
  const source=part.children[0];
  const mesh=new THREE.Mesh(source.geometry,a.reflection);mesh.frustumCulled=false;mesh.renderOrder=24;
  const values=uniforms(mesh,{amount:0,tint:new THREE.Color(token.white?'#dec5a5':'#140e1c')});
  group.add(mesh);return [{mesh,source,values}];
 });
 return (scale,alpha=1,reflectNow=true)=>{
  const root=token.root,height=Math.max(0,root.position.y-ground);
  shadow.position.copy(root.position);shadow.position.y=.052;
  shadow.scale.set(scale*(1.05+height*.3),1,scale*(.83+height*.3));
  shade.amount=alpha*.85*Math.exp(-height*2.5);
  shadow.visible=root.visible&&scale>.02;
  root.updateWorldMatrix(true,true);
  for(const {mesh,source,values} of reflections){
   // 棋盤群組在 actor.extra 底下，將棋子的世界矩陣換回群組座標。
   mesh.matrixAutoUpdate=false;
   mesh.matrix.copy(group.matrixWorld).invert().multiply(source.matrixWorld);
   mesh.visible=reflectNow&&root.visible&&source.parent.visible&&scale>.02;
   values.amount=alpha*.21*Math.exp(-height*.8);
  }
 };
}
function court(a){
 const group=new THREE.Group();
 // 遠景的雲層緩慢掠過，棋盤在世界座標中隨相機產生透視。
 const shared=loadAssets();
 const skyMaterial=shared.sky||(shared.sky=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,uniforms:{time:{value:0},fade:{value:0},aspect:{value:1.7}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 v;uniform float time,fade,aspect;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.1,287.5)))*43758.54);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  void main(){
   vec2 p=v-vec2(.64,.76);p.x*=aspect;float d=length(p);
   vec2 q=v*vec2(4.1*aspect,12.)+vec2(time*.08,0.);
   float n=noise(q)*.52+noise(q*2.2)*.29+noise(q*5.)*.13+noise(q*12.)*.06;
   vec3 col=mix(vec3(.103,.064,.2),vec3(.94,.47,.32),exp(-d*4.));
   col+=vec3(1.,.81,.46)*(.84*(1.-smoothstep(.085,.088,d))+.65*exp(-abs(d-.126)*600.)+.35*exp(-abs(d-.152)*500.));
   col=mix(col,vec3(.97,.81,.68)*n,smoothstep(.41,.71,n+.67-v.y));
   gl_FragColor=vec4(col,fade);
  }`
 }));
 const sky=new THREE.Mesh(shared.skyPlane||(shared.skyPlane=new THREE.PlaneGeometry(2,2)),skyMaterial);
 sky.frustumCulled=false;sky.renderOrder=9;group.add(sky);
 const skyFade=uniforms(sky,{time:0,fade:0,aspect:1.7});
 const floorMaterial=shared.floor||(shared.floor=new THREE.ShaderMaterial({
  transparent:true,uniforms:{fade:{value:0}},vertexShader:surfaceVertex,
  fragmentShader:`
   varying vec3 worldP;uniform float fade;
   ${stoneGLSL}
   void main(){
    vec2 p=worldP.xz*.8,cell=floor(p),q=abs(fract(p)-.5);
    float white=mod(cell.x+cell.y,2.),grain=veins(vec3(p.x,p.y,white*.82));
    vec3 black=mix(vec3(.027,.019,.034),vec3(.075,.057,.079),grain);
    vec3 cream=mix(vec3(.46,.328,.22),vec3(.28,.196,.139),grain);
    vec3 stone=mix(black,cream,white);
    float border=smoothstep(.462,.47,max(q.x,q.y))*(1.-smoothstep(.48,.489,max(q.x,q.y)));
    stone=mix(stone,vec3(.55,.295,.095),border*.64);
    vec3 v=normalize(cameraPosition-worldP);
    stone+=environment(reflect(-v,vec3(0,1,0)),14.)*(.09+.22*pow(1.-abs(v.y),4.));
    float d=distance(cameraPosition,worldP),haze=smoothstep(8.,24.,d);
    float alpha=fade*(1.-smoothstep(17.,26.,d));
    if(alpha<.012)discard;
    gl_FragColor=vec4(mix(stone,vec3(.19,.102,.104),haze),alpha);
    #include <encodings_fragment>
   }`
 }));
 const floor=plane(floorMaterial,15),floorFade=uniforms(floor,{fade:0});
 floor.position.y=.035;floor.scale.set(36,1,36);group.add(floor);
 const army=Array.from({length:8},(_,i)=>{
  const pawn=piece(i%3?'rook':'knight',i>3,64,.97),m=pawn.root;
  m.position.set((i-3.5)*2,ground,-5-Math.abs(i-3.5)*.5);
  m.rotation.y=i<4?.45:Math.PI+.45;
  group.add(m);
  return {m,grounding:onGround(group,pawn,i>=2&&i<=5)};
 });
 a.extra.add(group);
 return {group,skyFade,floorFade,army};
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 const c=findAlly('stone'),t=a.anim.t,act=a.anim.act;
 if(!a.court){
  a.court=court(a);a.court.fade=0;
  a.token=piece('king').root;a.group.add(a.token);
  rigLoad('stone_throne').then(r=>{
   a.seat=r;a.group.add(r.mesh);r.mesh.visible=false;
   // 王座保持剛性，只有伸出的手肘及腕部參與下令。
   const m=r.meshes[0],{uv,skinWeight:w,skinIndex:id}=m.geometry.attributes;
   for(let i=0;i<uv.count;i++){
    const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
    const arm=ease((x-731)/85)*ease((y-361)/73)*ease((561-y)/59),hand=ease((x-819)/46);
    id.setXYZW(i,...['root','armLL','handL'].map(n=>m.skeleton.bones.indexOf(r.bones[n])),0);
    w.setXYZW(i,1-arm,arm*(1-hand),arm*hand,0);
   }
   w.needsUpdate=id.needsUpdate=true;
  }).catch(err=>console.warn('王座',err));
 }
 const f=a.court,active=powered(c),mate=act?.kind==='court:mate'?act.t:0;
 const seated=!!(a.seat&&!a.anim.dead&&(active||mate>1.85));
 f.fade=sat(f.fade+(active||mate>.48?1:-1)*dt*timeScale()*2);f.group.visible=f.fade>0;
 f.group.position.set(-a.extra.position.x,0,-a.extra.position.z);
 f.skyFade.time=t;f.skyFade.aspect=innerWidth/Math.max(1,innerHeight);f.skyFade.fade=f.fade;
 f.floorFade.fade=f.fade;
 const small=mobile();
 if(f.group.visible)f.army.forEach(({m,grounding},i)=>{
  const rise=ease((f.fade-.04*(i%4))/.87);
  m.visible=rise>.01;m.scale.setScalar(2.55*rise);
  grounding(2.55*rise,f.fade*(small?.52:.7),!small||i===2||i===5);
 });
 const b=a.rig.bones;
 if(!act&&!a.anim.dead){
  b.head.rotation.z+=.058*Math.sin(t*1.4);
  b.armLL.rotation.z+=.096*Math.sin(t*2);
  b.handL.rotation.z+=.14*Math.cos(t*2);
  b.skirt.rotation.z+=.045*Math.sin(t*1.7);
 }
 a.rig.mesh.visible=!seated;
 if(a.seat)a.seat.mesh.visible=seated;
 if(seated){
  const r=a.seat;
  r.mesh.position.y=.07+.033*Math.sin(t*2);
  r.mesh.scale.setScalar(1.08);
  r.bones.armLL.rotation.z=b.armLL.rotation.z*.8;r.bones.handL.rotation.z=b.handL.rotation.z;
  r.uni.uFlash.value=a.rig.uni.uFlash.value;
  r.meshes[0].renderOrder=a.rig.meshes[0].renderOrder;
 }
 a.token.visible=!a.anim.dead&&(!act||mate>0&&mate<.85);
 const hand=(seated?a.seat:a.rig).bones.handL;
 a.group.worldToLocal(hand.getWorldPosition(a.token.position));
 a.token.position.x+=.045;a.token.position.y+=.049+.013*Math.sin(t*3);a.token.position.z+=.08;
 a.token.scale.setScalar(.11);a.token.rotation.y=t*1.7;
}
function groundLight(group,p,material,width,cells=1){
 const mesh=plane(material,33),v=uniforms(mesh,{amount:0,phase:0,size:cells});
 mesh.position.set(p.x,.061,p.z);mesh.scale.set(width,1,width);group.add(mesh);
 return (phase,alpha)=>{mesh.visible=alpha>.005;v.amount=alpha;v.phase=phase;};
}
function dust(group,p,width){
 const a=loadAssets();
 if(!a.dust){
  const seed=[];
  for(let i=0;i<24;i++)seed.push((i*.61803399)%1,i/24,(i*.373)%1);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(seed,3));
  const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{phase:{value:0},spread:{value:1},pixels:{value:1}},
   vertexShader:`
    uniform float phase,spread,pixels;varying float alpha;
    void main(){
     float angle=position.x*6.283185,life=clamp(phase,0.,1.);
     float radius=spread*(.34+life*(.54+.27*position.y));
     vec3 p=vec3(cos(angle)*radius,life*(.78+.57*position.z)-life*life,sin(angle)*radius);
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp((.5+life)*(18.+position.z*14.)*pixels/max(1.,-v.z),1.,36.);
     alpha=(1.-life)*smoothstep(0.,.12,life)*(.34+.31*position.z);
    }`,
   fragmentShader:`
    varying float alpha;
    void main(){
     float d=length(gl_PointCoord-.5)*2.;
     gl_FragColor=vec4(.78,.61,.43,alpha*exp(-3.*d*d)*(1.-smoothstep(.75,1.,d)));
    }`
  });
  a.dust={geometry,material};
 }
 const mesh=new THREE.Points(a.dust.geometry,a.dust.material);
 mesh.position.set(p.x,ground+.038,p.z);mesh.renderOrder=3490;mesh.frustumCulled=false;
 const v=uniforms(mesh,{phase:0,spread:width,pixels:1});group.add(mesh);
 return k=>{mesh.visible=k>0&&k<1;v.phase=sat(k);v.pixels=T3.renderer.getPixelRatio();};
}
function build(c){
 stagePlay(c,'court:place');
 const p=point(c,0);if(!p)return;
 const group=new THREE.Group(),a=loadAssets();
 const tiles=groundLight(group,at(p,0,0,.65),a.grid,3.6,3);
 const towers=[-1,1].map(d=>{
  const token=piece('tower',d<0,3320,0,1),root=token.root;
  root.position.set(p.x+1.08*d,ground,p.z+.71);group.add(root);
  return {token,grounding:onGround(group,token,!mobile()||d===1),dustUp:dust(group,root.position,.63)};
 });
 for(const t of [.23,.38,.53])cue(c,t,()=>sfx('boilerLatch'));
 play(c,group,.9,k=>{
  const t=.9*k,exit=ease((t-.72)/.18);
  tiles(3.7*ease(t/.32),.84*(1-exit));
  towers.forEach(({token,grounding,dustUp},i)=>{
   const delay=.038*i,root=token.root,scale=1.93;
   root.scale.setScalar(scale);root.position.y=ground-2.2*exit;
   token.parts.forEach((section,j)=>{
    const u=(t-delay-.15*j)/.23,rise=1-(1-sat(u))**3;
    const settle=Math.max(0,u-.82);
    const recoil=Math.sin(settle*16)*Math.exp(-settle*14)*.09;
    section.visible=u>0;
    section.position.y=-(.31+j*.34)*(1-rise)+recoil;
    section.scale.set(1+.07*recoil,1-.44*recoil,1+.07*recoil);
   });
   grounding(scale,ease(t/.18)*(1-exit));dustUp((t-delay-.42)/.44);
  });
 });
}
function exchangePath(p,d,k,height,pos){
 return pos.set(p.x+d*(1.10-2.20*k),ground+height*Math.sin(Math.PI*k),p.z+.75+d*.54*Math.sin(Math.PI*k));
}
function trail(group,p,d){
 const a=loadAssets();
 if(!a.trail){
  const geometry=new THREE.PlaneGeometry(1,1,24,1);
  const material=flatMaterial(`
   float edge=1.-smoothstep(.07,.5,abs(uvP.y-.5));
   float tail=smoothstep(max(-.08,phase-.67),phase-.23,uvP.x);
   float head=1.-smoothstep(phase-.035,phase+.01,uvP.x);
   gl_FragColor=vec4(1.,.65,.2,amount*edge*tail*head);
  `,{blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:`
   varying vec2 uvP;uniform float size;
   void main(){
    uvP=uv;
    float s=sin(3.141593*uv.x);
    vec3 p=vec3(size*(1.10-2.20*uv.x),.08+s*.13,.75+size*.54*s+(uv.y-.5)*.25);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`});
  a.trail={geometry,material};
 }
 const m=new THREE.Mesh(a.trail.geometry,a.trail.material);m.position.copy(p).setY(0);
 m.renderOrder=3400;m.frustumCulled=false;group.add(m);
 const v=uniforms(m,{amount:0,phase:0,size:d});
 return (phase,amount)=>{v.phase=phase;v.amount=amount;};
}
function castle(c){
 stagePlay(c,'court:order');
 const p=point(c,0);if(!p)return;
 const a=loadAssets(),group=new THREE.Group();
 const tokens=['king','rook'].map((kind,i)=>{
  const d=i===0?1:-1,token=piece(kind,i===0,3320,0,1);
  group.add(token.root);
  const end=exchangePath(p,d,1,0,new THREE.Vector3());
  return {d,token,grounding:onGround(group,token,!mobile()||i===0),trace:trail(group,p,d),
   mark:groundLight(group,end,a.grid,1.27),ring:groundLight(group,end,a.pulse,1.8),dustUp:dust(group,end,.55)};
 });
 cue(c,.48,()=>sfx('boilerHammer'));
 play(c,group,.7,k=>{
  const t=k*.7,swap=ease((t-.10)/.38),exit=ease((t-.58)/.12),pop=ease(t/.13);
  const land=sat((t-.48)/.22);
  for(const {d,token,grounding,trace,mark,ring,dustUp} of tokens){
   const root=token.root,scale=1.76*pop*(1-.25*exit);
   exchangePath(p,d,swap,d>0?.51:.23,root.position);
   root.position.y-=1.65*exit;
   root.rotation.set(0,.57*d*(1-2*swap),d*.21*Math.sin(Math.PI*swap));
   root.scale.setScalar(scale);
   grounding(scale,pop*(1-exit));
   trace(swap,.96*pop*(1-land));mark(1,.9*ease(land*6)*(1-land));
   ring(land,.82*ease(land*9)*(1-land));dustUp(land);
  }
 });
}
function strikePath(p,d,t,impact,pos){
 const run=sat(t/impact),straight=ease(run/.57),cut=ease((run-.49)/.51);
 const hop=Math.sin(Math.PI*run);
 return pos.set(p.x-d*3.05*(1-straight),ground+1.02*hop,p.z+.31+d*1.45*(1-cut));
}
function echoMaterial(){
 const a=loadAssets();
 return a.echo||(a.echo=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{amount:{value:0}},vertexShader:surfaceVertex,
  fragmentShader:`
   varying vec3 worldP,viewN;uniform float amount;
   void main(){
    vec3 v=normalize((viewMatrix*vec4(cameraPosition-worldP,0.)).xyz);
    float edge=pow(1.-max(0.,dot(v,normalize(viewN))),2.);
    gl_FragColor=vec4(1.,.53,.18,amount*(.075+.65*edge));
   }`
 }));
}
const lastImpact=new WeakMap(),strikeGroups=new Map();
let impactCount=0;
function strike(c,t,hurt,finish=false){
 const p=point(t,0),double=powered(c)||finish;
 if(!p||!actorOf(c)||T3.mode!=='battle')return false;
 if(actorOf(c).anim?.act?.kind!=='court:mate'&&cfOnce('courtOrder',200/timeScale()))
  stagePlay(c,double?'court:order':'court:place');
 const time=double?.47:.4,life=time+.29,group=new THREE.Group(),a=loadAssets();
 const inUse=[...strikeGroups.values()].reduce((total,n)=>total+n,0);
 const count=Math.min(double?2:1,Math.max(0,(mobile()?2:3)-inUse));
 const riders=Array.from({length:count},(_,i)=>{
  const token=piece('knight',i===1,3530,0,1);group.add(token.root);
  const echoes=Array.from({length:mobile()?1:2},()=>{
   const m=new THREE.Mesh(a.geometry.knight[0][0],echoMaterial());m.renderOrder=3520;group.add(m);
   return {m,v:uniforms(m,{amount:0})};
  });
  return {token,echoes,d:i===0?1:-1,grounding:onGround(group,token,false)};
 });
 if(count)strikeGroups.set(group,count);
 if(count)play(c,group,life,k=>{
  const t=k*life,down=ease((t-time-.095)/.195);
  for(const {token,echoes,d,grounding} of riders){
   const root=token.root,turn=ease((t/time-.49)/.41);
   strikePath(p,d,t,time,root.position);
   root.position.y-=down*1.8;
   root.rotation.set(0,(d>0?0:Math.PI)+turn*Math.PI/2,.20*Math.sin(t/time*Math.PI)*(1-down));
   const scale=(finish?2.12:1.75)*ease(t/.11)*(1-.18*down);
   root.scale.setScalar(scale);grounding(scale,1-down);
   echoes.forEach(({m,v},i)=>{
    const delay=.065+.058*i,back=t-delay;
    m.visible=back>0&&t<time+.065;
    strikePath(p,d,back,time,m.position);
    m.rotation.copy(root.rotation);m.scale.setScalar(scale*(.94-.12*i));
    v.amount=.49/(1+i)*ease(back/.12)*(1-ease((t-time)/.065));
   });
  }
 },()=>strikeGroups.delete(group));
 cue(c,time,()=>{
  hurt();
  const now=performance.now(),actor=actorOf(t);
  if(!actor||impactCount>=(mobile()?2:3)||now-(lastImpact.get(actor)??-Infinity)<94/timeScale())return;
  lastImpact.set(actor,now);sfx('boilerHammer');
  impactCount++;
  const impact=new THREE.Group(),q=at(p,0,0,.31),mark=groundLight(impact,q,a.grid,1.3);
  const wave=groundLight(impact,q,a.pulse,finish?3.9:2.8),dustUp=dust(impact,q,.75);
  const crack=plane(a.cracks,35),ink=uniforms(crack,{amount:0});crack.position.copy(q).setY(.065);impact.add(crack);
  play(c,impact,.43,k=>{
   const alpha=1-ease((k-.40)/.60),scale=(finish?1.85:1.43)*ease(k/.23);
   crack.scale.set(scale,1,scale);ink.amount=alpha;mark(1,alpha*.68);wave(k,(1-k)*.58);dustUp(k);
  },()=>impactCount--);
 });
 return true;
}
const kingBands=[1,4,6,8,11,13,15];
const seamAngle=(row,step)=>step*Math.PI/8+.12*Math.sin(row*1.73+step*Math.PI/2);
function kingVertex(row,step){
 const [r,y]=kingProfile[row],angle=seamAngle(row,step);
 return new THREE.Vector3(r*Math.sin(angle),y,r*Math.cos(angle));
}
function cutKing(small){
 const a=loadAssets(),key=small?'smallShards':'shards';
 if(a[key])return a[key];
 const fragments=[],step=small?2:1;
 // 六層、不等高的石楔。手機把相鄰兩層合成一塊，保留完整的輪廓。
 for(let band=0;band<6;band+=step)for(let sector=0;sector<4;sector++){
  const lo=kingBands[band],hi=kingBands[band+step],start=sector*4,end=start+4;
  const vertices=[],center=new THREE.Vector3(),low=new THREE.Vector3(0,kingProfile[lo][1],0);
  const high=new THREE.Vector3(0,kingProfile[hi][1],0),tri=(p,q,r)=>vertices.push(p,q,r);
  for(let j=start;j<end;j++){
   tri(low,kingVertex(lo,j+1),kingVertex(lo,j));
   tri(high,kingVertex(hi,j),kingVertex(hi,j+1));
   for(let i=lo;i<hi;i++){
    const p=kingVertex(i,j),q=kingVertex(i,j+1),r=kingVertex(i+1,j),s=kingVertex(i+1,j+1);
    tri(p,q,r);tri(q,s,r);
   }
  }
  for(let i=lo;i<hi;i++){
   const l=new THREE.Vector3(0,kingProfile[i][1],0),h=new THREE.Vector3(0,kingProfile[i+1][1],0);
   const p=kingVertex(i,start),q=kingVertex(i+1,start),r=kingVertex(i,end),s=kingVertex(i+1,end);
   tri(l,p,q);tri(l,q,h);tri(l,s,r);tri(l,h,s);
  }
  for(const p of vertices)center.add(p);
  center.divideScalar(vertices.length);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flatMap(p=>[
   p.x-center.x,p.y-center.y,p.z-center.z
  ]),3));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  fragments.push({geometry,center,sector,band});
 }
 return a[key]=fragments;
}
function marbleCracks(parent){
 const a=loadAssets();
 if(!a.seams){
  const pos=[];
  const line=(i,j,k,l)=>{
   for(const v of [kingVertex(i,j),kingVertex(k,l)])pos.push(v.x*1.025,v.y+.002,v.z*1.025);
  };
  for(const i of kingBands.slice(1,-1))for(let j=0;j<16;j++)line(i,j,i,j+1);
  for(let j=0;j<16;j+=4)for(let i=2;i<15;i++)line(i,j,i+1,j);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const material=new THREE.LineBasicMaterial({color:'#673832',depthWrite:false,transparent:true});
  a.seams={geometry,material};
 }
 const lines=new THREE.LineSegments(a.seams.geometry,a.seams.material);
 parent.add(lines);lines.renderOrder=3360;return lines;
}
function breakKing(scene,royal,small){
 const a=loadAssets();
 const debris=cutKing(small).map(({geometry,center,sector,band},i)=>{
  const mesh=new THREE.Mesh(geometry,a.stone[1]);mesh.renderOrder=3360;scene.add(mesh);
  uniforms(mesh,{mist:0,clipFloor:1});
  const angle=sector*Math.PI/2+.64+.55*Math.sin(i*7.32),speed=.64+band*.29;
  return {mesh,center,x:Math.sin(angle)*speed+1.1,z:Math.cos(angle)*speed,
   up:.64+.22*band,floor:geometry.boundingSphere.radius*1.32,spin:.7+.3*Math.sin(i*5.1)};
 });
 const cross=new THREE.Mesh(a.crown,a.stone[2]);cross.renderOrder=3365;scene.add(cross);
 uniforms(cross,{mist:0,clipFloor:0});
 const origin=new THREE.Vector3(),crown=new THREE.Vector3(),scale=2.32;
 // 每塊以自己的起點求落地時間。碰撞後一次短彈跳，之後只在棋盤上滑停。
 function fall(mesh,start,age,floor,vx,vz,up,spin,tilt,gravity,bounce){
  const drop=Math.max(0,start.y-floor),hit=(up+Math.sqrt(up*up+2*gravity*drop))/gravity;
  const elapsed=Math.max(0,age-hit),speed=(gravity*hit-up)*bounce,air=Math.min(age,hit);
  const roll=.20*(1-Math.exp(-elapsed*6)),travel=air+roll;
  const y=age<hit?start.y+up*air-.5*gravity*air*air:floor+Math.max(0,speed*elapsed-gravity*.5*elapsed*elapsed);
  mesh.position.set(start.x+vx*travel,y,start.z+vz*travel);
  const rotation=air+roll;
  mesh.rotation.set(spin*rotation*5.4,rotation*spin*4.0,tilt-rotation*spin*6.4);
 }
 return (age,exit)=>{
  const visible=age>=0&&exit<1;
  cross.visible=visible;
  debris.forEach(({mesh})=>{mesh.visible=visible;});
  if(!visible)return;
  royal.updateMatrix();
  for(const {mesh,center,x,z,up,floor,spin} of debris){
   origin.copy(center).applyMatrix4(royal.matrix);
   fall(mesh,origin,age,ground+floor,x,z,up,spin,royal.rotation.z,25,.24);
   mesh.scale.setScalar(scale*(1-exit));
  }
  crown.set(0,1.19,0).applyMatrix4(royal.matrix);
  fall(cross,crown,age,ground+.18,1.25,2.86,.78,1.35,royal.rotation.z,23,.24);
  cross.rotation.x+=ease((age-.46)/.48)*1.25;
  cross.scale.setScalar(scale*(1-exit));
 };
}
function flash(group,p,color,materials){
 const material=new THREE.SpriteMaterial({
  map:T3.glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color
 });
 materials.push(material);
 const s=new THREE.Sprite(material);
 s.renderOrder=3600;group.add(s);s.position.copy(p);
 return (age,life,size,position)=>{
  if(position)s.position.copy(position);
  s.visible=age>=0&&age<life;
  if(s.visible){s.scale.setScalar(size*(.65+age/life));s.material.opacity=(1-age/life)*.75;}
 };
}
function fitMobile(cam,target,subjects,weight){
 if(!weight)return;
 const test=new THREE.Vector3(),bounds=new THREE.Box2(),offset=new THREE.Vector3();
 const side=new THREE.Vector3(),up=new THREE.Vector3();
 for(let i=0;i<3;i++){
  cam.updateMatrixWorld();
  bounds.makeEmpty();
  for(const {position,scale,royal} of subjects){
   const s=scale.x;
   for(const x of [-.46,.48])for(const y of [0,royal?1.38:1.36])
    bounds.expandByPoint(test.copy(position).add(offset.set(x*s,y*s,0)).project(cam));
  }
  const span=bounds.getSize(new THREE.Vector2()),mid=bounds.getCenter(new THREE.Vector2());
  const desiredY=cam.aspect>1?.12:.055;
  const roomX=Math.max(0,.84-span.x/2),roomY=Math.max(0,.58-span.y/2);
  const correctionX=mid.x-THREE.MathUtils.clamp(mid.x,-roomX,roomX);
  const correctionY=mid.y-desiredY-THREE.MathUtils.clamp(mid.y-desiredY,-roomY,roomY);
  const distance=cam.position.distanceTo(target),viewHeight=distance/cam.projectionMatrix.elements[5];
  side.setFromMatrixColumn(cam.matrixWorld,0);up.setFromMatrixColumn(cam.matrixWorld,1);
  offset.copy(side).multiplyScalar(correctionX*viewHeight*cam.aspect);
  offset.addScaledVector(up,correctionY*viewHeight).multiplyScalar(weight);
  cam.position.add(offset);target.add(offset);
  const dolly=Math.max(0,span.y/1.16-1,span.x/1.68-1);
  cam.position.addScaledVector(test.copy(cam.position).sub(target),Math.min(.52,dolly)*weight);
  cam.lookAt(target);
 }
}
function mate(c){
 stagePlay(c,'court:mate');
 const p=point(c,0),foes=E().map(e=>point(e,0)).filter(Boolean);
 if(!p||!foes.length||T3.mode!=='battle')return;
 const a=loadAssets(),small=mobile(),still=reduced(),scene=new THREE.Group();
 const q=foes.reduce((s,x)=>s.add(x),new THREE.Vector3()).divideScalar(foes.length);
 const king=piece('king',true),horse=piece('knight'),royal=king.root,knight=horse.root;
 royal.position.copy(at(q,0,0,.88)).setY(ground);
 scene.add(royal,knight);
 const kingGround=onGround(scene,king,true),horseGround=onGround(scene,horse,!small);
 const cracks=still?null:marbleCracks(royal),burst=still?null:breakKing(scene,royal,small);
 const landing=at(q,.57,0,.88);
 const cellCenter=x=>(Math.floor(x/1.25)+.5)*1.25;
 const tileCenter=new THREE.Vector3(cellCenter(landing.x),ground,cellCenter(landing.z));
 const tiles=groundLight(scene,tileCenter,a.grid,8.75,7),wave=groundLight(scene,landing,a.pulse,5.8);
 const approach=groundLight(scene,at(p,0,0,.18),a.pulse,3.9);
 const crownDust=still?null:dust(scene,landing,1.8);
 const materials=[];
 const hitFlash=flash(scene,at(q,0,1.41,.88),red,materials),landFlash=flash(scene,at(landing,0,.24),gold,materials);
 const handFlash=flash(scene,p,gold,materials);
 const destination=at(q,-2.68,0,.89).setY(ground);
 const contact=3.28,hold=.08,split=3.53;
 play(c,scene,4.6,k=>{
  const t=k*4.6,e=(s,d)=>ease((t-s)/d),fly=e(.78,1.3);
  const held=still?t:t-Math.min(hold,Math.max(0,t-contact));
  const rush=ease((held-2.51)/.79);
  const hand=cfHand(c)||p;
  knight.position.lerpVectors(hand,destination,fly);
  knight.position.y+=1.56*Math.sin(fly*Math.PI)+1.13*Math.sin(rush*Math.PI);
  knight.position.x+=1.86*rush;
  knight.rotation.y=(1-fly)*5;knight.rotation.z=.32-.59*rush;
  const horseScale=e(.7,.21)*(.21+1.56*fly)*(1-e(3.74,.61));
  knight.scale.setScalar(horseScale);knight.visible=horseScale>.01;
  const fall=still?sat((t-contact)/.47):sat((Math.min(t,split)-contact-hold)/(split-contact-hold));
  royal.rotation.z=still?-.94*ease(fall):-.56*fall**2;
  royal.position.y=ground+(still?.43:.12)*fall;
  const kingScale=2.32*e(1.22,.84)*(still?1-e(3.94,.44):1);
  royal.scale.setScalar(kingScale);royal.visible=kingScale>.01&&(still||t<split);
  if(cracks)cracks.visible=t>=contact&&t<split;
  if(burst)burst(t-split,e(4.24,.35));
  kingGround(kingScale,royal.visible?1:0);horseGround(horseScale);
  const land=e(3.75,.087)*(1-e(4.18,.42));
  tiles(6.5*sat((t-3.75)/.62),land*.93);
  wave(sat((t-3.75)/.63),land*.7);crownDust?.((t-3.75)/.68);
  approach(e(1.86,.68),e(1.86,.08)*(1-e(2.02,.5))*.76);
  handFlash(t-.8,.36,1.42,hand);
  hitFlash(t-contact,.22,2.45);landFlash(t-3.75,.21,2.62);
  if(still)return;
  const cam=T3.cam,over=e(.88,1.28)-e(2.18,.96);
  const target=at(p,0,1.44).lerp(at(q,-1.03,1.39,.72),fly);
  const eye=at(target,-.86+2.4*fly-2.18*rush,.21+6.8*over+.48*rush,2.94+3.42*fly+1.84*over+Math.max(0,1.32-cam.aspect)*3);
  const reveal=e(3.65,.61),w=e(0,.58)*(1-e(4.18,.42));
  target.lerp(at(p,0,1.27),reveal);eye.lerp(at(p,-.43,1.58,4.13),reveal);
  // 橫拿手機時整個畫面被往上推（T3.viewY），特寫要退後並抬高，才不會切到頭
  if(small&&cam.aspect>1){
   eye.sub(target).multiplyScalar(1.3).add(target);
   const lift=2*(T3.viewY||0)/innerHeight*eye.distanceTo(target)/cam.projectionMatrix.elements[5];
   eye.y+=lift;target.y+=lift;
  }
  cam.position.lerp(eye,w);target.lerp(T3.camLook,1-w);cam.lookAt(target);
  if(small&&knight.visible&&t>=1.25&&t<4.15){
   const subjects=[knight];
   if(royal.visible)subjects.push({position:royal.position,scale:royal.scale,royal:true});
   else if(t>=split)subjects.push({position:landing,scale:royal.scale,royal:true});
   fitMobile(cam,target,subjects,e(1.25,.25)*(1-e(3.79,.36)));
  }
  cam.rotateZ(-.09*over);cam.updateMatrixWorld();
 },()=>materials.forEach(material=>material.dispose()));
 // 音效沿用戰鬥 cue，由同一組時間常數對齊接觸與落地。
 cue(c,.8,()=>sfx('boilerLatch'));
 cue(c,contact,()=>sfx('boilerLatch'));
 cue(c,3.75,()=>{sfx('boilerHammer');if(!still)threeShake(.36);});
}
CHARFX.stone={...base,frame,
 get stageOnly(){return wear()||base.stageOnly;},
 get ultWait(){return wear()&&vfxOn()?3750:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?850:base.ultRecovery;},
 cast:{...base.cast,stS1:c=>wear()?build(c):base.cast.stS1(c),
 stS2:c=>wear()?castle(c):base.cast.stS2(c),stUlt:c=>wear()?mate(c):base.cast.stUlt(c)},
 hit(c,t,opt,hurt){return wear()?!!opt.quake&&strike(c,t,hurt):base.hit(c,t,opt,hurt);},
 finish(c,t){return wear()?strike(c,t,()=>stagePlay(t,'crit'),true):base.finish(c,t);}
};
})();

