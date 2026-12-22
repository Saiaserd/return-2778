'use strict';
// 持幣手拆出前臂，肘部靠在披肩上。分層手臂的旋轉倍率為 1.9。
Object.assign(ANIM,{
  'beryl:mint':{dur:.94,keys:[
    [0,{}],[.17,{head:-.08,spine:.05,armLL:.036,sy:.975}],
    [.32,{armUL:0.041,armLL:-.32,handL:-.13,y:.04,head:.1,glow:.6}],
    [.61,{armUL:0.027,armLL:-.2,head:.07}],[.83,{head:-.05,sy:.99}],[1,{}]]},
  'beryl:deal':{dur:.76,keys:[
    [0,{}],[.25,{x:-.04,spine:.07,armUL:-0.011,armLL:.06}],
    [.4,{x:.09,spine:-.1,armUL:0.034,armLL:-.5,handL:-.15,glow:.85}],
    [.62,{x:.05,armUL:0.022,armLL:-.32,head:-.07}],[1,{}]]},
  'beryl:bind':{dur:.56,keys:[
    [0,{}],[.3,{spine:.045,head:.08,armUL:0.043,armLL:-.25,glow:.5}],
    [.54,{head:-.12,spine:-.055,armLL:-.32,handL:-.18,sy:.96,glow:1}],
    [.76,{sy:1.015,armLL:-.15}],[1,{}]]},
  // 掌中聚光、翻腕投射、仰視、收指。前臂繞肘關節旋轉。
  'beryl:zenith':{dur:3.45,keys:[
    [0,{}],[.10,{head:-.1,spine:.055,armLL:.045,sy:.97}],
    [.19,{head:.035,spine:.015,armLL:-.12,handL:.09,glow:.4}],
    [.265,{head:.14,spine:-.065,armUL:.03,armLL:-.51,handL:-.19,skirt:.04,glow:.9}],
    [.41,{head:.19,spine:-.04,armLL:-.31,y:.035,glow:.65}],
    [.63,{head:.12,armLL:-.2,y:.065,skirt:-.035,glow:.5}],
    [.75,{head:-.08,spine:-.1,armLL:-.59,handL:-.15,sy:.95,glow:.9}],
    [.88,{head:-.08,armLL:-.32,skirt:.04}],[1,{}]]},
});
const BY_COL=['#ff3355','#2ee07a','#3d7bff','#b45cff'];
const byChristmas=()=>skinOf('beryl')==='beryl_christmas';
// 切面寶石（四色）與金幣貼圖
// 以同一組頂點建立四種琢形，保留金色鑲座和折射高光。
const BY_CUTS=[
  [[48,6],[79,22],[91,61],[80,99],[48,120],[16,99],[5,61],[17,22]],
  [[22,6],[74,6],[89,24],[89,102],[74,120],[22,120],[7,102],[7,24]],
  [[48,5],[85,32],[91,82],[70,115],[26,115],[5,82],[11,32]],
  [[48,5],[78,50],[88,80],[76,107],[48,120],[20,107],[8,80],[18,50]]
];
const byGemTex=i=>cfTex('byGem'+i,96,128,g=>{
  const outer=BY_CUTS[i], col=BY_COL[i];
  const inner=outer.map(([x,y])=>[48+(x-48)*.62,64+(y-64)*.62]);
  function facet(points,fill,edge,width){
    g.beginPath();
    points.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();
    if(fill){ g.fillStyle=fill; g.fill(); }
    g.strokeStyle=edge; g.lineWidth=width; g.stroke();
  }
  facet(outer,col,'#8d561b',8);
  outer.forEach((v,j)=>{
    const n=(j+1)%outer.length;
    facet([v,inner[j],inner[n]],j%2?'#130736aa':'#ffffff80','#fffae88a',1);
    facet([v,outer[n],inner[n]],j%2?'#ffffff50':'#14053066','#fff7d570',1);
  });
  const shine=g.createLinearGradient(28,22,65,103);
  shine.addColorStop(0,'#ffffffeb'); shine.addColorStop(.32,col);
  shine.addColorStop(.65,'#140830a8'); shine.addColorStop(1,col);
  facet(inner,shine,'#fff9d9cc',2);
  facet(outer,null,'#ffe29c',4);
  facet([[28,14],[31,33],[43,36],[31,39],[28,56],[25,39],[12,36],[25,33]],'#fff','#fff7c8',1);
});
const byCoinTex=()=>cfTex(byChristmas()?'byStarCoin':'byCoin',96,96,g=>{ const r=g.createRadialGradient(40,38,4,48,48,44); r.addColorStop(0,'#fff6c8'); r.addColorStop(.5,'#ffc93c'); r.addColorStop(1,'#a8660a');
  g.shadowColor='#ffcf4a'; g.shadowBlur=12; g.fillStyle=r; g.beginPath(); g.arc(48,48,38,0,6.29); g.fill(); g.shadowBlur=0;
  g.strokeStyle='#fff0b0'; g.lineWidth=3; g.beginPath(); g.arc(48,48,29,0,6.29); g.stroke(); g.fillStyle='#8a5200'; g.font='bold 40px Georgia,serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(byChristmas()?'★':'◆',48,50); });
const bySprite=map=>new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false}));
const byGold='#ffda78';
const byOffset=(p,x,y,z=.32)=>p.clone().add(new THREE.Vector3(x,y,z));
function bySpin(size,life,path){
  cfSprite(byCoinTex(),size,life,(k,s)=>{
    s.position.copy(path(k));
    s.scale.x=size*(.1+.9*Math.abs(Math.cos(k*Math.PI*4)));
    s.material.rotation=-.25+k*.5;
  });
}
function byBreak(p,fire=false){
  cfFlash(p,byGold,1.8);
  for(let i=0;i<(T3.mobile?4:8);i++){
    const a=i*2.4;
    cfSprite(byGemTex(i%4),.24,.55,(k,s)=>{
      s.position.copy(byOffset(p,Math.cos(a)*k*1.5,(1+Math.sin(a)*1.5)*k-1.8*k*k));
      s.material.rotation=a+7*k;
    },{aspect:.68});
  }
  if(fire) sfxParticles(24,'#ff761d',.24,.72,()=>({
    p:[p.x+rnd2(-.38,.38),p.y-.48,p.z+.3],v:[rnd2(-.4,.4),rnd2(1,3),0]
  }),{grow:-.7});
}
// 金絲鑲嵌的孔雀晶羽窗。靜態紋樣只畫一次，施法時縮放與旋轉整張貼圖。
function byWindow(){
  if(byChristmas())return cfTex('bySnowWindow',512,512,g=>{
    g.translate(256,256);
    g.strokeStyle='#ffdc8b'; g.lineWidth=3;
    for(const r of [145,211,220]){
      g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke();
    }
    for(let i=0;i<6;i++){
      g.rotate(Math.PI/3);
      g.fillStyle='#a30935ca'; g.strokeStyle='#ffce77'; g.lineWidth=3;
      g.beginPath();g.moveTo(0,0);g.lineTo(24,-103);g.lineTo(0,-217);
      g.lineTo(-24,-103);g.closePath();g.fill();g.stroke();
      g.lineWidth=6;g.strokeStyle='#fffbe9';g.beginPath();
      g.moveTo(0,-24);g.lineTo(0,-250);
      for(const sign of [-1,1]){
        for(const y of [101,158,193]){
          g.moveTo(0,-y);g.lineTo(42*sign,-y-40);
        }
        g.moveTo(0,-102);g.lineTo(74*sign,-128);g.lineTo(68*sign,-61);
      }
      g.stroke();
      g.fillStyle='#41efc7';g.beginPath();g.arc(74,-128,10,0,2*Math.PI);g.fill();
    }
  });
  return cfTex('byWindow',512,512,g=>{
    g.translate(256,256);
    g.strokeStyle='#ffdc8b';
    for(const r of [151,216,236]){
      g.lineWidth=r===216?5:2;
      g.beginPath(); g.arc(0,0,r,0,2*Math.PI); g.stroke();
    }
    const glass=g.createLinearGradient(0,-48,0,-218);
    glass.addColorStop(0,'#08202bcc');
    glass.addColorStop(.6,'#007778cc');
    glass.addColorStop(1,'#85fff1eb');
    for(let i=0;i<16;i++){
      g.rotate(Math.PI/8);
      g.beginPath(); g.moveTo(0,-48);
      g.bezierCurveTo(-5,-98,-59,-164,0,-215);
      g.bezierCurveTo(59,-164,5,-98,0,-48);
      g.fillStyle=glass; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0,-163,14,26,0,0,2*Math.PI);
      g.fillStyle='#103754'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0,-135); g.lineTo(0,-58); g.stroke();
      g.beginPath(); g.moveTo(0,-248); g.lineTo(7,-235);
      g.lineTo(0,-222); g.lineTo(-7,-235); g.closePath();
      g.fillStyle=i%4?'#ffd97e':'#fffce3'; g.fill();
    }
  });
}
function byIris(p,size,life,closing=false){
  cfSprite(byWindow(),size,life,(k,s)=>{
    const t=closing?1-k**3:1-(1-k)**4;
    s.position.copy(p);
    s.scale.setScalar(size*(.08+.92*t));
    s.material.rotation=.55*t+.23*k;
    s.material.opacity=cfFade(k)*(closing ? .7:1);
  });
}
// 金幣中心相對手腕的偏移，跟隨手部骨架和角色朝向。
function byCoinPoint(c){
  const a=actorOf(c), hand=a?.rig?.bones.handL;
  if(!hand) return cfHand(c);
  return hand.localToWorld(new THREE.Vector3(-34/1536,100/1536,0));
}
// 與立繪共用 1024×1536 座標，近景靠下，全身置中。換人時跟立繪一起移除。
function byLobby(host,close){
  const winter=byChristmas();
  const lights=skinOf('beryl')==='beryl_vogue'
    ? [[523,98],[634,250],[546,649],[725,494],[559,225],[729,584],[744,1348]]
    : winter
    ? (close
      ? [[80,392],[166,232],[858,230],[946,398],[560,385],[766,444],[794,1388]]
      : [[130,322],[280,181],[775,178],[910,322],[584,194],[692,217],[732,786]])
    : close
    ? [[131,421],[283,212],[751,249],[911,397],[412,344],[740,392],[431,1367]]
    : [[130,312],[281,158],[755,162],[903,315],[584,194],[692,217],[536,769]];
  const glints=lights.map(([x,y],i)=>{
    const color=['#4affb3','#ff7091','#7bbaff','#da98ff','#84ffdc','#ffe394','#ff9d32'][i];
    return `<g transform="translate(${x} ${y})" style="--phase:${-i*.73}s;color:${color}">
      <defs><radialGradient id="byGlow${i}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
      <circle class="by-light" r="${i===6?115:76}" fill="url(#byGlow${i})"/>
      <path class="by-star" fill="#fffee1" d="M0-54 Q4-4 42 0 Q4 4 0 54 Q-4 4-42 0 Q-4-4 0-54"/>
    </g>`;
  }).join('');
  const sparks=Array.from({length:winter?40:14},(_,i)=>
    `<circle class="${winter?'by-snow':'by-spark'}" cx="${(i*317+48)%1024}" cy="${winter?i*37:350+i*83}" r="${2+i%4}" fill="${winter?'#fff':'#ffdc85'}" style="--phase:${-i*.89}s"/>`).join('');
  host.insertAdjacentHTML('beforeend',`<svg class="by-jewels" aria-hidden="true" viewBox="0 0 1024 1536" preserveAspectRatio="xMidY${close?'Max':'Mid'} meet">
    ${glints}${sparks}</svg>`);
}

CHARFX.beryl={
  lobby:byLobby,
  stageOnly:true,
  get ultWait(){ return vfxOn()?byFinale.hitMs:1000; },
  cast:{
    byS1(c){
      stagePlay(c,'beryl:mint');
      vfxLater(235,()=>{
        const h=byCoinPoint(c),p=stagePoint(c,.46);
        if(!h||!p) return;
        byIris(h,1.3,.58);
        cfFlash(h,byGold,.85);
        for(const i of [-1,0,1]) bySpin(.4,.72,k=>
          byOffset(h.clone().lerp(p,k*k),i*.68*k,4*k*(1-k)*(i? .73:1.12)));
        cfBurst(h,byGold,18,1.6,.12);
      });
    },
    byS2(c){
      stagePlay(c,'beryl:deal');
      const h=byCoinPoint(c);
      if(h) byIris(h,1.35,.34,true);
    },
    byUlt:byFinale.cast,
  },
  hit(src,tgt,opt,hurt){
    const p=stagePoint(tgt,.5);
    if(!p) return false;
    if(opt.chaseKey==='byControl'){
      const snow=byChristmas(), light=snow?'#d6faff':'#58ffda';
      if(cfOnce('byBind',180/timeScale())){
        stagePlay(src,'beryl:bind');
        const h=byCoinPoint(src);
        if(h){
          cfFlash(h,byGold,.92);
          bySpin(.38,.3,k=>byOffset(h,0,1.6*k*(1-k)));
        }
      }
      // 連續追擊間隔 400ms，翻腕時讓彩窗和兩枚已選水晶一起收束。
      byIris(p,2.18,.33,true);
      const gems=src.crys.map(key=>Object.keys(BY_CRYS).indexOf(key));
      for(let i=0;i<4;i++){
        cfSprite(byGemTex(gems[i%2]),.43,.33,(k,s)=>{
          const t=i*Math.PI/2+(snow?-1:1)*1.6*(1-k),r=.96*(1-k**3);
          s.position.copy(byOffset(p,r*Math.cos(t),r*Math.sin(t)));
          s.material.rotation=t+Math.PI/2;
        },{aspect:.75});
      }
      vfxLater(300,()=>{
        if(!actorOf(tgt)) return;
        cfFlash(p,light,1.45);
        cfBurst(p,snow?'#ffffff':byGold,12,2,.15);
        cfPoly(p,snow?6:8,snow?'#ff5371':byGold,{from:.1,to:.88,life:.23});
        hurt();
        if(cfOnce('bySnap',180/timeScale())) threeShake(.23);
      });
      return true;
    }
    if(opt.ult){
      byBreak(p,true);
      cfPoly(byOffset(p,0,-.68),8,byGold,{flat:true,from:.1,to:1.65});
      hurt();
      return true;
    }
    if(opt.skey==='byS2'){
      const h=byCoinPoint(src);
      if(!h) return false;
      bySpin(.46,.32,k=>byOffset(h.clone().lerp(p,k),0,1.6*k*(1-k)));
      cfArrow(h,p,{col:'#ff8724',core:byGold,arc:.4,life:.32,len:.72,
        onHit:()=>{ byBreak(p,true); cfBurst(p,byGold,14); cfPoly(p,8,byGold,{from:.1,to:.86,life:.32}); hurt(); threeShake(.26); }});
      return true;
    }
    return false;
  },
  frame(a,u,dt){
    byFinale.preload();
    cfOrbit(a,dt,Math.min(6,u.coin||0),6,()=>bySprite(byCoinTex()),
      {r:.79,y:.83,speed:1.25,scale:.23});
    if(a.orbit) a.orbit.forEach((m,i)=>{ m.userData.ax=.2+.8*Math.abs(Math.cos(a.orbT*2+i)); });
  }
};
