'use strict';
// 水晶流行雨：使用戰鬥中的相機、骨架與敵方座標。以下時間皆為一倍速秒數。
const byFinale=(()=>{
  const hitMs=3120, end=3.56, tau=Math.PI*2;
  const sat=x=>Math.max(0,Math.min(1,x));
  const ease=(t,a,b)=>{ const k=sat((t-a)/(b-a)); return k*k*(3-2*k); };
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

  // file:// 的本機圖片無法直接當 WebGL 貼圖，隨角色延遲載入內嵌的 WebP。
  const skies=new Map(), requested=new Set();
  const skyKey=()=>byChristmas()?'christmas':'quay';
  function preload(){
    const key=skyKey();
    if(requested.has(key))return;
    requested.add(key);
    const script=document.createElement('script');
    script.src=`assets/bg/beryl-${key}.js`;
    document.head.appendChild(script);
  }
  function setSky(url,key='quay'){
    new THREE.TextureLoader().load(url,tex=>{
      tex.minFilter=THREE.LinearFilter;
      tex.generateMipmaps=false;
      skies.set(key,tex);
    });
  }

  function night(root){
    const skyTexture=skies.get(skyKey());
    const u={city:{value:skyTexture||T3.glowTex},ready:{value:skyTexture?1:0},clock:{value:0},horizon:{value:.3},pan:{value:0},
      aspect:{value:1},fade:{value:0},impact:{value:0}};
    const mat=new THREE.ShaderMaterial({
      uniforms:u,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,.99,1.);}`,
      fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D city;
        uniform float ready,clock,horizon,pan,aspect,fade,impact;
        float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
        void main(){
          vec2 p=vec2((vUv.x-.5)*aspect,vUv.y-horizon);
          vec2 uv=vec2(.5+pan+.42*p.x,abs(p.y)*.84);
          if(p.y<0.){
            float n=hash(vec2(floor(p.x*24.),floor(p.y*350.)));
            float ripple=sin(170.*p.y+clock*5.+n*2.+p.x*14.)+sin(410.*p.y-clock*9.+p.x*35.);
            uv.x+=(ripple*.01+(n-.5)*.035)*sqrt(-p.y);
            uv.y+=.017*ripple;
          }
          vec3 col=mix(vec3(.027,.09,.18),texture2D(city,clamp(uv,.002,.998)).rgb,ready);
          col*=.74+.12*smoothstep(.0,.35,p.y);
          if(p.y<0.) col=col*vec3(.57,.68,.78)+vec3(.004,.015,.04);
          col*=1.-.6*smoothstep(.23,.8,length(vUv-.5));
          col+=vec3(.3,.83,.78)*impact*exp(-abs(p.y)*5.);
          gl_FragColor=vec4(col,fade);
        }`
    });
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
    plane.renderOrder=10; plane.frustumCulled=false;root.add(plane);
    return u;
  }

  // 兩圈錯位切面，按視線方向折射顏色。每個切面有獨立法線。
  function crystal(root,color,order){
    const vertices=[], rim=[];
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      rim.push([.56*Math.cos(a),.22,.56*Math.sin(a)]);
    }
    for(let i=0;i<8;i++){
      const a=rim[i],b=rim[(i+1)%8],c=[(a[0]+b[0])*.43,-.25,(a[2]+b[2])*.43];
      const prev=rim[(i+7)%8],d=[(a[0]+prev[0])*.43,-.25,(a[2]+prev[2])*.43];
      vertices.push(...a,0,1,0,...b, ...a,...b,...c, ...a,...c,...d, ...c,0,-1,0,...d);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    const mat=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,transparent:true,depthWrite:true,depthTest:true,
      uniforms:{tint:{value:new THREE.Color(color)},light:{value:0}},
      vertexShader:`varying vec3 N,P;
        void main(){
          N=normalize(normalMatrix*normal); P=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 N,P;
        uniform vec3 tint;uniform float light;
        void main(){
          vec3 n=normalize(N);
          float f=abs(n.z);
          float band=fract(dot(n,vec3(.47,.86,.65))+dot(P,vec3(.8,-.64,.38)));
          float shine=pow(max(0.,dot(n,normalize(vec3(-.42,.33,.85)))),10.);
          vec3 c=mix(tint*.17,tint,band*.75+.21);
          c+=vec3(.54,.92,1.)*(.26*(1.-f)+.4*pow(band,7.));
          c+=vec3(1.,.94,.7)*(shine+.85*pow(1.-f,5.)+light);
          gl_FragColor=vec4(c,1.);
        }`
    });
    const gem=new THREE.Mesh(geo,mat);
    const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({
      color:'#ffe9ad',transparent:true,opacity:.75,depthWrite:false}));
    gem.renderOrder=order;edge.renderOrder=order+1;gem.add(edge);root.add(gem);
    return gem;
  }
  function sprite(root,texture,order,add=true){
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,
      blending:add?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:false,depthTest:false,fog:false}));
    m.renderOrder=order;root.add(m);return m;
  }
  function flare(root,color,order){
    const s=sprite(root,T3.glowTex,order);
    s.material.color.set(color);return s;
  }
  function astrolabe(root,chosen){
    const winter=byChristmas();
    const core=crystal(root,winter?'#e91d40':'#31efc8',5000);
    const bloom=flare(root,winter?'#ffb546':'#28ffee',4900),star=flare(root,'#fff7b2',5020);
    const window=sprite(root,byWindow(),4800,false);
    const hoops=[];
    for(let i=0;i<3;i++){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.006,5,96),
        new THREE.MeshBasicMaterial({color:i===1?'#83fffa':'#ffcd73',transparent:true,depthWrite:false,fog:false}));
      ring.renderOrder=5010;root.add(ring);hoops.push(ring);
    }
    const gems=BY_COL.map((col,i)=>({
      gem:crystal(root,col,5003+i),glint:flare(root,col,4990),
      selected:chosen.includes(['red','green','blue','purple'][i])
    }));
    return (t,p)=>{
      const rise=ease(t,.79,1.56), crack=ease(t,2.01,2.27);
      const size=(.025+.7*rise)*(1-crack);
      core.position.copy(p);core.scale.setScalar(size);core.visible=t>.79&&size>.001;
      core.rotation.set(.22*Math.sin(t*6),t*3+crack*3,.15*Math.sin(t*4));
      core.material.uniforms.light.value=.14*Math.sin(t*6)**8+crack;
      const opening=ease(t,.93,1.67)*(1-crack);
      window.position.copy(p);window.scale.setScalar(opening*3.85);
      window.material.rotation=t*.35;window.material.opacity=.68*opening;
      bloom.position.copy(p);bloom.scale.setScalar(.22+rise*2.75+crack*5);
      bloom.material.opacity=(.4+.46*crack)*ease(t,.12,.58)*(1-ease(t,2.19,2.48));
      star.position.copy(p); star.scale.set(.8+5*rise+10*crack,.035+.25*crack,1);
      star.material.opacity=ease(t,.74,.84)*(.24+.7*crack+.48*Math.exp(-(((t-.86)*14)**2)))*(1-ease(t,2.15,2.42));
      hoops.forEach((ring,i)=>{
        ring.position.copy(p);ring.rotation.set(.55+i*.54,.36*Math.sin(t*3+i),t);
        ring.rotation.order='ZXY';ring.scale.setScalar((1.4+.35*i)*opening+crack*3);
        ring.material.opacity=opening;
      });
      gems.forEach(({gem,glint,selected},i)=>{
        const a=i*tau/4+t*2+crack*2, r=1.56*opening+3*crack;
        const s=(selected ? .36:.2)*ease(t,.93,1.67)*(1-ease(t,2.18,2.43));
        gem.visible=s>.001;
        gem.position.set(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.74,p.z+.6*Math.sin(a));
        gem.rotation.set(.2,t*5+i,-.4*Math.cos(a));gem.scale.setScalar(s);
        gem.material.uniforms.light.value=crack;
        glint.position.copy(gem.position);glint.scale.setScalar(s*4);glint.material.opacity=.75;
      });
    };
  }

  // 水晶離手的弧線與碎裂後的放射光共用一批粒子，避免每個亮點佔一次繪製。
  function sparks(root){
    const count=T3.mobile?88:192, pos=new THREE.BufferAttribute(new Float32Array(count*3),3);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',pos);
    const glow=new THREE.PointsMaterial({map:T3.glowTex,color:'#ffdf95',size:.064,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
    const points=new THREE.Points(geo,glow);
    points.frustumCulled=false;points.renderOrder=5050;root.add(points);
    const seeds=Array.from({length:count},()=>[rnd2(0,tau),rnd2(.2,1),rnd2(-1,1)]);
    return (t,from,to)=>{
      points.visible=t>.78&&t<2.83;
      if(!points.visible)return;
      const burst=t>=2.05;
      glow.opacity=burst?1-ease(t,2.29,2.83):ease(t,.78,1.04)*(1-ease(t,1.48,1.86));
      seeds.forEach(([a,r,z],i)=>{
        const q=ease(t-.34*r,.79,1.57), radius=burst?(t-2.05)*r*10:.21*r*q;
        const p=burst?to.clone():from.clone().lerp(to,q);
        if(!burst){p.y+=Math.sin(Math.PI*q)*.58;p.z+=Math.sin(Math.PI*q)*.48;}
        pos.setXYZ(i,p.x+Math.cos(a)*radius,p.y+Math.sin(a)*radius,p.z+z*radius);
      });
      pos.needsUpdate=true;
    };
  }

  function ripples(root,origin,targets){
    const pools=[origin,...targets].map(p=>[0,1,2].map(i=>{
      const ring=sprite(root,T3.ringTex,100+i);
      ring.position.copy(p);ring.position.y=.035;
      ring.material.color.set(i===1?'#ffc672':'#70e8ff');
      return ring;
    }));
    return t=>pools.forEach((pool,j)=>pool.forEach((ring,i)=>{
      const k=(t-(j?2.78:.12)-i*.1)/(j ? .54:1.18);
      ring.visible=k>0&&k<1;
      if(!ring.visible)return;
      const r=(j?3.4:4.8)*Math.sqrt(k);
      ring.scale.set(r,r*.17,1);ring.material.opacity=Math.sin(k*Math.PI)*.35;
    }));
  }

  // 聖夜櫥窗的雪花隨水晶上升，再跟著碎晶落下。
  function snowField(root){
    const count=T3.mobile?360:740;
    const flakes=Array.from({length:count},()=>[rnd2(-10,10),rnd2(0,11),rnd2(-2,1.4),rnd2(.45,1),rnd2(0,tau)]);
    const pos=new THREE.BufferAttribute(new Float32Array(count*3),3);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',pos);
    const snow=new THREE.Points(geo,new THREE.PointsMaterial({map:T3.glowTex,size:.068,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    snow.frustumCulled=false;snow.renderOrder=4100;root.add(snow);
    return (t,fade)=>{
      const lift=ease(t,1.08,2.15),fall=1.3*t-2.45*lift+2.8*Math.max(0,t-2.2);
      flakes.forEach(([x,y,z,v,phase],i)=>{
        const a=phase+t*1.9+lift*3;
        pos.setXYZ(i,x+.35*Math.sin(a)+t*.33,(y+11-fall*v)%11-1,z+.15*Math.cos(a));
      });
      pos.needsUpdate=true;snow.material.opacity=.86*fade;
    };
  }
  // 以一批線段繪製有景深的雨，稜鏡蓄力時懸停、倒流，再隨碎晶加速。
  function rainField(root){
    const count=T3.mobile?170:400;
    const drops=Array.from({length:count},()=>[rnd2(-13,15),rnd2(0,14),rnd2(-4,2),rnd2(.5,1)]);
    const geo=new THREE.BufferGeometry();
    const pos=new THREE.BufferAttribute(new Float32Array(count*6),3);
    geo.setAttribute('position',pos);
    const lines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({
      color:'#98efff',transparent:true,depthWrite:false,opacity:.26,blending:THREE.AdditiveBlending}));
    lines.frustumCulled=false;lines.renderOrder=4100;root.add(lines);
    return (t,fade)=>{
      const fall=7*Math.min(t,1.06)-2.6*Math.max(0,t-1.28)+15*Math.max(0,t-2.18);
      const len=.06+.33*(1-ease(t,.85,1.2))+.6*ease(t,2.18,2.6);
      drops.forEach(([x,y,z,v],i)=>{
        const h=(y+42-fall*v)%14-1;
        pos.setXYZ(2*i,x+.24*h,h,z);pos.setXYZ(2*i+1,x+.24*(h+len*v),h+len*v,z);
      });
      pos.needsUpdate=true;lines.material.opacity=.28*fade;
    };
  }
  function meteorTex(){
    return cfTex('berylMeteor',128,512,(g,w,h)=>{
      for(const [width,color] of [[62,'#ffffff20'],[21,'#ffffff58'],[6,'#ffffff']]){
        const b=g.createLinearGradient(0,0,0,h);
        b.addColorStop(0,'transparent');b.addColorStop(.87,color);b.addColorStop(1,'transparent');
        g.fillStyle=b;g.beginPath();g.moveTo(w/2,0);
        g.lineTo(w/2+width,h*.85);g.lineTo(w/2,h);g.lineTo(w/2-width,h*.85);g.fill();
      }
    });
  }
  function shower(root,targets,colors){
    const n=T3.mobile?24:52;
    const streaks=Array.from({length:n+targets.length},(_,i)=>{
      const main=i<targets.length;
      const dst=main?targets[i]:V(rnd2(-6,11),rnd2(-3,1),rnd2(-5,-1));
      const col=colors[i%colors.length],tail=sprite(root,meteorTex(),main?6000:70);
      tail.material.color.set(col);
      const spark=main?flare(root,col,6010):null;
      const tip=main?crystal(root,col,6012):null;
      return {tail,dst,spark,tip,hit:main?hitMs/1000:rnd2(2.66,3.47),
        angle:main ? .48:rnd2(.4,.56),duration:main ? .65:rnd2(.38,.85)};
    });
    return t=>streaks.forEach(({tail,dst,spark,tip,hit,angle,duration})=>{
      const k=(t-hit)/duration+1, visible=k>0&&t<hit+(tip ? .09:0);
      tail.visible=visible;
      if(tip) tip.visible=spark.visible=visible;
      if(!visible)return;
      const dist=tip?7*(1-Math.min(k,1)**1.55):10*(1-k*k);
      const len=(tip?6:3)*ease(k,0,.45);
      const dx=Math.sin(angle),dy=Math.cos(angle);
      tail.position.set(dst.x+dx*(dist+len*.36),dst.y+dy*(dist+len*.36),dst.z+.12);
      tail.scale.set(tip?1.5:.42,len,1);
      tail.material.rotation=-angle;tail.material.opacity=tip?1-ease(t,hit,hit+.09):.7;
      if(tip){
        tip.visible=spark.visible=k<1;
        tip.position.set(dst.x+dx*dist,dst.y+dy*dist,dst.z+.1);
        tip.scale.set(.38,.92,.38);tip.rotation.set(0,8*k,-angle,'ZXY');
        tip.material.uniforms.light.value=k*.35;
        spark.position.copy(tip.position);spark.scale.setScalar(1.22);
      }
    });
  }

  function cast(c){
    if(active)active.stop();
    const actor=actorOf(c);
    if(!actor)return;
    const targets=E().map(e=>stagePoint(e,.44)).filter(Boolean);
    if(!targets.length)return;
    const root=new THREE.Group();
    T3.scene.add(root);
    const dest=targets.reduce((sum,v)=>sum.add(v),V()).multiplyScalar(1/targets.length);
    const origin=stagePoint(c,.55), apex=origin.clone().lerp(dest,.45);
    apex.y=5.2;apex.z=0;
    const chosen=c.crys||[], colors=chosen.map(k=>BY_CRYS[k].col);
    const sky=night(root), dial=astrolabe(root,chosen), weather=byChristmas()?snowField(root):rainField(root);
    const meteors=shower(root,targets,colors.length?colors:BY_COL);
    const spray=sparks(root), pools=ripples(root,origin,targets);
    const impact=flare(root,'#fff8ce',7000), halo=flare(root,'#ffb540',4900);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const speed=timeScale(), start=performance.now();
    stagePlay(c,'beryl:zenith');
    const ui=['game','huds','banner','fx'].map(id=>$(id).animate([
      {opacity:1},{opacity:0,offset:.07},{opacity:0,offset:.89},{opacity:1}
    ],end*1000/speed));
    const actors=Array.from(T3.actors.values());
    const restore=[];
    for(const a of actors){
      for(const mesh of a.rig?.meshes||[]){
        const mat=mesh.material, opacity=mat.opacity;
        restore.push((fade,tilt,dive)=>{
          const hide=a===actor?tilt:a.unit.isAlly?1:1-dive;
          mat.opacity=opacity*(1-fade*hide);
        });
      }
      if(a.extra){
        const visible=a.extra.visible;
        restore.push(fade=>{ a.extra.visible=visible&&fade<.4; });
      }
    }
    const span=Math.max(...targets.map(p=>Math.abs(p.x-dest.x)))*2+2.6;
    let launch=null, struck=false;
    function frame(){
      const t=(performance.now()-start)*speed/1000;
      if(t>=end||actorOf(c)!==actor||T3.mode!=='battle'){stop();return;}
      const fade=ease(t,0,.38)*(1-ease(t,3.14,end));
      const push=ease(t,0,.54), tilt=ease(t,.76,1.51), dive=ease(t,2.17,2.92);
      const close=push*(1-ease(t,3.15,end));
      const cam=T3.cam, aspect=cam.aspect;
      // 以世界座標取景，保留左右換位、不同敵人數和直屏的構圖。
      const focus=origin.clone();
      focus.x+=.4*Math.min(aspect,1);focus.y+=.045;
      focus.lerp(apex,tilt).lerp(dest,dive);
      focus.y+=.38*dive;
      const height=THREE.MathUtils.lerp(Math.max(2.83,1.96/aspect),Math.max(4.9,4.7/aspect),tilt);
      const frameH=THREE.MathUtils.lerp(height,Math.max(4.8,span/aspect),dive);
      if(!reduced){
        if(cam.fov>41){
          cam.fov=THREE.MathUtils.lerp(cam.fov,40,close);
          cam.updateProjectionMatrix();
        }
        const d=frameH/(2*Math.tan(cam.fov*Math.PI/360));
        const eye=focus.clone().add(V((tilt-.5)*.48,.28-.65*tilt+1.55*dive,d));
        cam.position.lerp(eye,close);
        cam.lookAt(T3.camLook.clone().lerp(focus,close));
        cam.rotateZ(close*(.043-.135*tilt+.13*dive));
        cam.updateMatrixWorld();
      }
      sky.aspect.value=Math.min(1.98,aspect);sky.fade.value=fade;
      sky.clock.value=t;sky.pan.value=(tilt+dive-1)*.076;
      sky.horizon.value=.38-.55*tilt+.64*dive+.05*Math.max(0,1-aspect);
      if(reduced)sky.horizon.value=.49;
      sky.impact.value=ease(t,3.085,3.13)*(1-ease(t,3.13,3.38));
      restore.forEach(update=>update(fade,tilt,ease(t,2.26,2.8)));
      for(const a of actors){
        a.shadow.material.opacity*=1-fade;
        a.ring.material.opacity*=1-fade;
      }
      const palm=byCoinPoint(c)||origin;
      if(t>=.79&&!launch)launch=palm.clone();
      const q=ease(t,.79,1.57), point=(launch||palm).clone().lerp(apex,q);
      point.y+=Math.sin(Math.PI*q)*.58;
      point.z+=Math.sin(Math.PI*q)*.48;
      halo.position.copy(palm);halo.scale.setScalar(.21+Math.sin(t*9)*.045);
      halo.material.opacity=.58*fade*(1-ease(t,.64,.96));
      dial(t,point);weather(t,fade);meteors(t);spray(t,launch||palm,apex);pools(t);
      if(!struck&&t>=hitMs/1000){
        struck=true;
        if(!reduced)threeShake(.48);
      }
      impact.position.copy(dest);impact.scale.set(11,2.8,1);
      impact.material.opacity=sky.impact.value*(reduced ? .16:.59);
    }
    function stop(){
      clearTimeout(timer);
      ui.forEach(animation=>animation.cancel());
      restore.forEach(update=>update(0,0,0));
      T3.scene.remove(root);
      root.traverse(o=>{
        if(!o.isSprite)o.geometry?.dispose();
        o.material?.dispose();
      });
      active=null;
    }
    // 即使離開戰鬥後 RAF 暫停，也要回收臨時物件。
    const timer=setTimeout(stop,end*1000/speed+30);
    active={frame,stop};
  }
  let active=null;
  T3.hooks.push(()=>active?.frame());
  return {cast,hitMs,preload,setSky};
})();
