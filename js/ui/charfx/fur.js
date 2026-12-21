'use strict';
(()=>{
const {tau,at,point,team,cue,sprite,mesh,arc,hoop,beam,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('fu:cover',.75,[[.22,{head:-.085,sy:.965}],[.55,{y:.039,skirt:.09,glow:.58}]]);
motion('fu:invest',.77,[[.18,{head:.08,spine:.065}],[.43,{armLL:-.095,spine:-.07,glow:.59}],[.68,{head:-.06}]]);
motion('fu:balance',2.91,[[.18,{head:-.085,spine:.065,skirt:.09}],[.37,{head:.105,y:.075}],[.52,{spine:-.045,armLR:-.06,glow:.62}],[.66,{skirt:-.09,head:.09}],[.76,{sy:.97,glow:.9}],[.91,{head:-.07}]]);
const coin=()=>texture('squareCash',g=>{
  const r=g.createLinearGradient(-82,-81,93,88);r.addColorStop(0,'#ffffbc');r.addColorStop(.48,'#ffbd37');r.addColorStop(1,'#a54a12');
  g.fillStyle=r;g.strokeStyle='#ffd989';g.lineWidth=8;
  g.beginPath();g.arc(0,0,108,0,tau);g.fill();g.stroke();
  g.strokeStyle='#b5641a';g.beginPath();g.arc(0,0,87,0,tau);g.stroke();g.strokeRect(-36,-36,72,72);g.clearRect(-27,-27,54,54);
});
function scales(p){
  const gold='#ffcd5d';
  beam(at(p,0,-2.73),at(p,0,.33),gold,.072,2.52);
  const angle=k=>.51*Math.sin(k*13)*Math.max(0,1-k*1.2);
  mesh(new THREE.BoxGeometry(4.55,.09,.12),gold,2.58,(k,m)=>{m.position.copy(p);m.rotation.z=angle(k);},240);
  for(const d of [-1,1]){
    function tip(k){return at(p,d*2.17*Math.cos(angle(k)),d*2.17*Math.sin(angle(k)));}
    for(const side of [-1,1]){
      mesh(new THREE.CylinderGeometry(.015,.015,1.32,5),gold,2.58,(k,m)=>{
        m.position.copy(at(tip(k),side*.31,-.57));m.rotation.z=side*.5;
      },245);
    }
    mesh(new THREE.SphereGeometry(.75,20,8,0,tau,Math.PI/2,Math.PI/2),gold,2.58,(k,m)=>{
      m.position.copy(at(tip(k),0,-1.14));m.scale.y=.31;
    },250);
    sprite(coin(),p,.72,2.58,(k,s)=>{s.position.copy(at(tip(k),0,-.73));s.scale.x*=.12+.88*Math.abs(Math.cos(k*11));});
  }
}
register('fur',2.12,.88,{
  fuS1(c){stagePlay(c,'fu:cover');team(p=>{cfPoly(p,6,'#ffe58d',{from:.12,to:.79,life:.81});sprite(coin(),p,.54,.75);});},
  fuS2(c){stagePlay(c,'fu:invest');cfFlash(point(c),'#ffaa2c',1.2);},
  fuUlt(c){
    stagePlay(c,'fu:balance');const a=point(c,1.54);cfSky('#4a190b',2.99,.88);cfFocus(a.x*.68,.33,-1.32,1.73);
    scales(at(a,0,0,-.62));
    cue(c,1.5,()=>team((p,i)=>{
      cue(c,.087*i,()=>{scatter(coin(),p,7,.36,.94);hoop(at(p,0,-.72),'#ffe485',.96,1.01,true);});
    }));
  }
},(c,t,o,h,a,b)=>{
  sprite(coin(),a,.66,.36,(k,s)=>{s.position.lerpVectors(a,b,k);s.position.y+=Math.sin(k*Math.PI);s.scale.x*=Math.abs(Math.cos(k*11));});
  cue(c,.31,()=>pulse(b,'#ffb53a',h));
});
})();
