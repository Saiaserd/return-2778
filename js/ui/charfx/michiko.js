'use strict';
(()=>{
const {tau,sat,at,point,foes,cue,sprite,mesh,cut,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('mc:rain',.75,[[.19,{spine:.075,armLL:.09}],[.45,{x:.089,armLL:-.12,armLR:.07,skirt:.11,spine:-.09}],[.73,{head:-.09}]]);
motion('mc:see',.78,[[.28,{head:.095,sy:.98}],[.56,{armLR:-.11,head:-.07,glow:.5}]]);
motion('mc:shore',3.15,[[.16,{head:-.12,armLL:-.07}],[.32,{spine:.08,skirt:-.115,y:.055}],[.45,{armLL:.15,y:.145,skirt:.125}],[.62,{head:.09,armLR:-.12,glow:.68}],[.73,{spine:-.14,x:.16,skirt:-.125,glow:1}],[.85,{head:-.1,x:.07}],[.94,{sy:.965}]]);
const camellia=()=>texture('tsubaki',g=>{
  for(let j=0;j<14;j++){
    g.rotate(2.4);g.fillStyle=j<7?'#b41646':'#ef3360';g.strokeStyle='#ff95ad';g.lineWidth=3;
    g.beginPath();g.ellipse(0,-52+j*3,48-j*1.4,62-j*2.4,0,0,tau);g.fill();g.stroke();
  }
  g.fillStyle='#ffe379';for(let j=0;j<12;j++){g.rotate(tau/12);g.fillRect(-3,3,6,19);}
});
function rain(p,r,n,life){
  for(let j=0;j<n;j++){
    const q=at(p,rnd2(-r,r),rnd2(1.5,3.8),rnd2(-.22,.37));
    mesh(new THREE.BoxGeometry(.016,.58,.017),'#ffcee4',life,(k,m)=>{
      m.position.copy(q);m.position.y-=k*4.6;m.position.x-=k*.7;m.rotation.z=-.15;
    },4600,.73);
  }
}
function parasol(p){
  const group=new THREE.Group();
  for(let j=0;j<24;j++){
    const material=new THREE.MeshBasicMaterial({color:j%2?'#b61444':'#e54162',side:THREE.DoubleSide,transparent:true,depthWrite:false});
    const panel=new THREE.Mesh(new THREE.CircleGeometry(1.58,5,j*tau/24,tau/24-.014),material);
    group.add(panel);
  }
  group.position.copy(p);
  cfFx(group,2.43,k=>{
    group.rotation.set(-.39,.26,k*2.3);group.scale.setScalar(sat(k*3.8)*(1-sat((k-.78)*4.6)));
    group.children.forEach(m=>m.material.opacity=.87*cfFade(k));
  },180);
  for(let j=0;j<8;j++)sprite(camellia(),p,.33,2.23,(k,s)=>{
    const t=j*tau/8+k*2.1,r=1.26*sat(k*3.5);s.position.x+=Math.cos(t)*r;s.position.y+=Math.sin(t)*r*.92;
  },1,201);
}
function shore(c){
  const p=point(c,.8),q=point(T());if(!p||!q)return;
  stagePlay(c,'mc:shore');cfSky('#38102b',3.02,.94);cfFocus(p.x*.63,.36,-2,1.27);
  parasol(at(p,0,.24,-.58));rain(p,3.5,30,1.78);
  cue(c,1.26,()=>{
    cfFocus(q.x*.65,.03,-1.61,1.47);rain(q,2.26,25,1.13);
    for(let i=0;i<14;i++){
      const a=i*tau/14;
      sprite(camellia(),p,.38,1.37,(k,s)=>{
        const u=sat(k*1.77),r=1.19*(1-sat((k-.52)*4));
        s.position.lerpVectors(p,q,u);s.position.x+=r*Math.cos(a+k*3);s.position.y+=r*Math.sin(a+k*3);
        s.material.rotation=k*6;
      });
    }
  });
}
function drizzle(c){stagePlay(c,'mc:rain');const b=point(T());if(b)rain(b,1.05,12,.67);}
function reveal(c){stagePlay(c,'mc:see');foes(b=>sprite(camellia(),b,.63,.73,(k,s)=>s.material.rotation=k*3));}
register('michiko',2.29,.86,{
  mcS1:drizzle,mcS2:reveal,mcE1:drizzle,mcE2:reveal,mcUlt:shore,
  mcUltX(c){
    if(c.higan){shore(c);return;}
    stagePlay(c,'mc:see');scatter(camellia(),point(c),8,.36,1.14);
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){cut(b,'#ff396d',.71,2.08);scatter(camellia(),b,11,.37,.95,2.14);pulse(b,'#ff9aca',h,1.46);threeShake(.46);}
  else{cut(b,'#ff73b0',-.61);pulse(b,'#fface3',h);}
},{windup:c=>vfxOn()&&c.crystal&&!c.higan?650:0});
})();
