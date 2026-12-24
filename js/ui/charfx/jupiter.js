'use strict';
(()=>{
if(typeof THREE==='undefined') return;
const {tau,sat,at,point,cue,sprite,mesh,path,hoop,glow,texture,scatter,motion,register}=Choreo;
const moss='#b9df67', gold='#ffd398', wood='#684730';
const ease=k=>1-(1-sat(k))**3;

const planet=cfTex('jpPlanet',512,512,g=>{
  const r=236;
  g.translate(256,256);
  g.beginPath(); g.arc(0,0,r,0,tau); g.clip();
  g.fillStyle='#d2a376'; g.fillRect(-r,-r,r*2,r*2);
  const bands=['#eace9f','#f6dfb3','#b16848','#834537','#d9905a','#f3c991','#a9654f'];
  for(let i=0;i<178;i++){
    const y=i*2.75-r, x=Math.sqrt(Math.max(0,r*r-y*y));
    g.strokeStyle=bands[Math.floor(i/7+Math.sin(i*.32)*1.3+14)%bands.length];
    g.globalAlpha=.24+(i%5)*.12; g.lineWidth=3+i%9;
    g.beginPath(); g.moveTo(-x-13,y-4);
    g.bezierCurveTo(-x*.48,y+26*Math.sin(i*.16),x*.47,y-19*Math.cos(i*.21),x+13,y+5);
    g.stroke();
  }
  g.globalAlpha=1;
  const storm=g.createRadialGradient(83,48,2,79,52,52);
  storm.addColorStop(0,'#f5b17c'); storm.addColorStop(.45,'#c56243'); storm.addColorStop(1,'#a4564400');
  g.save(); g.translate(79,52); g.rotate(-.13); g.scale(1,.52); g.translate(-79,-52);
  g.fillStyle=storm; g.fillRect(24,-3,110,110);
  for(let i=0;i<7;i++){
    g.strokeStyle=i%2?'#e3a5788a':'#8b493c8c'; g.lineWidth=2;
    g.beginPath(); g.ellipse(79,52,11+i*5,8+i*4,.11,i*.7,i*.7+4.8); g.stroke();
  }
  g.restore();
  const shade=g.createRadialGradient(-96,-102,28,43,46,279);
  shade.addColorStop(0,'#fff2ce38'); shade.addColorStop(.38,'#f6d39f00');
  shade.addColorStop(.72,'#44213d69'); shade.addColorStop(.93,'#140f2eee'); shade.addColorStop(1,'#090a1b');
  g.fillStyle=shade; g.fillRect(-r,-r,r*2,r*2);
  g.strokeStyle='#ffdcaf95'; g.lineWidth=2;
  g.beginPath(); g.arc(0,0,r-1,3.09,5.06); g.stroke();
});

const reflection=cfTex('jpReflection',512,256,g=>{
  for(let y=0;y<256;y+=3){
    const dx=Math.sin(y*.37)*10+Math.cos(y*.13)*8;
    g.globalAlpha=(1-y/256)*(.52+(y%7)*.077);
    g.drawImage(planet.image,0,487-y*1.89,512,5,dx,y,512,2);
  }
});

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

function orbitArc(p,r,life,back,rise){
  const tube=new THREE.TorusGeometry(r,back?.021:.026,5,78,Math.PI);
  if(back)tube.rotateZ(Math.PI);
  mesh(tube,back?'#be875d':'#ffcf87',life,(k,m)=>{
    m.position.copy(p); m.position.y+=rise(k);
    m.rotation.set(-1.22,0,-.15,'ZYX');
    m.scale.setScalar(.01+.99*ease((k-.15)*4));
    m.material.opacity*=sat((k-.15)*6);
  },back?-17:-15,back?.55:.93);
}

function invocation(c){
  if(!point(c))return;
  stagePlay(c,'jp:chant');
  const p=new THREE.Vector3(.15,0,-4.7), life=2.64;
  const size=T3.mobile?.79:.92, radius=2.75*size, summit=3.24*size+.21;
  const rise=k=>.45+(summit-.45)*ease(k*2.65);
  cfSky('#080e20',life,.96);
  const backdrop=mesh(new THREE.PlaneGeometry(21,11.2),'#fff',life,(k,m)=>{
    m.position.set(0,2.13,-5.03);
    m.material.opacity*=.98;
  },-19);
  backdrop.material.map=marsh;
  const water=mesh(new THREE.PlaneGeometry(5.5,5.2),'#fff',life,(k,m)=>{
    m.position.set(p.x+Math.sin(k*32)*.054,.034,-1.8);
    m.rotation.x=-Math.PI/2; m.material.opacity*=.84*ease(k*2.7);
  },35);
  water.material.map=reflection;
  const orb=mesh(new THREE.PlaneGeometry(radius*2,radius*2),'#fff',life,(k,m)=>{
    m.position.copy(p); m.position.y+=rise(k);
    m.material.opacity*=ease(k*4);
    // Clip the rising globe at the waterline using the plane's visible UV range.
    const threshold=sat((radius-m.position.y+.62)/(radius*2));
    const uv=m.geometry.attributes.uv, pos=m.geometry.attributes.position;
    for(let i=2;i<4;i++){
      uv.setY(i,threshold); pos.setY(i,-radius+radius*2*threshold);
    }
    uv.needsUpdate=true; pos.needsUpdate=true;
  },-16);
  orb.material.map=planet;
  for(const r of [3.12,3.31,3.48]){
    orbitArc(p,r*size,life,true,rise); orbitArc(p,r*size,life,false,rise);
  }
  for(let i=0;i<9;i++){
    const a=.08+i*Math.PI/8;
    cue(c,.68+i*.103,()=>sprite(rune,at(p,3.25*size*Math.cos(a),summit+size*(1.07*Math.sin(a)-.48*Math.cos(a)),.36),.53,
      1.42-i*.093,(k,m)=>{m.scale.setScalar(.53*(.6+.4*ease(k*5)));},1,-14));
  }
  for(let i=0;i<(T3.mobile?18:32);i++){
    const x=(i*1.361)%13-6.5, z=(i*1.7)%5-3.8;
    sprite(spore,new THREE.Vector3(x,.08+i%4*.2,z),.14+i%5*.048,life-.13,(k,m)=>{
      m.position.y+=k*(1.4+i%7*.63); m.position.x+=Math.sin(i+k*5)*.28;
      m.material.opacity*=.48+.46*Math.sin(k*16+i)**2;
    },1,z<-.6?-13:5150);
  }
  cue(c,1.83,()=>{
    const chest=point(c,.66);
    if(!chest)return;
    for(let i=0;i<9;i++){
      const a=i*tau/9, from=at(p,3.1*size*Math.cos(a),summit+1.1*size*Math.sin(a),.5);
      sprite(spore,from,.39,.45,(k,m)=>{
        m.position.lerp(chest,ease(k)); m.position.y+=Math.sin(k*Math.PI)*.46;
      });
    }
    cue(c,.32,()=>{
      const center=at(chest,0,0,.34);
      glow(center,gold,2.38,.43); hoop(center,gold,.73,.39);
    });
  });
}

motion('jp:staff',.74,[[.18,{armUR:-.21,armLR:-.23,y:.05}],[.4,{armUR:.1,armLR:.09,sy:.97,head:.055}],[.66,{glow:.29}]]);
motion('jp:spore',.73,[[.2,{armUL:.13,armLL:-.18,head:-.04}],[.39,{armUL:.48,armLL:.12,spine:-.055}],[.64,{armUL:.20,glow:.3}]]);
motion('jp:chant',2.62,[[.16,{sy:.97,head:-.065}],[.38,{armUR:-.53,armLR:-.65,armUL:.13,y:.08,head:.1,glow:.52}],
  [.69,{armUR:-.51,armLR:-.62,armUL:.2,y:.07,head:.1,glow:.63}],[.87,{armUR:-.14,armLR:-.11,glow:.75}]]);

register('jupiter',2.13,.53,{
  jpS1(c){
    stagePlay(c,'jp:staff');
    cue(c,.25,()=>{
      const hand=cfHand(c,'R'), floor=point(c,0);
      if(!hand||!floor)return;
      const p=new THREE.Vector3(hand.x,.06,floor.z+.21);
      hoop(p,gold,.73,.37,true); glow(at(p,0,.06),gold,.76,.29);
    });
  },
  jpS2(c){
    stagePlay(c,'jp:spore');
    const target=point(T(),.6);
    if(!target)return;
    cue(c,.14,()=>{
      const hand=cfHand(c,'L');
      if(!hand)return;
      for(let i=0;i<5;i++)sprite(spore,at(hand,0,.12,.21),.47-i*.055,.22,(k,m)=>{
        const t=ease((k-i*.06)*1.14);
        m.position.lerp(target,t);
        m.position.y+=Math.sin(t*Math.PI)*(.3+i*.08);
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
    const power=.5*sat(layers/10)+.25*sat(boost/5)+.25*sat(sing/6);
    const scale=.78+power*(sing?1.5:.69);
    sprite(band,p,scale*1.69,.44,(k,m)=>{
      m.scale.setScalar(scale*(.42+1.46*ease(k))); m.material.rotation=.1+k*.75;
    });
    scatter(bark,p,2+Math.round(power*(sing?7:3)),.23+power*.17,.39,scale,.71);
    scatter(spore,p,2+Math.round(power*(sing?7:3)),.25+power*.2,.46,scale*1.29,.45);
    if(sing)glow(p,gold,scale*1.45,.32);
  },
  frame(actor,c,dt){
    const active=c.jpN>0&&c.alive&&vfxOn();
    if(!actor.jpAura){
      if(!active)return;
      const orb=new THREE.Sprite(new THREE.SpriteMaterial({map:planet,transparent:true,depthWrite:false,opacity:0}));
      const ring=new THREE.Sprite(new THREE.SpriteMaterial({map:band,transparent:true,depthWrite:false,opacity:0}));
      orb.scale.setScalar(.48); ring.scale.setScalar(.81);
      orb.renderOrder=260; ring.renderOrder=261; actor.extra.add(orb,ring);
      actor.jpAura={orb,ring,opacity:0};
    }
    const aura=actor.jpAura;
    aura.opacity+=((active?.60:0)-aura.opacity)*Math.min(1,dt*6);
    if(aura.opacity<.01&&!active){aura.orb.visible=aura.ring.visible=false;return;}
    aura.orb.visible=aura.ring.visible=true;
    aura.orb.position.set(-.43,actor.scale*.77+.055*Math.sin(T3.t*2.4),-.2);
    aura.ring.position.copy(aura.orb.position);
    aura.orb.material.opacity=aura.opacity; aura.ring.material.opacity=aura.opacity*.9;
  }
});
})();
