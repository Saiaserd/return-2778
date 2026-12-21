'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,sprite,path,cut,glow,texture,pulse,motion,register}=Choreo;
motion('tp:blade',.74,[[.19,{spine:.12,armLR:-.11}],[.46,{x:.14,spine:-.12,armLL:-.19,skirt:.12,glow:.9}],[.71,{skirt:-.08}]]);
motion('tp:dance',.78,[[.26,{y:.1,armLL:.12,skirt:.14}],[.53,{x:.046,y:.13,spine:.11,armLR:.12,skirt:-.15}],[.8,{sy:.96}]]);
motion('tp:festival',2.87,[[.12,{sy:.93,spine:.09}],[.31,{y:.22,head:.11,armUL:.1,armUR:-.09,skirt:.17}],[.5,{y:.32,spine:-.09,skirt:-.18,glow:.54}],[.65,{armLL:.14,y:.25,head:.08,skirt:.1}],[.77,{sy:.92,spine:-.12,armLL:-.2,glow:1}],[.9,{y:.06}]]);
const lamp=()=>texture('lantern',g=>{
  const r=g.createRadialGradient(0,0,3,0,0,94);r.addColorStop(0,'#ffffa2');r.addColorStop(.58,'#ff8924');r.addColorStop(1,'#b30d18');
  g.fillStyle=r;g.strokeStyle='#ffb139';g.lineWidth=4;
  g.beginPath();g.ellipse(0,0,82,88,0,0,tau);g.fill();g.stroke();
  for(const x of [-60,-32,0,32,60]){
    g.beginPath();g.moveTo(x*.45,-81);g.quadraticCurveTo(x*1.82,0,x*.45,81);g.stroke();
  }
  g.fillStyle='#61202a';for(const y of [-91,78])g.fillRect(-38,y,76,14);
  g.fillStyle='#ffd65a';g.fillRect(-6,90,12,30);
});
register('tephe',2.19,.81,{
  tpS1(c){stagePlay(c,'tp:blade');cut(point(c),'#ff5a1b',.52,.9);},
  tpS2(c){stagePlay(c,'tp:dance');team(p=>sprite(lamp(),p,.52,.88,(k,s)=>{s.position.y+=k*1.24;s.material.rotation=Math.sin(k*7)*.18;}));},
  tpUlt(c){
    const p=point(c,0);stagePlay(c,'tp:festival');cfSky('#270b21',2.9,.96);cfFocus(p.x*.57,.24,-1.66,1.13);
    for(let i=0;i<24;i++){
      const a=at(p,rnd2(-6,10),-.42,rnd2(-3,-1));
      sprite(lamp(),a,rnd2(.28,.78),2.54,(k,s)=>{s.position.y+=k*(4+i%6*.78);s.position.x+=.37*Math.sin(k*6+i);},1,70);
    }
    for(let d of [-1,1]){
      const pts=Array.from({length:34},(_,i)=>at(p,Math.cos(i*.31)*d*1.26,i*.093,Math.sin(i*.31)*d*.78));
      path(pts,d===1?'#ffb23c':'#ff411a',.052,1.64,.72);
    }
    cue(c,1.23,()=>{cfFocus(1.32,.13,-.92,1.38);foes(b=>{
      sprite(lamp(),b,.92,1.14,(k,s)=>{s.position.y+=3.13*(1-sat(k*1.21)**3);s.material.rotation=.3*Math.sin(k*7);});
    });});
    cue(c,2.14,()=>foes(b=>{cfBurst(b,'#ff7424',25,3.2);cfFlash(b,'#ff9c16',2.08);}));
  }
},(c,t,o,h,a,p)=>{
  if(o.ult){h();if(cfOnce('tpLand'))threeShake(.54);return;}
  cut(p,'#ff4714',-.74);cue(c,.14,()=>pulse(p,'#ffb439',h));
});
})();
