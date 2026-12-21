'use strict';
(()=>{
const {at,point,foes,cue,mesh,beam,cut,glow,pulse,motion,register}=Choreo;
const mint='#61ffd6';
function cell(p,r,life){
 mesh(new THREE.IcosahedronGeometry(r,0),mint,life,(k,m)=>{
  m.position.copy(p);m.rotation.set(k*3,k*4,0);m.scale.setScalar(.1+Math.sin(k*Math.PI));
 },5300,.72).material.wireframe=true;
}
motion('ho:melt',.75,[[.35,{sy:.89,head:-.1,skirt:.12}],[.64,{sy:1.03}]]);
motion('ho:invert',.76,[[.26,{armLL:.17,armLR:-.13}],[.51,{x:-.09,spine:.09}]]);
motion('ho:mind',2.91,[[.23,{head:.09,sy:.96}],[.43,{y:.13,armLL:.11}],[.61,{y:.18,head:-.14,skirt:.11}],[.72,{x:.14,armUR:-.18,glow:1}],[.85,{x:.03}]]);
register('hollow',2.14,.77,{
 hoS1(c){stagePlay(c,'ho:melt');foes(q=>cell(q,.84,.71));},
 hoS2(c){stagePlay(c,'ho:invert');foes(q=>beam(q,point(c),mint,.06,.66));},
 hoUlt(c){
  stagePlay(c,'ho:mind');const p=point(c);cfSky('#022b31',2.89,.96);cfFocus(p.x*.5,.12,-1.46,1.2);
  cell(p,1.49,1.75);
  const nodes=Array.from({length:18},(_,i)=>at(p,.48*i,1.25*Math.sin(i*2),1.2*Math.cos(i*5)));
  nodes.forEach((q,i)=>cue(c,.25+.059*i,()=>{
   cell(q,.28+i%3*.081,1.3);if(i)beam(nodes[i-1],q,mint,.037,1.2);
   if(i>=3)beam(nodes[i-3],q,'#d2ffee',.016,1.21);
  }));
  cue(c,1.23,()=>{cfFocus(1.19,.2,-1.12,1.34);foes(q=>cell(q,1.31,1.53));});
 }
},(c,t,o,h,a,p)=>{cut(p,mint,o.label?.includes('2')?-.66:.66,.87);pulse(p,mint,h,.73);});
})();
