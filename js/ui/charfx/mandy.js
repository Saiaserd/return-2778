'use strict';
(()=>{
const {tau,sat,at,point,team,cue,sprite,path,arc,hoop,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('md:touch',.78,[[.21,{head:.06,skirt:-.09}],[.48,{spine:-.083,armLL:.09,x:.066,glow:.65}],[.71,{head:-.05}]]);
motion('md:field',.77,[[.2,{sy:.97,head:-.08}],[.45,{y:.085,skirt:.11}],[.63,{armLR:.08,glow:.61}]]);
motion('md:summer',2.98,[[.13,{head:-.12,spine:-.055}],[.27,{y:.07,head:.06,skirt:-.076}],[.41,{x:.077,skirt:.14,spine:.084}],[.54,{y:.13,armLL:.093,head:.09}],[.72,{glow:.94,armLR:-.06,skirt:-.13}],[.82,{sy:.955}],[.92,{head:.045}]]);
const rose=()=>texture('gardenRose',g=>{
  for(let i=0;i<5;i++){
    g.rotate(tau/5);g.fillStyle='#168653';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-66,-53,0,-123);g.quadraticCurveTo(57,-39,0,0);g.fill();
  }
  for(let j=0;j<18;j++){
    g.rotate(2.4);g.beginPath();g.ellipse(0,-51+2.86*j,53-j*2.3,46-1.89*j,.44,0,tau);
    g.fillStyle=j%2?'#d91943':'#ff4861';g.fill();g.lineWidth=3;g.strokeStyle='#ffa48f';g.stroke();
  }
});
function trellis(c,p,d){
  const pts=Array.from({length:22},(_,j)=>at(p,d*2.31*Math.cos(j*.074),3.36*Math.sin(j*.074),-.72));
  path(pts,'#2f9962',.063,2.74,.52,135);
  path(pts.map((q,i)=>at(q,.096*Math.sin(i),.13*Math.cos(i))),'#aad559',.022,2.69,.56,134);
  for(let i=0;i<11;i++)cue(c,.11+i*.12,()=>sprite(rose(),pts[i*2],.49+i%3*.14,2.62-i*.114,(k,s)=>{
    s.scale.multiplyScalar(sat(k*5));s.material.rotation=i+k;
  },1,143));
}
register('mandy',2.12,.92,{
  mdS1(c){stagePlay(c,'md:touch');glow(cfHand(c),'#baf494',1,.4);},
  mdS2(c){stagePlay(c,'md:field');const p=point(c);for(let j=0;j<3;j++)cue(c,j*.126,()=>hoop(p,'#93ffb8',.4+.27*j,.52));},
  mdUlt(c){
    const p=point(c,0);stagePlay(c,'md:summer');cfSky('#124538',3,.75);cfFocus(p.x*.63,.18,-1.61,1.66);
    for(const d of [-1,1])trellis(c,p,d);
    cue(c,1.31,()=>team((b,i)=>{
      const a=at(p,0,3.28);const mid=at(b,0,1.15);
      cue(c,i*.083,()=>{
        arc(a,mid,'#c5ff95',.41,.022,.8);
        sprite(rose(),a,.66,1.33,(k,s)=>{s.position.lerpVectors(a,mid,sat(k*2));s.material.rotation=k*4.18;});
        cue(c,.65,()=>{scatter(rose(),b,5,.33,.84,1.35);cfFlash(b,'#8dfcae',1.66);});
      });
    }));
  }
},(c,t,o,h,a,b)=>{
  path([a,at(a.clone().lerp(b,.5),0,.56),b],'#6effaf',.052,.52);
  sprite(rose(),b,.72,.65,(k,s)=>s.material.rotation=k*4);
  cue(c,.27,()=>pulse(b,'#ec4759',h));
});
})();
