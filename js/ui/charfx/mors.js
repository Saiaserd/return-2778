'use strict';
// 毛爾斯以持舵的前臂發力，先後仰再壓低重心。
Object.assign(ANIM,{
  'mors:spin':{dur:.77,keys:[
    [0,{}],[.19,{spine:.085,armLL:-.17,handL:-.09}],
    [.39,{x:.1,spine:-.105,armLL:.23,handL:.13,glow:.7}],
    [.69,{x:.055,armLL:.1,head:-.08}],[1,{}]]},
  'mors:roar':{dur:.78,keys:[
    [0,{}],[.25,{spine:.07,head:.14,sy:1.035,armLL:-.15}],
    [.4,{sy:.935,spine:-.11,x:.075,armLL:.12,head:-.09,glow:.95}],
    [.71,{spine:-.05,head:-.045}],[1,{}]]},
  'mors:ult':{dur:2.86,keys:[
    [0,{}],[.12,{sy:.955,spine:-.07,head:-.09}],
    [.25,{spine:.08,armUL:-.055,armLL:-.31,handL:-.11,head:.12,glow:.55}],
    [.41,{spine:.06,armLL:-.24,head:.06,glow:.75}],
    [.52,{x:-.055,spine:.105,armLL:-.35,sy:.98}],
    [.61,{x:.15,sy:.92,head:-.1,spine:-.135,armLL:.32,handL:.12,glow:1}],
    [.74,{x:.11,spine:-.095,armLL:.2}],[.87,{x:.04,head:.07}],[1,{}]]}
});
const morsFire=(p,n=30,S=1)=>{ sfxParticles(n,'#ff5a1f',.5*S,.8,()=>({p:[p.x+rnd2(-.35,.35)*S,p.y+rnd2(-.5,.3),p.z+.3],v:[rnd2(-.6,.6),rnd2(1,3)*S,0]}),{grow:-.6}); sfxParticles(n*.5,'#ffcf6b',.22,.7,()=>({p:[p.x,p.y,p.z+.35],v:[rnd2(-2,2),rnd2(1,4),0]}),{grav:5}); };
const msHelmTex=()=>cfTex('brassHelm',256,256,g=>{
    g.translate(128,128);
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);
      g.fillStyle='#ffbe54';g.fillRect(-4,-113,8,113);
      g.fillStyle='#fff7bc';g.beginPath();g.arc(0,-112,7,0,7);g.fill();
    }
    for(const r of [18,74,86]){
      g.strokeStyle=r===74?'#f44420':'#ffe498';g.lineWidth=r===74?12:5;
      g.beginPath();g.arc(0,0,r,0,7);g.stroke();
    }
  });
function msHelm(p,size,life){
  if(!p)return;
  cfSprite(msHelmTex(),size,life,(k,s)=>{
    s.position.copy(p);s.position.z+=.26;
    s.scale.setScalar(size*(.16+.84*Math.sin(k*Math.PI)));
    s.material.rotation=5*k;
  });
}
// 弧形帆布的羅盤紋。以頂點位移表現風壓。
function msSail(){
  return cfTex('msCompassSail',384,384,g=>{
    const r=g.createLinearGradient(0,0,384,0);
    ['#601624','#ee4724','#ff9537','#c52022','#520d23'].forEach((c,i)=>r.addColorStop(i/4,c));
    g.fillStyle=r;g.fillRect(0,0,384,384);
    g.strokeStyle='#ffd784';g.lineWidth=9;g.strokeRect(12,12,360,360);
    g.lineWidth=2;
    for(let x=48;x<384;x+=48){g.beginPath();g.moveTo(x,0);g.lineTo(x,384);g.stroke();}
    g.translate(192,192);g.strokeStyle='#fff2ab';g.lineWidth=7;
    for(const r of [86,100]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);
      g.fillStyle=i%2?'#fff1b4':'#ffca46';g.beginPath();
      g.moveTo(0,i%2?-153:-108);g.lineTo(32,-30);g.lineTo(0,0);g.lineTo(-32,-30);g.fill();
    }
  });
}
function msClipper(a,b){
  const ship=new THREE.Group(), sails=[], materials=[];
  function part(geo,color,x,y,z,map=null){
    const mat=new THREE.MeshBasicMaterial({color,map,side:THREE.DoubleSide,transparent:true,depthWrite:false});
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x,y,z);mesh.renderOrder=4300+materials.length;
    ship.add(mesh);materials.push(mat);return mesh;
  }
  const gold='#ffc054', oak='#511921';
  function spar(x,y,u,v,w,z,col){
    const m=part(new THREE.BoxGeometry(Math.hypot(u-x,v-y),w,.06),col,(x+u)/2,(y+v)/2,z);
    m.rotation.z=Math.atan2(v-y,u-x);
  }
  const keel=new THREE.Shape();
  const outline=[[-2,.95],[-1.26,.65],[.85,.6],[2.23,1.08],[1.47,.15],[-1.34,.03],[-1.87,.48]];
  keel.moveTo(...outline[0]);outline.slice(1).forEach(v=>keel.lineTo(...v));keel.closePath();
  part(new THREE.ExtrudeGeometry(keel,{depth:.65,bevelEnabled:false}),oak,0,0,-.34);
  spar(-1.92,.7,1.6,.38,.13,.34,'#ad3521');
  for(let i=1;i<outline.length;i++)spar(...outline[i-1],...outline[i],.052,.39,gold);
  for(let i=0;i<8;i++){
    const x=-1.29+i*.38;
    part(new THREE.CircleGeometry(.09,16),gold,x,.39,.41);
    part(new THREE.CircleGeometry(.063,16),'#461023',x,.39,.42);
    part(new THREE.CircleGeometry(.04,12),'#fff1ab',x,.39,.43);
  }
  spar(-1.42,.15,1.5,.24,.026,.42,gold);
  spar(1.5,.24,2.1,.97,.026,.42,gold);
  spar(1.26,.71,2.65,1.35,.07,.08,gold);
  for(const [x,h,w] of [[-1.26,2.38,.93],[-.13,3.12,1.4],[1.03,2.17,.86]]){
    spar(x,.56,x,h,.067,0,gold);
    spar(x,h,x-.77,.7,.016,.01,'#ffd592');
    for(let j=0;j<2;j++){
      const width=w*(j?.72:1), height=(h-.97)*(j?.37:.56), y=j?h-.18:.83+height;
      spar(x-width*.55,y,x+width*.55,y,.052,.12,gold);
      const cloth=part(new THREE.PlaneGeometry(width,height,12,8),'#ffffff',x,y-height/2,.16,msSail());
      sails.push({attr:cloth.geometry.attributes.position,uv:cloth.geometry.attributes.uv,width,height});
    }
    const flag=new THREE.Shape();
    flag.moveTo(0,.05);flag.lineTo(-.68,-.03);flag.lineTo(-.47,-.11);
    flag.lineTo(-.65,-.2);flag.lineTo(0,-.1);flag.closePath();
    part(new THREE.ShapeGeometry(flag),'#ff5524',x,h,.05);
  }
  cfFx(ship,2.08,k=>{
    const t=Math.min(1,Math.max(0,(k-.39)/.41)), run=t*t;
    const rise=1-(1-Math.min(1,k/.38))**3;
    ship.position.lerpVectors(a,b,run);
    ship.position.x+=Math.max(0,k-.8)*6;
    // 起航時從隊伍後方升起，船首越過隊伍後才切到前景。
    ship.renderOrder=0;
    ship.children.forEach((part,i)=>part.renderOrder=(t<.64?1200:4200)+i);
    ship.position.y=-1.68+rise*1.99+Math.sin(t*Math.PI)*.58-Math.max(0,k-.8)*7;
    ship.position.z+=.6-1.4*(1-run);
    ship.rotation.y=-.68+run*.93;
    ship.rotation.z=.21-.11*rise+.11*Math.sin(t*4)-run*.26;
    ship.scale.setScalar(.5+.46*rise+.16*run);
    const alpha=Math.min(1,k*6,Math.max(0,(1-k)*5));
    materials.forEach(m=>m.opacity=alpha);
    for(const {attr,uv,width,height} of sails){
      for(let i=0;i<attr.count;i++){
        const u=uv.getX(i),v=uv.getY(i);
        const billow=Math.sin(v*Math.PI);
        attr.setX(i,width*((u-.5)*(1-.18*v)+.16*billow));
        attr.setY(i,height*(v-.5)-.11*Math.sin(u*Math.PI)*(1-v));
        attr.setZ(i,(1-v)*.06+Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*(.28+.07*Math.sin(k*24+v*5)));
      }
      attr.needsUpdate=true;
    }
  },4200);
}
function msLater(c,ms,fn){
  const a=actorOf(c);
  vfxLater(ms,()=>{if(a&&actorOf(c)===a&&T3.mode==='battle')fn();});
}
function msCharge(c){
  const p=stagePoint(c,0), targets=E().map(e=>stagePoint(e,0)).filter(Boolean);
  if(!p||!targets.length)return;
  stagePlay(c,'mors:ult');
  const center=targets.reduce((s,q)=>s.add(q),new THREE.Vector3()).multiplyScalar(1/targets.length);
  const start=p.clone();start.x+=1.35;
  const end=center.clone();end.x-=1.58;
  cfSky('#390f20',3.15,.86);
  cfFocus(p.x*.65,.02,-2.45,.8);
  msHelm(cfHand(c),2.48,.91);
  msLater(c,510,()=>{
    cfFocus(-.88,.44,-1.02,.96);
    msClipper(start,end);
    morsFire(start,26,1.24);
    threeShake(.25);
  });
  msLater(c,1500,()=>{
    const wake=center.clone();wake.x+=.48;
    cfWave(start,wake,{cols:['#511035','#ef4221','#ffec92'],h:1.75,life:1.23});
    for(let i=0;i<12;i++){
      const y=.18+Math.random()*2.2;
      cfSprite(T3.glowTex,1,.95,(k,s)=>{
        const t=Math.max(0,k-i*.018);
        s.position.lerpVectors(start,center,t*t);s.position.y=y;s.position.z+=.7;
        s.scale.set(2.4*t,.045,1);s.material.color.set('#ffb94a');
      },{add:true});
    }
  });
  msLater(c,1740,()=>cfFocus(center.x*.54,.02,-1.48,.88));
  msLater(c,2160,()=>{threeShake(.82);cfFlash(center,'#ffbb4d',4.8,.32);});
}
CHARFX.mors={
  stageOnly:true,
  get ultWait(){return vfxOn()?2170:1000;},
  get ultRecovery(){return vfxOn()?920:480;},
  cast:{
    msS1(c){
      stagePlay(c,'mors:spin');
      const h=cfHand(c);if(h)cfFlash(h,'#ffbd45',1,.33);
    },
    msS2(c){
      stagePlay(c,'mors:roar');
      msLater(c,215,()=>{
        const m=stagePoint(c,.86);if(!m)return;
        threeShake(.32);
        for(const e of E()){
          const b=stagePoint(e,.52);if(!b)continue;
          const dir=b.clone().sub(m).normalize();
          for(let j=0;j<3;j++){
            const hoop=new THREE.Mesh(new THREE.TorusGeometry(.52,.026,6,36),cfMat(j===1?'#ff5713':'#ffde83'));
            hoop.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);
            cfFx(hoop,.43,k=>{
              const t=Math.max(0,k*1.32-j*.15);
              hoop.position.lerpVectors(m,b,Math.min(t,1));
              hoop.scale.setScalar(.14+t*1.6);hoop.material.opacity=t<1?cfFade(t):0;
            });
          }
          msLater(c,325,()=>{
            cfCrack(b.clone().add(new THREE.Vector3(-.55,0,-.4)),b.clone().add(new THREE.Vector3(.58,0,.44)),'#ff944a',.43,.06);
            cfBurst(b,'#ffb347',9,2,.13);if(e.alive)stagePlay(e,'hurt');
          });
        }
      });
    },
    msUlt:msCharge
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.48);if(!b)return false;
    if(opt.ult){
      hurt();morsFire(b,36,1.35);
      const foot=stagePoint(tgt,0);
      for(let i=-1;i<=1;i++){
        const q=b.clone();q.x+=i*.71;q.y+=i?1.03:1.93;
        cfArrow(foot,q,{col:'#ff3c10',core:'#ffe284',w:.12,len:1.4,life:.34});
      }
      fxRing(foot,'#ffb347',2.7,.56);return true;
    }
    if(opt.skey!=='msS1')return false;
    const a=cfHand(src);if(!a)return false;
    cfSprite(msHelmTex(),.94,.48,(k,s)=>{
      const t=1-Math.abs(1-2*k);
      s.position.lerpVectors(a,b,t);s.position.y+=.62*Math.sin(k*Math.PI*2);s.position.z+=.35;
      s.material.rotation=-k*14;
    });
    msLater(src,240,()=>{morsFire(b,17,.84);hurt();threeShake(.22);});
    return true;
  }
};
