'use strict';
// ====================== 角色頁（3022）：左右換人；點卡片、寶石、石片打開右邊的說明 ======================
let viewing=CHAR_ORDER[0], leaf22='', leafAt=0, only22='';
const TOP22=['hp','atk','def'].map(k=>Math.max(...CHAR_ORDER.map(id=>CHARS[id][k])));
const face22=(id,cls='')=>`<img class="bust ${cls}" src="assets/bust/${id}.webp?v=1" alt="" loading="lazy" draggable="false">`;
const toneId=id=>TONE22[CHARS[id].elem]||'#a87b42';
const ORB22='<svg class="orb22" viewBox="-60 -60 120 120" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="50"/><circle r="36"/><circle r="23"/>'+Array.from({length:24},(_,i)=>`<path d="M50 0h${i%6?5:11}" transform="rotate(${i*15})"/>`).join('')+'</g><g fill="currentColor"><circle cx="38" cy="32" r="3.800"/><circle cx="-31" cy="19" r="3.800"/><circle cx="-7" cy="-22" r="3.800"/></g></svg>';
const sym22=k=>`<svg class="sy" viewBox="0 0 24 24">${SYM22[k]||SYM22.特殊}</svg>`;
// 天賦是哪一類（決定符號）
function look22(t){ const h=t.slice(0,60);
  if(/傷害/.test(h)&&/×\s*\d+/.test(t)) return /全體|全範圍|群體|隨機/.test(h)?'群體':'單體';
  if(/恢復|回復|治療/.test(t)) return '治療'; if(/免傷|護盾|減傷|防禦 \+/.test(t)) return '防護';
  if(/敵[^。]{0,24}(降低|減少|[−-]\d)|中毒|燃燒|破碎/.test(t)) return '削弱'; return '增益'; }
// 一個角色的能力：天賦、技能、大招
function kit22(id){ const d=CHARS[id], out=d.passives.map(p=>({kind:'天賦',name:p[0],text:p[1],fx:look22(p[1])}));
  const add=(k,kind)=>{ const s=SKILLS[k]; if(s&&s.cardIdx==null) out.push({kind,key:k,name:s.name,text:()=>s.desc(null).replace(/（目前 undefined[^）]*）/g,''),fx:(CARD22[k]||{}).fx||(kind==='大招'?'群體':'增益'),crop:(CARD22[k]||{}).crop}); };
  d.skills.forEach(k=>add(k,'技能')); add(d.ult,'大招'); return out; }
function card22(id,s,i,mini){ const tone=toneId(id), big=s.kind==='大招';
  if(s.kind==='天賦') return `<button class="gem" data-i="${i}" style="--e:${tone}" ${leafAt===i&&mini?'aria-current="true"':''} title="${s.name}"><span class="hx"><span>${sym22(s.fx)}</span></span>${mini?'':`<span><b>${s.name}</b><small>天賦・${s.fx}</small></span>`}</button>`;
  const c=s.crop||bust22(id), art=!hasArt(id)?'':big?face22(id):`<img src="${artUrl(id)}" alt="" draggable="false" style="width:${100/c[2]}%;transform:translate(${-c[0]*100}%,${-c[1]*100}%);filter:url(#${duo22(tone)})">`;
  return `<button class="kc ${big?'ult':''}" data-i="${i}" style="--e:${tone}" ${leafAt===i&&mini?'aria-current="true"':''} title="${s.name}"><span class="fr"><span class="fc">${ORB22}${art}${mini?'':`<span class="sh"></span><b style="--k:${Math.min(1,4.6/s.name.length)}">${s.name}</b><small>${s.kind}・${s.fx}</small>`}</span></span><span class="tg">${sym22(s.fx)}</span></button>`; }
const ticket22=(act,name,en,val,plus)=>`<button class="tk ${plus?'plus':''}" data-leaf="${act}"><span class="tf">${ORB22}<b>${name}</b><i>${en}</i><em>${val}</em></span></button>`;
const crysWord=id=>{ const c=CRYSTALS[id], s=SHAPES[id]; if(!c&&!s) return '沒有'; const n=shapeLv(id), a=c?crystalOn.has(id)?c.alt?`第${NUM22[crysSet(id)-1]}套`:'已開啟':'未開啟':'', b=s&&n?`${shapeSet(id).isFlux?'流變':'塑造'}${NUM22[n-1]}`:''; return [a,b].filter(Boolean).join('・')||'未開啟'; };

function showHeroes(id,roster){
  if(id&&CHARS[id]) viewing=id; else if(!roster&&!CHARS[viewing]) viewing=CHAR_ORDER[0];
  leaf22=''; showScreen('heroes'); stageSetActors([]); $('hRoster').hidden=!roster; $('hBack').hidden=!!roster; Title22.page($('heroes')); renderHero(); if(roster) openRoster22();
}
function renderHero(dir=0){
  const id=viewing, d=CHARS[id], g=growStats(id), kit=kit22(id), tone=toneId(id), w=weaponOf(id), W=WEAPONS[w], sk=skinOf(id);
  const src=hasArt(id)?artUrl(id):'';
  $('hFig').innerHTML=`<div class="${dir?'go':''}" style="--d:${dir}"><img src="${src}" alt="${d.name}" draggable="false"><img class="mir" src="${src}" alt="" draggable="false"><i></i></div>`;
  $('hName').innerHTML=[...d.name].map(c=>`<span>${c}</span>`).join(''); $('hName').style.setProperty('--n',Math.max(4,d.name.length)); $('hName').setAttribute('aria-label',d.name);
  $('hFacts').innerHTML=`<p><b class="el" style="--e:${tone}">${d.elem}</b><span>${tags22(id)}</span></p>`+[['生命',g.hp,'hp'],['攻擊',g.atk,'atk'],['防禦',g.def,'def']].map(([n,v],i)=>`<div style="--v:${Math.min(1,d[['hp','atk','def'][i]]/TOP22[i])}"><span>${n}</span><b>${v.toLocaleString()}</b></div>`).join('');
  $('hStar').disabled=featuredId===id; $('hStar').textContent=featuredId===id?'在大廳':'放到大廳';
  $('hMain').innerHTML=`<div class="r2">${ticket22('level','等級','Level',`${lvOf(id)} / ${GROWTH.maxLv}`,1)}${ticket22('crystal','晶化・塑造','Crystal',crysWord(id),1)}</div>
    <h3>技能 <i>Skills</i></h3><div class="kcs">${kit.map((s,i)=>s.kind==='天賦'?'':card22(id,s,i)).join('')}</div>
    <div class="gems">${kit.map((s,i)=>s.kind==='天賦'?card22(id,s,i):'').join('')}</div>
    <h3>武器 <i>Weapon</i></h3><button class="arm" data-leaf="weapon"><span class="af">${ORB22}${w==='marugu'?'<img src="assets/bust/weapon_marugu.webp" alt="">':sym22({atk:'單體',hp:'治療',def:'防護'}[W.m])}<b>${W.n}</b><small>${W.fx}・${WP_MAIN[W.m]}＋${WP_FX[W.s][0]}</small><em>${wpLv(w)} / ${GROWTH.maxWp}</em></span></button>
    <div class="r2">${ticket22('story','關於','About',d.ver)}${ticket22('skins','造型','Skins',sk?SKINS[sk].name:'預設')}</div>`;
  $('hMain').hidden=!!leaf22; $('hLeaf').hidden=!leaf22; if(leaf22) renderLeaf();
}
// ---------- 右邊的內頁 ----------
const big22=(t,n='')=>`<h5>${t}${n?`<small>${n}</small>`:''}</h5>`, small22=t=>`<p class="sm">${t}</p>`, pair22=(k,v,n='')=>`<p class="pr"><span>${k}</span><b>${v}</b>${n?`<i>${n}</i>`:''}</p>`;
const row22=a=>`<div class="bs">${a.map(([t,act,off,hot,cost])=>`<button data-do="${act}" ${off?'disabled':''} class="${hot?'hot':''}">${t}${cost?`<small>星塵 ${cost.toLocaleString()}</small>`:''}</button>`).join('')}</div>`;
const steps22=(id,list,lit)=>`<ol>${list.map((t,k)=>`<li class="${lit(k)?'on':''}"><b>${NUM22[k]}</b><p>${mark22(id,t.replace(/^(晶化|塑造|流變)[一二三四五]：/,''))}</p></li>`).join('')}</ol>`;
const LEAF22={
  skill(id){ const s=kit22(id)[leafAt]; return {top:1,html:big22(s.name)+small22(`${s.kind}・${s.fx}`)+`<p class="tx">${typeof s.text==='function'?s.text():mark22(id,s.text)}</p>`}; },
  level(id){ const n=lvOf(id), a=growStats(id), b=growStats(id,GROWTH.maxLv), full=n>=GROWTH.maxLv, p=lvPlan(id,10), m=lvPlan(id,99), c=GROWTH.lvCost(n);
    return {title:'等級',html:big22('Lv '+n,'／ '+GROWTH.maxLv)+[['生命','hp'],['攻擊','atk'],['防禦','def']].map(([k,f])=>pair22(k,a[f].toLocaleString(),full?'':'滿級 '+b[f].toLocaleString())).join('')
      +pair22('爆擊率',pct(CHARS[id].cr+(a.mods.critRate||0)))+pair22('爆擊傷害',pct(CHARS[id].cd+(a.mods.critDmg||0)))+(full?small22('已經滿級'):small22('擁有星塵 '+grow.dust.toLocaleString())+row22([['升 1 級','lv1',grow.dust<c,0,c],[`升 ${p.k>1?p.k:10} 級`,'lv10',p.k<2,0,p.cost],['升到最高','lvm',!m.k,1,m.cost]]))}; },
  weapon(id){ const w=weaponOf(id), W=WEAPONS[w], n=wpLv(w), own=w===id, m=wpMods(w,n||1,own), full=n>=GROWTH.maxWp, c=GROWTH.wpCost(n), p=wpPlan(w,99);
    return {title:'武器',html:big22(W.n,`${n} ／ ${GROWTH.maxWp}`)+(own?'':small22(CHARS[w].name+'的專屬武器'))+(n?'':small22('尚未取得，以下是 1 級的效果'))+pair22(WP_MAIN[W.m],'+'+wpPct(GROWTH.wpMain[W.m]*(n||1)))+pair22(WP_FX[W.s][0],'+'+wpPct(m[W.s]||0))+(own?pair22(WP_FX[W.r][0],'+'+wpPct(m[W.r]||0),'共鳴'):'')
      +`<h6>${W.fx}</h6><p class="tx">${mark22(w,W.t(wpPower(w,n||1,own)))}</p>`+(full?small22('已經滿級'):small22('擁有星塵 '+grow.dust.toLocaleString()))+row22([...(full?[]:[[n?'強化':'取得','wp1',grow.dust<c,0,c],['升到最高','wpm',!p.k,1,p.cost]]),['換武器','swap',0,full]])}; },
  swap(id){ const cur=weaponOf(id), order=[cur,...(cur===id?[]:[id]),...CHAR_ORDER.filter(w=>w!==cur&&w!==id).sort((a,b)=>wpLv(b)-wpLv(a))];
    return {title:'換武器',html:small22('會跟目前拿著它的人互換')+order.map(w=>`<button class="pk ${w===cur?'on':''}" data-wp="${w}"><b>${WEAPONS[w].n}${w===id?'<i>共鳴</i>':''}</b><small>${WP_MAIN[WEAPONS[w].m]}＋${WP_FX[WEAPONS[w].s][0]}・${WEAPONS[w].fx}・${CHARS[wpHolder(w)].name} 拿著・${wpLv(w)} 級</small></button>`).join('')}; },
  crystal(id){ const c=CRYSTALS[id], s=SHAPES[id]&&shapeSet(id), n=shapeLv(id); let h='';
    if(c) [c,c.alt].filter(Boolean).forEach((x,i)=>{ const on=crysSet(id)===i+1; h+=big22(x.name,c.alt?`第${NUM22[i]}套`:'晶化')+row22([[on?'關閉晶化':'開啟晶化','cr'+(on?0:i+1),0,!on]])+steps22(id,x.lines,()=>on); });
    if(s) h+=big22(s.name,`${s.isFlux?'流變':'塑造'} ${n} ／ ${s.levels.length}`)+row22([['－','sh'+(n-1),n<1],['＋','sh'+(n+1),n>=s.levels.length,1]])+(SHAPES[id].flux&&!s.isFlux?small22('開啟晶化後，塑造會變成流變'):SHAPES[id].fluxOnly&&!crystalOn.has(id)?small22('要先開啟晶化，流變才有效果'):'')+steps22(id,s.levels,k=>k<n);
    return {title:[c&&'晶化',SHAPES[id]&&(SHAPES[id].fluxOnly?'流變':'塑造')].filter(Boolean).join('・')||'晶化・塑造',html:h||small22('這位角色還沒有晶化與塑造。')}; },
  story(id){ const d=CHARS[id]; return {title:'關於',html:big22(d.name,'★'.repeat(d.star))+pair22('登場',d.ver)+pair22('屬性',d.elem)+pair22('定位',tags22(id))+pair22('專武',WEAPONS[id].n)+(d.story?`<p class="tx">${d.story}</p>`:small22('背景故事尚未撰寫。'))}; },
  skins(id){ const now=skinOf(id); return {title:'造型',html:[null,...skinsOf(id)].map(k=>`<button class="pk ${k===now?'on':''}" data-skin="${k||''}"><b>${k?SKINS[k].name:'預設'}${k&&SKINS[k].rarity?`<i>${SKINS[k].rarity}</i>`:''}${k===now?'<i>使用中</i>':''}</b><small>${k?SKINS[k].desc:CHARS[id].name+'原本的樣子'}</small></button>`).join('')}; },
};
function renderLeaf(keep){
  const id=viewing, L=LEAF22[leaf22](id), box=$('hLeaf').querySelector('.bd'), at=keep&&box?box.scrollTop:0;
  $('hLeaf').className='leaf'+(L.top?' sk':''); $('hLeaf').innerHTML=`<div class="lf">${ORB22}${L.top?`<div class="mini">${kit22(id).map((s,i)=>card22(id,s,i,1)).join('')}</div>`:`<h4>${L.title}</h4>`}<button class="shut" aria-label="關閉">✕</button><div class="bd">${L.html}</div></div>`;
  $('hLeaf').querySelector('.bd').scrollTop=at;
}
const openLeaf=(k,i)=>{ leaf22=k; if(i!=null) leafAt=i; renderHero(); };
$('hMain').onclick=e=>{ const b=e.target.closest('button'); if(b) b.dataset.leaf?openLeaf(b.dataset.leaf):openLeaf('skill',+b.dataset.i); };
$('hLeaf').onclick=e=>{ const b=e.target.closest('button'), id=viewing; if(!b||b.classList.contains('tm')) return;
  if(b.classList.contains('shut')){ if(leaf22==='swap') return openLeaf('weapon'); leaf22=''; return renderHero(); }
  if(b.dataset.i){ leafAt=+b.dataset.i; return renderLeaf(); }
  if(b.dataset.skin!=null){ setSkin(id,b.dataset.skin); return renderHero(); }
  if(b.dataset.wp){ wpEquip(id,b.dataset.wp); return openLeaf('weapon'); }
  const a=b.dataset.do; if(!a) return;
  if(a==='swap') return openLeaf('swap');
  if(a.startsWith('lv')) lvUp(id,a==='lv1'?1:a==='lv10'?10:99); else if(a.startsWith('wp')) wpUp(weaponOf(id),a==='wp1'?1:99);
  else if(a.startsWith('cr')){ const n=+a.slice(2); n?crystalOn.add(id):crystalOn.delete(id); n===2?crystalAlt.add(id):crystalAlt.delete(id); try{ localStorage.setItem('w3022.crystal',JSON.stringify([...crystalOn])); localStorage.setItem('w3022.crystalAlt',JSON.stringify([...crystalAlt])); }catch(err){} }
  else if(a.startsWith('sh')){ const n=+a.slice(2); n?shapeOn[id]=n:delete shapeOn[id]; try{ localStorage.setItem('w3022.shape',JSON.stringify(shapeOn)); }catch(err){} }
  const box=$('hLeaf').querySelector('.bd').scrollTop; renderHero(); $('hLeaf').querySelector('.bd').scrollTop=box;
};
// ---------- 換人 ----------
const list22=()=>CHAR_ORDER.filter(id=>!only22||CHARS[id].elem===only22);
function step22(n){ const l=list22(), i=l.indexOf(viewing); viewing=l[(i+n+l.length)%l.length]; if(leaf22==='swap') leaf22='weapon'; if(leaf22==='skill') leafAt=Math.min(leafAt,kit22(viewing).length-1); renderHero(n); }
$('hPrev').onclick=()=>step22(-1); $('hNext').onclick=()=>step22(1);
$('hStar').onclick=()=>{ featuredId=viewing; try{ localStorage.setItem('w3022.featured',featuredId); }catch(e){} renderHero(); };
let grip22=null;
$('hFig').onpointerdown=e=>{ grip22=e.clientX; }; addEventListener('pointerup',e=>{ if(grip22==null) return; const d=e.clientX-grip22; grip22=null; if(Math.abs(d)>40&&document.body.classList.contains('mode-heroes')) step22(d<0?1:-1); });
// ---------- 名冊 ----------
const kinds22=on=>['','水','土','木','火','光','暗'].map(k=>`<button data-k="${k}" aria-pressed="${on===k}" style="--e:${TONE22[k]||'#fff4cf'}">${k||'全部'}</button>`).join('');
const cell22=(id,cls='',tag='')=>`<button class="rc ${cls}" data-id="${id}" style="--e:${toneId(id)}"><span class="rf">${face22(id)}<b>${CHARS[id].name}</b></span>${tag}</button>`;
function openRoster22(){ $('hRoster').hidden=false; $('hBack').hidden=true; renderRoster22(); const l=$('hList'), o=l.querySelector('.on'); if(o) l.scrollTop+=o.getBoundingClientRect().top-l.getBoundingClientRect().top-(l.clientHeight-o.offsetHeight)/2; }   // 不用 scrollIntoView：會連外層整頁一起捲走
function renderRoster22(){ $('hKinds').innerHTML=kinds22(only22); const q=$('hFind').value.trim().toLowerCase(), l=list22().filter(id=>!q||(CHARS[id].name+tags22(id)+CHARS[id].tags).toLowerCase().includes(q));
  $('hCount').textContent=l.length+' 位'; $('hList').innerHTML=l.map(id=>cell22(id,id===viewing?'on':'')).join('')||'<p>找不到角色</p>'; }
const shutRoster=()=>{ $('hRoster').hidden=true; $('hBack').hidden=false; if(only22&&CHARS[viewing].elem!==only22) viewing=list22()[0]; renderHero(); };
$('hAll').onclick=openRoster22; $('hShut').onclick=shutRoster; $('hFind').oninput=renderRoster22;
$('hKinds').onclick=e=>{ const b=e.target.closest('button'); if(b){ only22=b.dataset.k; renderRoster22(); $('hList').scrollTop=0; } };
$('hList').onclick=e=>{ const b=e.target.closest('.rc'); if(b){ viewing=b.dataset.id; leaf22=''; $('hRoster').hidden=true; $('hBack').hidden=false; renderHero(); } };
$('hBack').onclick=()=>showLobby();
document.addEventListener('keydown',e=>{ if(!document.body.classList.contains('mode-heroes')||/INPUT/.test(document.activeElement.tagName)) return;
  if(e.key==='ArrowLeft') step22(-1); else if(e.key==='ArrowRight') step22(1); else if(e.key==='Escape'){ if(!$('hRoster').hidden) shutRoster(); else if(leaf22) $('hLeaf').querySelector('.shut').click(); else showLobby(); } });
