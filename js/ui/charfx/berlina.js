'use strict';
(()=>{
const {at,point,team,cue,mesh,path,hoop,beam,glow,motion,register,pulse}=Choreo;
// 柏琳娜：稜鏡將一束白光分成七色，在目標身上重新聚焦。
const spectrum=['#ff5869','#ffad52','#ffed83','#71ffb2','#55dcff','#7398ff','#d697ff'];
motion('bl:weigh',.77,[[.24,{head:.12,spine:.05}],[.51,{head:-.06,glow:.45,armLR:.025}]]);
motion('bl:clean',.78,[[.2,{head:-.1,sy:.97}],[.46,{y:.05,spine:-.05,skirt:.06,glow:.7}]]);
motion('bl:split',2.98,[[.12,{head:-.1,spine:.04}],[.3,{head:.06,y:.09,glow:.48}],[.5,{y:.16,head:.13,skirt:.08}],[.67,{y:.11,head:.02,glow:1}],[.78,{sy:.96,spine:-.09,head:-.09}],[.9,{head:.04}]]);
function crystal(p,r,life){
  const g=new THREE.OctahedronGeometry(r);
  const m=mesh(g,'#94fff0',life,(k,o)=>{
    o.position.copy(p);o.rotation.set(.22,k*6,.1);o.scale.set(1,1.38,1).multiplyScalar(cfFade(k));
  },4800,.4);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:'#fcfbd2',transparent:true,depthWrite:false}));
  edges.renderOrder=4850;m.add(edges);
}
register('berlina',2.28,.72,{
  blS1(c){stagePlay(c,'bl:weigh');const q=point(aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]);
    if(q){crystal(q,.69,.85);cfFlow(point(c),q,'#6dffcd',14,.38);}},
  blS2(c){stagePlay(c,'bl:clean');team((p,i)=>cue(c,i*.076,()=>{
    hoop(p,'#96ffd9',.79,.55);cfBurst(p,'#c2fff0',13,1.42,.15);
  }));},
  blUlt(c){
    const a=point(c),b=point(T());if(!a||!b)return;
    stagePlay(c,'bl:split');cfSky('#042e32',3,.92);cfFocus(a.x*.6,.31,-2,1.15);
    const mid=at(a,1.38,.69,.2);crystal(mid,.96,2.44);
    cue(c,.5,()=>beam(at(a,-1.9,2.73),mid,'#fffbe6',.096,1.76));
    cue(c,1.04,()=>cfFocus(.3,.16,-.85,1.4));
    spectrum.forEach((col,i)=>cue(c,.84+.067*i,()=>{
      const q=at(mid.clone().lerp(b,.57),0,.46+(i-3)*.45,(i-3)*.17);
      path([mid,q,b],col,.048,1.78-i*.06,.68);
    }));
  }
},(c,t,o,h,a,p)=>{
  if(o.label==='反射'){
    crystal(a,.43,.43);beam(a,p,'#9bffea',.076,.32);
    cue(c,.18,()=>pulse(p,'#9bffea',h));return;
  }
  if(!o.ult)return false;
  spectrum.forEach((col,i)=>cfBurst(p,col,6,3.5,.2));cfFlash(p,'#eafffd',3);threeShake(.48);h();
});
})();
