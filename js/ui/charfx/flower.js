'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,sprite,mesh,arc,glow,texture,pulse,motion,register}=Choreo;
motion('fl:call',.74,[[.23,{head:.11,spine:.05}],[.48,{armLL:.13,x:.04,glow:.66}],[.78,{head:-.055}]]);
motion('fl:listen',.77,[[.19,{head:-.12,sy:.97}],[.43,{head:.12,y:.063}],[.64,{head:.055,armLL:-.08,glow:.5}]]);
motion('fl:signal',2.86,[[.16,{head:.11,spine:.07}],[.34,{head:-.075,skirt:-.09}],[.47,{y:.085,armUL:.09,armLL:.13,glow:.55}],[.65,{y:.18,spine:-.06,skirt:.13}],[.77,{sy:.935,armLL:-.17,glow:1}],[.91,{head:.04}]]);
const sunDial=()=>texture('sunDial',g=>{
  for(let i=0;i<36;i++){
    g.rotate(tau/36);g.fillStyle=i%3?'#ffcd6b':'#fff7b2';
    g.beginPath();g.moveTo(-7,46);g.lineTo(0,i%3?95:124);g.lineTo(7,46);g.fill();
  }
  for(const r of [41,54,82]){g.strokeStyle='#ffe19a';g.lineWidth=3;g.beginPath();g.arc(0,0,r,0,tau);g.stroke();}
});
function transmit(a,b,life){
  const d=b.clone().sub(a);
  for(let j=0;j<4;j++){
    mesh(new THREE.TorusGeometry(.55,.026,5,42),j%2?'#fff3ad':'#ffab38',life,(k,m)=>{
      const t=sat(k*1.5-j*.16);m.position.lerpVectors(a,b,t);m.scale.setScalar(.18+1.64*t);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.clone().normalize());m.material.opacity*=Math.sin(t*Math.PI);
    });
  }
}
register('flower',2.21,.71,{
  flS1(c){stagePlay(c,'fl:call');cfFlash(cfHand(c,'R'),'#ffe19d',.9);},
  flS2(c){stagePlay(c,'fl:listen');team((p,i)=>cue(c,i*.08,()=>sprite(sunDial(),p,.95,.7,(k,s)=>s.material.rotation=k*1.35)));},
  flUlt(c){
    const p=point(c,.7),a=at(p,0,.49,-.5);stagePlay(c,'fl:signal');
    cfSky('#311842',2.9,.87);cfFocus(p.x*.67,.28,-1.73,1.28);
    sprite(sunDial(),a,4.25,2.46,(k,s)=>{s.material.rotation=k*2.4;s.scale.multiplyScalar(sat(k*3));},1,145);
    for(let i=0;i<30;i++){
      mesh(new THREE.BoxGeometry(.125,1,.08),i%3?'#ffc766':'#ff755a',2.68,(k,m)=>{
        const y=(.35+Math.sin(i*.61-k*18)**2*1.9)*cfFade(k);
        m.position.set((i-15)*.38,y*.5,-2.71);m.scale.y=y;
      },56,.56);
    }
    cue(c,1.26,()=>{cfFocus(.58,.06,-.63,1.13);foes((b,i)=>cue(c,i*.056,()=>transmit(a,b,1.11)));});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){sprite(sunDial(),b,1.95,.47,(k,s)=>s.material.rotation=k*3.2);pulse(b,'#ffbc48',h,1.18);}
  else{transmit(a,b,.41);cue(c,.314,()=>pulse(b,'#ffe67b',h));}
});
})();
