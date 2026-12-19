'use strict';
// 馬爾古：以持槍前臂為軸，讓槍焰、彈道與裝填共用骨架上的位置。
(()=>{
const cyan='#63dcff',white='#e7fbff',tau=Math.PI*2;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function ease(x,a,b){
  const k=clamp((x-a)/(b-a),0,1);
  return k*k*(3-2*k);
}
const aim={armUL:.012,armLL:-.307,spine:-.065,head:.04,skirt:.025};
const recoil={armLL:-.135,spine:.036,head:-.07,x:-.044,skirt:-.04,glow:.64};
Object.assign(ANIM,{
  'marugu:draw':{dur:.52,keys:[
    [0,{}],[.13,{armLL:.04,spine:.04,sy:.975}],[.32,aim],[.44,recoil],
    [.7,{armLL:-.23,spine:-.03}],[1,{}]]},
  'marugu:fire':{dur:.76,keys:[
    [0,{}],[.16,{armLL:.09,spine:.058,head:-.04,x:-.038,sy:.965}],
    [.34,{...aim,x:.055,legUL:.06,legLL:-.09}],[.42,{...aim,x:.065,glow:.5}],
    [.51,recoil],[.7,{armLL:-.25,spine:-.045,x:.018}],[1,{}]]},
  'marugu:load':{dur:.78,keys:[
    [0,{}],[.22,{head:-.13,spine:-.05,armLL:-.15,armLR:.1}],
    [.48,{armLL:.165,head:-.065,spine:.035,skirt:-.03}],
    [.63,{armLL:.18,head:-.06,glow:.57}],[.79,{armLL:-.14,head:.04,spine:-.06}],[1,{}]]},
  'marugu:moon':{dur:1.93,keys:[
    [0,{}],[.13,{armLL:.085,head:-.105,spine:.042,sy:.976}],
    [.34,{...aim,head:.015,x:.026}],[.52,{...aim,x:.035,glow:.55}],
    [.56,{...aim,x:.04,glow:.93}],[.605,{...recoil,armLL:.027,x:-.085,glow:1}],
    [.74,{armLL:-.19,spine:-.035,skirt:.035}],[.9,{armLL:.054,head:-.06}],[1,{}]]}
});
function gun(c,chamber=false){
  const hand=actorOf(c)?.rig?.bones.handL;
  // 槍口 (1007,141)、彈巢 (804,277)，手腕 (760,409)。
  return hand?hand.localToWorld(V((chamber?44:247)/1536,(chamber?132:268)/1536,.035)):cfHand(c);
}
function petal(){
  return cfTex('maruguPetal',96,144,g=>{
    const fill=g.createLinearGradient(20,4,68,134);
    fill.addColorStop(0,'white');fill.addColorStop(.38,'#97faff');fill.addColorStop(1,'#126ebe44');
    g.fillStyle=fill;g.beginPath();g.moveTo(50,139);
    g.bezierCurveTo(32,90,-20,39,31,5);g.lineTo(46,23);
    g.lineTo(58,4);g.bezierCurveTo(115,43,59,101,50,139);g.fill();
    g.strokeStyle='#eeffffbb';g.lineWidth=2;g.stroke();
    g.beginPath();g.moveTo(46,22);g.quadraticCurveTo(60,56,50,136);g.stroke();
  });
}
function sight(){
  return cfTex('maruguSight',384,384,g=>{
    g.translate(192,192);g.strokeStyle='#bcffff';g.fillStyle='#fff3c1';
    for(const r of [119,150,156]){
      g.lineWidth=r===150?3:1.5;
      for(let i=0;i<4;i++){
        g.beginPath();g.arc(0,0,r,i*tau/4+.085,(i+1)*tau/4-.085);g.stroke();
      }
    }
    for(let i=0;i<48;i++){
      g.rotate(tau/48);g.beginPath();
      if(i%12===11){
        g.moveTo(-6,-146);g.lineTo(0,-186);g.lineTo(6,-146);g.lineTo(0,-87);g.fill();
      }else{
        g.moveTo(0,-143);g.lineTo(0,i%3===2?-126:-138);g.stroke();
      }
    }
  });
}
function cartridge(){
  const group=new THREE.Group();
  function part(geometry,color,y){
    const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,fog:false,transparent:true,depthWrite:false}));
    mesh.renderOrder=4100;mesh.position.y=y;group.add(mesh);
  }
  part(new THREE.CylinderGeometry(.047,.047,.172,8),'#1384ce',0);
  part(new THREE.ConeGeometry(.046,.106,8),'#ffe09c',.139);
  part(new THREE.CylinderGeometry(.055,.055,.03,8),'#fff0b0',-.085);
  part(new THREE.CylinderGeometry(.048,.048,.04,8),white,.041);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:cyan,depthWrite:false,
    transparent:true,opacity:.58,blending:THREE.AdditiveBlending}));
  glow.scale.setScalar(.46);group.add(glow);return group;
}
function load(c){
  const actor=actorOf(c);
  if(!actor)return;
  stagePlay(c,'marugu:load');
  const belt=stagePoint(c,.59);belt.x-=.14;
  for(let i=0;i<2;i++){
    const round=cartridge();let clicked=false;
    cfFx(round,.6,k=>{
      if(actorOf(c)!==actor){round.visible=false;return;}
      const u=ease(k,.16*i,.67+.19*i),arc=Math.sin(Math.PI*u);
      const chamber=gun(c,true);
      round.position.copy(belt).lerp(chamber,u);round.position.y+=arc*(i?.36:.65);
      round.position.z+=.18*arc;round.rotation.z=tau*u-.54;
      round.scale.setScalar(arc*1.5);
      if(!clicked&&u===1){clicked=true;cfFlash(chamber,'#ffcb79',.68,.16);}
    });
  }
  fxRing(belt,cyan,1.3,cfLife(.58));
}
function petals(p,count,size){
  cfFlutter(petal(),count,size,.76,()=>{
    const a=rnd2(0,tau),v=rnd2(.8,2.8);
    return {p:[p.x,p.y,p.z+.12],v:[Math.cos(a)*v,.92+Math.sin(a)*v,rnd2(-.55,.55)]};
  },{grav:5,aspect:.63});
}
function blossom(p,big){
  const n=big?8:5;
  for(let i=0;i<n;i++){
    const a=i*tau/n+.25;
    cfSprite(petal(),1,big?.55:.34,(k,s)=>{
      const length=(big?1.32:.77)*(1-(1-k)**4),r=length*.55;
      s.position.set(p.x-Math.sin(a)*r,p.y+Math.cos(a)*r,p.z+.23);
      s.scale.set(length*(.42-.3*k),length,1);s.material.rotation=a;
      s.material.opacity=(1-k)*.91;
    });
  }
}
function impact(b,big,boost,hurt){
  hurt();cfFlash(b,white,big?1.34:.92);
  if(boost||big)blossom(b,big);
  petals(b,big?22:boost?11:6,big?.32:.22);
  cfBurst(b,cyan,big?21:12,big?3.6:2,.105);
  if(big){
    fxRing(b,cyan,3.5,cfLife(.54));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)threeShake(.4);
  }
}
// 沿槍口與目標之間的直線追蹤彈芯，兩道水紋向後散開。
function tracer(a,b,big){
  const delta=b.clone().sub(a),n=40,indices=[];
  const normal=V(-delta.y,delta.x,0).normalize();
  for(let i=0;i<n;i++){ const j=2*i;indices.push(j,j+1,j+2,j+1,j+2,j+3); }
  for(const [radius,color,alpha,side] of [[.056,'#119cff',.54,0],[.016,white,1,0],[.011,cyan,.88,1],[.008,white,.73,-1]]){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(6*(n+1)),3);
    geo.setAttribute('position',pos);geo.setIndex(indices);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,fog:false,side:THREE.DoubleSide,
      transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending}));
    m.frustumCulled=false;
    cfFx(m,big?.54:.23,k=>{
      const head=big?ease(k,0,.7):Math.min(1,k/.4);
      const tail=Math.max(0,head-.66,ease(k,big?.45:.21,1));
      for(let i=0;i<=n;i++){
        const f=i/n,u=tail+(head-tail)*f;
        const spread=Math.sin(Math.PI*f),w=radius*spread*(big?1.5:.86);
        const offset=side*spread*(big?.164:.069)*Math.sin(18*u-5*k);
        const x=a.x+delta.x*u,y=a.y+delta.y*u,z=a.z+delta.z*u;
        pos.setXYZ(2*i,x+normal.x*(offset-w),y+normal.y*(offset-w),z);
        pos.setXYZ(2*i+1,x+normal.x*(offset+w),y+normal.y*(offset+w),z);
      }
      pos.needsUpdate=true;m.material.opacity=alpha*(1-k*k);
    },6500);
  }
  cfFlash(a,white,big?1.58:.81,.18);
  cfBurst(a,'#b6f6ff',big?16:6,1.5,.11);
}
function hit(c,tgt,opt,hurt){
  const actor=actorOf(c),victim=actorOf(tgt);
  if(!actor||!victim)return false;
  const auto=opt.label?.startsWith('先發制人'),big=opt.ult;
  if(!auto&&!big&&opt.skey!=='mS1')return false;
  const boost=/強化|彈夾 [12]/.test(opt.label||'');
  const valid=()=>T3.mode==='battle'&&actorOf(c)===actor&&actorOf(tgt)===victim;
  if(big&&active?.actor===actor){
    impact(stagePoint(tgt,.52),true,true,hurt);
    return true;
  }
  if(auto)stagePlay(c,'marugu:draw');
  else if(!actor.anim?.act?.kind.startsWith('marugu:'))stagePlay(c,'marugu:fire');
  vfxLater(auto?165:12,()=>{
    if(!valid())return;
    const a=gun(c),b=stagePoint(tgt,.52);
    tracer(a,b,big);
    vfxLater(92,()=>{if(valid())impact(b,big,boost,hurt);});
  });
  return true;
}

let sea,requested=false,active;
function setSea(url){
  new THREE.TextureLoader().load(url,t=>{
    t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;sea=t;
  });
}
function frame(a,u,dt){
  if(!requested){
    requested=true;
    const script=document.createElement('script');
    script.src='assets/bg/marugu-sea.js';document.head.appendChild(script);
  }
  const t=a.anim.t;
  a.anim.poseK=1;
  a.anim.pose={armLL:.022*Math.sin(1.75*t),head:.02*Math.sin(1.4*t),skirt:.031*Math.sin(t*2.4)};
  cfOrbit(a,dt,u.alive?Math.min(6,u.bullets||0):0,6,cartridge,{r:.82,y:.94,speed:1.29,scale:.79});
}
// 月色一槍：鏡頭貼近槍口，沿彈道切到目標。只在水面扭動反光。
function seascape(root){
  const u={sky:{value:sea||T3.glowTex},ready:{value:sea?1:0},aspect:{value:1},
    pan:{value:0},fade:{value:0},time:{value:0},flash:{value:0}};
  const mat=new THREE.ShaderMaterial({
    uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
    fragmentShader:`varying vec2 v; uniform sampler2D sky;uniform float ready,aspect,pan,fade,time,flash;
      void main(){
        float h=min(.94,1.89/aspect),w=aspect*h*.5;
        float shift=clamp(.722-w*(.23+.13*pan),w*.5,1.-w*.5);
        float portrait=1.-smoothstep(.55,1.15,aspect);
        vec2 uv=(v-.5)*vec2(w,h)+vec2(shift,.5);
        uv.y-=.096*portrait*smoothstep(0.,.45,v.y);
        float water=max(0.,.314-uv.y);
        float ripple=sin(uv.y*447.+time*4.+uv.x*18.)+sin(uv.y*175.+uv.x*7.-time*3.);
        uv+=water*vec2(.025,.008)*ripple;
        vec3 col=mix(vec3(.016,.09,.2),texture2D(sky,uv).rgb,ready);
        col*=1.-.79*dot(v-.5,v-.5);
        col+=vec3(.42,.84,1.)*flash*exp(-13.*abs(v.y-.52));
        gl_FragColor=vec4(col,fade);
      }`
  });
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  plane.frustumCulled=false;plane.renderOrder=10;root.add(plane);
  return u;
}
function sprite(root,tex,order,add=false){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,fog:false,transparent:true,
    depthWrite:false,depthTest:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));
  s.renderOrder=order;root.add(s);return s;
}
const fireAt=1.09,hitAt=1.47,end=1.91;
function finale(c){
  active?.stop();
  const actor=actorOf(c),target=T(),origin=stagePoint(c,.56),dest=stagePoint(target,.52);
  if(!actor||!origin||!dest)return;
  stagePlay(c,'marugu:moon');
  const root=new THREE.Group();T3.scene.add(root);
  const sky=seascape(root),scope=sprite(root,sight(),4800),light=sprite(root,T3.glowTex,4950,true);
  const ripple=sprite(root,T3.ringTex,55,true);
  const scales=Array.from({length:T3.mobile?12:24},(_,i)=>({
    s:sprite(root,petal(),i%3?96:4200),a:rnd2(0,tau),r:rnd2(.4,1.29),x:rnd2(-2,2)
  }));
  const start=performance.now(),speed=timeScale(),duration=end*1000/speed;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ui=['game','huds','banner','fx'].map(id=>$(id).animate([
    {opacity:1},{opacity:0,offset:.12},{opacity:0,offset:.78},{opacity:1}
  ],duration));
  const cast=[...T3.actors.values()].map(a=>({a,vis:a.extra?.visible,
    layers:(a.rig?.meshes||[]).map(m=>[m.material,m.material.opacity])}));
  let launch;
  function tick(){
    const t=(performance.now()-start)*speed/1000;
    if(t>=end||T3.mode!=='battle'||actorOf(c)!==actor){stop();return;}
    const fade=ease(t,0,.31)*(1-ease(t,1.56,end)),push=ease(t,.27,1.02);
    const travel=ease(t,fireAt,hitAt);
    const cam=T3.cam,aspect=cam.aspect;
    if(t>=fireAt&&!launch){
      launch=gun(c);
      tracer(launch,dest,true);
    }
    const barrel=launch||gun(c);
    const p=barrel.clone().lerp(dest,travel);
    if(!reduced){
      const vertical=1-ease(aspect,.55,1.2);
      const focus=origin.clone().add(V(.34-.17*vertical,.055,0));
      focus.lerp(barrel,.33*push).lerp(dest,travel);
      const height=THREE.MathUtils.lerp(Math.max(2.93-.61*push,2.37/aspect),Math.max(3.21,2.55/aspect),travel);
      const d=height/(2*Math.tan(cam.fov*Math.PI/360));
      cam.position.lerp(focus.clone().add(V(-.09,.18,d)),fade);
      cam.lookAt(T3.camLook.clone().lerp(focus,fade));
      cam.rotateZ(fade*(.038-.091*travel));cam.updateMatrixWorld();
    }
    sky.time.value=t;sky.aspect.value=aspect;sky.pan.value=travel;sky.fade.value=fade;
    sky.flash.value=(reduced?.12:.48)*Math.exp(-(((t-hitAt)*14)**2));
    for(const {a,vis,layers} of cast){
      const hide=a===actor?travel:a.unit===target?1-travel:1;
      for(const [m,o] of layers)m.opacity=o*(1-fade*hide);
      if(a.extra)a.extra.visible=vis!==false&&fade<.1;
      a.shadow.material.opacity*=1-fade;a.ring.material.opacity*=1-fade;
    }
    const charge=ease(t,.38,.97);
    scope.position.copy(p);scope.material.rotation=(1-charge)*1.59+travel*1.2;
    scope.scale.setScalar(1.44-.78*charge+travel*1.34);
    scope.material.opacity=ease(t,.24,.6)*(1-ease(t,hitAt,1.63));
    light.position.copy(p);light.material.color.set(cyan);
    light.material.opacity=charge*(1-ease(t,hitAt-.09,hitAt+.07));
    light.scale.setScalar(.12+charge*.39+travel*.23);
    ripple.position.copy(travel<.5?origin:dest);ripple.position.y=.03;
    ripple.scale.set(2+t*.48,.26+t*.066,1);ripple.material.opacity=fade*.57*(1-Math.sin(travel*Math.PI));
    for(const {s,a,r,x} of scales){
      const q=a+t*1.8,rad=r*(1-charge*.94+travel*1.3);
      s.position.set(p.x+Math.cos(q)*rad+x*(1-charge),p.y+Math.sin(q)*rad,p.z+.37*Math.cos(a));
      s.scale.set(.11*Math.cos(q),.21,1);s.material.rotation=q+t;
      s.material.opacity=fade*(1-charge*.84)*(1-travel);
    }
  }
  function stop(){
    clearTimeout(timer);ui.forEach(anim=>anim.cancel());
    for(const {a,vis,layers} of cast){
      for(const [m,o] of layers)m.opacity=o;
      if(a.extra)a.extra.visible=vis??true;
    }
    T3.scene.remove(root);
    root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
    active=null;
  }
  const timer=setTimeout(stop,duration+40);
  active={actor,tick,stop};
}
T3.hooks.push(()=>active?.tick());
CHARFX.marugu={stageOnly:true,get ultWait(){return vfxOn()?hitAt*1000:1000;},
  cast:{mS1:c=>stagePlay(c,'marugu:fire'),mS2:load,mUlt:finale},hit,frame,setSea};
})();
