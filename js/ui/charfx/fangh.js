'use strict';
(()=>{
const {tau,at,point,team,foes,cue,mesh,path,arc,glow,pulse,motion,register}=Choreo;
motion('fh:throw',.78,[[.22,{head:.086,armLR:.068}],[.41,{armLR:-.14,spine:-.09,x:.049,glow:.61}],[.75,{head:-.045}]]);
motion('fh:catalyst',.77,[[.25,{spine:.07,head:-.06}],[.54,{head:.085,armLL:.13,glow:.71}]]);
motion('fh:lab',2.82,[[.13,{head:-.075,spine:.04}],[.32,{head:.12,armLR:-.06}],[.5,{x:.06,glow:.6,skirt:.06}],[.7,{head:.05,armLL:.14}],[.76,{spine:-.1,armLR:-.15,sy:.94,glow:1}],[.86,{sy:1.02}]]);
const previous=new WeakMap();
function molecule(p,scale,life){
  const group=new THREE.Group();
  const ball=(r,col)=>new THREE.Mesh(new THREE.SphereGeometry(r,14,9),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false}));
  const nucleus=ball(.29,'#83fde1');group.add(nucleus);
  for(let i=0;i<6;i++){
    const a=tau*i/6,q=new THREE.Vector3(Math.cos(a),Math.sin(a),i%2?.46:-.46);
    const atom=ball(.165,i%2?'#dcff56':'#58dfff');atom.position.copy(q);group.add(atom);
    const bond=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,q.length(),6),cfMat('#98ffcc'));
    bond.position.copy(q).multiplyScalar(.5);bond.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),q.normalize());group.add(bond);
  }
  cfFx(group,life,k=>{
    group.position.copy(p);group.rotation.set(k*3,k*5,k*2);
    group.scale.setScalar(scale*cfFade(k));
  },4100);
}
register('fangh',2.08,.82,{
  fhS1(c){stagePlay(c,'fh:throw');previous.delete(c);cfFlash(cfHand(c,'R'),'#97f693',.85);},
  fhS2(c){stagePlay(c,'fh:catalyst');team(p=>molecule(p,.36,.76));foes(p=>cfBurst(p,'#63e69a',8,1.75));},
  fhUlt(c){
    stagePlay(c,'fh:lab');const p=point(c);
    cfSky('#052737',2.82,.92);cfFocus(p.x*.61,.2,-1.83,1.08);molecule(at(p,1.25,.74),1.08,1.68);
    cue(c,1.04,()=>{cfFocus(1.35,.12,-.81,1.41);foes(b=>{
      arc(at(p,1.25,.74),b,'#60ffc7',1,.037,.87);
      for(let i=0;i<7;i++){
        const q=at(b,rnd2(-.81,.81),-.75,.24);
        mesh(new THREE.SphereGeometry(rnd2(.11,.32),12,10),'#76eabc',1.67,(k,m)=>{
          m.position.copy(q);m.position.y+=k*(1.4+i*.37);m.position.x+=Math.sin(k*6+i)*.23;
        },4100,.35);
      }
    });});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){molecule(b,.71,.74);pulse(b,'#8cff67',h);return;}
  const start=previous.get(c)||cfHand(c,'R')||a;previous.set(c,b);
  const delay=(o.bounce||0)*.131;
  cue(c,delay,()=>{
    const mid=at(start.clone().lerp(b,.5),.49,.93,.38);
    path([start,mid,b],'#78ff9e',.025,.26,.56);
    mesh(new THREE.SphereGeometry(.14,12,10),'#c7fa68',.17,(k,m)=>{
      m.position.lerpVectors(start,b,k);m.position.x+=.49*Math.sin(k*Math.PI);m.position.y+=.93*Math.sin(k*Math.PI);
    });
    cue(c,.15,()=>pulse(b,'#89fe66',h,.68));
  });
});
})();
