'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,mesh,arc,hoop,beam,glow,texture,pulse,motion,register}=Choreo;
motion('ds:step',.76,[[.16,{x:-.1,sy:.95,head:.09}],[.32,{y:.085,armLL:.1}],[.56,{x:.11,sy:.955,spine:-.11}],[.77,{head:-.08,y:.046}]]);
motion('ds:spin',.78,[[.22,{spine:.11,skirt:-.12}],[.43,{spine:-.12,x:.1,armLL:-.14,glow:.77}],[.72,{y:.09,skirt:.1}]]);
motion('ds:floor',2.91,[[.1,{x:.08,sy:.93}],[.22,{x:-.09,y:.1,head:.09}],[.35,{x:.12,sy:.97,armLL:-.1}],[.47,{head:-.1,spine:.12,y:.06}],[.61,{sy:.92,skirt:.13}],[.74,{armLL:.13,y:.24,glow:1}],[.85,{head:.09,sy:.94}],[.94,{y:.04}]]);
const colors=['#ff479c','#6af7ff','#c285ff','#fff49c'];
function mirror(p){
  const tile=texture('mirrorTile',g=>{
    g.fillStyle='#251745';g.fillRect(-128,-128,256,256);
    for(let x=-128;x<128;x+=16)for(let y=-128;y<128;y+=16){
      g.fillStyle=colors[Math.floor(Math.random()*4)];g.fillRect(x,y,14,14);
    }
  });
  const globe=mesh(new THREE.SphereGeometry(.79,32,18),'#ffffff',2.72,(k,m)=>{
    m.position.copy(at(p,0,1.8*(1-sat(k*4))));m.rotation.y=k*6.8;m.rotation.z=.22;
  });globe.material.map=tile;
}
register('disco',2.17,.78,{
  dsS1(c){stagePlay(c,'ds:step');team((p,i)=>hoop(p,colors[i%4],.89,.82,true),.06);},
  dsS2(c){stagePlay(c,'ds:spin');const p=point(allies[0]);if(p)cfPoly(p,4,'#88f8ff',{from:1,to:.1,life:.62});},
  dsUlt(c){
    stagePlay(c,'ds:floor');cfSky('#1c0c43',2.91,.98);cfFocus(-.45,.36,-1.04,1.53);
    const p=new THREE.Vector3(0,3.74,-.43);mirror(p);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      mesh(new THREE.CylinderGeometry(.014,.5,1,8),colors[i%4],2.62,(k,m)=>{
        const t=a+4.6*k, q=new THREE.Vector3(6*Math.cos(t),.06,2*Math.sin(t));
        m.position.lerpVectors(q,p,.5);m.scale.y=q.distanceTo(p);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),p.clone().sub(q).normalize());
      },230,.29);
    }
    for(let i=-5;i<=5;i++)for(let j=-1;j<=1;j++){
      mesh(new THREE.PlaneGeometry(.92,.92),colors[(i+5+j+1)%4],2.65,(k,m)=>{
        m.position.set(i,.042,j);m.rotation.x=-Math.PI/2;m.material.opacity*=.34+.26*Math.sin(k*19+i+j);
      },30);
    }
    cue(c,1.72,()=>foes((b,i)=>beam(p,b,colors[i%4],.137,.78)));
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){hoop(b,'#65fbff',1.09,.52);pulse(b,'#ff63ce',h,1.3);return;}
  for(let i=0;i<3;i++)cue(c,i*.065,()=>arc(a,b,colors[i],(i-1)*.71,.044,.37));
  cue(c,.26,()=>pulse(b,'#63ddff',h));
});
})();
