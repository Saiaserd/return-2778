'use strict';
(()=>{
const {sat,at,point,team,foes,cue,mesh,path,hoop,cut,glow,pulse,motion,register}=Choreo;
const brass='#ffbd67';
function radio(p,n=3){
 for(let i=1;i<=n;i++)hoop(p,brass,i*.29,.74);
}
function send(c){radio(point(c),2);}
motion('mx:code',.79,[[.19,{head:.1,armLR:.11}],[.38,{head:-.08}],[.62,{head:.09}]]);
motion('mx:decode',.75,[[.38,{spine:-.1,x:.09}],[.67,{head:-.12}]]);
motion('mx:radio',2.87,[[.15,{sy:.95,head:-.09}],[.31,{head:.09,armLR:.13}],[.42,{head:-.05}],[.58,{x:.08,armLL:-.11}],[.74,{x:-.1,spine:.14,glow:.75}]]);
register('moss',2.09,.78,{
 mxC0:send,mxC1:send,
 mxS1(c){stagePlay(c,'mx:code');team(q=>radio(q,2));},
 mxS2(c){stagePlay(c,'mx:decode');foes(q=>{radio(q);cut(q,brass,-.91,.56);});},
 mxUlt(c){
  stagePlay(c,'mx:radio');const a=point(c),b=point(T());cfFocus(a.x*.68,.17,-1.81,1.03);cfSky('#261e25',2.73);
  radio(a,5);
  [...'...---...'].forEach((s,i)=>cue(c,.12*i,()=>{
   const q=at(a,.57*i,1.41);const w=s==='-'?.44:.13;
   mesh(new THREE.BoxGeometry(w,.13,.12),brass,1.94-i*.12,(k,m)=>m.position.lerpVectors(q,b,sat((k-.45)*2.1)));
  }));
  cue(c,1.12,()=>{cfFocus(.38,0,-.88,1.43);
   path(Array.from({length:73},(_,i)=>{const p=a.clone().lerp(b,i/72);p.y+=i%2?Math.sin(i*1.1)*.81:0;return p;}),'#ffdf98',.026,1.13,.68);
  });
  cue(c,2.04,()=>team(q=>radio(q,2)));
 }
},(c,t,o,h,a,b)=>{radio(b,4);pulse(b,brass,h,1.3);});
})();
