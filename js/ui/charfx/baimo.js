'use strict';
// 白沫行禮時手掌貼胸，重心和裙襬反向擺動。
Object.assign(ANIM,{
  'baimo:gather':{dur:.76,keys:[
    [0,{}],[.24,{head:-.1,spine:.06,skirt:-.06,sy:.97}],
    [.49,{head:.1,y:.075,skirt:.09,armLR:.06,glow:.65}],
    [.73,{head:.04,y:.02,skirt:-.05}],[1,{}]]},
  'baimo:give':{dur:.78,keys:[
    [0,{}],[.21,{head:.06,spine:.045,skirt:-.08}],
    [.46,{head:-.13,spine:-.105,sy:.94,skirt:.11,glow:.8}],
    [.68,{head:-.08,sy:.97,skirt:.04}],[1,{}]]},
  'baimo:ult':{dur:3.12,keys:[
    [0,{}],[.13,{head:-.12,spine:-.08,sy:.94,skirt:.07}],
    [.24,{head:-.06,spine:-.05,sy:.97,glow:.3}],
    [.39,{y:.19,head:.09,spine:.05,skirt:-.1,glow:.6}],
    [.55,{y:.29,head:.13,skirt:.07,armLR:.08,glow:.85}],
    [.68,{y:.24,head:.035,spine:-.06,skirt:.1}],
    [.75,{y:.12,head:-.095,spine:-.1,glow:1}],
    [.82,{sy:.955,skirt:-.07}],[.93,{head:.05,skirt:.045}],[1,{}]]}
});
const baimoTowerTex=()=>cfTex('ivoryRook',128,256,g=>{
  const pearl=g.createLinearGradient(12,0,116,0);
  ['#bf914b','#fffefa','#fff4cd','#ac8650'].forEach((c,i)=>pearl.addColorStop(i/3,c));
  g.fillStyle=pearl; g.lineWidth=5; g.strokeStyle='#946432';
  g.beginPath();
  for(const [x,y] of [[10,20],[34,20],[34,43],[52,43],[52,20],[76,20],[76,43],[94,43],[94,20],[118,20],[114,75],[90,88],[102,193],[119,207],[121,238],[7,238],[9,207],[26,193],[38,88],[14,75]]) g.lineTo(x,y);
  g.closePath();g.fill();g.stroke();
  g.fillStyle='#009875';g.save();g.translate(64,139);g.rotate(Math.PI/4);
  g.fillRect(-18,-18,36,36);g.strokeRect(-18,-18,36,36);g.restore();
  g.fillStyle='#ffcf65';g.fillRect(19,68,90,8);g.fillRect(14,204,100,8);
});
function bmBloom(c,life){
  const h=cfHand(c); if(!h)return;
  for(let i=0;i<6;i++)cfSprite(baimoPetal(),.28,life,(k,s)=>{
    const a=i*Math.PI/3+k*3,r=.13+.48*k;
    s.position.set(h.x+r*Math.cos(a),h.y+.12+k*.52+r*Math.sin(a),h.z+.28);
    s.material.rotation=a;
  });
}
const baimoPetal=()=>cfTex('petal',48,48,g=>{ const r=g.createLinearGradient(0,0,48,48); r.addColorStop(0,'#ffffff'); r.addColorStop(1,'#a7f3c8'); g.fillStyle=r; g.beginPath(); g.moveTo(24,3); g.bezierCurveTo(46,16,40,40,24,45); g.bezierCurveTo(8,40,2,16,24,3); g.fill(); });
// 象牙塔從地面升起，結尾化成光點
function baimoTower(x,z,h,life,order){ const s=cfSprite(baimoTowerTex(),1,life,(k,sp)=>{ const u=1-Math.pow(1-Math.min(1,k/.25),3), H=h*Math.max(.02,u); sp.scale.set(h*.5,H,1); sp.position.set(x,H/2,z); sp.material.opacity=k>.75?(1-k)/.25:1; },{fade:false}); if(order!=null) T3.fx[T3.fx.length-1].order=order;
  vfxLater(life*720,()=>sfxParticles(22,'#d9ffe9',.2,.9,()=>({p:[x+rnd2(-.2,.2)*h,rnd2(.1,.9)*h,z+.1],v:[rnd2(-.3,.3),rnd2(.5,1.6),0]}),{})); return s; }
const baimoPetals=(p,n,spd,life=1.1)=>cfFlutter(baimoPetal(),n,.26,life,()=>{ const a=Math.random()*6.28; return {p:[p.x+rnd2(-.3,.3),p.y+rnd2(-.3,.3),p.z+.3],v:[Math.cos(a)*spd*rnd2(.4,1),Math.sin(a)*spd*rnd2(.3,.9)+.5,rnd2(-.2,.2)]}; },{grav:1.2});
// 鈴蘭的花冠和葉片分開繪製，花朵跟著花莖垂下。
const bmBell=()=>cfTex('bmBell',160,176,g=>{
  const r=g.createLinearGradient(16,0,144,0);
  ['#57bca6','#fffbe1','#ffffff','#c4ffdf','#549e83'].forEach((c,i)=>r.addColorStop(i/4,c));
  g.fillStyle='#ffcf57';
  for(const x of [61,80,99]){g.beginPath();g.arc(x,137-Math.abs(80-x)*.32,8,0,7);g.fill();}
  g.fillStyle=r; g.lineWidth=3; g.strokeStyle='#fff4b3';
  g.beginPath();g.moveTo(80,19);
  g.bezierCurveTo(13,23,48,94,9,112);
  g.quadraticCurveTo(25,132,45,115);g.quadraticCurveTo(60,146,80,119);
  g.quadraticCurveTo(100,146,115,115);g.quadraticCurveTo(135,132,151,112);
  g.bezierCurveTo(112,94,147,23,80,19);g.fill();g.stroke();
  g.fillStyle='#6ed6a2';g.beginPath();g.moveTo(80,3);g.lineTo(105,32);
  g.lineTo(80,24);g.lineTo(55,32);g.fill();
});
const bmLeaf=()=>cfTex('bmLeaf',128,256,g=>{
  const r=g.createLinearGradient(0,128,128,128);
  r.addColorStop(0,'#a9ffbe');r.addColorStop(.5,'#2eae79');r.addColorStop(1,'#054336');
  g.fillStyle=r;g.strokeStyle='#d8ffaf';g.lineWidth=3;
  g.beginPath();g.moveTo(64,250);g.bezierCurveTo(2,163,-8,112,64,4);
  g.bezierCurveTo(142,132,118,195,64,250);g.fill();g.stroke();
  g.beginPath();g.moveTo(64,235);g.lineTo(64,12);g.stroke();
});
function bmFlower(p,size,life){
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cfSprite(i%2?baimoPetal():bmLeaf(),1,life,(k,s)=>{
      const open=1-(1-Math.min(1,k*2.6))**3;
      const t=a+.35*open, r=size*open*(i%2?.35:.46);
      s.position.set(p.x+r*Math.sin(t),p.y+r*Math.cos(t)+k*.4,p.z+.22);
      s.scale.set(r*1.06,r*1.95,1);s.material.rotation=-t;
    });
  }
  cfFlash(p,'#fff9bb',size*1.8,life*.7);
}
function bmStem(p,dir,h,life){
  const at=t=>new THREE.Vector3(p.x+dir*h*(.45*t**3-.12*t),h*(1.92*t-1.06*t*t),p.z);
  const curve=new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>at(i/12)));
  const stem=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.017,5,false),cfMat('#87d691'));
  stem.geometry.setDrawRange(0,0);
  cfFx(stem,life,k=>{
    stem.geometry.setDrawRange(0,30*Math.floor(48*Math.min(1,k*2.9)));
    stem.material.opacity=cfFade(k);
  },25);
  for(let i=0;i<5;i++){
    const t=.57+i*.106, b=at(t), height=h*(.165-.013*i);
    const drop=.12+.16*(i%2);
    const thread=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,drop,5),cfMat('#b4ed88'));
    thread.position.copy(b);thread.position.y-=drop/2;
    cfFx(thread,life,k=>{thread.material.opacity=cfFade(k)*Math.min(1,Math.max(0,k-t*.345)*12);},26);
    b.y-=drop;
    cfSprite(bmBell(),height,life,(k,s)=>{
      const u=Math.max(0,k-t*.345), a=dir*.38*Math.sin(15*u+i*.42);
      const r=height*Math.min(1,u*12);
      s.position.set(b.x+Math.sin(a)*r*.44,b.y-Math.cos(a)*r*.44,b.z+.04);
      s.material.rotation=a;s.scale.setScalar(r);
    });
  }
}
function bmAfter(c,ms,fn){
  const a=actorOf(c);
  vfxLater(ms,()=>{if(a&&actorOf(c)===a&&T3.mode==='battle')fn();});
}
function bmGarden(c){
  const p=stagePoint(c,0);if(!p)return;
  stagePlay(c,'baimo:ult');
  cfSky('#062d2a',3.25,.9);
  cfFocus(p.x*.64,.12,-2.25,1.48);
  bmBloom(c,1.05);
  for(const d of [-1,1]){
    bmStem(new THREE.Vector3(p.x+d*1.42,0,p.z-.6),-d,3.55,2.95);
    bmAfter(c,430,()=>baimoTower(p.x+d*.91,p.z-.45,1.37,1.9,24));
  }
  bmAfter(c,820,()=>{
    baimoPetals(stagePoint(c,.58),28,1.6,1.6);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      bmAfter(c,i*55,()=>bmFlower(new THREE.Vector3(p.x+1.48*Math.cos(a),.18,p.z+Math.sin(a)),.52,.98));
    }
  });
  bmAfter(c,1490,()=>{
    cfFocus(.45,.05,-.45,1.14);
    const targets=E().map(e=>stagePoint(e,0)).filter(Boolean);
    for(const b of targets){
      for(let j=1;j<=5;j++){
        const q=p.clone().lerp(b,j/5);
        bmAfter(c,110*j,()=>bmFlower(q,j===5?.92:.36,.72));
      }
    }
  });
  bmAfter(c,2370,()=>aliveAllies().forEach((u,i)=>{
    const q=stagePoint(u,0);if(!q)return;
    bmAfter(c,65*i,()=>{
      fxRing(q,'#a9ffdb',1.65,.5);
      cfSprite(bmBell(),.5,.68,(k,s)=>{
        s.position.set(q.x,q.y+.25+k*2.15,q.z+.3);
        s.material.rotation=.25*Math.sin(k*8);
      });
      baimoPetals(q,8,1.1);
    });
  }));
}
CHARFX.baimo={
  stageOnly:true,
  get ultWait(){return vfxOn()?2330:1000;},
  get ultRecovery(){return vfxOn()?940:480;},
  cast:{
    bmS1(c){
      const p=stagePoint(c,.52);if(!p)return;
      stagePlay(c,'baimo:gather');
      for(const d of [-1,1]){
        cfSprite(baimoTowerTex(),.66,.66,(k,s)=>{
          const r=1-k*k;
          s.position.set(p.x+d*1.12*r,p.y-.55+2.95*k*(1-k)+.6*k,p.z+.4);
          s.material.rotation=d*.36*r;
        },{aspect:.5});
      }
      bmAfter(c,505,()=>{bmBloom(c,.42);cfFlash(p,'#fff3bb',1.3);});
    },
    bmS2(c){
      stagePlay(c,'baimo:give');
      const h=cfHand(c);if(!h)return;
      const n=Math.min(2,c.towers);
      aliveAllies().forEach(u=>{
        const q=stagePoint(u,.48);if(!q)return;
        for(let i=0;i<n;i++)cfSprite(bmBell(),.38,.45,(k,s)=>{
          s.position.lerpVectors(h,q,k);s.position.y+=(i?-.46:.86)*Math.sin(k*Math.PI);
          s.material.rotation=Math.cos(k*Math.PI)*.45;
        });
        bmAfter(c,355,()=>bmFlower(q,.68,.56));
      });
    },
    bmUlt:bmGarden
  },
  hit(src,tgt,opt,hurt){
    if(!opt.ult)return false;
    const b=stagePoint(tgt,.42);if(!b)return false;
    bmFlower(b,1.35,.77);baimoPetals(b,17,2.75,.95);
    cfBurst(b,'#faffc9',14,2.6,.18);hurt();return true;
  },
  // 有幾顆象牙塔就浮幾座小塔（最多顯示 6）
  frame(a,u,dt){ cfOrbit(a,dt,u.alive?Math.min(6,u.towers||0):0,6,()=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:baimoTowerTex(),transparent:true,depthWrite:false})); s.userData.ax=.5; return s; },{r:.95,y:1.5,speed:.6,scale:.42}); },
};
