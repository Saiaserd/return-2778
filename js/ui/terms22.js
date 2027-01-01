'use strict';
// ====================== 把 js/data/text22.js 的新敘述套進遊戲；數字上色、名詞可以點 ======================
const NUM22=['一','二','三','四','五','六'];
SHAPES.raykon={ name:'永磁線圈', ver:'3.9', levels:[] };
CRYSTALS.disco={ name:'燦爛尋光', ver:'3.9', lines:[] };
CRYSTALS.gauss={ name:'黑色伊甸園', ver:'3.9', lines:[] };
// 開了晶化以後，技能寫法不一樣的人：這些是改寫後的內容
const CRYS22={
  mS1:()=>'造成單體基礎攻擊力 ×200% 物理傷害，裝填 1／2 顆強化子彈時倍率為 235／270%。\n本次攻擊爆擊傷害增加 35%，有強化子彈再增加 30%。',
  mUlt:()=>'造成單體基礎攻擊力 ×700% 物理傷害。\n給自身持續兩回合的準心狀態。',
  dsS1:()=>'我方全體獲得告白之舞。\n自身獲得 10 層黑夜能量，持續三回合；自身處在告白之舞時會獲得告解。\n自身黑夜能量超過 30 時，告白之舞的增益數值翻倍。',
  dsS2:()=>'造成單體基礎攻擊力 ×195% 魔法傷害。\n我方全體的調節提高兩階，持續兩回合；黑夜能量 10／20／30／40 時，調節的數值提升 25／50／75／100%。',
  dsUlt:()=>'造成全範圍基礎攻擊力 ×800% 魔法傷害，本次爆擊傷害提高 25%，並驅散敵方所有增益。\n每驅散一個增益，自身大招倍率 +100%，最多 +400%，永久。\n本回合我方全體的調節提高兩階。',
  gsUlt:()=>'搶在綁定隊友的大招之前釋放，兩人共消耗 8 點大招點。\n造成全範圍基礎攻擊力 ×1200% 傷害，類型與綁定隊友相同，本次攻擊必定爆擊。\n敵人有 50% 機率被控制，並失去 2 點大招點。',
  wS1:()=>'造成單體基礎攻擊力 ×225% 物理傷害。\n失去當前 20% 生命值增加本次攻擊 15% 穿透，並給予敵人兩回合的重傷。',
  wS2:()=>'造成兩位敵人基礎攻擊力 ×195% 物理傷害。\n失去當前 20% 生命值增加本次攻擊 15% 穿透。',
};
// 塑造改到的數字：[從第幾級開始, 原本, 換成]；晶化時變流變的另外寫在 flux
const SHAPE22={
  miUlt:[[4,'兩回合','三回合']], gsUlt:[[4,'×1200%','×1500%']],
  rkS1:[[3,'×250%','×350%']], rkS2:[[3,'15 點電荷','25 點電荷']], rkUlt:[[5,'×2000%','×3000%']],
  wS1:[[2,'×225%','×280%']], wS2:[[2,'×195%','×280%']], wUlt:[[5,'×425%','×650%',1]],
};
const desc22={};   // 換掉之前的寫法（晶化改寫、要顯示目前數值的那幾招還會用到）
for(const id in TEXT22){ const d=CHARS[id], t=TEXT22[id]; if(!d) continue;
  if(t.p&&t.p.length) d.passives=t.p;
  for(const k in t.s||{}){ if(!SKILLS[k]) continue; const old=desc22[k]=SKILLS[k].desc, crys=/crystal/.test(String(old));
    SKILLS[k].desc=c=>{ const on=c?c.crystal:crystalOn.has(id), lv=SHAPES[id]&&SHAPES[id].fluxOnly&&!on?0:c?c.shape||0:shapeLv(id); let s=on&&CRYS22[k]?CRYS22[k]():on&&crys?old({...(c||{}),crystal:true}):t.s[k];
      for(const [n,a,b,only] of SHAPE22[k]||[]) if(lv>=n&&!(only&&on)) s=s.replace(a,b);
      return mark22(id,s,!!c); }; }
  if(t.c&&CRYSTALS[id]) t.c.forEach((set,i)=>{ const x=i?CRYSTALS[id].alt:CRYSTALS[id]; if(x) x.lines=set; });
  if(t.h&&SHAPES[id]) t.h.forEach((h,i)=>{ const x=i?SHAPES[id].flux:SHAPES[id]; if(x){ x.name=h[0]; x.levels=h[1]; } });
}
try{ JSON.parse(localStorage.getItem('w3022.crystal')||'[]').forEach(id=>CRYSTALS[id]&&crystalOn.add(id)); const s=JSON.parse(localStorage.getItem('w3022.shape')||'{}'); for(const k in s) if(SHAPES[k]) shapeOn[k]=Math.max(0,Math.min(SHAPES[k].levels.length,Number(s[k])||0)); }catch(e){}
const tags22=id=>((TEXT22[id]&&TEXT22[id].g)||CHARS[id].tags).split('/').join('・');
// 數字金色；名詞橘色加底線。plain＝戰鬥裡只上色，不做成按鈕；skip＝正在解釋的那個詞
function mark22(id,text,plain,skip){
  const names=Object.keys((TEXT22[id]&&TEXT22[id].t)||{}).filter(n=>n!==skip).sort((a,b)=>b.length-a.length), re=new RegExp((names.length?`(${names.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')})|`:'(?!)()|')+'([×+−-]?\\d+(?:\\.\\d+)?%?)','g');
  return String(text).replace(/\n/g,'<br>').split(/(<[^>]+>)/).map((s,i)=>i%2?s:s.replace(re,(m,n)=>n?plain?`<em class="tm">${n}</em>`:`<button type="button" class="tm" data-id="${id}">${n}</button>`:`<b class="nu">${m}</b>`)).join('');
}
// 名詞說明：貼在旁邊的小石片，點別的地方就關掉
document.addEventListener('click',e=>{
  const b=e.target.closest('button.tm'), old=document.getElementById('term22'); if(e.target.closest('#term22')&&!b) return; if(old) old.remove(); if(!b) return;
  const id=b.dataset.id, n=b.textContent, d=document.createElement('div'); d.id='term22'; d.innerHTML=`<h4>${n}</h4><p>${mark22(id,TEXT22[id].t[n],false,n)}</p>`; document.body.appendChild(d);
  const u=U22(), r=b.getBoundingClientRect(), p=b.closest('.leaf,#term22')?.getBoundingClientRect(), w=d.offsetWidth, h=d.offsetHeight;
  d.style.left=Math.max(8,p&&p.left>w+30*u?p.left-w-18*u:Math.min(innerWidth-w-8,r.left))+'px'; d.style.top=Math.max(8,Math.min(innerHeight-h-8,p&&p.left>w+30*u?r.top-h*.3:r.bottom+10*u))+'px';
},true);
