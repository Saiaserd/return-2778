'use strict';
(()=>{
if(typeof THREE==='undefined') return;
const {tau,sat,at,point,cue,sprite,mesh,path,hoop,glow,texture,scatter,motion,register}=Choreo;
const moss='#b9df67', gold='#ffd398', wood='#684730';
const ease=k=>1-(1-sat(k))**3;

let panorama,requested=false;
function preload(){
  if(requested)return;
  requested=true;
  const script=document.createElement('script');
  script.src='assets/bg/jupiter-marsh.js';
  script.onload=()=>rigImg(JP_MARSH).then(img=>{panorama=rigTex(img);});
  document.head.appendChild(script);
}
// 同一片天空延續到吟誦結束。球面經度帶動雲帶，水面反向取樣。
function night(){
  const uniforms={sky:{value:panorama||marsh},clock:{value:0},fade:{value:0},
    aspect:{value:1},rise:{value:0},pulse:{value:0},level:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader:`varying vec2 uv0;
    uniform sampler2D sky;
    uniform float clock,fade,aspect,rise,pulse,level;
    vec3 giant(vec2 p,vec3 bg){
      float r=length(p);
      vec2 q=mat2(.982,.189,-.189,.982)*p;
      float orbit=length(q*vec2(1.,3.8));
      float rings=smoothstep(1.15,1.19,orbit)*(1.-smoothstep(1.64,1.67,orbit));
      float stripe=.34+.19*sin(orbit*119.)+.11*sin(orbit*208.);
      rings=rings*stripe+.76*exp(-abs(orbit-1.79)*152.);
      vec3 dust=vec3(1.,.71,.33)*rings;
      vec3 col=bg+vec3(.85,.42,.12)*.48*exp(-abs(r-1.)*7.);
      if(r<1.){
        vec3 n=vec3(q,sqrt(1.-r*r));
        float lon=atan(n.x,n.z)+clock*.27;
        vec2 storm=vec2(sin(lon-.6)*.7,(q.y+.22)*1.8);
        float eye=length(storm)+2.*step(.0,-cos(lon-.6));
        float y=q.y+.024*sin(lon*6.+q.y*9.)+.013*cos(lon*11.-q.y*16.)+.09*exp(-eye*6.);
        float bands=sin(y*16.)+.49*sin(y*41.+sin(lon*5.))+.17*cos(y*103.+3.*sin(lon*4.));
        vec3 clouds=mix(vec3(.61,.23,.15),vec3(1.,.87,.62),smoothstep(-1.,.91,bands));
        clouds=mix(clouds,vec3(.94,.31,.11)+.12*sin(eye*65.+clock*2.),1.-smoothstep(.08,.17,eye));
        float diffuse=max(0.,dot(n,normalize(vec3(-.74,.47,.6))));
        col=clouds*(.27+.87*diffuse)+vec3(.15,.55,.53)*pow(1.-n.z,3.);
      }
      if(r>=1.||q.y<0.)col+=dust;
      return col;
    }
    void main(){
      vec2 uv=uv0;
      float water=1.-smoothstep(.42,.45,uv.y);
      float wave=.006*sin(uv.y*173.+clock*2.3+uv.x*9.)+.004*sin(uv.y*316.-clock*3.);
      uv.x+=water*wave;
      vec2 crop=vec2(min(1.,aspect/1.74),min(1.,1.74/aspect));
      vec3 bg=texture2D(sky,.5+(uv-.5)*crop).rgb;
      vec2 p=vec2((uv.x-.54)*aspect,mix(uv.y,.875-uv.y+wave,water)-(.21+.518*rise));
      float radius=(.218+.022*pulse+.004*level)*min(1.,aspect*1.4);
      vec3 scene=giant(p/radius,bg);
      scene=mix(scene,bg,.71*water);
      scene+=vec3(.25,.68,.39)*pulse*exp(-abs(uv.y-.44)*12.);
      gl_FragColor=vec4(scene,fade*(.73+.27*smoothstep(.04,.39,uv0.y)));
    }`});
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  screen.frustumCulled=false;screen.renderOrder=12;
  return screen;
}
function realm(a,c,dt){
  preload();
  const t=a.anim.t,act=a.anim.act,chant=act?.kind==='jp:chant',alive=c?.alive&&!a.anim.dead;
  const level=alive&&vfxOn()?c.jpN||0:0;
  const on=level>0||chant;
  const b=a.rig.bones;
  if(!a.jpWisps){
    a.jpWisps=Array.from({length:3},()=>{
      const wisp=new THREE.Sprite(new THREE.SpriteMaterial({map:spore,transparent:true,depthWrite:false,fog:false}));
      wisp.renderOrder=4170;
      b.handL.add(wisp);
      return wisp;
    });
  }
  a.jpWisps.forEach((m,i)=>{
    m.visible=alive&&vfxOn();
    const angle=t*3+i*tau/3;
    m.position.set(.034+.062*Math.cos(angle),.087+.031*Math.sin(angle*2+t),.07);
    m.scale.setScalar(.042+.021*Math.sin(angle)**2);
  });
  if(alive&&!act){
    const wave=Math.sin(t*1.76),lag=Math.sin(t*1.76-.93);
    const beckon=Math.pow(.5+.5*Math.cos(t*1.17),6);
    b.head.rotation.z+=wave*.052-beckon*.13;
    b.armLL.rotation.z+=lag*.1+beckon*.24;
    b.handL.rotation.z+=.17*wave-.29*beckon;
    b.skirt.rotation.z+=lag*.057;
    b.armUR.rotation.z+=.041*wave;
    b.handR.rotation.z-=.041*wave;
    if(level){
      a.rig.mesh.position.y+=.079+.027*wave;
      b.legLL.rotation.z+=.095+.072*lag;
      b.legUR.rotation.z-=.076;
    }
  }
  if(!a.jpSky&&!on)return;
  if(!a.jpSky){
    a.jpSky=night();a.extra.add(a.jpSky);
    a.jpMoons=Array.from({length:6},()=>{
      const m=new THREE.Sprite(new THREE.SpriteMaterial({map:rune,transparent:true,depthWrite:false,fog:false}));
      a.group.add(m);return m;
    });
  }
  const u=a.jpSky.material.uniforms,step=dt*timeScale();
  u.clock.value+=dt;
  u.aspect.value=T3.cam.aspect;u.sky.value=panorama||marsh;
  u.fade.value=sat(u.fade.value+(on?1:-1)*step*1.65);
  u.rise.value=sat(u.rise.value+(on?1:-1)*step*.71);
  u.pulse.value=Math.max(0,u.pulse.value-step*2.4);
  u.level.value=level;
  a.jpSky.visible=u.fade.value>0;
  a.jpMoons.forEach((m,i)=>{
    m.visible=i<level;
    if(!m.visible)return;
    const angle=t*1.7+tau*i/level;
    m.position.set(.41*Math.cos(angle),.27+.087*Math.sin(angle*2),.24*Math.sin(angle));
    m.renderOrder=a.rig.meshes[0].renderOrder+(Math.sin(angle)>0?6:-6);
    m.scale.setScalar(.089+u.pulse.value*.045);m.material.rotation=t*.52+i;
  });
  if(on&&cfOnce('jpMist',146/timeScale())){
    const q=new THREE.Vector3(rnd2(-6,6),.07,rnd2(-3,2));
    sprite(spore,q,.135,1.8,(k,m)=>{
      m.position.y+=k*1.88;m.position.x+=Math.sin(5*k+q.z)*.3;
    },1,127);
  }
}
const marsh=cfTex('jpMarsh',1024,512,(g,w,h)=>{
  const fill=g.createLinearGradient(0,0,0,h);
  fill.addColorStop(0,'#070b21'); fill.addColorStop(.54,'#172e3d');
  fill.addColorStop(.62,'#425954'); fill.addColorStop(.64,'#11292e'); fill.addColorStop(1,'#041019');
  g.fillStyle=fill; g.fillRect(0,0,w,h);
  const haze=g.createRadialGradient(512,311,10,512,311,290);
  haze.addColorStop(0,'#a4a56b84'); haze.addColorStop(.47,'#768c615e'); haze.addColorStop(1,'#33544700');
  g.fillStyle=haze; g.fillRect(0,0,w,325);
  for(let i=0;i<120;i++){
    const x=(i*233)%w, y=(i*97)%302;
    g.fillStyle=i%6?'#b8d2c46b':'#f8d7a9b0';
    g.fillRect(x,y,i%6?1:2,1);
  }
  for(let i=0;i<73;i++){
    const x=(i*277)%w, y=327+(i*37)%185, len=8+(i%13)*8;
    g.fillStyle=i%3?'#6e9a8529':'#cfb47a50'; g.fillRect(x,y,len,1+i%3*.35);
  }
  for(let i=0;i<78;i++){
    const x=(i*127)%w, y=328+i%4*2, len=6+(i*19)%51;
    g.strokeStyle=i%3?'#0b232a':'#274344'; g.lineWidth=1+i%4;
    g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x-3,y-len*.41,x+i%9-4,y-len); g.stroke();
  }
});

const spore=texture('jpSpore',g=>{
  const light=g.createRadialGradient(0,0,3,0,0,99);
  light.addColorStop(0,'#fbffd5'); light.addColorStop(.15,'#dfff94');
  light.addColorStop(.38,'#a4da566d'); light.addColorStop(1,'#6eb34800');
  g.fillStyle=light; g.fillRect(-106,-106,212,212);
  g.strokeStyle='#eafaa98e'; g.lineWidth=2;
  for(let i=0;i<7;i++){
    g.rotate(tau/7); g.beginPath(); g.moveTo(8,0);
    g.quadraticCurveTo(26,-8,46,0); g.stroke();
  }
});

const bark=texture('jpBark',g=>{
  const fill=g.createLinearGradient(-63,54,71,-55);
  fill.addColorStop(0,'#311f1d'); fill.addColorStop(.43,'#7c5436');
  fill.addColorStop(.62,'#be8852'); fill.addColorStop(1,'#ffe0a2');
  const shard=new Path2D('M-63 48L-30 -64L16 -98L68 -50L55 51L15 92Z');
  g.fillStyle=fill; g.fill(shard); g.save(); g.clip(shard);
  g.lineWidth=4; g.strokeStyle='#f7c47e94';
  for(let i=0;i<6;i++){
    g.beginPath(); g.moveTo(-68+i*16,80);
    g.bezierCurveTo(-54+i*18,26,-31+i*12,-33,-24+i*18,-92); g.stroke();
  }
  g.restore();
});

const vapor=texture('jpVapor',g=>{
  for(let i=0;i<8;i++){
    const x=(i*51)%154-77, y=(i*39)%126-63;
    const puff=g.createRadialGradient(x,y,4,x,y,48);
    puff.addColorStop(0,i%2?'#9dd659aa':'#517c4cbb');
    puff.addColorStop(1,'#527b3600'); g.fillStyle=puff;
    g.fillRect(x-48,y-48,96,96);
  }
});

const band=texture('jpBand',g=>{
  for(let i=0;i<5;i++){
    const ink=g.createLinearGradient(-117,0,117,0);
    ink.addColorStop(0,'#89534000'); ink.addColorStop(.28,['#d69365','#ffdda1','#9d543e','#f1bc78','#fff0be'][i]);
    ink.addColorStop(.66,'#edd4a5'); ink.addColorStop(1,'#bc623100');
    g.strokeStyle=ink; g.lineWidth=2.4+i%2; g.shadowColor=gold; g.shadowBlur=i===1?9:0;
    g.beginPath(); g.ellipse(0,0,108+i*2,32+i*3,-.27,.02,tau); g.stroke();
  }
});

const rune=texture('jpRune',g=>{
  const mark=new Path2D('M0 -76L34 -19L0 39L-34 -19ZM0 -45V74M-24 20L0 56L24 20M-58 -12H-42M42 -12H58');
  g.shadowColor=gold; g.shadowBlur=26; g.strokeStyle='#9d623a'; g.lineWidth=21; g.stroke(mark);
  g.shadowBlur=0; g.strokeStyle='#fff0ba'; g.lineWidth=9; g.stroke(mark);
});

function root(p,side,i,filigree=false){
  const s=side*(.48+i*.16), h=.88+i*.23;
  const points=filigree
    ? [at(p,s*.5,.38,.64),at(p,s*.77,h*.53,.71),at(p,-s*.12,h*.79,.68),at(p,-s*.39,h*1.12,.59)]
    : [at(p,s,.03,.12),at(p,s*.91,h*.43,.48),at(p,s*.47,h*.97,.52),at(p,-s*.36,h*1.2,.58)];
  const life=filigree?.43:.48;
  path(points,filigree?'#678b48':wood,filigree?.027:.061,life,.33);
  path(points.map(q=>at(q,.016,.011,.05)),filigree?moss:'#c29456',.013,life,.33,5150);
  if(i<3){
    const fork=points[1], tip=at(fork,s*.34,.16,.06);
    path([fork,at(fork,s*.16,.19,.045),tip],filigree?moss:'#9a6942',filigree?.013:.026,life,.38,5130);
  }
}

function invocation(c){
  const actor=actorOf(c),start=point(c,0);
  if(!actor||!start)return;
  stagePlay(c,'jp:chant');
  const life=3.78;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    cfFx(new THREE.Group(),life,k=>{
      if(T3.mode!=='battle'||actorOf(c)!==actor)return;
      const t=k*life;
      const phase=(at,d)=>{const x=sat((t-at)/d);return x*x*(3-2*x);};
      const open=phase(.73,1.42),seal=phase(2.42,.71),weight=phase(0,.58)*(1-phase(3.06,.71));
      const cam=T3.cam,aim=start.clone().lerp(new THREE.Vector3(0,0,-1.1),.81*open-.4*seal);
      aim.y=1.36+.22*open-.25*seal;
      const eye=at(aim,-.88+1.94*open-1.3*seal,.32+.67*open,3.4+6.19*open-2.25*seal+Math.max(0,1.4-cam.aspect)*2.6);
      cam.position.lerp(eye,weight);cam.lookAt(T3.camLook.clone().lerp(aim,weight));
      cam.rotateZ(.049*Math.sin(t*2.1)*weight);cam.updateMatrixWorld();
    });
  }
  cue(c,.51,()=>{
    const palm=cfHand(c,'L');
    glow(palm,moss,.97,.42);
    for(let i=0;i<8;i++){
      const angle=tau*i/8;
      sprite(spore,palm,.22,1.07,(k,m)=>{
        m.position.x+=k*Math.cos(angle+k*4)*1.34;
        m.position.y+=k*2.31;
        m.position.z+=k*Math.sin(angle+k*4);
      });
    }
  });
  cue(c,1.19,()=>{
    hoop(start,gold,2.43,.78,true);
    for(let i=0;i<9;i++){
      const angle=tau*i/9;
      const pts=Array.from({length:25},(_,j)=>{
        const k=j/24,r=.27+k*1.73;
        return at(start,r*Math.cos(angle+k*3),.08+2.62*k,r*Math.sin(angle+k*3)*.59);
      });
      path(pts,i%2?gold:moss,.019,1.38,.62,177);
    }
  });
  cue(c,2.03,()=>{
    for(let i=0;i<12;i++){
      const angle=tau*i/12;
      const from=at(start,3.44*Math.cos(angle),3.17+.82*Math.sin(angle),-1.17);
      sprite(rune,from,.32,.98,(k,m)=>{
        const dest=cfHand(c,'L')||start;
        m.position.lerp(dest,k*k);
        m.position.x+=Math.sin(k*Math.PI)*1.27*Math.cos(angle+k*3);
        m.material.rotation=angle+k*4;
      });
    }
  });
  cue(c,3,()=>{
    if(actor.jpSky)actor.jpSky.material.uniforms.pulse.value=1;
    glow(cfHand(c,'L'),gold,1.85,.42);
    hoop(start,moss,3.87,.72,true);threeShake(.18);
    E().forEach(e=>{const q=point(e,0);if(q&&rotN(e))hoop(q,gold,1.08,.63,true);});
  });
}
motion('jp:staff',.89,[
 [.19,{x:-.04,y:.052,armUR:-.18,armLR:-.28,head:.082,skirt:.08}],
 [.32,{x:.049,y:-.035,armUR:.11,armLR:.12,head:-.14,legLL:.18,spine:-.09,glow:.61}],
 [.49,{x:.026,y:-.015,armLR:.074,armLL:.23,skirt:-.14}],
 [.74,{head:.05,armUR:-.05,handL:.18}]
]);
motion('jp:spore',.92,[
 [.16,{x:-.052,armUL:.16,armLL:.31,handL:.28,head:-.12}],
 [.33,{x:.109,armUL:-.21,armLL:-.35,handL:-.39,spine:-.094,legUR:-.13,glow:.7}],
 [.55,{x:.065,armUL:-.13,armLL:-.21,handL:.21,skirt:.19}],
 [.78,{head:.083,armLL:.14,skirt:-.071}]
]);
motion('jp:chant',3.78,[
 [.12,{head:-.145,armLL:.31,handL:.29,spine:-.048,legLL:.12}],
 [.24,{x:.035,y:.062,head:.094,armUR:-.16,armLR:-.21,armLL:.48,handL:-.15}],
 [.36,{x:.067,y:.22,armUR:-.28,armLR:-.36,armLL:.22,legLL:.28,legUR:-.12,skirt:.15,glow:.47}],
 [.52,{x:.115,y:.31,head:.14,armUR:-.31,armLR:-.4,armUL:.14,armLL:.31,legLL:.24,legUR:-.18,skirt:.08}],
 [.67,{x:.13,y:.27,head:.04,armUR:-.22,armLR:-.32,armLL:.47,handL:.24,legLL:.35,legUR:-.18,skirt:-.06}],
 [.79,{x:.17,y:.13,head:-.15,armLL:-.35,handL:-.28,armUR:.06,legLL:.16,skirt:-.19,glow:1}],
 [.88,{x:.082,y:.063,head:-.1,armLL:-.18,armUR:.042,skirt:-.08}],
 [.97,{y:.077,head:.06,armLL:.11}]
]);
motion('jp:release',.57,[[.27,{armLL:.27,handL:.33,y:.12,head:.08}],[.54,{armLL:-.31,handL:-.38,y:.054,head:-.085,glow:.65}],[.8,{y:.082,armLL:-.09}]]);
register('jupiter',3,.78,{
  jpS1(c){
    stagePlay(c,'jp:staff');
    cue(c,.25,()=>{
      const hand=cfHand(c,'R'), floor=point(c,0);
      if(!hand||!floor)return;
      const p=new THREE.Vector3(hand.x,.06,floor.z+.21);
      const target=point(T(),0);
      if(target)for(const side of [-1,1]){
        const roots=Array.from({length:18},(_,i)=>{
          const q=p.clone().lerp(target,i/17);
          q.y=.092+.08*Math.sin(i*.91);q.z+=side*.31*Math.sin(i*.64);return q;
        });
        path(roots,side>0?moss:gold,.031,.51,.54);
      }
      hoop(p,gold,.73,.37,true); glow(at(p,0,.06),gold,.76,.29);
    });
  },
  jpS2(c){
    stagePlay(c,'jp:spore');
    const target=point(T(),.6);
    if(!target)return;
    cue(c,.26,()=>{
      const hand=cfHand(c,'L');
      if(!hand)return;
      for(let i=0;i<5;i++)sprite(spore,at(hand,0,.12,.21),.47-i*.055,.39,(k,m)=>{
        const t=ease((k-i*.06)*1.14);
        m.position.lerp(target,t);
        m.position.y+=Math.sin(t*Math.PI)*(.39+i*.21);
        m.position.z+=Math.sin(t*tau+i)*.37;
        m.position.z+=.34;
      });
    });
  },
  jpUlt:invocation
},(c,t,opt,hurt,a,p)=>{
  if(opt.skey==='jpS1'){
    const floor=point(t,0);
    if(!floor)return false;
    for(let i=0;i<4;i++)root(floor,i%2?1:-1,i);
    hoop(at(floor,0,.05,.3),'#b98e57',.85,.38,true);
    if(t.alive&&rotN(t)>0){
      for(const side of [-1,1])sprite(vapor,at(p,side*.45,.09,.58),1.25,.37,(k,m)=>{
        m.position.x-=side*.45*ease(k); m.scale.setScalar(1.25-.98*ease(k)); m.material.rotation=side*k*1.7;
      });
      cue(c,.18,()=>{
        for(let i=0;i<3;i++)sprite(bark,at(p,(i-1)*.31,i===1?.2:-.12,.71),.49,.38,(k,m)=>{
          m.scale.setScalar(.49*(.3+.7*ease(k*5))); m.material.rotation=(i-1)*.54;
        });
      });
    }
  }else if(opt.skey==='jpS2'){
    const floor=point(t,0);
    if(!floor)return false;
    for(let i=0;i<4;i++)root(floor,i%2?1:-1,i,true);
    glow(at(p,0,.09,.65),moss,1.65,.34);
    scatter(spore,at(p,0,.09,.68),5,.27,.36,.85);
  }else return false;
  hurt();
},{
  rot(c,e,{layers,boost,sing}){
    if(T3.mode!=='battle'||!vfxOn())return;
    const p=point(e,.57);
    if(!p)return;
    p.z+=.63;
    const power=.5*sat(layers/10)+.25*sat(boost/JP_UPMAX)+.25*sat(sing/6);
    const scale=.78+power*(sing?1.5:.69);
    sprite(band,p,scale*1.69,.44,(k,m)=>{
      m.scale.setScalar(scale*(.42+1.46*ease(k))); m.material.rotation=.1+k*.75;
    });
    scatter(bark,p,2+Math.round(power*(sing?7:3)),.23+power*.17,.39,scale,.71);
    scatter(spore,p,2+Math.round(power*(sing?7:3)),.25+power*.2,.46,scale*1.29,.45);
    if(sing){
      const actor=actorOf(c);
      if(actor?.jpSky)actor.jpSky.material.uniforms.pulse.value=1;
      if(actor?.anim&&!actor.anim.act&&cfOnce('jpRelease',380/timeScale()))stagePlay(c,'jp:release');
      const floor=point(e,0);
      for(let i=0;i<Math.min(6,2+sing);i++){
        const angle=tau*i/Math.min(6,2+sing);
        root(floor,i%2?1:-1,i%4,true);
        sprite(spore,p,.33,.47,(k,m)=>{
          const radius=(1-k)**2*scale;
          m.position.x+=Math.cos(angle+k*5)*radius;
          m.position.y+=Math.sin(angle+k*5)*radius*.78;
        });
      }
      cue(c,.22,()=>{
        glow(p,gold,scale*1.45,.32);
        hoop(floor,moss,scale,.44,true);
        if(cfOnce('jpBloom',190/timeScale()))threeShake(.1+.03*sing);
      });
    }
  },
  frame(actor,c,dt){
    // 握杖手和長杖共用圖層。杖頭與杖尾只跟隨手掌，避免屈肘折彎杖身。
    const rig=actor.rig;
    if(actor.rk==='jupiter'&&!rig.staffBound&&rig.layers.includes('armR')){
      const arm=rig.meshes[rig.meshes.length-1];
      const {uv,skinIndex,skinWeight}=arm.geometry.attributes;
      const palm=arm.skeleton.bones.indexOf(rig.bones.handR);
      for(let i=0;i<uv.count;i++){
        const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
        if(y>410&&y<680&&x>212)continue;
        skinIndex.setXYZW(i,palm,0,0,0);
        skinWeight.setXYZW(i,1,0,0,0);
      }
      skinIndex.needsUpdate=skinWeight.needsUpdate=true;
      rig.staffBound=true;
    }
    if(actor.rk==='jupiter'&&actor.anim.act?.kind.startsWith('jp:')){
      const {armUR,armLR,handR}=rig.bones;
      handR.rotation.z-=.87*(armUR.rotation.z+armLR.rotation.z);
    }
    realm(actor,jpOn()||c,dt);
  }
});
})();

