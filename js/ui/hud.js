'use strict';
// ====================== 戰鬥 HUD ======================
// 每個單位頭上一塊浮動資訊（名字、血條、護盾、增益、大招點），每幀依 3D 投影位置跟著角色走；
// 同一個元素也是點擊範圍（點敵人選目標）。左側是我方隊伍面板。
function log(msg,cls=''){ const d=document.createElement('div'); d.textContent=msg; if(cls) d.className=cls; $('log').appendChild(d); $('logPanel').scrollTop=1e9; }
let lastSay=0;
function say(t){ const now=Date.now(); if(now-lastSay<1200) return; lastSay=now; const c=$('caster'); c.textContent=t; c.parentNode.classList.remove('pop'); void c.offsetWidth; c.parentNode.classList.add('pop'); }
function unitEl(u){ return document.querySelector(`#huds [data-uid="${uidOf(u)}"]`); }
// 螢幕座標（相對於 #world，也就是整個視窗）
function centerOf(u){ const s=stageScreen(stagePoint(u,.55)); return s?{x:s.x,y:s.y}:null; }
function fxAdd(el,ms){ $('fx').appendChild(el); setTimeout(()=>el.remove(),ms); fxCount++; }
// 同一單位短時間內的多個數字依序跳出（每個隔 110ms、左右輪流錯開），不會全部疊在一起
const fnumNext=new WeakMap();
function floatText(u,txt,cls){
  fxCount++; if(!u.isAlly&&!/heal|info/.test(cls||'')){ const n=/^[-−]?([\d,]+)/.exec(String(txt).trim()); if(n) Juice.hurt(+n[1].replace(/,/g,'')); }
  const now=performance.now(), gap=110*Math.min(1,(typeof state!=='undefined'&&state.speed)||1), q=fnumNext.get(u);
  const at=q&&q.t>now?q.t:now, i=q&&q.t>now-900?q.i+1:0; fnumNext.set(u,{t:at+gap,i});
  setTimeout(()=>{ const s=stageScreen(stagePoint(u,.8)); if(!s) return;
    const f=document.createElement('div'); f.className='fnum '+(cls||''); f.textContent=txt;
    const a=actorOf(u), tint=u.isAlly?'#ffb3a7':(typeof state!=='undefined'&&state.acting&&state.acting.isAlly&&CHARS[state.acting.id]?elemCol(CHARS[state.acting.id].elem):'#fff');
    f.style.setProperty('--tint',tint);
    f.style.left=(s.x+[0,-56,56][i%3]+rnd(-6,6))+'px'; f.style.top=(s.y-[0,14,28][i%3]+rnd(-6,6))+'px'; fxAdd(f,1350); },at-now);
}
// 「誰・招式」：大的走畫面橫幅，小的寫在那個人頭上
function banner(text,color,big){
  const i=text.indexOf('・'), who=i>0?text.slice(0,i):'', word=i>0?text.slice(i+1):text;
  if(big) return Juice.band(word,who);
  const u=allies.find(a=>who&&a.name.includes(who))||state.acting, s=u&&stageScreen(stagePoint(u,1.06)); s?pop22(s.x,s.y-18*U22(),word,34,'#fff4cf'):pop22(innerWidth/2,innerHeight*.3,word,40,'#fff4cf');
}
function shake(u){ const a=actorOf(u); if(a&&a.anim&&!a.anim.act) stagePlay(u,'hurt'); }
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function buffHtml(u){
  return u.buffs.map(b=>`<span class="bf ${b.good?'good':'bad'}">${b.name}${b.turns<90?`<i>${b.turns}</i>`:''}</span>`).join('')
    + (u.load?`<span class="bf bad">負荷<i>${u.load}</i></span>`:'')
    + (u.gem?`<span class="bf">寶石<i>${u.gem}</i></span>`:'')
    + (u.gemGuard?`<span class="bf good">護身<i>${u.gemGuard}</i></span>`:'')
    + (!u.isAlly&&u.burn?`<span class="bf bad">燃燒<i>${u.burn}</i></span>`:'')
    + (!u.isAlly&&poisonN(u)?`<span class="bf bad">中毒<i>${poisonN(u)}</i></span>`:'')
    + (!u.isAlly&&rotN(u)?`<span class="bf bad">腐質<i>${rotN(u)}</i></span>`:'')
    + (u.lsTangle?`<span class="bf bad">纏繞<i>${u.lsTangle}</i></span>`:'')
    + (u.yxWeed?`<span class="bf bad">毒草<i>${u.yxWeed}</i></span>`:'')
    + (u.yxGrass?`<span class="bf good">百草<i>${u.yxGrass}</i></span>`:'')
    + (u.yxHerb?'<span class="bf good">藥草學</span>':'')
    + (!u.isAlly&&u.tree!=null&&u.tree>0?`<span class="bf bad">${TREE[u.tree]}</span>`:'')
    + (u.charm?`<span class="bf bad">魅惑<i>${u.charm}</i></span>`:'')
    + (u.stun?'<span class="bf bad">控制</span>':'')
    + (u.isAlly&&(u.adj||dsSteps(u))?`<span class="bf good">調節${ADJ_NAME[Math.min(dsSteps(u)?4:3,1+(u.adj||0)+dsSteps(u))]}</span>`:'')
    + (u.vision?`<span class="bf good">視野<i>${u.vision}</i></span>`:'')
    + (u.secret?`<span class="bf good">秘笈<i>${u.secret}</i></span>`:'')
    + (u.extract?`<span class="bf bad">萃取<i>${u.extract}</i></span>`:'')
    + (u.refine?`<span class="bf bad">提煉<i>${u.refine}</i></span>`:'')
    + (u.halo?`<span class="bf good">光暈<i>${u.halo}</i></span>`:'')
    + (u.repay?'<span class="bf good">償還彈</span>':'')
    + (u.apb?`<span class="bf good">穿甲<i>${u.apb}</i></span>`:'')
    + (u.afterlight?`<span class="bf good">餘光<i>${u.afterlight}</i></span>`:'')
    + (u.isAlly&&shiftOn()?`<span class="bf">${lineIdx(u)+1}號位<i>腳下${state.cores[lineIdx(u)]}${state.bolts[lineIdx(u)]?`⚡${state.bolts[lineIdx(u)]}`:''}</i></span>${coreOf(u)?`<span class="bf good">核石<i>${coreOf(u)}</i></span>`:''}`:'')
    + (u.crystal?'<span class="bf good">晶化</span>':'');
}
function barHtml(u,num=true){
  const hpw=u.hp/u.maxHp*100, sw=Math.min(100,u.shield/u.maxHp*100);
  return `<div class="bar ${hpw<30?'low':''}"><i style="width:${hpw}%"></i>${u.shield>0?`<b style="width:${sw}%"></b>`:''}</div>`
    +(num?`<div class="hpn"><span>${u.endless?`距 Lv.${u.level+1} 還差 `:''}${u.hp.toLocaleString()}</span>${u.shield>0?`<span class="sh">＋${u.shield.toLocaleString()}</span>`:''}</div>`:'');
}
const pipsHtml=(n,cap,cls='')=>`<div class="pips ${cls}">${Array.from({length:cap},(_,k)=>`<span class="${k<n?'on':''}"></span>`).join('')}</div>`;

// ---------- 陣型 ----------
// 全部站同一條線，我方左、敵方右；照每個人的實際寬度排，排不下整隊一起縮小（battle.gd 的 _stand）
const ground22=()=>{ const H=innerHeight/U22(); return H-(innerHeight<520?322:350)-Math.max(0,H-1080)*.35; };
const share22=u=>u.isAlly?1:u.size?u.size/2.3:u.key==='abyss'?1.5:u.boss?1.35:u.key==='slime'?.72:1;
function battleFormation(){
  const U=U22(), W=innerWidth/U, tall=Math.min(ground22()-(innerHeight<520?165:330),W*.2), px=2*11.2*Math.tan(20*Math.PI/180)/innerHeight*U, specs=[];
  const pack=enemies.length===4&&enemies[0].endless, ours=shiftOn()?[...allies].sort((a,b)=>lineIdx(b)-lineIdx(a)):allies;
  [ours,enemies].forEach(list=>{ if(!list.length) return;
    const width=u=>{ const a=actorOf(u), r=a&&a.rig?a.rig.aspect:.667; return Math.max(tall*share22(u)*(pack&&u!==enemies[0]?.62:1)*r,150); };
    const room=W*.44-30*(list.length-1), sum=list.reduce((n,u)=>n+width(u),0), k=Math.min(1,room/sum); let x=W*.03+(room-sum*k)/2+(list[0].isAlly?0:W*.5);
    list.forEach(u=>{ const w=width(u)*k, h=tall*share22(u)*(pack&&u!==enemies[0]?.62:1)*k; u.pw22=Math.max(140,Math.min(240,w));
      specs.push({uid:uidOf(u),key:u.isAlly?u.id:u.key,unit:u,face:u.isAlly?1:-1,x:(x+w/2-W/2)*px,z:0,scale:h*px}); x+=w+30; }); });
  return specs;
}

// ---------- 浮動 HUD ----------
// 狀態列：角色自己的層數在前，再來是增益（綠）與減益（橘紅）
function rowsOf(u){
  const d=u.isAlly&&CHARS[u.id], own=d&&d.res?strip(d.res(u)).split(/[・　]/).map(t=>t.trim()).filter(t=>t&&!/ 0(\/\d+)?$/.test(t)&&!/^力場|^—|^薪火/.test(t)).map(t=>({t})):[];
  return own.concat([...buffHtml(u).matchAll(/class="bf ?(\w*)">(.*?)<\/span>/g)].map(m=>({t:strip(m[2].replace('<i>',' ')),bad:m[1]==='bad'})));
}
const chipW=t=>[...t].reduce((n,c)=>n+(c>'\u2e00'?17:9.5),10);
function chipsHtml(u,room){ const L=rowsOf(u); let w=0,h=''; for(let i=0;i<L.length;i++){ const c=chipW(L[i].t); if(i&&w+c>room-(i===L.length-1?0:30)) return h+`<span class="more">+${L.length-i}</span>`; h+=`<span class="${L[i].bad?'bad':''}">${L[i].t}</span>`; w+=c+3; } return h; }
function hudSync(){
  const host=$('huds'), units=[...allies,...enemies], keep=new Set();
  units.forEach(u=>{
    const uid=uidOf(u); keep.add(uid); let el=host.querySelector(`[data-uid="${uid}"]`);
    if(!el){ el=document.createElement('div'); el.dataset.uid=uid; el.innerHTML='<div class="hit"></div><div class="pl22"><div class="nm"><b></b><span></span></div><div class="hb"><i class="tr"></i><i class="lf"></i><i class="sd"></i></div><div class="rw"><span class="ul"></span><span class="ch"></span></div></div>'; host.appendChild(el); }
    el.className=`hud ${u.isAlly?'ally':'enemy'} ${u.alive?'':'dead'} ${u.boss?'boss':''} ${state.acting===u?'acting':''}`;
    const q=s=>el.querySelector(s), hp=Math.max(0,u.hp/u.maxHp*100), pw=u.pw22||190; el.dataset.pw=pw*U22(); el.style.setProperty('--pw',pw);
    q('.nm b').textContent=u.name+(u.endless?` Lv.${u.level}`:''); q('.nm span').textContent=u.hp.toLocaleString(); q('.nm').classList.toggle('tight',(u.name.length*20+String(u.hp).length*12.5+16)>pw);
    q('.lf').style.width=q('.tr').style.width=hp+'%'; q('.hb').classList.toggle('low',u.isAlly&&hp<30); q('.sd').style.width=u.shield>0?Math.max(3,Math.min(100,u.shield/u.maxHp*100))+'%':0;
    const need=u.isAlly?ultCost(u):u.emax||0, have=u.isAlly?u.ult:u.energy||0, short=need>6;
    q('.ul').innerHTML=need?Array.from({length:short?1:need},(_,i)=>`<i class="${short?(have>=need?'on':''):i<have?'on':''}"></i>`).join('')+(short?`<b>${have}／${need}</b>`:have>need?`<b>+${have-need}</b>`:''):'';
    q('.ch').innerHTML=chipsHtml(u,pw-(need?8+(short?70:need*18):0));
    if(u.isAlly){ const full=u.alive&&need>0&&have>=need; if(full&&!u.full22&&state.turn>1){ const s=stageScreen(stagePoint(u,.35)); if(s){ pop22(s.x,s.y,'大招就緒',32,'#f0cf74'); Juice.burst(s,'#f0cf74',12,120); } } u.full22=full;
      if(!hasArt(u.id)) q('.hit').innerHTML=artBadge(u.id); }
    stageDead(u,!u.alive);
  });
  host.querySelectorAll('.hud').forEach(el=>{ if(!keep.has(el.dataset.uid)) el.remove(); });
  hudLayout();
}
// 每幀：框住角色身體，名字和血條貼在腳下
function hudLayout(){
  if(T3.mode!=='battle') return;
  document.querySelectorAll('#huds .hud').forEach(el=>{
    const a=T3.actors.get(el.dataset.uid); if(!a){ el.style.display='none'; return; }
    const top=stageScreen(stagePoint(el.dataset.uid,1.0)), foot=stageScreen(new THREE.Vector3(a.home.x,0,a.home.z)); if(!top||!foot){ el.style.display='none'; return; }
    if(el.style.display) el.style.display='';
    const h=Math.max(40,foot.y-top.y), w=h*(a.rig?a.rig.aspect:.5)*.7, x=Math.round((foot.x-w/2)*2)/2, y=Math.round(top.y*2)/2, tf=`translate(${x}px,${y}px)`;
    if(el._tf!==tf){ el._tf=tf; el.style.transform=tf; }
    if(!(Math.abs((el._w||0)-w)<2&&Math.abs((el._h||0)-h)<2)){ el._w=w; el._h=h; el.style.width=w+'px'; el.style.height=h+'px'; }
  });
}
T3.hooks.push(hudLayout);
// 腳底固定在畫面同一個高度，不管螢幕比例
const eye22=typeof THREE!=='undefined'?new THREE.PerspectiveCamera(CAMS.battle.fov,1,.1,100):null;
T3.hooks.push(()=>{ if(T3.mode!=='battle'){ T3.view=null; return; }
  eye22.position.set(...CAMS.battle.pos); eye22.lookAt(...CAMS.battle.look); eye22.updateMatrixWorld(); const y=(1-new THREE.Vector3(0,0,0).project(eye22).y)/2*innerHeight-ground22()*U22();
  if(!T3.view) T3.view={zoom:1,y,tz:1,ty:y}; T3.view.ty=y; });
