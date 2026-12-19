'use strict';
(()=>{
const {tau,at,point,team,cue,path,beam,pulse,motion,register}=Choreo;
const {motif,travel,spin,burst}=StageProps;
const star=motif('fortuneStar',['#ffc459','M0 -112L29 -35L109 -32L50 18L66 99L0 54L-66 99L-50 18L-109 -32L-29 -35Z'],['#fff7dc','M0 -87L4 0L-86 -25L-21 -23ZM0 0L83 -24L35 14L49 72ZM0 0L-49 72L0 36Z']);
motion('hn:rise',.84,[[.18,{x:-.06}],[.54,{x:.15,y:.14,armLR:.13}]]);
motion('hn:fall',.81,[[.27,{x:-.11,y:.14}],[.6,{x:-.19,sy:.91,skirt:.14}]]);
motion('hn:orbit',3.12,[[.2,{armLL:.14,head:.13}],[.43,{y:.21,skirt:.09}],[.62,{y:.31,spine:.09}],[.73,{x:.14,spine:-.11,armLL:-.23}],[.84,{sy:.94}]]);
register('haina',2.3,.82,{
 hnS1(c){stagePlay(c,'hn:rise');team(p=>travel(star,p,at(p,0,1.15),.44,.68,0,2));},
 hnS2(c){stagePlay(c,'hn:fall');burst(star,point(c),6,.49);},
 hnUlt(c){
  stagePlay(c,'hn:orbit');cfSky('#100937',3.04,.96);const a=point(c),b=point(T()),p=at(b,-1,2.18);
  cfFocus(-.21,.41,.38,1.54);
  const pts=Array.from({length:9},(_,i)=>at(a,Math.cos(i*tau/9)*1.86,Math.sin(i*tau/9)*1.65));
  path([...pts,pts[0]],'#9773fd',.019,1.57,.52);
  pts.forEach((q,i)=>{spin(star,q,.56,1.1,1.25);cue(c,.81+.057*i,()=>travel(star,q,p,.52,.65,.73,5));});
  cue(c,1.63,()=>{cfFocus(b.x*.61,.32,-1.65,1.23);travel(star,p,b,2.19,.79,.41,3);beam(p,b,'#fff394',.12,.82);});
 }
},(c,t,o,h,a,b)=>{burst(star,b,13,.58);pulse(b,'#ffdb72',h,1.56);threeShake(.33);});
})();
