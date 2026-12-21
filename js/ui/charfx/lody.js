'use strict';
Object.assign(ANIM,{
 'lody:guard':{dur:.78,keys:[[0,{}],[.17,{head:-.06,armLL:.1}],[.41,{sy:.91,spine:-.09,armLL:-.15,glow:.7}],[.74,{sy:.955,head:.07}],[1,{}]]},
 'lody:swing':{dur:.58,keys:[[0,{}],[.24,{x:-.08,spine:.11,armLL:.1}],[.46,{x:.18,spine:-.155,armLL:-.21,sy:.94,glow:.9}],[1,{}]]},
 'lody:impact':{dur:2.48,keys:[[0,{}],[.18,{sy:.91,spine:-.09,head:-.12}],[.38,{x:-.12,armLL:.15,spine:.11,glow:.36}],[.55,{x:-.16,head:.09,sy:.96,glow:.75}],[.66,{y:.23,x:.08,armLL:.2,spine:.085}],[.74,{x:.25,sy:.865,spine:-.16,armLL:-.21,glow:1}],[.86,{x:.13,sy:.94}],[1,{}]]}
});
function lodyFault(c){
  const p=stagePoint(c,0);if(!p)return;
  stagePlay(c,'lody:impact');cfFocus(p.x*.54,-.26,-1.85,1.38);cfSky('#38211b',2.44,.73);
  for(let i=0;i<15;i++){
    const t=i*2.4,r=1.25+i%4*.16;
    const m=cfStone(new THREE.DodecahedronGeometry(.095+.038*(i%4)),{gold:.15,jit:.024});
    cfFx(m,1.87,k=>{
      const lift=Math.min(1,k*1.5), crush=Math.max(0,(k-.76)/.24)**2;
      m.rotation.set(k*6,t+k*4,0);
      m.position.set(p.x+r*Math.cos(t+k)*(1-crush),lift*(.74+i%5*.42)*(1-crush),p.z+r*Math.sin(t+k));
      m.scale.setScalar(cfFade(k));
    });
  }
  vfxLater(1420,()=>cfFocus(1.04,-.1,-.87,.94));
  vfxLater(1790,()=>{
    threeShake(.81);fxRing(p,'#ffbf45',4,.52);
    for(const e of E()){const q=stagePoint(e,0);if(q)cfCrack(p,q,'#ffb12a',.86,.14);}
  });
}
CHARFX.lody={
  stageOnly:true,get ultWait(){return vfxOn()?1970:1000;},get ultRecovery(){return vfxOn()?740:480;},
  cast:{
    loS1(c){stagePlay(c,'lody:guard');const a=stagePoint(c,0);if(!a)return;
      for(let i=-2;i<=2;i++)cfRock(a.x+.87-.12*i*i,a.z+.5*i,{r:.24,h:1.33-.25*Math.abs(i),gi:.8,life:.81});},
    loS2(c){stagePlay(c,'lody:swing');for(const u of aliveAllies()){
      const a=stagePoint(u,.46);if(a)cfPoly(a,6,'#ffc654',{from:.14,to:.83,life:.72});
    }},
    loUlt:lodyFault
  },
  hit(src,tgt,opt,hurt){
    if(!opt.counter)return false;
    const p=stagePoint(tgt,0),b=stagePoint(tgt,.48);if(!b||!p)return false;
    if(opt.ult){
      for(let i=-1;i<=1;i++)cfRock(p.x+i*.55,p.z+.24,{tilt:-.37+i*.19,r:.35,h:i?1.45:2.22,life:.77,gi:1});
      cfBurst(b,'#ffbb36',20,3.6);hurt();return true;
    }
    const echo=opt.label==='再現';
    vfxLater(echo?185:0,()=>{
      if(opt.skey!=='loS2'&&cfOnce('loReturn'+echo,150/timeScale()))stagePlay(src,'lody:swing');
      const d=echo?-1:1;
      cfArrow(b.clone().add(new THREE.Vector3(-1,d,.35)),b.clone().add(new THREE.Vector3(1,-d,.35)),
        {col:'#ff8414',core:'#fff1c7',len:1.85,w:.125,life:.16,onHit:()=>{cfBurst(b,'#ffcf51',9,2.3);hurt();}});
    });return true;
  }
};
