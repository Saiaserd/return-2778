'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,sprite,arc,hoop,cut,glow,texture,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const pink='#ff83c2',milk='#fff5ff',ink='#512870';
function heart(col){
 return texture('foil'+col,g=>{
  const shape=new Path2D('M0 70C-151 -9 -70 -136 0 -69C70 -136 151 -9 0 70Z');
  const grad=g.createRadialGradient(-34,-52,4,0,-5,91);
  grad.addColorStop(0,'#fffafd');grad.addColorStop(.29,col);grad.addColorStop(.77,col);
  grad.addColorStop(.91,col===ink?'#24112e':'#c47ebc');grad.addColorStop(1,milk);
  g.fillStyle=grad;g.fill(shape);g.lineWidth=3;g.strokeStyle='#ffc2e8';g.stroke(shape);
  g.fillStyle=col;g.fill(new Path2D('M0 65L-10 82H10Z'));
  g.strokeStyle=milk;g.lineWidth=7;g.stroke(new Path2D('M-64 -38Q-62 -61 -45 -64M47 22L60 4'));
  g.lineWidth=2;g.stroke(new Path2D('M0 82Q20 97 -6 120'));
  g.fillStyle='#ee589f';g.fill(new Path2D('M0 77L-21 68V88L0 80L21 88V68Z'));
 });
}
const sweet=motif('taffy',['#ff94c1','M-49 0L-103 -46V46ZM49 0L103 -46V46Z'],[milk,'M-54 0A54 54 0 1 1 54 0A54 54 0 1 1 -54 0'],['#ff509e','M0 0Q-8 -15 -19 0C-30 37 33 40 35 0Q34 -36 -2 -41',12]);
function gift(c,u,count,col){
 const a=cfHand(c),b=point(u,1.06);if(!a||!b)return;
 for(let i=0;i<count;i++){
  const end=at(b,(i-(count-1)*.5)*.31,i%2*.23);
  sprite(heart(col),a,count===1?1.15:.79,.88,(k,m)=>{
   const s=sat(k*1.68);m.position.lerpVectors(a,end,s);m.position.y+=Math.sin(s*Math.PI)*.74+.18*k;
   m.material.rotation=.21*Math.sin(i+6*k);
  });
 }
 cue(c,.54,()=>{burst(sweet,b,6,.34);glow(b,pink,1.5,.41);});
}
motion('bal:send',.84,[[.21,{sy:.94,head:.11}],[.47,{y:.15,armLL:.1,skirt:-.09}],[.73,{y:.06,head:-.07}]]);
motion('bal:pop',.8,[[.2,{x:-.06,armLL:.12}],[.42,{x:.095,head:-.15,armLL:-.13}],[.65,{y:.1,skirt:.12}]]);
motion('bal:parade',3.18,[[.14,{sy:.91,head:.09}],[.31,{y:.25,skirt:.13,legLL:.1}],[.49,{y:.33,head:-.12,armUR:-.12}],[.66,{y:.22,head:.12,skirt:-.12}],[.78,{y:.37,glow:1}],[.92,{sy:.95}]]);
register('balloon',2.32,.86,{
 balS1(c){stagePlay(c,'bal:send');gift(c,balPick(c),balK(c,'balS1'),milk);},
 balS2(c){
  stagePlay(c,'bal:pop');const n=balK(c,'balS2');
  foes(q=>{for(let i=0;i<n;i++){
   const a=at(q,(i-(n-1)*.5)*.39,1.55+i%2*.26);
   sprite(heart(ink),a,n===1?1.37:.96,.46,(k,m)=>{
    m.position.lerpVectors(a,q,k*k);m.scale.multiplyScalar(.68+.7*k);
   });
  }});
 },
 balUlt(c){
  stagePlay(c,'bal:parade');const p=point(c),pool=[milk,pink,ink,'#c5abff'];
  cfFocus(p.x*.74,.35,-1.84,1.43);cfSky('#361344',3.1,.95);
  // 從舞台後方升起兩側氣球拱門，糖果沿著彩帶送往全隊。
  for(let i=0;i<17;i++){
   const a=i*Math.PI/16;
   const end=at(p,3.54*Math.cos(a),3.03*Math.sin(a)-.52,-.82);
   cue(c,.041*Math.min(i,16-i),()=>sprite(heart(pool[i%4]),end,1.35,2.71,(k,m)=>{
    m.position.y-=3.61*(1-sat(k*3))**3;m.position.y+=sat((k-.7)*3)**2*2.13;
    m.material.rotation=.23*Math.sin(i+k*9);
   },1,240));
  }
  cue(c,1.19,()=>{cfFocus(-1.38,.22,-.47,1.65);
   team((q,i)=>{const a=at(p,0,1.44),b=at(q,0,.89);
    arc(a,b,pool[i%4],.84,.023,1.18);travel(sweet,a,b,.81,1.14,.84,tau);
   });
  });
  cue(c,2.19,()=>team(q=>{
   const b=at(q,0,1.04);burst(sweet,b,8,.44);
   travel(()=>heart(pink),b,at(b,0,.71),.96,.94);
   hoop(at(q,0,-.72),pink,.77,.76,true);
  }));
 }
},(c,t,o,h,a,p)=>{
 burst(()=>heart(ink),p,7,.5);cut(p,pink,.46,.68);pulse(p,'#d17bff',h,.91);
},{card(c,t){gift(c,t,1,pink);}});
})();
