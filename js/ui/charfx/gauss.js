'use strict';
(()=>{
const {tau,sat,at,point,foes,cue,sprite,arc,hoop,beam,cut,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('gs:tear',.56,[[.23,{head:.075,sy:.98}],[.46,{x:.065,spine:-.08,skirt:.08,glow:.72}],[.78,{head:-.06}]]);
motion('gs:promise',.77,[[.28,{head:-.135,spine:.075}],[.55,{y:.075,glow:.62,head:.05}]]);
motion('gs:stare',2.93,[[.13,{head:-.14,sy:.96}],[.34,{head:-.09,y:.12,skirt:.085}],[.49,{y:.23,spine:.055}],[.65,{y:.25,head:.135,glow:.75}],[.77,{head:-.1,spine:-.06,y:.085,glow:1}],[.86,{sy:.96}]]);
const eye=()=>texture('onyxEye',g=>{
  g.beginPath();g.moveTo(-122,0);g.quadraticCurveTo(0,-137,122,0);g.quadraticCurveTo(0,137,-122,0);
  g.fillStyle='#140d2e';g.strokeStyle='#c59bff';g.lineWidth=5;g.fill();g.stroke();g.clip();
  const r=g.createRadialGradient(0,0,17,0,0,66);
  r.addColorStop(0,'#ff98c7');r.addColorStop(.45,'#994bf3');r.addColorStop(1,'#331675');
  g.fillStyle=r;g.beginPath();g.arc(0,0,64,0,tau);g.fill();
  for(let j=0;j<36;j++){g.rotate(tau/36);g.fillStyle='#fddcff93';g.fillRect(-1,33,2,11+j%4*4);}
  g.fillStyle='#100719';g.beginPath();g.ellipse(0,0,14,55,0,0,tau);g.fill();
  g.fillStyle='#fff';g.beginPath();g.arc(-19,-27,9,0,tau);g.fill();
});
const vow=()=>texture('oathHeart',g=>{
  g.fillStyle='#da5fbb';g.strokeStyle='#ffd4fb';g.lineWidth=7;
  g.beginPath();g.moveTo(0,102);g.bezierCurveTo(-224,-30,-68,-155,0,-62);g.bezierCurveTo(68,-155,224,-30,0,102);g.fill();g.stroke();
  g.strokeStyle='#2c103f';g.beginPath();g.moveTo(0,-62);g.lineTo(-13,-8);g.lineTo(18,6);g.lineTo(-4,78);g.stroke();
});
register('gauss',2.17,.8,{
  gsS1(c){stagePlay(c,'gs:tear');glow(point(c),'#e588fe',1,.41);},
  gsS2(c){stagePlay(c,'gs:promise');const a=point(c),b=point(c.bond)||a;
    arc(a,b,'#ffaae6',.81,.026,.85);for(let i=0;i<2;i++)hoop(at(a,i*.26,.28,.35),'#fff6ae',.29,.76);},
  gsUlt(c){
    const a=point(c);stagePlay(c,'gs:stare');cfSky('#09021c',2.92,.98);cfFocus(a.x*.64,.44,-1.96,1.24);
    const iris=at(a,0,1.88,-.46);
    sprite(eye(),iris,3.51,2.52,(k,s)=>{
      s.scale.y*=sat((k-.09)*5)*(1-.93*Math.exp(-((k-.49)**2)*700));
    },1,250);
    cue(c,1.14,()=>{cfFocus(.62,.27,-.75,1.47);foes((q,i)=>{
      const p=at(q,0,1.36);
      cue(c,.09*i,()=>{
        sprite(eye(),p,1.59,1.28,(k,s)=>{s.scale.y*=sat(5*k)*(1-sat((k-.67)*6));});
        cue(c,.63,()=>beam(p,q,'#bf58ff',.14,.48));
      });
    });});
  }
},(c,t,o,h,a,p)=>{
  if(o.ult){scatter(vow(),p,6,.31,.8);cut(p,'#bc68ff',1.26);pulse(p,'#dd79ff',h);return;}
  if(o.chase&&cfOnce('gsChasePose',160/timeScale()))stagePlay(c,'gs:tear');
  sprite(vow(),a,.71,.33,(k,s)=>{s.position.lerpVectors(a,p,k);s.position.y+=Math.sin(k*Math.PI)*.59;});
  cue(c,.28,()=>{cut(p,'#ffa7ee',.87,.78);pulse(p,'#d957c2',h,.76);});
});
})();
