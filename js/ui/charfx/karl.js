'use strict';
(()=>{
const {sat,at,point,foes,cue,sprite,path,arc,glow,texture,scatter,pulse,motion,register}=Choreo;
// 卡爾：枝條由根部延伸，葉片沿著生長方向逐一展開。
motion('ka:tend',.76,[[.24,{spine:-.08,head:-.1}],[.5,{y:.06,head:.07,armLL:.07,glow:.5}]]);
motion('ka:root',.74,[[.18,{spine:.08}],[.4,{x:.09,spine:-.12,sy:.94,armLL:-.09}]]);
motion('ka:grow',2.92,[[.17,{head:-.13,sy:.94}],[.35,{armLL:.105,y:.055,head:.04}],[.57,{y:.14,head:.13,glow:.68,skirt:.11}],[.73,{head:.08,glow:.83}],[.84,{sy:.96,skirt:-.06}]]);
const leaf=()=>texture('seedling',g=>{
  const r=g.createLinearGradient(-72,0,72,0);r.addColorStop(0,'#eaff7c');r.addColorStop(1,'#109359');g.fillStyle=r;
  g.beginPath();g.moveTo(0,112);g.bezierCurveTo(-108,57,-76,-45,24,-116);g.quadraticCurveTo(130,47,0,112);g.fill();
  g.strokeStyle='#fff7af';g.lineWidth=5;g.beginPath();g.moveTo(-4,116);g.lineTo(18,-92);g.stroke();
});
function sapling(c,p,r,life){
  const top=at(p,0,r*1.95);
  path([p,at(p,.11,r),top],'#8b693a',r*.061,life,.38,220);
  for(let i=0;i<7;i++){
    const d=i%2?1:-1,y=.51+i*.205;
    const b=at(p,d*(1.21-i*.115)*r,(y+.46)*r);
    cue(c,i*.075,()=>{
      path([at(p,0,y*r),at(b,-d*.24,-.21),b],'#bbcc62',.033,life-.55,.35,221);
      for(let j=-1;j<=1;j++)sprite(leaf(),b,.81*r,life-.54,(k,s)=>{
        const a=d*.75+j*.91,t=sat(k*4);
        s.position.x+=.23*Math.sin(a)*t;s.position.y+=.27*Math.cos(a)*t;
        s.material.rotation=-a+.11*Math.sin(k*10+i);s.scale.multiplyScalar(t);
      },1,228);
    });
  }
}
register('karl',2.12,.82,{
  kaS1(c){stagePlay(c,'ka:tend');scatter(leaf(),cfHand(c),5,.24,.64,.56);},
  kaS2(c){stagePlay(c,'ka:root');fxRing(point(c,0),'#c2f25d',1.55,.45);},
  kaUlt(c){
    const p=point(c,0);stagePlay(c,'ka:grow');cfSky('#19372b',2.95,.84);
    cfFocus(p.x*.55,.38,-1.52,1.05);sapling(c,at(p,-.4,0,-.65),1.64,2.74);
    cue(c,.78,()=>foes((b,i)=>{
      arc(p,b,'#ffdf82',1.6,.034,1);
      cue(c,.35+i*.092,()=>sapling(c,b,.86,1.67));
    },0));
    cue(c,1.87,()=>foes(b=>scatter(leaf(),b,8,.35,1.03)));
  }
},(c,t,o,h,a,b)=>{
  if(o.skey==='kaS1'){
    sprite(leaf(),a,.47,.33,(k,s)=>{s.position.lerpVectors(a,b,k);s.position.y+=.8*Math.sin(k*Math.PI);s.material.rotation=-5*k;});
  }else sapling(c,point(t,0),.64,1.07);
  cue(c,.28,()=>pulse(b,'#baff56',h));
});
})();
