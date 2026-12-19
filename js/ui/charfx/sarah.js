'use strict';
(()=>{
const {at,point,team,foes,cue,mesh,hoop,glow,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const flame=motif('rescue',['#ff4818','M0 -117Q80 -46 43 -2L79 -34Q109 82 4 106Q-95 106 -78 -29L-44 1Q-60 -38 0 -117'],['#ffef7e','M0 90Q-57 75 -27 19L-16 40L13 -42Q72 65 0 90']);
const cross=motif('aid',['#ffe9b2','M-26 -86H26V-26H86V26H26V86H-26V26H-86V-26H-26Z']);
motion('sa:aid',.82,[[.2,{sy:.93}],[.45,{x:.16,skirt:.14,armLL:.13}],[.74,{x:.04}]]);
motion('sa:flare',.76,[[.24,{armUL:.18,spine:.08}],[.5,{armUL:-.22,x:.11}]]);
motion('sa:rescue',3,[[.18,{x:.1,sy:.92}],[.31,{y:.11,x:.21,skirt:.15}],[.45,{x:.3,sy:.88}],[.66,{armLL:.22,y:.04,glow:.92}],[.84,{spine:.12,x:-.09}]]);
register('sarah',2.17,.83,{
 saS1(c){stagePlay(c,'sa:aid');team(p=>{hoop(p,'#ff9031',.78,.78);travel(cross,p,at(p,0,.77),.6,.77);});},
 saS2(c){stagePlay(c,'sa:flare');travel(flame,cfHand(c),point(T()),.74,.38,.83);},
 saUlt(c){
  const p=point(c);stagePlay(c,'sa:rescue');cfFocus(p.x*.72,0,-2,1.22);cfSky('#300d14',2.98,.93);
  for(let i=-8;i<=8;i++)mesh(new THREE.BoxGeometry(.88,3.6,.71),'#321f30',2.68,(k,m)=>{
    m.position.set(i,.2+Math.sin(17*i)-k*k*2,-3.7);m.rotation.z=.16*Math.sin(i);
  },45);
  travel(flame,p,at(p,2,3.18),1.24,1.49,.69);cue(c,1.26,()=>{
   cfFocus(.32,.12,-.52,1.49);cfFlash(at(p,2,3),'#fff391',5,.71);
   foes(q=>{for(let i=-2;i<=2;i++)travel(flame,at(q,i*.3,-1),at(q,i*.43,1.3),1.09,1.32,-.93,i*.21);});
  });
 }
},(c,t,o,h,a,b)=>{burst(flame,b,o.ult?11:4,.58);pulse(b,'#ff6e19',h,o.ult?1.5:.81);});
})();
