'use strict';
// 角色演出共同使用的幾何、時間和骨架介面。時間單位為秒。
const Choreo=(()=>{
  const tau=Math.PI*2, sat=x=>Math.min(1,Math.max(0,x));
  const at=(p,x=0,y=0,z=0)=>p.clone().add(new THREE.Vector3(x,y,z));
  const point=(u,h=.54)=>u&&stagePoint(u,h);
  const field=(units,fn,h=.48)=>units.forEach((u,i)=>{const p=point(u,h);if(p)fn(p,i,u);});
  const team=(fn,h)=>field(aliveAllies(),fn,h), foes=(fn,h)=>field(E(),fn,h);
  function cue(c,t,fn){
    const actor=actorOf(c);
    vfxLater(t*1000,()=>{if(actor&&actorOf(c)===actor&&T3.mode==='battle')fn();});
  }
  function sprite(tex,p,size,life,step,aspect=1,order=5500){
    const s=cfSprite(tex,size,life,(k,m)=>{m.position.copy(p);if(step)step(k,m);},{aspect});
    T3.fx[T3.fx.length-1].order=order;
    return s;
  }
  function mesh(geo,col,life,step,order=5200,opacity=1){
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,transparent:true,depthWrite:false,fog:false}));
    const tick=k=>{m.material.opacity=opacity*cfFade(k);step(k,m);};
    tick(0);cfFx(m,life,tick,order);return m;
  }
  function path(pts,col,w,life,draw=.4,order=5100){
    const curve=new THREE.CatmullRomCurve3(pts),n=Math.min(96,Math.max(16,pts.length*3));
    return mesh(new THREE.TubeGeometry(curve,n,w,5,false),col,life,(k,m)=>{
      const head=Math.ceil(n*sat(k/draw)),tail=Math.floor(n*sat((k-.7)/.3));
      m.geometry.setDrawRange(30*tail,30*(head-tail));
    },order);
  }
  function arc(a,b,col,height=.5,w=.025,life=.5){
    const mid=at(a.clone().lerp(b,.5),0,height,.27);
    return path([a,mid,b],col,w,life);
  }
  function hoop(p,col,r,life,flat=false){
    return mesh(new THREE.TorusGeometry(r,.019,5,60),col,life,(k,m)=>{
      m.position.copy(p);m.scale.setScalar(.04+1-(1-k)**4);if(flat)m.rotation.x=Math.PI/2;
    });
  }
  function beam(a,b,col,w,life){
    const d=b.clone().sub(a),l=d.length(),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    return mesh(new THREE.CylinderGeometry(w,w*.4,l,8),col,life,(k,m)=>{
      const r=Math.sin(Math.PI*k),t=sat(k*4);m.position.lerpVectors(a,b,t*.5);
      m.quaternion.copy(q);m.scale.set(r,t,r);
    },5100,.85);
  }
  function cut(p,col,angle,len=1.3,life=.32){
    const x=len*Math.cos(angle),y=len*Math.sin(angle);
    path([at(p,-x,-y,.32),at(p,0,.18,.52),at(p,x,y,.32)],col,.065,life);
    beam(at(p,-x,-y,.37),at(p,x,y,.37),'#fff9d9',.021,life);
  }
  function glow(p,col,size,life){
    sprite(T3.glowTex,p,size,life,(k,m)=>{m.material.color.set(col);m.scale.setScalar(size*(.68+.32*Math.sin(k*7)));}).material.blending=THREE.AdditiveBlending;
  }
  function texture(key,draw){
    return cfTex('stageArt_'+key,256,256,g=>{
      g.translate(128,128);g.lineJoin=g.lineCap='round';draw(g);
    });
  }
  function scatter(tex,p,n,size,life,r=1.6,fall=1.3){
    for(let i=0;i<n;i++){
      const a=tau*i/n,v=r*rnd2(.54,1.14);
      sprite(tex,p,size*rnd2(.6,1.12),life,(k,m)=>{
        m.position.x+=Math.cos(a)*k*v;m.position.z+=.24+Math.sin(a)*k*.42;
        m.position.y+=(1.15+Math.sin(a)*v)*k-fall*k*k;
        m.material.rotation=a+k*(i%2?4:-4);
      });
    }
  }
  function pulse(p,col,hurt,size=1){
    cfFlash(p,col,size*1.66,.26);cfBurst(p,col,Math.ceil(size*12),size*2.3,.17);hurt();
  }
  function motion(name,dur,keys){
    ANIM[name]={dur,keys:[[0,{}],...keys,[1,{}]]};
  }
  function register(id,hitTime,recovery,cast,hit,options={}){
    CHARFX[id]={stageOnly:true,cast,
      get ultWait(){return vfxOn()?Math.round(hitTime*1000):1000;},
      get ultRecovery(){return vfxOn()?Math.round(recovery*1000):480;},
      hit(c,t,opt,hurt){
        const p=point(t),a=cfHand(c)||point(c);
        if(!a||!p||!hit)return false;
        return hit(c,t,opt,hurt,a,p)!==false;
      },...options};
  }
  return {tau,sat,at,point,team,foes,cue,sprite,mesh,path,arc,hoop,beam,cut,glow,texture,scatter,pulse,motion,register};
})();
