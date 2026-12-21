'use strict';
(()=>{
// 底色、琺瑯、徽記、粒子軌跡、花瓣數、方向
const designs={
 limobai:'412420 e09452 shield aim 4 L', mibai:'513747 ffe1bd drop sweep 5 R',
 lolita:'392448 d0acff rose brace 4 L', samik:'142654 7dbaff star rush 6 L',
 mick:'490f20 ff5243 flame rush 3 R', melanie:'623b36 fff3a1 star bloom 8 L',
 sarah:'592334 ff964c flame brace 7 L', horace:'382b40 ffd765 eye sway 4 R',
 duming:'201035 a27aff quill bloom 7 R', hollow:'123433 61f89a eye sweep 6 L',
 fanny:'093951 5bdaff tide rush 5 L', belle:'163d32 5efbb6 dial bloom 4 R',
 haina:'24174d ab95ff star sweep 7 L', moss:'403132 e9bd79 dial aim 3 R',
 jasmine:'394130 fff088 rose rush 5 R'
};
const motifs={
 moon:'M14 -34 A35 35 0 1 0 34 11 Q-13 16 14 -34Z M18 -24L22 -14L32 -10L22 -6L18 4L14 -6L4 -10L14 -14Z',
 star:'M0 -41L8 -10L33 0L8 9L0 41L-8 9L-33 0L-8 -10Z',
 quill:'M-27 37Q-8 10 -16 -2L-8 1Q-9 -25 32 -38L24 -8L10 0L21 -2Q14 17 -8 17L19 -22Z',
 tide:'M-39 10Q-24 -38 10 -27Q37 -22 28 1Q21 17 6 4Q19 5 15 -6Q6 -15 1 1Q-6 22 39 15Q-1 39 -20 8Z',
 flame:'M0 38Q-36 28 -25 -12L-15 1Q-15 -21 5 -39Q1 -13 18 -7L22 -18Q42 19 6 38Q20 20 1 6Q-12 22 0 38Z',
 shield:'M0 -34L31 -22Q31 18 0 39Q-31 18 -31 -22Z M0 -21L-9 0L0 24L9 0Z',
 prism:'M0 -35L36 26H-36Z M0 -12L-16 15H16Z',
 leaf:'M-26 32Q-42 -23 31 -33Q38 25 -19 29L18 -17Z',
 drop:'M0 -40Q44 14 14 31Q0 39 -14 31Q-44 14 0 -40Z M0 -9Q-16 19 0 23Q16 19 0 -9Z',
 dial:'M0 -36A36 36 0 1 1 -.1 -36M0 -29A29 29 0 1 0 .1 -29M0 -25L4 -3L20 9L-4 3Z',
 eye:'M-42 0Q0 -45 42 0Q0 45 -42 0M-16 0A16 16 0 1 0 16 0A16 16 0 1 0 -16 0M0 -13L6 0L0 13L-6 0Z',
 rose:'M0 0C-51 -44 51 -44 0 0C44 -51 44 51 0 0C51 44 -51 44 0 0C-44 51 -44 -51 0 0'
};
const tau=Math.PI*2, gold='#ffe1a0';
const styles={};
for(const [id,row] of Object.entries(designs)){
 const [base,hue,mark,pose,n,side]=row.split(' ');
 styles[id]={id,ink:'#'+base,col:'#'+hue,mark,pose,n:+n,sign:side==='L'?1:-1};
}
function enamel(g,d,x,y,s){
 g.save();g.translate(x,y);g.scale(s,s);
 g.fillStyle=d.col;g.strokeStyle='#ffefc4';g.lineWidth=1.6;
 const p=new Path2D(motifs[d.mark]);g.fill(p,'evenodd');g.stroke(p);g.restore();
}
function jewel(d,seal=false){
 return cfTex('ensemble'+d.id+seal,384,384,g=>{
  g.translate(192,192);g.scale(1.8,1.8);
  g.strokeStyle=gold;g.fillStyle=d.ink;
  g.beginPath();g.arc(0,0,47,0,tau);if(!seal)g.fill();g.lineWidth=3;g.stroke();
  for(let i=0;i<d.n;i++){
   g.rotate(tau/d.n);g.lineWidth=1.2;
   const p=new Path2D('M-17 -46 Q-4 -53 0 -88 Q4 -53 17 -46 Q0 -60 -17 -46Z');
   g.fillStyle=seal?d.col:d.ink;g.fill(p);g.stroke(p);
   g.fillStyle=d.col;g.fill(new Path2D('M0 -99L4 -91L0 -84L-4 -91Z'));
   if(seal){
    g.strokeStyle=d.col;g.beginPath();g.arc(0,0,73,.05,tau/d.n-.05);g.stroke();
    g.strokeStyle=gold;g.beginPath();g.arc(0,0,80,.12,tau/d.n-.12);g.stroke();
   }
  }
  g.setTransform(1.8,0,0,1.8,192,192);enamel(g,d,0,0,1);
 });
}
// 每人獨立定時。週期秒數、視線、前傾、左臂、右臂、升降、蓄力終點%、回彈次數。
// 角度以度表示，升降為身高千分比。只在出招時套用身法。
const gestures={
 limobai:[4,2,-3,0,2,0,25,1], mibai:[3.3,-4,5,9,-3,4,41,2],
 lolita:[4.8,-4,2,0,0,3,66,2], samik:[1.7,-2,-6,1,-8,20,22,2],
 mick:[2.5,4,-7,-3,11,6,37,1], melanie:[6,-5,2,0,0,1,81,1],
 sarah:[3.7,4,-4,5,1,-3,59,2], horace:[3.5,1,-3,0,0,-5,73,1],
 duming:[4.3,-5,-7,1,-4,-7,52,1], hollow:[3,6,7,-2,2,10,67,2],
 fanny:[2.6,4,6,7,-9,32,46,1], belle:[2.2,5,3,8,-5,11,32,2],
 haina:[4.1,-4,-3,0,0,-4,75,2], moss:[1.6,-3,-2,0,-1,0,27,3],
 jasmine:[3.8,4,4,7,0,6,49,1]
};
T3.hooks.push(()=>{
 for(const a of T3.actors.values()){
  const g=gestures[a.key],r=a.rig;if(!g||!r||a.anim.dead)continue;
  const [period,gaze,bend,left,right,lift,peak,repeats]=g;
  const b=r.bones,act=a.anim.act;
  if(!act&&!a.anim.poseK){
   // 站姿沿用立繪的重心，呼吸只帶動胸口與衣襬，雙腳留在地面。
   const slow=(a.anim.t+a.anim.seed)*tau/(3.4+period*.24);
   for(const k of ['spine','head','armUL','armUR','armLL','armLR']){
    b[k].rotation.z=b[k].userData.rest;
   }
   b.chest.scale.set(1+.002*Math.sin(slow),1+.009*Math.sin(slow),1);
   b.head.rotation.z+=.006*Math.sin(slow-.55);
   if(b.skirt)b.skirt.rotation.z=b.skirt.userData.rest+.006*Math.sin(slow-.9);
   r.mesh.position.y=0;
   continue;
  }
  const u=act?Math.min(1,act.t/act.def.dur):0;
  const active=act&&!['hit','crit','death','victory','hurt'].includes(act.kind);
  const wind=peak/100,v=Math.max(0,(u-wind)/(1-wind));
  const stroke=u<wind?-.35*Math.sin(Math.PI*u/wind):
   Math.sin(Math.PI*Math.sqrt(v))*(.72+.28*Math.cos(tau*repeats*v));
  const beat=active?stroke:0,rad=Math.PI/180;
  b.head.rotation.z+=rad*gaze*beat;
  b.spine.rotation.z+=rad*bend*beat;
  const staged=act?.kind.startsWith('ens_'),armMix=staged?.86:act?.kind.includes(':')?.72:.32;
  if(act&&act!==a.trailAct&&act.kind.includes(':')&&a.unit&&vfxOn()){
   a.trailAct=act;
   handTrail(a.unit,styles[a.key],Math.min(1.2,act.def.dur),act.kind.includes('ult'));
  }
  for(const [side,swing] of [['L',left],['R',right]]){
   const upper=b['armU'+side],lower=b['armL'+side];
   const follow=staged?0:beat;
   upper.rotation.z=upper.userData.rest+(upper.rotation.z-upper.userData.rest)*armMix+rad*swing*follow;
   lower.rotation.z=lower.userData.rest+(lower.rotation.z-lower.userData.rest)*armMix-rad*swing*follow*.45;
  }
  r.mesh.position.y+=lift*.001*beat;
  if(staged&&castMotion(act.kind)){
   const press=Math.sin(Math.PI*u),drive=act.kind.includes('thrust')||act.kind.includes('carve');
   const recoil=drive?Math.sin(2*Math.PI*u)*press:0;
   b.chest.rotation.z+=recoil*.065;
   b.head.rotation.z-=recoil*.04;
   if(b.legUL&&b.legUR){
    b.legUL.rotation.z+=press*.042;
    b.legUR.rotation.z-=press*.042;
    b.legLL.rotation.z-=press*.078;
    b.legLR.rotation.z+=press*.078;
   }
  }
  if(b.skirt)b.skirt.rotation.z-=rad*bend*.6*beat;
 }
});
function castMotion(kind){return kind.endsWith('hit')||kind.endsWith('ult');}

// 依角色檔技能順序指定演出，最後一項是大招。追擊沿用該角色的第一種效果。
const scores={
 limobai:'cut leaf cross',
 mibai:'prism drop paint',lolita:'mist eye veil',samik:'drop echo rain',
 mick:'cross flame cards',melanie:'ray dawn dawn',sarah:'feather flame dawn',
 horace:'prism ray lens',duming:'mist thorn flock',hollow:'eye prism pulse',
 fanny:'drop echo veil wave wave',belle:'coin echo coin',haina:'prism moon nova',
 moss:'echo ray echo ray code',jasmine:'bolt cross storm'
};
// 起勢、發力、餘勢。支援技雙臂展開，近身技先沉肩，遠攻以手腕帶出。
const poses={
 thrust:[{x:-.035,spine:.11,armUL:-.18,armUR:-.25},{x:.09,spine:-.19,armUL:.98,armLL:.36,armUR:.22}],
 carve:[{spine:.15,armUL:.72,armLL:.3,skirt:-.09},{spine:-.16,x:.07,armUL:-.32,armUR:-.65,skirt:.13}],
 gather:[{head:-.08,armUL:-.24,armUR:.24,sy:.965},{head:.06,armUL:.72,armUR:-.72,armLL:.28,armLR:-.28,sy:1.02}],
 lift:[{spine:-.09,y:-.012,armUR:.2,sy:.965},{spine:.08,head:.09,armUL:1.15,armLL:.46,armUR:-.35,y:.036}],
 fall:[{spine:.07,armUL:1.12,armUR:-.48,y:.045},{spine:-.18,armUL:.13,armUR:.12,sy:.945,x:.035}],
 snap:[{spine:.06,head:-.04,armLL:.45,armUL:.18},{spine:-.08,armUL:1.08,armLL:.12,armUR:-.12,x:.025}]
};
function motion(type){
 if(['jab','fist','bolt','storm'].includes(type))return 'thrust';
 if(['cut','cross','cards','feather','flock','wave'].includes(type))return 'carve';
 if(['quake','rain','comet','thorn'].includes(type))return 'fall';
 if(['leaf','grove','bloom','veil','echo','orbit','mist','pulse'].includes(type))return 'gather';
 if(['moon','eclipse','dawn','nova','coin','flame'].includes(type))return 'lift';
 return 'snap';
}
for(const [name,[prep,release]] of Object.entries(poses)){
 for(const phase of ['cast','ult','hit']){
  const big=phase==='ult',dur=big?1.34:phase==='hit'?.52:.69;
  const strike=big?.73:phase==='hit'?.4:.43;
  ANIM['ens_'+name+phase]={dur,dash:phase==='hit',keys:[
   [0,{}],[strike*.58,{...prep,glow:big?.48:.16}],
   [strike,{...release,glow:big?.88:.34}],
   [strike+.12,{...release,glow:.14}],[1,{}]
  ]};
 }
}
function play(c,type,phase,target){
 stagePlay(c,'ens_'+motion(type)+phase,target);
}
// 以世界座標記錄手腕軌跡；用兩層漸細的帶狀網格表現疾揮和衝刺。
const quiet=window.matchMedia('(prefers-reduced-motion: reduce)');
function handTrail(c,d,life,big,side='L'){
 const actor=actorOf(c);
 if(quiet.matches||!actor?.rig)return;
 const n=T3.mobile?8:14,history=[],group=new THREE.Group();
 const layers=[d.col,'#ffffff'].map((color,j)=>{
  const geo=new THREE.BufferGeometry(),buf=new THREE.BufferAttribute(new Float32Array(n*6),3);
  geo.setAttribute('position',buf);
  const idx=[];
  for(let i=2;i<n*2;i+=2)idx.push(i-2,i-1,i,i,i-1,i+1);
  geo.setIndex(idx);
  const mesh=new THREE.Mesh(geo,sfxMat(color,null,.65));
  mesh.frustumCulled=false;mesh.renderOrder=90100+j;group.add(mesh);
  return {buf,mesh,width:(j?.024:.096)*(big?1.6:1)};
 });
 cfFx(group,life,k=>{
  if(actorOf(c)!==actor||actor.anim?.dead){group.visible=false;return;}
  const p=cfHand(c,side);
  if(!p)return;
  history.unshift(p);if(history.length>n)history.pop();
  for(const {buf,mesh,width} of layers){
   for(let i=0;i<n;i++){
    const a=history[Math.min(i,history.length-1)],b=history[i+1]||a;
    const x=b.x-a.x,y=b.y-a.y,r=width*(1-i/n)/Math.max(.002,Math.hypot(x,y));
    buf.setXYZ(i*2,a.x-y*r,a.y+x*r,a.z+.12);
    buf.setXYZ(i*2+1,a.x+y*r,a.y-x*r,a.z+.12);
   }
   buf.needsUpdate=true;mesh.material.opacity=cfFade(k)*.78;
  }
 });
}
const offset=(p,x,y,z=.16)=>new THREE.Vector3(p.x+x,p.y+y,p.z+z);
function strokeTex(kind){
 return cfTex('ink-'+kind,512,256,g=>{
  const line=g.createLinearGradient(0,0,512,0);
  line.addColorStop(0,'#ffffff00');line.addColorStop(.45,'white');line.addColorStop(1,'#ffffff66');
  g.fillStyle=line;g.shadowBlur=12;g.shadowColor='white';
  const shape={
   bolt:'M0 140L185 93L170 132L343 83L321 132L512 92L289 169L305 121L136 172L151 133Z',
   cut:'M0 213Q250 -86 512 162Q268 -14 0 213M58 216Q262 22 465 144Q272 42 58 216Z',
   ray:'M0 122L355 111L512 128L355 145L0 134Z',
   petal:'M60 175Q170 -28 455 100Q375 119 342 145Q215 216 60 175Z'
  }[kind];
  g.fill(new Path2D(shape));
 });
}
// 以兩個世界座標決定光帶的長度和方向，尖端到達後才消散。
function streak(a,b,col,kind,life,width){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 cfSprite(strokeTex(kind),1,life,(k,m)=>{
  const front=Math.min(1,k*4),back=Math.max(0,(k-.32)/.68);
  m.position.copy(a).lerp(b,(front+back)/2);m.position.z+=.28;
  m.material.rotation=Math.atan2(dy,dx);m.material.color.set(col);
  m.scale.set(len*(front-back),width*(1-k*k),1);
 },{add:true});
}
function scatter(p,d,type,n,r){
 const petal=['bloom','leaf','grove','feather','flock','thorn'].includes(type);
 const tex=petal?strokeTex('petal'):jewel(d);
 for(let i=0;i<n;i++){
  const a=tau*i/n,spin=i%2?1:-1;
  cfSprite(tex,1,.48+.07*(i%4),(k,m)=>{
   const t=a+spin*k*.85,q=r*(1-(1-k)**3)*(.7+.15*(i%3));
   m.position.copy(offset(p,Math.cos(t)*q,Math.sin(t)*q+(petal?.42*k:-.38*k*k),.26));
   m.material.rotation=t+spin*k*2;
   if(petal)m.material.color.set(i%2?d.col:'#fff1db');
   const s=(petal?.49:.28)*(1-k*k);m.scale.set(s,s*(petal?.5:1),1);
  },{add:petal});
 }
}
function flourish(p,d,type,big){
 const s=big?1.55:.92,col=d.col;
 const slash=(angle,kind='cut',w=1.5,c=col)=>{
  const x=1.35*s*Math.cos(angle),y=1.35*s*Math.sin(angle);
  streak(offset(p,-x,-y),offset(p,x,y),c,kind,.32,w*s);
 };
 const ring=(n,r,c=col,flat=false)=>cfPoly(p,n,c,{r,from:.12,to:s,spin:d.sign*1.3,life:.44,flat});
 switch(type){
  case 'storm':case 'bolt':
   for(let i=-1;i<=1;i++)streak(offset(p,i*.73,3.6),p,i?col:'#ffffff','bolt',.32,i?.75:1.4);
   break;
  case 'cut':case 'cross':case 'cards':
   slash(.48*d.sign);if(type!=='cut'||big)slash(-.62*d.sign,'cut',1.1,'#fff4dc');
   if(type==='cards')scatter(p,d,type,7,1.65);break;
  case 'fist':case 'jab':case 'quake':
   ring(6,1);ring(32,.72,'#fffce3');slash(.06,'ray',1.8);
   if(type!=='jab')fxRing(offset(p,0,-p.y),col,2*s,.42);break;
  case 'prism':case 'lens':
   for(let i=0;i<3;i++)ring(type==='lens'?8:3,1.25-i*.28,i===1?'#fffbee':col);
   slash(0,'ray',.6);break;
  case 'rain':case 'comet':case 'flame':
   for(let i=-2;i<=2;i++)streak(offset(p,i*.38+.9,2.7-Math.abs(i)*.45),offset(p,i*.32,-.65),i?col:'#fff7db','ray',.36,.8);
   break;
  case 'bloom':case 'grove':case 'leaf':case 'feather':case 'flock':case 'thorn':
   scatter(p,d,type,big?15:8,s*1.25);slash(.25);
   if(type==='thorn'||type==='grove')for(let i=-1;i<=1;i++)streak(offset(p,0,-.8),offset(p,i*.9,1.2),col,'cut',.47,.82);
   break;
  case 'wave':slash(.2);slash(-.15,'cut',1.25,'#d7ffff');break;
  case 'ray':case 'code':case 'pulse':
   for(let i=-1;i<=1;i++)slash(i*.18,'ray',i?.45:1.3);break;
  case 'paint':case 'drop':case 'mist':
   for(const [i,c] of (type==='paint'?['#ff619c','#67cfff','#ffe45a']:[col]).entries())
    cfBurst(offset(p,(i-1)*.24,.15*i),c,13,3,.32);
   break;
  case 'eye':case 'moon':case 'eclipse':case 'dawn':
   cfSprite(jewel(d,true),1,.64,(k,m)=>{
    m.position.copy(offset(p,0,.35*k));m.scale.setScalar(s*(1.3+Math.sin(k*Math.PI)));
    m.material.rotation=(1-k)**3*d.sign;
   },{add:true});break;
  case 'coin':case 'nova':scatter(p,d,type,big?12:6,s);ring(32,1);break;
  case 'orbit':case 'echo':case 'veil':
   for(let i=0;i<3;i++)ring(type==='veil'?6:48,1.35-i*.32,i===1?'#fffddd':col,i===1);
   break;
 }
 cfFlash(p,col,s,.22);
}
// 大招在蓄力後半段展開主圖案，避開中央的角色臉部。
function signature(p,d,type){
 const tex=cfTex('ens-sign-'+d.id+'-'+type,256,256,g=>{
  g.translate(128,128);
  g.fillStyle='#fff';g.strokeStyle='#fff';g.lineWidth=5;
  const paths={
   flock:'M-118 -64Q-34 -57 0 7Q44 -64 118 -73L79 -32L86 -28L33 -6L12 23L28 63L0 51L-27 63L-13 22L-39 -8L-94 -23L-73 -31Z',
   cards:'M-56 -90H56V90H-56Z M0 -55L-34 0L0 55L34 0Z',
   coin:'M0 -98A98 98 0 1 0 .01 -98M-32 -32H32V32H-32Z',
   lens:'M-94 -62H-46L-29 -86H29L46 -62H94V66H-94Z M0 -51A50 50 0 1 0 .1 -51',
   code:'M-114 -14H-86V14H-114Z M-62 -14H31V14H-62Z M54 -14H80V14H54Z M93 -14H119V14H93Z',
   storm:'M25 -118L-78 12L-9 9L-37 118L80 -24L12 -18Z',
   rain:'M-45 -110L-105 45L-66 20ZM32 -88L-39 116L8 69ZM102 -115L40 56L76 32Z',
   bloom:'M0 0Q-86 -51 0 -116Q86 -51 0 0',
   thorn:'M-116 71L-46 0L-62 -49L-22 -15L21 -44L15 -92L48 -57L116 -81L34 -19L67 31L5 -6Z'
  };
  if(paths[type])g.fill(new Path2D(paths[type]),'evenodd');
  else enamel(g,d,0,0,2.45);
 });
 const count=T3.mobile?5:8;
 for(let i=0;i<count;i++){
  const a=tau*i/count;
  cfSprite(tex,1,.9,(k,m)=>{
   const u=Math.min(1,k/.7),spin=d.sign*(1-u)**2;
   let x=Math.cos(a+spin)*1.65,y=Math.sin(a+spin)*1.14,rot=0,size=.46;
   switch(type){
    case 'flock':x=(i/count-.5)*4+u*1.6;y=-.45+u*(1+i%3*.51);rot=.28;break;
    case 'cards':case 'lens':rot=a+spin;size=.68;break;
    case 'code':case 'pulse':x=(i%4-1.5)*.9;y=i<4?-.79:1.04;size=.72;break;
    case 'bloom':case 'grove':x=0;y=0;rot=a+spin;size=3.2*u;break;
    case 'rain':case 'storm':x=(i/count-.5)*3.8;y=1.8-u*2.2+i%2*.65;size=.78;break;
    case 'coin':y+=4*u*(1-u);rot=u*4;break;
    default:rot=spin;break;
   }
   m.position.copy(offset(p,x,y,-.19));
   m.material.color.set(i%3?d.col:'#fff5d9');m.material.rotation=rot;
   const w=size*Math.sin(Math.PI*k)**.55;
   m.scale.set(w,type==='flock'?w*(.36+.64*Math.abs(Math.cos(k*10+i))):w,1);
  },{add:true});
 }
}
function prepare(c,d,type,big,key){
 const p=stagePoint(c,.66),actor=actorOf(c);if(!p||!actor)return;
 play(c,type,big?'ult':'cast');
 handTrail(c,d,big?1.18:.47,big);
 if(big||motion(type)==='gather')handTrail(c,d,big?1.18:.47,big,'R');
 const life=big?1:.3,style=motion(type);
 if(big){
  cfSky(d.ink,1.24,.58);
  vfxLater(385,()=>{
   if(actorOf(c)===actor&&vfxOn()&&!actor.anim?.dead)signature(p,d,type);
  });
  cfSprite(jewel(d,true),1,1.24,(k,m)=>{
   m.position.copy(offset(p,0,.17,-.34));
   m.material.rotation=d.sign*(1-k)**3*1.55;
   m.scale.setScalar(3.15*(1-(1-k)**6));m.material.opacity=cfFade(k)*.73;
  },{add:true,fade:false});
 }
 const n=big?d.n+3:4;
 for(let i=0;i<n;i++){
  const a=tau*i/n;
  cfSprite(jewel(d),1,life,(k,m)=>{
   const r=(big?1.64:.85)*(1-k*k),angle=a+d.sign*k*1.7;
   let x=r*Math.cos(angle),y=r*Math.sin(angle);
   if(style==='fall'){x*=.54;y+=.85*k;}
   if(style==='thrust'||style==='snap'){x+=k*.54;y*=.42;}
   if(style==='carve')y*=.6;
   if(style==='lift')y+=k*.55;
   m.position.copy(offset(p,x,y,.22*Math.sin(angle)));
   m.material.rotation=angle;m.scale.setScalar((big?.31:.18)*(1-.55*k));
  });
 }
 vfxLater(1000*life,()=>{
  if(actorOf(c)!==actor||!vfxOn()||actor.anim?.dead)return;
  if(big&&!quiet.matches)T3.zoom=Math.max(T3.zoom,.64);
  if(!SKILLS[key]?.attack){
   flourish(p,d,type,big);
   if(big||['veil','grove','bloom','dawn'].includes(type)){
    for(const ally of aliveAllies()){
     const q=stagePoint(ally,.45);if(!q||ally===c)continue;
     cfFlow(p,q,d.col,6,.36,{size:.12});
    }
   }
  }else cfFlash(cfHand(c),d.col,big?1.4:.72,.18);
 });
}
const releases=new WeakMap();
function strike(c,target,opt,hurt,d,type){
 const actor=actorOf(c),victim=actorOf(target);
 if(!actor||!victim||!actor.anim)return false;
 const now=performance.now(),prev=releases.get(c);
 const big=!!opt.ult||opt.skey===c.ultKey;
 const first=!prev||prev.key!==opt.skey||now-prev.at>cfLife(.22)*1000;
 const melee=MELEE.has(c.id)&&!opt.chase&&opt.type!=='magic',rush=melee&&first&&!opt.quake;
 if(first){
  releases.set(c,{at:now,key:opt.skey});
  play(c,type,'hit',rush?target:null);
  handTrail(c,d,.51,big);
  if(rush&&actor.dash){
   actor.dash.hold=cfLife(.15);
   actor.dash.back=cfLife(.23);
  }
 }
 const impact=()=>{
  if(actorOf(target)!==victim||!vfxOn())return;
  const p=stagePoint(target,.55);if(!p)return;
  hurt();
  if(cfOnce('ens-'+uidOf(target)+'-'+c.id,cfLife(.12)*1000)){
   flourish(p,d,type,big);
   if(first&&!quiet.matches&&(big||opt.crit||rush)){
    actor.hitPause=cfLife(big?.068:.034);
    victim.hitPause=actor.hitPause;
    threeShake(big?.42:.18);
    for(let i=0;i<(big?9:5);i++){
     const a=tau*i/(big?9:5)+.26,x=Math.cos(a),y=Math.sin(a);
     streak(offset(p,.15*x,.15*y),offset(p,x*(big?2:1.15),y*(big?1.4:.72)),i%2?d.col:'#fff9dd','ray',.18,.29);
    }
   }
  }else cfFlash(p,d.col,.62,.14);
 };
 const delay=first?205:Math.max(35,205-(now-prev.at)*timeScale());
 vfxLater(delay,()=>{
  if(actorOf(c)!==actor||actorOf(target)!==victim||!vfxOn())return;
  const a=cfHand(c),b=stagePoint(target,.55);
  if(!a||!b)return;
  if(melee||opt.quake){impact();return;}
  if(type==='wave'){
   cfWave(a,b,{cols:[d.ink,d.col,'#eeffff'],life:.52,h:big?2.7:1.65,onHit:impact});
  }else if(['bolt','storm','ray','pulse','code','lens'].includes(type)){
   const kind=type==='storm'||type==='bolt'?'bolt':'ray';
   streak(a,b,d.col,kind,.31,big?1.75:.88);
   streak(a,b,'#ffffff',kind,.26,.31);
   vfxLater(76,impact);
  }else{
   const arc=['rain','drop','comet','coin','flame'].includes(type)?1.28:.21;
   cfArrow(a,b,{col:d.col,core:'#ffffff',arc,life:.24,len:big?1.32:.78,w:big?.1:.062,onHit:impact});
  }
 });
 return true;
}
for(const [id,row] of Object.entries(scores)){
 const c=CHARS[id],d=styles[id];
 if(!c||CHARFX[id])continue;
 const keys=[...c.skills,c.ult],types=row.split(' '),cast={},byKey={};
 keys.forEach((key,i)=>{
  const type=types[i]||types[0];
  byKey[key]=type;
  cast[key]=u=>prepare(u,d,type,key===c.ult,key);
 });
 CHARFX[id]={cast,hit:(u,target,opt,hurt)=>
  strike(u,target,opt,hurt,d,byKey[opt.skey]||(opt.ult?types[types.length-1]:types[0]))};
}
})();
