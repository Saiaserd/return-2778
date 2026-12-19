'use strict';
// ====================== 戰鬥演出（動作＋3D 特效） ======================
// 遊戲邏輯會呼叫：fxBeam（攻擊／受擊）、anim（施放動作）、vfxCast、vfxCutin（大招）、vfxDeath（倒地），
// 以及 heal／giveShield／addBuff（這裡包一層加特效，不改原本行為）。
const ELEM_COL={
  火:['#ff5a1f','#ffb347','#fff1c1'], 水:['#1e9bff','#8be0ff','#ffffff'], 木:['#22c55e','#bef264','#f7fee7'],
  土:['#c97a1e','#fcd34d','#fff7d6'], 光:['#facc15','#fff59d','#ffffff'], 暗:['#8b5cf6','#e879f9','#fbe9ff'],
};
const FOE_COL=['#ff2d3d','#ff9b9b','#ffffff'];
const vfxOn=()=>T3.on&&!(typeof state!=='undefined'&&state.speed<.2);
const timeScale=()=>1/Math.max(.25,Math.min(1,(typeof state!=='undefined'&&state.speed)||1));
const vfxLater=(ms,fn)=>setTimeout(fn,ms/timeScale());
function colorsOf(u){
  if(!u) return FOE_COL;
  if(u.isGlow) return ELEM_COL.光;
  if(u.isAlly&&CHARS[u.id]) return ELEM_COL[CHARS[u.id].elem]||[CHARS[u.id].color,'#ffffff','#ffffff'];
  return FOE_COL;
}
const isMelee=u=>u&&MELEE.has(u.isAlly?u.id:u.key);

// ---------- 3D 小工具 ----------
function fxSparks(pt,color,n=18,spd=1){
  if(!T3.on||!pt) return; n=T3.mobile?Math.ceil(n*.5):n;
  const pos=new Float32Array(n*3), vel=[];
  for(let i=0;i<n;i++){ pos.set([pt.x,pt.y,pt.z],i*3); const a=Math.random()*Math.PI*2, u=Math.random()*1.6-.3;
    vel.push(new THREE.Vector3(Math.cos(a)*(1.5+Math.random()*2.5)*spd,(2+u*2.5)*spd,Math.sin(a)*(1.5+Math.random()*2.5)*spd)); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:.24,color,map:T3.glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  T3.scene.add(pts);
  T3.fx.push({obj:pts,t:0,life:.75,step(k,dt){ const a=g.attributes.position.array;
    for(let i=0;i<n;i++){ vel[i].y-=9*dt; a[i*3]+=vel[i].x*dt; a[i*3+1]=Math.max(.05,a[i*3+1]+vel[i].y*dt); a[i*3+2]+=vel[i].z*dt; }
    g.attributes.position.needsUpdate=true; pts.material.opacity=1-k; }});
}
function fxRing(pt,color,R=3,life=.6,y=.06){
  if(!T3.on||!pt) return;
  const m=new THREE.Mesh(new THREE.RingGeometry(.4,.6,64),new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2; m.position.set(pt.x,y,pt.z); T3.scene.add(m);
  T3.fx.push({obj:m,t:0,life,step(k){ const s=.3+k*R; m.scale.set(s,s,s); m.material.opacity=(1-k)*.9; }});
}
function fxPillar(pt,color,h=9,life=1){
  if(!T3.on||!pt) return;
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.55,.9,h,24,1,true),new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  c.position.set(pt.x,h/2,pt.z); T3.scene.add(c);
  T3.fx.push({obj:c,t:0,life,step(k){ c.scale.set(1+k*.8,1,1+k*.8); c.material.opacity=Math.sin(k*Math.PI)*.55; }});
}
// 斬擊弧：一片沿弧線展開的發光帶
function fxSlash(pt,color,face=1,big=1){
  if(!T3.on||!pt) return;
  const seg=24, g=new THREE.BufferGeometry(), pos=new Float32Array((seg+1)*2*3), idx=[];
  for(let i=0;i<seg;i++){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.position.copy(pt); m.position.z+=.3; m.rotation.z=(Math.random()-.5)*.8; m.scale.set(face*big,big,1); T3.scene.add(m);
  T3.fx.push({obj:m,t:0,life:.32,step(k){
    const sweep=Math.min(1,k*2.2), a0=2.3, a1=a0-sweep*3.4, R=1.05;
    for(let i=0;i<=seg;i++){ const t=i/seg, a=a0+(a1-a0)*t, w=Math.sin(t*Math.PI)*.16*(1-k*.6);
      pos.set([Math.cos(a)*(R-w),Math.sin(a)*(R-w),0, Math.cos(a)*(R+w),Math.sin(a)*(R+w),0],i*6); }
    g.attributes.position.needsUpdate=true; m.material.opacity=k<.5?1:(1-k)*2; }});
}
// 飛行彈：從 a 飛到 b，命中時呼叫 onHit
function fxBolt(a,b,color,onHit,size=.35){
  if(!T3.on||!a||!b){ onHit&&onHit(); return; }
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
  s.scale.set(size*2.2,size*2.2,1); T3.scene.add(s);
  const tail=[]; for(let i=0;i<6;i++){ const t=new THREE.Sprite(s.material.clone()); t.scale.set(size*(1.6-i*.2),size*(1.6-i*.2),1); t.material.opacity=.5-i*.07; T3.scene.add(t); tail.push(t); }
  const life=.28/timeScale(), mid=a.clone().lerp(b,.5); mid.y+=.6;
  const hist=[];
  T3.fx.push({obj:s,t:0,life,step(k){ const u=1-k, p=new THREE.Vector3(u*u*a.x+2*u*k*mid.x+k*k*b.x,u*u*a.y+2*u*k*mid.y+k*k*b.y,u*u*a.z+2*u*k*mid.z+k*k*b.z);
    s.position.copy(p); hist.unshift(p); tail.forEach((t,i)=>t.position.copy(hist[Math.min(hist.length-1,i+1)])); if(k>.97&&!this.done){ this.done=1; } }});
  setTimeout(()=>{ tail.forEach(t=>T3.scene.remove(t)); onHit&&onHit(); },life*1000);
}

// ---------- 攻擊（core.js 的 dealDamage → fxBeam） ----------
function fxBeam(src,tgt,opt={}){ fxCount++; requestAnimationFrame(()=>vfxAttack(src,tgt,opt)); }
const atkLast=new Map();
function vfxAttack(src,tgt,opt={}){
  if(!tgt) return;
  const cols=colorsOf(src), crit=!!opt.crit, on=vfxOn();
  const hitPt=()=>stagePoint(tgt,.55);
  const hurt=()=>{ if(tgt.alive!==false||tgt.hp>0) stagePlay(tgt,crit||opt.ult?'crit':'hurt'); };
  if(opt.dot){ if(on) fxSparks(stagePoint(tgt,.4),(ELEM_COL[src&&src.isAlly&&CHARS[src.id]?CHARS[src.id].elem:'火']||FOE_COL)[0],8,.6); return; }
  // 同一對攻擊者→目標短時間內只演一次動作（多段傷害不會一直重播）
  const key=uidOf(src)+'>'+uidOf(tgt), now=performance.now(), fresh=now-(atkLast.get(key)||0)>350; atkLast.set(key,now);
  const melee=src&&!opt.extra&&!opt.chase&&isMelee(src)&&opt.type!=='magic';
  if(src&&!src.isGlow&&fresh&&!opt.extra) stagePlay(src,opt.quake?'cast':melee?'attack':'shoot',tgt);
  const impact=(s)=>{ hurt(); if(!on) return; const p=hitPt(); fxSparks(p,cols[0],crit?26:opt.ult?32:16); if(crit||opt.ult) threeShake(opt.ult?.45:.22);
    if(opt.ult) fxRing(new THREE.Vector3(p.x,0,p.z),cols[1],3.2,.6); };
  if(opt.extra){ if(on){ const p=hitPt(); fxBolt(p.clone().add(new THREE.Vector3((Math.random()-.5)*2,4,0)),p,'#facc15',()=>impact(.7),.25); } else hurt(); return; }
  // 基礎石的範圍反擊：不衝過去，直接從目標腳下的地面炸開
  if(opt.quake){ vfxLater(fresh?280:60,()=>{ if(on){ const g=stagePoint(tgt,0); if(opt.ult) fxPillar(g,cols[0],7,.7); fxRing(g,cols[1],opt.ult?4:2.6,.7); threeShake(.3); } impact(1); }); return; }
  if(melee){ vfxLater(fresh?300:40,()=>{ if(on){ const a=actorOf(src); fxSlash(hitPt(),cols[1],a?a.face:1,opt.ult?1.5:1); } vfxLater(40,()=>impact(1)); }); return; }
  // 等出手動作把手推出去（shoot 約 40%）再從手上發射
  vfxLater(fresh?220:30,()=>{ const a0=src&&!src.isGlow?stageHand(src):null; if(on&&a0) fxBolt(a0,hitPt(),cols[0],()=>impact(1),opt.ult?.5:.32); else impact(1); });
}

function vfxCast(u){ stagePlay(u,'cast');
  // 雙手舉到最高點時，手上聚光
  if(vfxOn()) vfxLater(260,()=>{ const p=stageHand(u); if(p){ const c=colorsOf(u); fxSparks(p,c[0],12,.45); fxRing(new THREE.Vector3(p.x,0,p.z),c[1],1.3,.5); } }); }
function vfxDeath(u){ vfxLater(200,()=>{ stageDead(u,true); if(vfxOn()){ const p=stagePoint(u,.5); fxSparks(p,u.isAlly?colorsOf(u)[0]:'#9ca3af',30,.8); } }); }
function vfxHeal(u){ if(!vfxOn()) return; const p=stagePoint(u,.2); fxSparks(p,'#86efac',14,.7); fxRing(new THREE.Vector3(p.x,0,p.z),'#86efac',1.6,.6); }
function vfxShield(u){ if(!vfxOn()) return; const p=stagePoint(u,.5); fxRing(new THREE.Vector3(p.x,0,p.z),'#7dd3fc',2,.7); fxSparks(p,'#7dd3fc',10,.5); }
const auraLast=new Map();
function vfxAura(u,good){ if(!vfxOn()) return; const key=uidOf(u), now=performance.now(); if(now-(auraLast.get(key)||0)<350) return; auraLast.set(key,now);
  const p=stagePoint(u,0); fxRing(p,good?'#facc15':'#7c3aed',1.4,.6); fxSparks(stagePoint(u,.3),good?'#fde68a':'#c084fc',10,.6); }

// 大招：切入演出＋施法動作＋光柱
function vfxCutin(c,skill){
  stagePlay(c,'cast');
  if(!vfxOn()) return; const d=CHARS[c.id], ci=$('cutin');
  if(CHARFX[c.id]?.stageOnly){ ci.classList.remove('show'); return; }
  ci.dataset.id=c.id; ci.style.setProperty('--c',d.color); ci.querySelector('.ci-art').innerHTML=artImg(c.id);
  ci.querySelector('small').textContent=d.name; ci.querySelector('b').textContent=skill;
  ci.style.setProperty('--dur',(1.1/timeScale())+'s');
  ci.classList.remove('show'); void ci.offsetWidth; ci.classList.add('show'); fxCount++;
  if(CHARFX[c.id]) return;   // 有專屬大招演出（charfx.js）
  vfxLater(350,()=>{ const p=stagePoint(c,0); T3.zoom=1; threeShake(.5); fxRing(p,d.color,8,1.1); fxPillar(p,d.color); fxSparks(stagePoint(c,.4),d.color,40); });
}
function threeShake(n){ if(T3.on) T3.shake=Math.min(1.4,T3.shake+n); }

// 遊戲邏輯呼叫的 anim(u,'lunge'|'cast'|'ultcast')：lunge 交給 fxBeam 依目標演出，這裡只處理施法
function anim(u,kind){ if(kind==='cast'||kind==='ultcast') stagePlay(u,'cast'); }

(function(){
  const _heal=heal; heal=function(src,tgt,amt){ const h=tgt&&tgt.hp; const r=_heal(src,tgt,amt); if(tgt&&tgt.hp>h) requestAnimationFrame(()=>vfxHeal(tgt)); return r; };
  const _sh=giveShield; giveShield=function(t,amt){ const s=t&&t.shield; const r=_sh(t,amt); if(t&&t.shield>s) requestAnimationFrame(()=>vfxShield(t)); return r; };
  const _ab=addBuff; addBuff=function(u,b){ const r=_ab(u,b); if(u&&b&&(u.isAlly?b.good:!b.good)) requestAnimationFrame(()=>vfxAura(u,!!b.good)); return r; };
})();
