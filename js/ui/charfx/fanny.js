'use strict';
(()=>{
const {sat,at,point,team,foes,cue,sprite,hoop,pulse,motion,register}=Choreo;
const {motif,travel}=StageProps;
const wave=motif('surf',['#1462c7','M-121 100Q-83 69 -63 -14C-23 -144 110 -115 110 -9Q77 -80 35 -28Q-10 27 119 99Z'],['#21cefc','M-110 96Q-63 32 -41 -27Q-13 -91 54 -74Q-42 -41 66 95Z'],['#edffff','M-80 6C-36 -129 106 -131 112 -4Q94 -25 90 8Q78 -17 65 4Q81 -55 18 -49Q-41 -52 -80 6M-72 102Q-27 7 -15 57L14 32L9 72L76 102Z']);
function tide(p){hoop(at(p,0,-.81),'#6afaff',.92,.67,true);}
function card(c){tide(point(c));}
motion('fn:foam',.82,[[.26,{y:.11,head:.12}],[.61,{sy:.93,skirt:-.12}]]);
motion('fn:surge',.74,[[.15,{x:-.06}],[.4,{y:.16,x:.14,armLL:.15}],[.66,{sy:.91}]]);
motion('fn:break',3,[[.14,{sy:.93}],[.32,{y:.25,skirt:.13}],[.45,{y:.33,head:.12}],[.59,{x:.28,y:.18,armUL:-.16}],[.74,{sy:.88,x:.24}],[.9,{x:.09}]]);
register('fanny',2.21,.79,{
 fnC0:card,fnC1:card,
 fnS1(c){stagePlay(c,'fn:foam');team(tide);},
 fnS2(c){stagePlay(c,'fn:surge');foes(q=>travel(wave,at(q,-1),q,1.31,.58));},
 fnUlt(c){
  stagePlay(c,'fn:break');cfSky('#042753',2.88,.94);cfFocus(-1.19,.07,-1.34,1.14);
  for(let i=0;i<5;i++)cue(c,i*.14,()=>{
   const p=new THREE.Vector3(-5.2,1.06,i*.92-2);
   sprite(wave(),p,3.74,2.18,(k,m)=>{
    m.position.x+=11*k;m.position.y+=.51*Math.sin(k*7+i);
    m.scale.y*=sat(k*5)*(.87+.25*Math.sin(6*k));
   },1.31,i<2?231:5300);
  });
  cue(c,1.1,()=>cfFocus(1.22,.22,-.82,1.48));
 }
},(c,t,o,h,a,b)=>{cfBurst(b,'#beffff',24,3,.25);tide(b);pulse(b,'#089aff',h,o.ult?1.53:.81);});
})();
