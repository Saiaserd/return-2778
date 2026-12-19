'use strict';
(()=>{
const {sat,at,point,foes,cue,sprite,hoop,beam,cut,glow,pulse,motion,register}=Choreo;
const {motif}=StageProps;
const gold='#ffce5b',fire='#ff4921';
const blade=motif('crownBlade',
 ['#973011','M-9 -113H9V-68L68 -86L52 -55L17 -45L13 83L0 124L-13 83L-17 -45L-52 -55L-68 -86L-9 -68Z'],
 ['#ffcb54','M-5 -107H5V-63L60 -79L44 -60L12 -49L10 82L0 117L-10 82L-12 -49L-44 -60L-60 -79L-5 -63Z'],
 ['#ffffdd','M-7 -45L2 -43L0 109L-7 80ZM-52 -73L-13 -60L-40 -63ZM52 -73L13 -60L40 -63Z'],
 ['#ab0d25','M0 -74L11 -60L0 -45L-11 -60Z']);
const lancet=motif('lancet',
 ['#8b1a20','M-57 122V-34Q-57 -78 0 -119Q57 -78 57 -34V122Z'],
 ['#ffb738','M-49 121V-34Q-49 -73 0 -111Q49 -73 49 -34V121M0 -110V122M-48 -37L48 25M48 -37L-48 25M-48 25L48 89M48 25L-48 89',4],
 ['#ffef9e','M0 -90L12 -55L35 -49L10 -43L0 -15L-10 -43L-35 -49L-12 -55Z']);
motion('ar:thrust',.69,[[.22,{sy:.96,head:-.09}],[.43,{x:.17,skirt:.12,glow:.66}],[.71,{x:.04}]]);
motion('ar:order',.78,[[.21,{head:.07,skirt:-.13}],[.43,{sy:.92,head:-.12}],[.63,{sy:1.02,glow:.7}]]);
motion('ar:coronation',3.14,[[.15,{head:-.14,sy:.97}],[.33,{head:.08,skirt:-.12,glow:.54}],[.52,{head:.15,skirt:.14,glow:.92}],[.66,{sy:1.04}],[.72,{sy:.9,head:-.14,glow:1}],[.84,{sy:1.012,skirt:-.1}]]);
function plunge(q,size,delay,c){
 cue(c,delay,()=>sprite(blade(),q,size,1.17,(k,m)=>{
  m.position.y+=3.12-3.05*sat(k/.67)**5;
  m.material.rotation=.17*(1-sat(k*2));
 }));
}
register('arthur',2.26,.88,{
 arS1(c){
  stagePlay(c,'ar:thrust');const a=point(c),b=point(T());
  sprite(blade(),a,1.54,.41,(k,m)=>{m.position.lerpVectors(a,b,sat(k*1.37));m.material.rotation=1.57;});
  beam(a,b,gold,.06,.44);
 },
 arS2(c){
  stagePlay(c,'ar:order');foes(p=>{
   sprite(blade(),p,1.33,.61,(k,m)=>{m.position.y+=1.64*(1-sat(k*2)**2);m.material.rotation=-.38;});
  });
 },
 arUlt(c){
  const a=point(c),stack=c.arAutoCast?0:c.sword;
  stagePlay(c,'ar:coronation');cfSky('#300b1c',3.08,.97);cfFocus(a.x*.72,.34,-2.16,1.39);
  for(let i=-3;i<=3;i++){
   const p=at(a,i*1.42,.68-.17*Math.abs(i),-2.08);
   sprite(lancet(),p,4.62,2.45,(k,m)=>{m.position.y-=4*(1-sat(k*4-Math.abs(i)*.16))**2;},.67,32);
  }
  // 主動大招的劍術每五層凝成一柄光劍，超過一圈時以亮度表現。
  const n=Math.min(10,Math.floor(stack/5));
  for(let i=0;i<n;i++){
   const r=(i-(n-1)*.5)*.29;
   const q=at(a,Math.sin(r)*1.83,Math.cos(r)*1.67);
   sprite(blade(),q,1.16,1.56,(k,m)=>{m.material.rotation=-r;m.position.y+=.23*Math.sin(k*4);});
  }
  glow(at(a,0,.12),gold,1.48+Math.min(stack,80)*.034,1.64);
  cue(c,1.27,()=>{cfFocus(1.24,.35,-1.35,1.67);foes(q=>{
   hoop(at(q,0,-.8),fire,.93,1.54,true);
   plunge(q,3.96,.2,c);
   cue(c,.83,()=>beam(at(q,0,4),at(q,0,-1),'#fff8ae',.23,.58));
  });});
 }
},(c,t,o,h,a,p)=>{
 if(o.ult){
  if(cfOnce('royalImpact',200/timeScale()))threeShake(.53);
  for(let i=-2;i<=2;i++)beam(at(p,0,-.79),at(p,i*.69,1.2-.47*Math.abs(i)),i%2?fire:gold,.074,.63);
  cut(p,gold,1.57,1.91,.5);pulse(p,fire,h,1.58);
 }else{cut(p,gold,o.skey==='arS1'?.06:-.96);pulse(p,fire,h,.86);}
});
})();
