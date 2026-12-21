'use strict';
(()=>{
const {at,point,team,foes,cue,sprite,mesh,hoop,cut,pulse,motion,register}=Choreo;
const {motif,travel}=StageProps;
const raven=motif('carrion',['#110e2b','M0 -18L13 -35L32 -29L17 -23L16 -7Q57 -72 120 -95L92 -47L114 -51L83 -22L100 -21L51 6L17 12L32 58L0 44L-24 60L-10 15Q-55 5 -105 -16L-77 -14L-113 -41L-85 -34L-120 -86Q-58 -73 0 -18'],['#9160f6','M-98 -68L-13 -6L-75 -31L-39 -18L-54 -10L-13 3L0 22L16 -3L87 -56L34 -27L91 -77L2 -10Z']);
motion('dm:veil',.84,[[.4,{head:-.13,armLL:.12,skirt:.09}]]);
motion('dm:claw',.68,[[.19,{spine:.08}],[.45,{armLR:-.19,x:.11}]]);
motion('dm:murder',3.03,[[.22,{head:-.12,armLL:.13}],[.43,{y:.18,skirt:.12}],[.59,{armUR:-.2,y:.22}],[.74,{sy:.9,x:.1}],[.9,{head:.12}]]);
register('duming',2.27,.76,{
 dmS1(c){stagePlay(c,'dm:veil');team(p=>travel(raven,at(p,-.61),at(p,.46,1.12),.67,.74,.4));},
 dmS2(c){stagePlay(c,'dm:claw');foes(p=>{for(let i=-1;i<=1;i++)cut(at(p,i*.22),'#763fe6',-1,.72);});},
 dmUlt(c){
  stagePlay(c,'dm:murder');const p=point(c);cfSky('#160d32',3,.97);cfFocus(p.x*.66,.44,-1.5,1.49);
  mesh(new THREE.CircleGeometry(1.36,58),'#c7aeff',2.49,(k,m)=>m.position.copy(at(p,1,1.61,-2)),54);
  for(let i=0;i<23;i++)cue(c,i*.043,()=>sprite(raven(),p,.78+i%4*.12,1.84,(k,m)=>{
   const a=k*7+i*2.4;m.position.x+=Math.cos(a)*1.41+7*k**3;m.position.y+=1.22+Math.sin(a)*.73-k**4*1.42;
   m.scale.y*=.4+.63*Math.sin(k*29+i);m.material.rotation=.34*Math.cos(a);
  }));
  cue(c,1.51,()=>{cfFocus(.91,0,-1.2,1.32);foes(q=>hoop(at(q,0,-.78),'#ad72ff',.94,1.35,true));});
 }
},(c,t,o,h,a,b)=>{travel(raven,a,b,.79,.34,.76);cue(c,.26,()=>pulse(b,'#a759ff',h));});
})();
