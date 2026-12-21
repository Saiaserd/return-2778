'use strict';
(()=>{
const {tau,at,point,team,foes,cue,sprite,mesh,path,glow,texture,motion,register}=Choreo;
const silk='#98efff', pearl='#fff4c7', gold='#ffca50', night='#452466';

// 每圈絲線在兩條放射線之間微微內凹，破網留出斷口。
function lace(broken=false){
  return texture(broken?'ctTorn':'ctLace',g=>{
    g.strokeStyle=silk;g.shadowColor='#43cfff';g.shadowBlur=5;g.lineWidth=2;
    const xy=(i,r)=>[r*Math.cos(i*tau/12),r*Math.sin(i*tau/12)];
    for(let i=0;i<12;i++){
      g.beginPath();g.moveTo(0,0);g.lineTo(...xy(i,broken&&i%4===0?48:119));
      for(let r=27;r<120;r+=23){
        if(broken&&r>40&&i%4===0)continue;
        g.moveTo(...xy(i,r));g.quadraticCurveTo(...xy(i+.5,r*.78),...xy(i+1,r));
      }
      g.stroke();g.fillStyle=pearl;g.beginPath();g.arc(...xy(i,96),3,0,tau);g.fill();
    }
  });
}
function veil(p,life,broken=false){
  sprite(lace(broken),at(p,0,0,.48),2.3,life,(k,m)=>{
    const r=2.3*(1-(1-k)**6);
    m.scale.set(r,r,1);m.material.rotation=.35*k;
  });
}
function wrap(p,col){
  for(const s of [-1,1]){
    path(Array.from({length:41},(_,i)=>{
      const a=s*tau*i/16;
      return at(p,.78*Math.cos(a),i*.044-.85,.65*Math.sin(a));
    }),col,.023,1.05,.53);
  }
}
motion('ct:weave',.86,[[.23,{sy:.96,head:.08}],[.58,{y:.11,armLR:.07,glow:.7}]]);
motion('ct:bind',.82,[[.25,{x:-.1,head:-.06}],[.52,{x:.2,head:.1,armLL:.045}],[.76,{x:.09}]]);
motion('ct:dream',2.56,[[.15,{sy:.94,head:.09}],[.43,{y:.44,skirt:.1,head:-.08}],[.68,{y:.49,glow:1,armLR:.06}],[.9,{y:.06}]]);
register('cotton',1.7,.86,{
  ctS1(c){
    stagePlay(c,'ct:weave');
    const a=cfHand(c);
    team(p=>{
      path([a,at(a.clone().lerp(p,.5),0,.65,.32),at(p,0,0,.36)],silk,.014,.65);
      cue(c,.19,()=>veil(p,.92));
    });
    for(const s of [-1,1])sprite(T3.glowTex,a,.52,1,(k,m)=>{
      m.material.color.set(gold);m.position.x+=s*.56*Math.sin(2*k);m.position.y+=1.75*k;
    });
  },
  ctS2(c){
    stagePlay(c,'ct:bind');
    const b=point(T());
    if(!b)return;
    cue(c,.16,()=>{
      const a=at(cfHand(c),-.12,.05);
      for(let i=-2;i<=2;i++)path([a,at(a.clone().lerp(b,.35),0,i*.14,.2),
        at(a.clone().lerp(b,.7),0,-i*.09,.24),b],i?silk:pearl,.018,.59,.42);
    });
    cue(c,.4,()=>{wrap(b,silk);veil(b,.88,true);});
  },
  ctUlt(c){
    stagePlay(c,'ct:dream');cfSky('#242151',2.6,.82);
    const base=point(c,0);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      path([base,at(base,2*Math.cos(a),.12,2*Math.sin(a)),
        at(base,7*Math.cos(a+.42),.28,7*Math.sin(a+.42))],i%3?silk:pearl,.013,2.4,.44);
    }
    mesh(new THREE.PlaneGeometry(14,14),'#ffffff',2.48,(k,m)=>{
      m.position.copy(base);m.position.y+=.08;m.rotation.x=-Math.PI/2;
      m.scale.setScalar(Math.min(1,k*2.3));
    }).material.map=lace();
    cue(c,.87,()=>team(p=>{
      glow(at(p,0,-.65),'#665da4',1.65,1.53);
      mesh(new THREE.SphereGeometry(1.16,24,16),silk,1.61,(k,m)=>{
        m.position.copy(p);m.scale.setScalar(1-(1-k)**6);
      },5200,.19);
      veil(p,1.5);
    }));
    cue(c,1.37,()=>foes(p=>{wrap(p,night);glow(p,'#aa70ff',1.6,.74);}));
  }
},(c,t,opt,hurt,a,p)=>{cfBurst(p,silk,10,1.3,.1);hurt();});
})();
