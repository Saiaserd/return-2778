'use strict';
Object.assign(ANIM,{
 'crow:brand':{dur:.71,keys:[[0,{}],[.21,{spine:.055,armLL:.1}],[.46,{spine:-.075,x:.075,armLL:-.14,handL:-.09,glow:.66}],[1,{}]]},
 'crow:charge':{dur:.76,keys:[[0,{}],[.22,{head:-.11,sy:.96}],[.55,{armUL:.055,armLL:.21,head:.07,glow:1}],[1,{}]]},
 'crow:storm':{dur:2.83,keys:[[0,{}],[.17,{head:-.12,spine:-.07,sy:.96}],[.35,{y:.13,armLL:.13,skirt:-.08,glow:.4}],[.54,{y:.19,armLL:.22,head:.1,armUL:.09,glow:.8}],[.68,{y:.18,head:.07}],[.78,{armLL:-.17,spine:-.085,glow:1,sy:.95}],[1,{}]]}
});
const crowFeather=()=>cfTex('crowPlume',96,256,g=>{
  const r=g.createLinearGradient(2,0,92,0);
  r.addColorStop(0,'#ba98ff');r.addColorStop(.42,'#16122c');r.addColorStop(1,'#6743ae');
  g.fillStyle=r;g.strokeStyle='#ae95ff';g.lineWidth=2;
  g.beginPath();g.moveTo(48,222);g.bezierCurveTo(-6,201,8,74,61,6);
  g.quadraticCurveTo(88,67,80,99);g.lineTo(61,133);g.lineTo(81,114);
  g.quadraticCurveTo(77,214,48,222);g.fill();g.stroke();
  g.beginPath();g.moveTo(44,254);g.quadraticCurveTo(40,104,60,23);g.stroke();
});
function crowFork(a,b,life){
  const pts=[];
  for(let i=0;i<=12;i++){
    const p=a.clone().lerp(b,i/12);
    if(i&&i<12){p.x+=rnd2(-.24,.24);p.y+=rnd2(-.13,.13);}
    pts.push(p);
  }
  for(const [w,color] of [[.064,'#803afb'],[.023,'#e6faff']]){
    const bolt=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),36,w,4,false),cfMat(color));
    cfFx(bolt,life,k=>{bolt.material.opacity=(1-k)*(.7+.3*Math.cos(k*30));});
  }
}
function crowStorm(c){
  const p=stagePoint(c,.7);if(!p)return;
  stagePlay(c,'crow:storm');cfSky('#0c0625',2.93,.91);cfFocus(p.x*.62,.29,-2.31,1.84);
  for(const d of [-1,1])for(let i=0;i<12;i++){
    cfSprite(crowFeather(),1,2.47,(k,s)=>{
      const u=Math.min(1,Math.max(0,3.45*k-i*.048)),spread=u*(1-Math.max(0,k-.75)*3.6);
      const angle=.33+i*.135+.32*Math.sin(k*6);
      const r=(.86+i*.064)*spread;
      s.position.set(p.x+d*r*Math.sin(angle),p.y+.38+r*Math.cos(angle),p.z-.33);
      s.material.rotation=-d*angle;s.scale.set(.54*spread,(1.71+.115*i)*spread,1);
    });
    T3.fx[T3.fx.length-1].order=250;
  }
  for(let i=0;i<6;i++)vfxLater(830+i*186,()=>{
    const h=cfHand(c);if(!h)return;
    const q=h.clone().add(new THREE.Vector3(rnd2(-2.9,2.9),4.2,-.52));
    crowFork(q,h,.29);cfFlash(h,'#a493ff',1.24,.21);
  });
  vfxLater(2070,()=>{
    cfBurst(p,'#b687ff',30,3.7);threeShake(.44);
    cfFlutter(crowFeather(),16,.61,1,()=>({p:[p.x,p.y,p.z+.4],v:[rnd2(-3,3),rnd2(.4,2.4),0]}),{grav:4,aspect:.42});
  });
}
CHARFX.crow={
  stageOnly:true,get ultWait(){return vfxOn()?2100:1000;},get ultRecovery(){return vfxOn()?760:480;},
  extraHit:opt=>opt.label==='閃電',
  cast:{
    crS1(c){stagePlay(c,'crow:brand');cfFlash(cfHand(c),'#b785ff',1);},
    crS2(c){
      stagePlay(c,'crow:charge');const h=cfHand(c);if(!h)return;
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        const q=h.clone().add(new THREE.Vector3(Math.cos(a)*1.34,Math.sin(a)*1.34,0));
        vfxLater(i*66,()=>crowFork(q,h,.29));
      }
    },
    crUlt:crowStorm
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.52);if(!b)return false;
    if(opt.extra){
      crowFork(b.clone().add(new THREE.Vector3(rnd2(-1.35,1.35),4,0)),b,.32);
      cfFlash(b,'#c3a2ff',1.54);hurt();return true;
    }
    if(opt.skey!=='crS1')return false;
    const h=cfHand(src);if(!h)return false;
    cfSprite(crowFeather(),1.03,.27,(k,s)=>{s.position.lerpVectors(h,b,k);s.material.rotation=-1.58;},{aspect:.42});
    vfxLater(255,()=>{cfPoly(b,3,'#ba9afe',{from:1.13,to:.44,life:.56});hurt();});
    return true;
  }
};
