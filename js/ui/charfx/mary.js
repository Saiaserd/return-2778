'use strict';
Object.assign(ANIM,{
 'mary:think':{dur:.78,keys:[[0,{}],[.24,{head:-.065,spine:.055}],[.51,{head:.1,armLL:.09,y:.035,glow:.5}],[1,{}]]},
 'mary:point':{dur:.77,keys:[[0,{}],[.26,{head:.07,armLL:.19}],[.48,{x:.07,spine:-.085,armLL:-.06,armUL:.14,glow:.85}],[1,{}]]},
 'mary:ult':{dur:3.1,keys:[[0,{}],[.18,{head:-.09,sy:.97}],[.34,{head:.12,armLL:.17,y:.12,skirt:-.09}],[.52,{armLL:.26,head:.15,y:.25,glow:.65}],[.69,{armUL:.09,armLL:.17,skirt:.095,y:.21,glow:1}],[.84,{sy:.97,spine:-.05}],[1,{}]]}
});
const MARY_G='∑π∫√∞Δθλ∂≈÷×'.split(''), maryG=i=>cfGlyphTex(MARY_G[(i??Math.floor(Math.random()*99))%MARY_G.length],Math.random()<.35?'#60a5fa':'#ffe066');
// 符號繞著 u 轉圈上升
function maryRing(u,n,life,r=.85){ const p=stagePoint(u,.1); if(!p) return; for(let i=0;i<n;i++) cfSprite(maryG(i),.42,life,(k,s)=>{ const a=i/n*6.28+k*5; s.position.set(p.x+Math.cos(a)*r,p.y+.3+k*1.5+i%2*.2,p.z+Math.sin(a)*r*.5); }); }
const maryPop=(tgt,S=1)=>{ const p=stagePoint(tgt,.5); if(!p) return; cfFlash(p,'#ffe066',1.8*S); cfBurst(p,'#fff3a0',26*S,3.5*S,.2); for(let i=0;i<4*S;i++){ const a=Math.random()*6.28, v=rnd2(1,2)*S; cfSprite(maryG(),.4,.75,(k,s)=>s.position.set(p.x+Math.cos(a)*v*k,p.y+Math.sin(a)*v*k+k*.4,p.z+.5)); } };

function maryOrrery(c){
  const p=stagePoint(c,.75);if(!p)return;
  stagePlay(c,'mary:ult');cfSky('#030828',3.12,.94);cfFocus(p.x*.55,.45,-1.57,1.66);
  const sun=p.clone();sun.y+=1.43;
  cfFlash(sun,'#ffce59',2.35,2.4);
  for(let i=0;i<4;i++){
    const r=.56+i*.51, col=['#ffcd68','#80eaff','#ee9dff','#ffe598'][i];
    const orbit=new THREE.Mesh(new THREE.TorusGeometry(r,.011,6,80),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,fog:false}));
    const planet=new THREE.Mesh(new THREE.SphereGeometry(.09+i*.031,20,14),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,fog:false}));
    const rot=new THREE.Euler(1.14,0,(i-1.5)*.5,'ZXY');
    orbit.rotation.copy(rot);orbit.position.copy(sun);
    cfFx(orbit,2.48,k=>{orbit.scale.setScalar(cfFade(k));orbit.material.opacity=.74*cfFade(k);},40);
    cfFx(planet,2.48,k=>{
      const t=i*1.64+k*(12-i);
      planet.position.set(r*Math.cos(t),r*Math.sin(t),0).applyEuler(rot).multiplyScalar(cfFade(k)).add(sun);
      planet.scale.setScalar(cfFade(k));
    });
  }
  for(let i=0;i<36;i++){
    const x=rnd2(-8,8),y=rnd2(.6,5.6);
    cfSprite(T3.glowTex,.13,2.85,(k,s)=>{s.position.set(x,y+.45*k,-2);s.scale.setScalar(.16+.11*Math.sin(19*k+i));},{add:true});
  }
  aliveAllies().forEach((u,i)=>vfxLater(1610+i*115,()=>{
    const q=stagePoint(u,.47);if(!q)return;
    cfArrow(sun,q,{col:'#70aeff',core:'#fff5bc',arc:1.05,life:.43,onHit:()=>{
      cfFlash(q,'#ffe999',1.68);maryRing(u,5,.84);cfPoly(q,5,'#ffe479',{from:.08,to:.82,life:.66});
    }});
  }));
}
CHARFX.mary={
  stageOnly:true,get ultWait(){return vfxOn()?2210:1000;},get ultRecovery(){return vfxOn()?830:480;},
  cast:{
    mrS1(c){ stagePlay(c,'mary:think'); const p=stagePoint(c,1.15), f='∫π²=∑'.split('');
      f.forEach((ch,i)=>vfxLater(80+i*70,()=>cfSprite(cfGlyphTex(ch,'#ffe066'),.5,.9,(k,s)=>s.position.set(p.x+(i-2)*.36,p.y+Math.sin(k*3.14)*.12,p.z+.3))));
      vfxLater(420,()=>aliveAllies().forEach((a,i)=>vfxLater(i*70,()=>{ maryRing(a,6,1.1); const g=stagePoint(a,0); if(g) cfPoly(g,6,'#ffe066',{flat:true,r:.9,from:.3,to:1.1,life:.8,z:0}); }))); },
    mrS2(c){ stagePlay(c,'mary:point'); },
    mrUlt:maryOrrery
  },
  hit(src,tgt,opt,hurt){
    if(opt.chase){   // 靈光滿 5 格的追擊：符號鎖住敵人再收束
      if(cfOnce('maryDec')){ stagePlay(src,'mary:think'); maryRing(src,8,.9); }
      const p=stagePoint(tgt,.5); if(!p) return false; for(let i=0;i<8;i++) cfSprite(maryG(i),.5,.55,(k,s)=>{ const a=i/8*6.28+k*3, r=1.7*(1-k*k); s.position.set(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.8,p.z+.45); });
      cfPoly(p,6,'#ffe066',{r:1.2,from:1.7,to:.25,life:.55,spin:3}); vfxLater(480,()=>{ maryPop(tgt,1.4); const g=stagePoint(tgt,0); if(g) fxRing(g,'#ffe066',2.6,.5); cfSprite(cfGlyphTex('！','#ffe066'),1,.6,(k,s)=>s.position.set(p.x,p.y+1+k*.3,p.z+.6)); threeShake(.3); hurt(); }); return true; }
    if(opt.skey==='mrS2'){ const p=stagePoint(tgt,.5), a=cfHand(src); if(!p) return false; cfFlash(a,'#ffe066',1.2);
      [3,4,6].forEach((n,i)=>vfxLater(i*90,()=>{ const q=stagePoint(tgt,.5); cfPoly(q,n,i===1?'#60a5fa':'#ffe066',{r:.95,from:2.1,to:.35+i*.12,life:.42,spin:i%2?-2.5:2.5}); })); vfxLater(430,()=>{ maryPop(tgt); threeShake(.25); hurt(); }); return true; }
    return false;
  },
};
