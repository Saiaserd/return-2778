'use strict';
// 選角畫面的排列順序；新增角色時記得在這裡加上 id，並在 index.html 加上 <script>
const CHAR_ORDER=['marugu','wenfu','baimo','mors','ussi','bard','morse','mary','mitalan','crow','marin','lody',
  'berlina','karl','tephe','dobalina','semira','sos','pearl','napo','disco','fangh','fur','lindsay','gauss','michiko',
  'flower','mandy','limobai','mibai','lolita','samik','mick','melanie','sarah',
  'stone','horace','duming','hollow','fanny','belle','haina','moss','jasmine','beryl','balloon','arthur','lucis','cotton','maxin','egret','coconette','yushuxin','clara','cain','agnes','jupiter','leno','raykon'].filter(id=>CHARS[id]||console.error(`角色檔沒有載入：${id}`));   // 快取新舊混用時少一個角色，不要整個遊戲壞掉

CHAR_ORDER.forEach(id=>['hp','atk','def'].forEach(k=>CHARS[id][k]*=NUMK));   // 角色檔寫 ×1 的數字，這裡統一放大

// 技能代號不能和別的角色重複，否則後載入的會蓋掉前面的（柏琳娜曾被貝兒蓋掉）
(function(){ const own={}; CHAR_ORDER.forEach(id=>[...CHARS[id].skills,CHARS[id].ult].forEach(k=>{ if(own[k]) console.error(`技能代號重複：${k}（${own[k]}、${id}）`); if(!SKILLS[k]) console.error(`找不到技能：${k}（${id}）`); own[k]=id; })); })();
