'use strict';
// ====================== 出擊（3022）：先選關卡，再選隊伍。一般／征途／怪異調查／迷宮 ======================
const FOE_TONE={eternal:'#734d99',edPuppet:'#734d99',edRain:'#734d99',edClock:'#734d99',edMirror:'#734d99',edPack:'#734d99',coral:'#d97366',abyss:'#7a5cab',eclipseking:'#734db3',emberwolf:'#e66626',forgelord:'#e6731a',boss:'#d8701c',knight:'#a87b42',lantern:'#4d80d9',leviathan:'#5999e6',priest:'#7a5cab',slime:'#3f8fc4'};
const RANK22=['','#3f8fc4','#7a5cab','#dcae3e'];
const foeKey=k=>{ const d=ENEMY_DEFS[k]; return d.art||(d.fallback&&!hasArt(k)?d.fallback:k); }, foeTone=k=>FOE_TONE[k]||'#7a5cab', foeImg=k=>`<img src="${artUrl(foeKey(k))}" alt="" draggable="false">`;
const foes22=w=>[...new Set(w.flat())].sort((a,b)=>ENEMY_DEFS[a].maxHp-ENEMY_DEFS[b].maxHp);
const names22=l=>{ const n={}; l.forEach(k=>n[k]=(n[k]||0)+1); return Object.keys(n).map(k=>ENEMY_DEFS[k].name+(n[k]>1?` ×${n[k]}`:'')).join('、'); };
const waves22=w=>w.map((l,i)=>`第 ${i+1} 波　${names22(l)}`);
const MODES22={stage:'關卡',camp:'征途',case:'怪異調查',maze:'迷宮'};
let mode22='stage', step22s='pick', chap22=0, node22=0, maze22='star', only22s='';
try{ const m=localStorage.getItem('w3022.mode'); if(MODES22[m]) mode22=m; }catch(e){}
let stage22=stageKey==='hard'?'hard':'normal';
const mzBestOf=m=>m==='star'?mazeBest:(mazeBests[m]||0), run22=()=>mode22==='maze'&&!!maze;
function showSortie(step='pick',mode){ if(mode) mode22=mode; step22s=run22()?'pick':step; showScreen('sortie'); stageSetActors([]); cast22=''; Title22.sea($('sortie')); renderSortie(); }
let cast22='';   // 現在站在場上的敵人；換人才重播進場
// 每種玩法：左邊的卡片、第二排、右邊的情報
const PICK22={
  stage(){ const S=STAGES[stage22], t=tierOf(stage22), most=tierOpen(stage22), f=foes22(S.waves), pay=GROWTH.win[stage22]*(1+GROWTH.tierGain*(t-1));
    return {cast:f, dusk:stage22==='hard', head:`難度 ${t}`, tag:t>=GROWTH.maxTier&&t<most?'最高難度':t===most&&t<GROWTH.maxTier?`打贏開放難度 ${t+1}`:'已通過',
      names:['normal','hard'].map(k=>{ const n=tierOpen(k); return `<button data-k="${k}" aria-pressed="${k===stage22}"><b>${STAGES[k].name}</b><small>${n>1?`已通過難度 ${n-1}`:'尚未通過'}</small></button>`; }).join(''),
      stars:Array.from({length:GROWTH.maxTier},(_,i)=>({v:i+1,label:`難度 ${i+1}`,on:i+1===t,won:i+1<most,shut:i+1>most,size:74+i*4,html:`<b>${i+1}</b>`})),
      title:`${S.name}・難度 ${t}`, sub:`星塵 ${Math.round(pay).toLocaleString()}`, foe:f[f.length-1], waves:S.waves, text:[t>1&&`敵人生命 +${Math.round((GROWTH.foeHp(t)-1)*100)}%、攻擊 +${Math.round((GROWTH.foeAtk(t)-1)*100)}%`]}; },
  camp(){ const C=CAMP[chap22]; if(!campOpen(chap22,node22)) node22=0; const N=C.nodes[node22], s=starOf(chap22,node22), ok=campOpen(chap22,node22);
    const X=[9.500,26,42.500,59,75.500,91], Y=[61,31,61,31,61,35], got=C.nodes.reduce((n,_,i)=>n+starOf(chap22,i),0);
    const road=C.nodes.slice(1).map((_,i)=>`<line x1="${X[i]}%" y1="${Y[i]}%" x2="${X[i+1]}%" y2="${Y[i+1]}%" class="${campOpen(chap22,i+1)?'ok':''}"/>`).join('');
    const seen={}, face=C.nodes.map((n,i)=>{ const l=foes22(n[1]), f=i===5?l[l.length-1]:l.reduce((a,k)=>(seen[k]||0)<=(seen[a]||0)?k:a); seen[f]=(seen[f]||0)+1; return f; });   // 每站盡量放不同的敵人
    const stop=(n,i)=>{ const f=face[i], can=campOpen(chap22,i), k=starOf(chap22,i); return `<button class="nd ${i===5?'last':''}" data-v="${i}" aria-pressed="${i===node22&&can}" style="left:${X[i]}%;top:${Y[i]}%;--e:${foeTone(f)}" ${can?'':'disabled'}><span class="nf"><span>${foeImg(f)}</span></span><b>${campId(chap22,i)} ${n[0]}</b><small>${can?'★'.repeat(k)+'☆'.repeat(3-k):'未開放'}</small></button>`; };
    return {row:CAMP.map((c,i)=>[i,c.n,i===chap22]), left:`<div class="rd"><svg class="ln">${road}</svg>${C.nodes.map(stop).join('')}<p>${C.n}　★ ${got} / ${C.nodes.length*3}</p></div>`,
      title:`${campId(chap22,node22)} ${N[0]}`, sub:`建議 Lv.${campLv(chap22,node22)}　星塵 ${campPay(chap22,node22).toLocaleString()}${s?'':'（首通 ×3）'}`, foe:foes22(N[1]).pop(), waves:N[1], shut:!ok, text:[`三星：通關、無人倒下、${campTurns(chap22,node22)} 回合內`,C.rule&&`${C.rule.n}：${C.rule.t}`,ok?`總星數 ${campTotal()} / 72`:'先通關前一章最後一關']}; },
  case(){ const C=edCur(), b=edBest(edCase); return {cast:[C.id], dusk:true, stars:ED_CASES.map((x,i)=>face(i,x.title,edBest(i)?edRank(edBest(i),i):'未調查',x.id,i===edCase)),
      title:C.title, sub:`${C.no}　${C.name}`, foe:C.id, text:[C.intro,`大招【${C.ult}】${C.s}`,`${ENDLESS.turns} 回合內累積傷害當積分，血條每打空一次威脅升一級。`], more:`<p>${b?`最高紀錄 ${b.toLocaleString()} 分`:'還沒有紀錄'}</p><span class="rks">${ED_RANKS.map(([n,v])=>{ const need=v*(C.rank||1); return `<span class="${b&&edRank(b)===n?'me':''}"><b>${n}</b><i>${need?need.toLocaleString():'參加就有'}</i></span>`; }).join('')}</span>`}; },
  maze(){ const C=MAZES[maze22], lord=m=>{ const B=m==='star'?MZ_BOSS:MAZES[m].boss, k=Object.keys(B); return B[k[k.length-1]][0]; }, first={star:'slime',forge:'forgelord',mirror:'leviathan',void:'abyss',sand:'knight',throne:'eclipseking'};
    return {cast:[...new Set([first[maze22],lord(maze22)])], stars:MAZE_ORDER.map(m=>face(m,MAZES[m].n,mzBestOf(m)>=MAZES[m].top?'通關':`${mzBestOf(m)}／${MAZES[m].top} 層`,first[m],m===maze22)),
      title:C.n, sub:`${'★'.repeat(C.stars)}　${C.top} 層`, foe:lord(maze22), text:[C.desc,C.ruleT||'沒有特殊規則','每層選一扇門，打贏選一張卡牌，生命帶到下一層。進去後不能換人。']}; },
};
// 每一波有誰：頭像＋數量
const line22=w=>`<span class="wvs">${w.map((l,i)=>{ const n={}; l.forEach(k=>n[k]=(n[k]||0)+1); return `<span class="wv"><i>${w.length>1?`第 ${i+1} 波`:'敵人'}</i>${Object.keys(n).map(k=>`<span class="wf" style="--e:${foeTone(k)}"><span>${foeImg(k)}${n[k]>1?`<em>×${n[k]}</em>`:''}</span><small>${ENEMY_DEFS[k].name}</small></span>`).join('')}</span>`; }).join('')}</span>`;
const face=(v,name,sub,foe,on)=>({v,label:name,on,won:true,size:132,tone:foeTone(foe),html:foeImg(foe),cap:`<span class="cap"><b>${name}</b><small>${sub}</small></span>`});
// 星軌：一排星球＝可以選的難度／案件／迷宮。中間最低、兩端翹起
const orbit22=l=>{ const n=l.length, x=i=>(i+.5)/n*100, dip=i=>30*((x(i)-50)/50)**2;
  return `<div class="orbit ${l[0].cap?'big':''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0Q50 100 100 0"/></svg>${l.map((c,i)=>`<button data-v="${c.v}" class="pl ${c.won?'won':''}" aria-pressed="${!!c.on}" aria-label="${c.label}" ${c.shut?'disabled':''} style="left:${x(i)}%;--d:${dip(i).toFixed(1)};--z:${c.size};${c.tone?`--e:${c.tone}`:''}"><span class="gl">${c.html}</span>${c.cap||''}</button>`).join('')}</div>`; };
// 站在海面上的敵人：最強的在中間，其他人站兩側；海面有倒影
const SPOT22=[[50,90,0],[82,64,-3.5],[17,62,-3],[34,46,-7],[67,46,-7]], SIZE22={slime:.68,lantern:.9,coral:.8,emberwolf:.72};
const cast22Html=l=>l.slice(-5).reverse().map((k,i,a)=>{ const [x,h,y]=a.length===2&&i?[80,60,-4]:SPOT22[i], z=h*(i?SIZE22[k]||1:1); return `<span class="fo" style="left:${x}%;height:${z}%;bottom:${y}%;z-index:${Math.round(9-y)};--i:${i}">${foeImg(k)}${foeImg(k).replace('<img','<img class="rf2"')}</span>`; }).join('');
const mate22=(id,i,note)=>id?`<button class="mt" data-slot="${i}" style="--e:${toneId(id)}"><span class="pf2"><span class="ar">${face22(id)}</span><span class="nb"><b>${CHARS[id].name}</b><small>${note}</small></span></span></button>`:`<button class="mt none" data-slot="${i}"><span class="pf2"><b>${i+1}</b></span></button>`;
function renderSortie(){
  const B=$('soBody'), run=run22(), squad=step22s==='team';
  $('soBack').textContent=squad?'‹ 選關卡':'‹ 大廳'; $('soTitle').textContent=squad?'編隊':'出擊'; $('soModes').hidden=squad;
  $('soModes').innerHTML=Object.entries(MODES22).map(([k,n])=>`<button data-m="${k}" aria-pressed="${k===mode22}">${n}</button>`).join('');
  const S=$('sortie'), scene=(k,dusk)=>{ S.dataset.scene=k; S.classList.toggle('dusk',!!dusk); };
  if(run){ scene('team'); return renderRun(B); } const P=PICK22[mode22]();
  scene(squad?'team':P.cast?'sea':'camp',P.dusk);
  if(squad){ const top=B.querySelector('.fl')?.scrollTop||0;
    B.innerHTML=`<div class="so sq"><div class="lf2"><nav class="r2n" data-r="kind">${kinds22(only22s)}</nav><div class="fl">${CHAR_ORDER.filter(id=>!only22s||CHARS[id].elem===only22s).map(id=>{ const n=picked.indexOf(id); return cell22(id,n>=0?'on':'',(n>=0?`<i class="no">${n+1}</i>`:'')+(crystalOn.has(id)||shapeLv(id)?`<i class="cz">${crystalOn.has(id)?'晶':''}${shapeLv(id)?'塑'+shapeLv(id):''}</i>`:'')); }).join('')}</div></div>
      <aside class="rt"><div class="sc" style="--e:${foeTone(P.foe)}"><span class="pf2"><span class="ar">${ORB22}${foeImg(P.foe)}</span><span class="nb"><b>${P.title}</b><small>${P.sub}</small></span></span></div>
        <h3>隊伍 ${picked.length}／${TEAM_SIZE}<button id="soInfo">${picked.length?'點隊員移出':''}</button></h3><div class="ms">${Array.from({length:TEAM_SIZE},(_,i)=>mate22(picked[i],i,'Lv.'+(picked[i]?lvOf(picked[i]):''))).join('')}</div>
        <button class="go22" id="soGo" ${picked.length?'':'disabled'}>${mode22==='maze'?'進入迷宮':'開戰'}</button></aside></div>`;
    B.querySelector('.fl').scrollTop=top; return; }
  const brief=`<aside class="brief"><h3>${P.head||P.title}${P.tag?`<small>${P.tag}</small>`:''}</h3><p class="pay">${P.sub}</p>${P.waves?line22(P.waves):''}<div class="ls">${P.text.filter(Boolean).map(t=>`<p>${t}</p>`).join('')}${P.more||''}</div><button class="rockgo" id="soNext" ${P.shut?'disabled':''}><span>選擇隊伍</span></button></aside>`;
  if(P.cast){ const now=P.cast.join(), fresh=now!==cast22; cast22=now;
    B.innerHTML=`<div class="sea"><div class="cast ${fresh?'fresh':''}">${cast22Html(P.cast)}</div>${P.names?`<nav class="nm2" data-r="row">${P.names}</nav>`:''}${orbit22(P.stars)}${brief}</div>`; return; }
  cast22=''; B.innerHTML=`<div class="sea"><div class="lf2"><nav class="r2n" data-r="row">${P.row.map(([v,n,on])=>`<button data-k="${v}" aria-pressed="${on}">${n}</button>`).join('')}</nav>${P.left}</div>${brief}</div>`;
}
// 正在走迷宮
function renderRun(B){
  const C=mzCfg(), ev=maze.offer&&maze.offer[0].startsWith('ev:'), tally=(o,T)=>Object.entries(o||{}).map(([k,n])=>T[k].n+(n>1?` ×${n}`:''));
  const door=(d,i)=>{ const foe=d.w&&foes22(d.w).pop(), tone=foe?foeTone(foe):d.k==='rest'?'#5f9a4c':'#dcae3e'; return `<button class="dr" data-door="${i}" style="--e:${tone}"><span class="pf2"><span class="ar">${ORB22}${foe?foeImg(foe):sym22(d.k==='rest'?'治療':'特殊')}</span><span class="tx2"><b>${MZ_DOOR[d.k][0]}</b><small>${d.w?d.w.length+' 波':'不戰鬥'}</small><span class="ls"><p>${d.k==='rest'?`不戰鬥，全隊回復 ${(C.spring||.4)*100}% 生命`:MZ_DOOR[d.k][1].replace('祝福','卡牌')}</p>${d.w?waves22(d.w).map(t=>`<p>${t}</p>`).join(''):''}</span></span></span></button>`; };
  const gift=k=>{ const e=k.startsWith('ev:')&&MZ_EVENT[k.slice(3)], b=e||BLESS[k], n=e?0:maze.bless[k]||0; return `<button class="dr" data-gift="${k}" style="--e:${RANK22[b.r]}"><span class="pf2"><span class="ar">${ORB22}${sym22(e?'特殊':b.x?'群體':'增益')}</span><span class="tx2"><b>${b.n}</b><small>${e?'命運':['','星輝','月華','日耀'][b.r]+(b.x?'・機制':'')+(n?`・Lv.${n+1}`:'')}</small><span class="ls"><p>${b.t}</p></span></span></span></button>`; };
  B.innerHTML=`<div class="so"><div class="lf2"><h3>${C.n}　第 ${maze.floor}／${C.top} 層</h3><p class="hint">${ev?'命運之門，選一項':maze.offer?'選一張卡牌':'選一扇門'}</p><div class="ds">${maze.offer?maze.offer.map(gift).join(''):maze.doors.map(door).join('')}</div></div>
    <aside class="rt"><div class="trip"><b>這趟冒險</b><small>拿到星塵 ${maze.dust.toLocaleString()}</small><span class="ls"><p>${Object.keys(maze.bless).length?'卡牌　'+Object.entries(maze.bless).map(([k,n])=>`<span title="${BLESS[k].t}">${BLESS[k].n}${n>1?` ×${n}`:''}</span>`).join('、'):'還沒有卡牌'}</p>${Object.keys(maze.curse||{}).length?`<p>詛咒　${Object.entries(maze.curse).map(([k,n])=>`${CURSE[k].n}（${CURSE[k].t}）×${n}`).join('、')}</p>`:''}${C.ruleT?`<p>${C.ruleT}</p>`:''}</span><button id="soQuit">放棄這趟冒險</button></div>
      <h3>隊伍 ${maze.team.length}／${TEAM_SIZE}</h3><div class="ms">${maze.team.map((id,i)=>mate22(id,i,`生命 ${Math.round(maze.hp[id]*100)}%`)).join('')}</div></aside></div>`;
}
$('soModes').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; mode22=b.dataset.m; try{ localStorage.setItem('w3022.mode',mode22); }catch(err){} if(mode22==='camp') campLast(); renderSortie(); };
function campLast(){ CAMP.forEach((ch,c)=>ch.nodes.forEach((_,i)=>{ if(campOpen(c,i)) [chap22,node22]=[c,i]; })); }
campLast();
$('soBack').onclick=()=>{ if(step22s==='team'){ step22s='pick'; renderSortie(); } else showLobby(); };
let sureQuit=0;
$('soBody').onclick=e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.k!=null){ const r=b.parentNode.dataset.r; if(r==='kind') only22s=b.dataset.k; else if(mode22==='stage') stage22=b.dataset.k; else{ chap22=+b.dataset.k; node22=0; CAMP[chap22].nodes.forEach((_,i)=>{ if(campOpen(chap22,i)) node22=i; }); } if(r==='kind') $('soBody').querySelector('.fl').scrollTop=0; return renderSortie(); }
  if(b.dataset.v!=null){ const v=b.dataset.v; if(mode22==='stage'){ grow.tier[stage22]=+v; growSave(); } else if(mode22==='camp') node22=+v; else if(mode22==='case') edSetCase(+v); else maze22=v; return renderSortie(); }
  if(b.id==='soNext'){ step22s='team'; return renderSortie(); }
  if(b.classList.contains('rc')){ const n=picked.indexOf(b.dataset.id); if(n>=0) picked.splice(n,1); else if(picked.length<TEAM_SIZE){ picked.push(b.dataset.id); preload22([b.dataset.id]); } else return toast(`最多 ${TEAM_SIZE} 位，先點隊員移出一位`); return renderSortie(); }
  if(b.dataset.slot!=null){ if(!run22()){ picked.splice(+b.dataset.slot,1); renderSortie(); } return; }
  if(b.dataset.door!=null){ const k=maze.doors[+b.dataset.door].k; if(mazeEnter(+b.dataset.door)) startBattle(); else{ if(k==='rest') toast(`全隊回復 ${(mzCfg().spring||.4)*100}% 生命`); renderSortie(); } return; }
  if(b.dataset.gift){ mazeTake(b.dataset.gift); return renderSortie(); }
  if(b.id==='soQuit'){ if(!sureQuit){ sureQuit=setTimeout(()=>{ sureQuit=0; if(b.isConnected) b.textContent='放棄這趟冒險'; },3000); b.textContent='確定放棄？再按一次'; return; } clearTimeout(sureQuit); sureQuit=0; maze=null; mazeSave(); return renderSortie(); }
  if(b.id==='soGo'){ if(mode22==='maze'){ try{ localStorage.setItem('w3022.team',JSON.stringify(picked)); }catch(err){} mazeNew(maze22); step22s='pick'; return renderSortie(); }
    if(mode22==='stage') setStage(stage22); else if(mode22==='camp') campSelect(chap22,node22); else{ edSetCase(edCase); setStage('endless'); } startBattle(); }
};
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&document.body.classList.contains('mode-sortie')&&!document.querySelector('.modal.show')) $('soBack').click(); });
