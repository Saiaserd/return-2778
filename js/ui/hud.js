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
  fxCount++;
  const now=performance.now(), gap=110*Math.min(1,(typeof state!=='undefined'&&state.speed)||1), q=fnumNext.get(u);
  const at=q&&q.t>now?q.t:now, i=q&&q.t>now-900?q.i+1:0; fnumNext.set(u,{t:at+gap,i});
  setTimeout(()=>{ const s=stageScreen(stagePoint(u,.8)); if(!s) return;
    const f=document.createElement('div'); f.className='fnum '+(cls||''); f.textContent=txt;
    const a=actorOf(u), tint=u.isAlly?'#ffb3a7':(typeof state!=='undefined'&&state.acting&&state.acting.isAlly&&CHARS[state.acting.id]?elemCol(CHARS[state.acting.id].elem):'#fff');
    f.style.setProperty('--tint',tint);
    f.style.left=(s.x+[0,-56,56][i%3]+rnd(-6,6))+'px'; f.style.top=(s.y-[0,14,28][i%3]+rnd(-6,6))+'px'; fxAdd(f,1350); },at-now);
}
let bannerTimer=0;
function banner(text,color,big){
  const b=$('banner'); b.textContent=text; b.style.setProperty('--c',color||'#f5d99a');
  b.className='show'+(big?' big':''); void b.offsetWidth;
  clearTimeout(bannerTimer); bannerTimer=setTimeout(()=>b.className='',1100*((typeof state!=='undefined'&&state.speed)||1)+300);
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
    + (u.isAlly&&u.adj?`<span class="bf good">調節${u.adj>=2?'三':'二'}</span>`:'')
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
function battleFormation(){
  const specs=[], tall=innerHeight>innerWidth;   // 直拿：站得更緊，角色才能放大
  allies.forEach(a=>{ const i=lineIdx(a); if(tall) return specs.push({uid:uidOf(a),key:a.id,unit:a,face:1,x:-.95-i*.85,z:i%2?-1:.55,scale:2.4}); specs.push({uid:uidOf(a),key:a.id,unit:a,face:1,x:-1.1-i*1.15,z:i%2?-.8:.5,scale:2.15}); });
  const n=enemies.length;
  const pack=n===4&&enemies[0].endless;   // 群怪：首領站後排中間，隨從在前排
  enemies.forEach((e,i)=>{ const big=pack&&i?(e.size||2)*.68:e.size?e.size:e.key==='abyss'?3.6:e.boss?3:e.key==='slime'?1.55:2.2;
    specs.push({uid:uidOf(e),key:e.key,unit:e,face:-1,x:pack?(i?1.2+(i-1)*1.6:3.3):tall?(n===1?2.3:n===2?1.2+i*1.7:.75+i*1.12):n===1?3:n===2?1.8+i*2.3:1.7+i*1.45,z:pack?(i?(i===2?.9:.4):-1.7):n===1?0:i%2?-.75:.55,scale:big}); });
  return specs;
}

// ---------- 浮動 HUD ----------
const INTENT_IC={atk:'<b>⚔</b>',ult:'<b>☄</b>',def:'<b>⛨</b>',stun:'<b>✕</b>'};
function hudSync(){
  const host=$('huds'), units=[...allies,...enemies], t=typeof curTarget==='function'?curTarget():null, keep=new Set();
  $('targets').innerHTML=enemies.map((u,i)=>u.alive?
    `<button data-index="${i}" aria-pressed="${u===t}" ${state.phase==='plan'?'':'disabled'}>${i+1} · ${u.name}${barHtml(u)}<span class="conditions">${buffHtml(u)}</span></button>`:'').join('');
  $('targets').onclick=e=>{
    const b=e.target.closest('button');
    if(b&&state.phase==='plan'){state.target=Number(b.dataset.index);render();}
  };
  units.forEach(u=>{
    const uid=uidOf(u); keep.add(uid);
    let el=host.querySelector(`[data-uid="${uid}"]`);
    if(!el){ el=document.createElement('div'); el.dataset.uid=uid; el.innerHTML='<div class="hit"></div><div class="tag"></div>'; host.appendChild(el);
      if(!u.isAlly) el.querySelector('.hit').onclick=el.querySelector('.tag').onclick=()=>{ const i=enemies.indexOf(u); if(u.alive&&i>=0&&state.phase==='plan'){ state.target=i; render(); } };
      else { el.querySelector('.hit').title=''; el.querySelector('.hit').onclick=el.querySelector('.tag').onclick=()=>{   // 點隊友＝選增益對象（再點取消）
        if(u.alive&&state.phase==='plan'){ state.allyTarget=state.allyTarget===u?null:u; render(); } }; } }
    const d=u.isAlly?CHARS[u.id]:null;
    el.className=`hud ${u.isAlly?'ally':'enemy'} ${u.alive?'':'dead'} ${u===t&&u.alive&&!u.isAlly?'target':''} ${u.isAlly&&u.alive&&u===state.allyTarget?'atarget':''} ${state.acting===u?'acting':''} ${u.boss?'boss':''}`;
    el.style.setProperty('--c',d?d.color:'#ff5a5a');
    const it=!u.isAlly&&state.phase==='plan'&&intentOf(u);
    el.querySelector('.tag').innerHTML=`${it?`<div class="intent ${it.k}">${INTENT_IC[it.k]}${it.t}${it.s?`<i>${it.s}</i>`:''}</div>`:''}<div class="nm">${u.boss?'<em>BOSS</em>':''}${u.name}${u.endless?` Lv.${u.level}`:''}</div>${barHtml(u,!u.isAlly)}
      ${!u.isAlly&&u.emax?pipsHtml(u.energy,u.emax,'en'):''}<div class="buffs">${buffHtml(u)}</div>`;
    if(u.isAlly){ const tip=(d.passives.map(p=>`【${p[0]}】${p[1]}`).join('\n')||'（無被動）')+(u.crystal&&CRYSTALS[u.id]?`\n【晶化・${crysInfo(u.id).name}】\n`+crysInfo(u.id).lines.join('\n'):'');
      const W=WEAPONS[u.weapon], wp=u.wp?`\n【武器・${W.n}】${W.fx}：${W.t(u.wp)}`:'';
      el.querySelector('.hit').title=u.name+'\n'+tip+wp; }
    if(u.isAlly&&!hasArt(u.id)) el.querySelector('.hit').innerHTML=artBadge(u.id);   // 還沒有立繪：場上先站名字徽章
    stageDead(u,!u.alive);
  });
  host.querySelectorAll('.hud').forEach(el=>{ if(!keep.has(el.dataset.uid)) el.remove(); });
  hudLayout();
}
// 每幀：把 HUD 貼到角色頭上，點擊框蓋住角色身體
function hudLayout(){
  if(T3.mode!=='battle') return;
  document.querySelectorAll('#huds .hud').forEach(el=>{
    const a=T3.actors.get(el.dataset.uid); if(!a){ el.style.display='none'; return; }
    const top=stageScreen(stagePoint(el.dataset.uid,1.0)), foot=stageScreen(stagePoint(el.dataset.uid,0));
    if(!top||!foot){ el.style.display='none'; return; }
    if(el.style.display) el.style.display='';
    const h=Math.max(40,foot.y-top.y), w=h*(a.rig?a.rig.aspect:.5)*.62;
    // 只有真的動了才改：大小每幀微幅變動會逼瀏覽器一直重新排版
    const x=Math.round((foot.x-w/2)*2)/2, y=Math.round(top.y*2)/2, tf=`translate(${x}px,${y}px)`;
    if(el._tf!==tf){ el._tf=tf; el._y=y; el.style.transform=tf; }
    if(!(Math.abs((el._w||0)-w)<2&&Math.abs((el._h||0)-h)<2)){ el._w=w; el._h=h; el.style.width=w+'px'; el.style.height=h+'px'; }
  });
}
T3.hooks.push(hudLayout);

// ---------- 我方面板 ----------
function partyHtml(){
  return allies.map(a=>{ const d=CHARS[a.id], full=a.ult>=ultCost(a);
    return `<div class="pc ${a.alive?'':'dead'} ${state.acting===a?'acting':''}" style="--c:${d.color};--e:${elemCol(d.elem)}" data-uid="${uidOf(a)}">
      <div class="face">${artFace(a.id)}</div>
      <div class="info"><div class="nm">${a.name}<span>${d.elem}</span></div>${barHtml(a)}
        <div class="ultrow">${(ultCap(a)>ULT_MAX*2?`<span class="ultnum">${a.ult}/${ultCost(a)}</span>`:pipsHtml(a.ult,ultCap(a),full?'ult full':'ult'))}${full?'<b class="ready">大招</b>':''}</div>
        ${d.res?`<div class="res">${d.res(a)}</div>`:''}<div class="conditions">${buffHtml(a)}</div></div></div>`; }).join('');
}
