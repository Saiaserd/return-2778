'use strict';
(()=>{
const {tau,at,point,foes,cue,sprite,path,glow,texture,scatter,motion,register}=Choreo;
function kapok(single=false){
  return texture(single?'mxPetal':'mxBloom',g=>{
    const grad=g.createLinearGradient(0,0,0,-110);
    grad.addColorStop(0,'#ffbd43');grad.addColorStop(.4,'#cb092a');grad.addColorStop(1,'#ff5041');
    g.fillStyle=grad;g.strokeStyle='#ffdf89';g.lineWidth=4;
    if(single){g.translate(0,94);g.scale(1.25,1.75);}
    for(let i=0;i<(single?1:5);i++){
      g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-85,-73,-32,-122,0,-107);
      g.bezierCurveTo(53,-126,67,-54,0,0);g.fill();g.stroke();
      g.beginPath();g.moveTo(0,0);g.lineTo(6,-47);g.stroke();g.rotate(tau/5);
    }
    if(!single)for(let i=0;i<16;i++){
      g.rotate(tau/16);g.fillStyle='#fff7a1';g.beginPath();g.arc(0,18+i%3*6,5,0,tau);g.fill();
    }
  });
}
function bloom(p,size,life){
  sprite(kapok(),p,size,life,(k,m)=>{
    m.scale.setScalar(size*(1-(1-k)**7));m.material.rotation=k*.8;
  });
}
function swirl(p,n,r,life){
  for(let i=0;i<n;i++)sprite(kapok(true),p,.15+.07*(i%4),life,(k,m)=>{
    const a=i*2.4+k*tau*1.4,d=r*(.55+.45*Math.sin(k*Math.PI));
    m.position.add(new THREE.Vector3(d*Math.cos(a),r*(k-.5)+(i%9-4)*.19,d*Math.sin(a)));
    m.material.rotation=a*1.7;
  });
}
function launch(c,t,pill){
  const a=cfHand(c,'R'),b=point(t);
  if(!a||!b)return;
  const life=pill?.32:.45;
  glow(a,'#ffe883',1,life);
  sprite(kapok(pill),a,1,life,(k,m)=>{
    m.position.lerp(b,k*k);m.position.y+=.55*Math.sin(Math.PI*k);
    m.scale.setScalar(pill?.43:Math.min(1,k*5));m.material.rotation=k*4;
  });
  cue(c,life,()=>{
    cfFlash(b,'#ff7947',1.6,.32);
    scatter(kapok(true),b,pill?7:22,.29,.65,pill?.7:1.6);
  });
}
motion('mx:flick',.76,[[.22,{x:-.08,armLR:.12}],[.48,{x:.16,armLR:-.17,head:.08}],[.72,{x:.08}]]);
motion('mx:coil',1.1,[[.25,{sy:.96,head:.09}],[.61,{y:.16,armLR:.09,glow:.65}]]);
motion('mx:gale',2.5,[[.15,{sy:.93}],[.43,{y:.49,armLR:.16,skirt:.08}],[.63,{y:.42,armLR:-.19,glow:1}],[.9,{y:.05}]]);
register('maxin',1.55,.95,{
  mxS1(c){
    stagePlay(c,'mx:flick');
    const hand=cfHand(c);
    glow(hand,'#85ffae',1.1,.8);
    const scales=texture('mxScales',g=>{
      g.strokeStyle='#c7ffb1';g.shadowColor='#16ff94';g.shadowBlur=12;g.lineWidth=6;
      for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
        g.beginPath();g.arc(j*37+i*16-32,i*39-90,19,0,Math.PI);g.stroke();
      }
    });
    sprite(scales,at(hand,-.06,.16,.2),.52,.78);
    launch(c,T(),false);
  },
  mxS2(c){
    stagePlay(c,'mx:coil');
    const p=point(c);
    swirl(p,22,1,1.45);
    const vine=Array.from({length:55},(_,i)=>at(p,.72*Math.cos(i*.31),i*.04-1,.72*Math.sin(i*.31)));
    path(vine,'#458657',.042,1.5,.48);
    vine.forEach((q,i)=>{
      if(i%3)return;
      cue(c,i*.013,()=>{
        path([q,at(q,.06,.11),at(q,.15,.16)],'#cfdd74',.022,.72);
        if(i%9===0)bloom(q,.57,.85);
      });
    });
  },
  mxUlt(c){
    stagePlay(c,'mx:gale');cfSky('#360e25',2.5,.8);
    foes((p,i)=>{
      cue(c,.18+i*.06,()=>swirl(p,40,2.3,2.1));
      for(let j=0;j<7;j++)cue(c,1.14+j*.067,()=>{
        const q=at(p,.54*Math.cos(j*2.4),j*.23-.66,.55);
        bloom(q,.47+j%3*.14,1);
        glow(q,'#ff4835',.8,.62);
      });
    });
  }
},(c,t,opt,hurt,a,p)=>{cfBurst(p,'#ff5242',12,1.5,.14);hurt();},{
  card(c,t){stagePlay(c,'mx:flick');launch(c,t,true);}
});
})();
