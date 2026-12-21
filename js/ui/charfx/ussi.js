'use strict';
// 烏斯西：以指揮棒的拍點控制視覺演出，傷害仍由角色檔結算。
Object.assign(ANIM,{
  'ussi:beat':{dur:.76,keys:[
    [0,{}],[.1,{armLL:.15,head:.06}],[.23,{armLL:-.31,handL:-.1,spine:-.055}],
    [.32,{armLL:.05}],[.46,{armLL:-.24,armUL:.045,head:.055}],
    [.57,{armLL:.16,spine:.045}],[.7,{armLL:-.46,spine:-.08,sy:.96,glow:.75}],
    [.84,{armLL:-.19,head:-.05}],[1,{}]]},
  'ussi:flick':{dur:.75,keys:[
    [0,{}],[.22,{armLL:-.24,armLR:.07,sy:.975,head:-.075}],
    [.42,{armLL:.17,armUL:.04,armLR:-.13,spine:.075,y:.06,glow:.7}],
    [.65,{armLL:.09,armLR:-.07,head:.08,skirt:.045}],[1,{}]]},
  'ussi:finale':{dur:3.34,keys:[
    [0,{}],[.12,{armLL:-.35,head:-.14,spine:-.055,sy:.97}],
    [.25,{armLL:.19,handL:.08,head:.105,spine:.06,glow:.46}],
    [.35,{armLL:.18,head:.07,armLR:-.095}],
    [.44,{armLL:-.42,spine:-.095,armLR:.04,glow:.8}],
    [.53,{armLL:.06,armUL:.045,armLR:-.1,head:.08}],
    [.62,{armLL:-.29,spine:-.06,skirt:.08}],
    [.72,{armLL:.23,head:.135,spine:.075,armLR:-.12,glow:.6}],
    [.77,{armLL:.21,head:.08,sy:1.02}],
    [.82,{armLL:-.54,handL:-.11,sy:.935,x:.08,spine:-.14,glow:1}],
    [.89,{armLL:-.39,head:-.14,spine:-.075}],[1,{}]]}
});
function ussiTip(c){
  const bone=actorOf(c)?.rig?.bones.handL;
  return bone?bone.localToWorld(new THREE.Vector3(132/1536,301/1536,.03)):cfHand(c);
}
function ussiCue(c,ms,fn){
  const a=actorOf(c);
  vfxLater(ms,()=>{if(a&&actorOf(c)===a&&T3.mode==='battle')fn();});
}
// 棒尖的殘光逐幀跟隨手骨，以遊戲時間決定長度。
function ussiTrail(c,life){
  const points=[],count=16;
  const geo=new THREE.BufferGeometry();
  const attr=new THREE.Float32BufferAttribute(new Float32Array(count*6),3);
  geo.setAttribute('position',attr);
  const idx=[];
  for(let i=0;i<count-1;i++){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2);}
  geo.setIndex(idx);
  const ribbon=new THREE.Mesh(geo,cfMat('#ffd77a'));
  ribbon.frustumCulled=false;
  cfFx(ribbon,life,k=>{
    const p=ussiTip(c);if(!p)return;
    points.unshift({p,t:k*life});
    while(points.length>count||k*life-points[points.length-1].t>.16)points.pop();
    points.forEach(({p},i)=>{
      const w=.028*(1-i/points.length);
      attr.setXYZ(2*i,p.x-w,p.y+w,p.z+.13);
      attr.setXYZ(2*i+1,p.x+w,p.y-w,p.z+.13);
    });
    attr.needsUpdate=true;geo.setDrawRange(0,6*(points.length-1));
    ribbon.material.opacity=cfFade(k);
  });
  cfSprite(T3.glowTex,.33,life,(k,s)=>{
    const p=ussiTip(c);if(p)s.position.copy(p);
    s.material.color.set('#ffd978');
  },{add:true});
}
const USSI_NOTES=['♪','♫','♩','♬'], ussiNote=()=>cfGlyphTex(USSI_NOTES[Math.floor(Math.random()*4)],Math.random()<.5?'#ff4a2a':'#ffb347');
function ussiShot(a,tgt,ch,col,life,onHit){ const b=stagePoint(tgt,rnd2(.4,.65)); if(!b) return; const s=rnd2(-.5,.7); let n=0;
  cfSprite(cfGlyphTex(ch,col),.95,life,(k,sp)=>{ sp.position.lerpVectors(a,b,k); sp.position.y+=Math.sin(k*3.14)*s; sp.position.z+=.35; sp.material.rotation=Math.sin(k*9)*.35; if(++n%2===0) sfxParticles(2,'#ff5a1f',.2,.35,()=>({p:[sp.position.x,sp.position.y,sp.position.z-.05],v:[0,rnd2(0,.8),0]}),{}); },{fade:false}); vfxLater(life*1000,onHit); }
// 五線譜：五條發光帶，從 a 波浪般捲到 b，音符騎在上面
function ussiStaff(a,b,life,amp=.35){
  const N=40, d=b.clone().sub(a);
  for(let l=0;l<5;l++){ const pos=new Float32Array((N+1)*6), idx=[]; for(let i=0;i<N;i++){ const q=i*2; idx.push(q,q+1,q+2,q+1,q+3,q+2); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(idx);
    const m=new THREE.Mesh(g,cfMat(l%2?'#ff9a2a':'#ff3a1a')); m.frustumCulled=false;
    cfFx(m,life,k=>{ const head=Math.min(1,k/.4), tail=Math.max(0,(k-.6)/.4); for(let i=0;i<=N;i++){ const t=tail+(head-tail)*i/N, y=a.y+d.y*t+Math.sin(t*8-k*16)*amp*Math.sin(Math.min(1,t*1.4)*3.14)+(l-2)*(.13+.1*Math.sin(t*3.14)), x=a.x+d.x*t, z=a.z+d.z*t+.4; pos.set([x,y-.016,z,x,y+.016,z],i*6); } g.attributes.position.needsUpdate=true; m.material.opacity=k>.8?(1-k)*5:1; }); }
  for(let i=0;i<9;i++){ const off=i/9*.45; cfSprite(ussiNote(),rnd2(.55,.8),life,(k,s)=>{ const t=Math.min(1,Math.max(0,(k-off*.8)/.42)); s.position.set(a.x+d.x*t,a.y+d.y*t+Math.sin(t*8-k*16)*amp+(i%5-2)*.14,a.z+d.z*t+.5); s.material.opacity=t<=0||t>=1?0:1; },{fade:false}); }
}
const ussiBurst=(tgt,big)=>{ const p=stagePoint(tgt,.5); if(!p) return; cfFlash(p,'#c02000',big?3:1.5); cfBurst(p,'#ff5a1f',big?50:20,big?5:3,.28); for(let i=0;i<(big?10:3);i++){ const t=ussiNote(), a=Math.random()*6.28, v=rnd2(1,2.4)*(big?1.5:1); cfSprite(t,rnd2(.4,.65),.8,(k,s)=>s.position.set(p.x+Math.cos(a)*v*k,p.y+Math.sin(a)*v*k+k*.5,p.z+.5)); } };
// 舞台兩側的管風琴逐排升起，金色聚光燈從兩翼交叉。
function ussiHall(p){
  const pipe=cfTex('ussiPipe',96,512,g=>{
    const r=g.createLinearGradient(4,0,92,0);
    ['#441326','#96502d','#ffdc89','#fff3c5','#ae592d','#4f1620','#efb158'].forEach((c,i)=>r.addColorStop(i/6,c));
    g.fillStyle=r;g.fillRect(4,13,88,487);
    g.fillStyle='#ffdb8c';
    for(const y of [12,29,347,397,478])g.fillRect(1,y,94,5);
    g.fillStyle='#35101d';g.beginPath();g.moveTo(15,379);g.lineTo(48,355);g.lineTo(81,379);g.lineTo(81,392);g.lineTo(15,392);g.fill();
  });
  const light=cfTex('ussiSpot',256,512,g=>{
    const r=g.createLinearGradient(0,0,0,512);
    r.addColorStop(0,'#fff5badd');r.addColorStop(1,'#f8802910');
    g.fillStyle=r;g.beginPath();g.moveTo(119,0);g.lineTo(137,0);g.lineTo(255,512);g.lineTo(0,512);g.fill();
  });
  for(const d of [-1,1]){
    for(let i=0;i<13;i++){
      const height=2.35+i*.23+.42*Math.cos(i*.82);
      const tube=cfSprite(pipe,1,3.14,(k,s)=>{
        const up=1-(1-Math.min(1,Math.max(0,k*4-i*.043)))**3;
        s.position.set(p.x+d*(.76+i*.39),height*(up-.5),p.z-2.48);
        s.scale.set(.405,height,1);s.material.opacity=cfFade(k)*.88;
      });
      T3.fx[T3.fx.length-1].order=45;
      tube.material.fog=false;
    }
    cfSprite(light,6.4,2.92,(k,s)=>{
      const a=d*(.62-.32*Math.sin(k*Math.PI*2));
      s.position.set(p.x+3*Math.sin(a),2.84,p.z-.36);
      s.scale.x=1.54;s.material.rotation=a;s.material.opacity=.64*cfFade(k);
    },{add:true});
    T3.fx[T3.fx.length-1].order=72;
  }
}
// 琴鍵由外向內依次壓下，最後一拍收束到同一個目標。
function ussiCadence(b){
  const keys=new THREE.Group(),parts=[];
  for(let i=0;i<28;i++){
    const key=new THREE.Group();
    function ivory(w,h,x,y,col,order){
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.08),new THREE.MeshBasicMaterial({
        color:col,transparent:true,depthWrite:false,depthTest:false,fog:false
      }));
      m.renderOrder=4500+order;m.position.set(x,y,.06*order);key.add(m);
    }
    ivory(.255,.79,0,0,'#fff3cb',0);
    ivory(.248,.038,0,.35,'#ed8234',1);
    if(![2,6].includes(i%7))ivory(.15,.46,-.17,.15,'#261227',2);
    keys.add(key);parts.push(key);
  }
  keys.position.copy(b);keys.position.z+=.58;
  cfFx(keys,1.17,k=>{
    parts.forEach((key,i)=>{
      const u=Math.min(1,Math.max(0,(k-i*.012)*4));
      const t=i*Math.PI/14+k*1.2;
      const close=Math.min(1,Math.max(0,(k-.63)/.29));
      const r=(2.14-u*.71)*(1-close**3);
      key.position.set(Math.cos(t)*r,Math.sin(t)*r+.65*(1-close),.34*Math.cos(t));
      key.rotation.z=t-Math.PI/2;key.rotation.x=(1-u)*1.55;
      key.scale.setScalar(u*(1-close*.83));
      key.children.forEach(m=>m.material.opacity=u*(1-close));
    });
  },4400);
}
function ussiFinale(c){
  const p=stagePoint(c,0),target=T(),b=stagePoint(target,.53);
  if(!p||!b)return;
  stagePlay(c,'ussi:finale');ussiTrail(c,3.14);
  cfSky('#1b0718',3.37,.94);cfFocus(p.x*.7,.32,-2.65,1.42);
  ussiHall(p);
  ussiCue(c,490,()=>{
    const h=ussiTip(c);if(!h)return;
    cfFlash(h,'#ffdb83',1.48);
    for(let i=0;i<12;i++){
      cfSprite(ussiNote(),.43,1.25,(k,s)=>{
        const t=i*Math.PI/6+k*4.4,r=1.66*Math.sin(Math.PI*k);
        s.position.set(p.x+r*Math.cos(t),.16+k*2.95+.35*Math.sin(t),p.z+r*Math.sin(t));
        s.material.rotation=.33*Math.cos(t);
      });
    }
  });
  ussiCue(c,1410,()=>{
    cfFocus(.1,.22,-.72,.75);
    const h=ussiTip(c);if(h)ussiStaff(h,b,1.34,.71);
  });
  ussiCue(c,1680,()=>ussiCadence(b));
  ussiCue(c,2030,()=>cfFocus(b.x*.65,.08,-2.05,.98));
  ussiCue(c,2510,()=>{
    const h=ussiTip(c);if(h)cfArrow(h,b,{col:'#ff3825',core:'#ffeb99',len:2.25,w:.095,life:.22});
  });
}
CHARFX.ussi={
  stageOnly:true,
  get ultWait(){return vfxOn()?2740:1000;},
  get ultRecovery(){return vfxOn()?840:480;},
  cast:{
    usS1(c){
      stagePlay(c,'ussi:beat');ussiTrail(c,.75);
      const target=T();
      for(let i=0;i<3;i++)ussiCue(c,145+i*171,()=>{
        const h=ussiTip(c);if(!h)return;
        cfFlash(h,'#ffce79',.54);
        ussiShot(h,target,['♩','♪','♫'][i],i===2?'#ff5947':'#ffdc82',.215,()=>{
          const q=stagePoint(target,.5);if(q)cfFlash(q,'#ff8431',.86);
        });
      });
    },
    usS2(c){stagePlay(c,'ussi:flick');ussiTrail(c,.62);},
    usUlt:ussiFinale
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.5);if(!b)return false;
    if(opt.ult){
      ussiBurst(tgt,true);cfFlash(b,'#ffe7a1',3.2,.32);
      for(const d of [-1,1]){
        const q=b.clone();q.x+=d*1.72;q.y+=1.92;
        cfArrow(b,q,{col:'#f32319',core:'#ffbf43',life:.29,len:1.33,w:.12});
      }
      threeShake(.68);hurt();return true;
    }
    if(opt.skey==='usS1'){
      ussiCue(src,373,()=>{ussiBurst(tgt,false);hurt();});return true;
    }
    if(opt.skey==='usS2'){
      const h=cfHand(src,'R');if(!h)return false;
      for(const d of [-1,1]){
        cfSprite(cfGlyphTex(d===1?'♪':'♬',d===1?'#ffdf87':'#ff5252'),.7,.38,(k,s)=>{
          s.position.lerpVectors(h,b,k);s.position.y+=d*Math.sin(k*Math.PI)*.87;
          s.position.z+=.55;s.material.rotation=d*(k-.5);
        });
      }
      ussiCue(src,335,()=>{cfBurst(b,'#ffbc55',16,2.7);hurt();});return true;
    }
    return false;
  }
};
