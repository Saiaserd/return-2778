'use strict';
(()=>{
const {tau,sat,at,point,cue,sprite,mesh,path,hoop,glow,texture,motion,register}=Choreo;
const IRON='#414d58', CYAN='#4cdef5', BRIGHT='#d2fbff', GOLD='#ffc86a';
const LAND=1.48, RECOVERY=.65;

motion('rk:needles',.84,[
  [.23,{head:.06,armUL:.11,armLL:.21,handL:.16,spine:.045}],
  [.48,{x:-.029,armLL:.30,handL:.21,skirt:.08,glow:.42}],
  [.59,{x:.057,spine:-.075,armUL:-.14,armLL:-.19,handL:-.24,glow:.72}],
  [.76,{x:.026,armLL:-.085,skirt:-.09}]
]);
motion('rk:charge',.98,[
  [.17,{head:-.07,armUR:-.095,armLR:-.16,armLL:.15}],
  [.42,{y:.045,spine:.045,armLL:.27,handL:.13,glow:.53}],
  [.67,{y:.065,head:.07,armLL:.19,skirt:.10,glow:.81}],
  [.84,{armLL:.08,handL:-.08,skirt:-.06}]
]);
motion('rk:collapse',LAND+RECOVERY,[
  [.12,{x:-.05,armUL:.15,armLL:.25,handL:.18,head:.06}],
  [.30,{y:.09,armUL:.19,armLL:.36,handL:.27,skirt:.13,glow:.55}],
  [.48,{y:.12,armUL:.21,armLL:.31,handL:.12,head:.11,glow:.82}],
  [.60,{x:.055,y:.04,armUL:-.09,armLL:-.17,handL:-.14,spine:-.09}],
  [LAND/(LAND+RECOVERY),{x:.10,y:-.08,armUL:-.25,armLL:-.29,handL:-.21,spine:-.14,skirt:-.16,glow:1}],
  [.84,{x:.048,y:-.034,armLL:-.11,head:-.04,skirt:.07}]
]);

motion('rk:pluck',.30,[
  [.24,{armLL:.13,handL:.19,head:.035}],
  [.50,{armLL:-.10,handL:-.23,x:.018,glow:.28}],
  [.77,{handL:-.08}]
]);
motion('rk:sweep',.30,[
  [.23,{spine:.06,armUL:.12,armLL:.12,skirt:.06}],
  [.51,{spine:-.08,armUL:-.13,armLL:-.08,handL:-.14,x:.039,skirt:-.08}],
  [.78,{armUL:-.04,spine:-.024}]
]);
motion('rk:drop',.30,[
  [.24,{y:.026,armUL:.12,armLL:.19,head:.04}],
  [.53,{y:-.027,armUL:-.075,armLL:-.16,handL:-.16,head:-.075,glow:.25}],
  [.78,{armLL:-.05}]
]);
motion('rk:grip',.80,[
  [.18,{x:-.035,armLL:.24,handL:.18,spine:.041,glow:.42}],
  [.42,{x:.049,y:-.035,armUL:-.11,armLL:-.23,handL:-.23,spine:-.09,glow:.83}],
  [.66,{armLL:-.13,handL:-.12,skirt:-.09}],
  [.83,{head:.045,skirt:.04}]
]);

function smooth(from,to,value){
  const k=sat((value-from)/(to-from));
  return k*k*(3-2*k);
}

const flux=()=>texture('raykonFlux',g=>{
  const lobes=new Path2D();
  for(const side of [-1,1]){
    for(const width of [68,120,160]){
      lobes.moveTo(side*9,0);
      lobes.bezierCurveTo(side*width,-width*.94,side*width,width*.94,side*9,0);
    }
  }
  g.strokeStyle='#163f51'; g.lineWidth=6; g.stroke(lobes);
  g.strokeStyle=CYAN; g.lineWidth=2.5; g.stroke(lobes);
  g.setLineDash([3,11]); g.strokeStyle=BRIGHT; g.lineWidth=3.4; g.stroke(lobes);
  g.setLineDash([]);
  g.fillStyle=GOLD; g.fillRect(-4,-4,8,8);
});

const cell=()=>cfTex('raykonCell',128,196,g=>{
  g.translate(64,98);
  const glass=new Path2D('M-22 -64H22Q43 -64 43 -43V63Q43 84 22 84H-22Q-43 84 -43 63V-43Q-43 -64 -22 -64Z');
  const tint=g.createLinearGradient(-43,0,43,0);
  tint.addColorStop(0,'#244957'); tint.addColorStop(.45,'#7de8ff'); tint.addColorStop(1,'#2b5b70');
  g.fillStyle=tint; g.fill(glass);
  g.strokeStyle='#313a47'; g.lineWidth=7; g.stroke(glass);
  const caps=new Path2D('M-26 -90H26V-63H-26ZM-42 62H42V83H-42Z');
  g.fillStyle=IRON; g.fill(caps);
  g.strokeStyle=GOLD; g.lineWidth=3; g.stroke(caps);
  g.fillStyle=BRIGHT; g.fill(new Path2D('M9 -49L-22 12H-2L-13 51L25 -10H4Z'));
  g.strokeStyle='#d2fbffb3'; g.stroke(new Path2D('M-31 -40V42'));
});

const filing=()=>texture('raykonFiling',g=>{
  g.fillStyle='#26333d'; g.fill(new Path2D('M-105 49L-61 -66L100 -53L44 67Z'));
  g.fillStyle='#596e7c'; g.fill(new Path2D('M-92 46L-55 -57L89 -45L38 58Z'));
  g.fillStyle='#a8bbc7'; g.fill(new Path2D('M-55 -57L89 -45L53 -9L-73 3Z'));
});

const spark=()=>texture('raykonSpark',g=>{
  g.fillStyle='#865226'; g.fill(new Path2D('M-18 -86L32 -24L17 77L-34 28Z'));
  g.fillStyle=GOLD; g.fill(new Path2D('M-16 -75L24 -22L14 62L-25 26Z'));
  g.fillStyle='#fff4cd'; g.fill(new Path2D('M-16 -75L24 -22L-7 -12Z'));
});

function field(p,size,life){
  sprite(flux(),p,size,life,(k,m)=>{
    m.scale.setScalar(size*(.44+.56*smooth(0,.36,k)));
    m.material.rotation=k*1.92;
    m.material.opacity*=.82;
  });
}

function sparks(p,count,size,life,spread,tex){
  for(let i=0;i<count;i++){
    const angle=tau*i/count;
    const speed=spread*(.65+.35*Math.random());
    sprite(tex,p,size*(.66+.34*Math.random()),life,(k,m)=>{
      m.position.x+=Math.cos(angle)*speed*k;
      m.position.y+=(.30+Math.sin(angle)*speed)*k-.66*k*k;
      m.position.z+=.20+Math.sin(angle)*k*.26;
      m.material.rotation=angle+k*(i%2?4:-4);
    });
  }
}

function bolt(a,b,bend,width,life,color=CYAN){
  const points=Array.from({length:7},(_,i)=>{
    const k=i/6, p=a.clone().lerp(b,k);
    p.y+=Math.sin(k*Math.PI)*bend*(i%2?.98:.37);
    p.z+=Math.sin(k*Math.PI)*.20;
    return p;
  });
  path(points,color,width,life,.43,5300);
}

function metal(geo,color,life,step){
  const normals=geo.attributes.normal, colors=[];
  for(let i=0;i<normals.count;i++){
    const light=sat(.58-.23*normals.getX(i)+.26*normals.getZ(i)+.22*normals.getY(i));
    colors.push(light*.89,light*.97,light);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const piece=mesh(geo,color,life,step);
  piece.material.vertexColors=true;
  return piece;
}

function needle(a,b,life,hover=0,phase=0,scale=1){
  const dir=b.clone().sub(a);
  const aim=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  metal(new THREE.OctahedronGeometry(1).scale(.09,.30,.075),'#9faebc',life,(k,m)=>{
    const flight=sat((k-hover)/(1-hover));
    m.position.lerpVectors(a,b,flight*flight);
    m.position.y+=Math.sin(k*tau+phase)*.08*(1-flight);
    m.quaternion.copy(aim);
    m.rotateY(phase+k*6);
    m.scale.setScalar(scale);
    m.material.opacity=smooth(0,.13,k);
  });
}

function strike(p,kind){
  if(kind==='chip'){
    cfFlash(p,CYAN,.52,.10);
    sparks(p,3,.13,.15,.48,filing());
    return;
  }
  const slam=kind==='ult', burst=kind==='burst';
  const big=slam||burst;
  cfFlash(p,BRIGHT,slam?2.6:burst?1.85:1.18,big?.25:.17);
  field(p,slam?3.35:burst?2.35:1.25,big?.46:.25);
  sparks(p,slam?18:burst?8:5,big?.22:.14,big?.46:.29,big?1.75:.88,filing());
  sparks(p,slam?13:burst?6:4,big?.17:.12,big?.34:.23,big?1.45:.74,spark());
}

function charge(c){
  stagePlay(c,'rk:charge');
  cue(c,.10,()=>{
    const hand=cfHand(c);
    if(!hand)return;
    const p=at(hand,0,.35,.27);
    sprite(cell(),p,1.23,.88,(k,m)=>{
      m.position.y+=.44*Math.sin(k*Math.PI);
      m.material.rotation=Math.sin(k*tau)*.16;
    },.65,5530);
    field(at(p,0,.23,-.06),2.3,.88);
    for(let i=0;i<3;i++)cue(c,.12+i*.17,()=>{
      const q=at(p,0,.16+i*.1,.10);
      bolt(at(q,-.30,-.20),at(q,.30,.27),i%2?-.20:.20,.018,.25);
      sparks(q,5,.12,.29,.75,spark());
    });
    cue(c,.62,()=>{
      const palm=cfHand(c);
      if(!palm)return;
      bolt(at(p,0,.27),palm,-.16,.024,.24,BRIGHT);
      glow(palm,CYAN,.90,.26);
    });
  });
}

function gather(c){
  stagePlay(c,'rk:collapse');
  const a=cfHand(c), b=point(T(),.53);
  if(!a||!b)return;
  const impact=at(b,0,0,.23);
  const center=at(impact,0,2,-.10);
  const dir=Math.sign(b.x-a.x)||1;
  cfSky('#162936',LAND+.55,.74);
  cfFocus(a.x+(b.x-a.x)*.65,.65,-.77,LAND);
  bolt(a,center,.46,.032,.74);
  field(center,4,1.26);

  const slab=new THREE.Shape();
  slab.moveTo(-.34,-.13);
  slab.lineTo(.24,-.19);
  slab.lineTo(.36,.06);
  slab.lineTo(.08,.25);
  slab.lineTo(-.27,.18);
  slab.closePath();
  const up=new THREE.Vector3(0,1,0);
  for(let i=0;i<22;i++){
    const angle=i*2.39996;
    const y=(i+.5)/11-1, ring=Math.sqrt(1-y*y);
    const edge=new THREE.Vector3(Math.cos(angle)*ring,y,Math.sin(angle)*ring);
    const from=at(center,edge.x*4.8,edge.y*3.05,edge.z*2.7);
    if(i%4===0)from.x=a.x-dir*(.4+i*.07);
    const start=.06+i%6*.037;
    const geo=new THREE.ExtrudeGeometry(slab,{depth:.09,bevelSize:.022,bevelThickness:.02,bevelSegments:1});
    const color=i%7===0?'#8b6742':['#596975','#70828e','#8497a2','#61717d'][i%4];
    const spin=new THREE.Vector3();
    const form=new THREE.Vector3();
    metal(geo,color,LAND,(k,m)=>{
      const sec=k*LAND, pull=smooth(start,.85,sec), fall=sat((sec-1.02)/(LAND-1.02))**2;
      spin.copy(edge).applyAxisAngle(up,k*2.8).multiplyScalar(.78-.27*fall);
      form.lerpVectors(center,impact,fall).add(spin);
      m.position.lerpVectors(from,form,pull);
      m.rotation.set(angle+k*9*(1-pull),angle*.4+k*3,angle-pull*1.8);
      m.scale.setScalar(.62+i%4*.22);
      m.material.opacity=smooth(start,start+.12,sec);
    });
  }
  metal(new THREE.IcosahedronGeometry(.59,1),'#677986',LAND,(k,m)=>{
    const sec=k*LAND, form=smooth(.58,.93,sec), fall=sat((sec-1.02)/(LAND-1.02))**2;
    m.position.lerpVectors(center,impact,fall);
    m.rotation.y=k*2.8;
    m.scale.setScalar(form*(1-.17*fall));
    m.material.opacity=form;
  });
  cue(c,.94,()=>{
    cfFlash(center,BRIGHT,1.82,.25);
    field(center,2.1,.23);
  });
}

function raykonChase(opt){
  return opt.chase&&(opt.label==='碎鐵'||opt.label==='磁爆');
}

register('raykon',LAND,RECOVERY,{
  rkS1(c){
    stagePlay(c,'rk:needles');
    const p=point(c,.64);
    if(p)field(at(p,0,0,.3),1.96,.68);
  },
  rkS2:charge,
  rkUlt:gather
},(c,t,opt,hurt,a,b)=>{
  const p=at(b,0,0,.32);
  if(raykonChase(opt)){
    if(opt.label==='碎鐵'){
      const from=at(a,0,0,.12);
      needle(from,p,.13,.12,0,.72);
      bolt(from,p,.24,.013,.16);
      cue(c,.13,()=>{strike(p,'chip');hurt();});
    }else{
      if(cfOnce('raykonGrip_'+uidOf(c),140/timeScale())){
        field(at(a,0,0,.25),1.55,.30);
        glow(a,CYAN,.82,.22);
      }
      cue(c,.13,()=>{
        const hand=cfHand(c)||a;
        for(let i=-1;i<=1;i++)needle(at(hand,0,i*.18,.20),p,.22,.08,i,1.05);
        bolt(hand,p,.54,.029,.32);
        bolt(at(hand,0,.13,.10),p,-.38,.016,.28,BRIGHT);
      });
      cue(c,.35,()=>{strike(p,'burst');hurt();});
    }
  }else if(opt.skey==='rkS1'){
    for(let i=0;i<5;i++){
      const angle=tau*i/5;
      needle(at(a,.34*Math.cos(angle),.38*Math.sin(angle),.28),p,.4,.41,angle);
    }
    cue(c,.16,()=>{
      field(at(a,0,0,.27),1.06,.27);
      bolt(a,p,.28,.015,.30);
    });
    cue(c,.40,()=>{strike(p,'needle');hurt();});
  }else if(opt.skey==='rkUlt'){
    strike(p,'ult');
    const floor=point(t,0);
    if(floor){
      hoop(at(floor,0,.05,.15),CYAN,3.1,.65,true);
      for(let i=-1;i<=1;i++)bolt(p,at(floor,i*1.63,.08,.70-Math.abs(i)*.25),.23,.024,.38,i?CYAN:BRIGHT);
    }
    threeShake(.60);
    hurt();
  }else return false;
},{extraHit:raykonChase});
})();
