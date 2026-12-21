'use strict';
(()=>{
const {tau,sat,at,point,foes,cue,sprite,path,cut,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('pr:lash',.71,[[.2,{armLL:.08,spine:.081}],[.42,{x:.115,spine:-.13,armLL:-.17,skirt:.11}],[.71,{head:.09}]]);
motion('pr:burn',.78,[[.26,{sy:.96,head:-.13}],[.52,{y:.067,spine:.064,armLR:.1,glow:.82}]]);
motion('pr:banquet',2.96,[[.16,{spine:.07,head:-.13}],[.34,{head:.05,y:.09,skirt:-.1}],[.49,{y:.14,head:.14,armLL:.14}],[.64,{skirt:.14,armLR:-.1,glow:.65}],[.75,{sy:.955,spine:-.12,glow:1}],[.9,{head:-.06}]]);
const petal=()=>texture('velvet',g=>{
  const r=g.createLinearGradient(0,-94,0,117);r.addColorStop(0,'#ff6b87');r.addColorStop(.46,'#b6083f');r.addColorStop(1,'#31031c');
  g.fillStyle=r;g.strokeStyle='#ff8593';g.lineWidth=3;g.beginPath();g.moveTo(0,115);
  g.bezierCurveTo(-173,-24,-90,-134,0,-85);g.bezierCurveTo(90,-134,173,-24,0,115);g.fill();g.stroke();
});
function rose(p,r,life){
  for(let i=0;i<16;i++){
    const t=i*2.4,layer=i/16;
    sprite(petal(),p,r*(1.12-layer*.73),life,(k,s)=>{
      const a=t+.84*k,d=r*(.66-.63*layer)*sat(k*4);
      s.material.rotation=-a;s.position.x+=d*Math.sin(a);s.position.y+=d*Math.cos(a);
      s.scale.multiplyScalar(sat(k*6-layer));
    },1,4900+i);
  }
}
register('pearl',2.19,.83,{
  prS1(c){stagePlay(c,'pr:lash');scatter(petal(),cfHand(c),6,.24,.62);},
  prS2(c){stagePlay(c,'pr:burn');const p=point(c);rose(at(p,0,.41,-.7),.71,.92);cfBurst(p,'#ff3844',13,1.6);},
  prUlt(c){
    const p=point(c);stagePlay(c,'pr:banquet');cfSky('#2a051c',3,.95);cfFocus(p.x*.62,.32,-1.97,1.16);
    rose(at(p,0,1.18),1.08,1.59);
    const fire=Math.min(10,c.burn||0);
    for(let j=0;j<fire;j++){
      const a=j*tau/fire;cfFlow(at(p,1.5*Math.cos(a),1.6*Math.sin(a)),p,'#fb3620',6,.84);
    }
    cue(c,1.09,()=>{cfFocus(1.05,.09,-.72,1.3);foes(b=>{
      for(const d of [-1,1]){
        const pts=Array.from({length:22},(_,j)=>at(b,d*.68*Math.cos(j*.38),j*.14-1.09,.36*Math.sin(j*.38)));
        path(pts,'#951133',.049,1.48,.6);
      }
      cue(c,.51,()=>rose(at(b,0,.19),.69,.99));
    });});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){scatter(petal(),b,12,.45,.96,2.42);pulse(b,'#f01343',h,1.25);if(cfOnce('prPop'))threeShake(.49);}
  else{cut(b,'#fc285e',-.74);cue(c,.18,()=>{cut(b,'#ffbca2',.74);pulse(b,'#ee3b4c',h);});}
});
})();
