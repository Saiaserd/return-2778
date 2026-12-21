'use strict';
// ====================== 骨架動作 ======================
// 所有角色共用同一套關鍵影格，角度是「面向右方」的寫法；敵人整個鏡像（scale.x=-1）就會面向左。
// 立繪是正面圖：畫面右側那隻手是角色的左手（armUL…），所以「往前」的動作都用 L 側。
// 角度單位：弧度，正值＝逆時針。右側手臂 +θ 往外／往前抬，左側手臂 -θ 往外抬。

const ANIM={
  // 正面立繪的手臂只能中等幅度擺動（超過約 50° 衣服、頭髮會被拉成一條），動作主要靠身體前傾、跳躍、伸縮表現
  attack:{dur:.7,keys:[
    [0,{}],
    [.3,{spine:.14,head:.08,armUL:-.25,armLL:.2,armUR:.15,x:-.035,y:.01,sx:1.03,sy:.96}],
    [.44,{spine:-.2,head:-.1,armUL:.85,armLL:.25,armUR:-.3,x:.09,y:.025,sx:.96,sy:1.05}],
    [.68,{spine:-.16,head:-.07,armUL:.75,armLL:.2,armUR:-.25,x:.07}],
    [1,{}]]},
  shoot:{dur:.66,keys:[
    [0,{}],
    [.25,{armUL:.9,armLL:.15,armUR:-.12,spine:-.06,head:-.05,sx:1.02,sy:.98}],
    [.36,{armUL:1.0,armLL:.2,armUR:-.15,spine:.1,head:.05,x:-.03}],
    [.75,{armUL:.9,armLL:.15,armUR:-.12,spine:.02}],
    [1,{}]]},
  cast:{dur:.95,keys:[
    [0,{}],
    [.22,{sx:1.04,sy:.95,y:-.01,armUL:-.1,armUR:.1}],
    [.45,{armUL:.7,armLL:.3,armUR:-.7,armLR:-.3,spine:.04,head:.1,y:.06,sx:.97,sy:1.04,glow:1}],
    [.78,{armUL:.65,armLL:.25,armUR:-.65,armLR:-.25,head:.08,y:.05,glow:.7}],
    [1,{}]]},
  hurt:{dur:.46,keys:[
    [0,{}],
    [.14,{spine:.26,head:.2,armUL:.35,armLL:.25,armUR:-.4,armLR:-.25,x:-.06,flash:1,sx:.95,sy:1.03}],
    [.45,{spine:.14,head:.1,armUL:.2,armUR:-.2,x:-.04,flash:.15}],
    [1,{}]]},
  crit:{dur:.62,keys:[
    [0,{}],
    [.12,{spine:.36,head:.28,armUL:.5,armLL:.35,armUR:-.55,armLR:-.35,x:-.13,y:.03,flash:1,sx:.93,sy:1.05}],
    [.45,{spine:.2,head:.14,armUL:.3,armUR:-.3,x:-.1,flash:.25}],
    [1,{}]]},
  death:{dur:1.15,hold:true,keys:[
    [0,{}],
    [.15,{spine:.3,head:.22,armUL:.4,armUR:-.4,x:-.05,flash:1}],
    [.5,{spine:-.25,head:-.3,armUL:.15,armUR:-.15,y:-.03,sx:1.04,sy:.92,dark:.4}],
    [1,{spine:-.1,head:-.15,armUL:.3,armUR:-.3,fall:1.45,dark:.75}]]},
  victory:{dur:1.1,hold:true,keys:[
    [0,{}],
    [.25,{sx:1.05,sy:.93,y:-.01}],
    [.5,{armUL:.8,armLL:.4,armUR:-.3,spine:.05,head:.1,y:.08,sx:.97,sy:1.04}],
    [1,{armUL:.7,armLL:.35,armUR:-.25,spine:.03,head:.06,y:0}]]},
};
// 史萊姆、深淵這種非人形：只用伸縮與位移
const ANIM_BLOB={
  attack:{dur:.6,keys:[[0,{}],[.3,{sx:1.18,sy:.8}],[.5,{sx:.85,sy:1.2,x:.12,y:.05}],[.75,{sx:1.05,sy:.95,x:.06}],[1,{}]]},
  shoot:{dur:.6,keys:[[0,{}],[.3,{sx:1.15,sy:.85}],[.5,{sx:.9,sy:1.12,x:.03}],[1,{}]]},
  cast:{dur:.8,keys:[[0,{}],[.4,{sx:.9,sy:1.15,y:.03,glow:1}],[1,{}]]},
  hurt:{dur:.45,keys:[[0,{}],[.15,{sx:1.2,sy:.8,x:-.05,flash:1}],[.5,{sx:.95,sy:1.06}],[1,{}]]},
  crit:{dur:.6,keys:[[0,{}],[.12,{sx:1.3,sy:.7,x:-.1,flash:1}],[.5,{sx:.92,sy:1.1}],[1,{}]]},
  death:{dur:1,hold:true,keys:[[0,{}],[.2,{sx:1.3,sy:.7,flash:1}],[1,{sx:1.5,sy:.15,dark:.8}]]},
  victory:{dur:.8,hold:true,keys:[[0,{}],[.5,{sx:.9,sy:1.15,y:.06}],[1,{}]]},
};
const ANIM_CH=['spine','chest','head','armUL','armLL','handL','armUR','armLR','handR','legUL','legLL','legUR','legLR','skirt',
  'x','y','sx','sy','flash','dark','glow','fall','skirtK'];
const animEase=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

function animSample(def,u){
  const K=def.keys; u=Math.max(0,Math.min(1,u));
  let i=0; while(i<K.length-2&&u>K[i+1][0]) i++;
  const [ta,a]=K[i], [tb,b]=K[i+1], k=animEase(tb>ta?(u-ta)/(tb-ta):1), out={};
  ANIM_CH.forEach(c=>{ const d=(c==='sx'||c==='sy')?1:0, va=a[c]??d, vb=b[c]??d; if(va!==d||vb!==d) out[c]=va+(vb-va)*k; });
  return out;
}

// actor：{rig, t, act:{kind,t,def}, vx, skirt, seed}
function animActor(rig){ return {rig,t:Math.random()*10,act:null,dead:false,sk:0,skv:0,px:0,seed:Math.random()*6.28}; }
function animPlay(a,kind,speed=1){
  const set=a.rig.type==='blob'?ANIM_BLOB:ANIM, def=set[kind]; if(!def) return;
  if(a.dead&&kind!=='death') return;
  a.act={kind,t:0,def,speed}; if(kind==='death') a.dead=true;
}
function animReset(a){ a.act=null; a.dead=false; }

function animUpdate(a,dt){
  a.t+=dt;
  const r=a.rig, B=r.bones, t=a.t+a.seed, blob=r.type==='blob';
  // 待機：呼吸、重心、頭微擺、手臂微晃
  const br=Math.sin(t*1.7), p={};
  if(blob){ p.sx=1+br*.035; p.sy=1-br*.04; }
  else{ p.spine=br*.018; p.head=Math.sin(t*1.7+.7)*.035; p.chest=Math.sin(t*1.7+.3)*.012;
    p.armUL=.05+Math.sin(t*1.7+.4)*.035; p.armUR=-.05-Math.sin(t*1.7+.4)*.035; p.armLL=.04; p.armLR=-.04; p.y=br*.004; }
  // 常駐姿勢（角色專屬演出設定 a.pose／a.poseK，例如飄在空中的架式）：蓋過大部分待機擺動
  const armPK=k=>k.startsWith('arm')&&r.layers&&r.layers.includes('arm'+k.slice(-1))?1.9:1;
  if(a.pose&&a.poseK>.001) for(const k in a.pose) p[k]=(p[k]||0)*(1-a.poseK*.5)+a.pose[k]*a.poseK*armPK(k);
  // 動作疊上去
  let fx={};
  if(a.act){
    const d=a.act.def; a.act.t+=dt*a.act.speed;
    let u=a.act.t/d.dur; if(u>=1&&!d.hold){ a.act=null; u=1; }
    if(a.act) fx=animSample(d,Math.min(1,u));
    // 動作進行時，待機的擺動慢慢壓下去，避免兩者打架
    const w=a.act?Math.min(1,a.act.t/.08):0, armK=k=>r.layers&&r.layers.includes('arm'+k.slice(-1))?1.9:(r.armK&&r.armK[k.slice(-1)])??1;   // 手臂有拆層才大幅揮動；json 的 armK 讓拿武器的手擺小一點，武器才不會被拉彎
    for(const k in fx){
      if(k==='sx'||k==='sy') p[k]=(p[k]??1)*(1-w)+fx[k]*w;
      else p[k]=(p[k]||0)*(1-w*.7)+fx[k]*(k.startsWith('arm')?armK(k):1); }
  }
  // 裙擺／衣襬慣性：跟著身體左右速度反向擺
  const x=p.x||0, vx=(x-a.px)/Math.max(dt,1e-3); a.px=x;
  a.skv+=(-vx*.9-a.sk*60)*dt; a.skv*=Math.exp(-dt*7); a.sk+=a.skv*dt;
  p.skirt=(p.skirt||0)+a.sk+Math.sin(t*1.3)*.012;

  // 套到骨頭
  for(const n in B){ const b=B[n]; if(n==='root') continue; b.rotation.z=b.userData.rest+(p[n]||0); }
  if(!blob){ const s=1+(p.chest||0); B.chest.scale.set(1+(p.chest||0)*.5,s,1); }
  const m=r.mesh;
  m.position.set(x,p.y||0,0);
  m.rotation.z=p.fall||0;
  m.scale.set(p.sx??1,p.sy??1,1);
  r.uni.uFlash.value=Math.max(0,p.flash||0);
  r.uni.uDark.value=p.dark||0;
  r.uni.uGlow.value=Math.max(a.hl||0,p.glow||0);
}
