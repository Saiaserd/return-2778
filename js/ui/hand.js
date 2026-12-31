'use strict';
// ====================== 戰鬥畫面（3022）：行動軸、點數、手牌、說明。照 Godot 版 battle.gd／hud.gd ======================
// 拉牌到人身上放開＝打出去；也可以點一下牌、再點一下要打誰。點場上的人會列出身上的狀態
const B22={cards:new Map(), list:[], held:null, chosen:null, drag:false, told:false, x:0, y:0, peek:null, over:null, turnKey:'', rolled:0, marks:new Map()};
const strip=h=>String(h).replace(/<br\s*\/?>/g,'　').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&amp;/g,'&').trim();
const plate=(cls,html,attr='')=>`<div class="slab ${cls}" ${attr}><div class="in">${html}</div></div>`;
const SYM22={
  單體:'<path d="M12 .5l2 3.5-.5 12h-3L10 4zM7 16.4h10l-1 1.8H8zM11 18.6h2l.3 4.8h-2.6z" transform="rotate(41 12 12)"/>',
  群體:'<path d="'+Array.from({length:16},(_,i)=>{ const a=Math.PI*2*i/16-Math.PI/2, r=11*(i%2?.42:i%4?.78:1.1); return `${i?'L':'M'}${(12+Math.cos(a)*r).toFixed(1)} ${(12+Math.sin(a)*r).toFixed(1)}`; }).join('')+'z"/>',
  增益:'<path d="M12 2l9 8v4.500l-9-8-9 8V10zM12 10.600l9 8v4.500l-9-8-9 8v-4.500z"/>', 削弱:'<g transform="rotate(180 12 12)"><path d="M12 2l9 8v4.500l-9-8-9 8V10zM12 10.600l9 8v4.500l-9-8-9 8v-4.500z"/></g>',
  治療:'<path d="M8.700 1.500h6.600v7.200h7.200v6.600h-7.200v7.200H8.700v-7.200H1.500V8.700h7.200z"/>',
  防護:'<path d="M12 .5l9.300 3.600-.5 10.100-3.800 6L12 24l-5-3.800-3.800-6L2.700 4.100z"/>', 特殊:'<circle cx="8.700" cy="14.400" r="7.500"/><circle cx="17.500" cy="7" r="4.400"/>' };
// 牌面立繪壓成一個色調（暗部、亮部各一色）
const duoMade=new Set();
function duo22(tone){
  const id='duo'+tone.slice(1); if(duoMade.has(id)) return id; duoMade.add(id);
  const a=mix22('#10201c',tone,.14), b=mix22(tone,'#fff4cf',.62), ch=(c,i)=>(parseInt(c.slice(1+i*2,3+i*2),16)/255).toFixed(3), row='.42 .826 .154 0 -.14 ';
  document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix values="${row}${row}${row}0 0 0 1 0"/><feComponentTransfer>${['R','G','B'].map((k,i)=>`<feFunc${k} type="table" tableValues="${ch(a,i)} ${ch(b,i)}"/>`).join('')}</feComponentTransfer></filter></svg>`);
  return id;
}

function render(){
  if(state.phase==='select') return;
  const u=U22(); document.documentElement.style.setProperty('--u',u+'px');
  $('game').dataset.phase=state.phase;
  stageSetActors(battleFormation());
  renderTop(); renderAxis(); renderDice(); renderHand(); renderEnSeq(); hudSync(); tell22();
  $('endTurn').disabled=!myTurn(); $('endTurn').textContent=myTurn()&&!state.axis[state.at]?'結束回合':'跳過這格';
}
// 右上：第幾波、第幾回合、全隊共用的層數
function renderTop(){
  const ed=isEndless()&&enemies[0], L=[STAGES[stageKey].name, ed?`威脅 Lv.${ed.level}・第 ${state.turn}／${ENDLESS.turns} 回合`:`第 ${Math.min(state.wave+1,WAVES.length)}／${WAVES.length} 波・第 ${state.turn} 回合`];
  if(ed) L.push(`積分 ${state.score.toLocaleString()} ${strip(edBadge(state.score))}`,`最高 ${Math.max(endlessBest(),state.score).toLocaleString()}`);
  if(enChars().length) L.push(`全隊能量 ${state.en||0}`);
  if(state.field&&state.field.pts>0) L.push(fieldTxt());
  if(state.glow>0) L.push(`餘暉 ${state.glow}`);
  if(fireChars().length) L.push(`薪火 ${state.fire||0}／${fireCap()}`);
  if(allies.some(a=>a.id==='dobalina'&&a.crystal)) L.push(`死血 ${state.deadBlood||0}`);
  $('b22top').innerHTML=L.map(t=>`<span>${t}</span>`).join('');
  $('settleBtn').hidden=!ed; $('settleBtn').disabled=state.phase!=='plan';
}
function renderAxis(){
  const ax=state.axis||[], n=ax.length, box=$('axis'), next=ax.findIndex((s,i)=>i>=state.at&&!s.mine&&s.foe?.alive), room=innerWidth/U22()-620, w=Math.min(74,room/Math.max(1,n)-8);
  box.style.setProperty('--w',w); box.style.setProperty('--n',n); box.style.setProperty('--at',Math.min(state.at,Math.max(0,n-1)));
  const h=ax.map((s,i)=>{ const it=!s.mine&&s.foe&&intentOf(s.foe), big=it&&it.k==='ult', who=s.mine&&s.by&&s.by!=='skip'?s.by:null;
    return `<div class="axt ${s.mine?'mine':'foe'} ${big?'big':''} ${i<state.at||(s.foe&&!s.foe.alive)?'gone':''} ${i===state.at?'now':''}">${plate('',who?bustHtml(who):s.mine?'我':'敵')}${i===next&&it?`<small>${it.t}</small>`:''}</div>`; }).join('')+'<i class="mark"></i>';
  if(box._h!==h){ const m=box.querySelector('.mark'); box._h=h; box.innerHTML=h; if(m) box.lastChild.replaceWith(m); }
}
const bustHtml=id=>{ if(!hasArt(id)) return CHARS[id].name[0]; const [x,y,w]=bust22(id); return `<img src="${artUrl(id)}" alt="${CHARS[id].name}" style="width:${100/w}%;transform:translate(${-x*100}%,${-y*100}%)">`; };
function renderDice(){
  const key=state.wave+'/'+state.turn, box=$('dice'), c=B22.held||B22.chosen, want=c&&!c.sp?cardPts(c.c,c.kind,c.key,freeOf(c)):0;
  if(!state.rolled){ box.innerHTML=''; return; }
  const dots=Array.from({length:Math.min(24,state.rolled)},(_,i)=>`<i class="${i>=state.pts?'off':i>=state.pts-want?'want':''}"></i>`).join('');
  box.classList.toggle('low',want>state.pts);
  if(!box.firstChild) box.innerHTML=plate('','<small>點數</small><b></b><p></p>');
  box.querySelector('p').innerHTML=dots;
  if(key!==B22.turnKey){ B22.turnKey=key; Juice.fresh(); Juice.band(`第 ${state.turn} 回合`); if(!calm22) return spin(0); }
  if(!B22.spin) box.querySelector('b').textContent=state.pts;
  if(B22.pts!=null&&B22.pts!==state.pts&&!B22.spin) kick(box);
  B22.pts=state.pts;
}
const kick=(el,cls='bump')=>{ el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
function spin(i){ const b=$('dice').querySelector('b'); if(!b) return; B22.spin=i<9; if(i<9){ b.textContent=ROLL[0]+Math.floor(Math.random()*(ROLL[1]-ROLL[0]+1)); return setTimeout(()=>spin(i+1),30+i*12); } b.textContent=state.pts; kick($('dice')); Juice.burst(diceAt(),'#f0cf74',10,110); }
const mid=el=>{ const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; }, diceAt=()=>mid($('dice'));

// ---------- 手牌 ----------
const freeOf=e=>freeFor(e.c,e.kind,e.key,projection().pj.get(e.c));
function handList(){
  if(!myTurn()&&B22.list.length) return B22.list.filter(e=>!e.sp&&e.c.alive&&allies.includes(e.c)&&(e.kind!=='ult'||e.c.ult>=ultCost(e.c)));
  const out=[];
  aliveAllies().forEach(c=>{ c.skills.filter(k=>!SKILLS[k].energy).forEach(key=>out.push({id:c.id+key,c,kind:'skill',key}));
    if(!SKILLS[c.ultKey].auto&&c.ult>=ultCost(c)) out.push({id:c.id+c.ultKey,c,kind:'ult',key:c.ultKey});
    if(myTurn()) SPECIAL_CARDS.forEach((s,i)=>{ if(s.who===c.id&&s.ok()) out.push({id:'sp'+i,c,sp:s,kind:'sp'}); }); });
  return out;
}
function cardFace(e){
  const c=e.c, tone=toneOf(c), big=e.kind==='ult', t=e.sp&&document.createElement('div'); if(t) t.innerHTML=e.sp.html();
  const info=e.sp?{fx:'特殊'}:CARD22[e.key]||{}, sk=SKILLS[e.key], key=artKey(c.id), m=ART_META[key];
  const name=t?t.querySelector('b').textContent:sk.name, note=t?t.querySelector('small').textContent:sk.cardIdx!=null?`能量 +${c.cards[sk.cardIdx]}`:c.name;
  const crop=info.crop&&!big?info.crop:bust22(c.id), art=hasArt(c.id)?`<img src="${artUrl(c.id)}" alt="" draggable="false" style="width:${100/crop[2]}%;transform:translate(${-crop[0]*100}%,${-crop[1]*100}%);${big?'':`filter:url(#${duo22(tone)})`}">`:'';
  const lv=e.kind==='skill'?adjLevel(c,e.key):1;
  return {tip:t?t.firstElementChild.title:'',name,html:`<div class="fr"><div class="fc">${art}<div class="sh"></div><b style="--k:${Math.min(1,3.7/name.length)}">${name}</b><small>${lv>1?`調節${ADJ_NAME[lv]}`:note}</small></div></div><svg class="sy" viewBox="0 0 24 24">${SYM22[info.fx||(big?'群體':'增益')]||SYM22.增益}</svg><span class="pip"></span>`};
}
const put22=(el,x,y,more='')=>{ el.style.translate=`${x}px ${y}px`; el.style.transform=more; };
function renderHand(){
  const list=B22.list=handList(), box=$('hand'), u=U22(), W=innerWidth/u, H=innerHeight/u, keep=new Set(list.map(e=>e.id));
  B22.cards.forEach((el,id)=>{ if(!keep.has(id)){ el.remove(); B22.cards.delete(id); } });
  if(B22.chosen&&!keep.has(B22.chosen.id)) B22.chosen=null; if(B22.held&&!keep.has(B22.held.id)){ B22.held=null; B22.drag=false; Juice.unaim(); }
  const fresh=!B22.cards.size, xs=[0]; for(let i=1;i<list.length;i++) xs.push(xs[i-1]+146+(list[i].c===list[i-1].c?10:38));
  const room=W-230, end=xs[xs.length-1]||0, k=Math.min(1,room/(end+146)), cs=Math.max(.7,k), x0=26+(room-end*k-146*cs)/2,   // 排不下時牌一起縮小，不互相蓋住
     busy=!myTurn();
  box.classList.toggle('busy',busy);
  list.forEach((e,i)=>{
    let el=B22.cards.get(e.id); const f=cardFace(e); e.name=f.name; e.tip=f.tip;
    if(!el){ el=document.createElement('button'); el.className='pcard '+(e.kind==='ult'?'ult':e.sp?'sp':''); el.dataset.id=e.id; el.style.setProperty('--e',toneOf(e.c)); B22.cards.set(e.id,el); el._new=true; }
    if(el._f!==f.html){ el._f=f.html; el.innerHTML=f.html; }
    if(box.children[i]!==el) box.insertBefore(el,box.children[i]||null);
    const pts=e.sp?0:cardPts(e.c,e.kind,e.key,freeOf(e)), no=busy||e.sp?'':whyNot(e.c,e.kind,e.key), pip=el.querySelector('.pip');
    pip.textContent=pts; pip.classList.toggle('hot',pts>=3); el.classList.toggle('off',!!no); el.classList.toggle('on',B22.chosen?.id===e.id);
    el.setAttribute('aria-label',`${e.c.name} ${f.name}，花 ${pts} 點${no?'，'+no:''}`);
    e.x=x0+xs[i]*k; e.cs=cs; el.style.setProperty('--u',u*cs+'px'); e.y=H-212*cs-(B22.chosen?.id===e.id?50:22);
    if(B22.held?.id===e.id){ Object.assign(B22.held,{x:e.x,y:e.y}); if(B22.drag) return; }
    if(el._new){ el._new=false; if(!calm22){ el.style.transition='none'; if(fresh){ const d=diceAt(); put22(el,d.x-73*u,d.y-106*u,'rotate(.5rad) scale(.3)'); } else { put22(el,e.x*u,e.y*u,'scale(.2)'); Juice.burst({x:(e.x+73)*u,y:(e.y+106)*u},'#f0cf74',12,130,.08); } void el.offsetWidth; el.style.transition=''; el.style.transitionDelay=fresh?i*35+'ms':'0ms'; setTimeout(()=>el.style.transitionDelay='',i*35+400); } }
    put22(el,e.x*u,e.y*u);
  });
}

// ---------- 說明 ----------
// e.sp.card：複製品，照原本那張牌的規則選對象；e.sp.aim：特殊卡自己指定
const SIDE22={foe:'敵人身上',ally:'我方任一人身上',one:'要給的那位身上',mate:'要給的隊友身上',both:'敵人身上，或拉到要給大招點的隊友身上',self:'場上'};
const srcOf=e=>e.sp?.card?.()||e, aimOf=e=>{ if(e.sp&&!e.sp.card) return e.sp.aim?.()||'any'; const s=srcOf(e); return cardAim(s.c,e.sp?'skill':e.kind,s.key); };
// 隊友能不能選：自己不算隊友（只剩自己時例外）；mateOk 是那張牌另外的條件
const mateFit22=(e,u)=>{ const s=srcOf(e); return u.isAlly&&(u!==s.c||aliveAllies().length<2)&&(e.sp?.mateOk||SKILLS[s.key]?.mateOk||(()=>true))(u); };
const fits22=(e,u)=>{ const a=aimOf(e); return a==='foe'?!u.isAlly:a==='ally'||a==='one'?u.isAlly:a==='mate'?mateFit22(e,u):a==='both'?!u.isAlly||mateFit22(e,u):true; };
const deny22t=(e,u)=>['mate','both'].includes(aimOf(e))&&u.isAlly?(u===srcOf(e).c?'不能選自己，要拉到隊友身上':'這位不能再拿大招點'):`這張要拉到${SIDE22[aimOf(e)]}`;
function tell22(){
  const box=$('note22'), e=B22.held||B22.chosen; let h=''; B22.marks.clear();
  if(e){
    if(e.sp) h=`<h3>${e.c.name}・${e.name}　不占格</h3><p>${e.tip||'特殊卡'}</p><em>拉到${SIDE22[aimOf(e)]||'場上'}放開</em>`;
    else { const sk=SKILLS[e.key], free=freeOf(e), no=whyNot(e.c,e.kind,e.key), acts=!sk.noAct&&!sk.energy&&e.kind!=='ult';
      h=`<h3>${e.c.name}・${sk.name}　花 ${cardPts(e.c,e.kind,e.key,free)} 點${free?'　不占格':''}${acts?`　出手 ${e.c.actions}／${maxActs(e.c)}`:''}</h3><p>${sk.desc(e.c)}</p><em>${myTurn()&&no?no:`拉到${SIDE22[aimOf(e)]}放開`}</em>`; if(no&&myTurn()) B22.marks.no=1; else B22.marks.no=0; }
    if(!B22.marks.no&&myTurn()) [...allies,...enemies].forEach(u=>{ if(u.alive&&fits22(e,u)) B22.marks.set(uidOf(u),u===B22.over?2:1); });
  } else if(B22.peek&&B22.peek.alive&&[...allies,...enemies].includes(B22.peek)){
    const u=B22.peek, it=!u.isAlly&&intentOf(u), rows=rowsOf(u).map(r=>r.t).join('　');
    h=`<h3>${u.name}　生命 ${u.hp.toLocaleString()}／${u.maxHp.toLocaleString()}　攻擊 ${Math.round(stat(u,'atk')).toLocaleString()}　防禦 ${Math.round(stat(u,'def')).toLocaleString()}</h3><p>${it?`下一步：${it.t}${it.s?'　'+it.s:''}<br>`:''}${rows||'身上沒有狀態'}${u.shield>0?`<br>護盾 ${u.shield.toLocaleString()}`:''}</p>`;
    B22.marks.set(uidOf(u),1);
  }
  if(box._h!==h){ box._h=h; box.innerHTML=h?plate('dark',h):''; }
  if(state.rolled&&$('dice').firstChild) { const want=e&&!e.sp?cardPts(e.c,e.kind,e.key,freeOf(e)):0; $('dice').classList.toggle('low',want>state.pts); $('dice').querySelectorAll('p i').forEach((d,i)=>d.className=i>=state.pts?'off':i>=state.pts-want?'want':''); }
}

// ---------- 出牌：拖曳或點選 ----------
const areaOf=u=>{ const el=unitEl(u); if(!el||el.style.display==='none') return null; const r=el.getBoundingClientRect(), w=Math.max(r.width,parseFloat(el.dataset.pw)||0); return {x:r.left+r.width/2-w/2,y:r.top,w,h:r.height}; };
function unitAt(x,y){ let best=null,near=1e9; [...allies,...enemies].forEach(u=>{ if(!u.alive) return; const a=areaOf(u); if(!a||x<a.x||x>a.x+a.w||y<a.y||y>a.y+a.h+92*U22()) return; const d=Math.abs(a.x+a.w/2-x); if(d<near){ near=d; best=u; } }); return best; }
const homeOf=e=>{ const u=U22(); return {x:e.x*u,y:e.y*u,w:146*u*e.cs,h:212*u*e.cs}; };
function point22(e,x,y,u){ const h=homeOf(e), from={x:h.x+h.w/2,y:h.y}, yes=u&&fits22(e,u); if(!yes&&y>h.y) return Juice.unaim(); if(!yes) return Juice.aim(from,{x,y},false); const a=areaOf(u); Juice.aim(from,{x:a.x+a.w/2,y:a.y+a.h/2},true,a); }
function pop22(x,y,text,px,col,stay=.75){ const d=document.createElement('div'); d.className='pop22'; d.textContent=text; d.style.cssText=`left:${x}px;top:${y}px;font-size:${px*U22()}px;color:${col};--stay:${stay*Math.max(.25,state.speed||1)+.3}s`; $('fx').appendChild(d);
  const r=d.offsetWidth/2+8; d.style.left=Math.max(r,Math.min(innerWidth-r,x))+'px'; setTimeout(()=>d.remove(),1000*(stay+.35)); }
function deny22(e){ const el=B22.cards.get(e.id), h=homeOf(e), no=whyNot(e.c,e.kind,e.key); if(!calm22) kick(el,'deny'); if(no==='點數不夠') kick($('dice'),'no'); pop22(h.x+h.w/2,h.y-40*U22(),no,30,'#ffb08a'); }
function use22(e,u,x,y){
  if(!myTurn()) return false;
  if(u&&!fits22(e,u)){ const a=areaOf(u); pop22(a.x+a.w/2,a.y+a.h/2,deny22t(e,u),32,'#fff4cf'); return false; }
  if(!u&&(!['self','any'].includes(aimOf(e))||y>homeOf(e).y)) return false;
  if(!e.sp&&whyNot(e.c,e.kind,e.key)) return false;
  const el=B22.cards.get(e.id), r=el.getBoundingClientRect(), box={x:r.left,y:r.top,w:r.width,h:r.height}, sp=e.sp, a=areaOf(u||e.c)||box, to={x:a.x+a.w/2,y:a.y+a.h*.55}, me=areaOf(e.c)||a, pts=sp?0:cardPts(e.c,e.kind,e.key,freeOf(e));
  B22.chosen=B22.held=B22.peek=B22.over=null; B22.drag=false; Juice.unaim(); Juice.fresh();
  Juice.shatter(box,toneOf(e.c),to,e.kind==='ult'); Juice.fly(diceAt(),{x:me.x+me.w/2,y:me.y+me.h*.55},pts,'#ea9a5c');
  if(!calm22){ const U=U22(); el.style.transition='none'; put22(el,e.x*U,e.y*U,'scale(.1)'); void el.offsetWidth; el.style.transition=''; }   // 牌留在手上：在原位重新長出來
  if(sp){ state.allyTarget=u&&u.isAlly?u:null; if(u&&!u.isAlly) state.target=enemies.indexOf(u); sp.use(); state.allyTarget=null; return true; }
  playCard(e.c,e.kind,e.key,u&&!u.isAlly?u:null,u&&u.isAlly?u:null); return true;
}
const entry=el=>el&&B22.list.find(e=>e.id===el.dataset.id);
$('hand').addEventListener('pointerdown',ev=>{ const e=entry(ev.target.closest('.pcard')); if(!e||ev.button) return; ev.preventDefault(); B22.held=e; B22.drag=B22.told=false; B22.x=ev.clientX; B22.y=ev.clientY; B22.pid=ev.pointerId; B22.peek=null; B22.cards.get(e.id).classList.add('press'); tell22(); });
addEventListener('pointermove',ev=>{
  if(!document.body.classList.contains('mode-game')) return; const e=B22.held, x=ev.clientX, y=ev.clientY, U=U22();
  if(e){ if(ev.pointerId!==B22.pid) return; const el=B22.cards.get(e.id), far=Math.hypot(x-B22.x,y-B22.y)>(ev.pointerType==='touch'?10:8);
    if(!B22.drag&&far&&myTurn()){ if(!e.sp&&whyNot(e.c,e.kind,e.key)){ if(!B22.told){ B22.told=true; deny22(e); } } else { B22.drag=true; B22.chosen=null; el.classList.add('drag'); el._x=x; renderHand(); } }
    if(B22.drag){ const lean=calm22?0:Math.max(-.24,Math.min(.24,(x-(el._x??x))*.02)); el._x=x; put22(el,x-73*U,y-46*U,`rotate(${lean}rad) scale(.75)`); const u=unitAt(x,y); if(u!==B22.over){ B22.over=u; tell22(); } point22(e,x,y,u); }
    return; }
  if(B22.chosen&&myTurn()){ const u=unitAt(x,y); if(u!==B22.over){ B22.over=u; tell22(); } point22(B22.chosen,x,y,u); }
});
const drop22=ev=>{
  const e=B22.held; if(!e||ev.pointerId!==B22.pid) return false; const was=B22.drag, el=B22.cards.get(e.id); el?.classList.remove('press','drag'); B22.held=null; B22.drag=false; B22.over=null; Juice.unaim();
  if(ev.type==='pointercancel'){ renderHand(); tell22(); return true; }
  if(was){ if(use22(e,unitAt(ev.clientX,ev.clientY),ev.clientX,ev.clientY)) return true; }
  else if(!B22.told&&myTurn()) B22.chosen=B22.chosen?.id===e.id?null:e;
  renderHand(); tell22(); return true;
};
addEventListener('pointercancel',drop22);
addEventListener('pointerup',ev=>{
  if(!document.body.classList.contains('mode-game')||drop22(ev)) return;
  if(ev.button||ev.target.closest('button,.modal,#logPanel,#enSeq,.toolShade')) return;
  const u=unitAt(ev.clientX,ev.clientY), c=B22.chosen; Juice.unaim(); B22.over=null;
  if(c&&use22(c,u,ev.clientX,ev.clientY)) return;
  B22.chosen=null; B22.peek=u&&u!==B22.peek?u:null; renderHand(); tell22();
});
$('hand').addEventListener('click',ev=>{ if(ev.detail) return; const e=entry(ev.target.closest('.pcard')); if(e&&myTurn()){ B22.chosen=B22.chosen?.id===e.id?null:e; renderHand(); tell22(); } });   // 鍵盤選牌
document.addEventListener('contextmenu',e=>{ if(document.body.classList.contains('mode-game')&&e.target.closest('#game,#world')) e.preventDefault(); });
// 鍵盤：數字選牌，Enter 打出去（或跳過這格），Esc 放回去
function key22(e){
  if(!myTurn()||e.repeat) return;
  if(/^[1-9]$/.test(e.key)){ const c=B22.list[+e.key-1]; if(c){ B22.chosen=B22.chosen?.id===c.id?null:c; renderHand(); tell22(); } }
  if(e.key==='Escape'&&B22.chosen){ B22.chosen=null; Juice.unaim(); renderHand(); tell22(); }
  if(e.key==='Enter'&&!e.target.closest?.('button:not(.pcard)')){ const c=B22.chosen; e.preventDefault(); if(!c) return skipSlot(); if(!c.sp&&whyNot(c.c,c.kind,c.key)) return deny22(c); use22(c,aimOf(c)==='foe'?T():c.c,0,0); }
}
addEventListener('resize',()=>{ if(document.body.classList.contains('mode-game')&&allies.length&&state.phase!=='select') render(); });

function cardDesc(c,kind,key){ const sk=SKILLS[key]; return `<h3>${c.name}・${sk.name}</h3><p>${sk.desc(c)}</p>`; }
// ---------- 能量技能序列（戰場上方）：點一下部署／撤下，拖曳調整順序 ----------
function renderEnSeq(){
  const box=$('enSeq'), {on,off}=enLists(), all=[...on,...off]; box.hidden=!all.length; if(!all.length) return;
  const plan=state.phase==='plan', pr=plan?projection():null;
  const n=plan?Object.values(pr.hits).reduce((a,b)=>a+b,0):0;
  box.classList.toggle('locked',!plan);
  const card=(q,i)=>{ const h=plan&&i<on.length?pr.hits[q.key]||0:0, out=i>=on.length;
    return `<button class="enCard ${out?'out':plan&&!h?'idle':''} ${state.enNow===q.key?'now':''}" style="--c:${CHARS[q.c.id].color}" aria-pressed="${!out}" aria-label="${SKILLS[q.key].name}：${out?'未部署':`第 ${i+1} 個`}">
      <span class="no">${out?'＋':i+1}</span><span class="en">⚡${SKILLS[q.key].energy}</span>${SKILLS[q.key].enOnce?'<span class="once" title="一卡：每回合只放一次">一卡</span>':''}<span class="face">${artFace(q.c.id)}</span><b>${SKILLS[q.key].name}</b>${h?`<em>×${h}</em>`:''}</button>`; };
  box.innerHTML=`<div class="enHead"><b>能量技能 ${on.length}/${enMin()*2}<small>最少 ${enMin()}</small></b><span>${plan?(n?`預計施放 ${n} 次・剩 ${pr.en} 點`:`能量 ${pr.en}・打出能量卡就會施放`):`能量 ${state.en||0}`}</span></div>
    <div class="enRow">${on.map(card).join('<i>›</i>')}<i class="loop" title="還有能量就從最左邊再來一輪">↺</i>${off.length?`<span class="enBench">${off.map((q,i)=>card(q,i+on.length)).join('')}</span>`:''}</div>`;
  const cards=[...box.querySelectorAll('.enCard')], bench=box.querySelector('.enBench');
  cards.forEach((b,i)=>{
    const q=all[i], hide=()=>tell22();
    let x0=null,moved=false;
    b.onpointerenter=e=>{ if(e.pointerType==='mouse'&&x0===null){ $('note22')._h=''; $('note22').innerHTML=plate('dark',cardDesc(q.c,'skill',q.key)); } };
    b.onpointerleave=hide;
    b.onpointerdown=e=>{ if(state.phase!=='plan'||e.button) return; x0=e.clientX; moved=false; b.setPointerCapture(e.pointerId); };
    b.onpointermove=e=>{ if(x0===null) return; const dx=e.clientX-x0; if(Math.abs(dx)>6){ moved=true; hide(); b.classList.add('drag'); } if(moved) b.style.transform=`translateX(${dx}px)`; };
    b.onpointercancel=()=>{ x0=null; b.style.transform=''; b.classList.remove('drag'); };
    b.onpointerup=e=>{
      if(x0===null) return; x0=null; if(!moved) return;
      if(bench&&e.clientX>bench.getBoundingClientRect().left) return i<on.length?enPlace(q.key,-1):renderEnSeq();   // 拖到右側未部署區＝撤下
      enPlace(q.key,cards.slice(0,on.length).filter((o,k)=>k!==i&&(r=>r.left+r.width/2)(o.getBoundingClientRect())<e.clientX).length);
    };
    b.onclick=()=>{ if(moved){ moved=false; return; } hide(); enPlace(q.key,i<on.length?-1:on.length); };
  });
}
