'use strict';
// ====================== AI 立繪 ======================
// assets/chars/<id>.webp 由 tools/art（本機 ComfyUI + Animagine XL 4.0）生成並去背；
// 清單與臉部位置在 assets/chars/manifest.js（ART_META）。沒有圖的角色用「名字＋角色色」徽章代替。
const ART_FAIL=new Set();
// ====================== 造型 ======================
// SKINS.<造型 id>＝{char:角色 id, name, desc}；圖檔 assets/chars/<造型>.webp、骨架 assets/rig/<造型>.json、大廳 assets/lobby/<造型>.webp
const SKINS={
  mitalan_sand:{char:'mitalan',name:'時之沙',desc:'「替我留住這一秒，好嗎？」翻轉沙漏，讓失落的沙城在夢裡重現。'},
  stone_clown:{char:'stone',name:'戲幕小丑',desc:'黑白紅的馬戲團小丑。技能特效換成撲克牌、面具與菱格紋。'},
  beryl_christmas:{char:'beryl',name:'聖夜櫥窗',desc:'「挑一顆吧，今晚的星光已經包好了。」聖誕樹水晶球點亮裙襬上的雪村，水晶流行雨換上極光與飛雪。'}
};
if(typeof ART_META!=='undefined'){
  ART_META.mitalan_sand={fs:.166,fx:.604,fy:.129,h:1536,w:1024,v:1797792000};
  ART_META.stone_clown={fs:.17,fx:.532,fy:.142,h:1536,w:1024,v:1797607000};
  ART_META.beryl_christmas={fs:.166,fx:.557,fy:.119,h:1536,w:1024,v:1797651000};
}
let skinSel=(()=>{ try{ return JSON.parse(localStorage.getItem('apwar.skins'))||{}; }catch(e){ return {}; } })();
const skinsOf=id=>Object.keys(SKINS).filter(s=>SKINS[s].char===id);
const skinOf=id=>{ const s=skinSel[id]; return s&&SKINS[s]&&SKINS[s].char===id?s:null; };
const artKey=id=>{ const s=skinOf(id); return s&&typeof ART_META!=='undefined'&&ART_META[s]?s:id; };
function setSkin(id,s){ if(s) skinSel[id]=s; else delete skinSel[id]; try{ localStorage.setItem('apwar.skins',JSON.stringify(skinSel)); }catch(e){} }
const hasArt=k=>typeof ART_META!=='undefined'&&ART_META[k]&&!ART_FAIL.has(k);
const artUrl=k=>{ const a=artKey(k); return `${typeof RIG_BASE!=='undefined'?RIG_BASE:''}assets/chars/${a}.webp?v=${ART_META[a].v||1}`; };
const ELEM_HUE={'火':'#ff7a45','水':'#4fb3ff','木':'#6fd36f','土':'#d6a15a','光':'#ffe27a','暗':'#b07aff','—':'#c9c3b5'};
const elemCol=e=>ELEM_HUE[e]||'#c9c3b5';
function artBadge(k){ const d=CHARS[k]; const n=d?d.name:k;
  return `<div class="badge" style="--c:${d?d.color:'#888'}">${n.slice(0,2)}</div>`; }
function artFail(img,k){ ART_FAIL.add(k); const p=img.parentNode; if(p) p.innerHTML=artBadge(k); }
// 全身立繪
const artImg=k=>hasArt(k)?`<img class="art" src="${artUrl(k)}" alt="" draggable="false" onerror="artFail(this,'${k}')">`:artBadge(k);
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
