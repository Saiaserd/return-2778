'use strict';
(()=>{
const {at,point,cue,mesh,arc,beam,cut,glow,pulse,motion,register}=Choreo;
motion('sm:gauge',.78,[[.25,{head:.08,armLL:.09}],[.43,{spine:-.07,armUL:.07,glow:.68}],[.75,{head:-.04}]]);
motion('sm:mark',.75,[[.23,{spine:.085,skirt:.07}],[.45,{armLL:-.13,spine:-.12,x:.055,glow:.6}]]);
motion('sm:range',2.63,[[.13,{head:-.065,armLL:.08}],[.31,{y:.095,head:.08,skirt:-.07}],[.53,{y:.19,armLL:.12,glow:.55}],[.66,{spine:-.09,armLL:-.16,x:.075,glow:1}],[.84,{armLL:-.09,y:.05}]]);
function ruler(a,b,life){
  beam(a,b,'#77eeff',.019,life);
  for(let i=1;i<20;i++){
    const p=a.clone().lerp(b,i/20);
    beam(p,at(p,0,i%5===0?.41:.17),'#d8ffff',.015,life);
  }
}
register('semira',1.72,1.12,{
  smS1(c){stagePlay(c,'sm:gauge');const b=point(T());if(b)ruler(cfHand(c),b,.55);},
  smS2(c){stagePlay(c,'sm:mark');cfFlash(cfHand(c),'#77eeff',1.32);},
  smUlt(c){
    stagePlay(c,'sm:range');const p=point(c,.74),b=point(T());if(!p||!b)return;
    cfSky('#061e48',2.8,.88);cfFocus(p.x*.65,.21,-2,1.02);
    const n=Math.min(c.light,c.stored.length);
    for(let i=0;i<n;i++){
      const t=(i+.5)*Math.PI/n;
      mesh(new THREE.OctahedronGeometry(.155),c.stored[i]==='S1'?'#afffff':'#72a2ff',1.77+i*.072,(k,m)=>{
        const r=1.5*cfFade(k);m.position.copy(at(p,r*Math.cos(t),r*Math.sin(t),.34));
        m.rotation.y=k*9;m.scale.y=1.94;
      });
    }
    cue(c,.91,()=>{cfFocus(.2,.16,-.75,1.32);ruler(at(p,0,-.36),b,1.36);});
  }
},(c,t,o,h,a,p)=>{
  const delay=(o.storedIndex||0)*.072;
  cue(c,delay,()=>{
    const split=o.skey==='smS2'||o.storedSkill==='S2';
    cfArrow(a,p,{life:.21,arc:split?.73:0,len:1.32,w:.065,col:split?'#6a5cff':'#1ecbff',core:'#ddffff',onHit:()=>{
      if(split)cut(p,'#92bfff',1.15,.84);pulse(p,'#57d9ff',h,.81);
    }});
  });
});
})();
