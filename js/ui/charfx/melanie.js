'use strict';
(()=>{
const {tau,at,point,team,cue,mesh,hoop,beam,glow,pulse,motion,register}=Choreo;
const gold='#ffca52';
function halo(p,r,life){
 hoop(p,gold,r,life);
 for(let i=0;i<16;i++){
  const t=i*tau/16;
  mesh(new THREE.ConeGeometry(.059*r,r*(i%2?.38:.86),4),i%2?gold:'#fff1a2',life,(k,m)=>{
   const a=t+k*.81;m.rotation.z=a;m.position.copy(at(p,-Math.sin(a)*r*1.33,Math.cos(a)*r*1.33));
  },350);
 }
}
motion('me:halo',.81,[[.41,{y:.14,head:.09,glow:.84}]]);
motion('me:lock',.81,[[.22,{armLL:.11}],[.55,{spine:-.1,armLR:-.15}]]);
motion('me:dawn',3.14,[[.16,{head:-.09,sy:.96}],[.4,{y:.22,skirt:-.1}],[.63,{y:.35,armUL:.12,armUR:-.12,glow:1}],[.86,{y:.13}]]);
register('melanie',2.29,.85,{
 meS1(c){stagePlay(c,'me:halo');halo(point(c,1),.34,.77);},
 meS2(c){stagePlay(c,'me:lock');halo(point(T()),.61,.8);},
 meUlt(c){
  stagePlay(c,'me:dawn');const a=point(c),p=at(a,0,1.28,-1.18);
  cfSky('#592941',3.1);cfFocus(a.x*.66,.25,-1.73,1.45);
  halo(p,1.52,2.77);glow(p,gold,3.22,2.94);
  team((q,i)=>cue(c,.39+.19*i,()=>cfFlow(q,p,gold,26,.85)));
  cue(c,1.49,()=>{cfFocus(-.8,.28,.12,1.37);for(let i=-6;i<=6;i++)beam(p,at(a,i*1.4,-1.21),i%2?gold:'#fff3ae',.11,1.35);});
  cue(c,2.21,()=>cfFlash(p,'#fff7b9',5,.61));
 }
},(c,t,o,h,a,b)=>{beam(a,b,gold,.077,.34);pulse(b,gold,h);});
})();
