'use strict';
// 看板與出擊隊伍各自保存，選擇關卡沿用戰鬥的設定。
let featuredId;
// 有大廳高清立繪的角色（GPT 重畫，tools/art/gpt-batch2.md）
const LOBBY_HD=new Set(['balloon','arthur','marugu','baimo','bard','belle','berlina','beryl','crow','disco','dobalina','duming','fangh','fanny','flower','fur','gauss','haina','hollow','horace','jasmine','karl','limobai','lindsay','lody','lolita','mandy','marin','mary','melanie','mibai','michiko','mick','mitalan','mors','morse','moss','napo','pearl','samik','sarah','semira','sos','stone','tephe','ussi','wenfu']);
LOBBY_HD.add('coconette');
LOBBY_HD.add('yushuxin');
LOBBY_HD.add('clara');
LOBBY_HD.add('cain');
LOBBY_HD.add('agnes');
LOBBY_HD.add('jupiter');
function showLobby(){
  showScreen('lobby');
  leaveMode();
  missionOpen(false);
  stageSetActors([]);
  swapping=false;
  try{
    localStorage.setItem('apwar.team',JSON.stringify(picked));
    featuredId=localStorage.getItem('apwar.featured')||featuredId;
    setHomeView(localStorage.getItem('apwar.homeView')==='full');
  }catch(e){}
  if(!CHAR_ORDER.includes(featuredId))featuredId=picked[0]||CHAR_ORDER[0];
  $('homeDust').textContent=grow.dust.toLocaleString();
  renderFeatured();
  renderMission();
}
function renderFeatured(){
  const d=CHARS[featuredId];
  closeNote();
  // 近景：有大廳高清立繪（assets/lobby/<id>.webp，馬爾古是 assets/lobby-marugu.webp）就用，沒有或載入失敗就退回戰鬥立繪
  const id=featuredId, hd=id==='marugu'&&!skinOf(id)?'assets/lobby-marugu.webp':`assets/lobby/${artKey(id)}.webp`;
  const close=!$('lobby').classList.contains('fullView')&&LOBBY_HD.has(id);
  $('featured').classList.toggle('closeArt',close);
  $('featured').innerHTML=close?`<img class="art" alt="${d.name}" src="${hd}" draggable="false">`:artImg(id);
  if(close) $('featured').querySelector('img').onerror=()=>{ LOBBY_HD.delete(id); if(featuredId===id) renderFeatured(); };
  CHARFX[id]?.lobby?.($('featured'),close);
  $('heroInfo').innerHTML=`<small>Lv.${lvOf(featuredId)}　${d.elem==='—'?'無':d.elem}屬性</small><strong>${d.name}</strong>`;
}
function rotateFeatured(dir){
  featuredId=CHAR_ORDER[(CHAR_ORDER.indexOf(featuredId)+dir+CHAR_ORDER.length)%CHAR_ORDER.length];
  try{localStorage.setItem('apwar.featured',featuredId);}catch(e){}
  renderFeatured();
}
function openRoster(tab,id){
  viewing=id||picked[0]||featuredId;
  $('findHero').value='';
  elemTab='全部';
  switchTab(tab);
  showSelect();
  $('roster').querySelector('.view')?.scrollIntoView({block:'nearest'});
}
function renderMission(){
  const stage=STAGES[stageKey],endless=isEndless(),ready=picked.length>0;
  $('homeStages').innerHTML=Object.keys(STAGES).filter(k=>!STAGES[k].hidden).map(k=>
    `<button data-stage="${k}" aria-pressed="${k===stageKey}">${{normal:'一般',hard:'高難',endless:'怪異調查'}[k]||STAGES[k].name}</button>`).join('');
  $('homeStage').textContent=stageKey==='normal'?'一般關卡':stage.name;
  $('missionSummary').textContent=$('homeStage').textContent+(endless?'':'　/　難度 '+tierOf(stageKey));
  $('homeCount').textContent=picked.length+' / '+TEAM_SIZE;
  $('homeTier').hidden=endless;
  if(!endless){
    $('homeTier').disabled=tierOpen(stageKey)<2;
    $('homeTier').textContent='難度 '+tierOf(stageKey)+(tierOpen(stageKey)>1?'  ↻':'');
  }
  $('homeCases').hidden=!endless;
  if(endless) $('homeCases').innerHTML=ED_CASES.map((C,i)=>{ const b=edBest(i);
    return `<button data-case="${i}" aria-pressed="${i===edCase}"><small>${C.no}</small><b>${C.name}</b>${b?edBadge(b,i):'<em>未調查</em>'}</button>`; }).join('')+`<p class="edintro">${edCur().intro}</p>`;
  $('homeProgress').innerHTML=endless?'最高紀錄　'+endlessBest().toLocaleString()+' 分　'+(endlessBest()?edBadge(endlessBest()):''):
    `共 ${stage.waves.length} 波敵人　·　已解鎖難度 ${tierOpen(stageKey)} / ${GROWTH.maxTier}`;
  $('homeParty').innerHTML=Array.from({length:TEAM_SIZE},(_,i)=>{
    const id=picked[i];
    return `<button data-slot="${i}" aria-label="${id?CHARS[id].name:'編入第 '+(i+1)+' 位隊員'}">${id?artFace(id)+'<span>Lv.'+lvOf(id)+'</span>':'＋'}</button>`;
  }).join('');
  $('homeGo').textContent=ready?'開始出擊':'前往編隊';
}
$('homeStages').onclick=e=>{
  const k=e.target.dataset.stage;
  if(k){setStage(k);renderMission();}
};
$('homeCases').onclick=e=>{ const b=e.target.closest('[data-case]'); if(b){ edSetCase(+b.dataset.case); renderMission(); } };
$('homeTier').onclick=()=>{tierStep();renderMission();};
$('homeParty').onclick=e=>{
  const b=e.target.closest('button');
  if(b)openRoster('skill',picked[Number(b.dataset.slot)]);
};
$('prevHero').onclick=()=>rotateFeatured(-1);
$('nextHero').onclick=()=>rotateFeatured(1);
$('heroInfo').onclick=()=>openRoster('skill',featuredId);
$('homeTeam').onclick=()=>openRoster('skill');
$('homeGrow').onclick=()=>openRoster('grow',featuredId);
$('homeGo').onclick=()=>picked.length?startBattle():openRoster('skill');
$('homeBack').onclick=()=>showTitle();
$('homeRules').onclick=()=>$('rules').classList.add('show');
$('ovHome').onclick=()=>{ $('overlay').classList.remove('show');showLobby(); };
function missionOpen(open){
  $('mission').hidden=!open;
  $('lobby').classList.toggle('planning',open);
  $('sortie').setAttribute('aria-expanded',String(open));
  closeNote();
}
function setHomeView(full){
  $('lobby').classList.toggle('fullView',full);
  $('homeView').setAttribute('aria-pressed',String(full));
  $('homeView').textContent=full?'近景':'全身';
}
$('homeView').onclick=()=>{
  const full=!$('lobby').classList.contains('fullView');
  setHomeView(full);
  renderFeatured();
  try{localStorage.setItem('apwar.homeView',full?'full':'close');}catch(e){}
};
$('sortie').onclick=()=>missionOpen(true);
$('closeMission').onclick=()=>missionOpen(false);
function closeNote(){
  $('homeNote').hidden=true;
  $('featured').setAttribute('aria-expanded','false');
}
$('featured').onclick=()=>{
  if(!$('homeNote').hidden)return closeNote();
  const d=CHARS[featuredId],passive=d.passives[0];
  $('homeNote').innerHTML=`<b>${d.name}　·　${passive?.[0]||'定位'}</b><p>${passive?.[1]||d.tags}</p>`;
  $('homeNote').hidden=false;
  $('featured').setAttribute('aria-expanded','true');
};
$('homeNote').onclick=closeNote;
function listFeatured(){
  const q=$('homeQuery').value.trim().toLowerCase();
  $('pickerList').innerHTML=CHAR_ORDER.filter(k=>CHARS[k].name.toLowerCase().includes(q))
    .map(k=>`<button data-id="${k}" aria-pressed="${k===featuredId}" style="--tone:${CHARS[k].color}">${artFace(k)}<span>${CHARS[k].name}</span></button>`).join('')||'<p>找不到角色</p>';
}
$('homeChange').onclick=()=>{
  $('homeQuery').value='';
  listFeatured();
  $('heroPicker').showModal();
  $('pickerList').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
};
$('homeQuery').oninput=listFeatured;
$('closePicker').onclick=()=>$('heroPicker').close();
$('pickerList').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  featuredId=b.dataset.id;
  rotateFeatured(0);
  $('heroPicker').close();
};
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!document.body.classList.contains('mode-lobby')||$('heroPicker').open||$('rules').classList.contains('show'))return;
  if(!$('homeNote').hidden)closeNote();
  else missionOpen(false);
});
