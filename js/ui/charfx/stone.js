'use strict';
// ---------- 基礎石：建築師（4.2 限定） ----------
// 招牌手法：先浮出藍圖線條，再由石材建成真的。石之基礎期間整個戰場變成牠的領域（巨城＋金色工地格線）。
Object.assign(ANIM,{
  // 手勢由 stConduct 依施法進度驅動，關節與手中道具共用節拍。
  'stone:brace':{dur:.95,keys:[[0,{}],[.5,{glow:.48}],[1,{}]]},
  'stone:slam':{dur:.85,keys:[[0,{}],[.45,{glow:.54}],[1,{}]]},
  'stone:stompA':{dur:.46,keys:[[0,{}],[.4,{glow:.3}],[1,{}]]},
  'stone:stompB':{dur:.46,keys:[[0,{}],[.54,{glow:.36}],[1,{}]]},
  'stone:orderA':{dur:.62,keys:[[0,{}],[.45,{glow:.52}],[1,{}]]},
  'stone:orderB':{dur:.62,keys:[[0,{}],[.38,{glow:.36}],[1,{}]]},
});

// ---------- 貼圖 ----------
let ST_LINE='#87d8cc', ST_GOLD='#efb961';   // 小丑造型時換成白／紅（stThemeSync）
// 方塊側面：藍圖版（線條）／石材版（砌石＋金色刻紋）
const stoneFaceBP=()=>cfTex('stBP',128,256,g=>{ g.strokeStyle=ST_LINE; g.shadowColor=ST_LINE; g.shadowBlur=8; g.lineWidth=5; g.strokeRect(5,5,118,246); g.lineWidth=2; g.beginPath(); g.moveTo(5,5); g.lineTo(123,251); g.moveTo(123,5); g.lineTo(5,251); for(let y=40;y<250;y+=40){ g.moveTo(5,y); g.lineTo(18,y); g.moveTo(123,y); g.lineTo(110,y); } g.stroke(); });
// 黑曜石切面與黃銅嵌線
const stoneFace=()=>cfTex('stFace',128,256,g=>{
  const r=g.createLinearGradient(0,0,128,28);
  ['#ffe2a1','#486178','#182139','#0a0e22','#b77b40'].forEach((c,i)=>r.addColorStop(i/4,c));
  g.fillStyle=r; g.fillRect(0,0,128,256);
  g.strokeStyle='#ffd792'; g.lineWidth=5; g.strokeRect(5,4,118,248);
  g.beginPath();
  for(const y of [12,50,132]){ g.moveTo(6,y); g.lineTo(64,y+54); g.lineTo(122,y); }
  g.moveTo(64,84); g.lineTo(64,245); g.stroke();
  g.translate(64,92); g.rotate(Math.PI/4); g.shadowBlur=18; g.shadowColor='#66fff9';
  g.fillStyle='#94fff5'; g.fillRect(-16,-16,32,32); g.strokeRect(-23,-23,46,46);
});
// 同心分度盤共用一張貼圖，刻度由內到外分為四個象限
function stoneDial(){
  return cfTex('stDial',512,512,g=>{
    g.translate(256,256); g.strokeStyle=g.fillStyle='#fff';
    for(const r of [158,165,210,239]){
      g.lineWidth=r===210?5:2; g.beginPath(); g.arc(0,0,r,0,2*Math.PI); g.stroke();
    }
    for(let i=0;i<80;i++){
      g.fillRect(-1,-237, i%5?2:5,i%5?11:24);
      if(i%10===0){
        g.beginPath(); g.moveTo(0,-142); g.lineTo(13,-186); g.lineTo(0,-209); g.lineTo(-13,-186); g.closePath(); g.fill();
        g.strokeRect(-131,-131,262,262);
      }
      g.rotate(Math.PI/40);
    }
  });
}
function stoneSeal(p,size,life,vertical=false){
  const ring=new THREE.Mesh(new THREE.PlaneGeometry(size,size),sfxMat(ST_LINE,stoneDial(),0));
  ring.position.copy(p);
  if(!vertical){ ring.rotation.x=-Math.PI/2; ring.position.y=.07; }
  cfFx(ring,life,k=>{
    const open=1-(1-Math.min(1,k*3))**3;
    ring.scale.setScalar(.18+.82*open+.24*k*k);
    ring.rotation.z=1.1*open+k*.6;
    ring.material.opacity=cfFade(k)*(.92-.48*k);
    ring.material.color.set(k<.39?ST_LINE:ST_GOLD);
  },vertical?1:5);
}
// 地脈每十層點亮一顆菱形，直接對應大招的反擊門檻
function stoneRegalia(a,u,gold){
  if(!a.dial){
    const group=new THREE.Group(), rim=new THREE.Mesh(new THREE.PlaneGeometry(1,1),sfxMat(ST_LINE,stoneDial()));
    group.add(rim);
    const gems=Array.from({length:4},(_,i)=>{
      const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.046),new THREE.MeshBasicMaterial({color:ST_GOLD}));
      const angle=Math.PI/2+(i-1.5)*.32;
      gem.position.set(Math.sin(angle)*.49,Math.cos(angle)*.49,0);
      gem.scale.y=1.7; group.add(gem); return gem;
    });
    a.extra.add(group); a.dial={group,rim,gems};
  }
  const {group,rim,gems}=a.dial;
  group.visible=u.alive;
  group.position.set(0,a.scale*.68,-.24);
  group.scale.setScalar(a.scale*(gold?.95:.72));
  rim.rotation.z=T3.t*(gold?.38:.12);
  rim.material.color.set(gold?ST_GOLD:ST_LINE);
  rim.visible=!gold;rim.material.opacity=.14+Math.sin(T3.t*2)*.04;
  gems.forEach((gem,i)=>{gem.visible=u.vein>=10*(i+1);gem.rotation.y=T3.t*2+i;});
}
// 石之巨城：同一張圖畫兩次，line＝藍圖線稿、否則＝石材成品，兩張完全對齊
const stoneCitadel=line=>cfTex(line?'stCityL':'stCity',1536,896,g=>{
  g.lineWidth=2; g.strokeStyle=line?ST_LINE:'#b9915d';
  const tower=(x,y,w,roof,far)=>{
    const r=g.createLinearGradient(x-w,0,x+w,0);
    r.addColorStop(0,far?'#253950':'#354559'); r.addColorStop(.48,'#192238'); r.addColorStop(.5,'#111729'); r.addColorStop(1,'#080e1d');
    g.fillStyle=r;
    g.beginPath(); g.moveTo(x-w,896); g.lineTo(x-w,y); g.lineTo(x,y-roof); g.lineTo(x+w,y); g.lineTo(x+w,896);
    if(!line) g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x,y-roof-32); g.lineTo(x,y); g.stroke();
    for(const d of [0,9,82]) g.strokeRect(x-w-3,y+d,2*w+6,2);
    for(let i=-1;i<=1;i++){
      const q=x+i*w*.58;
      g.strokeRect(q-w*.14,y+21,w*.28,48);
      if(!line){
        g.fillStyle=far?'#609eac':'#ffd688'; g.shadowColor='#ff9b45'; g.shadowBlur=12;
        g.fillRect(q-3,y+26,6,40); g.shadowBlur=0;
      }
      g.beginPath(); g.moveTo(q,y+90); g.lineTo(q,896); g.stroke();
    }
  };
  for(const d of [-1,1]){
    for(let i=0;i<14;i++) tower(768+d*(i*54+30),430+85*Math.cos(i*2.5),28,85,true);
    [[646,576,61],[495,471,66],[324,332,58],[208,405,77],[120,521,49]].forEach(([x,y,w])=>tower(768+d*x,y,w,156,false));
    for(let i=0;i<4;i++){
      g.beginPath(); g.moveTo(768+d*324,306+i*10); g.quadraticCurveTo(768+d*490,660+i*10,768+d*800,380+i*10); g.stroke();
    }
  }
  tower(768,307,116,240,false);
  g.save(); g.translate(768,444);
  if(!line){g.fillStyle='#0a1826';g.beginPath();g.arc(0,0,124,0,Math.PI*2);g.fill();g.strokeStyle='#ffcf78';g.shadowBlur=10;g.shadowColor='#ffa331';}
  for(const r of [82,105,120]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  for(let i=0;i<60;i++){g.rotate(Math.PI/30);g.strokeRect(-1,86,2,i%5?6:16);}
  g.lineWidth=5;g.beginPath();g.moveTo(-48,-35);g.lineTo(0,0);g.lineTo(52,-56);g.stroke();g.restore();
  if(!line){
    const mist=g.createLinearGradient(0,450,0,896);
    mist.addColorStop(0,'#0e193000');mist.addColorStop(1,'#081528');g.fillStyle=mist;g.fillRect(0,450,1536,446);
  }
});
// 工地格線地面
const stoneGrid=()=>cfTex('stGrid',1024,1024,g=>{ g.strokeStyle='#fff'; g.shadowColor='#fff'; g.shadowBlur=6; for(let i=0;i<=12;i++){ const q=i*1024/12; g.globalAlpha=i%3?.5:1; g.lineWidth=i%3?4:9; g.beginPath(); g.moveTo(q,0); g.lineTo(q,1024); g.moveTo(0,q); g.lineTo(1024,q); g.stroke(); } g.globalAlpha=1; g.lineWidth=9; [470,330,150].forEach(r=>{ g.beginPath(); g.arc(512,512,r,0,6.29); g.stroke(); });
  g.shadowBlur=0; g.globalCompositeOperation='destination-in'; const r=g.createRadialGradient(512,512,120,512,512,510); r.addColorStop(0,'rgba(0,0,0,1)'); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=r; g.fillRect(0,0,1024,1024); });

// ---------- 方柱 ----------
const ST_MAT={};
function stoneMats(b=1){ if(ST_MAT[b]) return ST_MAT[b]; const t=stoneFace(), m=c=>new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(c*b,c*b,c*b)}), top=new THREE.MeshBasicMaterial({color:new THREE.Color('#d9bf90').multiplyScalar(b).convertSRGBToLinear()}); return ST_MAT[b]=[m(.55),m(.7),top,top,m(1),m(.5)]; }
const stoneCube=(w,h,d,b=1)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),stoneMats(b));
// 雕刻石柱（總高 h、底寬 w，+y 端是矛尖）：象牙白大理石＋金繼裂紋＋黃銅箍，尾端像雕花柱頭。
// 三種款式：0 凹槽柱、1 螺旋柱、2 裝飾藝術階梯塔（大招最後一根，尾端多一圈日輪）。每款只建一次，用縮放變大小。
const stoneMarble=()=>cfTex('stMarble',256,512,g=>{ g.fillStyle='#f3eadb'; g.fillRect(0,0,256,512);
  for(let i=0;i<46;i++){ const x=Math.random()*256, y=Math.random()*512, r=rnd2(20,80), q=g.createRadialGradient(x,y,0,x,y,r), c=Math.random()<.55?'70,82,110':'196,158,110'; q.addColorStop(0,`rgba(${c},.2)`); q.addColorStop(1,`rgba(${c},0)`); g.fillStyle=q; g.fillRect(x-r,y-r,2*r,2*r); }   // 水彩般的暈染
  const vein=(col,w,n,glow)=>{ g.strokeStyle=col; g.shadowColor=glow||col; g.shadowBlur=glow?9:0; for(let i=0;i<n;i++){ let x=Math.random()*256, y=-10, d=rnd2(-.6,.6); g.beginPath(); g.moveTo(x,y); while(y<522){ d+=rnd2(-.7,.7); d*=.85; x+=d*18; y+=rnd2(10,30); g.lineTo(x,y); if(glow&&Math.random()<.18){ g.lineTo(x+rnd2(-34,34),y+rnd2(8,30)); g.moveTo(x,y); } } g.lineWidth=w*rnd2(.6,1.3); g.stroke(); } };
  vein('rgba(64,72,96,.42)',2,7); vein('#d08a1c',5,3,'#ffb338'); g.shadowBlur=0; });
// 衣襬上的尖拱窗做成柱身浮雕。座標沿柱身高度歸一化，與石材合併成同一次繪製。
function stoneTracery(kind,tri){
  const brass=1, enamel=2, glass=3, uv=[.5,.5];
  const face=(a,b,c,m)=>tri(a,b,c,uv,uv,uv,m);
  const count=kind===2?8:kind===1?4:6;
  for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count;
    // 三層起伏形成黃銅框、深色琺瑯槽與中央稜鏡
    function lancet(y,h,r,top,w,twist=0){
      const at=(t,x,z)=>{
        const a=angle+twist*(y+t*h), d=r+(top-r)*t+z;
        return [Math.sin(a)*d+Math.cos(a)*x,y+t*h-.5,Math.cos(a)*d-Math.sin(a)*x];
      };
      const strip=(points,m)=>{
        let left,right;
        for(const [t,dx,dz] of points){
          const l=at(t,-dx*w,dz),q=at(t,dx*w,dz);
          if(left){ face(left,right,l,m); face(l,right,q,m); }
          left=l; right=q;
        }
      };
      if(twist){
        // 細銅絲隨石柱旋轉，纏繞在每道螺旋凸稜上
        const ribbon=Array.from({length:25},(_,j)=>[j/24,1,.013]);
        strip(ribbon,brass);
        strip(ribbon.map(([t])=>[t,.53,.019]),enamel);
        return;
      }
      strip([[0,0,0],[.16,1,.025],[.68,1,.025],[.84,.76,.03],[1,0,.01]],brass);
      strip([[.06,0,.032],[.2,.74,.034],[.66,.74,.036],[.8,.55,.04],[.93,0,.041]],enamel);
      const gem=(t,h,w,m)=>{
        const rim=m===glass?.077:.05, peak=m===glass?.135:.082;
        const a=at(t-h,0,rim),b=at(t,w,rim),c=at(t+h,0,rim),d=at(t,-w,rim),o=at(t,0,peak);
        face(a,b,o,m);face(b,c,o,m);face(c,d,o,m);face(d,a,o,m);
      };
      gem(.57,.27,w*.58,brass);
      gem(.57,.19,w*.39,glass);
      strip([[.13,0,.046],[.22,.1,.048],[.39,.1,.05]],brass);
    }
    if(kind===2){
      lancet(.066,.129,.558,.558,.191);
      lancet(.22,.193,.467,.467,.16);
      lancet(.44,.172,.375,.375,.13);
      lancet(.64,.13,.291,.272,.1);
    }else if(kind===1){
      lancet(.1,.62,.45,.35,.057,-9);
    }else{
      lancet(.09,.211,.45,.416,.16);
      lancet(.33,.388,.418,.35,.159);
    }
    // 冠部外張的葉片，從側面也能看出輪廓
    const point=(r,y,x=0)=>[Math.sin(angle)*r+Math.cos(angle)*x,y-.5,Math.cos(angle)*r-Math.sin(angle)*x];
    const base=point(.35,.728),tip=point(.56,kind===2?.907:.86),crest=point(.555,.79);
    for(const side of [-1,1]){
      const edge=point(.44,.794,.117*side);
      face(base,edge,crest,brass);face(crest,edge,tip,brass);
      const inner=point(.529,.794,.069*side);
      face(point(.492,.768),inner,point(.586,.798),enamel);
      face(point(.586,.798),inner,point(.566,.845),enamel);
    }
  }
}
const ST_PILLAR=[];
function stonePillarGeo(kind){ if(ST_PILLAR[kind]) return ST_PILLAR[kind];
  const N=kind===2?8:kind===1?32:40, M=0, B=1, rows=[];   // [高度, 半徑, 材質（0 石 1 銅）, 凹槽深度]
  const add=(y,r,m,f=0)=>rows.push([y,r,m,f]);
  if(kind===2) [[0,0,B],[0,.62,B],[.03,.66,B],[.045,.5,B],[.06,.6,M],[.2,.6,M],[.2,.64,B],[.215,.64,B],[.215,.5,M],[.42,.5,M],[.42,.54,B],[.432,.54,B],[.432,.4,M],[.62,.4,M],[.62,.45,B],[.635,.45,B],[.635,.31,M],[.78,.29,M],[.78,.36,B],[.8,.36,B],[.8,.25,B],[1,0,B]].forEach(q=>add(...q));
  else { const d=kind===1?.2:.11; [[0,0,M],[0,.64,M],[.03,.64,M],[.03,.56,B],[.045,.6,B],[.06,.54,B],[.06,.5,M],[.085,.44,M]].forEach(q=>add(...q));
    for(let k=0;k<=(kind===1?22:3);k++){ const t=k/(kind===1?22:3); add(.1+t*.62,.45-.1*t,M,d); if(kind===0&&k===1){ /* 中段銅環 */ add(.307,.415,B);add(.307,.48,B);add(.325,.48,B);add(.325,.415,B); } }
    [[.73,.35,M],[.73,.44,B],[.75,.46,B],[.77,.4,B],[.77,.3,M],[.8,.3,M],[.8,.26,B],[1,0,B]].forEach(q=>add(...q)); }
  const pt=([y,r,,f],i)=>{ const a=i/N*6.2832+(kind===1?y*9:0)+(kind===2?.3927:0), q=r*(1-f*(kind===1?.5-.5*Math.cos(i/N*6.2832*4):Math.abs(Math.sin(i/N*6.2832*5)))); return [Math.cos(a)*q,y-.5,Math.sin(a)*q]; };
  const pos=[], uv=[], mat=[], tri=(a,b,c,ua,ub,uc,m)=>{ pos.push(...a,...b,...c); uv.push(...ua,...ub,...uc); mat.push(m,m,m); };
  for(let k=0;k<rows.length-1;k++) for(let i=0;i<N;i++){ const a=pt(rows[k],i), b=pt(rows[k],i+1), c=pt(rows[k+1],i+1), d=pt(rows[k+1],i), m=rows[k][2]&&rows[k+1][2]?1:0, U=(q,y)=>[q/N,y]; tri(a,d,c,U(i,rows[k][0]),U(i,rows[k+1][0]),U(i+1,rows[k+1][0]),m); tri(a,c,b,U(i,rows[k][0]),U(i+1,rows[k+1][0]),U(i+1,rows[k][0]),m); }
  stoneTracery(kind,tri);
  if(kind===2){ // 尾端日輪：外圈＋放射芒（高度方向先除以長寬比，放大後才是正圓）
    const K=3.75, R=.9, cy=.24, bar=(x0,y0,x1,y1,w)=>{ const L=Math.hypot(x1-x0,y1-y0), nx=-(y1-y0)/L*w, ny=(x1-x0)/L*w, P=(x,y,z)=>[x,y/K+cy-.5,z], A=P(x0+nx,y0+ny,.05),Bp=P(x0-nx,y0-ny,.05),C=P(x1-nx,y1-ny,.05),D=P(x1+nx,y1+ny,.05); tri(A,Bp,C,[0,0],[0,0],[0,0],1); tri(A,C,D,[0,0],[0,0],[0,0],1); };
    for(let i=0;i<36;i++){ const a=i/36*6.2832, b=(i+1)/36*6.2832; bar(Math.cos(a)*R,Math.sin(a)*R,Math.cos(b)*R,Math.sin(b)*R,.045); bar(Math.cos(a)*R*.84,Math.sin(a)*R*.84,Math.cos(b)*R*.84,Math.sin(b)*R*.84,.018); if(i%3===0) bar(Math.cos(a)*R*1.04,Math.sin(a)*R*1.04,Math.cos(a)*R*(i%9?1.2:1.42),Math.sin(a)*R*(i%9?1.2:1.42),.03); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // 光影直接畫進頂點色：暗面偏冷藍、亮面暖白，像油畫的冷暖對比
  g.computeVertexNormals(); const n=g.attributes.normal, col=[], c=new THREE.Color(), pal=[['#34434d','#c5b79f','#fff9ed'],['#4e2c16','#cf9040','#fff0be'],['#07191e','#11424a','#338387'],['#216b74','#84e9cf','#fff7ce']].map(q=>q.map(x=>new THREE.Color(x).convertSRGBToLinear()));
  for(let i=0;i<n.count;i++){ const l=clamp(.5-n.getX(i)*.42+n.getZ(i)*.2+n.getY(i)*.03,0,1), q=pal[mat[i]]; l<.5?c.copy(q[0]).lerp(q[1],l*2):c.copy(q[1]).lerp(q[2],l*2-1); col.push(c.r,c.g,c.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return ST_PILLAR[kind]=g; }
const ST_PMAT={}; const stonePillarMat=b=>ST_PMAT[b]||(ST_PMAT[b]=new THREE.MeshBasicMaterial({map:stoneMarble(),vertexColors:true,side:THREE.DoubleSide,color:new THREE.Color(b,b,b)}));
let stKind=0;
function stoneObelisk(w,h,b=1,ghost,kind=stKind++%2){ const g=new THREE.Group(), m=new THREE.Mesh(stonePillarGeo(kind),ghost||stonePillarMat(Math.min(1.25,b))); m.scale.set(w*1.45,h,w*1.45); g.add(m); return g; }
const stoneGhostMat=()=>{ const m=sfxMat('#ffffff',stoneFaceBP(),.9); return m; };
// 先浮出藍圖，delay 後石柱砸下（down）或頂出（up）
function stonePillar(x,z,{w=.7,h=2.2,from='up',turn=.5,tilt=0,delay=110,life=.95,bright=1,onHit}={}){
  const kind=w>.6?2:stKind++%2, gm=stoneGhostMat(), gh=stoneObelisk(w,h,1,gm,kind); gh.position.set(x,h/2,z); gh.rotation.set(0,turn,tilt);
  cfFx(gh,(delay+150)/1000,k=>{ gh.scale.set(1,Math.min(1,k*3),1); gh.position.y=h/2*gh.scale.y; gm.opacity=k>.6?(1-k)/.4:.9; });
  vfxLater(delay,()=>{ const m=stoneObelisk(w,h,bright,null,kind); m.rotation.set(0,turn,tilt); m.position.set(x,from==='down'?8:-h,z); const inK=.11/life; let hit=false;
    cfFx(m,life,k=>{ const u=Math.min(1,k/inK), sink=k>.74?(k-.74)/.26:0; m.position.y=(from==='down'?h/2+(1-u*u)*(7.5-h/2):h/2-(1-u)*(1-u)*h*1.3)-sink*sink*(h+.3); if(u>=1&&!hit){ hit=true;
      sfxParticles(14,'#8a7a66',.9,.9,()=>({p:[x+rnd2(-.5,.5),.15,z+.2],v:[rnd2(-1.3,1.3),rnd2(.2,.8),0]}),{tex:SFX.smoke,normal:true,grow:1}); sfxParticles(18,'#ffc04a',.2,.7,()=>{ const a=Math.random()*6.28; return {p:[x,.15,z+.3],v:[Math.cos(a)*rnd2(1,3.4),rnd2(2,5),Math.sin(a)]}; },{grav:10}); fxRing(new THREE.Vector3(x,0,z),'#ffb52e',w*3,.45); onHit&&onHit(); } }); });
}
// 天降岩柱：尖端朝下的方尖碑先在敵人上空列陣（藍圖→成形），再斜斜地連續刺下，最後一根最大
// 尾光從柱底的琥珀色淡到透明，避免多面疊色蓋過雕紋
const stoneWake=()=>cfTex('stWake',8,128,g=>{
  const r=g.createLinearGradient(0,0,0,128);
  r.addColorStop(0,'rgba(240,189,110,0)');
  r.addColorStop(.65,'rgba(253,180,76,.34)');
  r.addColorStop(1,'rgba(255,223,149,.78)');
  g.fillStyle=r;g.fillRect(0,0,8,128);
});
const ST_RAIN=n=>Array.from({length:n},(_,i)=>i===n-1?250+i*75+45:250+i*75);   // 每一段命中的時間（傷害跳字也照這個）
// 紙上建築：石灰岩、石墨色陰影，黃銅只留給接縫與拱心石。
function stStoneMaterial(tone=0){
  const colors=['#eee8dc','#464e63','#ffbf57','#8793a7'];
  const map=cfTex('stLimestone',256,256,g=>{
    g.fillStyle='#faf8f4';g.fillRect(0,0,256,256);
    for(let i=0;i<1400;i++){
      g.fillStyle=i%4?'#35313d11':'#ffffff77';
      g.fillRect(Math.random()*256,Math.random()*256,Math.random()*3,Math.random()*2);
    }
    // 剖線、墨點和石紋在同一張灰階底圖上，避免石梁看起來像光滑的塑膠。
    const shade=g.createLinearGradient(0,0,210,256);
    shade.addColorStop(0,'#0413314f');shade.addColorStop(.54,'#2c284100');shade.addColorStop(1,'#23193536');
    g.fillStyle=shade;g.fillRect(0,0,256,256);
    for(let i=0;i<46;i++){
      g.strokeStyle=i%6?'#1c29430f':'#24344b33';g.lineWidth=i%3?1:2;
      g.beginPath();g.moveTo(i*6,0);g.lineTo(i*6-rnd2(0,30),rnd2(10,140));g.stroke();
    }
    g.strokeStyle='#4d4e6955';g.lineWidth=2;g.strokeRect(6,6,244,244);
    g.strokeRect(14,14,228,228);
    g.fillStyle='#45425188';for(const x of [20,230])for(const y of [20,230])g.fillRect(x,y,6,6);
    g.strokeStyle='#fff';g.strokeRect(1,1,254,254);
  });
  return stStoneMaterial.cache[tone] ||= new THREE.MeshBasicMaterial({
    color:new THREE.Color(colors[tone]).convertSRGBToLinear(),map,vertexColors:true,fog:false
  });
}
stStoneMaterial.cache=[];

// 依面方向烘焙冷暖明暗；拱石依內外半徑縮放成楔形。
function stBlock(w,h,d,tone=0,taper=0){
  const geo=new THREE.BoxGeometry(w,h,d), p=geo.attributes.position,n=geo.attributes.normal,col=[];
  for(let i=0;i<p.count;i++){
    const side=n.getX(i),up=n.getY(i);
    const l=up>0?1.28:up<0?.24:side<0?.7:side>0?.38:1;
    col.push(l,l+(1-l)*.05,l+(1-l)*.19);
    if(taper) p.setX(i,p.getX(i)*(1+taper*2*p.getY(i)/h));
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return new THREE.Mesh(geo,stStoneMaterial(tone));
}
function stOutline(w,h,d,col='#ffe9ae'){
  const box=new THREE.BoxGeometry(w,h,d), edges=new THREE.EdgesGeometry(box);
  box.dispose();
  return new THREE.LineSegments(edges,new THREE.LineBasicMaterial({
    color:col,transparent:true,opacity:.83,depthWrite:false,fog:false
  }));
}
const stEase=x=>1-(1-clamp(x,0,1))**3;
const stSmooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};

function stBlueprint(){
  return cfTex('stElevation',1536,1024,g=>{
    const sky=g.createRadialGradient(768,460,20,768,500,820);
    sky.addColorStop(0,'#b7b3af');sky.addColorStop(.34,'#526078');sky.addColorStop(.72,'#242e41');sky.addColorStop(1,'#0c121e');
    g.fillStyle=sky;g.fillRect(0,0,1536,1024);
    for(let i=0;i<32000;i++){
      g.fillStyle=i%2?'#0b162414':'#fffae711';g.fillRect(Math.random()*1536,Math.random()*1024,1.6,2);
    }
    g.translate(768,505);
    g.lineWidth=1;
    for(let i=-22;i<=22;i++){
      g.strokeStyle=i%5?'#eff7ff17':'#eff7ff44';
      g.beginPath();g.moveTo(i*38,-520);g.lineTo(i*38,520);g.moveTo(-770,i*38);g.lineTo(770,i*38);g.stroke();
    }
    g.strokeStyle='#ecf4ff77';
    for(const r of [116,150,222,228,334,387,393,490]){
      g.beginPath();g.arc(0,0,r,Math.PI*.84,Math.PI*2.16);g.stroke();
    }
    for(const sign of [-1,1]){
      g.save();g.scale(sign,1);
      for(const x of [150,222,334,387,490]){
        g.beginPath();g.moveTo(x,-445);g.lineTo(x,550);g.moveTo(x-9,-367);g.lineTo(x+9,-385);g.stroke();
      }
      for(let j=0;j<10;j++){
        g.beginPath();g.moveTo(0,0);g.lineTo(900,100+j*95);g.stroke();
      }
      g.restore();
    }
    g.strokeStyle='#ffd99b';g.beginPath();g.moveTo(-580,-376);g.lineTo(580,-376);g.stroke();
    g.fillStyle='#fff2da';g.font='16px Georgia';g.fillText('A    /    A′',-570,-392);g.fillText('S    1 : 50',495,-392);
    for(let i=0;i<200;i++)g.fillRect(rnd2(-750,750),rnd2(-500,500),rnd2(1,4),1.6);
  });
}

// 獨立於戰場座標的透視舞台，保留原本的相機與骨架更新流程。
function stConstruction(c){
  const shot=new THREE.Group(), space=new THREE.Group(), arch=new THREE.Group();
  shot.add(space);space.add(arch);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(32,21.33),new THREE.MeshBasicMaterial({map:stBlueprint(),fog:false}));
  back.position.z=-9; shot.add(back);
  const blocks=[];
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const block=stBlock(.91,.735,1.12,i===1?1:0);
      arch.add(block);
      blocks.push({block,x:3.22*s,y:-3.65+i*.76,start:i*.045,angle:0,s});
    }
    for(let i=0;i<8;i++){
      const a=(8-i)*Math.PI/17;
      const block=stBlock(.572,.91,1.12,i===3?1:0,.14);
      arch.add(block);
      blocks.push({block,x:3.22*Math.sin(a)*s,y:3.22*Math.cos(a)-.41,start:.2+i*.072,angle:-a*s,s});
    }
    // 遠方錯位的階梯和近景懸臂，鏡頭前進時有視差。
    for(let i=0;i<15;i++){
      const step=stBlock(2.15,.24,.73,i%6===0?2:3);
      step.position.set(s*(4.85+.16*i),-3.1+i*.41,1.8-i*.7);
      step.rotation.y=-s*.46;space.add(step);
    }
  }
  const traces=new THREE.Group();
  arch.add(traces);
  const lines=[];
  // 平行弧線沿外緣書寫，完成後保留為金屬嵌線。
  for(const radius of [2.83,3.57,3.82,4.04]){
    const path=[];
    for(let j=0;j<=96;j++){
      const a=j*Math.PI/96;
      path.push(new THREE.Vector3(Math.cos(a)*radius,Math.sin(a)*radius-.41,.59));
    }
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),new THREE.LineBasicMaterial({color:radius<3.7?'#ffca71':'#f5eedb',transparent:true,depthWrite:false,fog:false}));
    traces.add(line);lines.push(line);
  }
  const crown=stBlock(.63,1.24,1.44,2,.18);
  const key=new THREE.Group();key.add(crown);arch.add(key);
  const inset=stBlock(.29,.29,.05,1);
  inset.position.z=.735;inset.rotation.z=Math.PI/4;key.add(inset);
  let jewel;
  const dust=Array.from({length:T3.mobile?20:42},(_,i)=>{
    const q=rnd2(.07,.32),m=i%5?stBlock(q,q,q,i%3===0?2:1):stOutline(q*2,q*2,q*2);
    space.add(m);return {m,a:i*2.4,r:rnd2(2,6.9),z:rnd2(-3,3)};
  });
  const platform=new THREE.Group();space.add(platform);
  for(let i=0;i<7;i++){
    const m=stBlock(2.22,.43,.58,i===2?2:i%2?1:0);
    m.position.set(-.33*i,-.215-i*.37,i*.44);platform.add(m);
  }
  let hero;
  rigLoad(c.id).then(r=>{
    if(!shot.parent)return;
    const anchor=new THREE.Group();
    anchor.scale.setScalar(4.12);
    hero=animActor(r);platform.add(anchor);anchor.add(r.mesh);
    jewel=stJewel(r);r.mesh.add(jewel.group);
  }).catch(()=>{}); // 尚未載入立繪時仍可完成築拱
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(28,18),new THREE.MeshBasicMaterial({
    color:'#fff5da',depthWrite:false,depthTest:false,transparent:true,opacity:0,fog:false
  }));
  flash.renderOrder=10000;shot.add(flash);
  const duration=cfLife(2.55),start=performance.now();
  cfFx(shot,2.55,(k,dt)=>{
    const t=Math.max(k,(performance.now()-start)/1000/duration)*2.55;
    shot.visible=T3.mode==='battle'&&t>.56&&t<2.53;
    if(hero){
      animUpdate(hero,dt);
      stConduct(hero,jewel,stSmooth((t-.78)/.83),t,true);
    }
    if(!shot.visible)return;
    const cam=T3.cam, fov=Math.tan(cam.fov*Math.PI/360);
    shot.position.copy(cam.position);shot.quaternion.copy(cam.quaternion);
    shot.translateZ(-2.1);shot.scale.setScalar(2.1*fov/4.5);
    const enter=stEase((t-.56)/.9), run=stSmooth((t-1.85)/.69), build=t-.6;
    space.position.set(1.38*(1-enter),-.32+.4*enter,1.6*(1-enter)+run*6.6);
    space.rotation.set(.08,.66*(1-enter)-.19,-.19*(1-enter)+.07*run);
    arch.position.z=-.68;
    for(const {block,x,y,start,angle,s} of blocks){
      const fly=1-stEase((build-start)/.48);
      block.position.set(x+s*fly*3.5,y+fly*(1.3+start*3),fly*2.3);
      block.rotation.set(fly*.81,fly*s*1.5,angle+fly*s*.42);
    }
    for(const l of lines){
      l.geometry.setDrawRange(0,Math.ceil(97*stSmooth((t-.72)/.96)));
      l.material.opacity=.66+.28*Math.cos(t*7);
    }
    key.position.set(0,2.82+4*(1-stEase((t-1.62)/.31)),.05);
    platform.position.set(0,-2.35,1.32);
    platform.rotation.y=.1;
    // 鏡頭沿晶石的位置前推，角色不離開階面。
    space.position.y-=.82*run;space.position.x-=.66*run;
    dust.forEach(({m,a,r,z},i)=>{
      const angle=a+t*(i%2?.17:-.14),radius=r+.4*Math.cos(t+i)+run*r*.6;
      m.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,z);
      m.rotation.set(a+t,t*1.4,a-t);
    });
    flash.material.opacity=Math.max(1-stSmooth((t-.56)/.26),.32*Math.max(0,1-Math.abs(t-1.91)*11),stSmooth((t-2.23)/.28));
  });
}
// 直線透視的標尺先劃過目標，再由分節石梁沿同一軸線撞擊。
function stPortico(p){
  const frame=new THREE.Group();frame.position.copy(p);frame.position.z-=.65;
  const stones=[];
  for(let i=-5;i<=5;i++){
    const a=i*Math.PI/11, m=stBlock(.342,i?.29:.48,.5,i?0:2,.12);
    frame.add(m);stones.push({m,a});
  }
  cfFx(frame,1.39,k=>{
    const leave=stSmooth((k-.68)/.32);
    for(const {m,a} of stones){
      const lock=stEase((k-.11-.22*(1-Math.abs(a)/1.5))/.24);
      m.visible=lock>0;
      const r=1.24+(1-lock)*1.28;
      m.position.set(Math.sin(a)*r,1.49+Math.cos(a)*r+leave*1.1,0);
      m.scale.setScalar(Math.max(.001,lock*(1-leave)));
      m.rotation.set((1-lock)*.8,leave*2,-a);
    }
  });
}
function stStrike(end,ms,scale,side,heavy,onHit){
  const hit=ms*.001,life=hit+.36,flight=heavy?.185:.135;
  const axis=new THREE.Vector3(side*(heavy?.87:.71),-1,.18).normalize();
  const root=new THREE.Group(),rail=new THREE.Group();
  root.position.copy(end);root.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
  root.add(rail);
  const w=(heavy?.79:.38)*scale,L=(heavy?3.32:2.15)*scale;
  const parts=[];
  for(const [start,len,width,tone] of [[0,.13,.78,1],[.14,.04,.92,2],[.19,.52,1,0],[.73,.17,.9,3],[.92,.08,.66,2]]){
    const m=stBlock(w*width,L*len,w*width,tone);
    parts.push({m,start,len});rail.add(m);
  }
  const spine=stBlock(.085*w,L*.51,.045*w,1);
  spine.position.set(-w*.25,0,.5*w);parts.push({m:spine,start:.195,len:.51});rail.add(spine);
  const outline=stOutline(w*1.15,L*1.18,w*1.15), guide=stOutline(w*.78,6.8,w*.78,'#c5e5ff');
  guide.position.y=-3.4;rail.add(outline);root.add(guide);
  const tail=new THREE.Mesh(new THREE.PlaneGeometry(w*1.15,4),sfxMat('#ffeab4',stoneWake(),.9));
  tail.position.y=-L-1.94;tail.rotation.z=Math.PI;rail.add(tail);
  let fired=false;
  cfFx(root,life,k=>{
    const t=k*life,prev=hit-t,fire=clamp(1-prev/flight,0,1);
    const form=stEase((flight+.14-prev)/.15),exit=stSmooth((t-hit-.065)/.25);
    rail.visible=form>0;guide.material.opacity=.58*form*(1-fire);
    rail.position.y=-3.17*(1-fire*fire)+.33+exit*1.25;
    rail.rotation.y=.56+(1-fire)*.8;
    rail.scale.set(1-exit,1-exit*.6,1-exit);
    for(const {m,start,len} of parts){
      m.position.y=-L*(start+len/2)*(1+(1-form)*.52);
      m.scale.setScalar(Math.max(.001,form));
    }
    outline.position.y=-L/2;outline.material.opacity=.86*(1-exit);
    tail.visible=fire>0&&prev>0;
    if(!fired&&prev<=0){
      fired=true;onHit();
      if(heavy)stBreak(end,side,scale);
    }
  });
}
function stBreak(p,side,scale){
  // 兩層切面向外扇開，黑色碎塊勾出亮面邊緣。
  const shards=new THREE.Group();shards.position.copy(p);
  const pieces=[];
  for(let i=0;i<(T3.mobile?11:19);i++){
    const a=(i+.4)*2.95/(T3.mobile?11:19),vx=side*(Math.cos(a)*4+1.6),vy=Math.sin(a)*rnd2(2.8,6.6);
    const size=rnd2(.07,.31)*scale;
    const m=stBlock(size,size*rnd2(.6,1.6),size,i%4?1:2);
    pieces.push({m,vx,vy,vz:rnd2(-2,2)});shards.add(m);
  }
  const rays=new THREE.Mesh(new THREE.PlaneGeometry(7*scale,4.4*scale),sfxMat('#fff3e7',cfTex('stBreak',768,512,g=>{
    g.translate(384,494);
    for(let i=0;i<52;i++){
      const a=rnd2(-1.5,1.5),len=rnd2(92,470),w=rnd2(2,26);
      g.save();g.rotate(a);g.fillStyle=['#ffe1a5','#bcbfff','#fff','#95c8ff'][i%4];
      g.beginPath();g.moveTo(-w,0);g.lineTo(0,-len);g.lineTo(w,0);g.fill();g.restore();
    }
  })));
  rays.position.set(0,2.02*scale,.45);rays.renderOrder=12000;shards.add(rays);
  cfFx(shards,.6,k=>{
    const t=k*.6;
    rays.material.opacity=(1-stEase(k*2.6))*.88;
    rays.scale.x=.55+stEase(k*4)*.55;
    for(const {m,vx,vy,vz} of pieces){
      m.position.set(vx*t,Math.max(.04,vy*t-9*t*t),.2+vz*t);m.rotation.set(vx*t,vy*t,t*7);
      m.scale.setScalar(1-stSmooth((k-.45)/.55));
    }
  });
}
function stoneRain(tgt,n,big,onHit){
  const b=stagePoint(tgt,0);if(!b)return;
  ST_RAIN(n).forEach((ms,i)=>{
    const last=i===n-1,side=i%2?-1:1;
    const p=b.clone().add(new THREE.Vector3(last?0:side*.42,.12,.32));
    stStrike(p,ms,big,side,last,()=>onHit(i,last,p));
  });
}
const ST_CHIP=[]; const stoneChipMat=gold=>ST_CHIP[+gold]||(ST_CHIP[+gold]=new THREE.MeshBasicMaterial(gold?{color:new THREE.Color('#ffc65a').convertSRGBToLinear()}:{map:stoneMarble()}));
// 碎石塊飛散
function stoneDebris(x,y,z,n=8,spd=3){ for(let i=0;i<(T3.mobile?n/2:n);i++){ const s=rnd2(.08,.2), m=new THREE.Mesh(new THREE.TetrahedronGeometry(s*.9),stoneChipMat(Math.random()<.25)), vx=rnd2(-1,1)*spd, vy=rnd2(.6,1.3)*spd, w=rnd2(-9,9); cfFx(m,.9,k=>{ const t=k*.9; m.position.set(x+vx*t,Math.max(s/2,y+vy*t-5.5*t*t),z+.3); m.rotation.set(w*t,w*t*.7,0); m.scale.setScalar(k>.7?(1-k)/.3:1); }); } }

CHARFX.stone={
  ultWait:2750,   // 大招演出比一般長，等巨城立起來再繼續
  stomp:0,
  cast:{
    stS1(c){ stagePlay(c,'stone:brace'); const p=stagePoint(c,0);
      if(!p) return;
      stoneSeal(stagePoint(c,.58).add(new THREE.Vector3(0,0,-.35)),3.4,1.05,true);
      const g=new THREE.Mesh(new THREE.PlaneGeometry(4.6,4.6),sfxMat(ST_LINE,stoneGrid(),0)); g.rotation.x=-Math.PI/2; g.position.set(p.x,.05,p.z); cfFx(g,1.3,k=>{ g.scale.setScalar(Math.min(1,.3+k*3)); g.material.opacity=cfFade(k); g.material.color.set(k<.3?ST_LINE:ST_GOLD); });
      stPortico(p);
      [[-1.24,-.65,1.86],[1.24,-.65,1.86]].forEach(([x,z,h],i)=>stonePillar(p.x+x,p.z+z,{w:.27,h,delay:100+i*38,life:1.22,turn:.4+i})); vfxLater(300,()=>threeShake(.3)); },
    stS2(c){ stagePlay(c,'stone:slam'); const p=stagePoint(c,0); if(p) stoneSeal(p,3.6,.72); },
    stUlt(c){
      const life=cfLife(2.75)*1000;
      $('cutin').style.setProperty('--dur',cfLife(.84)+'s');
      for(const id of ['game','huds','fx','banner']){
        $(id).animate([{opacity:1},{opacity:0,offset:.06},{opacity:0,offset:.9},{opacity:1}],life);
      }
      c.stCity=performance.now()+cfLife(.74)*1000;
      c.stHold=c.stCity+life;
      stConstruction(c);
      vfxLater(2350,()=>{
        const p=stagePoint(c,0);if(!p)return;
        threeShake(.54);
        fxRing(p,'#fff0c6',12,.85);cfFlash(stagePoint(c,.55),'#fff0d9',5,.38);
        stoneDebris(p.x,.18,p.z,12,4);
      });
    },
  },
  hit(src,tgt,opt,hurt){
    if(!opt.quake) return false;
    const gold=hasBuff(src,'stUlt'), b=stagePoint(tgt,0); if(!b) return false; const big=Math.max(1,(actorOf(tgt)?.scale||2)/2.4);
    stoneSeal(b,(opt.label==='替代工程'?3.8:2.65)*big,gold?.65:.78);
    if(gold){ const sub=opt.label==='替代工程', now=performance.now(); if(now-(this.last||0)>200){ this.stomp++; stagePlay(src,this.stomp%2?'stone:orderA':'stone:orderB'); } this.last=now;
      stoneRain(tgt,sub?ST_HITS+2:ST_HITS,big,(i,last,p)=>{ const v=new THREE.Vector3(p.x,0,p.z); fxRing(v,'#ffb52e',last?3.4:1.5,last?.5:.3); stoneDebris(p.x,.3,p.z,last?6:2,last?3.4:2.2); cfBurst(v,'#ffc04a',last?16:7,last?4:2.6,.2,{grav:9}); threeShake(last?.42:.16); if(last) cfCrack({x:p.x-.9,z:p.z+.1},{x:p.x+1,z:p.z-.1},ST_GOLD,.6,.08); if(!i||last) hurt(); });
      return true; }
    if(opt.label==='替代工程'){ const a=stagePoint(src,0); if(!a) return false;
      fxRing(a,ST_GOLD,2.4,.5); cfCrack(a,b,ST_LINE,.6,.07); vfxLater(90,()=>cfCrack(a,b,ST_GOLD,.8,.13));
      stStrike(b.clone().add(new THREE.Vector3(0,.17,.4)),400,big,1,true,()=>{
        threeShake(.48);cfFlash(stagePoint(tgt,.35),'#ffc984',2.2);hurt();
      });
      return true;
    }
    const now=performance.now(), solo=now-(this.last||0)>200; if(solo) this.stomp++; this.last=now; const k=this.stomp, lv=src.alter||0;   // 一次反擊打多個敵人時只做一次動作
    if(solo) stagePlay(src,k%2?'stone:stompA':'stone:stompB');
    stStrike(b.clone().add(new THREE.Vector3(0,.14,.28)),235,big*(.85+lv*.06),k%2?1:-1,false,()=>{
      threeShake(.21);stoneDebris(b.x,.4,b.z+.4,6);cfBurst(b,ST_GOLD,12,3,.16);hurt();
    });
    return true;
  },
  // 常駐：變質＝環繞的刻紋方石；替代工程＝身前的石盾（剩幾層就幾塊）；石之基礎＝整個戰場的領域
  frame(a,u,dt){ const on=u.alive&&hasBuff(u,'stStance'), gold=u.alive&&hasBuff(u,'stUlt');
    stoneStanceFX(a,u,dt,gold); stoneRegalia(a,u,gold);
    if(on||a.orbit) cfOrbit(a,dt,on?u.alter:0,5,i=>stBlock(.17,.17,.17,i%2?0:2),{r:gold?1.2:1,y:gold?1.1:1.5,speed:gold?2.4:1.1,scale:gold?1.25:1});
    (a.orbit||[]).forEach(m=>{ m.rotation.y+=dt*.95; m.rotation.z=.75+.22*Math.sin(T3.t*2+m.position.x); });
    stoneWall(a,u,dt); stoneDomain(a,u,dt,gold); },
};
// 限定立繪：收筆的手貼著背心，托舉的手與披風分開控制。
// 以立繪原始座標設定權重，讓大幅轉腕時不會牽動衣領和長緞帶。
function stCostume(rig){
  const {uv,skinIndex,skinWeight}=rig.meshes[0].geometry.attributes;
  const index=Object.fromEntries(RIG_BONES.map(([name],i)=>[name,i]));
  for(let i=0;i<uv.count;i++){
    const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
    const bind=(a,b,f)=>{
      skinIndex.setXYZW(i,index[a],index[b],0,0);
      skinWeight.setXYZW(i,1-f,f,0,0);
    };
    if(y<277)bind('head','chest',stSmooth((y-197)/80));
    else if(y<636&&x>671&&(y<576||x>y+173)){
      if(x>800)bind('armLL','handL',stSmooth((x-838)/49));
      else if(y>460&&x>732)bind('armUL','armLL',stSmooth((x-732)/68));
      else{
        const cuff=stSmooth((x-678)/54)*(1-stSmooth((y-548)/61));
        skinIndex.setXYZW(i,index.chest,index.spine,index.armUL,0);
        const waist=stSmooth((y-399)/216);
        skinWeight.setXYZW(i,(1-waist)*(1-cuff),waist*(1-cuff),cuff,0);
      }
    }else if(y<710&&x>400)bind('chest','spine',stSmooth((y-360)/320));
    else if(x<415||x>704){
      const edge=stSmooth((Math.abs(x-560)-148)/162);
      bind('spine','skirt',edge*stSmooth((y-332)/410));
    }else bind('spine','root',stSmooth((y-690)/235));
  }
  skinIndex.needsUpdate=skinWeight.needsUpdate=true;
}

// 金邊彩窗的每片花瓣對應披風裡的拱窗。
function stRoseGlass(){
  return cfTex('stRoseGlass',768,768,g=>{
    g.translate(384,384);
    const circle=(r,color,width)=>{
      g.strokeStyle=color;g.lineWidth=width;
      g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke();
    };
    circle(286,'#ffdc8b',5);circle(294,'#b78142',2);
    circle(321,'#fbe8b9',1.6);
    for(let i=0;i<12;i++){
      g.rotate(Math.PI/6);
      const grad=g.createLinearGradient(0,-92,0,-287);
      grad.addColorStop(0,'#19375c44');grad.addColorStop(.54,'#16407be6');
      grad.addColorStop(.82,'#128e99');grad.addColorStop(1,'#8cfcdc');
      g.fillStyle=grad;g.strokeStyle='#f6cb7b';g.lineWidth=4;
      g.beginPath();g.moveTo(0,-90);g.bezierCurveTo(4,-135,91,-200,0,-284);
      g.bezierCurveTo(-91,-200,-4,-135,0,-90);g.fill();g.stroke();
      g.beginPath();g.moveTo(0,-122);g.lineTo(0,-284);
      g.moveTo(-35,-204);g.lineTo(0,-232);g.lineTo(35,-204);g.lineWidth=2;g.stroke();
      g.fillStyle='#fff1c6';
      g.beginPath();g.moveTo(0,-255);g.lineTo(10,-222);g.lineTo(0,-191);g.lineTo(-10,-222);g.fill();
      g.beginPath();g.moveTo(0,-287);g.lineTo(9,-313);g.lineTo(0,i%3?-339:-374);g.lineTo(-9,-313);g.fill();
      for(let j=0;j<10;j++){g.rotate(Math.PI/60);g.fillRect(-1,-315,2,j%5?9:16);}
      g.rotate(-Math.PI/6);
    }
    circle(156,'#ffd985',4);circle(148,'#fbe1af',1.5);
  });
}
function stFolio(){
  return cfTex('stFolio',384,256,g=>{
    g.fillStyle='#0c3541b0';g.fillRect(1,1,382,254);
    g.lineWidth=6;g.strokeStyle='#f4cf80';g.strokeRect(6,6,372,244);
    g.lineWidth=2;g.strokeStyle='#b1f9f6';
    for(let i=23;i<375;i+=24){g.beginPath();g.moveTo(i,20);g.lineTo(i,235);g.stroke();}
    for(let j=23;j<230;j+=24){g.beginPath();g.moveTo(19,j);g.lineTo(368,j);g.stroke();}
    g.lineWidth=6;g.strokeStyle='#ffebb3';
    for(const x of [103,192,281]){
      g.beginPath();g.moveTo(x-39,209);g.lineTo(x-39,118);g.arc(x,118,39,Math.PI,2*Math.PI);
      g.lineTo(x+39,209);g.stroke();
    }
    g.strokeRect(52,48,280,163);
  });
}

function stJewel(rig){
  if(!stClown()) stCostume(rig);   // 權重是照原立繪座標調的，小丑立繪不套
  const group=new THREE.Group(),orb=new THREE.Group(),wheel=new THREE.Group();
  group.add(orb);
  const plane=(size,map,order)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({
      transparent:true,side:THREE.DoubleSide,depthWrite:false,map,fog:false
    }));
    m.renderOrder=order;
    return m;
  };
  const folio=plane(.17,stFolio(),6);
  folio.scale.y=.69;group.add(folio);
  const rose=plane(1.1,stRoseGlass(),-4);
  rose.position.set(0,.64,-.17);wheel.add(rose);
  const dial=plane(1.07,stoneDial(),-3);
  dial.material.color.set('#efb654');dial.position.copy(rose.position);wheel.add(dial);
  rig.mesh.add(wheel);
  const brass=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffdf88').convertSRGBToLinear(),fog:false});
  const geo=new THREE.OctahedronGeometry(.059);
  const col=[];
  for(let j=0;j<8;j++){
    for(const tone of stClown()?[j%2?'#1b1418':'#d8283a',j%2?'#f4efe6':'#2a2228',j%2?'#7c0f1c':'#0b080a']:[j%2?'#007689':'#25ccb0',j%2?'#a8fff5':'#007a8b',j%2?'#005266':'#152750']){
      const c=new THREE.Color(tone).convertSRGBToLinear();
      col.push(c.r,c.g,c.b);
    }
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const gem=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,fog:false}));
  gem.scale.y=1.48;orb.add(gem);
  const cage=new THREE.Group();orb.add(cage);
  for(let i=0;i<2;i++){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.086+i*.017,.0027,6,48),brass);
    band.rotation.x=i?1.18:-.72;cage.add(band);
  }
  const satellites=Array.from({length:6},(_,i)=>{
    const m=new THREE.Mesh(new THREE.OctahedronGeometry(i%2?.007:.011),brass);
    m.scale.y=2;cage.add(m);return m;
  });
  const flare=new THREE.Mesh(new THREE.PlaneGeometry(.38,.38),sfxMat('#6df9f4',T3.glowTex,.46));
  flare.position.z=-.07;orb.add(flare);
  const track=new THREE.Group();group.add(track);
  const stars=Array.from({length:9},()=>{
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(.006),brass);
    track.add(star);return star;
  });
  return {group,orb,wheel,rose,dial,gem,cage,satellites,folio,flare,track,stars};
}

// 同一套動作驅動選角、場上模型與大招特寫。普通狀態垂腕閱圖，領域時抬腕操控星盤。
function stConduct(anim,props,amount,t,cinematic=false){
  const r=anim.rig,b=r.bones;
  const {group,orb,wheel,rose,dial,gem,cage,satellites,folio,flare,track,stars}=props;
  const action=anim.act;
  const alive=!anim.dead&&action?.kind!=='death';
  group.visible=alive;wheel.visible=alive&&amount>.002;
  if(!alive)return;
  const phase=action?clamp(action.t/action.def.dur,0,1):0;
  const cast=action?.kind.startsWith('stone:');
  const beat=cast?Math.sin(Math.PI*phase)**2:0;
  const send=cast?Math.sin(2*Math.PI*phase)*beat:0;
  const breath=Math.sin(1.65*t), cycle=Math.sin(2.45*t);
  const glance=stSmooth((Math.sin(t*1.33)-.16)/.8);
  // 手掌先抬起，再放平劃弧，晶石比手腕慢半拍；反擊會接管這段動作。
  const sweep=cinematic?0:amount*(1-beat);
  const reach=sweep*stSmooth((Math.sin(t*1.52-.8)+.38)/1.38);
  const mix=(a,b)=>a+(b-a)*amount;
  const set=(k,v)=>{b[k].rotation.z=b[k].userData.rest+v;};
  // 收筆靠胸，右側手腕托住縮尺圖。反擊時先收手、再朝目標送出。
  set('armUL',mix(-.16,.155)+.046*breath+.12*send+.085*reach);
  set('armLL',mix(-.43+.23*glance,.17*cycle+.24)+.36*send-.1*beat-.52*reach);
  set('handL',mix(.28,-.24)-.1*cycle-.31*send+.36*reach);
  set('skirt',-.036+(.036+.047*amount)*Math.sin(t*2.3)+.02*Math.sin(t*4.3)+.066*beat);
  if(!action||cast){
    set('head',mix(-.135*glance,.065*cycle)+.022*breath-.09*beat-.082*reach);
    set('spine',mix(-.045-.029*glance,.04)+.014*breath-.077*beat);
    r.mesh.position.y=0;
  }
  // 以掌心而非胸口為道具原點，跟隨肘、腕和上身動作。
  r.mesh.updateWorldMatrix(true,true);
  group.position.copy(r.mesh.worldToLocal(b.handL.localToWorld(new THREE.Vector3(.036,.013,.012))));
  const open=stSmooth(amount);
  folio.visible=open<.99;
  folio.material.opacity=(1-open)*.94;
  folio.position.set(.003,.069+.011*breath,.012);
  folio.rotation.set(-1.03+.38*glance,.32*Math.sin(t),.09*cycle);
  orb.visible=open>.001;
  orb.scale.setScalar(open*(1+beat*.36));
  const lead=sweep*stSmooth((Math.sin(1.52*t-1.2)+.38)/1.38);
  orb.position.set(.012+.06*beat+.119*lead,.144+.019*cycle+.038*beat+.067*Math.sin(lead*Math.PI),.016);
  track.visible=open>.01;
  stars.forEach((star,i)=>{
    const k=(i+1)/10;
    star.position.set(orb.position.x*k+.018*Math.sin(k*Math.PI)*cycle,orb.position.y*k*k,.014);
    const flash=.5+.5*Math.cos(t*6-k*5);
    star.scale.set(.62,1.42,.62).multiplyScalar(open*(.36+.72*flash));
  });
  gem.rotation.y=t*1.9+beat*1.6;
  cage.rotation.set(.23*breath,t*.64,.39*Math.sin(t*1.4));
  satellites.forEach((m,i)=>{
    const a=i*Math.PI/3+t*.84,d=.11+.038*beat;
    m.position.set(Math.cos(a)*d,Math.sin(a)*d,.025*Math.sin(a*2));
    m.rotation.z=a-Math.PI/2;
  });
  flare.material.opacity=.49+.1*breath+.26*beat;
  wheel.scale.setScalar(.53+.47*open+.062*beat+.043*reach);
  wheel.position.y=.64*(1-wheel.scale.y);
  rose.rotation.z=.14*t+.17*beat;
  rose.material.opacity=open*((cinematic?.91:.68)+.055*cycle);
  dial.rotation.z=-t*.23;
  dial.material.opacity=open*(.36+.18*beat);
}
function stoneStanceFX(a,u,dt,gold){
  const active=gold||u.alive&&performance.now()<(u.stHold||0);
  if(!a.jewel){
    a.jewel=stJewel(a.rig);a.rig.mesh.add(a.jewel.group);
  }
  a.hold=clamp((a.hold||0)+(active?1:-1)*dt*timeScale()*1.85,0,1);
  if(!u.alive)a.hold=0;
  stConduct(a.anim,a.jewel,stSmooth(a.hold),T3.t);
  a.hudTop=1+.14*a.hold;
}

// 選角與標題沒有戰鬥單位，仍呈現專屬的閱圖動作。
T3.hooks.push(()=>{
  if(T3.mode==='battle')return;
  for(const a of T3.actors.values()){
    if(a.key!=='stone'||!a.anim||SKINS[a.rk]?.rarity)continue;
    if(!a.jewel){
      a.jewel=stJewel(a.rig);a.rig.mesh.add(a.jewel.group);
    }
    stConduct(a.anim,a.jewel,0,T3.t);
  }
});
// 大招期間的反擊傷害拆成多段顯示，總和不變；跳字時間對準每根岩柱落地（hud.js 比這個檔晚載入，等全部載完再包 floatText）
const ST_HITS=4;
addEventListener('DOMContentLoaded',()=>{ let split=0; const _hit=stoneHit; stoneHit=function(c,e,mult,label){ split=hasBuff(c,'stUlt')&&vfxOn()?(label==='替代工程'?ST_HITS+2:ST_HITS):0; try{ return _hit(c,e,mult,label); } finally{ split=0; } };
  const _f=floatText; floatText=function(u,txt,cls){ const n=split, m=n&&/counter/.test(cls||'')&&/^(\D*)(\d+)$/.exec(txt); if(!m||+m[2]<n) return _f(u,txt,cls); split=0; fxCount++;
    const tot=+m[2], part=Math.floor(tot/(n+1)); ST_RAIN(n).forEach((ms,i)=>{ const last=i===n-1; vfxLater(ms,()=>_f(u,(last?m[1]:'')+(last?tot-part*(n-1):part),last?cls:'counter multi')); }); }; });
// 替代工程：六塊石盾排成弧形擋在面前，敵方每打一下碎一塊
function stoneWall(a,u,dt){ const n=u.alive&&u.subOn?u.subLayers:0; if(!a.wall){ if(!n) return; a.wall=[]; a.wallN=0; for(let i=0;i<6;i++){ const g=new THREE.Group(), m=stoneCube(.07,.6,.26,1.35), b=new THREE.Mesh(new THREE.BoxGeometry(.1,.68,.32),stoneGhostMat()); g.add(m,b); g.userData={q:0,m,b}; a.extra.add(g); a.wall.push(g); } }
  if(n<a.wallN) for(let i=n;i<a.wallN;i++){ const g=a.wall[i], w=g.getWorldPosition(new THREE.Vector3()); stoneDebris(w.x,w.y,w.z,6,2.2); cfFlash(w,'#ffb52e',.9,.2); } a.wallN=n;
  a.wall.forEach((g,i)=>{ const d=g.userData, t=(i-2.5)*.46, want=i<n?1:0; d.q+=(want-d.q)*Math.min(1,dt*(want?4:16)); g.visible=d.q>.02; g.position.set(Math.cos(t)*1.12,.75+Math.sin(T3.t*2+i)*.03,Math.sin(t)*1.25+.1); g.rotation.y=-t; g.scale.setScalar(Math.max(.01,d.q)); d.m.visible=d.q>.75; d.b.material.opacity=d.q>.75?.25:.9; }); }
// 領域：藍圖由左到右畫出來 → 巨城從地底升起 → 地面格線轉金；增益結束後沉回去
function stoneDomain(a,u,dt,gold){ const now=performance.now(), on=u.alive&&(gold||now<(u.stHold||0)), D=a.city; if(!D){ if(!on) return;
    const g=new THREE.Group(), W=17, H=W*896/1536, pl=(tex,o)=>new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,fog:false,...o}));
    const lt=stoneCitadel(true), sky=new THREE.Mesh(new THREE.PlaneGeometry(70,40),new THREE.MeshBasicMaterial({color:'#04121c',transparent:true,opacity:0,depthWrite:false,fog:false})), line=pl(lt,{blending:THREE.AdditiveBlending}), city=pl(stoneCitadel(false),{color:'#f9f4ff'}), grid=new THREE.Mesh(new THREE.PlaneGeometry(19,19),sfxMat(ST_LINE,stoneGrid(),0));
    sky.position.set(0,6,-5.6); city.position.set(0,-H,-5.3); line.position.set(0,H/2-.1,-5.2); grid.rotation.x=-Math.PI/2; grid.position.set(0,.03,-.5); [sky,city,line,grid].forEach((m,i)=>{ m.renderOrder=-30+i; g.add(m); }); a.extra.add(g); a.city={g,sky,line,city,grid,H,W,q:0,rise:0,t:0}; return; }
  D.g.position.set(-a.extra.position.x,0,-a.extra.position.z);
  const t=(now-(u.stCity||0))/1000/cfLife(1), building=u.stCity&&t<1.15, E=(v,w,s)=>v+(w-v)*Math.min(1,dt*s); if(on&&!D.was) D.rise=0; D.was=on;
  D.q=E(D.q,on&&t>0?1:0,on?4:2.2); D.rise=E(D.rise,on&&!building?1:0,on?5:2.5); D.g.visible=D.q>.01;
  const rv=building?clamp(t/.95,.001,1):1; D.line.scale.x=rv; D.line.material.map.repeat.x=rv; D.line.position.x=-D.W/2*(1-rv);   // 線稿由左往右畫
  D.line.material.opacity=D.q*(building?1:.95-.85*D.rise); D.sky.material.opacity=D.q*.88; D.sky.material.color.set('#04141f').lerp(new THREE.Color('#091628'),D.rise);
  D.city.position.y=D.H/2-.1-(1-D.rise)*D.H*.95; D.city.material.opacity=Math.min(.54,D.q*.72)*(D.rise>.02?1:0);
  D.grid.material.opacity=D.q*(.19+.04*Math.sin(T3.t*2)); D.grid.material.color.set(ST_LINE).lerp(new THREE.Color('#dbdcff'),D.rise);
  D.t+=dt; if(on&&D.rise>.9&&D.t>.18){ D.t=0; sfxParticles(2,'#ffc04a',.13,2.2,()=>({p:[rnd2(-7,7),.1,rnd2(-3.5,2)],v:[rnd2(-.1,.1),rnd2(.5,1.1),0]}),{}); } }
// 石之基礎・附加：領域裡的金色裂縫在目標腳下爆開
(function(){ const _raw=rawDamage; rawDamage=function(src,tgt,amt,label){ const r=_raw(src,tgt,amt,label);
  if((label==='大地工程・附加'||label==='石之基礎・附加')&&amt>0&&vfxOn()){ fxCount++; requestAnimationFrame(()=>{ sfxInit(); if(CHARFX.stone.finish?.(src,tgt)) return; const g=stagePoint(tgt,0), p=stagePoint(tgt,.45); if(!g) return; if(cfOnce('stFinal')){ stagePlay(src,'stone:slam'); threeShake(.7); } for(let i=0;i<7;i++){ const a=i/7*6.28; cfCrack(g,{x:g.x+Math.cos(a)*1.9,z:g.z+Math.sin(a)*1.1},ST_GOLD,.9,.1); } cfFlash(p,'#ff9a10',3,.4); cfBurst(g,'#ffc04a',36,5,.24); stoneDebris(g.x,.3,g.z,8,4); fxRing(g,ST_GOLD,4.5,.6); stagePlay(tgt,'crit'); }); } return r; }; })();

// ====================== 造型：戲幕小丑（SKINS.stone_clown） ======================
// 同一套動作與時機，只換貼圖與配色：大理石柱→黑白菱格柱、石塊→撲克牌、彩窗→馬戲轉盤、巨城→馬戲大帳篷，命中時噴撲克牌與紅緞帶。
const stClown=()=>typeof skinOf==='function'&&skinOf('stone')==='stone_clown';
let stThemeNow=false;
function stThemeSync(){ const c=stClown(); if(c===stThemeNow) return; stThemeNow=c;
  ST_LINE=c?'#f3ede4':'#87d8cc'; ST_GOLD=c?'#e2384a':'#efb961';
  for(const k in ST_MAT) delete ST_MAT[k]; for(const k in ST_PMAT) delete ST_PMAT[k]; stStoneMaterial.cache=[]; ST_CHIP.length=0; }
const stHarl=(g,W,H,n,a='#f4efe6',b='#16121a')=>{ g.fillStyle=a; g.fillRect(0,0,W,H); const cw=W/n, ch=cw*1.6; g.fillStyle=b;
  for(let y=-1;y<H/ch+1;y++) for(let x=-1;x<n+1;x++){ if((x+y)%2) continue; const cx=x*cw+cw/2, cy=y*ch+ch/2; g.beginPath(); g.moveTo(cx,cy-ch/2); g.lineTo(cx+cw/2,cy); g.lineTo(cx,cy+ch/2); g.lineTo(cx-cw/2,cy); g.fill(); }
  g.strokeStyle='#c9a24a'; g.lineWidth=2; for(let y=-1;y<H/ch+1;y++) for(let x=-1;x<n+1;x++){ const cx=x*cw+cw/2, cy=y*ch+ch/2; g.beginPath(); g.moveTo(cx,cy-ch/2); g.lineTo(cx+cw/2,cy); g.lineTo(cx,cy+ch/2); g.lineTo(cx-cw/2,cy); g.closePath(); g.stroke(); } };
const stSuit=(g,x,y,r,k,col)=>{ g.fillStyle=col; g.beginPath();
  if(k===0){ g.moveTo(x,y-r); g.lineTo(x+r*.7,y); g.lineTo(x,y+r); g.lineTo(x-r*.7,y); }                                   // 方塊
  else if(k===1){ g.moveTo(x,y+r); g.bezierCurveTo(x-r*1.4,y-r*.1,x-r*.6,y-r*1.2,x,y-r*.45); g.bezierCurveTo(x+r*.6,y-r*1.2,x+r*1.4,y-r*.1,x,y+r); }   // 紅心
  else { g.moveTo(x,y-r); g.bezierCurveTo(x+r*1.4,y,x+r*.6,y+r*1.1,x,y+r*.4); g.bezierCurveTo(x-r*.6,y+r*1.1,x-r*1.4,y,x,y-r); g.fillRect(x-r*.12,y+r*.2,r*.24,r*.8); }   // 黑桃
  g.fill(); };
const stCard=(g,W,H,back)=>{ g.fillStyle=back?'#a3172a':'#fbf8f2'; g.fillRect(0,0,W,H); g.strokeStyle=back?'#f1d48a':'#1a1418'; g.lineWidth=W*.05; g.strokeRect(W*.06,W*.06,W*.88,H-W*.12);
  if(back){ g.save(); g.beginPath(); g.rect(W*.12,W*.12,W*.76,H-W*.24); g.clip(); g.globalAlpha=.35; stHarl(g,W,H,6,'#a3172a','#f1d48a'); g.restore(); return; }
  stSuit(g,W/2,H/2,W*.26,(W+H)%3,(W+H)%3===2?'#16121a':'#d8283a'); stSuit(g,W*.2,H*.13,W*.09,1,'#d8283a'); stSuit(g,W*.8,H*.87,W*.09,2,'#16121a'); };
const ST_CLOWN_TEX={
  stMarble:(g,W,H)=>{ stHarl(g,W,H,4); g.fillStyle='#d8283a'; g.fillRect(0,0,W,14); g.fillRect(0,H-14,W,14); },
  stFace:(g,W,H)=>stCard(g,W,H,false),
  stLimestone:(g,W,H)=>{ stHarl(g,W,H,4,'#faf7f1','#2a2228'); g.strokeStyle='#d8283a'; g.lineWidth=6; g.strokeRect(4,4,W-8,H-8); },
  stFolio:(g,W,H)=>stCard(g,W,H,true),
  stRoseGlass:(g,W,H)=>{ g.translate(W/2,H/2); const R=W*.42;
    for(let i=0;i<16;i++){ g.fillStyle=i%2?'#16121a':(i%4?'#f4efe6':'#d8283a'); g.beginPath(); g.moveTo(0,0); g.arc(0,0,R,i*Math.PI/8,(i+1)*Math.PI/8); g.fill(); }
    g.strokeStyle='#e9c46a'; g.lineWidth=8; g.beginPath(); g.arc(0,0,R,0,6.29); g.stroke(); g.lineWidth=3; g.beginPath(); g.arc(0,0,R*.36,0,6.29); g.stroke();
    for(let i=0;i<16;i++){ g.rotate(Math.PI/8); g.fillStyle='#ffe7a3'; g.beginPath(); g.arc(0,-R-12,7,0,6.29); g.fill(); }
    g.fillStyle='#f4efe6'; g.beginPath(); g.arc(0,0,R*.3,0,6.29); g.fill(); stSuit(g,0,0,R*.17,1,'#d8283a'); },
  stCity:(g,W,H)=>stTents(g,W,H,false), stCityL:(g,W,H)=>stTents(g,W,H,true),
  stElevation:(g,W,H)=>{ const r=g.createRadialGradient(W/2,H*.45,20,W/2,H*.5,W*.6); r.addColorStop(0,'#5c1a26'); r.addColorStop(.5,'#2a0d14'); r.addColorStop(1,'#0a0507'); g.fillStyle=r; g.fillRect(0,0,W,H);
    for(let i=0;i<14;i++){ const x=i*W/13; const c=g.createLinearGradient(x-50,0,x+50,0); c.addColorStop(0,'#3a0b14'); c.addColorStop(.5,'#8e1a2b'); c.addColorStop(1,'#3a0b14'); g.fillStyle=c; g.globalAlpha=i===0||i===13?.95:.18; g.fillRect(x-60,0,120,H); }
    g.globalAlpha=.5; const s=g.createRadialGradient(W/2,H*.2,0,W/2,H*.6,H*.7); s.addColorStop(0,'#fff3d6'); s.addColorStop(1,'#fff3d600'); g.fillStyle=s; g.beginPath(); g.moveTo(W/2-60,0); g.lineTo(W/2+60,0); g.lineTo(W/2+380,H); g.lineTo(W/2-380,H); g.fill(); g.globalAlpha=1; },
  stBP:true, stDial:true, stGrid:true,
};
// 馬戲大帳篷剪影（取代巨城）
function stTents(g,W,H,line){
  const tent=(x,w,h,col)=>{ const y=H-40; g.save(); g.beginPath(); g.moveTo(x-w/2,y); g.lineTo(x-w/2,y-h*.42); g.quadraticCurveTo(x-w*.2,y-h*.62,x,y-h); g.quadraticCurveTo(x+w*.2,y-h*.62,x+w/2,y-h*.42); g.lineTo(x+w/2,y); g.closePath();
    if(line){ g.strokeStyle=ST_LINE; g.lineWidth=3; g.stroke(); }
    else { g.clip(); for(let i=-8;i<8;i++){ g.fillStyle=i%2?'#f2ece2':col; g.beginPath(); g.moveTo(x,y-h); g.lineTo(x+i*w/8,y+4); g.lineTo(x+(i+1)*w/8,y+4); g.fill(); } }
    g.restore(); g.strokeStyle=line?ST_LINE:'#e9c46a'; g.lineWidth=line?2:4; g.beginPath(); g.moveTo(x,y-h); g.lineTo(x,y-h-60); g.stroke();
    g.fillStyle=line?ST_LINE:'#d8283a'; g.beginPath(); g.moveTo(x,y-h-60); g.lineTo(x+46,y-h-48); g.lineTo(x,y-h-36); g.fill(); };
  tent(260,360,420,'#2a2228'); tent(1280,360,440,'#2a2228'); tent(560,420,560,'#d8283a'); tent(980,420,580,'#d8283a'); tent(768,640,820,'#16121a');
  if(!line){ g.strokeStyle='#e9c46a'; g.lineWidth=2; g.setLineDash([2,14]); g.beginPath(); g.moveTo(60,140); g.quadraticCurveTo(768,40,1476,140); g.stroke(); g.setLineDash([]); }
}
{ const base=cfTex; cfTex=function(name,w,h,draw){ const o=stClown()&&ST_CLOWN_TEX[name]; return o?base('clown_'+name,w,h,o===true?draw:o):base(name,w,h,draw); }; }
// 命中時噴出的撲克牌、紅緞帶與彩紙
function stClownPop(p,n=6){ if(!p) return; for(let i=0;i<(T3.mobile?Math.ceil(n/2):n);i++){ const back=Math.random()<.35, m=new THREE.Mesh(new THREE.PlaneGeometry(.2,.3),new THREE.MeshBasicMaterial({map:cfTex(back?'clownCardB':'clownCard'+(i%3),64+(back?0:i%3),96,(g,W,H)=>stCard(g,W,H,back)),side:THREE.DoubleSide,transparent:true,fog:false}));
    const a=rnd2(0,6.28), sp=rnd2(1.6,3.4), vx=Math.cos(a)*sp, vz=Math.sin(a)*.6, vy=rnd2(2.2,4.4), w=rnd2(-12,12);
    cfFx(m,1.05,k=>{ const t=k*1.05; m.position.set(p.x+vx*t,Math.max(.05,p.y+.4+vy*t-6*t*t),p.z+.4+vz*t); m.rotation.set(w*t*.6,w*t,w*t*.3); m.material.opacity=k>.75?(1-k)/.25:1; }); }
  cfBurst(p,'#d8283a',n+4,3,.18,{grav:7}); cfBurst(p,'#f4efe6',n,2.6,.14,{grav:7}); }
// 施法時頭上浮出的白面具
function stClownMask(p){ if(!p) return; const m=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:cfTex('clownMask',256,256,g=>{ g.translate(128,128);
    g.fillStyle='#f7f3ec'; g.beginPath(); g.ellipse(0,0,86,110,0,0,6.29); g.fill(); g.strokeStyle='#1a1418'; g.lineWidth=6; g.stroke();
    g.fillStyle='#1a1418'; g.beginPath(); g.ellipse(-36,-22,20,11,-.3,0,6.29); g.ellipse(36,-22,20,11,.3,0,6.29); g.fill();
    g.lineWidth=7; g.beginPath(); g.arc(0,20,46,.25,Math.PI-.25); g.stroke(); stSuit(g,-40,22,12,0,'#d8283a'); }),transparent:true,side:THREE.DoubleSide,fog:false,depthWrite:false}));
  cfFx(m,1.1,k=>{ m.position.set(p.x,p.y+.3+k*.9,p.z+.3); m.scale.setScalar(.6+stEase(k*2)*.6); m.material.opacity=k<.15?k/.15:k>.7?(1-k)/.3:1; m.rotation.y=Math.sin(k*6)*.4; }); }
{ const F=CHARFX.stone, cast=F.cast, hit=F.hit, frame=F.frame;
  for(const k of Object.keys(cast)){ const f=cast[k]; cast[k]=function(c){ stThemeSync(); const r=f.apply(this,arguments); if(stClown()){ stClownMask(stagePoint(c,.95)); vfxLater(260,()=>stClownPop(stagePoint(c,.5),k==='stUlt'?12:6)); } return r; }; }
  F.hit=function(src,tgt){ stThemeSync(); const r=hit.apply(this,arguments); if(r&&stClown()){ const gold=hasBuff(src,'stUlt'); vfxLater(gold?250:235,()=>stClownPop(stagePoint(tgt,.3),gold?4:6)); if(gold) vfxLater(ST_RAIN(ST_HITS).pop(),()=>stClownPop(stagePoint(tgt,.3),10)); } return r; };
  F.frame=function(){ stThemeSync(); return frame.apply(this,arguments); }; }
