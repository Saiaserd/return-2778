'use strict';
(()=>{
const {at,point,team,cue,sprite,path,hoop,cut,glow,pulse,motion,register}=Choreo;
const red='#ff3b32',jade='#36efac';
motion('lm:palm',.65,[[.23,{sy:.94,x:-.08}],[.42,{x:.19,armLL:.19,spine:-.12}],[.71,{x:.06}]]);
motion('lm:sweep',.74,[[.16,{armLR:.14}],[.52,{sy:.89,skirt:.17,head:.09}]]);
motion('lm:balance',2.87,[[.18,{armLL:.16,sy:.95}],[.38,{armLR:-.15,spine:.07}],[.56,{sy:.89,head:-.09}],[.72,{x:.16,armLL:-.2,glow:1}],[.87,{x:.05}]]);
register('limobai',2.05,.82,{
 lmS1(c){stagePlay(c,'lm:palm');hoop(cfHand(c),red,.47,.44);},
 lmS2(c){stagePlay(c,'lm:sweep');cut(point(c),jade,.11,.84,.49);},
 lmUlt(c){
  stagePlay(c,'lm:balance');const p=point(c),{atk,deb}=state.castCount;
  cfFocus(p.x*.8,.11,-2.2,2.24);cfSky('#201117',2.8);
  for(const [i,col] of [[1,red],[-1,jade]]){
   path(Array.from({length:42},(_,j)=>at(p,i*Math.cos(j*.15)*1.55,i*Math.sin(j*.15)*1.33,j*.02)),col,.059,2,.73);
   sprite(T3.glowTex,p,1.14,1.94,(k,m)=>{m.material.color.set(col);m.position.x+=i*(1-k)*2*Math.cos(k*8);m.position.y+=i*(1-k)*1.6*Math.sin(k*8);});
  }
  cue(c,1.91,()=>{const col=atk===deb?'#ffdb8a':atk>deb?red:jade;cfFlash(p,col,3,.42);team(q=>hoop(at(q,0,-.81),col,.8,.79,true));});
 }
},(c,t,o,h,a,p)=>{const col=o.skey==='lmS2'?jade:red;cut(p,col,col===red?.75:-.31);pulse(p,col,h);});
})();
