'use strict';
(()=>{
const {at,point,cue,mesh,path,beam,glow,pulse,motion,register}=Choreo;
motion('so:jab',.64,[[.18,{x:-.04,spine:.09,sy:.965}],[.42,{x:.18,spine:-.14,armLR:.16,armLL:-.16,glow:.65}],[.66,{x:.05,head:-.045}]]);
motion('so:bob',.76,[[.17,{x:-.045,sy:.945}],[.32,{sy:1.025,armLR:.09}],[.52,{x:.04,sy:.94,spine:-.06}],[.73,{sy:1.02,glow:.57}]]);
motion('so:ko',2.54,[[.13,{sy:.91,x:-.055,head:-.08}],[.26,{x:.04,spine:-.09}],[.39,{x:-.09,spine:.11,sy:.945}],[.57,{x:-.16,sy:.87,head:-.12,armLL:.12,glow:.6}],[.66,{x:.08,sy:.98,armLR:.11}],[.72,{x:.26,spine:-.174,armLL:-.24,armLR:.23,glow:1}],[.86,{x:.12,spine:-.08}]]);
function punch(p,life){
  for(let i=0;i<3;i++)mesh(new THREE.TorusGeometry(.44,.025,5,44),'#c9ff59',life,(k,m)=>{
    m.position.copy(at(p,.54*i+k*.46,0,.32));m.rotation.y=1.03;m.scale.setScalar(.055+1.7*k);
  });
}
register('sos',1.85,.74,{
  soS1(c){stagePlay(c,'so:jab');punch(cfHand(c),.38);},
  soS2(c){stagePlay(c,'so:bob');const p=point(c,1.12);
    for(let i=-1;i<=1;i++)cue(c,(i+1)*.132,()=>cfPoly(at(p,i*.31),4,'#deff39',{from:.03,to:.145,life:.55}));},
  soUlt(c){
    const a=point(c),b=point(T());if(!a||!b)return;
    stagePlay(c,'so:ko');cfSky('#0b241c',2.51,.88);cfFocus(a.x*.74,-.18,-2.8,1.16);
    // 三道擂台繩從場地兩端拉緊
    for(let j=0;j<3;j++){
      const y=.48+j*.49;
      path([new THREE.Vector3(-8,y,-2.6),new THREE.Vector3(0,y-.13,-2.6),new THREE.Vector3(8,y,-2.6)],j===1?'#faf4d5':'#95c32d',.043,2.29,.22,110);
    }
    cue(c,1.12,()=>{cfFocus(b.x*.58,-.06,-2,.98);cfFlow(at(a,1.5,.25),a,'#d7ff59',28,.35);});
    cue(c,1.47,()=>{
      // 收拳後向實際鎖定目標踏進
      const actor=actorOf(c),delta=b.clone().sub(a);delta.y=0;
      if(actor&&delta.length()>1)actor.dash={to:delta.multiplyScalar(1-.9/delta.length()),t:0,go:cfLife(.31),hold:cfLife(.28),back:cfLife(.38)};
      for(let i=0;i<10;i++){
        const y=rnd2(-.85,.92);beam(at(a,0,y),at(b,-.6,y*.84),i%2?'#b5fd29':'#ffffff',rnd2(.008,.03),.39);
      }
    });
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){
    for(let i=0;i<13;i++){const r=i*2.4;beam(b,at(b,Math.cos(r)*2,Math.sin(r)*1.52),'#eaff84',.061,.37);}
    threeShake(.83);pulse(b,'#ceff37',h,1.68);
  }else{cfArrow(a,b,{col:'#95e738',life:.14,len:.86,w:.13,onHit:()=>pulse(b,'#c7ff36',h)});}
});
})();
