'use strict';
(()=>{
const {tau,at,point,team,cue,mesh,path,hoop,beam,cut,glow,pulse,motion,register}=Choreo;
motion('db:hush',.78,[[.22,{head:-.08,spine:.05}],[.45,{head:.11,armLR:.14,skirt:-.06,glow:.65}]]);
motion('db:night',.76,[[.23,{sy:.97,head:-.08}],[.61,{head:.07,y:.05,armLR:-.09,glow:.55}]]);
motion('db:eclipse',3.06,[[.17,{head:-.095,sy:.96}],[.32,{y:.15,skirt:.08}],[.55,{y:.26,armLR:.11,head:.12,glow:.5}],[.69,{y:.23,spine:-.05,glow:1}],[.79,{sy:.95,head:-.07,skirt:-.086}]]);
function eclipse(p,life,r){
  for(const dark of [false,true]){
    mesh(new THREE.CircleGeometry(r,72),dark?'#160e2e':'#ffe895',life,(k,m)=>{
      m.position.copy(p);m.scale.setScalar(cfFade(k));
      if(dark){m.position.x+=r*(1.42-2.55*k);m.position.y+=r*.13;}
    },dark?92:91);
  }
}
register('dobalina',2.23,.82,{
  dbS1(c){stagePlay(c,'db:hush');cfFlash(cfHand(c,'R'),'#ffd554',.9);},
  dbS2(c){stagePlay(c,'db:night');eclipse(point(c,1.17),.88,.46);},
  dbUlt(c){
    const p=point(c,1.49);stagePlay(c,'db:eclipse');cfSky('#090421',3.09,.96);cfFocus(p.x*.51,.49,-1.42,1.85);
    eclipse(p,2.23,1.25);hoop(p,'#ffcd66',1.37,2.29);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      cue(c,1.27+i*.029,()=>path([p,at(p,.51*Math.cos(a+.32),.51*Math.sin(a+.32)),at(p,1.21*Math.cos(a),1.21*Math.sin(a))],'#fffbba',.015,.83));
    }
    cue(c,1.91,()=>{cfFlash(p,'#ffe293',3.9);team((b,i)=>{for(let j=0;j<4;j++){
      const q=at(p,Math.cos(i+j)*.96,Math.sin(i+j)*.94);
      mesh(new THREE.OctahedronGeometry(.18),'#ffdb7c',.94,(k,m)=>{
        m.position.lerpVectors(q,b,k*k);m.rotation.set(k*3,i,k*8);m.scale.y=1.82;
      });
    }});});
  }
},(c,t,o,h,a,p)=>{
  if(o.chase){
    if(cfOnce('dbChase',145/timeScale()))stagePlay(c,'db:hush');
    for(const d of [-1,1])beam(at(p,d,2.4),p,'#ffdb59',.072,.34);
    cue(c,.18,()=>pulse(p,'#ffe896',h));
  }else{cut(p,'#f5d67e',.63);pulse(p,'#ffce6d',h);}
});
})();
