'use strict';
// 道具共用 256px 畫布，座標以中心為原點。
const StageProps=(()=>{
  const {tau,at,texture,sprite,scatter,cue}=Choreo;
  // 秒、抬頭角度、重心起伏、衣襬幅度、手臂自由度。抱物或合掌時雙手跟隨上身。
  const idle={
    balloon:[3.1,.044,.054,.032,.13], arthur:[5.7,.012,0,.008,0],
    limobai:[3.8,.013,.002,.032,.12], mibai:[2.4,.041,.017,.042,.57],
    lolita:[4.2,.054,.003,.019,0], samik:[2.9,.034,.006,.02,.18],
    mick:[3.2,.023,.003,.028,.44], melanie:[5.2,.015,.034,.028,0],
    sarah:[2.2,.025,.011,.043,.36], horace:[4.6,.01,.002,.014,0],
    duming:[4.7,.02,.006,.032,.08], hollow:[4,.022,.003,.023,0],
    fanny:[2.6,.044,.014,.039,.33], belle:[3.2,.028,.004,.025,.12],
    haina:[5,.026,.019,.03,.15], moss:[3.6,.021,.004,.026,.09],
    jasmine:[2.1,.016,.005,.027,.39]
  };
  T3.hooks.push(()=>{
    for(const {key,anim,rig} of T3.actors.values()){
      const pose=idle[key];
      if(!pose||!rig||!anim||anim.act||anim.dead||anim.poseK)continue;
      const [period,nod,lift,sway,free]=pose,t=(anim.t+anim.seed)*tau/period;
      const b=rig.bones;
      b.head.rotation.z=b.head.userData.rest+nod*Math.sin(t-.6);
      b.skirt.rotation.z=b.skirt.userData.rest+sway*Math.sin(t-.94);
      for(const joint of [b.armUL,b.armUR,b.armLL,b.armLR]){
        joint.rotation.z=joint.userData.rest+.042*free*Math.sin(t+.3);
      }
      rig.mesh.position.y=lift*(1+Math.sin(t));
    }
  });
  function motif(id,...layers){
    return ()=>texture(id,g=>{
      for(const [color,svg,width] of layers){
        const p=new Path2D(svg);
        if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke(p);}
        else{g.fillStyle=color;g.fill(p,'evenodd');}
      }
    });
  }
  function travel(tex,a,b,size,life,h=0,turn=0){
    return sprite(tex(),a,size,life,(k,m)=>{
      m.position.lerpVectors(a,b,k);m.position.y+=4*h*k*(1-k);
      m.material.rotation=k*turn;
    });
  }
  function spin(tex,p,size,life,turn=tau,order=5500){
    return sprite(tex(),p,size,life,(k,m)=>{m.material.rotation=k*turn;},1,order);
  }
  function burst(tex,p,n=8,size=.35){scatter(tex(),p,n,size,.76);}
  function rain(c,tex,p,n,span,size,life){
    for(let i=0;i<n;i++)cue(c,span*i/n,()=>{
      const q=at(p,rnd2(-2,2),-1,rnd2(-.3,.6));
      travel(tex,at(q,.84,4),q,size,life,0,rnd2(-5,5));
    });
  }
  return {motif,travel,spin,burst,rain};
})();
