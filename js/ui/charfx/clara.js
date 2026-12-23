'use strict';
(()=>{
if(typeof THREE==='undefined') return;
const {tau,sat,at,point,team,foes,cue,sprite,mesh,beam,hoop,glow,texture,scatter,motion,register}=Choreo;
const gold='#ffcf79', ivory='#fff2d7', water='#8beaff', deep='#257db1';

const note=texture('clNote',g=>{
  g.shadowColor='#e9a236'; g.shadowBlur=20;
  g.fillStyle=gold; g.strokeStyle=ivory; g.lineWidth=3;
  const shape=new Path2D('M-18 38V-63Q2 -60 30 -77V12C30 45 -15 51 -14 26Q-10 9 21 13V-42L-9 -34V38C-9 64 -56 76 -58 53Q-57 31 -18 38Z');
  g.fill(shape); g.stroke(shape);
});

const staff=texture('clStaff',g=>{
  const ink=g.createLinearGradient(-120,0,120,0);
  ink.addColorStop(0,'#7ccfff00'); ink.addColorStop(.23,water);
  ink.addColorStop(.74,ivory); ink.addColorStop(1,'#ffda8e00');
  g.strokeStyle=ink; g.lineWidth=2.4; g.shadowColor=water; g.shadowBlur=9;
  for(let j=-2;j<=2;j++){
    const y=j*11;
    g.beginPath(); g.moveTo(-124,y+18); g.bezierCurveTo(-45,y+58,20,y-65,124,y-22); g.stroke();
  }
});

const spotlight=texture('clSpotlight',g=>{
  const tint=g.createLinearGradient(0,-112,0,122);
  tint.addColorStop(0,'#fff4d6d0'); tint.addColorStop(.43,'#ffce7470'); tint.addColorStop(1,'#ffda8900');
  g.fillStyle=tint;
  g.fill(new Path2D('M-6 -117H6L92 110Q0 143 -92 110Z'));
});

const moon=texture('clMoon',g=>{
  const halo=g.createRadialGradient(0,0,14,0,0,118);
  halo.addColorStop(0,'#d5eaffbe'); halo.addColorStop(.54,'#5c9cf056'); halo.addColorStop(1,'#5c9cf000');
  g.fillStyle=halo; g.fillRect(-128,-128,256,256);
  g.fillStyle='#e9f6ff'; g.beginPath(); g.arc(0,0,34,0,tau); g.fill();
});

const sea=cfTex('clNightSea',512,128,(g,w,h)=>{
  const fill=g.createLinearGradient(0,0,0,h);
  fill.addColorStop(0,'#142e5a00'); fill.addColorStop(.16,'#226791'); fill.addColorStop(.54,'#132f53'); fill.addColorStop(1,'#08132800');
  g.fillStyle=fill; g.fillRect(0,0,w,h);
  for(let i=0;i<68;i++){
    const x=(i*151)%w, y=18+(i*47)%99, width=9+i%8*6;
    const sheen=g.createLinearGradient(x,y,x+width,y);
    sheen.addColorStop(0,'#7cd0ff00'); sheen.addColorStop(.5,i%4?'#7cd0ff65':'#d1edffa0'); sheen.addColorStop(1,'#7cd0ff00');
    g.fillStyle=sheen; g.fillRect(x,y,width,1+i%3);
  }
  // 左右淡出，寬螢幕才不會露出硬邊
  const side=g.createLinearGradient(0,0,w,0); [[0,0],[.12,1],[.88,1],[1,0]].forEach(([p,a])=>side.addColorStop(p,`rgba(0,0,0,${a})`));
  g.globalCompositeOperation='destination-in'; g.fillStyle=side; g.fillRect(0,0,w,h); g.globalCompositeOperation='source-over';
});

const clock=texture('clClock',g=>{
  const face=g.createRadialGradient(-27,-35,10,0,0,102);
  face.addColorStop(0,'#446288'); face.addColorStop(1,'#101937');
  g.beginPath(); g.arc(0,0,101,0,tau); g.fillStyle=face; g.fill();
  g.strokeStyle='#d9ae64'; g.lineWidth=7; g.stroke();
  g.lineWidth=2; g.beginPath(); g.arc(0,0,87,0,tau); g.stroke();
  for(let i=0;i<12;i++){
    g.rotate(tau/12);
    g.fillStyle=i%3?gold:ivory; g.fillRect(-2,-82,4,i%3?9:16);
  }
  g.lineWidth=6; g.strokeStyle=ivory;
  g.stroke(new Path2D('M-41 25L0 0L25 -56'));
  g.beginPath(); g.arc(0,0,7,0,tau); g.fill();
});

const crest=cfTex('clWaveCrest',384,256,g=>{
  const lip=new Path2D('M0 253C70 240 100 152 158 88C208 30 289 8 345 55C374 81 379 119 338 130C353 98 321 81 283 105C231 138 258 212 353 253Z');
  const fill=g.createLinearGradient(115,255,280,28);
  fill.addColorStop(0,'#081d4d00'); fill.addColorStop(.35,'#1457a8'); fill.addColorStop(.76,'#55d7f1'); fill.addColorStop(1,'#f0ffff');
  g.fillStyle=fill; g.fill(lip);
  g.save(); g.clip(lip);
  for(let i=0;i<12;i++){
    g.strokeStyle=i%2?'#e7ffff75':'#3278c689'; g.lineWidth=2+i%4;
    g.beginPath(); g.moveTo(8+i*14,259); g.bezierCurveTo(94+i*9,240,126+i*7,91,253+i*8,53+i*3); g.stroke();
  }
  g.restore();
  g.strokeStyle='#d9fbff'; g.shadowColor='#7deaff'; g.shadowBlur=13; g.lineWidth=6;
  g.stroke(new Path2D('M67 214C115 154 151 75 220 50C291 24 366 49 361 106'));
  g.fillStyle='#efffff';
  for(const [x,y,r] of [[341,37,4],[355,49,6],[372,77,4],[373,117,5],[329,125,4],[284,23,4],[263,26,2]]){
    g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
  }
});

const bronze=new THREE.MeshPhongMaterial({color:'#d58c3c',emissive:'#4e2d13',specular:'#ffe3a1',shininess:70});
const trim=new THREE.MeshPhongMaterial({color:'#e6bd74',emissive:'#634117',shininess:85});
const stone=new THREE.MeshPhongMaterial({color:'#354373',emissive:'#111b30',flatShading:true});
const roof=new THREE.MeshPhongMaterial({color:'#2f718d',emissive:'#10263e',flatShading:true});
const masonry=new THREE.MeshPhongMaterial({color:'#59678a',emissive:'#15243e'});
const clockFace=new THREE.MeshBasicMaterial({map:clock,transparent:true,depthWrite:false,fog:false});
const bellProfile=[[.06,0],[.51,0],[.52,.06],[.42,.15],[.34,.34],[.28,.61],[.20,.77],[.09,.84],[.06,.8],[.15,.72],[.21,.58],[.26,.32],[.32,.12],[.43,.04],[.06,.04]]
  .map(([x,y])=>new THREE.Vector2(x,y-.76));

function part(group,geometry,material,x,y,z){
  const m=new THREE.Mesh(geometry,material);
  m.position.set(x,y,z); group.add(m); return m;
}

function makeBell(parent,x,y,z,size){
  const bell=new THREE.Group();
  bell.position.set(x,y,z); bell.scale.setScalar(size); parent.add(bell);
  part(bell,new THREE.LatheGeometry(bellProfile,30),bronze,0,0,0);
  for(const [r,h] of [[.49,-.69],[.36,-.47],[.22,-.06]]){
    part(bell,new THREE.TorusGeometry(r,.019,5,28),trim,0,h,0).rotation.x=Math.PI/2;
  }
  part(bell,new THREE.SphereGeometry(.095,12,8),trim,0,-.8,0);
  part(bell,new THREE.TorusGeometry(.09,.026,6,14),trim,0,.11,0);
  return bell;
}

function tower(x,life){
  const group=new THREE.Group(), bellY=[3.25,3.95,4.48];
  const bells=bellY.map((y,i)=>makeBell(group,(i-1)*1.06,y,.69,[1.1,.91,.74][i]));
  for(const [width,height,y] of [[3.95,.25,.16],[3.56,.35,.43],[2.66,2.37,1.70],[3.67,.24,2.9],[3.68,.25,4.55]]){
    part(group,new THREE.BoxGeometry(width,height,1.37),stone,0,y,0);
    part(group,new THREE.BoxGeometry(width+.09,.07,1.47),trim,0,y+height/2,.01);
  }
  for(const x of [-1.72,-.56,.56,1.72]){
    part(group,new THREE.CylinderGeometry(.11,.16,1.65,8),stone,x,3.69,.45);
    part(group,new THREE.BoxGeometry(.32,.14,.34),trim,x,4.49,.45);
  }
  for(const x of [-.98,0,.98]){
    part(group,new THREE.BoxGeometry(.13,1.73,.13),trim,x,1.66,.72);
  }
  for(let row=0;row<8;row++){
    const y=.69+row*.25;
    for(const side of [-1,1])part(group,new THREE.BoxGeometry(.94,.037,.048),masonry,side*.81,y,.69);
  }
  for(const x of [-1.31,1.31]){
    part(group,new THREE.BoxGeometry(.16,2.16,.18),masonry,x,1.65,.69);
    part(group,new THREE.BoxGeometry(.23,.14,.21),trim,x,2.69,.69);
  }
  part(group,new THREE.CircleGeometry(.59,36),trim,0,2.02,.771);
  part(group,new THREE.PlaneGeometry(1.4,1.4),clockFace,0,2.02,.786);
  part(group,new THREE.ConeGeometry(2.65,1.43,4),roof,0,5.38,0).rotation.y=Math.PI/4;
  part(group,new THREE.BoxGeometry(3.76,.07,3.76),masonry,0,4.69,0);
  part(group,new THREE.ConeGeometry(.22,.64,6),trim,0,6.37,0);
  group.rotation.y=-.19;
  group.scale.setScalar(.81);
  group.position.set(x,-6.55,-3.6);
  cfFx(group,life,k=>{
    group.position.y=-6.55*(1-sat(k/.25))**3-6.55*sat((k-.83)/.17)**2;
    bells.forEach((bell,i)=>{
      const t=Math.max(0,k*life-(.72+i*.25));
      bell.rotation.z=Math.sin(t*22)*.46*Math.exp(-4*t);
    });
  },-9);
  return bells;
}

function ripple(p,r,life){
  for(let i=0;i<3;i++)mesh(new THREE.TorusGeometry(r,.023-i*.003,6,42),[ivory,water,deep][i],life,(k,m)=>{
    m.position.copy(p); m.position.z-=i*.1;
    m.rotation.y=.33*Math.cos(k*3);
    m.scale.setScalar(.16+.84*(1-(1-k)**3)*(1-i*.17));
  });
}

function chime(frequency,seconds,volume){
  if(!AU.on||AU.ctx?.state!=='running')return;
  const t=AU.ctx.currentTime, life=seconds/timeScale();
  tone(t,frequency,life,volume,'sine',AU.fx);
  tone(t,frequency*2.01,life*.75,volume*.46,'sine',AU.fx);
  tone(t,frequency*2.76,life*.48,volume*.24,'triangle',AU.fx);
}

function surf(a,b,life){
  const direction=Math.sign(b.x-a.x)||1;
  for(let i=0;i<3;i++){
    const wave=mesh(new THREE.PlaneGeometry(1.5,1),'#ffffff',life,(k,m)=>{
      const t=sat(k*1.18-i*.065), h=(1.38+t*1.07)*(1-i*.13);
      m.position.lerpVectors(a,b,t);
      m.position.x-=direction*i*.55;
      m.position.y=h*.47;
      m.position.z+=.36-i*.42;
      m.rotation.y=.17-i*.14;
      m.scale.set(direction*h,h,1);
    },5800-i,.93-i*.12);
    wave.material.map=crest;
  }
}

motion('cl:tune',.67,[[.20,{armUR:-.14,armLR:.18,head:-.05}],[.43,{armUR:.16,armLR:-.16,sy:.98}],[.69,{glow:.29}]]);
motion('cl:arrange',.84,[[.18,{armUR:-.07,armLR:.19}],[.46,{armUR:.15,armLR:-.19,armUL:.12,head:.035}],[.72,{armUL:-.09,glow:.33}]]);
motion('cl:conduct',2.34,[[.22,{armUR:-.13,armLR:.18,y:.06}],[.34,{armUR:.13,armLR:-.16}],[.44,{armUR:-.13,armLR:.13}],[.58,{armUR:.17,armUL:-.14,y:.14,glow:.52}],[.79,{armUR:-.11,armUL:.07,glow:.28}]]);

register('clara',1.72,.64,{
  clS1(c){
    stagePlay(c,'cl:tune');
    const end=point(T());
    if(!end)return;
    cue(c,.12,()=>{
      const hand=cfHand(c,'R');
      if(!hand)return;
      const start=at(hand,.09,.28,.3), finish=at(end,0,.07,.35);
      chime(440,.32,.08);
      glow(start,gold,.88,.24);
      for(let i=0;i<3;i++)mesh(new THREE.TorusGeometry(.22+i*.055,.022,6,36),[ivory,water,deep][i],.2,(k,m)=>{
        m.position.lerpVectors(start,finish,sat(k*1.3-i*.12));
        m.rotation.y=.85;
        m.scale.setScalar(.53+k*.78);
      });
    });
  },
  clS2(c){
    stagePlay(c,'cl:arrange');
    const p=point(c,.91);
    if(!p)return;
    sprite(staff,at(p,.46,.34,.6),1.05,.73,(k,m)=>{
      m.scale.x=.25+2.34*sat(k*2.6); m.material.rotation=.08;
    });
    cue(c,.26,()=>team(q=>{
      const dest=at(q,0,.04,.48);
      for(let i=0;i<3;i++){
        const start=at(p,i*.2,.4,.56), end=at(dest,(i-1)*.34,-.22,.12);
        sprite(note,dest,.31,.53,(k,m)=>{
          m.position.lerpVectors(start,end,sat(k*1.36));
          m.position.y+=Math.sin(k*Math.PI)*.63;
          m.material.rotation=(i-1)*.24;
        });
      }
      cue(c,.21,()=>glow(dest,water,1.04,.3));
    }));
  },
  clUlt(c){
    const targets=[];
    foes(p=>targets.push(p),0);
    const solo=point(T());
    if(!targets.length)return;
    stagePlay(c,'cl:conduct');
    cfSky('#061126',2.32,.98);
    sprite(moon,new THREE.Vector3(-2.9,4.05,-4.75),3.8,2.3,null,1,-18);
    sprite(sea,new THREE.Vector3(.8,.54,-4.45),3,2.32,null,10,-16);
    const bells=tower(.64,2.33);
    for(let i=0;i<3;i++)cue(c,.72+i*.25,()=>{
      const p=bells[i].getWorldPosition(new THREE.Vector3());
      p.y-=.32; p.z+=.57;
      chime([147,196,262][i],.71,.15);
      ripple(p,1.66+i*.14,.52);
      glow(p,gold,1.82,.32);
    });
    cue(c,1.26,()=>targets.forEach(p=>{
      surf(at(p,-3.05,0,-.30),at(p,.85,0,.12),.72);
    }));
    cue(c,1.64,()=>targets.forEach(p=>{
      const hit=at(p,0,1.04,.42);
      ripple(hit,1.42,.46);
      glow(hit,water,1.66,.3);
      scatter(note,hit,3,.25,.48,.86);
    }));
    if(solo)cue(c,1.86,()=>{
      const a=at(solo,-3.1,.05,.52), b=at(solo,2.47,.28,.58);
      beam(a,b,gold,.09,.34); beam(a,b,ivory,.033,.34);
      glow(at(solo,0,.16,.55),gold,1.48,.32);
    });
  }
},(c,t,opt,hurt,a,p)=>{
  if(opt.skey==='clS1'){
    const mark=at(p,0,.3,.53);
    ripple(at(p,0,0,.3),.88,.38);
    sprite(note,mark,.54,.49,(k,m)=>{m.position.y+=k*.3;});
    hurt();
    return;
  }
  if(opt.skey!=='clUlt')return false;
  if(cfOnce('clara:hurt:'+t.uid,130))hurt();
},{
  encore(c,u){
    if(!T3.on||T3.mode!=='battle'||!vfxOn())return;
    const p=point(u,.98);
    if(!p)return;
    chime(587,.34,.085);
    sprite(spotlight,at(p,0,.3,.44),3.2,.36,null,.79,4900);
    const group=new THREE.Group();
    const bell=makeBell(group,0,0,0,.65);
    group.position.copy(at(p,0,.57,.51));
    cfFx(group,.36,k=>{
      group.scale.setScalar(Math.max(.001,sat(k*11)*sat((1-k)*6)));
      bell.rotation.z=Math.sin(k*18)*.47*(1-k);
    },5400);
    ripple(at(p,0,.27,.46),.64,.35);
    glow(at(p,0,.26,.47),gold,.91,.31);
  }
});
})();
