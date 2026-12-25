'use strict';
Object.assign(ANIM,{
 'marin:veil':{dur:.77,keys:[[0,{}],[.2,{head:-.07,armLL:-.07}],[.48,{head:.09,y:.07,skirt:.115,armLR:-.07,glow:.7}],[.8,{skirt:-.05}],[1,{}]]},
 'marin:pin':{dur:.75,keys:[[0,{}],[.2,{spine:.095,skirt:-.1}],[.43,{spine:-.12,x:.14,armLL:-.14,skirt:.15,glow:.8}],[1,{}]]},
 'marin:rain':{dur:3,keys:[[0,{}],[.14,{head:-.135,sy:.94,skirt:.095}],[.32,{y:.25,head:.095,armLL:.08,skirt:-.16}],[.46,{y:.34,spine:.1,skirt:.14,glow:.45}],[.61,{y:.26,head:.13,armLR:-.09,glow:.9}],[.75,{y:.08,armLL:-.18,spine:-.09,skirt:-.12}],[.82,{sy:.945,skirt:.11}],[1,{}]]}
});
const marinPearl=()=>cfTex('marinMoon',128,128,g=>{
  const r=g.createRadialGradient(43,34,4,64,64,61);
  ['#fff','#ffe1ff','#b391f4','#5143ac','#9cffff'].forEach((c,i)=>r.addColorStop(i/4,c));
  g.fillStyle=r;g.beginPath();g.arc(64,64,60,0,7);g.fill();
});
function marinShower(c){
  const a=stagePoint(c,.68);if(!a)return;
  stagePlay(c,'marin:rain');cfFocus(a.x*.63,.38,-2.08,1.31);cfSky('#170d42',2.95,.88);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    cfSprite(marinPearl(),.22,1.65,(k,s)=>{
      const r=1.54*Math.sin(Math.PI*k);
      s.position.set(a.x+r*Math.cos(t+6*k),3.5*k+.24+r*.32*Math.sin(t+6*k),a.z+r*Math.sin(t+6*k));
    });
  }
  const moon=a.clone().setY(3.65);
  cfSprite(marinPearl(),1.32,1.95,(k,s)=>{
    s.position.copy(moon);s.scale.setScalar(1.34*Math.min(1,k*1.9)*cfFade(k));
  });
  vfxLater(1310,()=>{
    cfFocus(1.04,.21,-.72,1.34);
    for(const e of E()){
      const b=stagePoint(e,.46);if(!b)continue;
      for(let j=0;j<7;j++){
        const q=b.clone();q.x+=(j-3)*.27;q.y=3.65+Math.cos(j)*.34;
        cfSprite(marinPearl(),.23,1.05,(k,s)=>{
          const t=Math.min(1,k*2.35),fall=Math.max(0,(k-.43-j*.017)*2.08);
          s.position.lerpVectors(moon,q,t);s.position.y+=Math.sin(t*3.14)*.67-3.65*fall*fall;
          s.scale.y=.23+fall*.78;s.scale.x=.22-.13*fall;
        });
      }
    }
  });
}
CHARFX.marin={
  stageOnly:true,get ultWait(){return vfxOn()?2310:1000;},get ultRecovery(){return vfxOn()?800:480;},
  cast:{
    maS1(c){
      stagePlay(c,'marin:veil');
      for(const u of aliveAllies()){
        const p=stagePoint(u,.48);if(!p)continue;
        cfSprite(marinPearl(),1.82,.88,(k,s)=>{
          s.position.copy(p);s.material.opacity=.32*cfFade(k);s.scale.setScalar(1.97*Math.min(1,k*3));
        },{fade:false});
      }
    },
    maS2(c){stagePlay(c,'marin:pin');cfFlash(cfHand(c),'#ddaaff',1);},
    maUlt:marinShower,
    maUlt2:marinShower
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.5);if(!b)return false;
    if(opt.ult){
      fxRing(stagePoint(tgt,0),'#baafff',2.7,.54);
      cfBurst(b,'#f2c5ff',24,3,.19);cfFlash(b,'#9b7bff',2.1);hurt();return true;
    }
    if(opt.skey!=='maS2')return false;
    const a=cfHand(src);if(!a)return false;
    cfSprite(marinPearl(),.39,.28,(k,s)=>s.position.lerpVectors(a,b,k*k));
    vfxLater(266,()=>{cfPoly(b,4,'#d3aaff',{from:1.1,to:.05,life:.3});hurt();});
    return true;
  }
};
