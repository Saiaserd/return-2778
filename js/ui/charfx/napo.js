'use strict';
(()=>{
const {tau,at,point,team,foes,cue,sprite,mesh,arc,hoop,beam,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('nb:salute',.71,[[.25,{head:.12,armLL:.08}],[.5,{y:.085,sy:1.018,glow:.5}],[.78,{sy:.96}]]);
motion('nb:duck',.78,[[.15,{head:.07}],[.43,{sy:.87,spine:-.1,x:-.05}],[.73,{sy:1.025,head:-.09}]]);
motion('nb:parcel',2.92,[[.16,{head:-.12,spine:.07}],[.28,{head:.1,y:.14,skirt:.085}],[.41,{sy:.955}],[.58,{armLR:-.09,head:.14,glow:.75}],[.72,{x:.08,y:.19,armLL:.11}],[.84,{sy:.94,spine:-.06}]]);
const mail=()=>texture('airmail',g=>{
  g.fillStyle='#fff3ce';g.strokeStyle='#804a34';g.lineWidth=5;
  g.fillRect(-112,-72,224,144);g.strokeRect(-112,-72,224,144);
  for(let i=-96;i<112;i+=20){
    g.fillStyle=i%40===-16||i%40===24?'#bc4123':'#335991';g.fillRect(i,-67,10,8);g.fillRect(i,58,10,8);
  }
  g.beginPath();g.moveTo(-110,-65);g.lineTo(0,15);g.lineTo(110,-65);g.stroke();
  g.fillStyle='#b92d1e';g.beginPath();g.arc(0,11,21,0,tau);g.fill();
  g.fillStyle='#ffce4e';g.rotate(.78);g.fillRect(-9,-2,18,18);
});
const wing=()=>texture('nbWing',g=>{
  g.fillStyle='#fff5db';g.strokeStyle='#bc915a';g.lineWidth=4;
  g.beginPath();g.moveTo(-114,67);g.quadraticCurveTo(-124,-41,110,-96);
  for(let i=0;i<4;i++)g.quadraticCurveTo(110-i*42,-29+i*31,45-i*42,-11+i*27);
  g.closePath();g.fill();g.stroke();
});
function flight(p,q,life,scale){
  for(let d=-1;d<=1;d++)sprite(d?wing():mail(),p,scale,life,(k,s)=>{
    s.position.lerpVectors(p,q,k);s.position.y+=Math.sin(k*Math.PI)*1.2;
    if(d){
      s.position.x+=d*scale*.69;s.position.y+=scale*.21;
      s.material.rotation=(d===1?0:Math.PI)+d*.49*Math.sin(k*22);
      s.scale.y*=d;
    }
  });
}
register('napo',2.04,.91,{
  nbS1(c){stagePlay(c,'nb:salute');team(b=>flight(point(c),b,.79,.38));},
  nbS2(c){stagePlay(c,'nb:duck');foes(b=>beam(at(b,.68,3),b,'#ffb441',.042,.66));},
  nbUlt(c){
    stagePlay(c,'nb:parcel');const p=at(point(c),0,1.84);
    cfSky('#4a2941',2.89,.57);cfFocus(p.x*.62,.49,-1.63,1.24);
    flight(at(p,-4,-1.04),p,1.18,1.15);
    cue(c,.93,()=>{cfFlash(p,'#ffe3aa',2);scatter(mail(),p,9,.4,.97,1.54);});
    cue(c,1.23,()=>team((q,i)=>cue(c,.065*i,()=>{
      flight(p,q,.79,.56);cue(c,.68,()=>{hoop(q,'#ffcf74',.89,.66);cfBurst(q,'#95ffb4',15,1.86);});
    })));
  }
},(c,t,o,h,a,b)=>{
  const egg=mesh(new THREE.SphereGeometry(.22,16,12),'#ffefcd',.33,(k,m)=>{
    m.position.copy(at(b,.62*(1-k),3.2*(1-k*k)));m.scale.y=1.33;m.rotation.z=k*6;
  });
  cue(c,.3,()=>{scatter(wing(),b,5,.37,.67);pulse(b,'#ffb03e',h);});
});
})();
