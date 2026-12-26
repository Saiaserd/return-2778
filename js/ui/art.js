'use strict';
// ====================== AI 立繪 ======================
// assets/chars/<id>.webp 由 tools/art（本機 ComfyUI + Animagine XL 4.0）生成並去背；
// 清單與臉部位置在 assets/chars/manifest.js（ART_META）。沒有圖的角色用「名字＋角色色」徽章代替。
const ART_FAIL=new Set();
// ====================== 造型 ======================
// SKINS.<造型 id>＝{char:角色 id, name, desc}；圖檔 assets/chars/<造型>.webp、骨架 assets/rig/<造型>.json、大廳 assets/lobby/<造型>.webp
const SKINS={
  arthur_camelot:{char:'arthur',name:'卡美洛最後的晨鐘',rarity:'傳說',desc:'晨鐘再次響起。他在長橋上拔劍，圓桌的旗幟一面接一面升起。'},
  jupiter_night:{char:'jupiter',name:'百鬼夜行',rarity:'傳奇',desc:'「噓，你的影子偷跑出來了。」鈴聲一響，繪卷裡的妖怪便踏上了神社的石階。'},
  jupiter_toy:{char:'jupiter',name:'玩具箱裡的暴君',rarity:'超凡',desc:'「輪到我玩啦。」他勾了勾小指，整座舞台上的玩偶都向他鞠躬。'},
  stone_chess:{char:'stone',name:'神明的遊戲',rarity:'超凡',desc:'「將軍。你還剩幾步呢？」他托著下巴，等你走出他早已看見的那一步。'},
  stone_boiler:{char:'stone',name:'零號鍋爐',rarity:'超凡',desc:'「壓力到了，開工。」他拉下總閥，巨像背上的整座鑄造廠應聲啟動。'},
  stone_genesis:{char:'stone',name:'萬象奠基者',rarity:'史詩',desc:'「第一塊石頭，放在軌道上。」他以手中的方石為座標，讓整座城市在日蝕中就位。'},
  marugu_rail:{char:'marugu',name:'零點末班車',rarity:'傳奇',desc:'雨夜月台，號誌由紅轉綠。她等最後一扇車窗掠過，才扣下扳機。'},
  tephe_phoenix:{char:'tephe',name:'鳳舞千燈',rarity:'傳奇',desc:'「再高一點，讓整座城都看見！」她踏著湖心的月影起舞。朱扇一揚，千盞燈火化作金鳳。'},
  ussi_luna:{char:'ussi',name:'月下指揮席',rarity:'史詩',desc:'「看好我的指揮棒。」銀月升起，群星依次點亮夜空中的五線譜。'},
  disco_arcade:{char:'disco',name:'滿分滑行',rarity:'史詩',desc:'「再來一局！」踩著四輪溜冰鞋滑過霓虹賽道，沿途的像素愛心全都歸你。'},
  hollow_ink:{char:'hollow',name:'紙上雲山',rarity:'史詩',desc:'他把一段記憶摺進朱紅紙鶴。指尖輕揚，墨色群山便在眼前展開。'},
  beryl_vogue:{char:'beryl',name:'VOGUE・無價之姿',rarity:'傳奇',desc:'「流行？那是我昨天穿過的東西。」黑緞、白羽、祖母綠。九月號的封面，只留給她一個人。'},
  wenfu_summer:{char:'wenfu',name:'盛夏，禁止加班',rarity:'傳奇',desc:'「今天可是我的休假日喔？」溫芙拋出一顆草莓。海面下的黑影追了上來，嘴裡還叼著她的遊艇。'},
  berlina_mirror:{char:'berlina',name:'鏡國的白夜',rarity:'傳奇',desc:'「妳也看見了嗎？剛才先笑的，是鏡子裡的我。」白夜降臨，黑天鵝在倒懸的王座上等待另一個自己。'},
  mitalan_sand:{char:'mitalan',name:'時之沙',desc:'「替我留住這一秒，好嗎？」翻轉沙漏，讓失落的沙城在夢裡重現。'},
  stone_clown:{char:'stone',name:'戲幕小丑',desc:'黑白紅的馬戲團小丑。技能特效換成撲克牌、面具與菱格紋。'},
  stone_noel:{char:'stone',name:'雪夜工坊',rarity:'史詩',desc:'「把整座城裝進雪景球，就能把雪送到你家了。」聖誕樹亮起時，禮盒從雪夜落下。'},
  stone_abyss:{char:'stone',name:'深海巡燈',rarity:'史詩',desc:'「海底也有星星。你看，牠們跟著燈游過來了。」水母照亮沉城，潮流捲起反擊。'},
  stone_archive:{char:'stone',name:'萬有逆引',rarity:'超凡',desc:'「抓穩了，接下來連城市都會飄起來。」紅披風揚起，碎岩懸停在指尖。只要他輕輕握拳，重力就會換個方向。'},
  beryl_christmas:{char:'beryl',name:'聖夜櫥窗',desc:'「挑一顆吧，今晚的星光已經包好了。」聖誕樹水晶球點亮裙襬上的雪村，水晶流行雨換上極光與飛雪。'}
};
if(typeof ART_META!=='undefined'){
  ART_META.arthur_camelot={fullArt:'assets/lobby/arthur_camelot.webp?v=2',fs:.192,fx:.663,fy:.083,h:1536,w:1024,v:1};
  ART_META.jupiter_night={fs:.211,fx:.531,fy:.134,h:1536,w:1024,v:1};
  ART_META.jupiter_toy={fs:.204,fx:.529,fy:.134,h:1536,w:1024,v:1};
  ART_META.stone_chess={fs:.195,fx:.561,fy:.145,h:1536,w:1024,v:1};
  ART_META.stone_boiler={fs:.197,fx:.589,fy:.147,h:1536,w:1024,v:1798000496};
  ART_META.stone_genesis={fs:.199,fx:.555,fy:.121,h:1536,w:1024,v:1798000440};
  ART_META.marugu_rail={fs:.187,fx:.522,fy:.126,h:1536,w:1024,v:1798000340};
  ART_META.tephe_phoenix={fs:.176,fx:.504,fy:.147,h:1536,w:1024,v:1798000301};
  ART_META.ussi_luna={fs:.196,fx:.543,fy:.126,h:1536,w:1024,v:1798000245};
  ART_META.disco_arcade={fs:.196,fx:.528,fy:.151,h:1536,w:1024,v:1798000245};
  ART_META.hollow_ink={fs:.184,fx:.502,fy:.085,h:1536,w:1024,v:1798000245};
  ART_META.beryl_vogue={fs:.184,fx:.594,fy:.089,h:1536,w:1024,v:1798000208};
  ART_META.wenfu_summer={fs:.183,fx:.617,fy:.113,h:1536,w:1024,v:1798000150};
  ART_META.berlina_mirror={fs:.197,fx:.505,fy:.101,h:1536,w:1024,v:1798000072};
  ART_META.mitalan_sand={fs:.166,fx:.604,fy:.129,h:1536,w:1024,v:1797792000};
  ART_META.stone_clown={fs:.17,fx:.532,fy:.142,h:1536,w:1024,v:1797607000};
  ART_META.stone_noel={fs:.203,fx:.522,fy:.108,h:1536,w:1024,v:1798000030};
  ART_META.stone_abyss={fs:.207,fx:.608,fy:.112,h:1536,w:1024,v:1798000030};
  ART_META.stone_archive={fs:.211,fx:.552,fy:.128,h:1536,w:1024,v:1798000041};
  ART_META.beryl_christmas={fs:.166,fx:.557,fy:.119,h:1536,w:1024,v:1797651000};
}
let skinSel=(()=>{ try{ return JSON.parse(localStorage.getItem('apwar.skins'))||{}; }catch(e){ return {}; } })();
const skinsOf=id=>Object.keys(SKINS).filter(s=>SKINS[s].char===id);
const skinOf=id=>{ const s=skinSel[id]; return s&&SKINS[s]&&SKINS[s].char===id?s:null; };
const artKey=id=>{ const s=skinOf(id); return s&&typeof ART_META!=='undefined'&&ART_META[s]?s:id; };
function setSkin(id,s){ if(s) skinSel[id]=s; else delete skinSel[id]; try{ localStorage.setItem('apwar.skins',JSON.stringify(skinSel)); }catch(e){} }
const hasArt=k=>typeof ART_META!=='undefined'&&ART_META[k]&&!ART_FAIL.has(k);
const artUrl=(k,full=false)=>{ const a=artKey(k); if(full&&ART_META[a].fullArt) return (typeof RIG_BASE!=='undefined'?RIG_BASE:'')+ART_META[a].fullArt; return `${typeof RIG_BASE!=='undefined'?RIG_BASE:''}assets/chars/${a}.webp?v=${ART_META[a].v||1}`; };
const ELEM_HUE={'火':'#ff7a45','水':'#4fb3ff','木':'#6fd36f','土':'#d6a15a','光':'#ffe27a','暗':'#b07aff','—':'#c9c3b5'};
const elemCol=e=>ELEM_HUE[e]||'#c9c3b5';
function artBadge(k){ const d=CHARS[k]; const n=d?d.name:k;
  return `<div class="badge" style="--c:${d?d.color:'#888'}">${n.slice(0,2)}</div>`; }
function artFail(img,k){ ART_FAIL.add(k); const p=img.parentNode; if(p) p.innerHTML=artBadge(k); }
// 全身立繪
const artImg=k=>hasArt(k)?`<img class="art" src="${artUrl(k,true)}" alt="" draggable="false" onerror="artFail(this,'${k}')">`:artBadge(k);
// 頭像：用背景圖裁出臉部
function artFace(id){
  if(!hasArt(id)) return artBadge(id);
  const key=artKey(id), m=ART_META[key], s=m.fs*m.h;
  // 有小頭像就用小圖（tools/art/faces.py 產生），不必為了頭像下載整張立繪
  if(typeof FACE_V!=='undefined'&&FACE_V[key]===(m.v||1)) return `<div class="artface" style="background-image:url('${typeof RIG_BASE!=='undefined'?RIG_BASE:''}assets/face/${key}.webp?v=${FACE_V[key]}');background-size:100% auto;background-position:0 0"></div>`;
  const bx=Math.max(0,Math.min(m.w-s,m.fx*m.w-s/2)), by=Math.max(0,Math.min(m.h-s,m.fy*m.h-s/2));
  const size=`${(m.w/s*100).toFixed(1)}% auto`, pos=`${(m.w>s?bx/(m.w-s)*100:50).toFixed(1)}% ${(m.h>s?by/(m.h-s)*100:0).toFixed(1)}%`;
  return `<div class="artface" style="background-image:url('${artUrl(id)}');background-size:${size};background-position:${pos}"></div>`;
}
