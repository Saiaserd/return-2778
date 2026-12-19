'use strict';
Object.assign(ANIM,{
 'morse:load':{dur:.77,keys:[[0,{}],[.2,{armLL:-.21,head:-.09}],[.47,{armLL:.12,handL:.09,glow:.6}],[.74,{armLL:-.095}],[1,{}]]},
 'morse:shotL':{dur:.49,keys:[[0,{}],[.2,{armLL:-.59,handL:-.13,spine:-.05}],[.36,{armLL:-.45,x:-.06,glow:.75}],[.65,{armLL:-.28}],[1,{}]]},
 'morse:ult':{dur:2.62,keys:[[0,{}],[.18,{head:-.08,armLL:-.16}],[.38,{armLL:.11,spine:.05,glow:.65}],[.56,{armLL:-.62,handL:-.08,spine:-.07}],[.66,{armLL:-.52,glow:1}],[.79,{armLL:-.6,x:-.045}],[.89,{armLL:-.39}],[1,{}]]}
});
function morseMuzzle(src){
  const hand=actorOf(src)?.rig?.bones.handL;
  return hand?hand.localToWorld(new THREE.Vector3(-13/1536,262/1536,0)):cfHand(src);
}
const morseBullet=()=>{ const g=new THREE.Group(), b=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.15,10),new THREE.MeshBasicMaterial({color:'#8fb4d8'})), t=new THREE.Mesh(new THREE.ConeGeometry(.045,.09,10),new THREE.MeshBasicMaterial({color:'#e6f6ff'})); t.position.y=.12; const h=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:'#38bdf8',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7})); h.scale.setScalar(.42); g.add(b,t,h); return g; };
function morseFire(src,tgt,onHit,big){ const a=morseMuzzle(src), b=stagePoint(tgt,rnd2(.4,.65)); if(!a||!b) return; a.y-=.05; cfFlash(a,'#bfe9ff',big?1.5:1,.14); cfBurst(a,'#e6f6ff',8,2,.12);
  cfArrow(a,b,{col:'#1e9bff',core:'#ffffff',len:big?1.5:1,w:big?.07:.045,life:.1,onHit:()=>{ const p=stagePoint(tgt,.5); cfFlash(b,'#8be0ff',big?1.8:1.1,.2); cfBurst(b,'#8be0ff',big?22:10,big?4:2.6,.16); if(p) onHit(); }}); }

function morseAim(c){
  const p=stagePoint(c,.64);if(!p)return;
  stagePlay(c,'morse:ult');cfSky('#061938',2.52,.87);
  cfFocus(p.x*.65,.15,-2.15,1.07);
  const count=Math.min(8,c.chaseB+c.upB);
  for(let i=0;i<count;i++){
    const bullet=morseBullet();
    cfFx(bullet,1.54,k=>{
      const a=i*Math.PI*2/count+k*4,r=1.35*cfFade(k);
      bullet.position.set(p.x+r*Math.cos(a),p.y+.37+r*Math.sin(a),p.z+.4);
      bullet.rotation.z=a-1.57;bullet.scale.setScalar(2*cfFade(k));
    });
  }
  vfxLater(970,()=>{
    cfFocus(.5,.06,-.41,1.36);
    for(const e of E()){
      const q=stagePoint(e,.55);if(!q)continue;
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.023,6,48),cfMat('#54cfff'));
      ring.position.copy(q);ring.position.z+=.33;
      cfFx(ring,.89,k=>{ring.scale.setScalar(.68+1.7*(1-k)**4);ring.material.opacity=cfFade(k);});
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        cfSprite(T3.glowTex,1,.91,(k,s)=>{
          const r=.43+.64*(1-k)**3,t=a-.34*(1-k);
          s.position.set(q.x+r*Math.cos(t),q.y+r*Math.sin(t),q.z+.47);
          s.scale.set(.49,.062,1);s.material.rotation=t;s.material.color.set('#60ebff');
        },{add:true});
      }
    }
  });
}
CHARFX.morse={
  stageOnly:true,get ultWait(){return vfxOn()?1530:1000;},get ultRecovery(){return vfxOn()?1060:480;},
  cast:{
    moS1(c){ stagePlay(c,'morse:load'); const p=stagePoint(c,.4); for(let i=0;i<3;i++) vfxLater(250+i*110,()=>{ const m=morseBullet(), a=i*2.1; cfFx(m,.55,k=>{ m.position.set(p.x+Math.cos(a+k*7)*.95,p.y+k*.5,p.z+Math.sin(a+k*7)*.5); m.rotation.z=k*20; m.scale.setScalar(1.6); }); const h=morseMuzzle(c); cfFlash(h,'#8be0ff',.9,.2); }); fxRing(stagePoint(c,0),'#38bdf8',1.8,.6); },
    moS2(c){ stagePlay(c,'morse:shotL'); const o=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c, a=cfHand(c);   // 和技能同一套挑人規則
      for(let i=0;i<3;i++) vfxLater(140+i*110,()=>{ const m=morseBullet(), b=stagePoint(o,.6); if(!b) return; cfFx(m,.4,k=>{ m.position.lerpVectors(a,b,k); m.position.y+=Math.sin(k*3.14)*.9; m.rotation.z=k*16; m.scale.setScalar(1.8); }); vfxLater(400,()=>{ cfFlash(b,'#fde68a',1,.25); cfBurst(b,'#fde68a',8,1.6,.14); }); }); },
    moUlt:morseAim
  },
  hit(src,tgt,opt,hurt){
    if(opt.chase){
      stagePlay(src,'morse:shotL');
      vfxLater(100,()=>morseFire(src,tgt,()=>{threeShake(.2);hurt();},true));
      return true;
    }
    if(!opt.ult||!opt.roundIndex)return false;
    const i=opt.roundIndex;
    vfxLater((i-1)*108,()=>{
      if(cfOnce('moRound'+i,100/timeScale())){
        const p=stagePoint(src,1.2);
        if(p)cfSprite(cfGlyphTex(String(i),'#94efff'),.75,.18,(k,s)=>s.position.set(p.x,p.y+k*.24,p.z+.4));
        threeShake(.14);
      }
      morseFire(src,tgt,()=>{if(i%3===1)hurt();},false);
    });
    return true;
  },
  frame(a,u,dt){ cfOrbit(a,dt,u.alive?Math.min(6,u.chaseB||0):0,6,morseBullet,{r:.8,y:1.15,speed:1,scale:1.2}); },   // 剩幾顆追擊子彈就浮幾顆
};
