'use strict';
// 貝利爾限定造型・無價之姿
(()=>{
const base=CHARFX.beryl,key='beryl_vogue',wear=()=>skinOf('beryl')===key;
const {at,sat,point,cue,sprite,arc,path,beam}=Choreo;
const ease=x=>{const u=sat(x);return u*u*(3-2*u);};
const gold='#ffd98a',ice='#c1fff5',strike=4.18,duration=5.64;
let art,loading=false;
function load(){
 if(loading||art)return;
 loading=true;
 const s=document.createElement('script');s.src='assets/bg/beryl-vogue.js';
 s.onerror=()=>{loading=false;};
 s.onload=async()=>{
  const a={};
  try{
   await Promise.all(Object.entries(BY_VOGUE_ART).map(async([k,url])=>{
    a[k]=rigTex(await rigImg(url));
   }));
   const img=a.bj.image,w=img.width/2,h=img.height/2;
   a.gems=Object.keys(BY_CRYS).map((_,i)=>cfTex('byJewel'+i,400,400,g=>
    g.drawImage(img,i%2*w,Math.floor(i/2)*h,w,h,0,0,400,400)));
   a.bj.dispose();   // 只用切好的
   art=a;
   cover();cover(true);[a.bw,a.blip,a.be].forEach(photo);   // 先拼好，放招時才不會卡
  }catch(e){console.warn('無價之姿素材載入失敗',e);}
 };
 document.head.appendChild(s);
}
T3.hooks.push(()=>{if(!loading&&wear())load();});
const jewel=(c,i)=>{
 const j=Object.keys(BY_CRYS).indexOf(c.crys[i%2]);
 return art?.gems[j]||byGemTex(j);
};
function plate(map,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:false,fog:false}));
 m.frustumCulled=false;m.renderOrder=order;return m;
}
function star(){
 return cfTex('byBulb',256,256,g=>{
  const l=g.createRadialGradient(128,128,0,128,128,127);
  ['#fff','#fff9deab','#fffadd1a','#fff0'].forEach((c,i)=>l.addColorStop([0,.12,.48,1][i],c));
  g.fillStyle=l;g.fillRect(0,0,256,256);g.translate(128,128);
  g.fillStyle='#fff';
  for(let i=0;i<4;i++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,0,3,i%2?123:56,0,0,7);g.fill();}
 });
}
function flash(p,r=1){
 cfFlash(p,gold,r,.19);
 sprite(star(),p,r*1.38,.26,(k,m)=>{m.material.rotation=k*.43;});
}
function cover(white=false){
 return cfTex('byEdition'+white,768,1024,g=>{
  const grad=g.createLinearGradient(0,0,620,1024);
  grad.addColorStop(0,white?'#403239':'#002c29');grad.addColorStop(1,white?'#9c7957':'#598a78');
  g.fillStyle=grad;g.fillRect(0,0,768,1024);
  if(white)g.drawImage(art.bw.image,-194,88,1050,1575);
  else g.drawImage(art.be.image,-28,92,826,1239);
  g.fillStyle='#fff6dc';g.textAlign='center';g.font='182px "Times New Roman"';g.fillText('VOGUE',384,172,732);
  g.font='bold 17px Arial';g.fillText('S E P T E M B E R     /     0 9',384,34);
  const fade=g.createLinearGradient(0,665,0,1024);
  fade.addColorStop(0,'#0000');fade.addColorStop(1,'#030708dc');g.fillStyle=fade;g.fillRect(0,665,768,359);
  g.fillStyle='#fff9eb';g.font='italic 51px Georgia';g.fillText('The September Issue',384,852);
  g.font='138px "Times New Roman"';g.fillText('BERYL',384,975);
  g.strokeStyle='#ffedcbaa';g.lineWidth=2;g.strokeRect(10,10,748,1004);
 });
}
Object.assign(ANIM,{
 'editor:pose':{dur:.78,keys:[[0,{}],[.19,{head:.092,armLL:.1,spine:-.045}],
  [.38,{head:-.09,armLL:-.14,handL:-.18,glow:.48}],[.7,{spine:.047,head:-.04}],[1,{}]]},
 'editor:sweep':{dur:.82,keys:[[0,{}],[.2,{x:-.08,skirt:.13,spine:.08}],
  [.44,{spine:-.12,x:.16,skirt:-.18,armLR:.14,armLL:-.26,glow:.68}],[.76,{x:.09,head:-.13}],[1,{}]]},
 'editor:shot':{dur:.395,keys:[[0,{}],[.38,{x:.06,head:.12,skirt:-.12,glow:1}],[1,{}]]}
});
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 load();
 const t=a.anim.t,act=a.anim.act,k=act?sat(act.t/act.def.dur):0,kind=act?.kind;
 cfOrbit(a,dt,Math.min(6,u.coin||0),6,i=>bySprite(jewel(u,i)),{r:.87,y:.76,speed:.84,scale:.24});
 if(a.orbit)a.orbit.forEach((m,i)=>m.material.map=jewel(u,i));
 if(!art)return;
 const win=kind==='victory',chase=kind==='editor:shot',lip=!act&&t%8<1.76;
 const white=chase||kind==='editor:sweep'&&k>.31&&k<.84;
 if(!a.editor){
  a.editor=plate(art.bw,0);a.group.add(a.editor);
 }
 const m=a.editor;
 m.visible=!a.anim.dead&&(win||white||lip);
 a.rig.mesh.visible=!m.visible;
 if(!m.visible)return;
 m.renderOrder=a.rig.meshes[0].renderOrder;
 const print=win&&k>.59;
 m.material.map=print?cover(true):lip?art.blip:art.bw;
 m.scale.set(print?.75:2/3,1,1);
 m.position.set(-.079,.494+.008*Math.cos(t*3),.01);
 m.rotation.z=lip?.013*Math.sin(t*4):0;
 if(white){m.position.x+=.17*Math.sin(k*Math.PI);m.rotation.z=.14*(.5-k);}
 if(win){m.position.x-=.19*ease(k*2);m.rotation.z=print?-.055:.08*Math.sin(k*12);}
}
function viewfinder(p,scale,col){
 for(const x of [-1,1])for(const y of [-1,1]){
  const q=at(p,x*.49*scale,y*.61*scale,.38);
  path([at(q,-x*.23*scale),q,at(q,0,-y*.23*scale)],col,.017,.38,.17,5505);
 }
}
function chase(c,p,hurt){
 const a=actorOf(c);
 if(a&&cfOnce('byEditorialShot',150/timeScale())){
  stagePlay(c,'editor:shot');
  const i=a.shotIndex=((a.shotIndex??-1)+1)%3;
  const pos=point(c,.64);flash(pos,1.37);
  if(art){
   const map=[art.bw,art.blip,art.be][i];
   const print=photo(map,i);
   sprite(print,at(pos,-.82,.58),1.86,.39,(k,m)=>{
    m.material.rotation=(i-1)*.16+.12*(1-k);m.position.y+=k*.24;
   },.71,5510);
  }
 }
 viewfinder(p,1.44,ice);
 for(let i=0;i<2;i++)sprite(jewel(c,i),p,.49,.33,(k,m)=>{
  const r=1-ease(k),dir=i?1:-1;
  m.position.x+=dir*r;m.position.y+=dir*.65*r;
  m.material.rotation=dir*r*.9;
 });
 cue(c,.23,()=>{hurt();flash(p,1.72);if(cfOnce('byEditorialKick',155/timeScale()))threeShake(.19);});
}
function photo(map,i){
 return cfTex('byProof'+i,512,720,g=>{
  g.fillStyle='#f6f2e9';g.fillRect(0,0,512,720);
  g.save();g.beginPath();g.rect(12,12,488,652);g.clip();
  g.fillStyle=['#393939','#bfbfbf','#222'][i];g.fillRect(0,0,512,720);
  g.filter='grayscale(1) contrast(1.12)';
  const w=[875,1050,560][i];g.drawImage(map.image,256-w*[.57,.596,.51][i],23,w,1.5*w);
  g.restore();g.fillStyle='#121212';g.font='25px Georgia';g.fillText('VOGUE     /     PARIS',16,699);
  g.font='bold 19px Arial';g.fillText('0'+(i+1),464,698);
 });
}
function hit(c,t,o,hurt){
 if(!wear())return base.hit(c,t,o,hurt);
 const q=point(t);if(!q)return false;
 if(o.chaseKey==='byControl'){chase(c,q,hurt);return true;}
 if(o.ult){hurt();flash(q,2);cfBurst(q,ice,16,2,.18);return true;}
 if(o.skey!=='byS2')return false;
 const p=point(c,.78);if(!p)return false;
 for(let i=0;i<6;i++){
  const h=1.53-i*.47;
  arc(p,q,i%2?ice:gold,h,.016,.43);
  sprite(jewel(c,i),p,.36,.39,(k,m)=>{
   m.position.lerpVectors(p,q,ease(k));m.position.y+=h*Math.sin(Math.PI*k);m.material.rotation=i+k*4;
  });
 }
 cue(c,.29,()=>{flash(q,2);hurt();cfBurst(q,gold,16,1.6,.14);});
 return true;
}
// 伸展台以畫面高度為單位。走秀使用獨立的骨架，避免改到場上的角色。
function runway(c){
 load();
 const actor=actorOf(c),map=actor?.rig?.meshes[0]?.material.map;
 if(!art||!map){stagePlay(c,'editor:pose');flash(point(c),2);return;}
 const root=new THREE.Object3D(),begin=performance.now(),speed=timeScale();
 const add=(map,z)=>{const m=plate(map,13000+z);root.add(m);return m;};
 const black=add(null,0),hall=add(art.br,1),model=add(map,3),portrait=add(art.be,6);
 black.material.color.set('#030405');
 const prints=[art.bw,art.blip,art.be].map((m,i)=>add(photo(m,i),7+i));
 const bulbs=Array.from({length:18},()=>add(star(),10));
 const sheet=add(cover(),15),light=add(null,14);
 const victims=E().map(u=>actorOf(u)?.rig?.meshes[0]?.material.map).filter(Boolean).map(m=>add(m,4));
 const cage=new THREE.Object3D();root.add(cage);
 // 雙尖琢形，兩道腰圍刻面映出伸展台。
 const diamond=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.44,-.1),
  new THREE.Vector2(.5,.1),new THREE.Vector2(.27,.335),new THREE.Vector2(0,.5)],8);
 const facets=[];
 for(let i=0;i<8;i++){
  const m=new THREE.Mesh(diamond.clone(),new THREE.MeshBasicMaterial({
   transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:false,
   map:art.br,blending:THREE.AdditiveBlending,
   color:[0xb8ffec,0x1fa488,0xffedaf,0x65d8cf][i%4],fog:false}));
  m.geometry.setDrawRange(i*24,24);m.renderOrder=13011;facets.push(m);cage.add(m);
 }
 diamond.dispose();
 const rim=new THREE.LineSegments(new THREE.EdgesGeometry(facets[0].geometry),
  new THREE.LineBasicMaterial({color:0xcffff3,transparent:true,depthTest:false,depthWrite:false,fog:false}));
 rim.renderOrder=13012;cage.add(rim);
 const shards=Array.from({length:32},(_,i)=>{
  const m=add(art.br,13),g=m.geometry;
  const a=i*2.4,x=Math.cos(a)*.44,y=Math.sin(a)*.43;
  g.setIndex([0,1,2]);
  const uv=g.attributes.uv;
  uv.setXY(0,.5+x,.5+y);uv.setXY(1,.5+x*.42,.5+y*.42);uv.setXY(2,.5-y,.5+x);
  m.material.color.set(i%3?0x70ffde:0xffe8ad);
  return m;
 });
 let walk;
 rigLoad(key).then(r=>{
  if(!root.parent)return;
  walk=r;r.mesh.renderOrder=13003;
  for(const m of r.meshes){m.material.depthTest=false;m.renderOrder=13003;}
  root.add(r.mesh);
 });
 cfFx(root,duration,k=>{
  const s=Math.max(k*duration,(performance.now()-begin)*speed/1000);
  const e=(x,d)=>ease((s-x)/d),cam=T3.cam,w=cam.aspect,fit=Math.min(1,w/1.35),span=Math.min(1.78,w);
  root.visible=s<duration;if(!root.visible)return;
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  const turn=e(5.13,.49),alpha=e(0,.12)*(1-turn);
  function show(m,x,y,h,o=1,z=0){
   m.position.set(x,y,0);m.rotation.z=z;m.scale.set(h*(m.material.map?.image.width/m.material.map?.image.height||1),h,1);
   m.material.opacity=alpha*o;m.visible=m.material.opacity>.002;
  }
  show(black,0,0,1);black.scale.x=w;
  const close=1-e(.45,.28),step=e(.62,1.16),shoot=e(1.68,.19),snap=e(2.85,.34),breakup=e(strike,.51);
  show(hall,0,0,Math.max(1,w/1.77)*(1.09+.16*step),(.27+.73*e(.46,.42))*(1-.79*shoot+.54*snap)*(1-.78*breakup));
  const h=close*3.44+(1-close)*(.38+.47*step);
  const x=-.13*close+.021*Math.sin(s*11),y=-.13-.27*step-.18*close+.022*Math.abs(Math.cos(s*10));
  show(model,x-.09*h,y+.5*h,h,walk?0:1-shoot);
  if(walk){
   const b=walk.bones,t=s*9.6,leg=Math.sin(t);
   walk.mesh.visible=s<1.87;walk.mesh.position.set(x,y,0);walk.mesh.scale.setScalar(h);
   walk.meshes[0].material.opacity=alpha*(1-shoot);
   b.legUL.rotation.z=.089*leg;b.legUR.rotation.z=-.089*leg;
   b.legLL.rotation.z=-.094*Math.max(0,leg);b.legLR.rotation.z=.094*Math.min(0,leg);
   b.skirt.rotation.z=.052*Math.sin(t-.4);b.spine.rotation.z=.033*Math.cos(t);
   b.head.rotation.z=.05*Math.sin(s*4);b.armLL.rotation.z=.05*Math.cos(t);
  }
  prints.forEach((m,i)=>{
   const u=e(1.75+.34*i,.135);
   show(m,(i-1)*.295*span,.05-.08*Math.abs(i-1),(.93-.14*u)*fit,u*(1-snap),.085*(1-i));
  });
  const impact=e(3.29,.56),exit=e(4.28,.33);
  show(portrait,-.25*span*impact,-.19,1.33,snap*(1-exit));
  const cx=.205*span;
  victims.forEach((m,i)=>{
   const f=(i-(victims.length-1)/2)/Math.max(1,victims.length);
   show(m,cx+f*.65*fit+breakup*f,-.035+.57*breakup,.22*fit,impact*(1-breakup),f*breakup*8);
  });
  cage.visible=impact>0&&breakup<1;
  cage.position.x=cx;cage.rotation.y=s*1.34;
  cage.scale.set(.99*fit*impact,.89*impact,.78*fit*impact);
  facets.forEach((m,i)=>{
   const a=i*2.4;m.position.set(breakup*Math.cos(a),breakup*Math.sin(a),0);
   m.material.opacity=(.49+.27*Math.cos(i*2+s*4))*(1-breakup);
  });
  rim.material.opacity=.54*(1-breakup);
  shards.forEach((m,i)=>{
   const a=i*2.4,r=breakup*(.51+i%6*.22);
   show(m,cx+r*Math.cos(a),r*Math.sin(a),.105+i%4*.037,breakup>0?1-breakup:0,a+breakup*4);
   m.scale.x*=.4;m.rotation.y=breakup*i;
  });
  bulbs.forEach((m,i)=>{
   const j=Math.floor(i/2),dir=i%2?1:-1;
   const flick=Math.max(0,Math.cos(s*11+j*14+dir*3))**12;
   show(m,dir*span*(.19+.035*j),-.09+j*.014,.12+.21*flick,flick*(1-snap)*e(.57,.32));
  });
  const glint=Math.max(...[.55,1.78,2.12,2.46,3.14,strike].map(t=>Math.exp(-(((s-t)*19)**2))));
  show(light,0,0,1,.46*glint);light.scale.x=w;
  show(sheet,-turn*span*.46,0,Math.min(.95,1.27*w)*(1.1-.1*e(4.45,.5)),e(4.38,.24),.07*(1-e(4.43,.54)));
  sheet.rotation.y=-turn*1.59;
 },12998);
}
const cast={
 byS1(c){
  stagePlay(c,'editor:pose');
  for(let j=0;j<3;j++)cue(c,.095+j*.155,()=>{
   const p=point(c,.68);if(!p)return;
   const q=at(p,.86*(j-1),.49-.26*Math.abs(j-1),.27);
   flash(q);viewfinder(p,1.65,gold);
   sprite(byCoinTex(),q,.41,.4,(k,m)=>{
    m.position.lerpVectors(q,p,ease(k));m.position.y+=.42*Math.sin(Math.PI*k);
    m.scale.x=.41*Math.abs(Math.cos(k*6));
   });
  });
 },
 byS2(c){stagePlay(c,'editor:sweep');const p=point(c);if(p)flash(p,1.4);},
 byUlt:runway
};
CHARFX.beryl={
 ...base,frame,hit,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wear()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return !wear()?base.ultWait:vfxOn()&&art?strike*1000:1000;},
 get ultRecovery(){return wear()&&vfxOn()&&art?(duration-strike)*1000:480;}
};
})();
