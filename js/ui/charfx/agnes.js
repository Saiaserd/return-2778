'use strict';
(()=>{
if(typeof THREE==='undefined')return;
const {tau,sat,at,point,team,foes,cue,sprite,mesh,path,hoop,glow,texture,motion,register}=Choreo;
const gold='#ffc16b', ivory='#fff3cc', ice='#93c5ed';

const lantern=texture('agnesLantern',g=>{
  const halo=g.createRadialGradient(0,0,8,0,0,116);
  halo.addColorStop(0,'#fff1b9');halo.addColorStop(.34,'#ffad526e');halo.addColorStop(1,'#ff8a2900');
  g.fillStyle=halo;g.fillRect(-128,-128,256,256);
  const glass=g.createLinearGradient(-47,0,47,0);
  glass.addColorStop(0,'#a04822');glass.addColorStop(.42,'#ffffd4');glass.addColorStop(1,'#c36229');
  g.fillStyle=glass;g.strokeStyle='#ffda87';g.lineWidth=5;
  g.beginPath();g.moveTo(-56,-43);g.lineTo(0,-63);g.lineTo(56,-43);g.lineTo(38,45);g.lineTo(-38,45);g.closePath();g.fill();g.stroke();
  g.strokeStyle='#915220';g.lineWidth=7;
  g.beginPath();g.arc(0,-63,13,Math.PI,0);g.moveTo(-52,-39);g.lineTo(52,-39);g.moveTo(-39,42);g.lineTo(39,42);g.stroke();
  g.fillStyle='#fff9d7';g.beginPath();g.moveTo(-12,25);g.quadraticCurveTo(-18,-5,17,-28);
  g.quadraticCurveTo(21,7,-12,25);g.fill();
});

function plume(key,shade,light){
  return texture(key,g=>{
    const color=g.createLinearGradient(0,-85,0,63);
    color.addColorStop(0,light);color.addColorStop(.62,shade);color.addColorStop(1,'#fffbde');
    g.fillStyle=color;g.shadowColor=shade;g.shadowBlur=13;
    g.beginPath();g.moveTo(-104,49);g.quadraticCurveTo(-70,12,-54,9);
    g.bezierCurveTo(-62,-42,38,-77,105,-58);
    g.bezierCurveTo(84,-10,-4,63,-61,25);g.closePath();g.fill();
    g.shadowBlur=0;g.strokeStyle='#fff8dc';g.lineWidth=3;
    g.beginPath();g.moveTo(-106,52);g.quadraticCurveTo(-15,-8,91,-52);g.stroke();
    g.lineWidth=1.2;
    for(let i=0;i<15;i++){
      const x=-64+i*9,y=22-i*4.5,w=Math.sin(Math.PI*(i+1)/17);
      g.beginPath();g.moveTo(x+12,y);g.lineTo(x-6,y-w*40);g.moveTo(x+12,y);g.lineTo(x+1,y+w*33);g.stroke();
    }
  });
}
const feather=plume('agnesFeather','#ffc063','#fff8db');
const white=plume('agnesWhite','#c0dff7','#fffefa');

const water=texture('agnesWater',g=>{
  const band=g.createLinearGradient(-128,0,128,0);
  band.addColorStop(0,'#8eb5ef00');band.addColorStop(.27,'#93b9ed59');
  band.addColorStop(.5,'#fff3afc0');band.addColorStop(.73,'#f9984d69');band.addColorStop(1,'#ffc87800');
  g.fillStyle=band;g.fillRect(-128,-128,256,256);g.strokeStyle=band;
  for(let i=0;i<22;i++){
    const y=-125+i*12,span=25+i%4*17;
    g.lineWidth=i%4===0?3:1;
    g.beginPath();g.moveTo(-span,y);g.quadraticCurveTo(0,y+16,span,y-2);g.stroke();
  }
});
const hangingLamp=new THREE.SpriteMaterial({map:lantern,transparent:true,depthWrite:false});
const incoming=new WeakSet();

T3.hooks.push(()=>{
  if(T3.mode!=='battle')return;
  T3.actors.forEach(actor=>{
    const unit=actor.unit;
    const active=unit?.isAlly&&unit.alive&&hasBuff(unit,'agLamp')&&!incoming.has(unit);
    if(!actor.agnesLamp&&active){
      const lamp=new THREE.Sprite(hangingLamp);
      lamp.scale.setScalar(.37);lamp.renderOrder=5500;actor.group.add(lamp);actor.agnesLamp=lamp;
    }
    if(actor.agnesLamp){
      actor.agnesLamp.visible=!!active;
      actor.agnesLamp.position.set(.23,(actor.rig?.headY??.85)*.59+.025*Math.sin(T3.t*4),.16);
    }
  });
});

const birdBody=texture('agnesEgretBody',g=>{
  const dye=g.createLinearGradient(0,-56,0,86);
  dye.addColorStop(0,'#fffff5');dye.addColorStop(.36,'#fff0b3');dye.addColorStop(1,'#ff9b5388');
  g.fillStyle=dye;g.shadowColor=gold;g.shadowBlur=17;
  g.beginPath();g.moveTo(-116,75);g.lineTo(-55,36);
  g.bezierCurveTo(-29,-3,12,3,23,-16);g.bezierCurveTo(34,-33,14,-30,23,-45);
  g.quadraticCurveTo(34,-66,57,-49);g.lineTo(115,-43);g.lineTo(59,-36);
  g.quadraticCurveTo(48,-33,49,-18);g.bezierCurveTo(55,20,16,52,-19,56);g.closePath();g.fill();
  g.shadowBlur=0;g.fillStyle='#9b541f';g.beginPath();g.arc(48,-46,3,0,tau);g.fill();
});

function lampSource(c){
  const hand=cfHand(c,'L');
  return hand&&at(hand,0,-.32,.18);
}
function ripples(p,life=.7){
  hoop(p,gold,1.05,life,true);
  hoop(at(p,0,.015,0),ice,1.48,life,true);
}
function floorLight(a,b,width,life){
  const length=Math.hypot(b.x-a.x,b.z-a.z);
  const light=mesh(new THREE.PlaneGeometry(width,Math.max(.4,length)),0xffffff,life,(k,m)=>{
    const extent=.08+.92*sat(k*3);
    m.position.lerpVectors(a,b,extent*.5);m.position.y=.05;
    m.rotation.set(-Math.PI/2,0,Math.atan2(b.x-a.x,b.z-a.z));
    m.scale.set(1,extent,1);
  },5100,.82);
  light.material.map=water;
}

function lakeLanterns(center){
  const count=T3.mobile?104:132, positions=new Float32Array(count*3);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const lights=new THREE.Points(geometry,new THREE.PointsMaterial({
    map:lantern,color:'#ffeecc',size:.74,transparent:true,depthWrite:false,fog:false
  }));
  lights.frustumCulled=false;
  const origins=Array.from({length:count},(_,i)=>({
    x:center.x+((i%22)-10.5)*.72+.12*Math.sin(i*81),
    z:center.z+Math.floor(i/22)*.69-2.9+.22*Math.cos(i*71),
    lift:.22+(i*17%19)*.044,
    delay:(i*13%23)*.013
  }));
  const tick=k=>{
    lights.material.opacity=Math.min(1,k*7,(1-k)*5)*.89;
    origins.forEach(({x,z,lift,delay},i)=>{
      const up=sat((k-delay)*2.6);
      geometry.attributes.position.setXYZ(i,x+.13*up*Math.sin(i+3*k),up*lift-.08,z);
    });
    geometry.attributes.position.needsUpdate=true;
  };
  tick(0);cfFx(lights,2.58,tick,5120);
  for(let i=0;i<8;i++){
    const p=at(center,(i-3.5)*1.34,.03,1.53+.31*Math.sin(i*2.4));
    sprite(lantern,p,.61,2.46,(k,m)=>{
      const rise=sat(k*4-i*.09);
      m.position.y+=rise*(.31+(i%3)*.16);
      m.position.x+=.08*Math.sin(k*tau+i);
    },1,5130);
    const reflection=mesh(new THREE.PlaneGeometry(.65,1.12),gold,2.46,(k,m)=>{
      m.position.copy(p);m.rotation.x=-Math.PI/2;
      m.material.opacity*=sat(k*4-i*.09)*(.72+.22*Math.sin(12*k+i));
    },5125,.59);
    reflection.material.map=water;
  }
}

function lightEgret(origin){
  const life=1.36, bird=new THREE.Group(), wings=[];
  const make=(tex,w,h)=>{
    const material=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,depthWrite:false,fog:false});
    return new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  };
  const body=make(birdBody,5.3,3.2);body.renderOrder=5573;bird.add(body);
  for(const side of [-1,1]){
    const wing=new THREE.Group();wing.position.set(-.32,-.16,side*.12);bird.add(wing);wings.push(wing);
    const shoulder=make(white,1.77,1.41);
    shoulder.rotation.z=1.52;shoulder.position.set(-.19,.15,side*.13);
    shoulder.renderOrder=5572;wing.add(shoulder);
    for(let i=0;i<8;i++){
      const quill=make(i>4?feather:white,2.9-i*.14,1.04-i*.048);
      quill.position.set(-.43-i*.15,.33+i*.137,side*(.22+i*.19));
      quill.rotation.set(side*.17,side*(.24+i*.08),.1+i*.12);
      quill.renderOrder=5570+(side===1?2:0);
      wing.add(quill);
    }
  }
  const tick=k=>{
    bird.position.copy(origin);bird.position.x+=9.5*k;
    bird.position.y+=1.26*Math.sin(k*Math.PI*.8);bird.position.z-=.95*k;
    bird.rotation.set(.09*Math.sin(k*tau),-.3,.17-.24*k);
    bird.scale.setScalar(.22+.69*sat(k*3.3));
    wings.forEach((wing,i)=>{
      const side=i===0?-1:1;
      wing.rotation.x=side*(.34+.61*Math.sin(k*tau*1.8));
      wing.rotation.y=side*.34;
    });
    bird.traverse(o=>{if(o.material)o.material.opacity=Math.min(1,k*8,(1-k)*5);});
  };
  tick(0);cfFx(bird,life,tick,5571);
  for(let i=0;i<14;i++){
    const p=at(origin,i*.58,.68+.79*Math.sin(i*.15),.34);
    const delay=i*.028;
    sprite(i%3===0?feather:white,p,.72,life,(k,m)=>{
      const t=sat((k-delay)*1.45);
      m.visible=k>=delay;m.position.x-=t*.9;m.position.y-=t*1.45;
      m.material.rotation=.4+t*2+i;
    });
  }
}

motion('ag:light',.9,[[.17,{armUL:.12,armLL:-.21,head:.04}],[.38,{armUL:-.12,armLL:.26,glow:.72}],[.72,{armLL:.08}]]);
motion('ag:path',.91,[[.17,{armUL:.13,armLL:-.15,x:-.08}],[.38,{armUL:-.24,armLL:.25,x:.16,glow:.65}],[.7,{skirt:.08}]]);
motion('ag:return',2.6,[[.17,{head:.07,armLL:.14}],[.44,{armUL:-.18,armLL:.28,armUR:.1}],[.63,{y:.16,glow:1,armUL:-.24,skirt:.14}],[.85,{head:-.12,armLL:.15}]]);

register('agnes',1.89,.75,{
  agS1(c){
    stagePlay(c,'ag:light');
    const selected=state.execQueue?.[state.execIdx]?.ally;
    const target=(selected?.alive?selected:null)||egOn()||
      aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
    if(!hasBuff(target,'agLamp')){
      incoming.add(target);
      vfxLater(600,()=>incoming.delete(target));
    }
    cue(c,.21,()=>{
      const start=lampSource(c),end=point(target,.59),foot=point(target,0);
      if(!start||!end||!foot)return;
      end.x+=.43;end.z+=.3;
      glow(start,gold,1.18,.47);
      sprite(lantern,start,.91,.53,(k,m)=>{
        m.position.lerp(end,sat(k*1.48));m.position.y+=.62*Math.sin(Math.PI*sat(k*1.48));
        m.material.rotation=.43*Math.sin(k*tau)*(1-k);
      });
      cue(c,.24,()=>{
        floorLight(at(point(c,0),0,0,.14),foot,1.08,.54);
        ripples(at(foot,0,.06,.23));glow(end,gold,1.3,.48);
      });
    });
  },
  agS2(c){
    stagePlay(c,'ag:path');
    const origin=point(c,0);
    if(!origin)return;
    cue(c,.13,()=>{
      const source=lampSource(c);
      if(source)glow(source,gold,1.56,.55);
      foes(foot=>{
        const start=at(origin,0,.055,.12),end=at(foot,0,.055,.16);
        floorLight(start,end,1.22,.71);
        for(const side of [-1,1]){
          path([at(start,0,.015,side*.17),at(start.clone().lerp(end,.45),0,.06,side*.62),
            at(end,0,.03,side*.27)],side===1?gold:ice,.024,.65,.25);
        }
        cue(c,.15,()=>{
          ripples(end,.59);
          glow(at(end,0,.26,.12),gold,1.68,.43);
        });
      },0);
    });
  },
  agUlt(c){
    stagePlay(c,'ag:return');
    const origin=point(c,0);
    if(!origin)return;
    cfSky('#101d37',2.64,.94);
    lakeLanterns(origin.clone().multiplyScalar(.31));
    ripples(at(origin,0,.045,.16),1.26);
    cue(c,.43,()=>{
      for(let i=0;i<(T3.mobile?32:48);i++){
        const angle=i*2.39996,r=2+(i%7)*.66,delay=(i%9)*.021;
        const p=at(origin,Math.cos(angle)*r,.32+(i%8)*.38,Math.sin(angle)*r*.61);
        sprite(white,p,.47+(i%4)*.11,.94,(k,m)=>{
          const t=sat((k-delay)*1.27),hand=lampSource(c);
          if(hand)m.position.lerp(hand,t*t);
          m.position.y+=Math.sin(t*Math.PI)*.79;
          m.material.rotation=angle+t*2.3;
        });
      }
    });
    cue(c,1.24,()=>{
      const p=lampSource(c)||at(origin,0,1.2,0);
      glow(p,gold,3.48,.61);glow(p,ivory,1.62,.72);
      lightEgret(at(p,-2.3,.4,.46));
      team(foot=>ripples(at(foot,0,.045,.12),1.03),0);
    });
  }
},(c,t,opt,hurt)=>{
  if(opt.skey!=='agS2')return false;
  hurt();
},{
  remnant(ag,eg,targets){
    const start=lampSource(ag),relay=point(eg,.67);
    const ends=targets.map(t=>point(t,.53)).filter(Boolean).sort((a,b)=>a.x-b.x);
    if(!start||!relay||!ends.length)return;
    const far=at(ends[ends.length-1],1.15,.03,.37);
    const near=at(ends[0],0,.02,.32);
    const chain=new THREE.CatmullRomCurve3([start,at(relay,0,.18,.48),near,far]);
    glow(start,gold,1.15,.22);
    for(let i=0;i<4;i++){
      sprite(feather,start,1.76-i*.26,.56-i*.012,(k,m)=>{
        const s=sat(k-i*.038);chain.getPoint(s,m.position);
        const tangent=chain.getTangent(s);
        m.material.rotation=Math.atan2(tangent.y,tangent.x)+.52;
        m.material.opacity*=1-i*.2;
      });
    }
    ends.forEach((p,i)=>cue(ag,.31+i*.1/Math.max(1,ends.length-1),()=>{
      glow(at(p,0,0,.42),gold,1.29,.17);
    }));
  }
});
})();
