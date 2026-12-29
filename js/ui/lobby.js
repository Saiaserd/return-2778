'use strict';
// ====================== 大廳（3022）：站在海面上，天上兩顆相撞的星球，被撞飛的碎塊是入口 ======================
// 畫面在 title22.js；要改碎塊的字、位置、大小就改 ROCKS22（單位：畫面高，相對黑太陽中心）
let featuredId; try{ featuredId=localStorage.getItem('w3022.featured'); }catch(e){}
const ROCKS22=[
  {el:$('lbGo'),   word:'出擊',seed:21,tilt:-4,at:[.655,-.095],size:[.36,.25]},
  {el:$('lbHeroes'),word:'角色',seed:33,tilt:3,at:[.53,.135],size:[.225,.165]},
  {el:$('lbQuest'),word:'任務',seed:46,tilt:-3,at:[.745,.15],size:[.225,.165]},
];
function showLobby(){
  leaveMode(); showScreen('lobby'); stageSetActors([]);
  try{ localStorage.setItem('w3022.team',JSON.stringify(picked)); }catch(e){}
  if(!CHAR_ORDER.includes(featuredId)) featuredId=picked[0]||CHAR_ORDER[0];
  const src=hasArt(featuredId)?artUrl(featuredId):'';
  $('lbHero').innerHTML=`<img src="${src}" alt="${CHARS[featuredId].name}" draggable="false"><img class="mir" src="${src}" alt="" draggable="false"><i></i>`;
  Title22.lobby($('lobby22'),ROCKS22);
}
// 離開征途／迷宮的隱藏關卡時，換回一般關卡
function leaveMode(){
  if(STAGES[stageKey].hidden){ let k='normal'; try{ k=localStorage.getItem('w3022.stage')||k; }catch(e){} setStage(STAGES[k]&&!STAGES[k].hidden?k:'normal'); }
  lobbyDots();
}
function lobbyDots(){ ROCKS22[2].dot=questReady(0)+questReady(1)>0; $('lbDust').textContent=grow.dust.toLocaleString(); }
$('lbBack').onclick=()=>showTitle();
$('lbGo').onclick=()=>showSortie();
$('lbHeroes').onclick=()=>showHeroes();
$('lbHero').onclick=()=>showHeroes(featuredId);
$('lbRules').onclick=()=>$('rules').classList.add('show');
$('ovHome').onclick=()=>{ $('overlay').classList.remove('show'); showLobby(); };
