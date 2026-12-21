'use strict';
(()=>{
const {sat,at,point,team,cue,mesh,path,beam,glow,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const die=motif('dice',['#ffe4a4','M-90 -90H90V90H-90Z'],['#714021','M-75 -75H75V75H-75Z',6],['#472437','M-52 -49H-46M46 49H52M-52 49H-46M46 -49H52M-3 0H3',24]);
function frame(p,r,t){
 for(let x of [-1,1])for(let y of [-1,1]){
  const a=at(p,x*r,y*r*.68,.72);
  path([at(a,-.33*x),a,at(a,0,-.27*y)],'#fff3b7',.025,t);
 }
}
motion('hr:roll',.76,[[.24,{armLR:.18}],[.56,{head:-.09,armLR:-.12}]]);
motion('hr:flash',.7,[[.39,{spine:-.13}],[.48,{x:-.05,head:.11}]]);
motion('hr:shutter',2.91,[[.16,{sy:.89}],[.32,{x:.11,head:-.11}],[.51,{head:.08,x:-.09}],[.66,{spine:-.11}],[.75,{spine:.09,glow:.82}]]);
register('horace',2.12,.79,{
 hrS1(c){stagePlay(c,'hr:roll');travel(die,cfHand(c),at(point(c),1,-.6),.61,.72,.7,6);},
 hrS2(c){stagePlay(c,'hr:flash');E().slice(0,2).forEach(e=>frame(point(e),.81,.6));},
 hrUlt(c){
  stagePlay(c,'hr:shutter');const a=point(c),p=point(T());cfFocus(a.x*.72,0,-1.75,.91);cfSky('#211925',2.68);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   mesh(new THREE.PlaneGeometry(.97,.97),(i+j)%2?'#593638':'#ffd786',2.46,(k,m)=>{
    m.rotation.x=-Math.PI/2;m.position.set(i-3,.04,j-1.5);m.scale.setScalar(sat(k*5-i*.33));
   },31);
  }
  cue(c,.81,()=>{cfFocus(p.x*.54,.06,-1.32,1.38);frame(p,2,1.46);frame(p,1.23,1.13);});
  cue(c,1.5,()=>team(q=>frame(q,.71,1.08)));
  cue(c,2.04,()=>{cfFlash(p,'#fffde1',5,.38);team(q=>burst(die,q,3));});
 }
},(c,t,o,h,a,b)=>{beam(a,b,'#ffec98',.048,.27);pulse(b,'#ffdc5f',h);});
})();
