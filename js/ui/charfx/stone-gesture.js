'use strict';
// 萬有逆引專用骨架。直接在原圖的 UV 上分出前臂，不改動立繪或其他造型的骨架。
const StoneGesture=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x));
 function smooth(x){x=clamp(x);return x*x*(3-2*x);}
 const paths={
  R:'M213 180H398V339L347 353Q363 369 382 389Q414 382 436 427L424 446L385 446Q373 458 358 439L334 425L308 392L297 410H213Z',
  L:'M752 559L790 530L813 543L1020 611V732H871L777 606Z'
 };
 const masks={};
 function mask(side){
  if(masks[side])return masks[side];
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=1536;
  const g=sheet.getContext('2d'),body=side==='body';
  g.fillStyle=body?'white':'black';g.fillRect(0,0,1024,1536);
  g.fillStyle=body?'black':'white';
  for(const key of body?['L','R']:[side])g.fill(new Path2D(paths[key]));
  return masks[side]=new THREE.CanvasTexture(sheet);
 }
 function bind(r){
  const body=r.meshes[0],b=r.bones,sk=body.skeleton;
  const origin=b.root.userData.w,px=(x,y)=>new THREE.Vector3((x-r.points.hipC.x)/1536,origin.y+(r.points.hipC.y-y)/1536,0);
  const inv=v=>new THREE.Matrix4().makeTranslation(-v.x,-v.y,0);
  const index=name=>sk.bones.indexOf(b[name]);
  const fingers=[];
  // 露出手臂之後才看得到的袖口內側，放在衣服後面。
  const lining=cfTex('psiSleeve',1024,1536,g=>{
   g.fillStyle='#680e18';g.fill(new Path2D('M302 436Q329 353 387 364L441 502L351 514Z'));
   g.fillStyle='#674e4c';g.fill(new Path2D('M334 425L384 386L445 406L423 477L348 470Z'));
   g.fillStyle='#ac715d';g.beginPath();g.ellipse(402,420,36,30,.1,0,Math.PI*2);g.fill();
   g.beginPath();g.ellipse(775,548,24,20,-.48,0,Math.PI*2);g.fill();
  });
  function layer(map,alpha,order,bounds,weights){
   const [x0,y0,x1,y1,step]=bounds;
   const geo=new THREE.PlaneGeometry(1,1,Math.ceil((x1-x0)/step),Math.ceil((y1-y0)/step));
   const {uv,position}=geo.attributes,ids=[],mix=[];
   for(let i=0;i<uv.count;i++){
    const x=x0+(x1-x0)*uv.getX(i),y=y1-(y1-y0)*uv.getY(i),v=px(x,y);
    uv.setXY(i,x/1024,1-y/1536);position.setXYZ(i,v.x,v.y,0);
    const [first,second,w=0]=weights(x,y);
    ids.push(first,second??first,0,0);mix.push(1-w,w,0,0);
   }
   geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));
   geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(mix,4));
   const mat=rigMaterial(map,r.uni);mat.alphaMap=alpha;
   const m=new THREE.SkinnedMesh(geo,mat);
   m.bind(sk,new THREE.Matrix4());m.frustumCulled=false;
   m.userData.layer=order;m.renderOrder=body.renderOrder+order;
   r.mesh.add(m);r.meshes.push(m);
  }
  // 肘、腕以袖口和掌根為支點，朝向鏡頭的手額外設三組指節。
  function joint(bone,pos){
   bone.userData.w=pos;bone.position.copy(pos).sub(bone.parent.userData.w);
   bone.userData.restPos=bone.position.clone();
   sk.boneInverses[sk.bones.indexOf(bone)]=inv(pos);
  }
  joint(b.armLR,px(392,418));joint(b.handR,px(308,335));
  joint(b.armLL,px(771,547));joint(b.handL,px(879,630));
  for(const [x,y] of [[310,272],[338,308],[268,339]]){
   const finger=new THREE.Bone();b.handR.add(finger);
   const pos=px(x,y);finger.position.copy(pos).sub(b.handR.userData.w);
   fingers.push(finger);
  }
  // 新骨架沿用身體綁定矩陣。另建骨矩陣緩衝區以容納指節。
  const extra=new THREE.Skeleton([...sk.bones,...fingers],[...sk.boneInverses,...fingers.map(f=>inv(b.handR.userData.w.clone().add(f.position)))]);
  const firstFinger=sk.bones.length;
  const {uv,skinIndex,skinWeight}=body.geometry.attributes;
  for(let i=0;i<uv.count;i++){
   const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
   // 屈膝那側的鞋跟和另一側的褲腳很靠近。沿兩腿間的空隙分配權重，
   // 膝蓋以上平滑混合，同一隻鞋的所有頂點則完全跟著小腿。
   if(y>646&&x>Math.max(326,450-(y-680)*.206)){
    const cut=626-100*smooth((y-951)/75);
    const span=6+58*(1-smooth((y-800)/115));
    const left=smooth(.5+(x-cut)/span),kneeL=smooth((y-742)/188),kneeR=smooth((y-928)/150);
    skinIndex.setXYZW(i,index('legUL'),index('legLL'),index('legUR'),index('legLR'));
    skinWeight.setXYZW(i,left*(1-kneeL),left*kneeL,(1-left)*(1-kneeR),(1-left)*kneeR);
   }else if(x<455&&y>408&&y>535-(340-x)*.35&&x<460-Math.max(0,y-755)*.23){
    const weight=smooth((y-420)/570);
    skinIndex.setXYZW(i,index('chest'),index('skirt'),0,0);
    skinWeight.setXYZW(i,1-weight,weight,0,0);
   }else{
    for(let j=0;j<4;j++){
     const k=i*4+j,n=sk.bones[skinIndex.array[k]].name;
     if(n.startsWith('hand')||n.startsWith('armL'))skinIndex.array[k]=index('armU'+n.slice(-1));
    }
   }
  }
  skinIndex.needsUpdate=skinWeight.needsUpdate=true;
  body.material.alphaMap=mask('body');body.material.needsUpdate=true;
  layer(lining,null,-1,[298,332,810,585,18],x=>[index(x>620?'armUL':'armUR')]);
  layer(body.material.map,mask('L'),1,[739,506,1024,738,7],x=>{
   if(x<806)return [index('armUL'),index('armLL'),smooth((x-756)/50)];
   return [index('armLL'),index('handL'),smooth((x-858)/49)];
  });
  layer(body.material.map,mask('R'),2,[200,174,450,469,4],(x,y)=>{
   if(x>298&&y<277)return [index('handR'),firstFinger,smooth((277-y)/38)];
   if(x>328&&y<333)return [index('handR'),firstFinger+1,smooth((x-328)/34)];
   if(x<290&&y>336)return [index('handR'),firstFinger+2,smooth((y-336)/32)];
   if(y>367&&x>334)return [index('armUR'),index('armLR'),smooth((410-x)/53)];
   return [index('armLR'),index('handR'),smooth((y<316?1:(367-y)/59)+(320-x)/115)];
  });
  r.meshes[r.meshes.length-1].bind(extra,new THREE.Matrix4());
  return {fingers};
 }

 // 由肩到腕依序發力。skirtK 在這些專用關鍵幀裡記錄指節收合程度。
 const {motion}=Choreo;
 motion('psi:lift',.92,[
  [.15,{head:-.14,spine:.04,armLR:.89,handR:-.21,armLL:-.26,handL:-.19,skirtK:.79}],
  [.34,{y:.11,head:-.05,armUR:-.12,armLR:.07,handR:.38,armLL:.17,legLL:.14,glow:.52}],
  [.54,{y:.21,head:.07,armUR:-.16,armLR:-.26,handR:-.22,armUL:.1,armLL:.61,handL:.26,legLL:.25,legUR:-.08,glow:.78}],
  [.79,{y:.17,head:.05,armLR:.22,handR:-.19,armLL:.36,legLL:.17,skirtK:.44}]
 ]);
 motion('psi:grip',.88,[
  [.18,{x:-.05,y:.09,head:-.07,spine:.09,armUR:-.14,armLR:-.14,handR:-.19,armLL:.14,legLL:.21}],
  [.41,{x:-.04,y:.13,head:.05,spine:.065,armLR:.1,handR:.36,armUL:.13,armLL:.74,handL:.16,glow:.46}],
  [.57,{x:.055,y:.14,spine:-.068,armLR:.42,handR:.23,armUL:.14,armLL:.61,handL:-.29,skirtK:.49,legUR:.09}],
  [.72,{x:.091,y:.076,head:-.1,spine:-.1,armLR:1.04,handR:-.34,armLL:.06,handL:-.47,skirtK:1,glow:.92}],
  [.88,{x:.054,y:.081,armLR:.75,armLL:-.15,skirtK:.71}]
 ]);
 motion('psi:store',.83,[
  [.24,{head:-.09,armLR:.47,handR:.28,armLL:.22,skirtK:.18,y:.12}],
  [.48,{head:.06,armUR:-.1,armLR:-.13,handR:.31,armLL:.65,legLL:.24,y:.19}],
  [.63,{head:-.16,armUR:-.05,armLR:-.06,handR:-.32,armLL:.42,skirtK:1,y:.16,glow:.93}],
  [.84,{armLR:.58,handR:-.24,armLL:.14,skirtK:.91,y:.11}]
 ]);
 motion('psi:invert',3.72,[
  [.075,{y:.065,head:-.12,armLR:.93,handR:.19,armLL:-.23,skirtK:.68,spine:.045}],
  [.165,{x:.015,y:.187,armLR:.17,handR:.36,armLL:.15,handL:-.15,head:.083,legUR:-.077,legLL:.23}],
  [.225,{x:.036,y:.275,armUR:-.14,armLR:-.18,handR:-.11,armLL:.26,head:.04,legLL:.29,legUR:-.11,glow:.6}],
  [.268,{x:.081,y:.31,head:-.085,spine:-.07,armLR:.28,handR:-.41,armUL:.16,armLL:.81,handL:.26,legLL:.28,skirtK:.83,glow:1}],
  [.414,{x:.18,y:.41,head:.09,spine:.073,armLR:.94,handR:-.25,armUL:.18,armLL:1.04,handL:.13,legLL:.17,legLR:-.13}],
  [.57,{x:.236,y:.47,head:.034,armLR:-.13,handR:.23,armUL:.11,armLL:.97,handL:.38,legLL:.33,legUR:-.1,glow:.6}],
  [.681,{x:.23,y:.49,head:.072,armUR:-.09,armLR:-.23,handR:-.17,armUL:.17,armLL:1.19,handL:-.13,legLL:.34,skirtK:.55,glow:.84}],
  [.749,{x:.3,y:.13,head:-.14,spine:-.13,armUR:.13,armLR:1.13,handR:-.44,armLL:-.31,handL:-.31,skirtK:1,legLL:.06,glow:1}],
  [.81,{x:.26,y:.065,head:-.13,spine:-.08,armLR:1.27,armLL:-.31,handL:.18,skirtK:.92,legUR:.09}],
  [.928,{x:.1,y:.15,head:.01,armLR:.49,handR:.09,armLL:.12,legLL:.25,skirtK:.42}]
 ]);
 motion('psi:pluck',.51,[
  [.25,{head:.05,armLR:.09,handR:.27,armLL:.34,y:.135,legLL:.17}],
  [.47,{head:-.09,spine:-.052,armLR:.73,handR:-.36,armLL:.17,skirtK:.97,x:.055,y:.11,glow:.76}],
  [.75,{armLR:.99,handR:-.22,armLL:-.11,y:.073,skirtK:.68}]
 ]);
 motion('psi:sweep',.5,[
  [.21,{armLR:.65,armLL:-.25,handL:-.34,head:-.058,y:.079}],
  [.5,{armUL:.13,armLL:.74,handL:.42,armLR:.16,handR:.26,spine:.065,head:.07,y:.16,legLL:.17,glow:.81}],
  [.76,{armLL:.62,handL:-.23,armLR:.35,skirtK:.54,y:.145}]
 ]);
 motion('psi:drop',.52,[
  [.24,{armLR:-.17,armLL:.86,head:.083,y:.185,legLL:.23}],
  [.49,{armLR:1.03,armLL:-.22,handR:-.24,handL:-.3,spine:-.068,head:-.14,skirtK:.96,y:.05,glow:.94}],
  [.76,{armLR:1.12,armLL:-.13,head:-.078,skirtK:.89,y:.073}]
 ]);
 // 連續的關節速度。只有轉向才停止，指尖、袖口與膝蓋延後跟上肩膀。
 function sample(act,n){
  const {keys,dur}=act.def;
  const lag=n==='skirtK'?.053:n.startsWith('hand')?.041:n.startsWith('armL')?.022:n.startsWith('leg')?.034:0;
  const t=clamp((act.t-lag)/(dur-lag));
  let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
  const v=j=>keys[j][1][n]??0;
  const slope=j=>(v(j+1)-v(j))/(keys[j+1][0]-keys[j][0]);
  function tangent(j){
   if(!j||j===keys.length-1)return 0;
   const a=slope(j-1),b=slope(j);
   return a*b<=0?0:2*a*b/(a+b);
  }
  const len=keys[i+1][0]-keys[i][0],u=(t-keys[i][0])/len;
  return v(i)+(v(i+1)-v(i))*smooth(u)+len*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1));
 }
 function pose(a){
  const {anim,rig:r}=a;
  if(!anim||!r)return;
  const control=r.psi||(r.psi=bind(r)),b=r.bones;
  const {act}=anim,t=anim.t+anim.seed;
  const casting=act&&act.kind.startsWith('psi:');
  if(control.mote)control.mote.visible=!act&&!anim.dead;
  if(anim.dead||(act&&!casting)){
   control.fingers.forEach(f=>f.rotation.z=0);
   return;
  }
  const sw=Math.sin(1.8*t),lag=Math.sin(1.8*t-.84),u=(t%6.4)/6.4;
  // 懸浮時手心托起碎晶，略停後翻掌放下。另一手和雙腿延遲回擺。
  const toss=smooth((u-.22)/.15)*(1-smooth((u-.51)/.17));
  const flick=Math.exp(-(((u-.51)/.056)**2));
  const idle={
   spine:.037*lag-.03*toss,head:.046*sw-.105*toss+.081*flick,
   armUR:.055*lag,armLR:.81+.16*sw-.99*toss,handR:-.2+.24*lag+.47*toss-.55*flick,
   armUL:.065*Math.cos(t*1.8),armLL:.18+.23*lag+.27*toss,handL:.2*Math.sin(t*1.8-1.3),
   legLL:.12+.15*lag,legUL:.043*sw,legUR:-.046*lag,legLR:.081*sw,
   x:.035*Math.cos(t*1.35),y:.108+.047*sw+.052*toss,skirtK:.56-.49*toss+.76*flick
  };
  const w=casting?smooth(act.t/.093)*smooth((act.def.dur-act.t)/.143):0;
  const value=n=>casting?idle[n]*(1-w)+sample(act,n)*w:idle[n];
  for(const n of Object.keys(idle))if(b[n])b[n].rotation.z=b[n].userData.rest+value(n);
  r.mesh.position.set(value('x'),value('y'),0);
  if(act?.kind==='psi:invert'){
   const s=act.t,arc=smooth((s-.87)/.71)-smooth((s-2.47)/.46);
   const recoil=Math.exp(-(((s-2.86)/.122)**2));
   r.mesh.position.x+=.49*arc;
   r.mesh.position.y+=.17*arc;
   b.legUR.rotation.z+=.18*arc;
   b.legLL.rotation.z+=.23*arc;
   b.head.rotation.z-=.086*recoil;
   b.armUL.rotation.z+=.16*arc-.11*recoil;
  }
  const c=clamp(value('skirtK'));
  control.fingers[0].rotation.z=-.39*c;
  control.fingers[1].rotation.z=.31*c;
  control.fingers[2].rotation.z=.37*c;
  if(!casting){
   if(!control.mote){
    const crystal=new THREE.Group();
    const tex=cfTex('psiSatellite',128,128,g=>{
     g.translate(64,64);g.shadowColor='#40ffd3';g.shadowBlur=18;
     g.fillStyle='#60ffc6';g.fill(new Path2D('M0 -50L27 0L0 50L-27 0Z'));
     g.fillStyle='#035f61';g.fill(new Path2D('M0 -47L0 1L24 0ZM0 47L0 1L-24 0Z'));
     g.lineWidth=2;g.strokeStyle='#fff1aa';g.stroke(new Path2D('M0 -50L27 0L0 50L-27 0Z'));
    });
    for(let j=0;j<3;j++){
     const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthWrite:false,transparent:true,fog:false}));
     m.renderOrder=4100;crystal.add(m);
    }
    control.mote=crystal;r.mesh.add(crystal);
   }
   const m=control.mote;
   b.handR.updateWorldMatrix(true,false);
   r.mesh.worldToLocal(b.handR.getWorldPosition(m.position));
   m.position.x-=.081+.026*sw;
   m.position.y+=.054+.071*toss+.069*flick;
   m.children.forEach((s,i)=>{
    const angle=t*3.7+i*Math.PI;
    s.position.set(i?.054*Math.cos(angle):0,i?.021*Math.sin(angle):0,.025);
    s.scale.setScalar(i?.026:.071+.014*toss);s.material.rotation=.18*lag+i*angle;
   });
  }
  b.skirt.rotation.z=lag*.096+.052*Math.sin(t*3.6-.86)+.23*value('x')-.13*value('spine');
 }
 return {pose};
})();
