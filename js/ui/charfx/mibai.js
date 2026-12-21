'use strict';
(()=>{
const {point,team,foes,cue,path,arc,pulse,motion,register}=Choreo;
const {motif,travel,spin,burst}=StageProps;
const inks=['#00c3ff','#ff3284','#ffcc26'];
function paint(i){return motif('oil'+i,[inks[i],'M-119 29L-48 2Q-77 -34 -106 -62L-36 -32Q-10 -104 20 -41L46 -113L39 -27Q66 -47 108 -17L55 4L102 77L24 37Q-12 104 -38 54L-94 83L-48 32Z'],['#fffbd7','M-28 -9Q-15 -31 6 -24',8]);}
motion('mb:dab',.81,[[.24,{armLL:.19,y:.074}],[.51,{armLL:-.17,head:.11}]]);
motion('mb:stroke',.71,[[.2,{spine:.11,armUL:.12}],[.48,{x:.115,spine:-.13,armUL:-.17}]]);
motion('mb:mural',3.01,[[.13,{y:.15,armUL:.15}],[.28,{y:.04,head:.11}],[.43,{y:.19,armUR:-.13}],[.58,{armUL:.12,skirt:.15}],[.71,{spine:-.15,x:.19,armLL:-.2}],[.89,{sy:.94}]]);
register('mibai',2.19,.82,{
 mbS1(c){stagePlay(c,'mb:dab');team((q,i)=>travel(paint(i%3),cfHand(c),q,.67,.68,.71));},
 mbS2(c){stagePlay(c,'mb:stroke');arc(cfHand(c),point(T()),inks[1],.67,.074,.58);},
 mbUlt(c){
  stagePlay(c,'mb:mural');const a=cfHand(c),b=point(T());cfSky('#30386a',2.89);cfFocus(a.x*.52,.26,-1.28,1.32);
  inks.forEach((col,i)=>cue(c,.33*i,()=>{
   for(let n=0;n<4;n++)path(Array.from({length:25},(_,j)=>a.clone().lerp(b,j/24).add(new THREE.Vector3(0,Math.sin(j*.25+i*2)*(1.24+n*.064),.06*n))),col,n?.016:.089,1.78,.66);
  }));
  cue(c,1.65,()=>{cfFocus(.8,.17,-1.1,.94);foes((q,i)=>spin(paint(i%3),q,2.25,.86,1));});
 }
},(c,t,o,h,a,p)=>{inks.forEach((col,i)=>burst(paint(i),p,o.ult?6:2));pulse(p,inks[0],h);});
})();
