'use strict';
(()=>{
const {tau,at,point,team,cue,hoop,glow,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const bear=motif('teddy',['#512851','M-92 -28A31 31 0 1 1 -44 -66Q0 -88 44 -66A31 31 0 1 1 92 -28Q104 57 0 69Q-104 57 -92 -28Z'],['#e9abeb','M-79 -9Q-77 -66 0 -59Q77 -66 79 -9Q79 55 0 53Q-79 55 -79 -9'],['#351433','M-51 -24L-25 2M-51 2L-25 -24M30 -13L43 -13M-10 11L0 20L10 11',9],['#ff568b','M0 74L-49 52V105L0 84L49 105V52Z']);
motion('loli:hide',.77,[[.25,{sy:.91,head:-.11}],[.59,{head:.11,armLR:.1}]]);
motion('loli:hug',.83,[[.33,{armLR:-.1,armLL:.1,head:.08}],[.55,{y:.07,glow:.4}]]);
motion('loli:gift',3,[[.21,{head:.14,sy:.95}],[.37,{spine:-.12,armLL:.16}],[.57,{y:.14,skirt:.13}],[.73,{sy:.92,head:-.11}],[.88,{y:.05}]]);
register('lolita',2.2,.8,{
 loliS1(c){stagePlay(c,'loli:hide');team(p=>travel(bear,p,at(p,0,1.37),.71,.7,0,.36));},
 loliS2(c){stagePlay(c,'loli:hug');team(p=>glow(p,'#ffbaff',1.84,.71));},
 loliUlt(c){
  const p=point(c),b=point(aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c,1.12);
  stagePlay(c,'loli:gift');cfSky('#40133e',2.91);cfFocus(p.x*.78,.14,-2,1.3);
  for(let i=-3;i<=3;i++)travel(bear,at(p,i*.58,3.4),at(p,i*.58,1.42+.09*i*i),.65,1.3,-.6,i*.16);
  cue(c,.94,()=>{cfFocus(b.x*.71,.25,-1.78,1.65);travel(bear,p,b,1.34,1.37,1.76,tau);});
  cue(c,2.14,()=>{burst(bear,b);hoop(b,'#ffbbef',.92,.75);});
 }
});
})();
