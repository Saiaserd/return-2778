'use strict';
(()=>{
const {at,point,team,foes,cue,sprite,pulse,motion,register}=Choreo;
const {motif,travel,rain,burst}=StageProps;
const coin=motif('oldCash',['#f3ac30','M-99 0A99 99 0 1 1 99 0A99 99 0 1 1 -99 0M-28 -28H28V28H-28Z'],['#fff4a3','M-84 0A84 84 0 1 1 84 0A84 84 0 1 1 -84 0M-36 -36H36V36H-36Z',9],['#ac451c','M-60 -12V12M60 -12V12M-12 -60H12M-12 60H12',12]);
motion('be:pay',.71,[[.25,{armLR:.17}],[.47,{x:.12,spine:-.09}]]);
motion('be:collect',.79,[[.3,{x:.11,armUL:-.09}],[.63,{x:-.1,head:.12}]]);
motion('be:fortune',2.98,[[.16,{head:.11,sy:.94}],[.35,{armLL:.17,y:.09}],[.51,{skirt:.11,spine:.09}],[.67,{x:.18,sy:.92,armLL:-.2}],[.85,{head:-.11}]]);
register('belle',2.14,.84,{
 beS1(c){stagePlay(c,'be:pay');travel(coin,cfHand(c),point(T()),.66,.42,.62,4);},
 beS2(c){stagePlay(c,'be:collect');foes((q,i,u)=>{if(u.gem)team(p=>travel(coin,q,p,.43,.69,.62,4));});},
 beUlt(c){
  stagePlay(c,'be:fortune');const a=point(c),b=point(T());cfSky('#093027',2.9);cfFocus(a.x*.48,.21,-1.2,1.21);
  rain(c,coin,a,19,1.13,.53,1.04);
  foes(q=>{for(let i=-1;i<=1;i++)travel(coin,q,at(b,0,2),.65,1.54,1.5,i*5);});
  cue(c,1.17,()=>{cfFocus(b.x*.59,0,-1.76,1.51);
   sprite(coin(),at(b,0,2),2.49,1.21,(k,m)=>{m.position.y-=2.74*k**3;m.material.rotation=k*3;});
  });
 }
},(c,t,o,h,a,p)=>{if(o.ult)threeShake(.4);burst(coin,p,o.ult?14:4,.44);pulse(p,'#ffbf38',h);});
})();
