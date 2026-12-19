'use strict';
// 蜜塔蘭・巴黎之夢。動作與粒子只讀取築夢、睡夢及共享狀態。
(()=>{
const tau=Math.PI*2, gold='#ffce66', rose='#ff4385';
const smooth=(x,a,b)=>{ const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k); };
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
Object.assign(ANIM,{
  'mi:flick':{dur:.69,keys:[
    [0,{}],[.28,{spine:.07,armLL:.18,handL:.16,x:-.045,head:.07}],
    [.45,{spine:-.09,head:-.06,armUL:.035,armLL:-.33,handL:-.16,x:.085,skirt:.06,glow:.8}],
    [.68,{spine:-.04,armLL:-.21,x:.045}],[1,{}]]},
  'mi:echo':{dur:.55,keys:[
    [0,{}],[.24,{spine:-.055,armLL:-.18,head:-.1}],
    [.49,{armLL:.22,handL:.17,spine:.06,head:.08,y:.03,glow:.7}],[1,{}]]},
  'mi:dream':{dur:1,keys:[
    [0,{}],[.24,{head:.05,spine:.025,armLL:.13,glow:.5}],
    [.6,{head:-.19,armLL:-.27,spine:-.11,sy:.945,skirt:-.06}],[1,{}]]},
  'mi:awaken':{dur:.86,keys:[
    [0,{}],[.19,{head:-.13,armLL:-.2,spine:-.065,sy:.96}],
    [.45,{head:.105,armLL:.24,handL:.08,spine:.065,y:.075,glow:1}],
    [.7,{head:.05,armLL:.12,y:.038}],[1,{}]]},
  'mi:curtain':{dur:3.35,keys:[
    [0,{}],[.16,{spine:-.045,head:-.15,armLL:-.25,handL:.07,sy:.96}],
    [.28,{spine:.035,head:.09,armLL:.19,handL:.09,y:.03,glow:.9}],
    [.4,{head:.135,spine:.08,armLL:.25,y:.11,skirt:.055}],
    [.58,{head:.09,armLL:.08,y:.14,skirt:-.065}],
    [.7,{head:-.07,armUL:.03,armLL:-.32,spine:-.075,handL:-.18,y:.065,glow:.95}],
    [.86,{head:-.16,spine:-.095,armLL:-.23,sy:.955}],[1,{}]]}
});
function palm(c){
  const hand=actorOf(c)?.rig?.bones.handL;
  return hand?hand.localToWorld(V(45/1536,130/1536,.045)):stagePoint(c,.84);
}
function starTex(){
  return cfTex('miStar',128,128,g=>{
    g.translate(64,64);
    g.fillStyle='#fff6b7';g.shadowColor='#ff912b';g.shadowBlur=10;
    for(const r of [58,35]){
      g.beginPath();g.moveTo(0,-r);
      for(let i=0;i<4;i++){ g.quadraticCurveTo(4,-4,r,0);g.rotate(tau/4); }
      g.fill();g.rotate(tau/8);g.fillStyle='white';
    }
  });
}
function moonTex(){
  return cfTex('miMoon',256,256,g=>{
    const tint=g.createLinearGradient(25,18,185,232);
    ['#fffad6','#f1a237','#fff0a4','#e45124','#fffac1'].forEach((c,i)=>tint.addColorStop(i/4,c));
    g.fillStyle=tint;g.strokeStyle='#fff3ae';g.lineWidth=4;g.shadowColor='#e63768';g.shadowBlur=14;
    g.beginPath();g.moveTo(178,24);g.bezierCurveTo(-13,-18,-13,277,214,201);
    g.bezierCurveTo(84,203,74,49,178,24);g.fill();g.stroke();
    g.shadowBlur=0;g.fillStyle='#b2194f';
    for(const [x,y,r] of [[87,81,6],[75,119,13],[90,162,8],[115,185,5]]){
      g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.76,y);g.lineTo(x,y+r);g.lineTo(x-r*.76,y);g.fill();
    }
    g.drawImage(starTex().image,124,50,92,108);
  });
}
function burst(p,n,r){
  cfFlutter(starTex(),n,.24,.68,()=>{
    const a=rnd2(0,tau),v=rnd2(.55,1.65)*r;
    return {p:[p.x,p.y,p.z+.1],v:[Math.cos(a)*v,.75+Math.sin(a)*v,rnd2(-.2,.2)]};
  },{grav:3,add:true});
}
// 帶狀網格沿拋物線前進。連續追擊分開走上、下弧。
function trail(start,end,bend,width,tint,life){
  const geo=new THREE.BufferGeometry(),n=24,verts=new THREE.BufferAttribute(new Float32Array(6*(n+1)),3),idx=[];
  for(let i=0;i<n;i++){ const j=i*2;idx.push(j,j+1,j+2,j+1,j+2,j+3); }
  geo.setAttribute('position',verts);geo.setIndex(idx);
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:tint,side:THREE.DoubleSide,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.frustumCulled=false;
  const at=k=>{
    const p=start.clone().lerp(end,k); p.y+=Math.sin(k*Math.PI)*bend;return p;
  };
  cfFx(m,life,k=>{
    for(let i=0;i<=n;i++){
      const f=i/n,u=clamp(1.7*k-.7*(1-f),0,1),p=at(u),w=width*Math.sin(f*Math.PI)*Math.sin(u*Math.PI);
      verts.setXYZ(2*i,p.x,p.y-w,p.z);verts.setXYZ(2*i+1,p.x,p.y+w,p.z);
    }
    verts.needsUpdate=true;m.material.opacity=cfFade(k)*.84;
  });
  cfSprite(starTex(),width*6,life*.6,(k,s)=>{ s.position.copy(at(k));s.material.rotation=k*3; },{add:true});
}
function hit(c,tgt,opt,hurt){
  const actor=actorOf(c),victim=actorOf(tgt);
  if(!actor||!victim)return false;
  const now=performance.now(), follow=!!opt.chase;
  if((now-(actor.miLast??-1000))*timeScale()>140)actor.miHits=0;
  actor.miLast=now;
  const i=actor.miHits++, bend=follow?(i%2?1.65:-.75):.48;
  if(follow&&!i&&!c.sleep)stagePlay(c,'mi:echo');
  const valid=()=>T3.mode==='battle'&&actorOf(c)===actor&&actorOf(tgt)===victim;
  vfxLater(i*86+(follow&&!i?107:0),()=>{
    if(!valid())return;
    const a=palm(c),b=stagePoint(tgt,.54);
    trail(a,b,bend,.12,follow?gold:rose,.38);
    trail(a,b,bend+.07,.036,'#fffbe2',.38);
    cfSprite(moonTex(),follow?.68:.96,.28,(k,s)=>{
      s.position.copy(a).lerp(b,k);s.position.y+=Math.sin(k*Math.PI)*bend;
      s.material.rotation=k*4.9;
    });
    vfxLater(228,()=>{
      if(!valid())return;
      hurt();burst(b,follow?9:15,1.55);
      cfSprite(T3.glowTex,1.9,.35,(k,s)=>{s.position.copy(b);s.material.color.set(follow?gold:rose);},{add:true});
      fxSlash(b,follow?gold:rose,i%2?-1:1,opt.crit?1.3:.91);
    });
  });
  return true;
}
function warmth(c){
  const awake=hasBuff(c,'mitaEmp'),p=stagePoint(c,.5);
  stagePlay(c,awake?'mi:awaken':'mi:dream');
  if(!p)return;
  const n=awake?(c.crystal?9:5):2;
  for(let i=0;i<n;i++)cfSprite(awake?starTex():moonTex(),awake?.55:.51,1.06,(k,s)=>{
    const a=i*tau/n+k*4,r=Math.sin(k*Math.PI)*.97;
    s.position.set(p.x+Math.cos(a)*r,p.y+.96*k+.17*Math.sin(a),p.z+.2+Math.sin(a)*r);
    s.material.rotation=awake?a:.4*Math.sin(a);
  });
  fxRing(p,awake?gold:rose,1.7,cfLife(.89));
}
let requested=false, paris, active;
function setParis(url){
  new THREE.TextureLoader().load(url,t=>{
    t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;paris=t;
  });
}
function frame(a,u,dt){
  if(!requested){
    requested=true;
    const script=document.createElement('script');
    script.src='assets/bg/mitalan-paris.js';document.head.appendChild(script);
  }
  const dream=u.sleep,lit=hasBuff(u,'mitaEmp'),t=a.anim.t;
  a.anim.poseK=1;
  a.anim.pose=dream?{head:-.12,spine:-.05,armLL:-.17,y:.012*Math.cos(2*t)}:
    {armLL:.045*Math.sin(2*t),handL:.045*Math.cos(2*t),head:.025*Math.sin(1.35*t),skirt:.022*Math.sin(t)};
  if(a.anim.dead||!vfxOn()){ a.extra.visible=false;return; }
  a.extra.visible=true;
  if(!a.miLight){
    a.miLight=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:gold,
      blending:THREE.AdditiveBlending,depthWrite:false}));
    a.miLight.renderOrder=4300;a.extra.add(a.miLight);
  }
  a.miLight.position.copy(palm(u)).sub(a.extra.position);
  a.miLight.scale.setScalar((lit?.78:.39)+.09*Math.sin(t*4));
  a.miLight.material.opacity=lit?.85:.54;
  cfOrbit(a,dt,lit?3:dream?2:0,3,()=>new THREE.Sprite(new THREE.SpriteMaterial({
    map:dream?moonTex():starTex(),transparent:true,depthWrite:false
  })),{r:.68,y:dream?1.96:1.05,speed:dream?.72:2,scale:dream?.26:.32});
  for(const s of a.orbit||[])s.material.map=dream?moonTex():starTex();
}

// 舞台背景在螢幕空間繪製，絲絨側幕和金色滾邊隨開場向兩側捲起。
function scenery(root){
  const uniforms={city:{value:paris||T3.glowTex},ready:{value:paris?1:0},
    aspect:{value:1},fade:{value:0},openK:{value:0},pan:{value:0},dawn:{value:0}};
  const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.98,1.);}';
  function plane(order,fragmentShader){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,uniforms,vertexShader,fragmentShader}));
    m.frustumCulled=false;m.renderOrder=order;root.add(m);
  }
  plane(10,`varying vec2 v; uniform sampler2D city; uniform float ready,aspect,pan,fade,dawn;
    void main(){
      vec2 d=vec2(min(.98,aspect*.49),min(1.,2./aspect));
      d.y*=.96;
      float shift=mix(.22-.035*pan,.3-.19*pan,smoothstep(.48,1.25,aspect));
      vec2 uv=(v-.5)*d+vec2(.5+(.995-d.x)*shift,.5)+vec2(0.,.04*(pan-.5));
      vec3 col=mix(vec3(.1,.035,.21),texture2D(city,clamp(uv,.002,.998)).rgb,ready);
      col*=.96-.55*dot(v-.5,v-.5);
      col+=vec3(.44,.19,.08)*exp(-abs(v.y-.33)*6.)*dawn;
      gl_FragColor=vec4(col,fade);
    }`);
  plane(200000,`varying vec2 v;uniform float openK,fade,aspect;
    void main(){
      float x=min(v.x,1.-v.x),s=1.-openK;
      float edge=.013+.52*s+(.14*pow(v.y,4.)+.02*sin(7.*v.y+1.))*openK;
      float dist=(edge-x)*aspect;
      float pleat=sin((x/max(edge,.01))*34.+v.y*2.5);
      vec3 cloth=mix(vec3(.095,.008,.07),vec3(.72,.053,.20),pow(.5+.5*pleat,1.7));
      float trim=1.-smoothstep(.001,.003,min(abs(dist-.005),abs(dist-.016)));
      trim+=step(.69,cos(v.y*185.))*(1.-smoothstep(.001,.004,abs(dist-.032)));
      gl_FragColor=vec4(mix(cloth,vec3(1.,.74,.32),trim),fade*smoothstep(-.002,.001,dist));
    }`);
  return uniforms;
}
function sprite(root,map,order,add=false){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,
    depthTest:false,fog:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));
  s.renderOrder=order;root.add(s);return s;
}
// 月牙的內外弧共用兩個端點。凹面鑲嵌紅寶石，吊星依序擺動。
function ornament(root){
  const group=new THREE.Group();root.add(group);
  const shape=new THREE.Shape();
  shape.moveTo(.48,.88);shape.bezierCurveTo(-1.43,1.27,-1.43,-1.27,.48,-.88);
  shape.bezierCurveTo(-.73,-.72,-.73,.72,.48,.88);
  const light={value:0},alpha={value:0};
  // 獨立的暖金反射帶，避免戰場燈光將月牙正面照成純白。
  function jewelMaterial(ruby){
    return new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{light,alpha,ruby:{value:ruby?1:0}},
      vertexShader:`varying vec3 N,P;void main(){
        N=normalize(normalMatrix*normal);P=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec3 N,P;uniform float light,alpha,ruby;
        void main(){
          vec3 n=normalize(N);
          float band=.5+.5*sin(11.*P.y-4.*P.x+5.*n.x+2.*n.y+light);
          float edge=1.-abs(n.z);
          float flash=pow(max(0.,dot(n,normalize(vec3(.5,.48,1.)))),15.);
          vec3 gold=mix(vec3(.61,.24,.06),vec3(1.,.83,.39),band);
          vec3 red=mix(vec3(.32,.02,.13),vec3(1.,.095,.35),band);
          vec3 c=mix(gold,red,ruby)+vec3(.96,.87,.65)*(flash+.42*edge+.4*pow(band,13.));
          gl_FragColor=vec4(c,alpha);
        }`
    });
  }
  const body=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.065,bevelThickness:.024,
    bevelSize:.025,bevelSegments:3,curveSegments:48}),jewelMaterial(false));
  body.renderOrder=200;group.add(body);
  for(const path of [shape.curves[0],shape.curves[1]]){
    const points=path.getPoints(88).map(p=>V(p.x,p.y,.096));
    const rim=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({color:'#fff6c5',fog:false,transparent:true}));
    rim.renderOrder=210;group.add(rim);
  }
  const gems=[];
  for(let i=-4;i<=4;i++){
    const a=i*.36;
    const ruby=new THREE.Mesh(new THREE.OctahedronGeometry(1),jewelMaterial(i%2===0));
    ruby.position.set(.27-.97*Math.cos(a),.86*Math.sin(a),.107);
    ruby.scale.setScalar(i%2?.041:i===0?.146:.079);
    ruby.renderOrder=250;group.add(ruby);gems.push(ruby);
  }
  const strings=[[-.67,-.67,.29],[-.44,-.84,.41],[-.17,-.93,.25],[.31,.88,.69]].map(([x,y,len])=>{
    const pivot=new THREE.Group();pivot.position.set(x,y,.11);group.add(pivot);
    const wire=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,len,6),
      new THREE.MeshBasicMaterial({color:'#ffdf8e',transparent:true,fog:false}));
    wire.position.y=-len*.5;wire.renderOrder=300;pivot.add(wire);
    const star=sprite(pivot,starTex(),400);star.position.y=-len;star.scale.setScalar(len>.5?.65:.28);
    return pivot;
  });
  const halo=sprite(root,T3.glowTex,150,true);halo.material.color.set('#ff8b45');
  return (p,size,t,fade)=>{
    group.position.copy(p);group.scale.setScalar(size);group.visible=size>.005;
    group.rotation.set(.08*Math.cos(3*t),.38*Math.sin(3*t)+tau*smooth(t,.77,1.52),-.22+.16*Math.sin(t*2));
    gems.forEach((m,i)=>m.rotation.y=t*3+i);
    strings.forEach((m,i)=>m.rotation.z=.21*Math.sin(6*t+i*.68));
    group.traverse(o=>{if(o.material)o.material.opacity=fade;});
    light.value=t*3;alpha.value=fade;
    halo.position.copy(p);halo.scale.setScalar(size*4.4);halo.material.opacity=.48*fade;
  };
}
function constellation(root,allies){
  const particles=Array.from({length:T3.mobile?36:84},(_,i)=>{
    const s=sprite(root,starTex(),500,true),a=i*2.4;
    s.material.color.set(i%3?gold:rose);
    return {s,a,r:rnd2(.6,2.1),delay:rnd2(0,.34),dest:allies[i%allies.length]};
  });
  return (t,p,fade)=>{
    for(const {s,a,r,delay,dest} of particles){
      const open=smooth(t,.68+delay,1.74),send=smooth(t,1.97+delay,2.72+delay);
      const angle=a+open*3+t*.45;
      s.position.copy(p).add(V(Math.cos(angle)*r*1.48,Math.sin(angle)*r,Math.sin(a*7)*.55).multiplyScalar(open));
      s.position.lerp(dest,send);s.position.y+=Math.sin(send*Math.PI)*.46;
      s.material.rotation=angle;s.material.opacity=open*fade*(1-send);
      s.scale.setScalar(.04+r*.053+.038*Math.sin(a+t*6));
    }
  };
}
const hitMs=2850,end=3.32;
function finale(c){
  active?.stop();
  const actor=actorOf(c),origin=stagePoint(c,.55);
  if(!actor||!origin)return;
  const party=aliveAllies().map(u=>stagePoint(u,.71)).filter(Boolean);
  if(!party.length)return;
  const arm=actor.rig?.meshes.find(m=>m.userData.layer===2)?.material;
  const original=arm?.map;
  // 手臂圖層的月牙離手後暫時隱藏，改由舞台上的立體月牙接續。
  const emptyHand=original&&cfTex('miReleased',1024,1536,g=>{
    g.drawImage(original.image,0,0);g.clearRect(821,172,133,155);
  });
  const center=party.reduce((p,q)=>p.add(q),V()).multiplyScalar(1/party.length);
  const root=new THREE.Group();T3.scene.add(root);
  const sky=scenery(root),moon=ornament(root),stars=constellation(root,party);
  const seals=party.map(p=>{
    const s=sprite(root,moonTex(),5900);s.position.copy(p);s.position.y+=1.15;return s;
  });
  const mist=cfTex('miMist',512,160,g=>{
    for(let i=0;i<46;i++){
      const x=54+404*(i/45),y=80+Math.sin(i*5)*19,r=33+22*Math.sin(i/45*Math.PI);
      const dust=g.createRadialGradient(x,y,0,x,y,r);
      dust.addColorStop(0,'#ffe6dc8a');dust.addColorStop(.53,'#ff8aaa47');dust.addColorStop(1,'#c6529900');
      g.fillStyle=dust;g.fillRect(x-r,y-r,2*r,2*r);
    }
  });
  const clouds=party.map((p,i)=>{
    const s=sprite(root,mist,51);s.position.set(p.x,.015,p.z);s.scale.set(2.67,.55,1);
    return s;
  });
  const actors=[...T3.actors.values()];
  const initial=actors.map(a=>[a,(a.rig?.meshes||[]).map(m=>[m,m.material.opacity]),a.extra?.visible]);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speed=timeScale(),start=performance.now(),duration=end*1000/speed;
  const ui=['game','banner','huds','fx'].map(id=>$(id).animate([
    {opacity:1},{opacity:0,offset:.08},{opacity:0,offset:.87},{opacity:1}
  ],duration));
  stagePlay(c,'mi:curtain');
  let launch;
  function frame(){
    const t=(performance.now()-start)*speed/1000;
    if(T3.mode!=='battle'||actorOf(c)!==actor||t>=end){stop();return;}
    const fade=smooth(t,0,.31)*(1-smooth(t,2.89,end));
    const rise=smooth(t,.76,1.72),share=smooth(t,1.99,2.81);
    const cam=T3.cam,aspect=cam.aspect;
    const vertical=1-smooth(aspect,.55,1.08);
    const focus=origin.clone().add(V(Math.min(.43,aspect*.36)+.22*vertical*rise,.16+(.39+.3*vertical)*rise,0));
    focus.lerp(center,share);
    const zoom=Math.max(2.72+1.01*rise,(2.02+rise*1.34)/aspect);
    const width=Math.max(...party.map(q=>Math.abs(q.x-center.x)))*2+2.56;
    const h=THREE.MathUtils.lerp(zoom,Math.max(4.45,width/aspect),share);
    if(!reduced){
      const d=h/(2*Math.tan(cam.fov*Math.PI/360));
      cam.position.lerp(focus.clone().add(V(.12-.26*rise,.13+.83*share,d)),fade);
      cam.lookAt(T3.camLook.clone().lerp(focus,fade));
      cam.rotateZ(.035*fade*(rise*2-1));cam.updateMatrixWorld();
    }
    sky.aspect.value=aspect;sky.fade.value=fade;sky.pan.value=rise;
    sky.openK.value=reduced?1:smooth(t,.12,.74);
    sky.dawn.value=smooth(t,2.42,2.84)*(1-smooth(t,2.84,3.18));
    initial.forEach(([a,meshes])=>{
      const hide=a===actor?0:a.unit.isAlly?1-share:1;
      meshes.forEach(([m,o])=>m.material.opacity=o*(1-fade*hide));
      if(a.extra&&fade>.05)a.extra.visible=false;
      a.shadow.material.opacity*=1-fade;a.ring.material.opacity*=1-fade;
    });
    if(!launch&&t>=.76)launch=palm(c);
    if(original)arm.map=t>.81&&t<2.73?emptyHand:original;
    const apex=origin.clone().add(V(1.14,1.09+.86*vertical,0));
    apex.lerp(center.clone().add(V(0,1.36,0)),share);
    const p=(launch||palm(c)).clone().lerp(apex,rise);
    p.y+=.43*Math.sin(Math.PI*rise)+.42*Math.sin(Math.PI*share);
    const shown=smooth(t,.74,.86)*(1-smooth(t,2.09,2.53));
    moon(p,(.12+rise*.62)*shown,t,shown);stars(t,p,fade);
    clouds.forEach((s,i)=>{
      s.position.x=party[i].x+.12*Math.sin(t*2+i);
      s.material.opacity=fade*(party[i].distanceToSquared(origin)<.25?1:share);
    });
    seals.forEach((s,i)=>{
      const k=smooth(t,2.48+.035*i,2.83);
      s.scale.setScalar(.45*k);s.material.opacity=k*fade;s.material.rotation=.25*Math.sin(t*7+i);
    });
  }
  function stop(){
    clearTimeout(timer);ui.forEach(a=>a.cancel());
    if(original)arm.map=original;
    initial.forEach(([a,meshes,vis])=>{
      meshes.forEach(([m,o])=>m.material.opacity=o);
      if(a.extra)a.extra.visible=vis??true;
    });
    T3.scene.remove(root);
    root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
    active=null;
  }
  const timer=setTimeout(stop,duration+50);active={frame,stop};
}
T3.hooks.push(()=>active?.frame());
function lobby(host,close){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const lights=close?[[853,487],[939,449],[845,560],[308,227],[696,614],[459,721],[722,1236]]:
    [[876,256],[919,237],[910,315],[410,243],[627,339],[509,402],[361,961]];
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 1024 1536');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('preserveAspectRatio',close?'xMidYMax meet':'xMidYMid meet');
  svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen';
  svg.innerHTML=lights.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
    <path fill="#fff2b2" d="M0-55Q3-4 39 0Q3 4 0 55Q-3 4-39 0Q-3-4 0-55">
      <animateTransform attributeName="transform" type="scale" values="0;.95;0;0" keyTimes="0;.12;.29;1" dur="4.7s" begin="-${i*.68}s" repeatCount="indefinite"/>
    </path></g>`).join('');
  host.appendChild(svg);
}
CHARFX.mitalan={stageOnly:true,get ultWait(){return vfxOn()?hitMs:1000;},
  cast:{miS1:c=>stagePlay(c,'mi:flick'),miS2:warmth,miUlt:finale},hit,frame,setParis,lobby};
})();
