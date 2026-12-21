'use strict';
(()=>{
const {tau,sat,at,point,team,cue,sprite,path,cut,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const ace=motif('rubyAce',['#ffefd5','M-71 -108H71V108H-71Z'],['#831229','M-64 -100H64V100H-64Z',5],['#db1035','M0 -63L41 0L0 63L-41 0Z M-47 -90L-37 -76L-47 -62L-57 -76Z M47 90L37 76L47 62L57 76Z']);
motion('mk:deal',.79,[[.31,{head:.12,armLR:.15}],[.6,{armLR:-.14}]]);
motion('mk:snap',.63,[[.22,{x:-.05}],[.49,{armUR:-.16,x:.11,spine:-.08}]]);
motion('mk:bluff',2.72,[[.14,{head:-.09,armUR:.12}],[.32,{spine:-.15,head:-.12}],[.52,{spine:.06,armLR:-.17}],[.69,{x:.15,armUR:-.2}],[.9,{x:-.08}]]);
register('mick',1.91,.81,{
 mkS1(c){stagePlay(c,'mk:deal');burst(ace,point(c),5,.57);},
 mkS2(c){stagePlay(c,'mk:snap');team(q=>travel(ace,point(c),q,.43,.56,.26,3));},
 mkUlt(c){
  stagePlay(c,'mk:bluff');const a=point(c),b=point(T());cfSky('#300615',2.61,.94);cfFocus(a.x*.65,.18,-2,1.02);
  for(let i=-4;i<=4;i++){
   const t=i*.34; sprite(ace(),a,1.25,2,(k,m)=>{
    const u=sat((k-.48-i*.019)*2.64);
    m.position.lerpVectors(at(a,1.41*Math.sin(t),1.34*Math.cos(t),.32),b,u);
    m.material.rotation=-t*(1-u)+u*tau;
   });
  }
  cue(c,1.18,()=>{cfFocus(b.x*.66,0,-2.2,1.14);path([[0,1.46],[1,0],[0,-1.46],[-1,0],[0,1.46]].map(([x,y])=>at(b,x,y,.51)),'#ff2547',.039,1.16);});
 }
},(c,t,o,h,a,b)=>{if(o.ult){cut(b,'#fb1436',1.16,2);burst(ace,b,9,.61);pulse(b,'#ff2741',h,1.26);}
 else{travel(ace,a,b,.62,.31,.06,5);cue(c,.24,()=>pulse(b,'#f93d45',h));}});
})();
