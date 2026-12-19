'use strict';
// 時之沙的動作、材質、鏡頭各自獨立，技能結算仍由角色檔負責。
const SandTime=(()=>{
  const original=CHARFX.mitalan;
  const wearing=()=>skinOf('mitalan')==='mitalan_sand';
  const tau=2*Math.PI,gold='#ffc052',jade='#45fff1';
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  const ease=(t,a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k);};
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.assign(ANIM,{
    'sand:turn':{dur:.79,keys:[
      [0,{}],[.2,{x:-.047,armLL:.125,head:.09,spine:.058,skirt:-.05}],
      [.39,{x:.083,y:.046,spine:-.124,armLL:-.28,handL:.13,skirt:.095,glow:.78}],
      [.61,{x:.034,y:.026,armLL:-.19,head:-.11,spine:-.045}],[1,{}]]},
    'sand:tick':{dur:.43,keys:[
      [0,{}],[.24,{armLL:-.14,spine:-.054,head:-.069}],
      [.49,{armLL:.15,handL:-.11,head:.105,spine:.05,glow:.57}],[1,{}]]},
    'sand:hush':{dur:1.1,keys:[
      [0,{}],[.25,{armLL:.11,head:.067,y:.065,glow:.35}],
      [.67,{armLL:-.19,head:-.23,spine:-.113,skirt:.06,y:-.018,sy:.925}],[1,{}]]},
    'sand:reverse':{dur:.86,keys:[
      [0,{}],[.27,{armLL:-.22,head:-.15,sy:.94,spine:-.08}],
      [.49,{armLL:.18,head:.142,y:.132,skirt:-.1,glow:.94}],
      [.77,{y:.071,armLL:.09,spine:.04}],[1,{}]]},
    'sand:eternity':{dur:3.87,keys:[
      [0,{}],[.105,{head:-.135,armLL:-.21,spine:-.065,sy:.958}],
      [.205,{armLL:.16,head:.108,spine:.06,y:.107,skirt:-.088,glow:.74}],
      [.32,{armLL:.235,head:.18,y:.172,handL:.105,skirt:.1}],
      [.51,{y:.19,spine:.07,armLL:.05,skirt:-.07}],
      [.66,{head:-.17,y:.025,armLL:-.26,spine:-.116,skirt:.084}],
      [.742,{x:.05,head:.08,y:.145,armLL:.16,handL:-.126,glow:1}],
      [.9,{y:.075,armLL:-.08,spine:-.048,head:-.078}],[1,{}]]}
  });
  function dial(){
    return cfTex('sandDial',768,768,g=>{
      g.translate(384,384);
      const ring=(r,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,tau);g.stroke();};
      ring(297,60,'#003b43c9');ring(331,5,'#ffe999');ring(345,2,'#f1a044');
      ring(265,4,'#ffdb88');ring(247,2,'#83fff5');ring(86,4,'#ffd789');
      g.textAlign='center';g.textBaseline='middle';g.font='bold 33px Georgia';
      const hours='XII I II III IV V VI VII VIII IX X XI'.split(' ');
      for(let i=0;i<60;i++){
        g.fillStyle='#fff4bd';g.fillRect(-2,-364,4,i%5?13:27);
        if(i%5===0){
          g.fillText(hours[i/5],0,-299);
          g.beginPath();g.moveTo(0,-239);g.lineTo(16,-174);g.lineTo(0,-54);g.lineTo(-16,-174);g.closePath();
          g.lineWidth=3;g.strokeStyle='#ffce68';g.stroke();g.fillStyle='#00767296';g.fill();
        }
        g.rotate(tau/60);
      }
    });
  }
  function needle(){
    return cfTex('sandNeedle',96,512,g=>{
      const metal=g.createLinearGradient(0,0,96,0);
      ['#be6d19','#fff5a2','#ffffff','#ed9e28','#8a4214'].forEach((c,i)=>metal.addColorStop(i/4,c));
      g.fillStyle=metal;g.beginPath();g.moveTo(48,0);
      for(const [x,y] of [[83,119],[56,99],[56,367],[83,419],[48,510],[13,419],[40,367],[40,99],[13,119]])g.lineTo(x,y);
      g.closePath();g.fill();g.fillStyle='#00757c';g.beginPath();g.arc(48,420,16,0,tau);g.fill();
    });
  }
  // 金砂共用一批頂點，每幀依參數更新。
  function grains(n,size){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(n*3),3);
    geo.setAttribute('position',pos);
    const m=new THREE.Points(geo,new THREE.PointsMaterial({color:gold,map:T3.glowTex,size,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    m.frustumCulled=false;m.renderOrder=6700;
    m.fill=fn=>{for(let i=0;i<n;i++)fn(pos,i,i/n);pos.needsUpdate=true;};
    return m;
  }
  function clock(p,r,life,reverse=false){
    cfSprite(dial(),r,life,(k,s)=>{
      s.position.copy(p);s.position.z+=.09;s.material.rotation=(reverse?1:-1)*ease(k,0,.82)*1.9;
      s.scale.setScalar(r*(.45+.55*ease(k,0,.32)));s.material.opacity=.83*cfFade(k);
    });
  }
  function hit(c,tgt,opt,hurt){
    const b=stagePoint(tgt,.56),a=actorOf(c),victim=actorOf(tgt);
    if(!a||!b)return false;
    const now=performance.now(),follow=opt.chase;
    if((now-(a.sandLast??-1e4))*timeScale()>180)a.sandCount=0;
    a.sandLast=now;
    const i=a.sandCount++,angle=follow?2.21*i+.94:.28;
    if(!i){
      if(follow&&!c.sleep)stagePlay(c,'sand:tick');
      clock(b,follow?1.72:2.33,.68,follow);
    }
    const delay=Math.min(i,4)*.085;
    const life=.44+delay;
    let struck=false;
    cfSprite(needle(),1,life,(k,s)=>{
      const t=k*life-delay,q=ease(t,.08,.234),r=1.31-1.94*q;
      const theta=angle+.79*(1-ease(t,0,.13));
      s.position.set(b.x+Math.sin(theta)*r,b.y+Math.cos(theta)*r,b.z+.3);
      s.material.rotation=Math.PI-theta;s.material.opacity=ease(t,0,.046)*(1-ease(t,.25,.42));
      s.scale.set(.25,1.37+.72*q,1);
      if(t>.19&&!struck&&actorOf(tgt)===victim){
        struck=true;hurt();cfFlash(b,follow?jade:gold,1.45,.19);cfBurst(b,gold,17,2.3,.13);
      }
    });
    return true;
  }
  function dream(c){
    const p=stagePoint(c,.52),up=hasBuff(c,'mitaEmp');
    if(!p)return;
    stagePlay(c,up?'sand:reverse':'sand:hush');
    clock(p,2.12,1.13,up);
    const dust=grains(T3.mobile?140:330,.092);
    cfFx(dust,1.15,k=>{
      dust.material.opacity=cfFade(k);
      dust.fill((pos,i,f)=>{
        const y=((f+k*1.35)%1-.5)*2.55,r=.32+.43*Math.abs(y),a=i*2.4+6*k;
        pos.setXYZ(i,p.x+r*Math.sin(a),p.y+(up?y:-y),p.z+r*Math.cos(a));
      });
    });
  }
  let city,active,requested=false;
  function setCity(url){
    new THREE.TextureLoader().load(url,t=>{t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;city=t;});
  }
  function frame(a,u,dt){
    if(!requested){
      requested=true;
      const script=document.createElement('script');script.src='assets/bg/mitalan-sand.js';document.head.appendChild(script);
    }
    const t=a.anim.t,lit=hasBuff(u,'mitaEmp');
    a.anim.poseK=1;
    a.anim.pose=u.sleep?{head:-.135,spine:-.05,armLL:-.109,sy:.97}:
      {armLL:.029*Math.cos(t*1.6),skirt:.036*Math.sin(t*1.8),handL:-.045*Math.cos(t*1.6),y:lit?.049+.021*Math.sin(t*2):0};
    a.extra.visible=u.alive&&vfxOn();
    if(!a.extra.visible)return;
    if(!a.dial){
      a.dial=new THREE.Sprite(new THREE.SpriteMaterial({map:dial(),transparent:true,depthWrite:false}));
      a.extra.add(a.dial);a.dial.position.set(0,1.26,-.15);a.dial.renderOrder=75;
    }
    a.dial.visible=u.sleep||lit;a.dial.material.rotation=t*(lit?.63:-.32);
    a.dial.scale.setScalar(lit?2.35:1.72);a.dial.material.opacity=lit?.78:.48;
  }
  // 立體沙漏由旋轉曲面、鏡圈、三根支柱與兩個砂堆構成。
  function hourglass(root){
    const group=new THREE.Group();root.add(group);
    function mesh(geo,color,x,y,z,order=5200){
      const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,metalness:.35,roughness:.34,
        transparent:true,fog:false,depthWrite:false}));
      group.add(m);m.position.set(x,y,z);m.renderOrder=order;return m;
    }
    const profile=[[-.68,.23],[-.61,.39],[-.5,.418],[-.36,.38],[-.12,.103],[0,.039],[.12,.103],[.36,.38],[.5,.418],[.61,.39],[.68,.23]];
    const glass=mesh(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),48),'#91fff6',0,0,0,5300);
    glass.material.metalness=.12;glass.material.roughness=.11;
    const heaps=[];
    for(const d of [-1,1]){
      mesh(new THREE.CylinderGeometry(.54,.54,.1,48),'#a9590a',0,d*.712,0);
      for(const y of [.65,.77])mesh(new THREE.TorusGeometry(.53,.026,10,56),'#ffce62',0,y*d,0).rotation.x=tau/4;
      mesh(new THREE.CylinderGeometry(.24,.37,.09,32),'#00656a',0,d*.8,0).rotation.z=d<0?Math.PI:0;
      const pile=mesh(new THREE.ConeGeometry(.379,.49,40),'#ff9910',0,0,0);
      pile.rotation.z=d>0?Math.PI:0;pile.material.emissive.set('#9e4000');heaps.push(pile);
    }
    for(let i=0;i<3;i++){
      const x=.5*Math.cos(i*tau/3),z=.5*Math.sin(i*tau/3);
      mesh(new THREE.CylinderGeometry(.024,.024,1.34,10),'#ffc452',x,0,z,5310);
      for(const d of [-1,1]){
        mesh(new THREE.OctahedronGeometry(.084),'#f9ac3a',x,d*.5,z,5310).scale.y=1.72;
        mesh(new THREE.OctahedronGeometry(.085),'#019491',x,d*.713,z,5320);
      }
    }
    return (p,t,size,turn,charge)=>{
      group.visible=size>.005;group.position.copy(p);group.scale.setScalar(size);
      group.rotation.set(.15,1.6*t,Math.PI*turn,'ZXY');
      group.traverse(m=>{if(m.material)m.material.opacity=m===glass?.32:1;});
      heaps.forEach((m,i)=>{
        const h=.04+.96*(i?charge:1-charge);
        m.scale.set(Math.sqrt(h),h,Math.sqrt(h));m.position.y=(i?1:-1)*(.635-.245*h);
      });
      return group;
    };
  }

  const end=3.92;
  function cast(c){
    active?.stop();
    const actor=actorOf(c),origin=stagePoint(c,.57);
    if(!actor||!origin)return;
    const root=new THREE.Group();T3.scene.add(root);
    const sky={mapCity:{value:city||T3.glowTex},aspect:{value:1},fade:{value:0},zoom:{value:0},sun:{value:0}};
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:sky,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
      fragmentShader:`varying vec2 v;uniform sampler2D mapCity;uniform float aspect,fade,zoom,sun;
      void main(){
        float h=min(.99,1.97/aspect)*(1.-.21*zoom),w=h*aspect*.5;
        vec2 uv=(v-.5)*vec2(w,h)+vec2(.5+(.995-w)*(.21+.2*zoom),.5);
        vec3 c=texture2D(mapCity,uv).rgb*(.94-.63*dot(v-.5,v-.5)-.39*zoom);
        gl_FragColor=vec4(c+sun*vec3(.72,.46,.19),fade);
      }`
    }));
    plane.renderOrder=10;plane.frustumCulled=false;root.add(plane);
    const glass=hourglass(root),dust=grains(T3.mobile?720:1650,.053);root.add(dust);
    function sprite(map,order){
      const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,depthWrite:false,transparent:true,fog:false}));
      root.add(s);s.renderOrder=order;return s;
    }
    const face=sprite(dial(),100),hands=[sprite(needle(),120),sprite(needle(),121)];
    const ring=sprite(T3.ringTex,62);ring.material.color.set(gold);
    const arm=actor.rig?.meshes.find(m=>m.userData.layer===2)?.material,originalMap=arm?.map;
    const empty=originalMap&&cfTex('sandOpenPalm',1024,1536,g=>{
      g.drawImage(originalMap.image,0,0);
      g.beginPath();g.moveTo(839,114);g.lineTo(984,114);g.lineTo(984,305);g.lineTo(947,328);g.lineTo(839,332);g.closePath();g.clip();
      g.clearRect(833,104,158,241);
    });
    const actors=[...T3.actors.values()].map(a=>({a,vis:a.extra?.visible,
      layers:(a.rig?.meshes||[]).map(m=>[m.material,m.material.opacity])}));
    const speed=timeScale(),start=performance.now(),duration=1000*end/speed,still=reduced();
    const ui=['game','huds','fx','banner'].map(id=>$(id).animate([
      {opacity:1},{opacity:0,offset:.07},{opacity:0,offset:.91},{opacity:1}
    ],duration));
    stagePlay(c,'sand:eternity');
    let release;
    function tick(){
      const t=(performance.now()-start)*speed/1000;
      if(t>=end||T3.mode!=='battle'||actorOf(c)!==actor){stop();return;}
      const fade=ease(t,0,.34)*(1-ease(t,3.46,end));
      const rise=ease(t,.69,1.39),turn=ease(t,1.22,1.97),flow=ease(t,1.96,2.74);
      const bloom=ease(t,2.65,3.27),zoom=ease(t,.96,1.8)*(1-ease(t,2.74,3.32));
      const cam=T3.cam,aspect=cam.aspect,vertical=1-ease(aspect,.62,1.15);
      sky.aspect.value=aspect;sky.fade.value=fade;sky.zoom.value=zoom;
      sky.sun.value=(still?.09:.41)*Math.exp(-(((t-2.82)*10)**2));
      const palm=actor.rig?.bones.handL.localToWorld(V(40/1536,131/1536,.05))||origin;
      if(!release&&t>=.69)release=palm;
      if(arm)arm.map=t>.74&&t<3.17?empty:originalMap;
      const high=origin.clone().add(V(1.36-.65*vertical,1.03+1.19*vertical,.26));
      const p=(release||palm).clone().lerp(high,rise);
      p.y+=.36*Math.sin(rise*Math.PI);
      const center=p.clone().lerp(origin,bloom);
      const focus=origin.clone().add(V(.29,.08+rise*.45,0)).lerp(p,zoom);
      if(!still){
        const h=Math.max(2.96+.79*rise,2.39/aspect)*(1-.13*zoom);
        const d=h/(2*Math.tan(cam.fov*Math.PI/360));
        cam.position.lerp(focus.clone().add(V(.18*Math.sin(t*3),.06,d)),fade);
        cam.lookAt(T3.camLook.clone().lerp(focus,fade));cam.rotateZ(.054*Math.sin(t*3)*fade);cam.updateMatrixWorld();
      }
      for(const {a,layers} of actors){
        for(const [mat,o] of layers)mat.opacity=o*(1-fade*(a===actor?zoom:1));
        if(a.extra&&fade>.02)a.extra.visible=false;
        a.ring.material.opacity*=1-fade;a.shadow.material.opacity*=1-fade;
      }
      ring.position.copy(origin);ring.position.y=.01;ring.scale.set(2.4+.7*bloom,.37,1);
      ring.material.opacity=.63*fade*(1-zoom);
      const scale=(.18+.85*rise)*ease(t,.69,.8)*(1-ease(t,2.66,2.91));
      const model=glass(p,t,scale,turn,1-flow);
      const r=.62+rise*2.48+.54*bloom;
      face.position.copy(center);face.scale.setScalar(r);face.material.rotation=-.5*t+2.6*turn+flow*1.5;
      face.material.opacity=ease(t,.89,1.55)*fade*.88;
      hands.forEach((s,i)=>{
        const a=(i?-.78:.84)+(i?1:3)*(flow+turn)*Math.PI;
        const len=r*(i?.27:.39);
        s.position.copy(center).add(V(-Math.sin(a)*len*.31,Math.cos(a)*len*.31,.03));
        s.scale.set(.16*len,len,1);s.material.rotation=a;s.material.opacity=face.material.opacity;
      });
      dust.material.opacity=fade;dust.fill((pos,i,f)=>{
        const a=i*2.4+t*(1+i%5*.3),y=((f+flow*1.6)%1-.5)*1.12;
        const w=(.014+.18*y*y)*Math.sin(i*17);
        const q=V(w,y,w).applyEuler(model.rotation).multiplyScalar(scale).add(p);
        const scatter=i%4===0?1:1-ease(t,.6,1.55)+bloom;
        const radius=.43+(i%149)/92;
        const dest=center.clone().add(V(Math.cos(a)*radius,Math.sin(a)*radius,Math.sin(i)*.36));
        if(t<1.55)dest.lerp(origin.clone().add(V(4*f-2,Math.sin(i+t),.26)),1-rise);
        q.lerp(dest,scatter);pos.setXYZ(i,q.x,q.y,q.z);
      });
    }
    function stop(){
      clearTimeout(timer);ui.forEach(a=>a.cancel());
      if(arm)arm.map=originalMap;
      for(const {a,vis,layers} of actors){
        for(const [m,o] of layers)m.opacity=o;
        if(a.extra)a.extra.visible=vis??true;
      }
      T3.scene.remove(root);root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
      active=null;
    }
    const timer=setTimeout(stop,duration+60);active={tick,stop};
  }
  T3.hooks.push(()=>active?.tick());
  function lobby(host,close){
    if(reduced())return;
    const [x,y]=close?[882,373]:[916,232];
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 1024 1536');svg.setAttribute('aria-hidden','true');
    svg.setAttribute('preserveAspectRatio',close?'xMidYMax meet':'xMidYMid meet');
    svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen';
    svg.innerHTML=Array.from({length:23},(_,i)=>`<circle r="${2+i%4}" fill="#ffe286">
      <animateMotion path="M${x} ${y} q${i%2?110:-110} -130 ${i*39%350-175} -${130+i*9}" dur="3.7s" begin="-${i*.16}s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;1;0" dur="3.7s" begin="-${i*.16}s" repeatCount="indefinite"/></circle>`).join('');
    host.appendChild(svg);
  }
  const skin={stageOnly:true,get ultWait(){return vfxOn()?3460:1000;},
    cast:{miS1:c=>stagePlay(c,'sand:turn'),miS2:dream,miUlt:cast},frame,hit,lobby};
  Object.defineProperty(CHARFX,'mitalan',{enumerable:true,get:()=>wearing()?skin:original});
  return {setCity};
})();
