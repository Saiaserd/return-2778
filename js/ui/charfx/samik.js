'use strict';
(()=>{
const {at,point,foes,cue,arc,hoop,glow,pulse,motion,register}=Choreo;
const {motif,travel}=StageProps;
const bomb=motif('waterBomb',['#ffcf6d','M-7 -56Q2 -118 73 -97',14],['#193b89','M-26 -48V-74H26V-48A78 78 0 1 1 -26 -48'],['#56efff','M-67 13Q-51 -40 12 -36L-16 -17Z M-62 52Q14 99 69 15Q55 127 -62 52'],['#fff599','M70 -113L75 -99L102 -95L79 -86L68 -65L62 -88L41 -96L65 -100Z']);
motion('sk:pull',.8,[[.26,{x:.08,spine:-.08}],[.53,{x:-.09,armUL:.16}]]);
motion('sk:aim',.75,[[.37,{sy:.92,head:-.14}],[.58,{glow:.91}]]);
motion('sk:toss',2.93,[[.14,{x:-.08,armLL:.16}],[.25,{sy:.86}],[.38,{y:.22,armUL:-.23,x:.14}],[.57,{sy:.93}],[.68,{head:.09,x:-.07}],[.77,{x:-.19,spine:.12}]]);
register('samik',2.07,.86,{
 skS1(c){stagePlay(c,'sk:pull');cfFlow(point(T()),cfHand(c),'#22faff',23,.56);},
 skS2(c){stagePlay(c,'sk:aim');hoop(point(T()),'#5fdfff',.64,.7);},
 skUlt(c){
  stagePlay(c,'sk:toss');const a=cfHand(c);cfFocus(a.x*.74,0,-2,1.16);cfSky(c.echo?'#421e68':'#0b234c',2.88);
  travel(bomb,a,at(a,1.6,4),1.02,1.24,-1,5);
  cue(c,1.06,()=>{cfFocus(1.32,.18,-1.28,1.39);foes(q=>{
    for(let i=-1;i<=1;i++)travel(bomb,at(q,i*1.45,4.2),at(q,i*.31),i?.67:1.39,1.14,1,i*6);
    hoop(at(q,0,-.7),'#5afaff',1,1.16,true);
  });});
 }
},(c,t,o,h,a,b)=>{
 if(!o.ult){travel(bomb,a,b,.48,.34,.5,3);cue(c,.29,()=>pulse(b,'#5bd6ff',h));return;}
 for(let i=0;i<7;i++)arc(b,at(b,i*.36-1,-.66),i%2?'#2968fe':'#80ffff',1.5+.38*Math.sin(4*i),.059,.72);
 threeShake(.35);pulse(b,'#68ddff',h,1.54);
});
})();
