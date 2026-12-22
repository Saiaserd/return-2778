'use strict';
// 溫芙蕾那・盛夏，禁止加班
(()=>{
const base=CHARFX.wenfu,wear=()=>skinOf('wenfu')==='wenfu_summer';
const {sat,at,point,cue,sprite,arc,hoop,beam,glow}=Choreo;
const ease=x=>{const k=sat(x);return k*k*(3-2*k);};
const blue='#2edcff',white='#eaffff',pink='#ff5275';
let loading=false,art;
function load(){
 if(loading||art)return;
 loading=true;
 const s=document.createElement('script');
 s.src='assets/bg/wenfu-summer.js';
 s.onerror=()=>{loading=false;};
 s.onload=async()=>{
  const loader=new THREE.TextureLoader(),maps={};
  try{
   await Promise.all(Object.entries(WF_SUMMER_ART).map(async([k,url])=>{
    const tex=await new Promise((ok,no)=>loader.load(url,ok,undefined,no));
    tex.encoding=THREE.sRGBEncoding;maps[k]=tex;
   }));
   // 分離船桅與鳥爪，草莓獨立拋物線飛行。
   function cut(key,src,x,y,w,h,d){
    return cfTex('summer-'+key,w,h,g=>{
     if(d)g.clip(new Path2D(d));
     g.drawImage(src.image,-x,-y);
    });
   }
   maps.gull=cut('gull',maps.wb,0,0,1536,615,'M0 0H1536V615H1024V558H0Z');
   maps.ship=cut('ship',maps.wb,173,570,1180,454,'M0 0H825V60H1180V454H0Z');
   maps.chair=cut('chair',maps.wc,0,0,1536,1024,'M0 0H890V148L950 170H1100V0H1536V1024H0Z');
   maps.berry=cut('berry',maps.wc,988,92,68,62);
   maps.wb.dispose();maps.wc.dispose();art=maps;
  }catch(e){console.warn('夏日演出素材載入失敗',e);}
 };
 document.head.appendChild(s);
}
ANIM['holiday:soda']={dur:.79,keys:[[0,{}],[.12,{handL:.22,armLL:.12,head:.06}],
 [.23,{handL:-.22,armLL:-.09}],[.34,{armLL:.16,handL:.19,spine:.07}],
 [.47,{armLL:-.25,handL:-.37,spine:-.09,head:.09,x:.04,skirt:.09}],
 [.7,{armLL:-.12,head:.05,x:-.043}],[1,{}]]};
ANIM['holiday:surf']={dur:.83,keys:[[0,{}],[1,{}]]};
function plane(map,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,transparent:true,depthWrite:false,depthTest:false,fog:false,side:THREE.DoubleSide}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
function drop(){
 return cfTex('sodaDrop',80,80,g=>{
  const r=g.createRadialGradient(36,39,1,40,40,37);
  r.addColorStop(0,'#ffffff22');r.addColorStop(.7,'#4eeafa91');r.addColorStop(.94,'white');r.addColorStop(1,'#ffffff00');
  g.fillStyle=r;g.fillRect(0,0,80,80);g.fillStyle='white';g.beginPath();g.arc(24,21,6,0,7);g.fill();
 });
}
function spray(p,n,span){
 if(!p)return;
 for(let i=0;i<n;i++){
  const v=Math.sin(i*17.1)*span,h=span*(1.4+Math.cos(i*23.7));
  sprite(drop(),p,.055+.036*(i%4),.41+.053*(i%6),(k,m)=>{
   m.position.x+=v*k;m.position.y+=h*k-2.1*span*k*k;m.position.z+=.25+.33*Math.cos(i)*k;
   m.scale.y*=1.8-k;m.material.rotation=-v*.42;
  });
 }
}
function frame(a,u,dt){
 if(a.rk!=='wenfu_summer')return base.frame(a,u,dt);
 load();if(!art)return;
 const act=a.anim.act,kind=act?.kind,t=a.anim.t;
 const win=kind==='victory',surf=kind==='holiday:surf'||a.dash;
 const hurt=kind==='hurt'||kind==='crit',k=act?sat(act.t/act.def.dur):0;
 if(!a.holiday){
  const m=a.holiday=plane(art.wi,0);a.group.add(m);
 }
 const m=a.holiday;
 m.visible=!a.anim.dead&&kind!=='holiday:soda';
 a.rig.mesh.visible=!m.visible;
 if(!m.visible)return;
 m.renderOrder=a.rig.meshes[0].renderOrder;
 m.material.map=win?art.chair:surf?art.wp:art.wi;
 const turn=Math.sin(Math.PI*k),bounce=Math.sin(t*2.14);
 m.scale.setScalar(win?.66:surf?.94:.79);
 if(win)m.scale.x*=1.5;
 m.position.set(0,.47+.022*bounce,0);m.rotation.z=.034*Math.sin(t*1.56);
 if(win){m.position.y=.34+.23*(1-ease(k));m.rotation.z=.2*(1-ease(k));}
 else if(surf){
  m.position.x=.69*turn;m.position.y+=.26*turn;
  m.rotation.z=.24*Math.sin(k*6.28);
 }else if(hurt){
  m.position.x=-.19*turn;m.position.y+=.25*turn;m.rotation.z+=Math.PI*2*ease(k);
  if(a.splashed!==act){a.splashed=act;spray(point(u,.23),16,1.2);}
 }
}
function hit(c,t,o,hurt){
 if(!wear())return base.hit(c,t,o,hurt);
 const q=point(t);if(!q)return false;
 if(o.ult){hurt();spray(q,21,1.8);hoop(q,blue,1.38,.54);cfFlash(q,white,2,.32);return true;}
 if(!['wS1','wS2'].includes(o.skey))return false;
 const surf=o.skey==='wS2',p=surf?point(c,.38):cfHand(c);
 if(!p)return false;
 if(surf){
  p.x+=1.25;
  if(art)sprite(art.wave,p,1.4,.49,(k,m)=>{
   m.position.lerpVectors(p,q,ease(k*1.75));m.position.y+=.36*Math.sin(k*Math.PI)-.31;
   const h=.68+.72*ease(k*2);
   m.scale.set(2*h,h,1);m.material.rotation=.32-.68*k;
  },2,5460);
  else arc(p,q,blue,.87,.08,.47);
 }else{
  p.y+=.13;
  beam(p,q,pink,.132,.33);beam(at(p,0,0,.14),at(q,0,0,.14),white,.044,.34);
  for(let j=0;j<3;j++)arc(p,q,blue,.21*Math.sin(j*4),.031,.37);
 }
 for(let i=0;i<15;i++)sprite(drop(),p,.085+.04*(i%4),.36,(k,m)=>{
  const f=sat(k*1.56-i*.034);m.position.lerpVectors(p,q,f);
  m.position.y+=Math.sin(f*Math.PI)*((surf?1.35:0)+.29*Math.sin(i*7));m.position.z+=.25;
 });
 cue(c,.17,()=>{hurt();spray(q,16,1.34);cfFlash(q,surf?blue:pink,1.75,.27);});
 return true;
}
// 海灘禁止餵食。相機座標以畫面高度為單位，撞擊與傷害共用同一時間點。
const impact=3.78,end=5.04;
function holiday(c){
 load();
 if(!art){stagePlay(c,'holiday:soda');spray(point(c),22,2);return;}
 const root=new THREE.Object3D(),start=performance.now(),speed=timeScale();
 function add(map,z){
  const m=plane(map,12000+z);root.add(m);return m;
 }
 const bg=add(art.wbg,0),seat=add(art.chair,8),fruit=add(art.berry,10);
 const shade=add(art.gull,1),bird=add(art.gull,5),boat=add(art.ship,6);
 shade.material.color.set('#00274a');
 const waves=[2,3,7].map(z=>add(art.wave,z));
 const foam=Array.from({length:56},()=>add(drop(),9));
 const flash=add(null,11);
 const targets=E().map(u=>{
  const map=actorOf(u)?.rig?.meshes.find(m=>!m.userData.layer)?.material.map;
  return map&&add(map,4);
 }).filter(Boolean);
 let shook=false;
 cfFx(root,end,k=>{
  const s=Math.min(end,Math.max(k*end,(performance.now()-start)*speed/1000));
  const cam=T3.cam,w=cam.aspect,a=Math.min(w,1.87),fit=Math.min(1,w/1.25);
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  const e=(t,d)=>ease((s-t)/d),alpha=e(0,.19)*(1-e(4.78,.26));
  function place(m,x,y,h,opacity=1,angle=0){
   const img=m.material.map?.image;
   m.position.set(x*a,y,0);m.scale.set(h*(img?img.width/img.height:1),h,1);
   m.rotation.z=angle;m.material.opacity=alpha*opacity;m.visible=m.material.opacity>.002;
  }
  const pan=e(.88,.69),throwK=sat((s-.89)/.96),back=e(4.02,.18);
  const rise=e(2.03,.76),rush=e(2.97,.81),crash=e(impact,.32);
  const zoom=1.23-.14*pan+.15*rush+.09*back;
  place(bg,.055-.108*pan,.035*rise-.07*rush,Math.max(1,w/1.77)*zoom);
  const h=(.96-.16*e(.1,.78))*fit;
  if(s<4){
   place(seat,-.138-.87*pan,-.07,h,1-pan);
   place(fruit,-.138+.114*fit/a+.39*throwK,.23+.24*4*throwK*(1-throwK)-.39*throwK*throwK,.049+.028*throwK,e(.78,.12)*(1-e(1.79,.09)),-6*throwK);
  }else{
   const close=(1.45+.17*e(4.14,.81))*Math.min(1,w);
   place(seat,.16*close/a,-.20*close,close,back);
   fruit.visible=false;
  }
  place(shade,.23-.26*e(1.78,.48),-.165,.043+.16*e(1.68,.59),.72*e(1.53,.45)*(1-rise));
  shade.scale.x*=1.64;
  const size=(.08+.415*rise+.32*rush)*fit;
  const x=.025-.17*rise+.20*rush,y=-.23+.413*rise-.32*rush-.67*crash;
  const show=e(2.11,.28)*(1-crash);
  place(bird,x,y,size,show,.23*(1-rise)-.24*rush+.046*Math.sin(s*9));
  place(boat,x+(.601-.052*rush)*size/a,y-(.108+.145*rush)*size,.418*size,show,.28-.61*rush-1.35*crash);
  targets.forEach((m,i)=>{
   const f=(i-(targets.length-1)/2)/Math.max(1,targets.length);
   place(m,.304+f*.34+.37*crash,-.32+Math.abs(f)*.17+.51*crash,.19*fit,e(2.72,.36)*(1-crash),-crash*4);
  });
  waves.forEach((m,i)=>{
   const l=e(2.01+.09*i,.49),splash=e(3.57+.05*i,.41);
   const height=.31*l+.11*Math.sin(s*4+i)*l+.72*splash;
   place(m,-.23+.23*i+.13*rush,-.33+.16*height,height,(1-back)*(i===2?.75:1),.15-i*.14);
   if(i===1)m.scale.x*=-1;
  });
  foam.forEach((m,i)=>{
   const hit=s>3.61,dt=s-(hit?3.61:2.05)-(i%8)*.029;
   const vx=Math.sin(i*47)*.91,vy=.58+(i%11)*.116;
   place(m,(hit?.29:0)+vx*dt,-.18+dt*vy-dt*dt*1.17,.014+.012*(i%5),ease(dt/.07)*(1-ease((dt-.47)/.38))*(1-back));
  });
  flash.scale.set(w,1,1);flash.material.opacity=alpha*(.8*e(3.73,.063)*(1-e(3.8,.29))+.55*back*(1-e(4.18,.22)));
  if(!shook&&s>=impact){shook=true;threeShake(.54);}
 },11990);
}
// 選角時預先讀取，讓第一回合立即施放也能顯示海岸。
T3.hooks.push(()=>{if(!loading&&!art&&wear())load();});
const cast={
 wS1(c){stagePlay(c,'holiday:soda');spray(cfHand(c),9,.74);},
 wS2(c){stagePlay(c,'holiday:surf');spray(point(c,.12),21,1.55);},
 wUlt:holiday
};
CHARFX.wenfu={
 ...base,frame,hit,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wear()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return wear()&&vfxOn()&&art?impact*1000:wear()?1000:base.ultWait;},
 get ultRecovery(){return wear()?vfxOn()&&art?(end-impact)*1000:480:base.ultRecovery;}
};
})();
