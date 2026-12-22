'use strict';
// 溫芙蕾那：舉杯、潑酒、化羽。手動與晶化自動大招共用完整演出。
(()=>{
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),red='#ed103e',gold='#ffbb74',tau=2*Math.PI;
const ease=(t,a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k);};
const wind={armLL:.135,head:.056,spine:.055,x:-.038};
const pour={armUL:.019,armLL:-.342,handL:-.38,head:-.08,spine:-.095,x:.058,skirt:.066,glow:.56};
Object.assign(ANIM,{
  'wf:spill':{dur:.76,keys:[[0,{}],[.21,wind],[.4,pour],[.56,{armLL:-.22,handL:-.25,spine:-.04}],[1,{}]]},
  'wf:split':{dur:.88,keys:[[0,{}],[.15,{armLL:-.16,head:-.065,sy:.97}],
    [.34,{armLL:.17,handL:-.31,spine:.054,y:.062,glow:.82}],
    [.6,{armLL:-.09,head:.09,skirt:-.06}],[1,{}]]},
  'wf:toast':{dur:5.48,keys:[[0,{}],[.1,{armLL:.12,handL:-.16,head:-.084,spine:.032}],
    [.157,{armLL:.18,handL:-.23,head:.047,spine:.035}],
    [.2,{...pour,armLL:-.38,handL:-.62}],[.26,{armLL:-.28,handL:-.43,head:.135}],
    [.52,{head:.11}],[.81,{armLL:-.13,head:-.11}],
    [.86,{head:.045,armLL:.135,handL:-.15}],[.92,{head:-.094,armLL:.048,glow:.48}],[1,{}]]}
});
let textures,front,requested=false,active;
function setBird(url,frontal=false){
  new THREE.TextureLoader().load(url,t=>{
    const slice=(y,h)=>{
      const tex=t.clone();tex.repeat.set(1,h/1254);tex.offset.y=1-(y+h)/1254;
      tex.encoding=THREE.sRGBEncoding;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;T3.warm?.(tex);return tex;
    };
    t.dispose();   // 只用切好的
    if(frontal)front=[slice(0,670),slice(680,574)];else textures=[slice(0,514),slice(550,704)];
  });
}
function frame(a,u){
  if(!requested){
    requested=true;
    const s=document.createElement('script');s.src='assets/bg/wenfu-raven.js';document.head.appendChild(s);
  }
  const t=a.anim.t;
  a.anim.poseK=1;a.anim.pose={armLL:.023*Math.sin(t*1.6),handL:-.04*Math.sin(t*1.6),skirt:.023*Math.cos(t*1.85),head:.02*Math.cos(t)};
}
function rim(c){
  const hand=actorOf(c)?.rig?.bones.handL;
  return hand?hand.localToWorld(V(64/1536,150/1536,.055)):stagePoint(c,.85);
}
function feather(){
  return cfTex('wfFeather',80,208,g=>{
    g.fillStyle='#220b1b';g.strokeStyle='#d02342';g.lineWidth=3;
    g.beginPath();g.moveTo(62,196);g.bezierCurveTo(4,136,-11,56,63,5);g.quadraticCurveTo(89,93,62,196);g.fill();g.stroke();
    g.beginPath();g.moveTo(67,203);g.quadraticCurveTo(27,108,60,16);g.strokeStyle='#f89767';g.stroke();
  });
}
function scatter(p,n){
  cfFlutter(feather(),n,.38,.87,()=>{
    const a=rnd2(0,tau),r=rnd2(1.2,3.8);
    return {p:[p.x,p.y,p.z+.26],v:[r*Math.cos(a),1.6+r*Math.sin(a),rnd2(-1,1)]};
  },{grav:6,aspect:.39});
}
// 酒液沿拋物線拉出帶有高光的尾跡。
function stream(a,b,h,life,width){
  const n=32,idx=[];
  for(let i=0;i<n;i++){const j=i*2;idx.push(j,j+1,j+2,j+1,j+2,j+3);}
  for(const [color,w,dy] of [['#66031d',1,0],['#f31648',.61,.29],['#ffd0a0',.087,.68]]){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array((n+1)*6),3);
    geo.setAttribute('position',pos);geo.setIndex(idx);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,depthWrite:false,fog:false}));
    m.frustumCulled=false;
    cfFx(m,life,k=>{
      for(let i=0;i<=n;i++){
        const f=i/n,q=clamp(k*1.55-.55*(1-f),0,1);
        const r=width*Math.sin(Math.PI*f)*(.78+.18*Math.cos(24*q-7*k));
        const x=a.x+(b.x-a.x)*q,y=a.y+(b.y-a.y)*q+h*Math.sin(q*Math.PI)+r*dy,z=a.z+(b.z-a.z)*q;
        const dx=b.x-a.x,dyPath=b.y-a.y+h*Math.PI*Math.cos(q*Math.PI);
        const kWidth=r*w/(Math.hypot(dx,dyPath)||1);
        pos.setXYZ(i*2,x+dyPath*kWidth,y-dx*kWidth,z);pos.setXYZ(i*2+1,x-dyPath*kWidth,y+dx*kWidth,z);
      }
      pos.needsUpdate=true;m.material.opacity=1-ease(k,.69,1);
    },6100+Math.round(dy*10));
  }
}
function impact(c,tgt,hurt,big){
  const b=stagePoint(tgt,.5);if(!b)return;
  hurt();cfFlash(b,red,big?1.62:1.32);cfBurst(b,red,big?19:14,3.6,.125);scatter(b,big?10:5);
  if(big){
    fxRing(b,red,3.7,cfLife(.58));
    const p=stagePoint(c,.56);
    if(p)cfFlow(b,p,gold,13,.6);
  }
}
function hit(c,tgt,opt,hurt){
  const a=rim(c),b=stagePoint(tgt,.52);
  if(!a||!b)return false;
  if(opt.ult){
    impact(c,tgt,hurt,true);return true;
  }
  if(!['wS1','wS2'].includes(opt.skey))return false;
  const split=opt.skey==='wS2',victim=actorOf(tgt);
  stream(a,b,split?1.96:.55,.39,split?.095:.15);
  if(split)cfSprite(feather(),.66,.27,(k,s)=>{
    s.position.copy(a).lerp(b,k);s.position.y+=1.96*Math.sin(k*Math.PI);s.material.rotation=-Math.PI*k;
  },{aspect:.37});
  vfxLater(237,()=>{if(T3.mode==='battle'&&actorOf(tgt)===victim)impact(c,tgt,hurt,false);});
  return true;
}
// 左右翼各有肩、腕兩段，羽尖滯後於肩部。翼根位於原圖 (1178,1090)。
function raven(root){
  const body=new THREE.Group();root.add(body);
  const part=(tex,w,h,order,segments=1)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,segments,1),
      new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,
        side:THREE.DoubleSide,fog:false}));
    m.renderOrder=order;m.frustumCulled=false;body.add(m);return m;
  };
  const chest=part(textures[0],3.6,1.476,5200);
  const wings=[-1,1].map(d=>{
    const m=part(textures[1],3.4,1.91,d===1?5300:5100,24);
    m.geometry.translate(-1.49,.51,0);m.position.set(.44,.07,d*.08);
    const pos=m.geometry.attributes.position,base=pos.array.slice();
    if(d<0)m.material.color.set('#ae819d');
    return {m,d,pos,base};
  });
  return (p,size,angle,t,dive,fade)=>{
    body.position.copy(p);body.scale.setScalar(size);body.rotation.z=angle;
    chest.material.opacity=fade;
    for(const {m,d,pos,base} of wings){
      const phase=7.7*t+.22*d;
      const lift=.32+.77*Math.sin(phase);
      m.rotation.z=(-.19-.54*lift)*(1-dive)+.18*dive;
      m.rotation.x=d*(.86-.55*lift)*(1-dive)+d*1.23*dive;
      for(let i=0;i<pos.count;i++){
        const x=base[i*3],k=Math.max(0,-x-1.07);
        pos.setY(i,base[i*3+1]+k*k*.18*Math.sin(phase-1.52)*(1-dive));
      }
      pos.needsUpdate=true;m.material.opacity=fade;
    }
  };
}

// 正面迎擊。翼面沿翼根旋轉，兩段飛羽的相位比肩部稍晚。
function apparition(root){
  const group=new THREE.Group();root.add(group);
  function part(w,h,map,order){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,32,2),new THREE.MeshBasicMaterial({
      map,transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false}));
    group.add(m);m.renderOrder=order;return m;
  }
  const head=part(3.65,1.95,front[0],4900);
  const wings=[-1,1].map(side=>{
    const m=part(3.14,1.46,front[1],4750);
    m.geometry.translate(-1.4,-.13,0);
    m.scale.x=-side;m.position.set(side*.56,-.02,-.18);
    const pos=m.geometry.attributes.position;
    return {m,side,pos,base:pos.array.slice()};
  });
  return (center,t,alpha,scale)=>{
    const beat=(t-2.32)*7.6;
    group.visible=alpha>.001;
    group.position.copy(center);group.scale.setScalar(scale);
    head.material.opacity=alpha;
    head.position.y=.068*Math.sin(beat);
    head.rotation.z=.096*Math.cos(beat*.74);
    for(const {m,side,pos,base} of wings){
      m.rotation.z=side*(.16+.48*Math.cos(beat));
      m.rotation.y=side*(.19+.61*ease(t,2.98,3.36));
      for(let i=0;i<pos.count;i++){
        const x=-base[3*i],w=Math.max(0,x-1.12);
        pos.setY(i,base[3*i+1]+.27*w*w*Math.sin(beat-.62));
        pos.setZ(i,.34*w*Math.cos(beat-.35));
      }
      pos.needsUpdate=true;m.material.opacity=alpha;
    }
  };
}
// 月蝕中的瞳孔、裂紋和俯衝時的放射線都以同一個消失點繪製。
function eclipse(root){
  const u={aspect:{value:1},fade:{value:0},clock:{value:0},moon:{value:new THREE.Vector2()},
    blind:{value:0},rush:{value:0},breakK:{value:0},flash:{value:0}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
    fragmentShader:`varying vec2 v;uniform float aspect,fade,clock,blind,rush,breakK,flash;uniform vec2 moon;
      float hash(vec2 p){return fract(sin(dot(p,vec2(17.3,85.1)))*43753.5);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 a=vec2(aspect,1.);
        vec2 p=(v-moon)*a/min(1.,aspect);
        float r=length(p),angle=atan(p.y,p.x);
        float R=.215+.135*blind;
        vec2 q=(v*a+vec2(.055*clock,0.))*vec2(4.,12.);
        float mist=noise(q)*.54+noise(q*2.2)*.29+noise(q*5.)*.17;
        vec3 sky=mix(vec3(.026,.008,.051),vec3(.39,.016,.08),exp(-5.*abs(v.y-.24)));
        sky+=vec3(.92,.05,.066)*exp(-4.*r);
        float maria=noise(p*23.)*.6+noise(p*64.)*.4;
        sky=mix(sky,vec3(1.,.23+.62*maria,.18+.33*maria),1.-smoothstep(R-.004,R,r));
        sky=mix(sky,vec3(.085,.008,.045),smoothstep(.47,.91,mist)*.75);
        sky+=vec3(.96,.55,.27)*step(.998,hash(floor(q*24.)));
        float disk=1.-smoothstep(R-.018,R,length(p+vec2((1.-blind)*.76,0.)));
        sky=mix(sky,vec3(.03,.002,.025),disk*blind);
        float rim=abs(r-R+.006*noise(p*45.+clock));
        sky+=vec3(1.,.29,.12)*blind*(.06/(.018+rim));
        float f=fract(angle*2.71+.14*noise(p*21.)+.07*sin(30.*r));
        float fault=exp(-min(f,1.-f)*77.)*smoothstep(.03,.23,r);
        sky+=vec3(1.,.51,.24)*fault*breakK;
        float line=pow(hash(vec2(floor(angle*129.),floor(clock*18.))),5.);
        sky+=vec3(1.,.15,.083)*rush*line*smoothstep(.08,.61,r);
        sky*=.35+.65*smoothstep(0.,.19,v.y);
        gl_FragColor=vec4(sky+vec3(1.,.61,.44)*flash,fade);
      }`
  }));
  m.frustumCulled=false;m.renderOrder=10;root.add(m);return u;
}
function eyeTex(){
  return cfTex('wfEyes',384,176,g=>{
    g.translate(192,88);g.beginPath();g.moveTo(-181,0);
    g.quadraticCurveTo(0,-144,181,0);g.quadraticCurveTo(0,144,-181,0);
    const c=g.createRadialGradient(0,0,2,0,0,147);
    ['#fff9b4','#ff5949','#d00024','#310112','#0e0008'].forEach((s,i)=>c.addColorStop(i/4,s));
    g.fillStyle=c;g.fill();g.strokeStyle='#ec8a4f';g.lineWidth=4;g.stroke();
    g.fillStyle='#170011';g.beginPath();g.ellipse(0,0,15,71,0,0,tau);g.fill();
    g.fillStyle='white';g.beginPath();g.arc(-19,-21,9,0,tau);g.fill();
  });
}
function wine(root){
  const n=T3.mobile?230:540,geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(n*3),3);
  geo.setAttribute('position',pos);
  const s=new THREE.Points(geo,new THREE.PointsMaterial({size:.066,color:'#ff6546',map:T3.glowTex,
    fog:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  s.frustumCulled=false;s.renderOrder=5600;root.add(s);
  return (a,b,t,back)=>{
    s.visible=t>0&&t<1.17;
    if(!s.visible)return;
    for(let i=0;i<n;i++){
      const k=ease(t-i/n*.38,0,.78),ring=Math.sin(k*Math.PI);
      const r=ring*(.04+(i%47)/(back?96:178)),angle=i*2.4+k*9;
      pos.setXYZ(i,a.x+(b.x-a.x)*k+r*Math.sin(angle)+(back?0:.48*ring),
        a.y+(b.y-a.y)*k+ring*(back?.71:.24)+r*Math.cos(angle),a.z+(b.z-a.z)*k+r);
    }
    pos.needsUpdate=true;s.material.opacity=1-ease(t,.81,1.17);
    s.material.color.set(back?gold:'#ff3045');
  };
}

// 酒流從杯沿捲成漩渦，撞擊後化為向外飛散的晶片。
function vortex(root){
  const trails=[];
  for(const [s,color] of [[1,'#98052d'],[-1,'#ec1746'],[.4,'#ffa565']]){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(66*3),3),idx=[];
    for(let i=0;i<64;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2);
    geo.setIndex(idx);geo.setAttribute('position',pos);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false}));
    m.frustumCulled=false;m.renderOrder=4450;root.add(m);trails.push({m,pos,s});
  }
  const pieces=Array.from({length:T3.mobile?17:38},(_,i)=>{
    const geo=new THREE.OctahedronGeometry(1);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:i%4?'#ba1031':'#ffce8e',transparent:true,depthWrite:false,fog:false}));
    m.renderOrder=6250;root.add(m);
    return {m,a:i*2.4,r:rnd2(1.1,3.6),size:rnd2(.061,.23)};
  });
  return (a,b,dest,t)=>{
    for(const {m,pos,s} of trails){
      m.visible=t>1&&t<2.07;
      if(!m.visible)continue;
      for(let i=0;i<=32;i++){
        const f=i/32,k=ease(t-.34*(1-f),1,1.73),angle=8*k+2*s;
        const swell=Math.sin(k*Math.PI),x=a.x+(b.x-a.x)*k+swell*(.47+.29*Math.cos(angle));
        const y=a.y+(b.y-a.y)*k+swell*(.3+.21*Math.sin(angle));
        const z=a.z+(b.z-a.z)*k+.24*Math.sin(angle)*swell;
        const w=Math.sin(f*Math.PI)*swell*(s===1?.079:.028);
        pos.setXYZ(i*2,x-w,y+w*.32,z);pos.setXYZ(i*2+1,x+w,y-w*.32,z);
      }
      pos.needsUpdate=true;
    }
    const k=ease(t,hitAt-.04,4.73);
    for(const {m,a,r,size} of pieces){
      m.visible=k>0&&k<1;
      if(!m.visible)continue;
      m.position.set(dest.x+r*k*Math.cos(a),dest.y+r*k*Math.sin(a)+.51*Math.sin(k*Math.PI),dest.z+.5+k);
      m.scale.set(size*.24,size,.022);m.rotation.set(k*5,a+k*4,a-1.57);
      m.material.opacity=1-k*k;
    }
  };
}
const hitAt=4.23,end=5.48;
function finale(c){
  active?.stop();
  const actor=actorOf(c),targets=E().map(e=>stagePoint(e,.54)).filter(Boolean);
  if(!actor||!targets.length)return;
  const dest=targets.reduce((s,p)=>s.add(p),V()).multiplyScalar(1/targets.length);
  const origin=stagePoint(c,.54),root=new THREE.Group();
  T3.scene.add(root);

  const speed=timeScale(),start=performance.now(),ms=end*1000/speed;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky=eclipse(root),span=Math.max(...targets.map(p=>Math.abs(p.x-dest.x)))*2+2.2;
  const actors=[...T3.actors.values()].map(a=>({a,vis:a.extra?.visible,
    layers:(a.rig?.meshes||[]).map(m=>[m.material,m.material.opacity])}));
  const ui=['game','huds','banner','fx'].map(id=>$(id).animate([
    {opacity:1},{opacity:0,offset:.08},{opacity:0,offset:.86},{opacity:1}
  ],ms));
  stagePlay(c,'wf:toast');
  const pool=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.ringTex,color:red,transparent:true,depthWrite:false}));
  pool.renderOrder=90;root.add(pool);
  const motes=Array.from({length:T3.mobile?20:39},(_,i)=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:feather(),transparent:true,depthWrite:false}));
    s.renderOrder=5600;root.add(s);return {s,a:tau*i/39,r:rnd2(.28,1.72)};
  });
  const eyes=Array.from({length:6},(_,i)=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:eyeTex(),transparent:true,depthWrite:false,depthTest:false,fog:false}));
    s.renderOrder=4300;root.add(s);return s;
  });
  const liquid=wine(root),spiral=vortex(root);
  let bird,mask,launch,struck=false;
  const crest=origin.clone().lerp(dest,.37);crest.y=3.54;
  const fall=dest.clone().add(V(-3.3,2.76,.18));
  function tick(){
    const t=(performance.now()-start)*speed/1000;
    if(t>=end||T3.mode!=='battle'||actorOf(c)!==actor){stop();return;}
    const fade=ease(t,0,.32)*(1-ease(t,5.09,end));
    const cam=T3.cam,aspect=cam.aspect;
    const lift=ease(t,1.04,1.78),open=ease(t,2.26,2.66),leap=ease(t,2.91,3.41);
    const cut=t>=3.41,returning=t>=4.67;
    const dive=ease(t,3.44,hitAt);
    const glass=rim(c);
    if(!launch&&t>=1){
      launch=glass.clone();
      cfFlash(launch,red,.63,.19);
    }
    const p=fall.clone().lerp(dest,dive);
    p.y+=.43*Math.sin(Math.PI*dive);
    if(textures&&!bird)bird=raven(root);
    if(front&&!mask)mask=apparition(root);
    const wide=Math.min(1,aspect);
    mask?.(crest,t,open*(cut?0:1),(.51+.44*open+3.53*leap)*(.61+.39*wide));
    const side=still||!front;
    const vanish=1-ease(t,hitAt,4.45);
    const sidePos=side?crest.clone().lerp(dest,dive):p;
    bird?.(sidePos,(side?open:cut?1:0)*(1.03+.26*Math.sin(dive*Math.PI)),-.22-.41*dive,t,dive,vanish);
    if(!still){
      // 三次換鏡：跟酒液上升、迎面衝出羽幕、側面落擊，最後回到杯沿。
      const close=origin.clone().add(V(.178,.54,0));
      const focus=close.lerp(crest,lift);
      let h=THREE.MathUtils.lerp(Math.max(1.27+.83*ease(t,.69,1.13),1.36/aspect),
        Math.max(3.8,3.11/aspect)+.48*open,lift);
      if(cut){
        focus.copy(p).lerp(dest,.37+.63*dive);focus.y+=.24;
        h=THREE.MathUtils.lerp(Math.max(4.8,5.42/aspect),Math.max(4.08,span/aspect),dive);
      }
      if(returning){
        focus.copy(origin).add(V(.19,.46,0));h=Math.max(1.77+.65*ease(t,4.72,end),1.66/aspect);
      }
      const d=h/(2*Math.tan(cam.fov*Math.PI/360));
      cam.position.lerp(focus.clone().add(V(0,.045,d)),fade);
      cam.lookAt(T3.camLook.clone().lerp(focus,fade));
      cam.rotateZ(fade*(returning?-.028:cut?.17*(1-dive):.035-.08*lift));
      cam.updateMatrixWorld();
    }
    const gl=glass.clone().project(cam);
    const moon=sky.moon.value;
    moon.set(.5+gl.x*.5,.5+gl.y*.5).lerp(new THREE.Vector2(.5,.5),lift);
    if(cut)moon.set(returning?.75:.26,.74);
    sky.aspect.value=aspect;sky.clock.value=t;sky.fade.value=fade;
    sky.blind.value=lift*(1-ease(t,4.28,4.67));
    sky.breakK.value=ease(t,2.09,2.49)*(1-ease(t,3.3,3.57))+ease(t,4.15,4.24)*(1-ease(t,4.36,4.63));
    sky.rush.value=still?0:ease(t,2.9,3.32)*(1-ease(t,4.21,4.32));
    sky.flash.value=(still?.05:.46)*[2.39,3.41,hitAt,4.67].reduce((n,b)=>n+Math.exp(-(((t-b)*19)**2)),0);
    for(const {a,layers} of actors){
      const hide=a===actor?(returning?0:lift):a.unit.isAlly?1:1-ease(t,3.42,3.88)*(1-ease(t,4.48,4.67));
      for(const [m,o] of layers)m.opacity=o*(1-fade*hide);
      a.shadow.material.opacity*=1-fade;a.ring.material.opacity*=1-fade;
      if(a.extra&&fade>.04)a.extra.visible=false;
    }
    spiral(launch||glass,crest,dest,t);
    if(t<4.24)liquid(launch||glass,crest,t-1,false);
    else liquid(dest,glass,t-4.23,true);
    eyes.forEach((s,i)=>{
      const dir=i%2?1:-1,row=Math.floor(i/2);
      const k=ease(t,1.52+row*.116,1.81+row*.116)*(1-ease(t,2.29,2.53));
      s.position.copy(crest).add(V(dir*(.46+.155*row),.45-row*.42,.03));
      s.scale.set(.77,.35*k,1);s.material.rotation=dir*.29;s.material.opacity=k;
    });
    pool.position.copy(dest);pool.position.y=.05;
    pool.scale.set(1.7+span*dive,.57+.39*dive,1);pool.material.opacity=ease(t,3.7,4.16)*(1-ease(t,4.35,4.67));
    motes.forEach(({s,a,r},i)=>{
      const q=a+t*1.45,burst=ease(t,4.15,4.62);
      const radius=r*(1.22+leap*1.9-(cut?2.32:0)+burst*2.43);
      s.position.copy(cut?p:crest).add(V(Math.sin(q)*radius,Math.cos(q)*radius,.17*Math.cos(a)));
      s.material.rotation=q*2;s.scale.set(.11,.38,1);
      s.material.opacity=ease(t,1.84,2.39)*(1-ease(t,4.47,4.68));
    });
    if(!struck&&t>=hitAt){
      struck=true;scatter(dest,24);cfFlash(dest,'#ffb878',1.8,.17);
      if(!still)threeShake(.46);
    }
  }
  function stop(){
    clearTimeout(timer);ui.forEach(a=>a.cancel());
    for(const {a,layers,vis} of actors){
      for(const [m,o] of layers)m.opacity=o;
      if(a.extra)a.extra.visible=vis??true;
    }
    T3.scene.remove(root);root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
    active=null;
  }
  const timer=setTimeout(stop,ms+40);active={tick,stop};
}
T3.hooks.push(()=>active?.tick());
CHARFX.wenfu={stageOnly:true,get ultRecovery(){return active?(end-hitAt)*1000:480;},get ultWait(){return vfxOn()?hitAt*1000:1000;},
  cast:{wS1:c=>stagePlay(c,'wf:spill'),wS2:c=>stagePlay(c,'wf:split'),wUlt:finale},hit,frame,setBird};
})();

