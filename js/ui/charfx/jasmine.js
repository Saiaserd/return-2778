'use strict';
(()=>{
const {at,point,team,foes,cue,path,cut,glow,pulse,motion,register}=Choreo;
const {motif,spin,burst}=StageProps;
const flower=motif('jasmine',['#fffde8','M0 -21Q-73 -108 0 -115Q56 -108 22 -20Q113 -76 107 -13Q108 41 23 8Q110 78 51 98Q0 109 0 21Q-8 123 -67 91Q-103 55 -24 7Q-124 27 -106 -34Q-85 -79 0 -21'],['#ffcf39','M-20 0A20 20 0 1 1 20 0A20 20 0 1 1 -20 0']);
function bolt(a,b,w=.05){
 const pts=Array.from({length:13},(_,i)=>{const p=a.clone().lerp(b,i/12);if(i&&i<12){p.y+=rnd2(-.29,.29);p.x+=rnd2(-.24,.24);}return p;});
 path(pts,'#ffcb00',w,.37,.13);path(pts.map(p=>at(p,0,0,.05)),'#ffffe9',w*.45,.33,.11);
}
motion('js:find',.64,[[.32,{sy:.89,spine:-.09}],[.53,{x:.16}]]);
motion('js:step',.74,[[.14,{x:-.15}],[.28,{x:.22,skirt:.12}],[.57,{x:-.07}],[.71,{x:.16}]]);
motion('js:swap',2.73,[[.16,{sy:.84,spine:-.14}],[.33,{x:.33,glow:1}],[.45,{x:-.14,sy:.91}],[.61,{x:.27,y:.16}],[.7,{x:.42,skirt:.17}],[.85,{x:.11,sy:.93}]]);
register('jasmine',1.98,.75,{
 jsS1(c){stagePlay(c,'js:find');spin(flower,point(T()),.86,.74,2);},
 jsS2(c){stagePlay(c,'js:step');team(q=>bolt(point(c),q,.025));},
 jsUlt(c){
  stagePlay(c,'js:swap');const a=point(c);cfSky('#172215',2.63,.96);cfFocus(a.x*.64,.15,-1.88,.76);
  burst(flower,a,13);let prev=a;
  foes((q,i)=>{const from=prev;prev=q;
   cue(c,.62+.21*i,()=>{bolt(from,q,.091);cut(q,'#faff58',i%2?.72:-.72,1.63);burst(flower,q);});
  });
  cue(c,.78,()=>cfFocus(.81,.23,-.7,1.51));
  cue(c,1.78,()=>foes(q=>bolt(at(q,.41,4),q,.104)));
 }
},(c,t,o,h,a,b)=>{if(!o.ult)bolt(a,b);burst(flower,b,6);pulse(b,'#ffe623',h,o.ult?1.29:.68);});
})();
