'use strict';
(()=>{
const {sat,at,point,foes,cue,mesh,path,hoop,glow,pulse,motion,register}=Choreo;
motion('ls:stomp',.78,[[.16,{y:.12,legLL:.16,head:.08}],[.4,{sy:.895,spine:-.13,glow:.75}],[.7,{sy:1.017,head:-.08}]]);
motion('ls:lock',.77,[[.23,{spine:.09,head:-.11}],[.5,{spine:-.08,x:.04,armLR:-.075,glow:.7}]]);
motion('ls:trap',2.9,[[.12,{head:.15,spine:.08}],[.34,{sy:.94,head:-.1}],[.48,{skirt:.12,armUL:.07}],[.6,{y:.21,legLL:.21,head:.12}],[.69,{y:.15,glow:.76}],[.76,{sy:.86,spine:-.13,skirt:-.08,glow:1}],[.87,{sy:1.02}]]);
function cage(p,r,life){
  for(let d of [-1,1]){
    const pts=Array.from({length:32},(_,j)=>{
      const a=j*.25,radius=r*(1-.36*j/31);return at(p,Math.cos(a)*d*radius,j*.076,Math.sin(a)*radius*d);
    });
    path(pts,d===1?'#8dd434':'#873bd4',.052,life,.63);
    for(let i=4;i<31;i+=5){
      mesh(new THREE.ConeGeometry(.084,.36,5),'#c2fa5d',life,(k,m)=>{
        m.position.copy(pts[i]);m.rotation.z=d*1.03;m.scale.setScalar(sat(k*5-i*.1));
      });
    }
  }
}
register('lindsay',2.2,.76,{
  lsS1(c){stagePlay(c,'ls:stomp');const q=point(T(),0);if(q)cfCrack(point(c,0),q,'#99ee37',.66);},
  lsS2(c){stagePlay(c,'ls:lock');cfPoly(point(c),4,'#ad5aff',{from:1.41,to:.1,life:.47});},
  lsUlt(c){
    const a=point(c,0);stagePlay(c,'ls:trap');cfSky('#160b2b',2.96,.93);cfFocus(a.x*.64,-.16,-1.9,.93);
    for(let i=0;i<3;i++)cue(c,i*.18,()=>hoop(a,'#a7ef44',1.7,.67,true));
    cue(c,.83,()=>{cfFocus(1.26,.02,-.98,1.61);foes((b,i)=>{
      cfCrack(a,b,'#ae63ff',1.33,.08);
      cue(c,.31+.082*i,()=>cage(b,.85,1.62));
    },0);});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){pulse(b,'#9cea30',h,1.16);if(cfOnce('lsThorn'))threeShake(.5);}
  else if(o.skey==='lsS1'){cfRock(b.x,b.z,{h:1.34,gi:.25});pulse(b,'#b8ff58',h);}
  else{cfPoly(b,4,'#af65ff',{from:1.25,to:.12,life:.38});cue(c,.31,()=>pulse(b,'#a8ee34',h));}
});
})();
