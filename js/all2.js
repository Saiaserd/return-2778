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
  ART_META.jupiter_night={fs:.191,fx:.533,fy:.132,h:1536,w:1024,v:2};
  ART_META.jupiter_toy={fs:.191,fx:.547,fy:.134,h:1536,w:1024,v:2};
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
let skinSel=(()=>{ try{ return JSON.parse(localStorage.getItem('w3022.skins'))||{}; }catch(e){ return {}; } })();
const skinsOf=id=>Object.keys(SKINS).filter(s=>SKINS[s].char===id);
const skinOf=id=>{ const s=skinSel[id]; return s&&SKINS[s]&&SKINS[s].char===id?s:null; };
const artKey=id=>{ const s=skinOf(id); return s&&typeof ART_META!=='undefined'&&ART_META[s]?s:id; };
function setSkin(id,s){ if(s) skinSel[id]=s; else delete skinSel[id]; try{ localStorage.setItem('w3022.skins',JSON.stringify(skinSel)); }catch(e){} }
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

;
'use strict';
// ====================== 介面的回饋（3022）：照 Godot 版 juice.gd ======================
// 牌碎成石片、點數飛過去、瞄準線、回合橫幅、大招橫幅、總傷。座標都是畫面像素，大小乘上 U22()
const calm22=matchMedia('(prefers-reduced-motion:reduce)').matches;
// 介面的縮放：Godot 版以 1920×1080 設計；手機橫拿時放大一點，字才看得清楚
const U22=()=>innerHeight<520?Math.min(innerWidth/1640,innerHeight/850):Math.min(innerWidth/1920,innerHeight/1080);
const setU22=()=>document.documentElement.style.setProperty('--u',U22()+'px'); setU22(); addEventListener('resize',setU22);
const TONE22={水:'#3f8fc4',土:'#a87b42',木:'#5f9a4c',火:'#cc5230',光:'#dcae3e',暗:'#7a5cab'};
const toneOf=c=>TONE22[CHARS[c.id].elem]||'#a87b42';
const mix22=(a,b,k)=>{ const h=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)), A=h(a),B=h(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join(''); };
// 立繪上半身：從臉的位置往外取，x,y,寬,高 都是整張圖的比例
const bust22=id=>{ const m=ART_META[artKey(id)]||{fs:.19,fx:.55,fy:.12,h:1536,w:1024}, w=Math.min(1,m.fs*m.h/m.w*2.1); return [Math.max(0,Math.min(1-w,m.fx-w/2)),Math.max(0,m.fy-m.fs*.75),w]; };

const Juice=(()=>{
  const INK='#10201c', PALE='#fff4cf', GOLD='#f0cf74', EMBER='#e27a26', EDGE='#784e18', TAU=Math.PI*2, {sin,cos,min,max,random}=Math;
  const cv=document.createElement('canvas'); cv.id='juice'; document.body.appendChild(cv); const g=cv.getContext('2d');
  let bits=[], aimed=null, last=0, raf=0, clock=0, wide=0, bandEnd=0;
  const sum={n:0,seen:0,hits:0,left:0,kick:0,at:0};
  const rgba=(c,a)=>c+Math.round(max(0,min(1,a))*255).toString(16).padStart(2,'0');
  const poly=(p,c)=>{ g.beginPath(); p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); g.closePath(); g.fillStyle=c; g.fill(); };
  const line=(p,c,w)=>{ g.beginPath(); p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); g.strokeStyle=c; g.lineWidth=w; g.stroke(); };
  const fill=(p,a,b)=>{ const y=p.map(q=>q[1]), q=g.createLinearGradient(0,min(...y),0,max(...y)); q.addColorStop(0,a); q.addColorStop(1,b); poly(p,q); };
  const say=(t,x,y,px,c,align='left',most=0)=>{ const f=n=>g.font=`900 ${n}px "Noto Sans TC","Microsoft JhengHei",sans-serif`; f(px); const w=g.measureText(t).width; if(most&&w>most) f(px*most/w); g.textAlign=align; g.fillStyle='rgba(0,5,5,.5)'; g.fillText(t,x,y+max(1.2,px*.05)); g.fillStyle=c; g.fillText(t,x,y); };
  const bit=(x,y,r,c,turn=0,slim=.6)=>{ if(r<.5) return; const a=cos(turn)*r,b=sin(turn)*r; poly([[x+a,y+b],[x-b*slim,y+a*slim],[x-a,y-b],[x+b*slim,y-a*slim]],c); };
  const tempo=()=>1/max(.25,min(1,(typeof state!=='undefined'&&state.speed)||1));
  const add=(life,draw,wait=0,tag)=>{ bits.push({t:-wait,life,draw,tag}); wake(); };
  function wake(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(loop); } }
  function loop(now){
    const dt=min(.2,(now-last)/1000), d=dt*tempo(); last=now; clock+=dt; raf=0;
    const k=min(devicePixelRatio||1,1.5), w=Math.round(innerWidth*k), h=Math.round(innerHeight*k); if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
    g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,w,h); g.setTransform(k,0,0,k,0,0); wide=innerWidth;
    if(typeof state!=='undefined'&&!document.body.classList.contains('mode-game')){ bits=[]; aimed=null; sum.left=0; return; }
    bits.forEach(b=>b.t+=d); bits=bits.filter(b=>b.t<b.life);
    if(aimed) arrow();
    bits.forEach(b=>{ if(b.t>=0){ g.save(); b.draw(b.t/b.life); g.restore(); } });
    if(sum.left>0){ sum.left-=d; sum.seen+=(sum.n-sum.seen)*(1-Math.exp(-dt*16)); sum.kick=max(0,sum.kick-dt*6); if(sum.hits>1) total(); }
    if(bits.length||aimed||sum.left>0) raf=requestAnimationFrame(loop);
  }
  // 牌碎成石片，先往外炸開，再被吸進目標
  function shatter(box,tone,to,big){
    if(calm22) return; const u=U22(), mx=box.x+box.w/2, my=box.y+box.h/2;
    const list=Array.from({length:big?52:26},(_,i)=>{ const x=box.x+random()*box.w, y=box.y+random()*box.h, s=random()*TAU, r=(9+random()*17)*u, q=.5+random()*.8;
      return {x,y,ox:x+(x-mx)*q+(random()*60-30)*u,oy:y+(y-my)*q+(random()*80-70)*u,p:[0,1,2].map(k=>{ const a=s+TAU*k/3+random()*.8-.4; return [cos(a)*r,sin(a)*r]; }),c:[tone,mix22(tone,'#ffffff',.35),'#faecc6','#e2cb96',big?GOLD:mix22(tone,'#000000',.3)][i%5],spin:random()*14-7,at:random()*.22}; });
    add(.5,k=>{
      for(const s of list){ const q=max(0,min(1,(k-s.at)/.78)); if(q>=1) continue; const e=q*q*(2.2-1.2*q), o=min(1,q*2.4), x0=s.x+(s.ox-s.x)*o, y0=s.y+(s.oy-s.y)*o, z=1-.75*e; if(z<.1) continue;
        g.save(); g.translate(x0+(to.x-x0)*e,y0+(to.y-y0)*e); g.rotate(s.spin*q); g.scale(z,z); poly(s.p,s.c); g.restore(); }
      if(k<.3){ const o=60*k*u; g.strokeStyle=rgba(PALE,.9*(1-k/.3)); g.lineWidth=5*u; g.strokeRect(box.x-o,box.y-o,box.w+o*2,box.h+o*2); } });
    burst(to,big?GOLD:mix22(tone,'#ffffff',.4),big?14:8,big?130:80,.4);
  }
  // 一圈光加往外飛的碎星
  function burst(at,col,n=10,far=90,wait=0){
    if(calm22||!at) return; const u=U22(), F=far*u, dirs=Array.from({length:n},(_,i)=>[TAU*(i+random()*.7)/n,.55+random()*.45,(5+random()*5)*u]);
    add(.42,k=>{ const e=1-(1-k)**3; g.beginPath(); g.arc(at.x,at.y,max(2,F*.75*e),0,TAU); g.strokeStyle=rgba(col,.8*(1-k)); g.lineWidth=(5*(1-k)+1)*u; g.stroke();
      dirs.forEach(d=>bit(at.x+cos(d[0])*F*d[1]*e,at.y+sin(d[0])*F*d[1]*e,d[2]*(1-k),col,d[0],.35)); },wait);
  }
  const bez=(a,b,c,t)=>[(a.x+(b.x-a.x)*t)*(1-t)+(b.x+(c.x-b.x)*t)*t,(a.y+(b.y-a.y)*t)*(1-t)+(b.y+(c.y-b.y)*t)*t];
  // 花掉的點數一顆一顆飛過去
  function fly(from,to,n,col){
    if(calm22||!n) return; const u=U22();
    for(let i=0;i<n;i++){ const mid={x:from.x+(to.x-from.x)*.4+(random()*120-60)*u,y:from.y+(to.y-from.y)*.4-(170+i*36)*u};
      add(.4,k=>{ const e=k*k*(3-2*k); for(let j=0;j<5;j++){ const p=bez(from,mid,to,max(0,e-j*.035)); bit(p[0],p[1],(11-j*2)*u,rgba(col,1-j*.2),Math.PI/2,.8); } },i*.05); }
    burst(to,col,6,60,.36+n*.05);
  }
  const aim=(from,to,hot,box)=>{ aimed={from,to,hot,box}; wake(); }, unaim=()=>{ aimed=null; };
  function arrow(){
    const {from:a,to:b,hot,box}=aimed, u=U22(), far=Math.hypot(a.x-b.x,a.y-b.y);
    if(far>90*u){ const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2-min(220*u,far*.3)}, n=max(4,min(22,Math.floor(far/(44*u)))), run=calm22?0:(clock*1.6)%1;
      for(let i=0;i<n;i++){ const t=(i+run)/n, p=bez(a,m,b,t), way=Math.atan2((m.y-a.y)+((b.y-m.y)-(m.y-a.y))*t,(m.x-a.x)+((b.x-m.x)-(m.x-a.x))*t), r=(6+8*t)*u, o=min(1,t*4); bit(p[0],p[1],r+3*u,rgba(INK,.75*o),way); bit(p[0],p[1],r,rgba(hot?EMBER:PALE,o),way); } }
    if(!hot||!box) return;
    const o=(10+(calm22?0:sin(clock*9)*5))*u, x0=box.x-o,y0=box.y-o,x1=box.x+box.w+o,y1=box.y+box.h+o, L=38*u;
    for(const [x,y,dx,dy] of [[x0,y0,1,1],[x1,y0,-1,1],[x1,y1,-1,-1],[x0,y1,1,-1]]) for(const [c,w] of [[rgba(INK,.8),11],[EMBER,6]]) line([[x,y+L*dy],[x,y],[x+L*dx,y]],c,w*u);
  }
  const slide=k=>calm22?0:k<.22?-((1-k/.22)**3):k>.78?((k-.78)/.22)**3:0;
  // 回合、波次：畫面中間掃過一條石帶；連續兩條就排隊
  function band(word,note='',hot=false){
    const now=performance.now()/1000, wait=max(0,bandEnd-now); bandEnd=now+wait+.95/tempo();
    add(.95,k=>{ const s=slide(k), u=U22(), W=wide, y=innerHeight*.4, h=104*u, t=14*u; g.save(); g.translate(s*W*1.15,0);
      const p=[[-40,y+t],[W+40,y-t],[W+40,y+h-t],[-40,y+h+t]]; fill(p,rgba('#1b2a27',.94),rgba(INK,.94)); line([p[0],p[1]],hot?EMBER:GOLD,5*u); line([p[3],p[2]],EDGE,5*u); g.restore();
      g.translate(s*W*.8,0); say(word,W/2,y+h/2+(note?8:22)*u,62*u,hot?mix22(EMBER,'#ffffff',.3):PALE,'center',W*.8); if(note) say(note,W/2,y+h/2+42*u,24*u,GOLD,'center',W*.8); },wait*tempo());
  }
  // 大招：手牌的位置滑進一條斜的石帶，上面是半身像和招式名
  function cut(c,word){
    bits=bits.filter(b=>b.tag!=='cut'); const tone=toneOf(c), im=new Image(), [fx,fy,fw]=bust22(c.id); if(hasArt(c.id)) im.src=artUrl(c.id);
    add(1.15,k=>{ const s=slide(k), u=U22(), h=236*u, y=innerHeight-h-14*u, w=min(wide*.62,1180*u), sk=90*u; g.translate((k<.5?-Math.abs(s):-s)*w*1.1,0);
      const p=[[-20,y],[w,y],[w-sk,y+h],[-20,y+h]]; fill(p,mix22(INK,tone,.62),mix22(INK,tone,.12));
      if(im.complete&&im.naturalWidth){ const q=330*u, x=40*u, W0=q/fw; g.save(); g.beginPath(); [[x,y],[x+q,y],[x+q-sk,y+h],[x,y+h]].forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v)); g.clip(); g.drawImage(im,x-fx*W0,y-8*u-fy*W0*im.naturalHeight/im.naturalWidth,W0,W0*im.naturalHeight/im.naturalWidth); g.restore(); }
      line([p[0],p[1]],GOLD,6*u); line([p[3],p[2]],mix22(tone,'#ffffff',.3),6*u); line([p[1],p[2]],PALE,4*u);
      const d=calm22?0:k*26*u; say(c.name,392*u+d,y+84*u,32*u,GOLD,'left',w-520*u); say(word,388*u+d,y+164*u,72*u,PALE,'left',w-520*u); },0,'cut');
  }
  // 總傷：同一次出手打出的傷害加在一起
  const fresh=()=>{ sum.at=1; };
  function hurt(n){ if(sum.at||sum.left<=0){ sum.at=0; sum.n=sum.seen=sum.hits=0; } sum.n+=n; sum.hits++; sum.left=1.1; sum.kick=1; wake(); }
  function total(){ const u=U22(), a=min(1,sum.left/.25), z=(1+(calm22?0:sum.kick*.14))*u; g.save(); g.translate(wide/2,176*u); g.scale(z,z); g.globalAlpha=a; const p=[[-230,-48],[250,-48],[230,48],[-250,48]];
    fill(p,'#1b2a27dd','#10201cdd'); line([p[0],p[1]],EMBER,4); say('總傷',-215,13,28,GOLD); say(Math.round(sum.seen).toLocaleString(),-5,21,58,PALE,'center',270); say(`${sum.hits} 下`,222,13,24,GOLD,'right'); g.restore(); }
  return {shatter,burst,fly,aim,unaim,band,cut,fresh,hurt};
})();

;
'use strict';
// ====================== 2D 骨架（分層＋網格蒙皮） ======================
// 每個角色拆成「身體／左手臂／右手臂」三層（tools/rig/layers.py 用 SAM 分割、手臂底下的身體已補畫），
// 三層共用一副骨架：手臂層只跟手臂骨走，所以手臂可以大幅擺動而不會把身體拉壞。
// 沒有拆層的角色（或非人形）退回整張圖變形。
// 座標：立繪像素 (x 往右, y 往下)；建模時換成「以腳底中心為原點、整張圖高度 1」的世界單位 (y 往上)。

const RIG_BONES=[
  // 名稱, 父骨, 起點, 終點, 影響半徑(相對身高), 類別
  ['root',  null,   'hipC','hipC', .0,  'core'],
  ['spine', 'root', 'hipC','chest',.13, 'core'],
  ['chest', 'spine','chest','neck',.12, 'core'],
  ['head',  'chest','neck','headT',.10, 'head'],
  ['armUL', 'chest','shoL','elbL', .06, 'armL'],
  ['armLL', 'armUL','elbL','wriL', .05, 'armL'],
  ['handL', 'armLL','wriL','fingL',.07, 'armL'],
  ['armUR', 'chest','shoR','elbR', .06, 'armR'],
  ['armLR', 'armUR','elbR','wriR', .05, 'armR'],
  ['handR', 'armLR','wriR','fingR',.07, 'armR'],
  ['legUL', 'root', 'hipL','kneL', .05, 'leg'],
  ['legLL', 'legUL','kneL','ankL', .045,'leg'],
  ['legUR', 'root', 'hipR','kneR', .05, 'leg'],
  ['legLR', 'legUR','kneR','ankR', .045,'leg'],
  ['skirt', 'root', 'hipC','kneC', .11, 'skirt'],
];
const RIG_CACHE=new Map();
const RIG_ROOT=()=>typeof RIG_BASE!=='undefined'?RIG_BASE:'';

function rigPoints(j){
  const P=n=>({x:j[n][0],y:j[n][1]}), mid=(a,b,t=.5)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const p={}; ['nose','shoL','shoR','elbL','elbR','wriL','wriR','hipL','hipR','kneL','kneR','ankL','ankR'].forEach(n=>p[n]=P(n));
  p.neck=mid(p.shoL,p.shoR); p.hipC=mid(p.hipL,p.hipR); p.chest=mid(p.hipC,p.neck,.55);
  p.kneC=mid(p.kneL,p.kneR);
  const up={x:p.nose.x-p.neck.x,y:p.nose.y-p.neck.y};
  p.headT={x:p.nose.x+up.x*.9,y:p.nose.y+up.y*.9};
  const ext=(a,b,k)=>({x:b.x+(b.x-a.x)*k,y:b.y+(b.y-a.y)*k});
  p.fingL=ext(p.elbL,p.wriL,.4); p.fingR=ext(p.elbR,p.wriR,.4);
  return p;
}
function rigBlobJoints(W,H){
  // 非人形（史萊姆、深淵）：沿中線放一條假骨架，動作只用伸縮彈跳
  const c=W/2, J=(x,y)=>[x,y,1], s=W*.18;
  return {nose:J(c,H*.25),shoL:J(c+s,H*.42),shoR:J(c-s,H*.42),elbL:J(c+s*1.6,H*.55),elbR:J(c-s*1.6,H*.55),wriL:J(c+s*2,H*.68),wriR:J(c-s*2,H*.68),
    hipL:J(c+s*.5,H*.72),hipR:J(c-s*.5,H*.72),kneL:J(c+s*.5,H*.85),kneR:J(c-s*.5,H*.85),ankL:J(c+s*.5,H*.97),ankR:J(c-s*.5,H*.97)};
}
function segDist(px,py,a,b){
  const dx=b.x-a.x, dy=b.y-a.y, L=dx*dx+dy*dy;
  const t=L?Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/L)):0;
  return Math.hypot(px-(a.x+dx*t),py-(a.y+dy*t));
}
// 讀立繪的透明度。W、H＝骨架座標的尺寸；手機用的半尺寸圖會自動換算
function rigAlpha(img,W=img.width,H=img.height){
  const c=document.createElement('canvas'), w=c.width=img.width, h=c.height=img.height;
  const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(img,0,0); const d=g.getImageData(0,0,w,h).data, a=new Uint8Array(w*h);
  for(let i=0,k=3;i<a.length;i++,k+=4) a[i]=d[k];
  const kx=w/W, ky=h/H;
  return (x,y)=>{ x=(x*kx)|0; y=(y*ky)|0; return a[(y<0?0:y>=h?h-1:y)*w+(x<0?0:x>=w?w-1:x)]; };
}

// 沿圖形內部走的距離（測地距離）：連在手上的武器會跟著手，不會被分給旁邊的腿
let rigHeapD=new Float64Array(0), rigHeapK=new Int32Array(0);   // 重複使用的堆積，不必每次配置
function rigGeoFields(A,W,H,gc,p,boneIdx){
  // 外圍多留一圈（值 2＝牆），鄰格就不用檢查邊界
  const gx=Math.ceil(W/gc), gy=Math.ceil(H/gc), sx=gx+2, n=sx*(gy+2), solid=new Uint8Array(n).fill(2);
  for(let j=0;j<gy;j++) for(let i=0;i<gx;i++) solid[(j+1)*sx+i+1]=A(i*gc+gc/2,j*gc+gc/2)>60?1:0;
  if(rigHeapD.length<n*9){ rigHeapD=new Float64Array(n*9); rigHeapK=new Int32Array(n*9); }
  const hd=rigHeapD, hk=rigHeapK, step=[1,-1,sx,-sx,sx+1,1-sx,sx-1,-sx-1], len=[1,1,1,1,1.414,1.414,1.414,1.414], fields={};
  boneIdx.forEach(bi=>{
    const [,, a,b]=RIG_BONES[bi], D=new Float64Array(n).fill(1e9); let size=0;
    const push=(k,d)=>{ let i=size++; while(i>0){ const q=(i-1)>>1; if(hd[q]<=d) break; hd[i]=hd[q]; hk[i]=hk[q]; i=q; } hd[i]=d; hk[i]=k; };
    for(let j=0;j<gy;j++) for(let i=0;i<gx;i++){ const k=(j+1)*sx+i+1; if(solid[k]!==1) continue;
      const d=segDist(i*gc+gc/2,j*gc+gc/2,p[a],p[b]); if(d<gc*1.5){ D[k]=d; push(k,d); } }
    if(!size){ fields[bi]=null; return; }
    while(size){
      const d=hd[0], k=hk[0], ld=hd[--size], lk=hk[size];
      let i=0; for(;;){ let m=2*i+1; if(m>=size) break; if(m+1<size&&hd[m+1]<hd[m]) m++; if(hd[m]>=ld) break; hd[i]=hd[m]; hk[i]=hk[m]; i=m; }
      hd[i]=ld; hk[i]=lk;
      if(d>D[k]) continue;
      for(let q=0;q<8;q++){ const kk=k+step[q], s=solid[kk]; if(s===2) continue;
        const nd=d+len[q]*gc*(s?1:6); if(nd<D[kk]){ D[kk]=nd; push(kk,nd); } } }
    fields[bi]=D;
  });
  return (bi,x,y)=>{ const D=fields[bi]; if(!D) return 1e9;
    const i=Math.min(gx-1,Math.max(0,Math.floor(x/gc))), j=Math.min(gy-1,Math.max(0,Math.floor(y/gc)));
    let m=1e9; for(let dj=-1;dj<=0;dj++) for(let di=-1;di<=0;di++){ const ii=i+di, jj=j+dj; if(ii>=0&&jj>=0) m=Math.min(m,D[(jj+1)*sx+ii+1]); } return m; };
}

function rigMaterial(tex,uni){
  const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.04,side:THREE.DoubleSide,depthWrite:false,skinning:true});
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uni);
    sh.fragmentShader='uniform float uFlash,uDark,uGlow; uniform vec3 uGlowCol;\n'+sh.fragmentShader.replace('#include <dithering_fragment>',
      `#include <dithering_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.0),uFlash*.85);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11)))*.35,uDark);
      gl_FragColor.rgb+=uGlowCol*uGlow*(1.0-smoothstep(.3,.95,gl_FragColor.a))*1.6+uGlowCol*uGlow*.12;`);
  };
  return mat;
}

// 一個圖層的蒙皮網格。kinds＝這層可以被哪些類別的骨頭帶動
function rigLayerGeo(img,ctx,kinds,soft){
  const {W,H,p,bodyH,toW}=ctx, A=img===ctx.full?ctx.A:rigAlpha(img,W,H);
  const boneIdx=RIG_BONES.map((b,i)=>i).filter(i=>RIG_BONES[i][0]!=='root'&&kinds.includes(RIG_BONES[i][5]));
  const cell=Math.max(8,Math.round(H/72)), nx=Math.ceil(W/cell), ny=Math.ceil(H/cell);
  const geoAt=rigGeoFields(A,W,H,typeof T3!=='undefined'&&T3.mobile?Math.max(3,Math.round(cell*.75)):Math.max(3,cell>>1),p,boneIdx);
  const keep=new Uint8Array(nx*ny);
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
    let hit=0; for(let yy=0;yy<cell&&!hit;yy+=3) for(let xx=0;xx<cell&&!hit;xx+=3) if(A(i*cell+xx,j*cell+yy)>8) hit=1;
    keep[j*nx+i]=hit;
  }
  const torsoL=Math.min(p.shoL.x,p.shoR.x,p.hipL.x,p.hipR.x), torsoR=Math.max(p.shoL.x,p.shoR.x,p.hipL.x,p.hipR.x), tPad=(torsoR-torsoL)*.12;
  const inTorso=(x,y)=>x>torsoL+tPad&&x<torsoR-tPad&&y>p.neck.y&&y<p.hipC.y+bodyH*.05;
  const vid=new Int32Array((nx+1)*(ny+1)).fill(-1), pos=[], uv=[], si=[], sw=[], idx=[];
  const vert=(i,j)=>{ const k=j*(nx+1)+i; if(vid[k]>=0) return vid[k];
    const x=Math.min(W,i*cell), y=Math.min(H,j*cell), w=toW(x,y);
    pos.push(w.x,w.y,0); uv.push(x/W,1-y/H);
    const ws=boneIdx.map(bi=>{
      const [n,,a,b,r,kind]=RIG_BONES[bi];
      const d=Math.max(segDist(x,y,p[a],p[b]),Math.min(geoAt(bi,x,y),bodyH*3))/bodyH;
      let v=1/Math.pow(d/Math.max(.02,r)+.08,soft?4:6);
      if(soft&&kind.startsWith('arm')&&inTorso(x,y)) v*=.08;
      if(kind==='leg'){ const between=Math.abs(x-p.hipC.x)<Math.abs(p.hipL.x-p.hipR.x)*.35; if(between) v*=.3; }
      if(kind==='skirt'&&(y<p.hipC.y||Math.abs(x-p.hipC.x)>bodyH*.25)) v*=.2;
      return [bi,v];
    }).sort((u,v)=>v[1]-u[1]).slice(0,4);
    while(ws.length<4) ws.push([0,0]);
    let tot=ws.reduce((s,q)=>s+q[1],0);
    if(tot<1e-6){ ws[0]=[boneIdx[0],1]; tot=1; }
    ws.forEach(q=>{ si.push(q[0]); sw.push(q[1]/tot); });
    vid[k]=pos.length/3-1; return vid[k]; };
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) if(keep[j*nx+i]){
    const a=vert(i,j), b=vert(i+1,j), c=vert(i,j+1), d=vert(i+1,j+1);
    idx.push(a,c,b, b,c,d);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  geo.setIndex(idx);
  return geo;
}

// 建網格很花時間：每個角色只算一次，之後都用 cache 裡的原稿複製（特效會直接改網格，所以不能共用同一份）
// rig＝json；imgs＝{full, body?, armL?, armR?} 已載入的 Image；texs 同結構的貼圖
function rigBuild(rig,imgs,texs,cache={}){
  const W=rig.w, H=rig.h, p=rigPoints(rig.type==='blob'?rigBlobJoints(W,H):rig.joints);
  const bodyH=Math.max(1,(Math.max(p.ankL.y,p.ankR.y)-p.headT.y));
  // 腳底＝圖裡最下面有像素的那一列（長裙角色的腳踝常偵測不到，不能拿腳踝當地面）
  let baseY=cache.baseY, A=null;
  if(baseY==null){ A=rigAlpha(imgs.full,W,H); baseY=H; } if(A) for(let y=H-1;y>0;y-=2){ let hit=0; for(let x=0;x<W;x+=4) if(A(x,y)>40){ hit=1; break; } if(hit){ baseY=y; break; } }
  cache.baseY=baseY;
  const S=1/H, cx=p.hipC.x;
  const toW=(x,y)=>new THREE.Vector3((x-cx)*S,(baseY-y)*S,0);
  const ctx={W,H,p,bodyH,toW,A,full:A&&imgs.full}, geos=cache.geos||(cache.geos=[]);

  const root=new THREE.Group(), bones=[], byName={};
  RIG_BONES.forEach(([n,par,a])=>{
    const b=new THREE.Bone(); b.name=n; const wp=toW(p[a].x,p[a].y);
    if(par){ const pw=byName[par].userData.w; b.position.set(wp.x-pw.x,wp.y-pw.y,0); byName[par].add(b); }
    else b.position.copy(wp);
    b.userData.w=wp; byName[n]=b; bones.push(b);
  });
  root.add(bones[0]); root.updateMatrixWorld(true);   // 綁定前骨頭的世界矩陣要先算好，否則逆矩陣是單位矩陣、整個圖會偏移
  const skel=new THREE.Skeleton(bones);
  const uni={uFlash:{value:0},uDark:{value:0},uGlow:{value:0},uGlowCol:{value:new THREE.Color('#f5d99a')}};
  const layers=(rig.layers||[]).filter(l=>imgs[l]);
  const meshes=[], add=(img,tex,kinds,soft,order)=>{
    const n=meshes.length, m=new THREE.SkinnedMesh((geos[n]||(geos[n]=rigLayerGeo(img,ctx,kinds,soft))).clone(),rigMaterial(tex,uni));
    m.frustumCulled=false; m.renderOrder=order; m.userData.layer=order; root.add(m); m.bind(skel); return m; };
  if(layers.length&&imgs.body){
    // 身體層不受手臂骨影響（沒拆出來的那隻手臂例外，退回軟蒙皮）
    const kinds=['core','head','leg','skirt',...['armL','armR'].filter(s=>!layers.includes(s))];
    // 畫面右側的手臂（armL）在後面、左側（armR）在前面，正面圖兩隻手臂都畫在身體前面
    if(layers.includes('armL')) meshes.push(add(imgs.armL,texs.armL,['armL'],false,2));
    meshes.push(add(imgs.body,texs.body,kinds,true,0));
    if(layers.includes('armR')) meshes.push(add(imgs.armR,texs.armR,['armR'],false,2));
  }else meshes.push(add(imgs.full,texs.full,['core','head','armL','armR','leg','skirt'],true,0));
  root.updateMatrixWorld(true);
  bones.forEach(b=>{ b.userData.rest=b.rotation.z; b.userData.restPos=b.position.clone(); });
  return {mesh:root,meshes,bones:byName,type:rig.type,layered:layers.length>0,layers,armK:rig.armK||{},uni,aspect:W/H,points:p,bodyH:bodyH*S,
    headY:(baseY-p.headT.y)*S, handY:(baseY-(p.wriL.y+p.wriR.y)/2)*S};
}

let rigPackP=null;
function rigPack(){ return rigPackP||(rigPackP=typeof RIG_PACK!=='undefined'?Promise.resolve(RIG_PACK):new Promise((ok,ng)=>{
  const sc=document.createElement('script'); sc.src=`${RIG_ROOT()}assets/rig/pack.js`; sc.onload=()=>ok(RIG_PACK); sc.onerror=ng; document.head.appendChild(sc); })); }
function rigImg(src){ return new Promise((ok,ng)=>{ const im=new Image(); im.onload=()=>ok(im); im.onerror=ng; im.src=src; }); }
function rigTex(img){ const t=new THREE.Texture(img); t.needsUpdate=true; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; return t; }
// 非同步載入：json＋各圖層 → 建好的骨架（圖片與貼圖快取，網格每次新建）
function rigLoad(key){
  if(typeof artKey==='function') key=artKey(key);   // 換了造型就載入造型的骨架與立繪
  let c=RIG_CACHE.get(key);
  if(!c&&(location.protocol==='file:'||window.RIG_USE_PACK)){
    // 直接開檔（file://）：WebGL 不能讀本機圖檔，改用打包好的 data URI（tools/rig/pack.py）
    c=rigPack().then(P=>{ const e=P[key]; if(!e) throw new Error('no rig '+key);
      const ks=Object.keys(e.img);
      return Promise.all(ks.map(k=>rigImg(e.img[k]))).then(arr=>{ const imgs={}, texs={}; ks.forEach((k,i)=>{ imgs[k]=arr[i]; texs[k]=rigTex(arr[i]); }); return {rig:e.rig,imgs,texs}; }); });
    RIG_CACHE.set(key,c);
  }
  if(!c){
    const v=(typeof ART_META!=='undefined'&&ART_META[key]&&ART_META[key].v)||1, B=RIG_ROOT();
    // 手機先用半尺寸的圖（發布時由 tools/art/small.py 產生，window.SMALL_ART 才有）：下載、解碼、顯示記憶體都約 1/4
    const small=window.SMALL_ART&&typeof T3!=='undefined'&&T3.mobile;
    const img=async(dir,name,q)=>{ if(small) try{ return await rigImg(`${B}assets/small/${dir}/${name}.webp?v=${q}`); }catch(e){} return rigImg(`${B}assets/${dir}/${name}.webp?v=${q}`); };
    c=fetch(`${B}assets/rig/${key}.json?v=${window.BUILD_V||Date.now()}`).then(r=>{ if(!r.ok) throw new Error('no rig '+key); return r.json(); }).then(rig=>{
      const want={full:['chars',key,v]}, lv=rig.lv||v;
      if((rig.layers||[]).length){ want.body=['rig',key+'_body',lv]; rig.layers.forEach(l=>want[l]=['rig',`${key}_${l}`,lv]); }
      const ks=Object.keys(want);
      return Promise.all(ks.map(k=>img(...want[k]))).then(arr=>{ const imgs={}, texs={}; ks.forEach((k,i)=>{ imgs[k]=arr[i]; texs[k]=rigTex(arr[i]); }); return {rig,imgs,texs}; });
    });
    RIG_CACHE.set(key,c); c.catch(()=>RIG_CACHE.get(key)===c&&RIG_CACHE.delete(key));   // 網路失敗：下次再試，不要一直記著失敗
  }
  RIG_CACHE.delete(key); RIG_CACHE.set(key,c);   // 移到最後面＝最近用過
  rigTrim();
  return c.then(async e=>{
    e.cache=e.cache||{};
    if(!e.cache.geos) await (rigQueue=rigQueue.then(()=>new Promise(r=>setTimeout(r,0))));   // 一次只建一個角色，中間讓畫面更新
    return rigBuild(e.rig,e.imgs,e.texs,e.cache); });
}
let rigQueue=Promise.resolve();
// 只留最近用過的角色，其他的釋放顯示記憶體（場上的不動）；手機記憶體少，留得比較少
function rigTrim(){
  if(typeof T3==='undefined') return;
  const max=T3.mobile?14:40; if(RIG_CACHE.size<=max) return;
  const used=new Set([...T3.actors.values()].map(a=>a.rk));
  for(const [k,c] of RIG_CACHE){ if(RIG_CACHE.size<=max) break; if(used.has(k)) continue;
    RIG_CACHE.delete(k); c.then(e=>Object.values(e.texs).forEach(t=>t.dispose())).catch(()=>{}); }
}

;
'use strict';
// ====================== 骨架動作 ======================
// 所有角色共用同一套關鍵影格，角度是「面向右方」的寫法；敵人整個鏡像（scale.x=-1）就會面向左。
// 立繪是正面圖：畫面右側那隻手是角色的左手（armUL…），所以「往前」的動作都用 L 側。
// 角度單位：弧度，正值＝逆時針。右側手臂 +θ 往外／往前抬，左側手臂 -θ 往外抬。

const ANIM={
  // 正面立繪的手臂只能中等幅度擺動（超過約 50° 衣服、頭髮會被拉成一條），動作主要靠身體前傾、跳躍、伸縮表現
  attack:{dur:.7,keys:[
    [0,{}],
    [.3,{spine:.14,head:.08,armUL:-.25,armLL:.2,armUR:.15,x:-.035,y:.01,sx:1.03,sy:.96}],
    [.44,{spine:-.2,head:-.1,armUL:.85,armLL:.25,armUR:-.3,x:.09,y:.025,sx:.96,sy:1.05}],
    [.68,{spine:-.16,head:-.07,armUL:.75,armLL:.2,armUR:-.25,x:.07}],
    [1,{}]]},
  shoot:{dur:.66,keys:[
    [0,{}],
    [.25,{armUL:.9,armLL:.15,armUR:-.12,spine:-.06,head:-.05,sx:1.02,sy:.98}],
    [.36,{armUL:1.0,armLL:.2,armUR:-.15,spine:.1,head:.05,x:-.03}],
    [.75,{armUL:.9,armLL:.15,armUR:-.12,spine:.02}],
    [1,{}]]},
  cast:{dur:.95,keys:[
    [0,{}],
    [.22,{sx:1.04,sy:.95,y:-.01,armUL:-.1,armUR:.1}],
    [.45,{armUL:.7,armLL:.3,armUR:-.7,armLR:-.3,spine:.04,head:.1,y:.06,sx:.97,sy:1.04,glow:1}],
    [.78,{armUL:.65,armLL:.25,armUR:-.65,armLR:-.25,head:.08,y:.05,glow:.7}],
    [1,{}]]},
  hurt:{dur:.46,keys:[
    [0,{}],
    [.14,{spine:.26,head:.2,armUL:.35,armLL:.25,armUR:-.4,armLR:-.25,x:-.06,flash:1,sx:.95,sy:1.03}],
    [.45,{spine:.14,head:.1,armUL:.2,armUR:-.2,x:-.04,flash:.15}],
    [1,{}]]},
  crit:{dur:.62,keys:[
    [0,{}],
    [.12,{spine:.36,head:.28,armUL:.5,armLL:.35,armUR:-.55,armLR:-.35,x:-.13,y:.03,flash:1,sx:.93,sy:1.05}],
    [.45,{spine:.2,head:.14,armUL:.3,armUR:-.3,x:-.1,flash:.25}],
    [1,{}]]},
  death:{dur:1.15,hold:true,keys:[
    [0,{}],
    [.15,{spine:.3,head:.22,armUL:.4,armUR:-.4,x:-.05,flash:1}],
    [.5,{spine:-.25,head:-.3,armUL:.15,armUR:-.15,y:-.03,sx:1.04,sy:.92,dark:.4}],
    [1,{spine:-.1,head:-.15,armUL:.3,armUR:-.3,fall:1.45,dark:.75}]]},
  victory:{dur:1.1,hold:true,keys:[
    [0,{}],
    [.25,{sx:1.05,sy:.93,y:-.01}],
    [.5,{armUL:.8,armLL:.4,armUR:-.3,spine:.05,head:.1,y:.08,sx:.97,sy:1.04}],
    [1,{armUL:.7,armLL:.35,armUR:-.25,spine:.03,head:.06,y:0}]]},
};
// 史萊姆、深淵這種非人形：只用伸縮與位移
const ANIM_BLOB={
  attack:{dur:.6,keys:[[0,{}],[.3,{sx:1.18,sy:.8}],[.5,{sx:.85,sy:1.2,x:.12,y:.05}],[.75,{sx:1.05,sy:.95,x:.06}],[1,{}]]},
  shoot:{dur:.6,keys:[[0,{}],[.3,{sx:1.15,sy:.85}],[.5,{sx:.9,sy:1.12,x:.03}],[1,{}]]},
  cast:{dur:.8,keys:[[0,{}],[.4,{sx:.9,sy:1.15,y:.03,glow:1}],[1,{}]]},
  hurt:{dur:.45,keys:[[0,{}],[.15,{sx:1.2,sy:.8,x:-.05,flash:1}],[.5,{sx:.95,sy:1.06}],[1,{}]]},
  crit:{dur:.6,keys:[[0,{}],[.12,{sx:1.3,sy:.7,x:-.1,flash:1}],[.5,{sx:.92,sy:1.1}],[1,{}]]},
  death:{dur:1,hold:true,keys:[[0,{}],[.2,{sx:1.3,sy:.7,flash:1}],[1,{sx:1.5,sy:.15,dark:.8}]]},
  victory:{dur:.8,hold:true,keys:[[0,{}],[.5,{sx:.9,sy:1.15,y:.06}],[1,{}]]},
};
const ANIM_CH=['spine','chest','head','armUL','armLL','handL','armUR','armLR','handR','legUL','legLL','legUR','legLR','skirt',
  'x','y','sx','sy','flash','dark','glow','fall','skirtK'];
const animEase=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

function animSample(def,u){
  const K=def.keys; u=Math.max(0,Math.min(1,u));
  let i=0; while(i<K.length-2&&u>K[i+1][0]) i++;
  const [ta,a]=K[i], [tb,b]=K[i+1], k=animEase(tb>ta?(u-ta)/(tb-ta):1), out={};
  ANIM_CH.forEach(c=>{ const d=(c==='sx'||c==='sy')?1:0, va=a[c]??d, vb=b[c]??d; if(va!==d||vb!==d) out[c]=va+(vb-va)*k; });
  return out;
}

// actor：{rig, t, act:{kind,t,def}, vx, skirt, seed}
function animActor(rig){ return {rig,t:Math.random()*10,act:null,dead:false,sk:0,skv:0,px:0,seed:Math.random()*6.28}; }
function animPlay(a,kind,speed=1){
  const set=a.rig.type==='blob'?ANIM_BLOB:ANIM, def=set[kind]; if(!def) return;
  if(a.dead&&kind!=='death') return;
  a.act={kind,t:0,def,speed}; if(kind==='death') a.dead=true;
}
function animReset(a){ a.act=null; a.dead=false; }

function animUpdate(a,dt){
  a.t+=dt;
  const r=a.rig, B=r.bones, t=a.t+a.seed, blob=r.type==='blob';
  // 待機：呼吸、重心、頭微擺、手臂微晃
  const br=Math.sin(t*1.7), p={};
  if(blob){ p.sx=1+br*.035; p.sy=1-br*.04; }
  else{ p.spine=br*.018; p.head=Math.sin(t*1.7+.7)*.035; p.chest=Math.sin(t*1.7+.3)*.012;
    p.armUL=.05+Math.sin(t*1.7+.4)*.035; p.armUR=-.05-Math.sin(t*1.7+.4)*.035; p.armLL=.04; p.armLR=-.04; p.y=br*.004; }
  // 常駐姿勢（角色專屬演出設定 a.pose／a.poseK，例如飄在空中的架式）：蓋過大部分待機擺動
  const armPK=k=>k.startsWith('arm')&&r.layers&&r.layers.includes('arm'+k.slice(-1))?1.9:1;
  if(a.pose&&a.poseK>.001) for(const k in a.pose) p[k]=(p[k]||0)*(1-a.poseK*.5)+a.pose[k]*a.poseK*armPK(k);
  // 動作疊上去
  let fx={};
  if(a.act){
    const d=a.act.def; a.act.t+=dt*a.act.speed;
    let u=a.act.t/d.dur; if(u>=1&&!d.hold){ a.act=null; u=1; }
    if(a.act) fx=animSample(d,Math.min(1,u));
    // 動作進行時，待機的擺動慢慢壓下去，避免兩者打架
    const w=a.act?Math.min(1,a.act.t/.08):0, armK=k=>r.layers&&r.layers.includes('arm'+k.slice(-1))?1.9:(r.armK&&r.armK[k.slice(-1)])??1;   // 手臂有拆層才大幅揮動；json 的 armK 讓拿武器的手擺小一點，武器才不會被拉彎
    for(const k in fx){
      if(k==='sx'||k==='sy') p[k]=(p[k]??1)*(1-w)+fx[k]*w;
      else p[k]=(p[k]||0)*(1-w*.7)+fx[k]*(k.startsWith('arm')?armK(k):1); }
  }
  // 裙擺／衣襬慣性：跟著身體左右速度反向擺
  const x=p.x||0, vx=(x-a.px)/Math.max(dt,1e-3); a.px=x;
  a.skv+=(-vx*.9-a.sk*60)*dt; a.skv*=Math.exp(-dt*7); a.sk+=a.skv*dt;
  p.skirt=(p.skirt||0)+a.sk+Math.sin(t*1.3)*.012;

  // 套到骨頭
  for(const n in B){ const b=B[n]; if(n==='root') continue; b.rotation.z=b.userData.rest+(p[n]||0); }
  if(!blob){ const s=1+(p.chest||0); B.chest.scale.set(1+(p.chest||0)*.5,s,1); }
  const m=r.mesh;
  m.position.set(x,p.y||0,0);
  m.rotation.z=p.fall||0;
  m.scale.set(p.sx??1,p.sy??1,1);
  r.uni.uFlash.value=Math.max(0,p.flash||0);
  r.uni.uDark.value=p.dark||0;
  r.uni.uGlow.value=Math.max(a.hl||0,p.glow||0);
}

;
'use strict';
// ====================== 3D 舞台 ======================
// 標題、編隊、戰鬥共用一個 three.js 場景。角色是骨架角色（rig.js＋anim.js），站在地上的陣型位置；
// 頭上的血條等 HUD 由 hud.js 依投影座標貼上去。THREE 沒載入時 T3.failed=true，畫面退回純 DOM。
const T3={on:false,actors:new Map(),fx:[],hooks:[],shake:0,zoom:0,t:0,mode:'title'};
const CAMS={
  title: {pos:[0,1.9,8.4], look:[0,1.75,0], fov:38},
  select:{pos:[0,1.5,6.6], look:[0,1.35,0], fov:34},
  battle:{pos:[0,2.3,11.2], look:[0,1.45,0], fov:40},
};
// 近戰角色：攻擊時衝到敵人面前揮擊；其他角色原地施放
const MELEE=new Set(['arthur','cain','marugu','marin','lody','tephe','sos','pearl','mors','limobai','knight','boss','slime','abyss']);

function threeInit(){
  if(T3.on||T3.failed) return;
  if(typeof THREE==='undefined'){ T3.failed=true; document.body.classList.add('no3d'); return; }
  const host=$('world');
  let renderer;
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<600;
  // 手機螢幕像素很密，解析度拉高就不需要反鋸齒，省下來的效能拿去換清晰度
  try{ renderer=new THREE.WebGLRenderer({antialias:!(mobile&&devicePixelRatio>=2),alpha:false,powerPreference:'high-performance'}); }
  catch(e){ T3.failed=true; document.body.classList.add('no3d'); return; }
  renderer.setPixelRatio(Math.min(mobile?2:1.75,devicePixelRatio||1));
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.debug.checkShaderErrors=/^(localhost|127\.)/.test(location.hostname);   // 檢查錯誤會讓畫面停下來等編譯，只在開發時開
  const cv=renderer.domElement; cv.id='stage3d'; host.prepend(cv);

  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#0b1738');
  scene.fog=new THREE.FogExp2('#16284e',.031);
  const cam=new THREE.PerspectiveCamera(40,1,.1,200);
  scene.add(new THREE.HemisphereLight('#8d84c9','#1b1320',.75));
  const moonLight=new THREE.DirectionalLight('#cdd6ff',.55); moonLight.position.set(-6,10,-8); scene.add(moonLight);
  const allyLight=new THREE.PointLight('#f5d99a',1.1,12,2); allyLight.position.set(-4,2.2,2.5); scene.add(allyLight);
  const foeLight=new THREE.PointLight('#c026d3',1.0,12,2); foeLight.position.set(4,2.2,2.5); scene.add(foeLight);

  const floorTex=new THREE.CanvasTexture(drawRuneFloor()); floorTex.encoding=THREE.sRGBEncoding; floorTex.anisotropy=4;
  const floor=new THREE.Mesh(new THREE.CircleGeometry(22,96),new THREE.MeshStandardMaterial({map:floorTex,roughness:.92,metalness:.05}));
  floor.rotation.x=-Math.PI/2; scene.add(floor);
  const glyph=new THREE.Mesh(new THREE.PlaneGeometry(13,13),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(drawGlyphRing()),transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));
  glyph.rotation.x=-Math.PI/2; glyph.position.y=.02; scene.add(glyph);

  const moon=new THREE.Mesh(new THREE.CircleGeometry(2.2,48),new THREE.MeshBasicMaterial({color:'#f3ead8',fog:false}));
  moon.position.set(-19,10,-32); scene.add(moon); const scenery=[floor,moon];
  const glowTex=new THREE.CanvasTexture(drawGlow('#ffe9b0'));
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(drawGlow('#c9b8ff')),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:.7}));
  halo.scale.set(14,14,1); halo.position.copy(moon.position); scene.add(halo); scenery.push(halo);
  const stoneMat=new THREE.MeshStandardMaterial({color:'#3b3448',roughness:1});
  for(let i=0;i<14;i++){
    const a=Math.PI*(1.04+i/13*.92), r=13+Math.random()*4, h=2.5+Math.random()*5;
    const p=new THREE.Mesh(new THREE.CylinderGeometry(.35+Math.random()*.25,.55,h,7),stoneMat);
    p.position.set(Math.cos(a)*r,h/2-.2,Math.sin(a)*r-4); p.rotation.z=(Math.random()-.5)*.12; scene.add(p); scenery.push(p);
    if(Math.random()<.5){ const cap=new THREE.Mesh(new THREE.BoxGeometry(1.4,.3,1.4),stoneMat); cap.position.set(p.position.x,h-.1,p.position.z); scene.add(cap); scenery.push(cap); }
  }
  const hillMat=new THREE.MeshBasicMaterial({color:'#1d1729'});
  for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.ConeGeometry(6+Math.random()*6,6+Math.random()*7,5),hillMat);
    m.position.set(-36+i*12,1,-40-Math.random()*8); scene.add(m); scenery.push(m); }
  const N=mobile?160:380, pos=new Float32Array(N*3), seed=new Float32Array(N);
  for(let i=0;i<N;i++){ pos[i*3]=(Math.random()-.5)*26; pos[i*3+1]=Math.random()*7; pos[i*3+2]=(Math.random()-.5)*16-2; seed[i]=Math.random()*10; }
  const mg=new THREE.BufferGeometry(); mg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const motes=new THREE.Points(mg,new THREE.PointsMaterial({size:.09,map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:'#f5d99a'}));
  scene.add(motes);

  Object.assign(T3,{on:true,renderer,scene,scenery,cam,floor,glyph,motes,seed,mobile,glowTex,ringTex:new THREE.CanvasTexture(drawRing()),
    allyLight,foeLight,camPos:new THREE.Vector3(...CAMS.title.pos),camLook:new THREE.Vector3(...CAMS.title.look),fov:CAMS.title.fov});
  const resize=()=>{ const w=innerWidth, h=innerHeight; renderer.setSize(w,h,false); cv.style.width=w+'px'; cv.style.height=h+'px';
    cam.aspect=w/Math.max(1,h); cam.updateProjectionMatrix(); bgFit(); };
  resize(); addEventListener('resize',resize); T3.resize=resize;
  let last=performance.now();
  // 手機真的跑不動才降低 3D 解析度：2 → 1.75 → 1.5（再低人物就糊了），順了會升回去
  // 看每 90 格的中位數，偶爾一次卡頓不算；角色還在載入、不在戰鬥時也不算
  const PR=[2,1.75,1.5].map(v=>Math.min(v,devicePixelRatio||1)), ms=[]; let lv=0, slow=0, fast=0, ups=0;
  const setLv=n=>{ lv=n; slow=fast=0; renderer.setPixelRatio(PR[lv]); resize(); };
  const autoRes=d=>{ if(d>250||T3.mode!=='battle'||[...T3.actors.values()].some(a=>!a.rig&&!a.failed)){ ms.length=0; return; }
    ms.push(d); if(ms.length<90) return; const mid=ms.sort((a,b)=>a-b)[45]; ms.length=0;
    slow=mid>26?slow+1:0; fast=mid<18?fast+1:0;
    if(slow>=3&&lv<PR.length-1) setLv(lv+1); else if(fast>=8&&lv>0&&ups<2){ ups++; setLv(lv-1); } };
  const loop=now=>{ requestAnimationFrame(loop); if(document.hidden||T3.mode==='title'||!CAMS[T3.mode]) return;
    if(mobile&&now-last<10) return;   // 120Hz 螢幕也只畫 60 格，省電、不發燙
    if(mobile) autoRes(now-last);
    const dt=Math.min(.05,(now-last)/1000); last=now; threeFrame(dt); };
  requestAnimationFrame(loop);
}

// ---------- 場景背景圖 assets/bg/<key>.webp ----------
// 圖的地平線在 60% 高度；放大後往上推，讓地平線落在畫面 BG_Y 處，角色才會踩在圖的地面上
const BG_Y=.44, BG_H=1.4;
function stageBg(key){
  if(!T3.on||T3.bg===key) return; T3.bg=key;
  new THREE.TextureLoader().load(`assets/bg/${key}.webp`,tex=>{ if(T3.bg!==key) return;
    tex.encoding=THREE.sRGBEncoding; tex.minFilter=THREE.LinearFilter; tex.generateMipmaps=false;
    const old=T3.bgTex; T3.bgTex=tex; T3.scene.background=tex; T3.scenery.forEach(o=>o.visible=false); bgFit(); if(old) old.dispose(); },undefined,()=>{});   // 沒有圖就維持原本的 3D 場景
}
function bgFit(){
  const t=T3.bgTex; if(!t) return;
  const view=innerWidth/Math.max(1,innerHeight), art=t.image.width/t.image.height, h=Math.max(BG_H,view/art);
  t.repeat.set(Math.min(1,view/(art*h)),1/h); t.offset.x=(1-t.repeat.x)/2;
  t.offset.y=T3.bgOff=Math.max(0,Math.min(1-t.repeat.y,1-(.6-BG_Y/h)-t.repeat.y));
}

// 3022 的戰場：琥珀天空、碎裂的黑太陽和海面，由 title22.js 畫，當成場景背景
function stageSky22(){
  if(!T3.on) return; T3.bg='sky22'; const cv=Title22.backdrop(); if(!cv) return;
  if(!T3.sky22){ const t=T3.sky22=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; t.minFilter=t.magFilter=THREE.LinearFilter; t.generateMipmaps=false; }
  T3.sky22.needsUpdate=true; T3.bgTex=null; T3.scene.background=T3.sky22; T3.scenery.forEach(o=>o.visible=false); T3.glyph.visible=false; T3.scene.fog.color.set('#d9a640'); T3.scene.fog.density=.012; T3.motes.material.color.set('#fff4cf');
}

// ---------- 角色 ----------
// spec：{uid,key,unit,face(1 面右/-1 面左),x,z,scale}
function stageSetActors(specs){
  if(!T3.on) return;
  const want=new Set(specs.map(s=>s.uid));
  T3.actors.forEach((a,uid)=>{ if(!want.has(uid)) stageDrop(uid); });
  specs.forEach(s=>{
    let a=T3.actors.get(s.uid); const rk=typeof artKey==='function'?artKey(s.key):s.key;
    if(a&&(a.key!==s.key||a.rk!==rk)){ stageDrop(s.uid); a=null; }
    if(!a){
      a={uid:s.uid,key:s.key,rk,group:new THREE.Group(),anim:null,home:new THREE.Vector3(),off:new THREE.Vector3(),dash:null,face:1,scale:2};
      const sh=new THREE.Mesh(new THREE.CircleGeometry(.5,32),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.38,depthWrite:false}));
      sh.rotation.x=-Math.PI/2; sh.position.y=.012; a.shadow=sh; T3.scene.add(sh);
      const ring=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:T3.ringTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
      ring.rotation.x=-Math.PI/2; ring.position.y=.03; a.ring=ring; T3.scene.add(ring);
      T3.scene.add(a.group); T3.actors.set(s.uid,a);
      rigLoad(s.key).then(rig=>{ if(T3.actors.get(s.uid)!==a) return; a.group.add(rig.mesh); a.anim=animActor(rig); a.rig=rig;
        if(a.pending){ animPlay(a.anim,a.pending.kind,a.pending.speed); a.pending=null; } if(a.wantDead) animPlay(a.anim,'death',50); })
        .catch(e=>{ console.warn('rig',s.key,e); a.failed=true; });
    }
    a.unit=s.unit; a.face=s.face; a.scale=s.scale; if(a.goal) a.goal.set(s.x,0,s.z); else{ a.goal=new THREE.Vector3(s.x,0,s.z); a.home.copy(a.goal); }
  });
}
function stageDrop(uid){ const a=T3.actors.get(uid); if(!a) return; [a.group,a.shadow,a.ring,a.extra].forEach(o=>o&&T3.scene.remove(o)); T3.actors.delete(uid);
  // 釋放顯示卡上的網格與骨頭資料（立繪貼圖由 rig.js 的 rigTrim 管）
  [a.shadow,a.ring].forEach(o=>{ o.geometry.dispose(); o.material.dispose(); });
  if(a.rig) a.rig.meshes.forEach(m=>{ m.geometry.dispose(); m.skeleton.dispose(); }); }
const uidOf=u=>u?(u.isAlly?'a-'+u.id:'e-'+u.uid):'';
const actorOf=u=>T3.actors.get(uidOf(u));

// 播放動作；melee 攻擊時衝到目標面前
function stagePlay(u,kind,tgt){
  const a=actorOf(u); if(!a) return;
  const sp=1/Math.max(.25,Math.min(1,(typeof state!=='undefined'&&state.speed)||1));
  if((kind==='attack'||ANIM[kind]&&ANIM[kind].dash)&&tgt&&MELEE.has(a.key)){ const b=actorOf(tgt);
    if(b){ const dx=b.home.x-a.home.x, dz=b.home.z-a.home.z, L=Math.hypot(dx,dz)||1, stop=.95*Math.max(1,b.scale/2);
      a.dash={to:new THREE.Vector3(dx-dx/L*stop,0,dz-dz/L*stop+.45),t:0,go:.18/sp,hold:.55/sp,back:.25/sp}; } }
  if(!a.anim){ a.pending={kind,speed:sp}; return; }
  animPlay(a.anim,kind,sp);
}
function stageDead(u,dead){ const a=actorOf(u); if(!a) return; a.wantDead=dead;
  if(a.anim){ if(dead&&!a.anim.dead) animPlay(a.anim,'death',1); if(!dead&&a.anim.dead) animReset(a.anim); } }

// 世界座標：角色某高度（0＝腳底，1＝頭頂）的點
function stagePoint(u,h=.55){
  const a=typeof u==='string'?T3.actors.get(u):actorOf(u); if(!a) return null;
  const top=a.rig?a.rig.headY:.85;
  return new THREE.Vector3(a.group.position.x,a.group.position.y+top*a.scale*h,a.group.position.z);
}
// 前手（面向敵人那隻手）的世界座標：遠程彈體、施法光芒從這裡發出；沒有骨架時退回胸口高度
function stageHand(u){
  const a=typeof u==='string'?T3.actors.get(u):actorOf(u); if(!a) return null;
  const b=a.rig&&a.rig.bones&&(a.rig.bones.handL||a.rig.bones.armLL);
  if(!b) return stagePoint(u,.62);
  a.group.updateMatrixWorld(true); return b.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,0,.05));
}
// 螢幕座標（相對於視窗）
function stageScreen(v){
  if(!v) return null; const p=v.clone().project(T3.cam);
  return {x:(p.x+1)/2*innerWidth, y:(1-p.y)/2*innerHeight, z:p.z};
}
// 舊介面相容：skillfx.js 用 threeFloorAt(元素) 找腳下位置
function threeFloorAt(el,lift=0){
  const uid=el&&(el.dataset&&el.dataset.uid||el.closest&&el.closest('[data-uid]')&&el.closest('[data-uid]').dataset.uid); if(!uid) return null;
  const a=T3.actors.get(uid); if(!a) return null;
  return new THREE.Vector3(a.group.position.x,lift,a.group.position.z);
}

function stageCam(mode){ T3.mode=mode; }

function threeFrame(dt){
  const S=T3; S.t+=dt;
  if(S.mode==='battle'&&S.bg==='sky22'&&(S.skyN=(S.skyN||0)+1)%2===0) stageSky22();
  // 鏡頭平滑移到目前模式的位置
  const C=CAMS[S.mode]||CAMS.battle, k=1-Math.exp(-dt*3);
  // focus＝專屬大招暫時移動鏡頭（charfx.js）
  let f=S.mode==='battle'&&S.focus; if(f&&(f.t-=dt)<=0) f=S.focus=null;
  const fx=f?f.x:0, fy=f?f.y:0, fz=f?f.z:0;
  S.camPos.lerp(new THREE.Vector3(C.pos[0]+fx,C.pos[1]+fy,C.pos[2]+fz),k); S.camLook.lerp(new THREE.Vector3(C.look[0]+fx,C.look[1]+fy,C.look[2]),k); S.fov+=(C.fov-S.fov)*k;
  const aspect=innerWidth/Math.max(1,innerHeight), rad=Math.PI/180,
    // 直拿手機：戰鬥時依寬度反推視角，讓兩邊角色都進得了畫面
    fov=S.mode==='battle'&&aspect<1?Math.min(95,2*Math.atan(Math.tan(S.fov*rad/2)*1.38/aspect)/rad):S.fov*(aspect<1.2?1.35:1);
  // S.view＝手機戰鬥的取景：zoom 拉近、y 把整個畫面往上推幾個像素（js/ui/battle-touch.js 決定數值）
  const V=S.mode==='battle'&&S.view; if(V){ V.zoom+=(V.tz-V.zoom)*k; V.y+=(V.ty-V.y)*k; }
  const fv=V?2*Math.atan(Math.tan(fov*rad/2)*V.zoom)/rad:fov, vy=V?Math.round(V.y):0;
  if(Math.abs(S.cam.fov-fv)>.01||vy!==(S.viewY||0)||S.viewH!==innerHeight){ S.cam.fov=fv; S.viewY=vy; S.viewH=innerHeight;
    if(vy) S.cam.setViewOffset(innerWidth,innerHeight,0,vy,innerWidth,innerHeight); else S.cam.clearViewOffset();
    S.cam.updateProjectionMatrix(); if(S.bgTex) S.bgTex.offset.y=S.bgOff-vy/innerHeight*S.bgTex.repeat.y; }
  S.shake=Math.max(0,S.shake-dt*2.2); S.zoom=Math.max(0,S.zoom-dt*.9);
  const sh=S.shake*S.shake*.35;
  S.cam.position.set(S.camPos.x+Math.sin(S.t*.23)*.25+(Math.random()-.5)*sh, S.camPos.y+Math.sin(S.t*.31)*.08+(Math.random()-.5)*sh, S.camPos.z-S.zoom*2);
  S.cam.lookAt(S.camLook);
  S.glyph.rotation.z+=dt*.05;
  const p=S.motes.geometry.attributes.position;
  for(let i=0;i<p.count;i++){ let y=p.array[i*3+1]+dt*(.12+.1*Math.sin(S.seed[i])); if(y>7) y=0; p.array[i*3+1]=y; p.array[i*3]+=Math.sin(S.t*.6+S.seed[i])*dt*.08; }
  p.needsUpdate=true;
  // 角色
  S.actors.forEach(a=>{
    if(a.goal) a.home.lerp(a.goal,1-Math.exp(-dt*9));   // 位移時滑到新站位
    if(a.dash){ const d=a.dash; d.t+=dt; const T=d.go+d.hold+d.back;
      const f=d.t<d.go?d.t/d.go:d.t<d.go+d.hold?1:Math.max(0,1-(d.t-d.go-d.hold)/d.back);
      a.off.copy(d.to).multiplyScalar(f<1?f*f*(3-2*f):1); if(d.t>=T){ a.dash=null; a.off.set(0,0,0); } }
    a.group.position.set(a.home.x+a.off.x,a.lift||0,a.home.z+a.off.z);   // lift＝飄在空中的高度（專屬演出）
    a.group.scale.set(a.scale*a.face,a.scale,a.scale);
    if(a.anim){
      const stop=Math.min(a.hitPause||0,dt);
      a.hitPause=Math.max(0,(a.hitPause||0)-stop);
      animUpdate(a.anim,dt-stop);
    }
    // 前後順序：越靠近鏡頭越後畫；同一角色內 身體＜手臂
    if(a.rig){ const base=Math.round((a.group.position.z+6)*100)*4; a.rig.meshes.forEach(m=>m.renderOrder=base+(m.userData.layer||0)); }
    const dead=a.anim&&a.anim.dead, w=(a.rig?a.rig.aspect:.5)*a.scale*.55*(1-Math.min(.45,(a.lift||0)*.4));
    a.shadow.position.set(a.group.position.x,.012,a.group.position.z); a.shadow.scale.set(w,w*.32,1); a.shadow.material.opacity=dead?.15:.38;
    const u=a.unit, acting=u&&typeof state!=='undefined'&&state.acting===u, tgt=u&&!u.isAlly&&typeof curTarget==='function'&&S.mode==='battle'&&state.phase==='plan'&&curTarget()===u;
    const mark=S.mode==='battle'&&typeof B22!=='undefined'?B22.marks.get(a.uid)||0:0; a.ring.visible=!dead&&(S.mode==='battle'?mark>0:acting||tgt); if(a.ring.material.blending!==THREE.NormalBlending){ a.ring.material.blending=THREE.NormalBlending; a.ring.material.needsUpdate=true; }
    a.ring.position.set(a.group.position.x,.03,a.group.position.z);
    const rs=w*1.9*(acting?1.2+Math.sin(S.t*8)*.05:1); a.ring.scale.set(rs,rs*.4,1);
    a.ring.material.color.set(mark?(mark===2?'#e27a26':'#fff4cf'):tgt?'#ff5a4d':acting?(u.isAlly?CHARS[u.id].color:'#ff9b9b'):u&&!u.isAlly?'#a3306a':'#d9b46a');
    a.ring.material.opacity=mark?1:acting?1:tgt?.85+Math.sin(S.t*6)*.15:.35;
    if(a.anim) a.anim.hl=acting?.55+Math.sin(S.t*7)*.25:0;
    if(a.rig) a.rig.uni.uGlowCol.value.set(u&&u.isAlly?CHARS[u.id].color:'#ff6b6b');
  });
  // 特效
  const fxs=S.fx; S.fx=[];   // 特效的 step 裡可能再新增特效，先換新清單才不會漏掉
  const keep=fxs.filter(f=>{ f.t+=dt; f.obj.renderOrder=f.order??1e5; const kk=f.t/f.life; if(kk>=1){ S.scene.remove(f.obj); f.obj.traverse(o=>o.geometry&&!o.isSprite&&o.geometry.dispose()); return false; } f.step(kk,dt); return true; }); S.fx=keep.concat(S.fx);
  S.hooks.forEach(f=>f(dt));
  S.renderer.render(S.scene,S.cam);
}

// ---------- 程式繪製貼圖 ----------
function drawRuneFloor(){
  const c=document.createElement('canvas'); c.width=c.height=1024; const g=c.getContext('2d');
  const grd=g.createRadialGradient(512,512,40,512,512,512); grd.addColorStop(0,'#3a3046'); grd.addColorStop(.55,'#272030'); grd.addColorStop(1,'#141019');
  g.fillStyle=grd; g.fillRect(0,0,1024,1024);
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=2;
  for(let r=80;r<520;r+=70){ g.beginPath(); g.arc(512,512,r,0,Math.PI*2); g.stroke();
    const n=Math.round(r/14); for(let i=0;i<n;i++){ const a=i/n*Math.PI*2+(r%140?0:.2); g.beginPath(); g.moveTo(512+Math.cos(a)*r,512+Math.sin(a)*r); g.lineTo(512+Math.cos(a)*(r+70),512+Math.sin(a)*(r+70)); g.stroke(); } }
  for(let i=0;i<2600;i++){ g.fillStyle=`rgba(${Math.random()<.5?255:0},${Math.random()<.5?240:0},220,${Math.random()*.05})`; g.fillRect(Math.random()*1024,Math.random()*1024,2+Math.random()*5,2+Math.random()*5); }
  return c;
}
function drawGlyphRing(){
  const c=document.createElement('canvas'); c.width=c.height=1024; const g=c.getContext('2d'); g.translate(512,512);
  g.strokeStyle='rgba(245,217,154,.85)'; g.shadowColor='#f5d99a'; g.shadowBlur=14;
  [470,440,300,280].forEach((r,i)=>{ g.lineWidth=i%2?2:4; g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.stroke(); });
  g.font='34px serif'; g.fillStyle='rgba(245,217,154,.9)'; const runes='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for(let i=0;i<24;i++){ g.save(); g.rotate(i/24*Math.PI*2); g.fillText(runes[i],-10,-448); g.restore(); }
  g.lineWidth=2; g.beginPath(); for(let i=0;i<=6;i++){ const a=i/6*Math.PI*2*2; g.lineTo(Math.cos(a)*280,Math.sin(a)*280); } g.stroke();
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; g.beginPath(); g.arc(Math.cos(a)*370,Math.sin(a)*370,26,0,Math.PI*2); g.stroke(); }
  return c;
}
function drawGlow(col){
  const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d');
  const grd=g.createRadialGradient(32,32,0,32,32,32); grd.addColorStop(0,'#fff'); grd.addColorStop(.25,col); grd.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grd; g.fillRect(0,0,64,64); return c;
}
function drawRing(){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d');
  const grd=g.createRadialGradient(128,128,40,128,128,128); grd.addColorStop(0,'rgba(255,255,255,0)'); grd.addColorStop(.62,'rgba(255,255,255,.35)');
  grd.addColorStop(.8,'rgba(255,255,255,1)'); grd.addColorStop(.86,'rgba(255,255,255,.4)'); grd.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grd; g.fillRect(0,0,256,256); return c;
}

;
'use strict';
// ====================== 戰鬥演出（動作＋3D 特效） ======================
// 遊戲邏輯會呼叫：fxBeam（攻擊／受擊）、anim（施放動作）、vfxCast、vfxCutin（大招）、vfxDeath（倒地），
// 以及 heal／giveShield／addBuff（這裡包一層加特效，不改原本行為）。
const ELEM_COL={
  火:['#ff5a1f','#ffb347','#fff1c1'], 水:['#1e9bff','#8be0ff','#ffffff'], 木:['#22c55e','#bef264','#f7fee7'],
  土:['#c97a1e','#fcd34d','#fff7d6'], 光:['#facc15','#fff59d','#ffffff'], 暗:['#8b5cf6','#e879f9','#fbe9ff'],
};
const FOE_COL=['#ff2d3d','#ff9b9b','#ffffff'];
const vfxOn=()=>T3.on&&!(typeof state!=='undefined'&&state.speed<.2);
const timeScale=()=>1/Math.max(.25,Math.min(1,(typeof state!=='undefined'&&state.speed)||1));
const vfxLater=(ms,fn)=>setTimeout(fn,ms/timeScale());
function colorsOf(u){
  if(!u) return FOE_COL;
  if(u.isGlow) return ELEM_COL.光;
  if(u.isAlly&&CHARS[u.id]) return ELEM_COL[CHARS[u.id].elem]||[CHARS[u.id].color,'#ffffff','#ffffff'];
  return FOE_COL;
}
const isMelee=u=>u&&MELEE.has(u.isAlly?u.id:u.key);

// ---------- 3D 小工具 ----------
function fxSparks(pt,color,n=18,spd=1){
  if(!T3.on||!pt) return; n=T3.mobile?Math.ceil(n*.5):n;
  const pos=new Float32Array(n*3), vel=[];
  for(let i=0;i<n;i++){ pos.set([pt.x,pt.y,pt.z],i*3); const a=Math.random()*Math.PI*2, u=Math.random()*1.6-.3;
    vel.push(new THREE.Vector3(Math.cos(a)*(1.5+Math.random()*2.5)*spd,(2+u*2.5)*spd,Math.sin(a)*(1.5+Math.random()*2.5)*spd)); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:.24,color,map:T3.glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  T3.scene.add(pts);
  T3.fx.push({obj:pts,t:0,life:.75,step(k,dt){ const a=g.attributes.position.array;
    for(let i=0;i<n;i++){ vel[i].y-=9*dt; a[i*3]+=vel[i].x*dt; a[i*3+1]=Math.max(.05,a[i*3+1]+vel[i].y*dt); a[i*3+2]+=vel[i].z*dt; }
    g.attributes.position.needsUpdate=true; pts.material.opacity=1-k; }});
}
function fxRing(pt,color,R=3,life=.6,y=.06){
  if(!T3.on||!pt) return;
  const m=new THREE.Mesh(new THREE.RingGeometry(.4,.6,64),new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2; m.position.set(pt.x,y,pt.z); T3.scene.add(m);
  T3.fx.push({obj:m,t:0,life,step(k){ const s=.3+k*R; m.scale.set(s,s,s); m.material.opacity=(1-k)*.9; }});
}
function fxPillar(pt,color,h=9,life=1){
  if(!T3.on||!pt) return;
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.55,.9,h,24,1,true),new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  c.position.set(pt.x,h/2,pt.z); T3.scene.add(c);
  T3.fx.push({obj:c,t:0,life,step(k){ c.scale.set(1+k*.8,1,1+k*.8); c.material.opacity=Math.sin(k*Math.PI)*.55; }});
}
// 斬擊弧：一片沿弧線展開的發光帶
function fxSlash(pt,color,face=1,big=1){
  if(!T3.on||!pt) return;
  const seg=24, g=new THREE.BufferGeometry(), pos=new Float32Array((seg+1)*2*3), idx=[];
  for(let i=0;i<seg;i++){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.position.copy(pt); m.position.z+=.3; m.rotation.z=(Math.random()-.5)*.8; m.scale.set(face*big,big,1); T3.scene.add(m);
  T3.fx.push({obj:m,t:0,life:.32,step(k){
    const sweep=Math.min(1,k*2.2), a0=2.3, a1=a0-sweep*3.4, R=1.05;
    for(let i=0;i<=seg;i++){ const t=i/seg, a=a0+(a1-a0)*t, w=Math.sin(t*Math.PI)*.16*(1-k*.6);
      pos.set([Math.cos(a)*(R-w),Math.sin(a)*(R-w),0, Math.cos(a)*(R+w),Math.sin(a)*(R+w),0],i*6); }
    g.attributes.position.needsUpdate=true; m.material.opacity=k<.5?1:(1-k)*2; }});
}
// 飛行彈：從 a 飛到 b，命中時呼叫 onHit
function fxBolt(a,b,color,onHit,size=.35){
  if(!T3.on||!a||!b){ onHit&&onHit(); return; }
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
  s.scale.set(size*2.2,size*2.2,1); T3.scene.add(s);
  const tail=[]; for(let i=0;i<6;i++){ const t=new THREE.Sprite(s.material.clone()); t.scale.set(size*(1.6-i*.2),size*(1.6-i*.2),1); t.material.opacity=.5-i*.07; T3.scene.add(t); tail.push(t); }
  const life=.28/timeScale(), mid=a.clone().lerp(b,.5); mid.y+=.6;
  const hist=[];
  T3.fx.push({obj:s,t:0,life,step(k){ const u=1-k, p=new THREE.Vector3(u*u*a.x+2*u*k*mid.x+k*k*b.x,u*u*a.y+2*u*k*mid.y+k*k*b.y,u*u*a.z+2*u*k*mid.z+k*k*b.z);
    s.position.copy(p); hist.unshift(p); tail.forEach((t,i)=>t.position.copy(hist[Math.min(hist.length-1,i+1)])); if(k>.97&&!this.done){ this.done=1; } }});
  setTimeout(()=>{ tail.forEach(t=>T3.scene.remove(t)); onHit&&onHit(); },life*1000);
}

// ---------- 攻擊（core.js 的 dealDamage → fxBeam） ----------
function fxBeam(src,tgt,opt={}){ fxCount++; requestAnimationFrame(()=>vfxAttack(src,tgt,opt)); }
const atkLast=new Map();
function vfxAttack(src,tgt,opt={}){
  if(!tgt) return;
  const cols=colorsOf(src), crit=!!opt.crit, on=vfxOn();
  const hitPt=()=>stagePoint(tgt,.55);
  const hurt=()=>{ if(tgt.alive!==false||tgt.hp>0) stagePlay(tgt,crit||opt.ult?'crit':'hurt'); };
  if(opt.dot){ if(on) fxSparks(stagePoint(tgt,.4),(ELEM_COL[src&&src.isAlly&&CHARS[src.id]?CHARS[src.id].elem:'火']||FOE_COL)[0],8,.6); return; }
  // 同一對攻擊者→目標短時間內只演一次動作（多段傷害不會一直重播）
  const key=uidOf(src)+'>'+uidOf(tgt), now=performance.now(), fresh=now-(atkLast.get(key)||0)>350; atkLast.set(key,now);
  const melee=src&&!opt.extra&&!opt.chase&&isMelee(src)&&opt.type!=='magic';
  if(src&&!src.isGlow&&fresh&&!opt.extra) stagePlay(src,opt.quake?'cast':melee?'attack':'shoot',tgt);
  const impact=(s)=>{ hurt(); if(!on) return; const p=hitPt(); fxSparks(p,cols[0],crit?26:opt.ult?32:16); if(crit||opt.ult) threeShake(opt.ult?.45:.22);
    if(opt.ult) fxRing(new THREE.Vector3(p.x,0,p.z),cols[1],3.2,.6); };
  if(opt.extra){ if(on){ const p=hitPt(); fxBolt(p.clone().add(new THREE.Vector3((Math.random()-.5)*2,4,0)),p,'#facc15',()=>impact(.7),.25); } else hurt(); return; }
  // 基礎石的範圍反擊：不衝過去，直接從目標腳下的地面炸開
  if(opt.quake){ vfxLater(fresh?280:60,()=>{ if(on){ const g=stagePoint(tgt,0); if(opt.ult) fxPillar(g,cols[0],7,.7); fxRing(g,cols[1],opt.ult?4:2.6,.7); threeShake(.3); } impact(1); }); return; }
  if(melee){ vfxLater(fresh?300:40,()=>{ if(on){ const a=actorOf(src); fxSlash(hitPt(),cols[1],a?a.face:1,opt.ult?1.5:1); } vfxLater(40,()=>impact(1)); }); return; }
  // 等出手動作把手推出去（shoot 約 40%）再從手上發射
  vfxLater(fresh?220:30,()=>{ const a0=src&&!src.isGlow?stageHand(src):null; if(on&&a0) fxBolt(a0,hitPt(),cols[0],()=>impact(1),opt.ult?.5:.32); else impact(1); });
}

function vfxCast(u){ stagePlay(u,'cast');
  // 雙手舉到最高點時，手上聚光
  if(vfxOn()) vfxLater(260,()=>{ const p=stageHand(u); if(p){ const c=colorsOf(u); fxSparks(p,c[0],12,.45); fxRing(new THREE.Vector3(p.x,0,p.z),c[1],1.3,.5); } }); }
function vfxDeath(u){ vfxLater(200,()=>{ stageDead(u,true); if(vfxOn()){ const p=stagePoint(u,.5); fxSparks(p,u.isAlly?colorsOf(u)[0]:'#9ca3af',30,.8); } }); }
function vfxHeal(u){ if(!vfxOn()) return; const p=stagePoint(u,.2); fxSparks(p,'#86efac',14,.7); fxRing(new THREE.Vector3(p.x,0,p.z),'#86efac',1.6,.6); }
function vfxShield(u){ if(!vfxOn()) return; const p=stagePoint(u,.5); fxRing(new THREE.Vector3(p.x,0,p.z),'#7dd3fc',2,.7); fxSparks(p,'#7dd3fc',10,.5); }
const auraLast=new Map();
function vfxAura(u,good){ if(!vfxOn()) return; const key=uidOf(u), now=performance.now(); if(now-(auraLast.get(key)||0)<350) return; auraLast.set(key,now);
  const p=stagePoint(u,0); fxRing(p,good?'#facc15':'#7c3aed',1.4,.6); fxSparks(stagePoint(u,.3),good?'#fde68a':'#c084fc',10,.6); }

// 大招：切入演出＋施法動作＋光柱
function vfxCutin(c,skill){
  stagePlay(c,'cast');
  if(!vfxOn()) return; const d=CHARS[c.id]; Juice.cut(c,skill); fxCount++;
  if(CHARFX[c.id]?.stageOnly) return;
  if(CHARFX[c.id]) return;   // 有專屬大招演出（charfx.js）
  vfxLater(350,()=>{ const p=stagePoint(c,0); T3.zoom=1; threeShake(.5); fxRing(p,d.color,8,1.1); fxPillar(p,d.color); fxSparks(stagePoint(c,.4),d.color,40); });
}
function threeShake(n){ if(T3.on) T3.shake=Math.min(1.4,T3.shake+n); }

// 遊戲邏輯呼叫的 anim(u,'lunge'|'cast'|'ultcast')：lunge 交給 fxBeam 依目標演出，這裡只處理施法
function anim(u,kind){ if(kind==='cast'||kind==='ultcast') stagePlay(u,'cast'); }

(function(){
  const _heal=heal; heal=function(src,tgt,amt){ const h=tgt&&tgt.hp; const r=_heal(src,tgt,amt); if(tgt&&tgt.hp>h) requestAnimationFrame(()=>vfxHeal(tgt)); return r; };
  const _sh=giveShield; giveShield=function(t,amt){ const s=t&&t.shield; const r=_sh(t,amt); if(t&&t.shield>s) requestAnimationFrame(()=>vfxShield(t)); return r; };
  const _ab=addBuff; addBuff=function(u,b){ const r=_ab(u,b); if(u&&b&&(u.isAlly?b.good:!b.good)) requestAnimationFrame(()=>vfxAura(u,!!b.good)); return r; };
})();

;
'use strict';
// ====================== 3D 技能特效（依屬性） ======================
// 火：火焰往上竄＋焦痕　水：冰刺從地面刺出＋水花　木：藤蔓螺旋＋葉片　土：岩刺隆起
// 光：天降光柱＋光屑　暗：黑洞漩渦＋暗煙　敵人：紅色爪痕衝擊
// 施放技能時腳下浮出屬性魔法陣；大招放大版。
const SFX={};
function sfxInit(){
  if(SFX.ok||!T3.on) return;
  SFX.soft=new THREE.CanvasTexture(drawGlow('#ffffff'));
  SFX.leaf=new THREE.CanvasTexture(sfxDraw(g=>{ g.fillStyle='#fff'; g.beginPath(); g.ellipse(32,32,12,26,.6,0,Math.PI*2); g.fill(); }));
  SFX.smoke=new THREE.CanvasTexture(sfxDraw(g=>{ for(let i=0;i<6;i++){ const r=g.createRadialGradient(20+Math.random()*24,20+Math.random()*24,0,32,32,30); r.addColorStop(0,'rgba(255,255,255,.5)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=r; g.fillRect(0,0,64,64); } }));
  SFX.circle={};
  SFX.ok=true;
}
function sfxDraw(fn){ const c=document.createElement('canvas'); c.width=c.height=64; fn(c.getContext('2d')); return c; }
function sfxCircleTex(col){
  if(SFX.circle[col]) return SFX.circle[col];
  const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d'); g.translate(256,256);
  g.strokeStyle=col; g.fillStyle=col; g.shadowColor=col; g.shadowBlur=18;
  [240,222,150,138].forEach((r,i)=>{ g.lineWidth=i%2?3:6; g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.stroke(); });
  for(let k=0;k<2;k++){ g.beginPath(); for(let i=0;i<=3;i++){ const a=i/3*Math.PI*2+k*Math.PI/3-Math.PI/2; g.lineTo(Math.cos(a)*222,Math.sin(a)*222); } g.lineWidth=3; g.stroke(); }
  g.font='bold 26px serif'; const rs='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ';
  for(let i=0;i<16;i++){ g.save(); g.rotate(i/16*Math.PI*2); g.fillText(rs[i],-9,-176); g.restore(); }
  return SFX.circle[col]=new THREE.CanvasTexture(c);
}
const sfxAdd=(obj,life,step)=>{ T3.scene.add(obj); T3.fx.push({obj,t:0,life,step}); };
const sfxMat=(col,tex,op=1)=>new THREE.MeshBasicMaterial({color:col,map:tex||null,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});

// 通用粒子：spawn(i) 回傳 {p:[x,y,z], v:[vx,vy,vz]}
function sfxParticles(n,col,size,life,spawn,o={}){
  n=Math.max(1,Math.round(T3.mobile?n*.5:n));
  const pos=new Float32Array(n*3), vel=[];
  for(let i=0;i<n;i++){ const s=spawn(i); pos.set(s.p,i*3); vel.push(s.v); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  size*=1.7;
  const m=new THREE.PointsMaterial({size,color:col,map:o.tex||SFX.soft,transparent:true,depthWrite:false,blending:o.normal?THREE.NormalBlending:THREE.AdditiveBlending,sizeAttenuation:true});
  const pts=new THREE.Points(g,m);
  sfxAdd(pts,life,(k,dt)=>{ const a=g.attributes.position.array;
    for(let i=0;i<n;i++){ const v=vel[i]; v[1]-=(o.grav||0)*dt; if(o.drag){ v[0]*=1-o.drag*dt; v[1]*=1-o.drag*dt; v[2]*=1-o.drag*dt; }
      if(o.swirl){ const x=a[i*3]-o.swirl.x, z=a[i*3+2]-o.swirl.z; a[i*3]=o.swirl.x+x*Math.cos(o.swirl.w*dt)-z*Math.sin(o.swirl.w*dt); a[i*3+2]=o.swirl.z+x*Math.sin(o.swirl.w*dt)+z*Math.cos(o.swirl.w*dt); }
      a[i*3]+=v[0]*dt; a[i*3+1]=Math.max(.02,a[i*3+1]+v[1]*dt); a[i*3+2]+=v[2]*dt; }
    g.attributes.position.needsUpdate=true; m.opacity=k<.15?k/.15:(1-k)/(.85); m.size=size*(o.grow?1+k*o.grow:1); });
}
const rnd2=(a,b)=>a+Math.random()*(b-a);

function sfxElem(el,elem,big){
  if(!T3.on||!el) return; sfxInit();
  const pt=threeFloorAt(el.querySelector('.feet')||el); if(!pt) return;
  const S=big?1.7:1, cols=ELEM_COL[elem]||['#f5d99a','#fff1c1','#ffffff'], [c0,c1,c2]=cols, X=pt.x, Z=pt.z;
  switch(elem){
    case '火': {
      sfxParticles(70*S,c0,.7*S,1,()=>{ const a=Math.random()*6.28, r=Math.random()*.55*S; return {p:[X+Math.cos(a)*r,rnd2(.05,1.2),Z+Math.sin(a)*r*.6+.3],v:[rnd2(-.3,.3),rnd2(1.5,3.5)*S,rnd2(-.3,.3)]}; },{drag:1.2,grow:-.5});
      sfxParticles(30*S,'#ff2a00',1*S,.8,()=>({p:[X+rnd2(-.4,.4),rnd2(.1,.8),Z+.35],v:[rnd2(-.2,.2),rnd2(.8,2),0]}),{grow:-.7});
      sfxParticles(26*S,c1,.32*S,.7,()=>({p:[X+rnd2(-.3,.3),.2,Z],v:[rnd2(-1.5,1.5),rnd2(3,6)*S,rnd2(-1,1)]}),{grav:3});
      const scorch=new THREE.Mesh(new THREE.CircleGeometry(.9*S,32),sfxMat(c0,SFX.soft,.9)); scorch.rotation.x=-Math.PI/2; scorch.position.set(X,.04,Z);
      sfxAdd(scorch,.9,k=>{ scorch.scale.setScalar(.4+k*1.4); scorch.material.opacity=(1-k)*.9; });
      break; }
    case '水': {
      const n=big?9:6;
      for(let i=0;i<n;i++){ const a=i/n*6.28+Math.random()*.4, r=rnd2(.15,.7)*S, h=rnd2(1,2)*S;
        const sp=new THREE.Mesh(new THREE.ConeGeometry(.13*S,h,5),new THREE.MeshBasicMaterial({color:c1,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
        sp.position.set(X+Math.cos(a)*r,-h/2,Z+Math.sin(a)*r*.6); sp.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);
        sfxAdd(sp,.85,k=>{ const up=k<.2?k/.2:1; sp.position.y=-h/2+up*h*.95; sp.material.opacity=k>.6?(1-k)/.4*.9:.9; }); }
      sfxParticles(34*S,c2,.22*S,.8,()=>{ const a=Math.random()*6.28; return {p:[X,.2,Z],v:[Math.cos(a)*rnd2(1,3),rnd2(2,5),Math.sin(a)*rnd2(1,2)]}; },{grav:9});
      const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,48),sfxMat(c0)); ring.rotation.x=-Math.PI/2; ring.position.set(X,.05,Z);
      sfxAdd(ring,.7,k=>{ ring.scale.setScalar(1+k*2.5*S); ring.material.opacity=1-k; });
      break; }
    case '木': {
      sfxParticles(40*S,c0,.3*S,1.1,i=>{ const a=i*.5; return {p:[X+Math.cos(a)*.7*S,.05+i*.02,Z+Math.sin(a)*.45*S],v:[0,rnd2(1.2,2.4)*S,0]}; },{swirl:{x:X,z:Z,w:5}});
      sfxParticles(18*S,c1,.4*S,1.2,()=>({p:[X+rnd2(-.6,.6),rnd2(.5,2),Z+rnd2(-.3,.3)],v:[rnd2(-1,1),rnd2(-.2,.8),rnd2(-.5,.5)]}),{tex:SFX.leaf,grav:.6,normal:false});
      for(let i=0;i<3;i++){ const v=new THREE.Mesh(new THREE.TorusGeometry(.5*S-i*.1,.03,6,40,Math.PI*1.6),sfxMat(c0,null,.9)); v.rotation.x=-Math.PI/2; v.position.set(X,.1+i*.4,Z);
        sfxAdd(v,1,k=>{ v.rotation.z+=.15; v.position.y=.1+i*.4+k*.8; v.material.opacity=(1-k)*.9; }); }
      break; }
    case '土': {
      const n=big?8:5;
      for(let i=0;i<n;i++){ const a=i/n*6.28, r=rnd2(.2,.8)*S, h=rnd2(.7,1.5)*S;
        const rock=new THREE.Mesh(new THREE.ConeGeometry(.28*S,h,4),new THREE.MeshStandardMaterial({color:'#6b5a46',roughness:1,emissive:c0,emissiveIntensity:.25,flatShading:true}));
        rock.position.set(X+Math.cos(a)*r,-h/2,Z+Math.sin(a)*r*.6); rock.rotation.set(rnd2(-.3,.3),Math.random()*3,rnd2(-.3,.3));
        sfxAdd(rock,1,k=>{ const up=k<.15?k/.15:k>.75?1-(k-.75)/.25:1; rock.position.y=-h/2+up*h*.9; }); }
      sfxParticles(30*S,c1,.25*S,.8,()=>{ const a=Math.random()*6.28; return {p:[X,.1,Z],v:[Math.cos(a)*rnd2(1,2.5),rnd2(1.5,3.5),Math.sin(a)*rnd2(.6,1.5)]}; },{grav:8});
      sfxParticles(10*S,'#8a7a66',1.1*S,1,()=>({p:[X+rnd2(-.5,.5),.2,Z],v:[rnd2(-.4,.4),rnd2(.2,.6),0]}),{tex:SFX.smoke,normal:true,grow:1});
      threeShake(big?.4:.15);
      break; }
    case '光': {
      const col=new THREE.Mesh(new THREE.CylinderGeometry(.35*S,.5*S,10,20,1,true),sfxMat(c1,null,0)); col.position.set(X,5,Z);
      sfxAdd(col,.8,k=>{ col.material.opacity=Math.sin(k*Math.PI)*.75; col.scale.set(1-k*.5,1,1-k*.5); });
      const core=new THREE.Mesh(new THREE.CylinderGeometry(.12*S,.16*S,10,12,1,true),sfxMat(c2,null,0)); core.position.set(X,5,Z);
      sfxAdd(core,.6,k=>{ core.material.opacity=Math.sin(k*Math.PI); });
      sfxParticles(36*S,c0,.28*S,1,()=>({p:[X+rnd2(-.6,.6),rnd2(0,3),Z+rnd2(-.3,.3)],v:[rnd2(-.4,.4),rnd2(.5,1.5),rnd2(-.2,.2)]}),{});
      const ring=new THREE.Mesh(new THREE.RingGeometry(.3,.5,48),sfxMat(c1)); ring.rotation.x=-Math.PI/2; ring.position.set(X,.05,Z);
      sfxAdd(ring,.6,k=>{ ring.scale.setScalar(1+k*3*S); ring.material.opacity=1-k; });
      break; }
    case '暗': {
      const vtx=new THREE.Mesh(new THREE.RingGeometry(.15,1.1*S,48,1,0,Math.PI*1.7),sfxMat(c0,SFX.soft,.9)); vtx.rotation.x=-Math.PI/2; vtx.position.set(X,.06,Z);
      sfxAdd(vtx,1,k=>{ vtx.rotation.z-=.25; vtx.scale.setScalar(1.3-k*.9); vtx.material.opacity=Math.sin(k*Math.PI)*.9; });
      sfxParticles(44*S,c0,.35*S,1,()=>{ const a=Math.random()*6.28, r=rnd2(.8,1.4)*S; return {p:[X+Math.cos(a)*r,rnd2(.2,2.2),Z+Math.sin(a)*r*.6],v:[-Math.cos(a)*r*1.1,rnd2(-.6,.2),-Math.sin(a)*r*.7]}; },{swirl:{x:X,z:Z,w:-4}});
      sfxParticles(14*S,'#2a1640',1.2*S,1.1,()=>({p:[X+rnd2(-.5,.5),rnd2(.3,1.8),Z],v:[rnd2(-.3,.3),rnd2(-.2,.3),0]}),{tex:SFX.smoke,normal:true,grow:.8});
      break; }
    case 'foe': {
      for(let i=0;i<3;i++){ const s=new THREE.Mesh(new THREE.PlaneGeometry(.08,1.6),sfxMat('#ff2d3d',null,0)); s.position.set(X+(i-1)*.25,1.2,Z+.3); s.rotation.z=.7;
        sfxAdd(s,.4,k=>{ s.material.opacity=Math.sin(k*Math.PI); s.scale.y=.3+k*1.2; }); }
      sfxParticles(20,'#ff6b6b',.3,.5,()=>{ const a=Math.random()*6.28; return {p:[X,1,Z],v:[Math.cos(a)*3,Math.sin(a)*3,0]}; },{drag:3});
      break; }
    default: {
      sfxParticles(30*S,c0,.3*S,.8,()=>{ const a=Math.random()*6.28; return {p:[X,1,Z],v:[Math.cos(a)*rnd2(1,3),rnd2(-1,3),Math.sin(a)*rnd2(1,2)]}; },{grav:4});
    }
  }
  if(big){ T3.zoom=Math.max(T3.zoom,.6); threeShake(.35); }
}

// 施放技能：腳下浮出屬性魔法陣
function sfxCastCircle(el,elem,big){
  if(!T3.on||!el) return; sfxInit();
  const pt=threeFloorAt(el.querySelector('.feet')||el); if(!pt) return;
  const col=(ELEM_COL[elem]||['#f5d99a','#fff1c1'])[1];
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.4),new THREE.MeshBasicMaterial({map:sfxCircleTex(col),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.rotation.x=-Math.PI/2; m.position.set(pt.x,.05,pt.z);
  const S=big?1.6:1;
  sfxAdd(m,big?1.4:1,k=>{ m.rotation.z+=.04; const s=(k<.2?k/.2:1)*S; m.scale.set(s,s,s); m.material.opacity=k>.7?(1-k)/.3:1; });
  sfxParticles(24*S,col,.2,1,()=>{ const a=Math.random()*6.28, r=rnd2(.3,1.1)*S; return {p:[pt.x+Math.cos(a)*r,.05,pt.z+Math.sin(a)*r*.6],v:[0,rnd2(1.5,3),0]}; },{});
}

(function(){
  const elemOf=u=>u&&u.isAlly&&CHARS[u.id]?CHARS[u.id].elem:null;
  const _atk=vfxAttack;
  vfxAttack=function(src,tgt,opt={}){ const r=_atk.apply(this,arguments);
    if(T3.on&&vfxOn()&&tgt&&!opt.dot&&!opt.extra){
      const el=unitEl(tgt), e=src&&src.isGlow?'光':src&&!src.isAlly?'foe':elemOf(src);
      const key=(src&&(src.isAlly?src.id:src.uid))+'>'+(tgt.isAlly?tgt.id:tgt.uid), now=performance.now();
      if(now-(SFX.last&&SFX.last[key]||0)>180){ (SFX.last=SFX.last||{})[key]=now; vfxLater(opt.type==='magic'?220:90,()=>sfxElem(el,e,!!opt.ult)); }
    }
    return r; };
  const _cast=vfxCast; vfxCast=function(u){ const r=_cast.apply(this,arguments); if(T3.on&&vfxOn()) sfxCastCircle(unitEl(u),elemOf(u),false); return r; };
  const _cut=vfxCutin; vfxCutin=function(c){ const r=_cut.apply(this,arguments); if(T3.on&&vfxOn()&&!CHARFX[c.id]?.stageOnly) vfxLater(450,()=>sfxCastCircle(unitEl(c),elemOf(c),true)); return r; };
})();

;
'use strict';
// ====================== 角色專屬演出 ======================
// 有登錄的角色用自己的動作與特效，沒登錄的照舊走 fx3d.js／skillfx.js 的共用演出。
// CHARFX[id]={
//   cast:{ 技能key:c=>{} }      施放瞬間（取代共用施法動作）；大招用大招的 key，切入畫面仍會出現
//   hit(src,tgt,opt,hurt)      每一下傷害；回傳 true＝已處理，false＝交回共用演出。opt.skey＝造成傷害的技能 key；hurt()＝播放受擊
//   frame(actor,unit,dt)       每幀更新（環繞物等常駐效果），只在戰鬥中呼叫
// }
// 專屬動作直接加進 ANIM，名稱用「id:動作」。
// 每個角色一個檔：js/ui/charfx/<id>.js；這裡放共用零件。
const CHARFX={};
const cfxOf=u=>u&&u.isAlly?CHARFX[u.id]:null;

// ---------- 共用零件 ----------
const cfLife=s=>s/timeScale();
const cfFx=(obj,life,step,order)=>{ T3.scene.add(obj); T3.fx.push({obj,t:0,life:cfLife(life),step,order}); };
// 岩石外觀：頂點打歪＋每一面自己的明暗，面朝左上較亮；gold＝部分面變成發光的金色礦脈
function cfStone(g,{jit=.05,gold=0,baseGlow=0,h=1}={}){
  const p=g.attributes.position, seen=new Map();
  for(let i=0;i<p.count;i++){ const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join(); let o=seen.get(key); if(!o) seen.set(key,o=[rnd2(-jit,jit),rnd2(-jit,jit)*1.4,rnd2(-jit,jit)]);
    p.setXYZ(i,p.getX(i)+o[0],p.getY(i)+o[1],p.getZ(i)+o[2]); }
  const q=g.index?g.toNonIndexed():g; q.computeVertexNormals(); const n=q.attributes.normal, r=q.attributes.position, col=[], dark=new THREE.Color('#1c130c'), lit=new THREE.Color('#8a6a48'), au=new THREE.Color('#ffb020').convertSRGBToLinear(), c=new THREE.Color();
  for(let i=0;i<r.count;i+=3){ const l=clamp(.42+(-n.getX(i)*.35+n.getY(i)*.55+n.getZ(i)*.25)*.6+rnd2(-.08,.08),0,1), vein=Math.random()<gold;
    for(let k=0;k<3;k++){ c.copy(dark).lerp(lit,l*l).convertSRGBToLinear().multiplyScalar(1.5); if(vein) c.lerp(au,.8); if(baseGlow) c.lerp(au,baseGlow*Math.pow(clamp(.5-r.getY(i+k)/h,0,1),3)); col.push(c.r,c.g,c.b); } }
  q.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return new THREE.Mesh(q,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
}
// 岩柱從地底頂出來再沉回去；剛頂出來時發亮，之後變暗
function cfRock(x,z,{h=1.4,r=.28,tilt=0,turn=0,life=.9,gi=.3}={}){
  r*=1.15; const gold=gi>.6, m=cfStone(new THREE.CylinderGeometry(r*rnd2(.3,.5),r,h,6,3),{jit:r*.22,gold:gold?.16:.04,baseGlow:gold?1.6:.8,h});
  m.rotation.set(0,turn,tilt); m.position.set(x,-h,z);
  cfFx(m,life,k=>{ const up=k<.12?1-Math.pow(1-k/.12,3):k>.72?1-(k-.72)/.28:1; m.position.y=-h*.55+up*h; m.material.color.setScalar(1+(gold?1.6:1)*Math.max(0,1-k*4)); });
}
// 地面裂縫：從 a 一路裂到 b
function cfCrack(a,b,col,life=.9,w=.1){
  const n=14, pos=[], idx=[], dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz)||1, nx=-dz/L, nz=dx/L;
  for(let i=0;i<=n;i++){ const t=i/n, j=(i%2?1:-1)*(i===0||i===n?0:rnd2(.05,.2)), ww=w*(1-.5*Math.abs(t-.5)), x=a.x+dx*t+nx*j, z=a.z+dz*t+nz*j;
    pos.push(x-nx*ww,.05,z-nz*ww, x+nx*ww,.05,z+nz*ww); if(i<n){ const q=i*2; idx.push(q,q+1,q+2,q+1,q+3,q+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,sfxMat(col)); m.frustumCulled=false;
  cfFx(m,life,k=>{ g.setDrawRange(0,Math.ceil(Math.min(1,k/.25)*n)*6); m.material.opacity=k>.5?(1-k)*2:1; });
}
// 箭：沿弧線飛，方向跟著轉，命中後呼叫 onHit；through＝貫穿後再往前飛的距離
function cfArrow(a,b,{col='#d40602',core='#ff8a80',len=1.1,w=.07,life=.2,arc=0,through=0,onHit}={}){
  const g=new THREE.Group(), L=b.clone().sub(a), end=b.clone().add(L.clone().setY(0).normalize().multiplyScalar(through)), total=1+through/Math.max(.1,L.length());
  const body=new THREE.Mesh(new THREE.ConeGeometry(w*1.5,len,8,1,true),sfxMat(col,null,.9)), mid=new THREE.Mesh(new THREE.ConeGeometry(w*.6,len*1.1,6,1,true),sfxMat(core,null,1));
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); halo.scale.set(len*.9,len*.9,1);
  g.add(body,mid,halo); const at=t=>{ const p=t<=1?a.clone().lerp(b,t):b.clone().lerp(end,(t-1)/Math.max(1e-3,total-1)); if(t<1) p.y+=Math.sin(t*Math.PI)*arc; return p; };
  let hit=false, drop=0;
  cfFx(g,life*total,k=>{ const t=k*total, p=at(t), q=at(Math.min(total,t+.03)), d=q.sub(p); g.position.copy(p);
    if(d.lengthSq()>1e-8) g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    if(++drop%2===0) sfxParticles(2,col,.16,.35,()=>({p:[p.x,p.y,p.z],v:[rnd2(-.3,.3),rnd2(-.4,.2),0]}),{grav:2});
    if(t>1&&!hit){ hit=true; onHit&&onHit(); } if(t>1) [body,mid,halo].forEach(o=>o.material.opacity=Math.max(0,(total-t)/(total-1))); });
  if(!through) setTimeout(()=>{ if(!hit){ hit=true; onHit&&onHit(); } },cfLife(life)*1000);
}
// 鏡頭暫時靠近某處（大招用）
const cfFocus=(x,y,z,t)=>{ T3.focus={x,y,z,t:cfLife(t)}; };

// 同 sfxMat，但顏色先轉線性，畫面上才不會被洗白
const cfMat=(col,op=1)=>{ const m=sfxMat(col,null,op); m.color.convertSRGBToLinear(); return m; };
const cfFade=k=>k<.16?k/.16:k>.8?(1-k)/.2:1;
// 整片背景暗下來（大招用）
function cfSky(col,life=2.4,op=.78){
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(60,34),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false,fog:false})); sky.position.set(0,5,-5.2);
  cfFx(sky,life,k=>{ sky.material.opacity=cfFade(k)*op; },-20);
}
// 手繪小圖當貼圖（同名只畫一次）；畫布 w×h
const CF_TEX={};
function cfTex(name,w,h,draw){ if(CF_TEX[name]) return CF_TEX[name]; const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return CF_TEX[name]=t; }
// 發光文字／符號
const cfGlyphTex=(ch,col)=>cfTex('g'+ch+col,128,128,g=>{ g.font='bold 84px "Noto Serif TC",Georgia,"Segoe UI Symbol",serif'; g.textAlign='center'; g.textBaseline='middle'; g.shadowColor=col; g.shadowBlur=11; g.fillStyle=col; g.fillText(ch,64,68); g.shadowBlur=0; g.fillStyle='rgba(255,255,255,.45)'; g.fillText(ch,64,68); });
// 面向鏡頭的小圖片；move(k,sprite) 每幀更新，預設淡入淡出
function cfSprite(tex,size,life,move,{aspect=1,add=false,fade=true}={}){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending})); s.scale.set(size*aspect,size,1);
  cfFx(s,life,k=>{ if(fade) s.material.opacity=cfFade(k); move(k,s); }); move(0,s); return s;
}
const cfHand=(u,side='L')=>{ const a=actorOf(u), b=a&&a.rig&&a.rig.bones&&a.rig.bones['hand'+side]; if(!b) return stagePoint(u,.6); a.group.updateMatrixWorld(true); return b.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,0,.08)); };
// 粒子從 a 流向 b
const cfFlow=(a,b,col,n=24,life=.6,o={})=>{ if(!a||!b) return; const L=cfLife(life); sfxParticles(n,col,o.size||.2,L,()=>({p:[a.x+rnd2(-.35,.35),a.y+rnd2(-.35,.35),a.z+.15],v:[(b.x-a.x)/L+rnd2(-.2,.2),(b.y-a.y)/L+rnd2(-.2,.2),(b.z-a.z)/L]}),o); };
const cfBurst=(p,col,n=24,spd=3,size=.22,o={grav:6})=>p&&sfxParticles(n,col,size,.75,()=>{ const a=Math.random()*6.28; return {p:[p.x,p.y,p.z+.25],v:[Math.cos(a)*rnd2(.3,1)*spd,Math.sin(a)*rnd2(.3,1)*spd+1,rnd2(-.5,.5)]}; },o);
function cfFlash(p,col,size=1.6,life=.28){ if(p) cfSprite(T3.glowTex,1,life,(k,s)=>{ s.position.set(p.x,p.y,p.z+.4); s.scale.setScalar(size*(.6+k*1.2)); s.material.opacity=1-k; s.material.color.set(col); },{add:true,fade:false}); }
// 線框幾何圖形（3＝三角、4＝方形、6＝六角），面向鏡頭
function cfPoly(p,n,col,{r=1,from=1.8,to=1,spin=1.5,life=.6,z=.4,flat=false}={}){
  if(!p) return; const m=new THREE.Mesh(new THREE.RingGeometry(r*.93,r,n),cfMat(col)); m.position.set(p.x,p.y,p.z+z); if(flat) m.rotation.x=-Math.PI/2;
  cfFx(m,life,k=>{ const e=1-Math.pow(1-k,3); m.scale.setScalar(from+(to-from)*e); m.rotation.z=(1-e)*spin+(n===4?.785:n===3?1.57:0); m.material.opacity=cfFade(k); }); }
// 捲浪：手繪浪形貼圖疊三層，從 a 捲到 b；cols＝[深,中,浪頭]
function cfWave(a,b,{cols=['#7a1200','#ff5a1f','#fff1c1'],h=2.6,life=.8,onHit}={}){
  const tex=cfTex('wave'+cols.join(),384,256,g=>{
    const body=()=>{ g.beginPath(); g.moveTo(0,256); g.bezierCurveTo(70,236,110,150,170,74); g.bezierCurveTo(210,24,290,10,338,52); g.bezierCurveTo(366,78,362,112,336,120); g.bezierCurveTo(342,84,300,70,270,96); g.bezierCurveTo(232,130,262,220,352,256); g.closePath(); };
    const r=g.createLinearGradient(0,256,150,20); r.addColorStop(0,cols[0]); r.addColorStop(.55,cols[1]); r.addColorStop(1,cols[2]); body(); g.fillStyle=r; g.fill();
    g.save(); body(); g.clip(); g.strokeStyle=cols[2]; g.globalAlpha=.55; for(let i=0;i<8;i++){ g.lineWidth=2+i%3; g.beginPath(); g.moveTo(20+i*16,256); g.bezierCurveTo(100+i*12,215,130+i*14,140,196+i*13,70+i*9); g.stroke(); } g.restore();
    g.strokeStyle=cols[2]; g.lineWidth=6; g.shadowColor=cols[1]; g.shadowBlur=14; g.beginPath(); g.moveTo(96,190); g.bezierCurveTo(130,130,160,84,176,68); g.bezierCurveTo(214,24,290,12,336,54); g.bezierCurveTo(360,78,358,106,338,118); g.stroke();
    g.fillStyle=cols[2]; [[348,130,7],[330,140,5],[362,104,5],[300,30,5],[250,14,4],[372,84,4]].forEach(([x,y,q])=>{ g.beginPath(); g.arc(x,y,q,0,6.29); g.fill(); }); });
  const dir=b.x>=a.x?1:-1, hitK=.62, L=cfLife(life); let hit=false, n=0;
  for(let i=0;i<3;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide,color:i===1?'#ffffff':'#d8d8e0'}));
    cfFx(m,life,k=>{ const u=Math.max(0,k-i*.04)/hitK, e=u<1?u*u*(3-2*u):1+(u-1)*.35, g=Math.min(1,u*1.6), H=h*(.35+g*.65)*(1-i*.12)*(k>.75?1-(k-.75)*1.6:1), x=a.x+(b.x-a.x)*e-dir*i*.45;
      m.scale.set(dir*H,H,1); m.position.set(x,H*.46+Math.sin(k*18+i*2)*.05,a.z+(b.z-a.z)*Math.min(1,e)+.55-i*.35); m.material.opacity=k<.1?k*10:k>.72?Math.max(0,(1-k)/.28):1;
      if(i===0){ if(++n%2===0) sfxParticles(4,cols[2],.18,.5,()=>({p:[x+dir*H*.5,H*.85,m.position.z+.1],v:[dir*rnd2(.5,2),rnd2(.5,2),rnd2(-.3,.3)]}),{grav:7}); } },9e4-i); }
  setTimeout(()=>{ if(!hit){ hit=true; onHit&&onHit(); } },L*hitK*1000);
}
// 花瓣／羽毛／紙頁飄落：n 張小圖從 spawn() 的位置飄走
function cfFlutter(tex,n,size,life,spawn,o={}){ for(let i=0;i<(T3.mobile?n/2:n);i++){ const {p,v}=spawn(i), w=rnd2(-4,4), ph=rnd2(0,6);
  cfSprite(tex,size*rnd2(.7,1.2),life*rnd2(.75,1),(k,s)=>{ const t=k*life; s.position.set(p[0]+v[0]*t+Math.sin(t*5+ph)*.1,p[1]+v[1]*t-(o.grav||0)*t*t/2,p[2]+v[2]*t); s.material.rotation=ph+w*t; },{aspect:o.aspect||1,add:o.add}); } }
// 短時間內只做一次（同一招打多個目標時，出手動作不重播）
const CF_ONCE={}; const cfOnce=(key,ms=250)=>{ const n=performance.now(); if(n-(CF_ONCE[key]??-1e9)<ms) return false; CF_ONCE[key]=n; return true; };
// 環繞身邊的小物件：顯示 n 個（最多 max），make() 產生一個物件
function cfOrbit(a,dt,n,max,make,{r=.95,y=1.05,speed=1.2,scale=1}={}){
  if(!a.orbit){ if(!n) return; a.orbit=[]; for(let i=0;i<max;i++){ const m=make(i); m.scale.setScalar(.001); a.extra.add(m); a.orbit.push(m); } }
  a.orbT=(a.orbT||0)+dt*speed;
  a.orbit.forEach((m,i)=>{ const q=m.userData.q=(m.userData.q||0)+((i<n?1:0)-(m.userData.q||0))*Math.min(1,dt*8), t=a.orbT+i/max*6.28; m.visible=q>.02; m.scale.set(scale*q*(m.userData.ax||1),scale*q,scale*q); m.position.set(Math.cos(t)*r,y+Math.sin(t*1.7+i)*.12,Math.sin(t)*r*.5); });
}

const CF_MOON={
  blood:{sky:'#0b0002',halo:['rgba(255,40,60,.75)','rgba(190,10,40,.35)','rgba(120,0,20,0)'],body:['#ff8a8a','#d91f3c','#7a0820'],pit:'rgba(90,0,20,.32)'},
  ice:{sky:'#010616',halo:['rgba(160,220,255,.7)','rgba(60,140,255,.3)','rgba(0,40,120,0)'],body:['#ffffff','#bfe6ff','#5aa2e0'],pit:'rgba(60,120,190,.28)'},
};
// 夜空變色，背後升起一輪大月亮
function cfMoon(kind='blood',life=2.6){
  const M=CF_MOON[kind];
  if(!M.tex){ const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d');
    let r=g.createRadialGradient(256,256,120,256,256,256); r.addColorStop(0,M.halo[0]); r.addColorStop(.35,M.halo[1]); r.addColorStop(1,M.halo[2]); g.fillStyle=r; g.fillRect(0,0,512,512);
    r=g.createRadialGradient(225,225,20,256,256,150); r.addColorStop(0,M.body[0]); r.addColorStop(.5,M.body[1]); r.addColorStop(1,M.body[2]); g.fillStyle=r; g.beginPath(); g.arc(256,256,148,0,6.29); g.fill();
    g.save(); g.clip(); g.fillStyle=M.pit; [[200,210,34],[300,190,22],[285,300,46],[190,310,24],[345,265,18],[240,255,15],[260,370,26]].forEach(([x,y,q])=>{ g.beginPath(); g.arc(x,y,q,0,6.29); g.fill(); }); g.restore();
    M.tex=new THREE.CanvasTexture(c); M.tex.encoding=THREE.sRGBEncoding; }
  cfSky(M.sky,life);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:M.tex,transparent:true,opacity:0,depthWrite:false,fog:false}));
  cfFx(m,life,k=>{ const u=1-Math.pow(1-Math.min(1,k/.35),3); m.position.set(.2,1.5+u*3.4,-5); m.scale.setScalar(.6+u*.15); m.material.opacity=cfFade(k); },-19);
}
// ---------- 接上共用演出 ----------
(function(){
  const _beam=fxBeam; fxBeam=function(src,tgt,opt={}){ return _beam(src,tgt,{...opt,skey:src&&src.casting?(src.casting==='ult'?src.ultKey:src.castKey):null}); };
  const _atk=vfxAttack; vfxAttack=function(src,tgt,opt={}){ const f=cfxOf(src);
    if(f&&f.hit&&tgt&&vfxOn()&&!opt.dot&&(!opt.extra||f.extraHit?.(opt))){ sfxInit();
      const hurt=()=>{ if(tgt.alive!==false||tgt.hp>0) stagePlay(tgt,opt.crit||opt.ult?'crit':'hurt'); };
      if(f.hit(src,tgt,opt,hurt)) return; }
    return _atk(src,tgt,opt); };
  const own=(u,key)=>{ const f=cfxOf(u); return vfxOn()&&f&&f.cast&&f.cast[key]; };
  const _cast=vfxCast; vfxCast=function(u,key=u&&u.castKey){ const f=own(u,key); if(!f) return _cast(u); sfxInit(); sfxCastCircle(unitEl(u),CHARS[u.id].elem,false); f(u); };
  const _cut=vfxCutin; vfxCutin=function(c,skill){ _cut(c,skill); const f=own(c,c.ultKey); if(f){ c.cutAt=performance.now(); sfxInit(); f(c); } };
  // 施放時的共用舉手動作：有專屬演出就不播。晶化自動大招沒有切入畫面，專屬演出從這裡開始
  const _anim=anim; anim=function(u,kind){ const f=own(u,kind==='ultcast'?u.ultKey:u&&u.castKey); if(!f) return _anim(u,kind);
    if(kind==='ultcast'&&performance.now()-(u.cutAt||-1e9)>1500){ sfxInit(); f(u); } };
  T3.hooks.push(dt=>{ if(T3.mode!=='battle') return; T3.actors.forEach(a=>{ const f=cfxOf(a.unit); if(!f||!f.frame||!a.rig) return;
    if(!a.extra){ a.extra=new THREE.Group(); T3.scene.add(a.extra); } a.extra.position.set(a.group.position.x,0,a.group.position.z); f.frame(a,a.unit,dt); }); });
})();

;
'use strict';
// ====================== 特效預熱 ======================
// 第一次放大招會卡，是因為大張特效圖要當場解碼、送進顯示卡，著色器也要當場編譯。
// 這裡提早做完：特效圖一載好就排隊，一格只送一張；共用材質先編譯好。各角色的特效檔不用改。
// 手機的進場載入畫面會等 T3.warming() 變成 0 才開場（battle-touch.js）。
T3.warming=()=>0;
if(typeof THREE!=='undefined') (function(){
  const Q=[]; let pending=0, todo=null, keep=null;   // pending＝下載或解碼中的特效圖
  const add=t=>{ Q.push(t); t.addEventListener('dispose',()=>{ const i=Q.indexOf(t); if(i>=0) Q.splice(i,1); }); };
  T3.warming=()=>pending+Q.length+(todo?todo.length:0);
  T3.warm=add;   // 特效檔自己複製出來的貼圖，可以手動排隊

  // 特效圖包成 assets/bg/<名稱>.js，用 <script> 載入：下載期間也算還沒準備好
  const append=document.head.appendChild;
  document.head.appendChild=function(el){
    if(el.tagName==='SCRIPT'&&/assets\/bg\//.test(el.src)){ pending++; ['load','error'].forEach(k=>el.addEventListener(k,()=>pending--,{once:true})); }
    return append.call(this,el); };
  // 特效檔都用 TextureLoader 載圖：先在背景解碼，再交給特效檔，最後排隊送進顯示卡
  const load=THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load=function(url,ok,prog,fail){ pending++;
    return load.call(this,url,async t=>{ try{ await t.image.decode(); }catch(e){}
      pending--; add(t); if(ok) ok(t); },prog,e=>{ pending--; if(fail) fail(e); }); };
  // 立繪與造型特效走 rig.js 的 rigImg／rigTex
  const _img=rigImg; rigImg=async src=>{ pending++; try{ const im=await _img(src); try{ await im.decode(); }catch(e){} return im; }finally{ pending--; } };
  const _rt=rigTex; rigTex=img=>{ const t=_rt(img); add(t); return t; };
  // 進場時切割、拼貼出來的圖也排隊（放招當下才做的會馬上用到，不會重複送）
  const _tex=cfTex; cfTex=function(name,w,h,draw){ const had=CF_TEX[name], t=_tex(name,w,h,draw); if(!had) add(t); return t; };

  // 共用材質的各種組合。材質要一直留著，釋放掉著色器就跟著沒了
  function materials(){
    const g=new THREE.PlaneGeometry(1,1), o={transparent:true,depthWrite:false}, sides=[THREE.FrontSide,THREE.DoubleSide], list=[], mesh=m=>list.push(new THREE.Mesh(g,m));
    g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(12).fill(1),3));
    const tex=e=>{ const t=new THREE.CanvasTexture(document.createElement('canvas')); t.encoding=e; return t; };
    [null,tex(THREE.LinearEncoding),tex(THREE.sRGBEncoding)].forEach(map=>[true,false].forEach(fog=>{
      sides.forEach(side=>[false,true].forEach(vertexColors=>mesh(new THREE.MeshBasicMaterial({...o,map,fog,side,vertexColors}))));
      list.push(new THREE.Sprite(new THREE.SpriteMaterial({...o,map,fog})));
      [false,true].forEach(vertexColors=>list.push(new THREE.Points(g,new THREE.PointsMaterial({...o,map,fog,vertexColors})))); }));
    sides.forEach(side=>[false,true].forEach(vertexColors=>[false,true].forEach(flatShading=>mesh(new THREE.MeshStandardMaterial({side,vertexColors,flatShading})))));
    list.push(new THREE.Line(g,new THREE.LineBasicMaterial(o)));
    return list;
  }
  T3.hooks.push(()=>{
    if(T3.mode!=='battle') return;
    const R=T3.renderer;
    if(!keep){ keep=new THREE.Group(); keep.visible=false; todo=materials(); }
    if(typeof state!=='undefined'&&state.phase==='exec') return;   // 演出中不插隊
    if(todo.length){ T3.scene.add(keep); keep.add(...todo.splice(0,6)); R.compile(T3.scene,T3.cam); T3.scene.remove(keep); }
    if(Q.length){ const t=Q.shift(); if(t.image) R.initTexture(t); }
  });
})();

;
'use strict';
// ---------- 基礎石：建築師（4.2 限定） ----------
// 招牌手法：先浮出藍圖線條，再由石材建成真的。石之基礎期間整個戰場變成牠的領域（巨城＋金色工地格線）。
Object.assign(ANIM,{
  // 手勢由 stConduct 依施法進度驅動，關節與手中道具共用節拍。
  'stone:brace':{dur:.95,keys:[[0,{}],[.5,{glow:.48}],[1,{}]]},
  'stone:slam':{dur:.85,keys:[[0,{}],[.45,{glow:.54}],[1,{}]]},
  'stone:stompA':{dur:.46,keys:[[0,{}],[.4,{glow:.3}],[1,{}]]},
  'stone:stompB':{dur:.46,keys:[[0,{}],[.54,{glow:.36}],[1,{}]]},
  'stone:orderA':{dur:.62,keys:[[0,{}],[.45,{glow:.52}],[1,{}]]},
  'stone:orderB':{dur:.62,keys:[[0,{}],[.38,{glow:.36}],[1,{}]]},
});

// ---------- 貼圖 ----------
let ST_LINE='#87d8cc', ST_GOLD='#efb961';   // 小丑造型時換成白／紅（stThemeSync）
// 方塊側面：藍圖版（線條）／石材版（砌石＋金色刻紋）
const stoneFaceBP=()=>cfTex('stBP',128,256,g=>{ g.strokeStyle=ST_LINE; g.shadowColor=ST_LINE; g.shadowBlur=8; g.lineWidth=5; g.strokeRect(5,5,118,246); g.lineWidth=2; g.beginPath(); g.moveTo(5,5); g.lineTo(123,251); g.moveTo(123,5); g.lineTo(5,251); for(let y=40;y<250;y+=40){ g.moveTo(5,y); g.lineTo(18,y); g.moveTo(123,y); g.lineTo(110,y); } g.stroke(); });
// 黑曜石切面與黃銅嵌線
const stoneFace=()=>cfTex('stFace',128,256,g=>{
  const r=g.createLinearGradient(0,0,128,28);
  ['#ffe2a1','#486178','#182139','#0a0e22','#b77b40'].forEach((c,i)=>r.addColorStop(i/4,c));
  g.fillStyle=r; g.fillRect(0,0,128,256);
  g.strokeStyle='#ffd792'; g.lineWidth=5; g.strokeRect(5,4,118,248);
  g.beginPath();
  for(const y of [12,50,132]){ g.moveTo(6,y); g.lineTo(64,y+54); g.lineTo(122,y); }
  g.moveTo(64,84); g.lineTo(64,245); g.stroke();
  g.translate(64,92); g.rotate(Math.PI/4); g.shadowBlur=18; g.shadowColor='#66fff9';
  g.fillStyle='#94fff5'; g.fillRect(-16,-16,32,32); g.strokeRect(-23,-23,46,46);
});
// 同心分度盤共用一張貼圖，刻度由內到外分為四個象限
function stoneDial(){
  return cfTex('stDial',512,512,g=>{
    g.translate(256,256); g.strokeStyle=g.fillStyle='#fff';
    for(const r of [158,165,210,239]){
      g.lineWidth=r===210?5:2; g.beginPath(); g.arc(0,0,r,0,2*Math.PI); g.stroke();
    }
    for(let i=0;i<80;i++){
      g.fillRect(-1,-237, i%5?2:5,i%5?11:24);
      if(i%10===0){
        g.beginPath(); g.moveTo(0,-142); g.lineTo(13,-186); g.lineTo(0,-209); g.lineTo(-13,-186); g.closePath(); g.fill();
        g.strokeRect(-131,-131,262,262);
      }
      g.rotate(Math.PI/40);
    }
  });
}
function stoneSeal(p,size,life,vertical=false){
  const ring=new THREE.Mesh(new THREE.PlaneGeometry(size,size),sfxMat(ST_LINE,stoneDial(),0));
  ring.position.copy(p);
  if(!vertical){ ring.rotation.x=-Math.PI/2; ring.position.y=.07; }
  cfFx(ring,life,k=>{
    const open=1-(1-Math.min(1,k*3))**3;
    ring.scale.setScalar(.18+.82*open+.24*k*k);
    ring.rotation.z=1.1*open+k*.6;
    ring.material.opacity=cfFade(k)*(.92-.48*k);
    ring.material.color.set(k<.39?ST_LINE:ST_GOLD);
  },vertical?1:5);
}
// 地脈每十層點亮一顆菱形，直接對應大招的反擊門檻
function stoneRegalia(a,u,gold){
  if(!a.dial){
    const group=new THREE.Group(), rim=new THREE.Mesh(new THREE.PlaneGeometry(1,1),sfxMat(ST_LINE,stoneDial()));
    group.add(rim);
    const gems=Array.from({length:4},(_,i)=>{
      const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.046),new THREE.MeshBasicMaterial({color:ST_GOLD}));
      const angle=Math.PI/2+(i-1.5)*.32;
      gem.position.set(Math.sin(angle)*.49,Math.cos(angle)*.49,0);
      gem.scale.y=1.7; group.add(gem); return gem;
    });
    a.extra.add(group); a.dial={group,rim,gems};
  }
  const {group,rim,gems}=a.dial;
  group.visible=u.alive;
  group.position.set(0,a.scale*.68,-.24);
  group.scale.setScalar(a.scale*(gold?.95:.72));
  rim.rotation.z=T3.t*(gold?.38:.12);
  rim.material.color.set(gold?ST_GOLD:ST_LINE);
  rim.visible=!gold;rim.material.opacity=.14+Math.sin(T3.t*2)*.04;
  gems.forEach((gem,i)=>{gem.visible=u.vein>=10*(i+1);gem.rotation.y=T3.t*2+i;});
}
// 石之巨城：同一張圖畫兩次，line＝藍圖線稿、否則＝石材成品，兩張完全對齊
const stoneCitadel=line=>cfTex(line?'stCityL':'stCity',1536,896,g=>{
  g.lineWidth=2; g.strokeStyle=line?ST_LINE:'#b9915d';
  const tower=(x,y,w,roof,far)=>{
    const r=g.createLinearGradient(x-w,0,x+w,0);
    r.addColorStop(0,far?'#253950':'#354559'); r.addColorStop(.48,'#192238'); r.addColorStop(.5,'#111729'); r.addColorStop(1,'#080e1d');
    g.fillStyle=r;
    g.beginPath(); g.moveTo(x-w,896); g.lineTo(x-w,y); g.lineTo(x,y-roof); g.lineTo(x+w,y); g.lineTo(x+w,896);
    if(!line) g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x,y-roof-32); g.lineTo(x,y); g.stroke();
    for(const d of [0,9,82]) g.strokeRect(x-w-3,y+d,2*w+6,2);
    for(let i=-1;i<=1;i++){
      const q=x+i*w*.58;
      g.strokeRect(q-w*.14,y+21,w*.28,48);
      if(!line){
        g.fillStyle=far?'#609eac':'#ffd688'; g.shadowColor='#ff9b45'; g.shadowBlur=12;
        g.fillRect(q-3,y+26,6,40); g.shadowBlur=0;
      }
      g.beginPath(); g.moveTo(q,y+90); g.lineTo(q,896); g.stroke();
    }
  };
  for(const d of [-1,1]){
    for(let i=0;i<14;i++) tower(768+d*(i*54+30),430+85*Math.cos(i*2.5),28,85,true);
    [[646,576,61],[495,471,66],[324,332,58],[208,405,77],[120,521,49]].forEach(([x,y,w])=>tower(768+d*x,y,w,156,false));
    for(let i=0;i<4;i++){
      g.beginPath(); g.moveTo(768+d*324,306+i*10); g.quadraticCurveTo(768+d*490,660+i*10,768+d*800,380+i*10); g.stroke();
    }
  }
  tower(768,307,116,240,false);
  g.save(); g.translate(768,444);
  if(!line){g.fillStyle='#0a1826';g.beginPath();g.arc(0,0,124,0,Math.PI*2);g.fill();g.strokeStyle='#ffcf78';g.shadowBlur=10;g.shadowColor='#ffa331';}
  for(const r of [82,105,120]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  for(let i=0;i<60;i++){g.rotate(Math.PI/30);g.strokeRect(-1,86,2,i%5?6:16);}
  g.lineWidth=5;g.beginPath();g.moveTo(-48,-35);g.lineTo(0,0);g.lineTo(52,-56);g.stroke();g.restore();
  if(!line){
    const mist=g.createLinearGradient(0,450,0,896);
    mist.addColorStop(0,'#0e193000');mist.addColorStop(1,'#081528');g.fillStyle=mist;g.fillRect(0,450,1536,446);
  }
});
// 工地格線地面
const stoneGrid=()=>cfTex('stGrid',1024,1024,g=>{ g.strokeStyle='#fff'; g.shadowColor='#fff'; g.shadowBlur=6; for(let i=0;i<=12;i++){ const q=i*1024/12; g.globalAlpha=i%3?.5:1; g.lineWidth=i%3?4:9; g.beginPath(); g.moveTo(q,0); g.lineTo(q,1024); g.moveTo(0,q); g.lineTo(1024,q); g.stroke(); } g.globalAlpha=1; g.lineWidth=9; [470,330,150].forEach(r=>{ g.beginPath(); g.arc(512,512,r,0,6.29); g.stroke(); });
  g.shadowBlur=0; g.globalCompositeOperation='destination-in'; const r=g.createRadialGradient(512,512,120,512,512,510); r.addColorStop(0,'rgba(0,0,0,1)'); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=r; g.fillRect(0,0,1024,1024); });

// ---------- 方柱 ----------
const ST_MAT={};
function stoneMats(b=1){ if(ST_MAT[b]) return ST_MAT[b]; const t=stoneFace(), m=c=>new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(c*b,c*b,c*b)}), top=new THREE.MeshBasicMaterial({color:new THREE.Color('#d9bf90').multiplyScalar(b).convertSRGBToLinear()}); return ST_MAT[b]=[m(.55),m(.7),top,top,m(1),m(.5)]; }
const stoneCube=(w,h,d,b=1)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),stoneMats(b));
// 雕刻石柱（總高 h、底寬 w，+y 端是矛尖）：象牙白大理石＋金繼裂紋＋黃銅箍，尾端像雕花柱頭。
// 三種款式：0 凹槽柱、1 螺旋柱、2 裝飾藝術階梯塔（大招最後一根，尾端多一圈日輪）。每款只建一次，用縮放變大小。
const stoneMarble=()=>cfTex('stMarble',256,512,g=>{ g.fillStyle='#f3eadb'; g.fillRect(0,0,256,512);
  for(let i=0;i<46;i++){ const x=Math.random()*256, y=Math.random()*512, r=rnd2(20,80), q=g.createRadialGradient(x,y,0,x,y,r), c=Math.random()<.55?'70,82,110':'196,158,110'; q.addColorStop(0,`rgba(${c},.2)`); q.addColorStop(1,`rgba(${c},0)`); g.fillStyle=q; g.fillRect(x-r,y-r,2*r,2*r); }   // 水彩般的暈染
  const vein=(col,w,n,glow)=>{ g.strokeStyle=col; g.shadowColor=glow||col; g.shadowBlur=glow?9:0; for(let i=0;i<n;i++){ let x=Math.random()*256, y=-10, d=rnd2(-.6,.6); g.beginPath(); g.moveTo(x,y); while(y<522){ d+=rnd2(-.7,.7); d*=.85; x+=d*18; y+=rnd2(10,30); g.lineTo(x,y); if(glow&&Math.random()<.18){ g.lineTo(x+rnd2(-34,34),y+rnd2(8,30)); g.moveTo(x,y); } } g.lineWidth=w*rnd2(.6,1.3); g.stroke(); } };
  vein('rgba(64,72,96,.42)',2,7); vein('#d08a1c',5,3,'#ffb338'); g.shadowBlur=0; });
// 衣襬上的尖拱窗做成柱身浮雕。座標沿柱身高度歸一化，與石材合併成同一次繪製。
function stoneTracery(kind,tri){
  const brass=1, enamel=2, glass=3, uv=[.5,.5];
  const face=(a,b,c,m)=>tri(a,b,c,uv,uv,uv,m);
  const count=kind===2?8:kind===1?4:6;
  for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count;
    // 三層起伏形成黃銅框、深色琺瑯槽與中央稜鏡
    function lancet(y,h,r,top,w,twist=0){
      const at=(t,x,z)=>{
        const a=angle+twist*(y+t*h), d=r+(top-r)*t+z;
        return [Math.sin(a)*d+Math.cos(a)*x,y+t*h-.5,Math.cos(a)*d-Math.sin(a)*x];
      };
      const strip=(points,m)=>{
        let left,right;
        for(const [t,dx,dz] of points){
          const l=at(t,-dx*w,dz),q=at(t,dx*w,dz);
          if(left){ face(left,right,l,m); face(l,right,q,m); }
          left=l; right=q;
        }
      };
      if(twist){
        // 細銅絲隨石柱旋轉，纏繞在每道螺旋凸稜上
        const ribbon=Array.from({length:25},(_,j)=>[j/24,1,.013]);
        strip(ribbon,brass);
        strip(ribbon.map(([t])=>[t,.53,.019]),enamel);
        return;
      }
      strip([[0,0,0],[.16,1,.025],[.68,1,.025],[.84,.76,.03],[1,0,.01]],brass);
      strip([[.06,0,.032],[.2,.74,.034],[.66,.74,.036],[.8,.55,.04],[.93,0,.041]],enamel);
      const gem=(t,h,w,m)=>{
        const rim=m===glass?.077:.05, peak=m===glass?.135:.082;
        const a=at(t-h,0,rim),b=at(t,w,rim),c=at(t+h,0,rim),d=at(t,-w,rim),o=at(t,0,peak);
        face(a,b,o,m);face(b,c,o,m);face(c,d,o,m);face(d,a,o,m);
      };
      gem(.57,.27,w*.58,brass);
      gem(.57,.19,w*.39,glass);
      strip([[.13,0,.046],[.22,.1,.048],[.39,.1,.05]],brass);
    }
    if(kind===2){
      lancet(.066,.129,.558,.558,.191);
      lancet(.22,.193,.467,.467,.16);
      lancet(.44,.172,.375,.375,.13);
      lancet(.64,.13,.291,.272,.1);
    }else if(kind===1){
      lancet(.1,.62,.45,.35,.057,-9);
    }else{
      lancet(.09,.211,.45,.416,.16);
      lancet(.33,.388,.418,.35,.159);
    }
    // 冠部外張的葉片，從側面也能看出輪廓
    const point=(r,y,x=0)=>[Math.sin(angle)*r+Math.cos(angle)*x,y-.5,Math.cos(angle)*r-Math.sin(angle)*x];
    const base=point(.35,.728),tip=point(.56,kind===2?.907:.86),crest=point(.555,.79);
    for(const side of [-1,1]){
      const edge=point(.44,.794,.117*side);
      face(base,edge,crest,brass);face(crest,edge,tip,brass);
      const inner=point(.529,.794,.069*side);
      face(point(.492,.768),inner,point(.586,.798),enamel);
      face(point(.586,.798),inner,point(.566,.845),enamel);
    }
  }
}
const ST_PILLAR=[];
function stonePillarGeo(kind){ if(ST_PILLAR[kind]) return ST_PILLAR[kind];
  const N=kind===2?8:kind===1?32:40, M=0, B=1, rows=[];   // [高度, 半徑, 材質（0 石 1 銅）, 凹槽深度]
  const add=(y,r,m,f=0)=>rows.push([y,r,m,f]);
  if(kind===2) [[0,0,B],[0,.62,B],[.03,.66,B],[.045,.5,B],[.06,.6,M],[.2,.6,M],[.2,.64,B],[.215,.64,B],[.215,.5,M],[.42,.5,M],[.42,.54,B],[.432,.54,B],[.432,.4,M],[.62,.4,M],[.62,.45,B],[.635,.45,B],[.635,.31,M],[.78,.29,M],[.78,.36,B],[.8,.36,B],[.8,.25,B],[1,0,B]].forEach(q=>add(...q));
  else { const d=kind===1?.2:.11; [[0,0,M],[0,.64,M],[.03,.64,M],[.03,.56,B],[.045,.6,B],[.06,.54,B],[.06,.5,M],[.085,.44,M]].forEach(q=>add(...q));
    for(let k=0;k<=(kind===1?22:3);k++){ const t=k/(kind===1?22:3); add(.1+t*.62,.45-.1*t,M,d); if(kind===0&&k===1){ /* 中段銅環 */ add(.307,.415,B);add(.307,.48,B);add(.325,.48,B);add(.325,.415,B); } }
    [[.73,.35,M],[.73,.44,B],[.75,.46,B],[.77,.4,B],[.77,.3,M],[.8,.3,M],[.8,.26,B],[1,0,B]].forEach(q=>add(...q)); }
  const pt=([y,r,,f],i)=>{ const a=i/N*6.2832+(kind===1?y*9:0)+(kind===2?.3927:0), q=r*(1-f*(kind===1?.5-.5*Math.cos(i/N*6.2832*4):Math.abs(Math.sin(i/N*6.2832*5)))); return [Math.cos(a)*q,y-.5,Math.sin(a)*q]; };
  const pos=[], uv=[], mat=[], tri=(a,b,c,ua,ub,uc,m)=>{ pos.push(...a,...b,...c); uv.push(...ua,...ub,...uc); mat.push(m,m,m); };
  for(let k=0;k<rows.length-1;k++) for(let i=0;i<N;i++){ const a=pt(rows[k],i), b=pt(rows[k],i+1), c=pt(rows[k+1],i+1), d=pt(rows[k+1],i), m=rows[k][2]&&rows[k+1][2]?1:0, U=(q,y)=>[q/N,y]; tri(a,d,c,U(i,rows[k][0]),U(i,rows[k+1][0]),U(i+1,rows[k+1][0]),m); tri(a,c,b,U(i,rows[k][0]),U(i+1,rows[k+1][0]),U(i+1,rows[k][0]),m); }
  stoneTracery(kind,tri);
  if(kind===2){ // 尾端日輪：外圈＋放射芒（高度方向先除以長寬比，放大後才是正圓）
    const K=3.75, R=.9, cy=.24, bar=(x0,y0,x1,y1,w)=>{ const L=Math.hypot(x1-x0,y1-y0), nx=-(y1-y0)/L*w, ny=(x1-x0)/L*w, P=(x,y,z)=>[x,y/K+cy-.5,z], A=P(x0+nx,y0+ny,.05),Bp=P(x0-nx,y0-ny,.05),C=P(x1-nx,y1-ny,.05),D=P(x1+nx,y1+ny,.05); tri(A,Bp,C,[0,0],[0,0],[0,0],1); tri(A,C,D,[0,0],[0,0],[0,0],1); };
    for(let i=0;i<36;i++){ const a=i/36*6.2832, b=(i+1)/36*6.2832; bar(Math.cos(a)*R,Math.sin(a)*R,Math.cos(b)*R,Math.sin(b)*R,.045); bar(Math.cos(a)*R*.84,Math.sin(a)*R*.84,Math.cos(b)*R*.84,Math.sin(b)*R*.84,.018); if(i%3===0) bar(Math.cos(a)*R*1.04,Math.sin(a)*R*1.04,Math.cos(a)*R*(i%9?1.2:1.42),Math.sin(a)*R*(i%9?1.2:1.42),.03); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // 光影直接畫進頂點色：暗面偏冷藍、亮面暖白，像油畫的冷暖對比
  g.computeVertexNormals(); const n=g.attributes.normal, col=[], c=new THREE.Color(), pal=[['#34434d','#c5b79f','#fff9ed'],['#4e2c16','#cf9040','#fff0be'],['#07191e','#11424a','#338387'],['#216b74','#84e9cf','#fff7ce']].map(q=>q.map(x=>new THREE.Color(x).convertSRGBToLinear()));
  for(let i=0;i<n.count;i++){ const l=clamp(.5-n.getX(i)*.42+n.getZ(i)*.2+n.getY(i)*.03,0,1), q=pal[mat[i]]; l<.5?c.copy(q[0]).lerp(q[1],l*2):c.copy(q[1]).lerp(q[2],l*2-1); col.push(c.r,c.g,c.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return ST_PILLAR[kind]=g; }
const ST_PMAT={}; const stonePillarMat=b=>ST_PMAT[b]||(ST_PMAT[b]=new THREE.MeshBasicMaterial({map:stoneMarble(),vertexColors:true,side:THREE.DoubleSide,color:new THREE.Color(b,b,b)}));
let stKind=0;
function stoneObelisk(w,h,b=1,ghost,kind=stKind++%2){ const g=new THREE.Group(), m=new THREE.Mesh(stonePillarGeo(kind),ghost||stonePillarMat(Math.min(1.25,b))); m.scale.set(w*1.45,h,w*1.45); g.add(m); return g; }
const stoneGhostMat=()=>{ const m=sfxMat('#ffffff',stoneFaceBP(),.9); return m; };
// 先浮出藍圖，delay 後石柱砸下（down）或頂出（up）
function stonePillar(x,z,{w=.7,h=2.2,from='up',turn=.5,tilt=0,delay=110,life=.95,bright=1,onHit}={}){
  const kind=w>.6?2:stKind++%2, gm=stoneGhostMat(), gh=stoneObelisk(w,h,1,gm,kind); gh.position.set(x,h/2,z); gh.rotation.set(0,turn,tilt);
  cfFx(gh,(delay+150)/1000,k=>{ gh.scale.set(1,Math.min(1,k*3),1); gh.position.y=h/2*gh.scale.y; gm.opacity=k>.6?(1-k)/.4:.9; });
  vfxLater(delay,()=>{ const m=stoneObelisk(w,h,bright,null,kind); m.rotation.set(0,turn,tilt); m.position.set(x,from==='down'?8:-h,z); const inK=.11/life; let hit=false;
    cfFx(m,life,k=>{ const u=Math.min(1,k/inK), sink=k>.74?(k-.74)/.26:0; m.position.y=(from==='down'?h/2+(1-u*u)*(7.5-h/2):h/2-(1-u)*(1-u)*h*1.3)-sink*sink*(h+.3); if(u>=1&&!hit){ hit=true;
      sfxParticles(14,'#8a7a66',.9,.9,()=>({p:[x+rnd2(-.5,.5),.15,z+.2],v:[rnd2(-1.3,1.3),rnd2(.2,.8),0]}),{tex:SFX.smoke,normal:true,grow:1}); sfxParticles(18,'#ffc04a',.2,.7,()=>{ const a=Math.random()*6.28; return {p:[x,.15,z+.3],v:[Math.cos(a)*rnd2(1,3.4),rnd2(2,5),Math.sin(a)]}; },{grav:10}); fxRing(new THREE.Vector3(x,0,z),'#ffb52e',w*3,.45); onHit&&onHit(); } }); });
}
// 天降岩柱：尖端朝下的方尖碑先在敵人上空列陣（藍圖→成形），再斜斜地連續刺下，最後一根最大
// 尾光從柱底的琥珀色淡到透明，避免多面疊色蓋過雕紋
const stoneWake=()=>cfTex('stWake',8,128,g=>{
  const r=g.createLinearGradient(0,0,0,128);
  r.addColorStop(0,'rgba(240,189,110,0)');
  r.addColorStop(.65,'rgba(253,180,76,.34)');
  r.addColorStop(1,'rgba(255,223,149,.78)');
  g.fillStyle=r;g.fillRect(0,0,8,128);
});
const ST_RAIN=n=>Array.from({length:n},(_,i)=>i===n-1?250+i*75+45:250+i*75);   // 每一段命中的時間（傷害跳字也照這個）
// 紙上建築：石灰岩、石墨色陰影，黃銅只留給接縫與拱心石。
function stStoneMaterial(tone=0){
  const colors=['#eee8dc','#464e63','#ffbf57','#8793a7'];
  const map=cfTex('stLimestone',256,256,g=>{
    g.fillStyle='#faf8f4';g.fillRect(0,0,256,256);
    for(let i=0;i<1400;i++){
      g.fillStyle=i%4?'#35313d11':'#ffffff77';
      g.fillRect(Math.random()*256,Math.random()*256,Math.random()*3,Math.random()*2);
    }
    // 剖線、墨點和石紋在同一張灰階底圖上，避免石梁看起來像光滑的塑膠。
    const shade=g.createLinearGradient(0,0,210,256);
    shade.addColorStop(0,'#0413314f');shade.addColorStop(.54,'#2c284100');shade.addColorStop(1,'#23193536');
    g.fillStyle=shade;g.fillRect(0,0,256,256);
    for(let i=0;i<46;i++){
      g.strokeStyle=i%6?'#1c29430f':'#24344b33';g.lineWidth=i%3?1:2;
      g.beginPath();g.moveTo(i*6,0);g.lineTo(i*6-rnd2(0,30),rnd2(10,140));g.stroke();
    }
    g.strokeStyle='#4d4e6955';g.lineWidth=2;g.strokeRect(6,6,244,244);
    g.strokeRect(14,14,228,228);
    g.fillStyle='#45425188';for(const x of [20,230])for(const y of [20,230])g.fillRect(x,y,6,6);
    g.strokeStyle='#fff';g.strokeRect(1,1,254,254);
  });
  return stStoneMaterial.cache[tone] ||= new THREE.MeshBasicMaterial({
    color:new THREE.Color(colors[tone]).convertSRGBToLinear(),map,vertexColors:true,fog:false
  });
}
stStoneMaterial.cache=[];

// 依面方向烘焙冷暖明暗；拱石依內外半徑縮放成楔形。
function stBlock(w,h,d,tone=0,taper=0){
  const geo=new THREE.BoxGeometry(w,h,d), p=geo.attributes.position,n=geo.attributes.normal,col=[];
  for(let i=0;i<p.count;i++){
    const side=n.getX(i),up=n.getY(i);
    const l=up>0?1.28:up<0?.24:side<0?.7:side>0?.38:1;
    col.push(l,l+(1-l)*.05,l+(1-l)*.19);
    if(taper) p.setX(i,p.getX(i)*(1+taper*2*p.getY(i)/h));
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return new THREE.Mesh(geo,stStoneMaterial(tone));
}
function stOutline(w,h,d,col='#ffe9ae'){
  const box=new THREE.BoxGeometry(w,h,d), edges=new THREE.EdgesGeometry(box);
  box.dispose();
  return new THREE.LineSegments(edges,new THREE.LineBasicMaterial({
    color:col,transparent:true,opacity:.83,depthWrite:false,fog:false
  }));
}
const stEase=x=>1-(1-clamp(x,0,1))**3;
const stSmooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};

function stBlueprint(){
  return cfTex('stElevation',1536,1024,g=>{
    const sky=g.createRadialGradient(768,460,20,768,500,820);
    sky.addColorStop(0,'#b7b3af');sky.addColorStop(.34,'#526078');sky.addColorStop(.72,'#242e41');sky.addColorStop(1,'#0c121e');
    g.fillStyle=sky;g.fillRect(0,0,1536,1024);
    for(let i=0;i<32000;i++){
      g.fillStyle=i%2?'#0b162414':'#fffae711';g.fillRect(Math.random()*1536,Math.random()*1024,1.6,2);
    }
    g.translate(768,505);
    g.lineWidth=1;
    for(let i=-22;i<=22;i++){
      g.strokeStyle=i%5?'#eff7ff17':'#eff7ff44';
      g.beginPath();g.moveTo(i*38,-520);g.lineTo(i*38,520);g.moveTo(-770,i*38);g.lineTo(770,i*38);g.stroke();
    }
    g.strokeStyle='#ecf4ff77';
    for(const r of [116,150,222,228,334,387,393,490]){
      g.beginPath();g.arc(0,0,r,Math.PI*.84,Math.PI*2.16);g.stroke();
    }
    for(const sign of [-1,1]){
      g.save();g.scale(sign,1);
      for(const x of [150,222,334,387,490]){
        g.beginPath();g.moveTo(x,-445);g.lineTo(x,550);g.moveTo(x-9,-367);g.lineTo(x+9,-385);g.stroke();
      }
      for(let j=0;j<10;j++){
        g.beginPath();g.moveTo(0,0);g.lineTo(900,100+j*95);g.stroke();
      }
      g.restore();
    }
    g.strokeStyle='#ffd99b';g.beginPath();g.moveTo(-580,-376);g.lineTo(580,-376);g.stroke();
    g.fillStyle='#fff2da';g.font='16px Georgia';g.fillText('A    /    A′',-570,-392);g.fillText('S    1 : 50',495,-392);
    for(let i=0;i<200;i++)g.fillRect(rnd2(-750,750),rnd2(-500,500),rnd2(1,4),1.6);
  });
}

// 獨立於戰場座標的透視舞台，保留原本的相機與骨架更新流程。
function stConstruction(c){
  const shot=new THREE.Group(), space=new THREE.Group(), arch=new THREE.Group();
  shot.add(space);space.add(arch);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(32,21.33),new THREE.MeshBasicMaterial({map:stBlueprint(),fog:false}));
  back.position.z=-9; shot.add(back);
  const blocks=[];
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const block=stBlock(.91,.735,1.12,i===1?1:0);
      arch.add(block);
      blocks.push({block,x:3.22*s,y:-3.65+i*.76,start:i*.045,angle:0,s});
    }
    for(let i=0;i<8;i++){
      const a=(8-i)*Math.PI/17;
      const block=stBlock(.572,.91,1.12,i===3?1:0,.14);
      arch.add(block);
      blocks.push({block,x:3.22*Math.sin(a)*s,y:3.22*Math.cos(a)-.41,start:.2+i*.072,angle:-a*s,s});
    }
    // 遠方錯位的階梯和近景懸臂，鏡頭前進時有視差。
    for(let i=0;i<15;i++){
      const step=stBlock(2.15,.24,.73,i%6===0?2:3);
      step.position.set(s*(4.85+.16*i),-3.1+i*.41,1.8-i*.7);
      step.rotation.y=-s*.46;space.add(step);
    }
  }
  const traces=new THREE.Group();
  arch.add(traces);
  const lines=[];
  // 平行弧線沿外緣書寫，完成後保留為金屬嵌線。
  for(const radius of [2.83,3.57,3.82,4.04]){
    const path=[];
    for(let j=0;j<=96;j++){
      const a=j*Math.PI/96;
      path.push(new THREE.Vector3(Math.cos(a)*radius,Math.sin(a)*radius-.41,.59));
    }
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),new THREE.LineBasicMaterial({color:radius<3.7?'#ffca71':'#f5eedb',transparent:true,depthWrite:false,fog:false}));
    traces.add(line);lines.push(line);
  }
  const crown=stBlock(.63,1.24,1.44,2,.18);
  const key=new THREE.Group();key.add(crown);arch.add(key);
  const inset=stBlock(.29,.29,.05,1);
  inset.position.z=.735;inset.rotation.z=Math.PI/4;key.add(inset);
  let jewel;
  const dust=Array.from({length:T3.mobile?20:42},(_,i)=>{
    const q=rnd2(.07,.32),m=i%5?stBlock(q,q,q,i%3===0?2:1):stOutline(q*2,q*2,q*2);
    space.add(m);return {m,a:i*2.4,r:rnd2(2,6.9),z:rnd2(-3,3)};
  });
  const platform=new THREE.Group();space.add(platform);
  for(let i=0;i<7;i++){
    const m=stBlock(2.22,.43,.58,i===2?2:i%2?1:0);
    m.position.set(-.33*i,-.215-i*.37,i*.44);platform.add(m);
  }
  let hero;
  rigLoad(c.id).then(r=>{
    if(!shot.parent)return;
    const anchor=new THREE.Group();
    anchor.scale.setScalar(4.12);
    hero=animActor(r);platform.add(anchor);anchor.add(r.mesh);
    jewel=stJewel(r);r.mesh.add(jewel.group);
  }).catch(()=>{}); // 尚未載入立繪時仍可完成築拱
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(28,18),new THREE.MeshBasicMaterial({
    color:'#fff5da',depthWrite:false,depthTest:false,transparent:true,opacity:0,fog:false
  }));
  flash.renderOrder=10000;shot.add(flash);
  const duration=cfLife(2.55),start=performance.now();
  cfFx(shot,2.55,(k,dt)=>{
    const t=Math.max(k,(performance.now()-start)/1000/duration)*2.55;
    shot.visible=T3.mode==='battle'&&t>.56&&t<2.53;
    if(hero){
      animUpdate(hero,dt);
      stConduct(hero,jewel,stSmooth((t-.78)/.83),t,true);
    }
    if(!shot.visible)return;
    const cam=T3.cam, fov=Math.tan(cam.fov*Math.PI/360);
    shot.position.copy(cam.position);shot.quaternion.copy(cam.quaternion);
    shot.translateZ(-2.1);shot.scale.setScalar(2.1*fov/4.5);
    const enter=stEase((t-.56)/.9), run=stSmooth((t-1.85)/.69), build=t-.6;
    space.position.set(1.38*(1-enter),-.32+.4*enter,1.6*(1-enter)+run*6.6);
    space.rotation.set(.08,.66*(1-enter)-.19,-.19*(1-enter)+.07*run);
    arch.position.z=-.68;
    for(const {block,x,y,start,angle,s} of blocks){
      const fly=1-stEase((build-start)/.48);
      block.position.set(x+s*fly*3.5,y+fly*(1.3+start*3),fly*2.3);
      block.rotation.set(fly*.81,fly*s*1.5,angle+fly*s*.42);
    }
    for(const l of lines){
      l.geometry.setDrawRange(0,Math.ceil(97*stSmooth((t-.72)/.96)));
      l.material.opacity=.66+.28*Math.cos(t*7);
    }
    key.position.set(0,2.82+4*(1-stEase((t-1.62)/.31)),.05);
    platform.position.set(0,-2.35,1.32);
    platform.rotation.y=.1;
    // 鏡頭沿晶石的位置前推，角色不離開階面。
    space.position.y-=.82*run;space.position.x-=.66*run;
    dust.forEach(({m,a,r,z},i)=>{
      const angle=a+t*(i%2?.17:-.14),radius=r+.4*Math.cos(t+i)+run*r*.6;
      m.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,z);
      m.rotation.set(a+t,t*1.4,a-t);
    });
    flash.material.opacity=Math.max(1-stSmooth((t-.56)/.26),.32*Math.max(0,1-Math.abs(t-1.91)*11),stSmooth((t-2.23)/.28));
  });
}
// 直線透視的標尺先劃過目標，再由分節石梁沿同一軸線撞擊。
function stPortico(p){
  const frame=new THREE.Group();frame.position.copy(p);frame.position.z-=.65;
  const stones=[];
  for(let i=-5;i<=5;i++){
    const a=i*Math.PI/11, m=stBlock(.342,i?.29:.48,.5,i?0:2,.12);
    frame.add(m);stones.push({m,a});
  }
  cfFx(frame,1.39,k=>{
    const leave=stSmooth((k-.68)/.32);
    for(const {m,a} of stones){
      const lock=stEase((k-.11-.22*(1-Math.abs(a)/1.5))/.24);
      m.visible=lock>0;
      const r=1.24+(1-lock)*1.28;
      m.position.set(Math.sin(a)*r,1.49+Math.cos(a)*r+leave*1.1,0);
      m.scale.setScalar(Math.max(.001,lock*(1-leave)));
      m.rotation.set((1-lock)*.8,leave*2,-a);
    }
  });
}
function stStrike(end,ms,scale,side,heavy,onHit){
  const hit=ms*.001,life=hit+.36,flight=heavy?.185:.135;
  const axis=new THREE.Vector3(side*(heavy?.87:.71),-1,.18).normalize();
  const root=new THREE.Group(),rail=new THREE.Group();
  root.position.copy(end);root.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
  root.add(rail);
  const w=(heavy?.79:.38)*scale,L=(heavy?3.32:2.15)*scale;
  const parts=[];
  for(const [start,len,width,tone] of [[0,.13,.78,1],[.14,.04,.92,2],[.19,.52,1,0],[.73,.17,.9,3],[.92,.08,.66,2]]){
    const m=stBlock(w*width,L*len,w*width,tone);
    parts.push({m,start,len});rail.add(m);
  }
  const spine=stBlock(.085*w,L*.51,.045*w,1);
  spine.position.set(-w*.25,0,.5*w);parts.push({m:spine,start:.195,len:.51});rail.add(spine);
  const outline=stOutline(w*1.15,L*1.18,w*1.15), guide=stOutline(w*.78,6.8,w*.78,'#c5e5ff');
  guide.position.y=-3.4;rail.add(outline);root.add(guide);
  const tail=new THREE.Mesh(new THREE.PlaneGeometry(w*1.15,4),sfxMat('#ffeab4',stoneWake(),.9));
  tail.position.y=-L-1.94;tail.rotation.z=Math.PI;rail.add(tail);
  let fired=false;
  cfFx(root,life,k=>{
    const t=k*life,prev=hit-t,fire=clamp(1-prev/flight,0,1);
    const form=stEase((flight+.14-prev)/.15),exit=stSmooth((t-hit-.065)/.25);
    rail.visible=form>0;guide.material.opacity=.58*form*(1-fire);
    rail.position.y=-3.17*(1-fire*fire)+.33+exit*1.25;
    rail.rotation.y=.56+(1-fire)*.8;
    rail.scale.set(1-exit,1-exit*.6,1-exit);
    for(const {m,start,len} of parts){
      m.position.y=-L*(start+len/2)*(1+(1-form)*.52);
      m.scale.setScalar(Math.max(.001,form));
    }
    outline.position.y=-L/2;outline.material.opacity=.86*(1-exit);
    tail.visible=fire>0&&prev>0;
    if(!fired&&prev<=0){
      fired=true;onHit();
      if(heavy)stBreak(end,side,scale);
    }
  });
}
function stBreak(p,side,scale){
  // 兩層切面向外扇開，黑色碎塊勾出亮面邊緣。
  const shards=new THREE.Group();shards.position.copy(p);
  const pieces=[];
  for(let i=0;i<(T3.mobile?11:19);i++){
    const a=(i+.4)*2.95/(T3.mobile?11:19),vx=side*(Math.cos(a)*4+1.6),vy=Math.sin(a)*rnd2(2.8,6.6);
    const size=rnd2(.07,.31)*scale;
    const m=stBlock(size,size*rnd2(.6,1.6),size,i%4?1:2);
    pieces.push({m,vx,vy,vz:rnd2(-2,2)});shards.add(m);
  }
  const rays=new THREE.Mesh(new THREE.PlaneGeometry(7*scale,4.4*scale),sfxMat('#fff3e7',cfTex('stBreak',768,512,g=>{
    g.translate(384,494);
    for(let i=0;i<52;i++){
      const a=rnd2(-1.5,1.5),len=rnd2(92,470),w=rnd2(2,26);
      g.save();g.rotate(a);g.fillStyle=['#ffe1a5','#bcbfff','#fff','#95c8ff'][i%4];
      g.beginPath();g.moveTo(-w,0);g.lineTo(0,-len);g.lineTo(w,0);g.fill();g.restore();
    }
  })));
  rays.position.set(0,2.02*scale,.45);rays.renderOrder=12000;shards.add(rays);
  cfFx(shards,.6,k=>{
    const t=k*.6;
    rays.material.opacity=(1-stEase(k*2.6))*.88;
    rays.scale.x=.55+stEase(k*4)*.55;
    for(const {m,vx,vy,vz} of pieces){
      m.position.set(vx*t,Math.max(.04,vy*t-9*t*t),.2+vz*t);m.rotation.set(vx*t,vy*t,t*7);
      m.scale.setScalar(1-stSmooth((k-.45)/.55));
    }
  });
}
function stoneRain(tgt,n,big,onHit){
  const b=stagePoint(tgt,0);if(!b)return;
  ST_RAIN(n).forEach((ms,i)=>{
    const last=i===n-1,side=i%2?-1:1;
    const p=b.clone().add(new THREE.Vector3(last?0:side*.42,.12,.32));
    stStrike(p,ms,big,side,last,()=>onHit(i,last,p));
  });
}
const ST_CHIP=[]; const stoneChipMat=gold=>ST_CHIP[+gold]||(ST_CHIP[+gold]=new THREE.MeshBasicMaterial(gold?{color:new THREE.Color('#ffc65a').convertSRGBToLinear()}:{map:stoneMarble()}));
// 碎石塊飛散
function stoneDebris(x,y,z,n=8,spd=3){ for(let i=0;i<(T3.mobile?n/2:n);i++){ const s=rnd2(.08,.2), m=new THREE.Mesh(new THREE.TetrahedronGeometry(s*.9),stoneChipMat(Math.random()<.25)), vx=rnd2(-1,1)*spd, vy=rnd2(.6,1.3)*spd, w=rnd2(-9,9); cfFx(m,.9,k=>{ const t=k*.9; m.position.set(x+vx*t,Math.max(s/2,y+vy*t-5.5*t*t),z+.3); m.rotation.set(w*t,w*t*.7,0); m.scale.setScalar(k>.7?(1-k)/.3:1); }); } }

CHARFX.stone={
  ultWait:2750,   // 大招演出比一般長，等巨城立起來再繼續
  stomp:0,
  cast:{
    stS1(c){ stagePlay(c,'stone:brace'); const p=stagePoint(c,0);
      if(!p) return;
      stoneSeal(stagePoint(c,.58).add(new THREE.Vector3(0,0,-.35)),3.4,1.05,true);
      const g=new THREE.Mesh(new THREE.PlaneGeometry(4.6,4.6),sfxMat(ST_LINE,stoneGrid(),0)); g.rotation.x=-Math.PI/2; g.position.set(p.x,.05,p.z); cfFx(g,1.3,k=>{ g.scale.setScalar(Math.min(1,.3+k*3)); g.material.opacity=cfFade(k); g.material.color.set(k<.3?ST_LINE:ST_GOLD); });
      stPortico(p);
      [[-1.24,-.65,1.86],[1.24,-.65,1.86]].forEach(([x,z,h],i)=>stonePillar(p.x+x,p.z+z,{w:.27,h,delay:100+i*38,life:1.22,turn:.4+i})); vfxLater(300,()=>threeShake(.3)); },
    stS2(c){ stagePlay(c,'stone:slam'); const p=stagePoint(c,0); if(p) stoneSeal(p,3.6,.72); },
    stUlt(c){
      const life=cfLife(2.75)*1000;
      $('cutin').style.setProperty('--dur',cfLife(.84)+'s');
      for(const id of ['game','huds','fx','banner']){
        $(id).animate([{opacity:1},{opacity:0,offset:.06},{opacity:0,offset:.9},{opacity:1}],life);
      }
      c.stCity=performance.now()+cfLife(.74)*1000;
      c.stHold=c.stCity+life;
      stConstruction(c);
      vfxLater(2350,()=>{
        const p=stagePoint(c,0);if(!p)return;
        threeShake(.54);
        fxRing(p,'#fff0c6',12,.85);cfFlash(stagePoint(c,.55),'#fff0d9',5,.38);
        stoneDebris(p.x,.18,p.z,12,4);
      });
    },
  },
  hit(src,tgt,opt,hurt){
    if(!opt.quake) return false;
    const gold=hasBuff(src,'stUlt'), b=stagePoint(tgt,0); if(!b) return false; const big=Math.max(1,(actorOf(tgt)?.scale||2)/2.4);
    stoneSeal(b,(opt.label==='替代工程'?3.8:2.65)*big,gold?.65:.78);
    if(gold){ const sub=opt.label==='替代工程', now=performance.now(); if(now-(this.last||0)>200){ this.stomp++; stagePlay(src,this.stomp%2?'stone:orderA':'stone:orderB'); } this.last=now;
      stoneRain(tgt,sub?ST_HITS+2:ST_HITS,big,(i,last,p)=>{ const v=new THREE.Vector3(p.x,0,p.z); fxRing(v,'#ffb52e',last?3.4:1.5,last?.5:.3); stoneDebris(p.x,.3,p.z,last?6:2,last?3.4:2.2); cfBurst(v,'#ffc04a',last?16:7,last?4:2.6,.2,{grav:9}); threeShake(last?.42:.16); if(last) cfCrack({x:p.x-.9,z:p.z+.1},{x:p.x+1,z:p.z-.1},ST_GOLD,.6,.08); if(!i||last) hurt(); });
      return true; }
    if(opt.label==='替代工程'){ const a=stagePoint(src,0); if(!a) return false;
      fxRing(a,ST_GOLD,2.4,.5); cfCrack(a,b,ST_LINE,.6,.07); vfxLater(90,()=>cfCrack(a,b,ST_GOLD,.8,.13));
      stStrike(b.clone().add(new THREE.Vector3(0,.17,.4)),400,big,1,true,()=>{
        threeShake(.48);cfFlash(stagePoint(tgt,.35),'#ffc984',2.2);hurt();
      });
      return true;
    }
    const now=performance.now(), solo=now-(this.last||0)>200; if(solo) this.stomp++; this.last=now; const k=this.stomp, lv=src.alter||0;   // 一次反擊打多個敵人時只做一次動作
    if(solo) stagePlay(src,k%2?'stone:stompA':'stone:stompB');
    stStrike(b.clone().add(new THREE.Vector3(0,.14,.28)),235,big*(.85+lv*.06),k%2?1:-1,false,()=>{
      threeShake(.21);stoneDebris(b.x,.4,b.z+.4,6);cfBurst(b,ST_GOLD,12,3,.16);hurt();
    });
    return true;
  },
  // 常駐：變質＝環繞的刻紋方石；替代工程＝身前的石盾（剩幾層就幾塊）；石之基礎＝整個戰場的領域
  frame(a,u,dt){ const on=u.alive&&hasBuff(u,'stStance'), gold=u.alive&&hasBuff(u,'stUlt');
    stoneStanceFX(a,u,dt,gold); stoneRegalia(a,u,gold);
    if(on||a.orbit) cfOrbit(a,dt,on?u.alter:0,5,i=>stBlock(.17,.17,.17,i%2?0:2),{r:gold?1.2:1,y:gold?1.1:1.5,speed:gold?2.4:1.1,scale:gold?1.25:1});
    (a.orbit||[]).forEach(m=>{ m.rotation.y+=dt*.95; m.rotation.z=.75+.22*Math.sin(T3.t*2+m.position.x); });
    stoneWall(a,u,dt); stoneDomain(a,u,dt,gold); },
};
// 限定立繪：收筆的手貼著背心，托舉的手與披風分開控制。
// 以立繪原始座標設定權重，讓大幅轉腕時不會牽動衣領和長緞帶。
function stCostume(rig){
  const {uv,skinIndex,skinWeight}=rig.meshes[0].geometry.attributes;
  const index=Object.fromEntries(RIG_BONES.map(([name],i)=>[name,i]));
  for(let i=0;i<uv.count;i++){
    const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
    const bind=(a,b,f)=>{
      skinIndex.setXYZW(i,index[a],index[b],0,0);
      skinWeight.setXYZW(i,1-f,f,0,0);
    };
    if(y<277)bind('head','chest',stSmooth((y-197)/80));
    else if(y<636&&x>671&&(y<576||x>y+173)){
      if(x>800)bind('armLL','handL',stSmooth((x-838)/49));
      else if(y>460&&x>732)bind('armUL','armLL',stSmooth((x-732)/68));
      else{
        const cuff=stSmooth((x-678)/54)*(1-stSmooth((y-548)/61));
        skinIndex.setXYZW(i,index.chest,index.spine,index.armUL,0);
        const waist=stSmooth((y-399)/216);
        skinWeight.setXYZW(i,(1-waist)*(1-cuff),waist*(1-cuff),cuff,0);
      }
    }else if(y<710&&x>400)bind('chest','spine',stSmooth((y-360)/320));
    else if(x<415||x>704){
      const edge=stSmooth((Math.abs(x-560)-148)/162);
      bind('spine','skirt',edge*stSmooth((y-332)/410));
    }else bind('spine','root',stSmooth((y-690)/235));
  }
  skinIndex.needsUpdate=skinWeight.needsUpdate=true;
}

// 金邊彩窗的每片花瓣對應披風裡的拱窗。
function stRoseGlass(){
  return cfTex('stRoseGlass',768,768,g=>{
    g.translate(384,384);
    const circle=(r,color,width)=>{
      g.strokeStyle=color;g.lineWidth=width;
      g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke();
    };
    circle(286,'#ffdc8b',5);circle(294,'#b78142',2);
    circle(321,'#fbe8b9',1.6);
    for(let i=0;i<12;i++){
      g.rotate(Math.PI/6);
      const grad=g.createLinearGradient(0,-92,0,-287);
      grad.addColorStop(0,'#19375c44');grad.addColorStop(.54,'#16407be6');
      grad.addColorStop(.82,'#128e99');grad.addColorStop(1,'#8cfcdc');
      g.fillStyle=grad;g.strokeStyle='#f6cb7b';g.lineWidth=4;
      g.beginPath();g.moveTo(0,-90);g.bezierCurveTo(4,-135,91,-200,0,-284);
      g.bezierCurveTo(-91,-200,-4,-135,0,-90);g.fill();g.stroke();
      g.beginPath();g.moveTo(0,-122);g.lineTo(0,-284);
      g.moveTo(-35,-204);g.lineTo(0,-232);g.lineTo(35,-204);g.lineWidth=2;g.stroke();
      g.fillStyle='#fff1c6';
      g.beginPath();g.moveTo(0,-255);g.lineTo(10,-222);g.lineTo(0,-191);g.lineTo(-10,-222);g.fill();
      g.beginPath();g.moveTo(0,-287);g.lineTo(9,-313);g.lineTo(0,i%3?-339:-374);g.lineTo(-9,-313);g.fill();
      for(let j=0;j<10;j++){g.rotate(Math.PI/60);g.fillRect(-1,-315,2,j%5?9:16);}
      g.rotate(-Math.PI/6);
    }
    circle(156,'#ffd985',4);circle(148,'#fbe1af',1.5);
  });
}
function stFolio(){
  return cfTex('stFolio',384,256,g=>{
    g.fillStyle='#0c3541b0';g.fillRect(1,1,382,254);
    g.lineWidth=6;g.strokeStyle='#f4cf80';g.strokeRect(6,6,372,244);
    g.lineWidth=2;g.strokeStyle='#b1f9f6';
    for(let i=23;i<375;i+=24){g.beginPath();g.moveTo(i,20);g.lineTo(i,235);g.stroke();}
    for(let j=23;j<230;j+=24){g.beginPath();g.moveTo(19,j);g.lineTo(368,j);g.stroke();}
    g.lineWidth=6;g.strokeStyle='#ffebb3';
    for(const x of [103,192,281]){
      g.beginPath();g.moveTo(x-39,209);g.lineTo(x-39,118);g.arc(x,118,39,Math.PI,2*Math.PI);
      g.lineTo(x+39,209);g.stroke();
    }
    g.strokeRect(52,48,280,163);
  });
}

function stJewel(rig){
  if(!stClown()) stCostume(rig);   // 權重是照原立繪座標調的，小丑立繪不套
  const group=new THREE.Group(),orb=new THREE.Group(),wheel=new THREE.Group();
  group.add(orb);
  const plane=(size,map,order)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({
      transparent:true,side:THREE.DoubleSide,depthWrite:false,map,fog:false
    }));
    m.renderOrder=order;
    return m;
  };
  const folio=plane(.17,stFolio(),6);
  folio.scale.y=.69;group.add(folio);
  const rose=plane(1.1,stRoseGlass(),-4);
  rose.position.set(0,.64,-.17);wheel.add(rose);
  const dial=plane(1.07,stoneDial(),-3);
  dial.material.color.set('#efb654');dial.position.copy(rose.position);wheel.add(dial);
  rig.mesh.add(wheel);
  const brass=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffdf88').convertSRGBToLinear(),fog:false});
  const geo=new THREE.OctahedronGeometry(.059);
  const col=[];
  for(let j=0;j<8;j++){
    for(const tone of stClown()?[j%2?'#1b1418':'#d8283a',j%2?'#f4efe6':'#2a2228',j%2?'#7c0f1c':'#0b080a']:[j%2?'#007689':'#25ccb0',j%2?'#a8fff5':'#007a8b',j%2?'#005266':'#152750']){
      const c=new THREE.Color(tone).convertSRGBToLinear();
      col.push(c.r,c.g,c.b);
    }
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const gem=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,fog:false}));
  gem.scale.y=1.48;orb.add(gem);
  const cage=new THREE.Group();orb.add(cage);
  for(let i=0;i<2;i++){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.086+i*.017,.0027,6,48),brass);
    band.rotation.x=i?1.18:-.72;cage.add(band);
  }
  const satellites=Array.from({length:6},(_,i)=>{
    const m=new THREE.Mesh(new THREE.OctahedronGeometry(i%2?.007:.011),brass);
    m.scale.y=2;cage.add(m);return m;
  });
  const flare=new THREE.Mesh(new THREE.PlaneGeometry(.38,.38),sfxMat('#6df9f4',T3.glowTex,.46));
  flare.position.z=-.07;orb.add(flare);
  const track=new THREE.Group();group.add(track);
  const stars=Array.from({length:9},()=>{
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(.006),brass);
    track.add(star);return star;
  });
  return {group,orb,wheel,rose,dial,gem,cage,satellites,folio,flare,track,stars};
}

// 同一套動作驅動選角、場上模型與大招特寫。普通狀態垂腕閱圖，領域時抬腕操控星盤。
function stConduct(anim,props,amount,t,cinematic=false){
  const r=anim.rig,b=r.bones;
  const {group,orb,wheel,rose,dial,gem,cage,satellites,folio,flare,track,stars}=props;
  const action=anim.act;
  const alive=!anim.dead&&action?.kind!=='death';
  group.visible=alive;wheel.visible=alive&&amount>.002;
  if(!alive)return;
  const phase=action?clamp(action.t/action.def.dur,0,1):0;
  const cast=action?.kind.startsWith('stone:');
  const beat=cast?Math.sin(Math.PI*phase)**2:0;
  const send=cast?Math.sin(2*Math.PI*phase)*beat:0;
  const breath=Math.sin(1.65*t), cycle=Math.sin(2.45*t);
  const glance=stSmooth((Math.sin(t*1.33)-.16)/.8);
  // 手掌先抬起，再放平劃弧，晶石比手腕慢半拍；反擊會接管這段動作。
  const sweep=cinematic?0:amount*(1-beat);
  const reach=sweep*stSmooth((Math.sin(t*1.52-.8)+.38)/1.38);
  const mix=(a,b)=>a+(b-a)*amount;
  const set=(k,v)=>{b[k].rotation.z=b[k].userData.rest+v;};
  // 收筆靠胸，右側手腕托住縮尺圖。反擊時先收手、再朝目標送出。
  set('armUL',mix(-.16,.155)+.046*breath+.12*send+.085*reach);
  set('armLL',mix(-.43+.23*glance,.17*cycle+.24)+.36*send-.1*beat-.52*reach);
  set('handL',mix(.28,-.24)-.1*cycle-.31*send+.36*reach);
  set('skirt',-.036+(.036+.047*amount)*Math.sin(t*2.3)+.02*Math.sin(t*4.3)+.066*beat);
  if(!action||cast){
    set('head',mix(-.135*glance,.065*cycle)+.022*breath-.09*beat-.082*reach);
    set('spine',mix(-.045-.029*glance,.04)+.014*breath-.077*beat);
    r.mesh.position.y=0;
  }
  // 以掌心而非胸口為道具原點，跟隨肘、腕和上身動作。
  r.mesh.updateWorldMatrix(true,true);
  group.position.copy(r.mesh.worldToLocal(b.handL.localToWorld(new THREE.Vector3(.036,.013,.012))));
  const open=stSmooth(amount);
  folio.visible=open<.99;
  folio.material.opacity=(1-open)*.94;
  folio.position.set(.003,.069+.011*breath,.012);
  folio.rotation.set(-1.03+.38*glance,.32*Math.sin(t),.09*cycle);
  orb.visible=open>.001;
  orb.scale.setScalar(open*(1+beat*.36));
  const lead=sweep*stSmooth((Math.sin(1.52*t-1.2)+.38)/1.38);
  orb.position.set(.012+.06*beat+.119*lead,.144+.019*cycle+.038*beat+.067*Math.sin(lead*Math.PI),.016);
  track.visible=open>.01;
  stars.forEach((star,i)=>{
    const k=(i+1)/10;
    star.position.set(orb.position.x*k+.018*Math.sin(k*Math.PI)*cycle,orb.position.y*k*k,.014);
    const flash=.5+.5*Math.cos(t*6-k*5);
    star.scale.set(.62,1.42,.62).multiplyScalar(open*(.36+.72*flash));
  });
  gem.rotation.y=t*1.9+beat*1.6;
  cage.rotation.set(.23*breath,t*.64,.39*Math.sin(t*1.4));
  satellites.forEach((m,i)=>{
    const a=i*Math.PI/3+t*.84,d=.11+.038*beat;
    m.position.set(Math.cos(a)*d,Math.sin(a)*d,.025*Math.sin(a*2));
    m.rotation.z=a-Math.PI/2;
  });
  flare.material.opacity=.49+.1*breath+.26*beat;
  wheel.scale.setScalar(.53+.47*open+.062*beat+.043*reach);
  wheel.position.y=.64*(1-wheel.scale.y);
  rose.rotation.z=.14*t+.17*beat;
  rose.material.opacity=open*((cinematic?.91:.68)+.055*cycle);
  dial.rotation.z=-t*.23;
  dial.material.opacity=open*(.36+.18*beat);
}
function stoneStanceFX(a,u,dt,gold){
  const active=gold||u.alive&&performance.now()<(u.stHold||0);
  if(!a.jewel){
    a.jewel=stJewel(a.rig);a.rig.mesh.add(a.jewel.group);
  }
  a.hold=clamp((a.hold||0)+(active?1:-1)*dt*timeScale()*1.85,0,1);
  if(!u.alive)a.hold=0;
  stConduct(a.anim,a.jewel,stSmooth(a.hold),T3.t);
  a.hudTop=1+.14*a.hold;
}

// 選角與標題沒有戰鬥單位，仍呈現專屬的閱圖動作。
T3.hooks.push(()=>{
  if(T3.mode==='battle')return;
  for(const a of T3.actors.values()){
    if(a.key!=='stone'||!a.anim||SKINS[a.rk]?.rarity)continue;
    if(!a.jewel){
      a.jewel=stJewel(a.rig);a.rig.mesh.add(a.jewel.group);
    }
    stConduct(a.anim,a.jewel,0,T3.t);
  }
});
// 大招期間的反擊傷害拆成多段顯示，總和不變；跳字時間對準每根岩柱落地（hud.js 比這個檔晚載入，等全部載完再包 floatText）
const ST_HITS=4;
addEventListener('DOMContentLoaded',()=>{ let split=0; const _hit=stoneHit; stoneHit=function(c,e,mult,label){ split=hasBuff(c,'stUlt')&&vfxOn()?(label==='替代工程'?ST_HITS+2:ST_HITS):0; try{ return _hit(c,e,mult,label); } finally{ split=0; } };
  const _f=floatText; floatText=function(u,txt,cls){ const n=split, m=n&&/counter/.test(cls||'')&&/^(\D*)(\d+)$/.exec(txt); if(!m||+m[2]<n) return _f(u,txt,cls); split=0; fxCount++;
    const tot=+m[2], part=Math.floor(tot/(n+1)); ST_RAIN(n).forEach((ms,i)=>{ const last=i===n-1; vfxLater(ms,()=>_f(u,(last?m[1]:'')+(last?tot-part*(n-1):part),last?cls:'counter multi')); }); }; });
// 替代工程：六塊石盾排成弧形擋在面前，敵方每打一下碎一塊
function stoneWall(a,u,dt){ const n=u.alive&&u.subOn?u.subLayers:0; if(!a.wall){ if(!n) return; a.wall=[]; a.wallN=0; for(let i=0;i<6;i++){ const g=new THREE.Group(), m=stoneCube(.07,.6,.26,1.35), b=new THREE.Mesh(new THREE.BoxGeometry(.1,.68,.32),stoneGhostMat()); g.add(m,b); g.userData={q:0,m,b}; a.extra.add(g); a.wall.push(g); } }
  if(n<a.wallN) for(let i=n;i<a.wallN;i++){ const g=a.wall[i], w=g.getWorldPosition(new THREE.Vector3()); stoneDebris(w.x,w.y,w.z,6,2.2); cfFlash(w,'#ffb52e',.9,.2); } a.wallN=n;
  a.wall.forEach((g,i)=>{ const d=g.userData, t=(i-2.5)*.46, want=i<n?1:0; d.q+=(want-d.q)*Math.min(1,dt*(want?4:16)); g.visible=d.q>.02; g.position.set(Math.cos(t)*1.12,.75+Math.sin(T3.t*2+i)*.03,Math.sin(t)*1.25+.1); g.rotation.y=-t; g.scale.setScalar(Math.max(.01,d.q)); d.m.visible=d.q>.75; d.b.material.opacity=d.q>.75?.25:.9; }); }
// 領域：藍圖由左到右畫出來 → 巨城從地底升起 → 地面格線轉金；增益結束後沉回去
function stoneDomain(a,u,dt,gold){ const now=performance.now(), on=u.alive&&(gold||now<(u.stHold||0)), D=a.city; if(!D){ if(!on) return;
    const g=new THREE.Group(), W=17, H=W*896/1536, pl=(tex,o)=>new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,fog:false,...o}));
    const lt=stoneCitadel(true), sky=new THREE.Mesh(new THREE.PlaneGeometry(70,40),new THREE.MeshBasicMaterial({color:'#04121c',transparent:true,opacity:0,depthWrite:false,fog:false})), line=pl(lt,{blending:THREE.AdditiveBlending}), city=pl(stoneCitadel(false),{color:'#f9f4ff'}), grid=new THREE.Mesh(new THREE.PlaneGeometry(19,19),sfxMat(ST_LINE,stoneGrid(),0));
    sky.position.set(0,6,-5.6); city.position.set(0,-H,-5.3); line.position.set(0,H/2-.1,-5.2); grid.rotation.x=-Math.PI/2; grid.position.set(0,.03,-.5); [sky,city,line,grid].forEach((m,i)=>{ m.renderOrder=-30+i; g.add(m); }); a.extra.add(g); a.city={g,sky,line,city,grid,H,W,q:0,rise:0,t:0}; return; }
  D.g.position.set(-a.extra.position.x,0,-a.extra.position.z);
  const t=(now-(u.stCity||0))/1000/cfLife(1), building=u.stCity&&t<1.15, E=(v,w,s)=>v+(w-v)*Math.min(1,dt*s); if(on&&!D.was) D.rise=0; D.was=on;
  D.q=E(D.q,on&&t>0?1:0,on?4:2.2); D.rise=E(D.rise,on&&!building?1:0,on?5:2.5); D.g.visible=D.q>.01;
  const rv=building?clamp(t/.95,.001,1):1; D.line.scale.x=rv; D.line.material.map.repeat.x=rv; D.line.position.x=-D.W/2*(1-rv);   // 線稿由左往右畫
  D.line.material.opacity=D.q*(building?1:.95-.85*D.rise); D.sky.material.opacity=D.q*.88; D.sky.material.color.set('#04141f').lerp(new THREE.Color('#091628'),D.rise);
  D.city.position.y=D.H/2-.1-(1-D.rise)*D.H*.95; D.city.material.opacity=Math.min(.54,D.q*.72)*(D.rise>.02?1:0);
  D.grid.material.opacity=D.q*(.19+.04*Math.sin(T3.t*2)); D.grid.material.color.set(ST_LINE).lerp(new THREE.Color('#dbdcff'),D.rise);
  D.t+=dt; if(on&&D.rise>.9&&D.t>.18){ D.t=0; sfxParticles(2,'#ffc04a',.13,2.2,()=>({p:[rnd2(-7,7),.1,rnd2(-3.5,2)],v:[rnd2(-.1,.1),rnd2(.5,1.1),0]}),{}); } }
// 石之基礎・附加：領域裡的金色裂縫在目標腳下爆開
(function(){ const _raw=rawDamage; rawDamage=function(src,tgt,amt,label){ const r=_raw(src,tgt,amt,label);
  if((label==='大地工程・附加'||label==='石之基礎・附加')&&amt>0&&vfxOn()){ fxCount++; requestAnimationFrame(()=>{ sfxInit(); if(CHARFX.stone.finish?.(src,tgt)) return; const g=stagePoint(tgt,0), p=stagePoint(tgt,.45); if(!g) return; if(cfOnce('stFinal')){ stagePlay(src,'stone:slam'); threeShake(.7); } for(let i=0;i<7;i++){ const a=i/7*6.28; cfCrack(g,{x:g.x+Math.cos(a)*1.9,z:g.z+Math.sin(a)*1.1},ST_GOLD,.9,.1); } cfFlash(p,'#ff9a10',3,.4); cfBurst(g,'#ffc04a',36,5,.24); stoneDebris(g.x,.3,g.z,8,4); fxRing(g,ST_GOLD,4.5,.6); stagePlay(tgt,'crit'); }); } return r; }; })();

// ====================== 造型：戲幕小丑（SKINS.stone_clown） ======================
// 同一套動作與時機，只換貼圖與配色：大理石柱→黑白菱格柱、石塊→撲克牌、彩窗→馬戲轉盤、巨城→馬戲大帳篷，命中時噴撲克牌與紅緞帶。
const stClown=()=>typeof skinOf==='function'&&skinOf('stone')==='stone_clown';
let stThemeNow=false;
function stThemeSync(){ const c=stClown(); if(c===stThemeNow) return; stThemeNow=c;
  ST_LINE=c?'#f3ede4':'#87d8cc'; ST_GOLD=c?'#e2384a':'#efb961';
  for(const k in ST_MAT) delete ST_MAT[k]; for(const k in ST_PMAT) delete ST_PMAT[k]; stStoneMaterial.cache=[]; ST_CHIP.length=0; }
const stHarl=(g,W,H,n,a='#f4efe6',b='#16121a')=>{ g.fillStyle=a; g.fillRect(0,0,W,H); const cw=W/n, ch=cw*1.6; g.fillStyle=b;
  for(let y=-1;y<H/ch+1;y++) for(let x=-1;x<n+1;x++){ if((x+y)%2) continue; const cx=x*cw+cw/2, cy=y*ch+ch/2; g.beginPath(); g.moveTo(cx,cy-ch/2); g.lineTo(cx+cw/2,cy); g.lineTo(cx,cy+ch/2); g.lineTo(cx-cw/2,cy); g.fill(); }
  g.strokeStyle='#c9a24a'; g.lineWidth=2; for(let y=-1;y<H/ch+1;y++) for(let x=-1;x<n+1;x++){ const cx=x*cw+cw/2, cy=y*ch+ch/2; g.beginPath(); g.moveTo(cx,cy-ch/2); g.lineTo(cx+cw/2,cy); g.lineTo(cx,cy+ch/2); g.lineTo(cx-cw/2,cy); g.closePath(); g.stroke(); } };
const stSuit=(g,x,y,r,k,col)=>{ g.fillStyle=col; g.beginPath();
  if(k===0){ g.moveTo(x,y-r); g.lineTo(x+r*.7,y); g.lineTo(x,y+r); g.lineTo(x-r*.7,y); }                                   // 方塊
  else if(k===1){ g.moveTo(x,y+r); g.bezierCurveTo(x-r*1.4,y-r*.1,x-r*.6,y-r*1.2,x,y-r*.45); g.bezierCurveTo(x+r*.6,y-r*1.2,x+r*1.4,y-r*.1,x,y+r); }   // 紅心
  else { g.moveTo(x,y-r); g.bezierCurveTo(x+r*1.4,y,x+r*.6,y+r*1.1,x,y+r*.4); g.bezierCurveTo(x-r*.6,y+r*1.1,x-r*1.4,y,x,y-r); g.fillRect(x-r*.12,y+r*.2,r*.24,r*.8); }   // 黑桃
  g.fill(); };
const stCard=(g,W,H,back)=>{ g.fillStyle=back?'#a3172a':'#fbf8f2'; g.fillRect(0,0,W,H); g.strokeStyle=back?'#f1d48a':'#1a1418'; g.lineWidth=W*.05; g.strokeRect(W*.06,W*.06,W*.88,H-W*.12);
  if(back){ g.save(); g.beginPath(); g.rect(W*.12,W*.12,W*.76,H-W*.24); g.clip(); g.globalAlpha=.35; stHarl(g,W,H,6,'#a3172a','#f1d48a'); g.restore(); return; }
  stSuit(g,W/2,H/2,W*.26,(W+H)%3,(W+H)%3===2?'#16121a':'#d8283a'); stSuit(g,W*.2,H*.13,W*.09,1,'#d8283a'); stSuit(g,W*.8,H*.87,W*.09,2,'#16121a'); };
const ST_CLOWN_TEX={
  stMarble:(g,W,H)=>{ stHarl(g,W,H,4); g.fillStyle='#d8283a'; g.fillRect(0,0,W,14); g.fillRect(0,H-14,W,14); },
  stFace:(g,W,H)=>stCard(g,W,H,false),
  stLimestone:(g,W,H)=>{ stHarl(g,W,H,4,'#faf7f1','#2a2228'); g.strokeStyle='#d8283a'; g.lineWidth=6; g.strokeRect(4,4,W-8,H-8); },
  stFolio:(g,W,H)=>stCard(g,W,H,true),
  stRoseGlass:(g,W,H)=>{ g.translate(W/2,H/2); const R=W*.42;
    for(let i=0;i<16;i++){ g.fillStyle=i%2?'#16121a':(i%4?'#f4efe6':'#d8283a'); g.beginPath(); g.moveTo(0,0); g.arc(0,0,R,i*Math.PI/8,(i+1)*Math.PI/8); g.fill(); }
    g.strokeStyle='#e9c46a'; g.lineWidth=8; g.beginPath(); g.arc(0,0,R,0,6.29); g.stroke(); g.lineWidth=3; g.beginPath(); g.arc(0,0,R*.36,0,6.29); g.stroke();
    for(let i=0;i<16;i++){ g.rotate(Math.PI/8); g.fillStyle='#ffe7a3'; g.beginPath(); g.arc(0,-R-12,7,0,6.29); g.fill(); }
    g.fillStyle='#f4efe6'; g.beginPath(); g.arc(0,0,R*.3,0,6.29); g.fill(); stSuit(g,0,0,R*.17,1,'#d8283a'); },
  stCity:(g,W,H)=>stTents(g,W,H,false), stCityL:(g,W,H)=>stTents(g,W,H,true),
  stElevation:(g,W,H)=>{ const r=g.createRadialGradient(W/2,H*.45,20,W/2,H*.5,W*.6); r.addColorStop(0,'#5c1a26'); r.addColorStop(.5,'#2a0d14'); r.addColorStop(1,'#0a0507'); g.fillStyle=r; g.fillRect(0,0,W,H);
    for(let i=0;i<14;i++){ const x=i*W/13; const c=g.createLinearGradient(x-50,0,x+50,0); c.addColorStop(0,'#3a0b14'); c.addColorStop(.5,'#8e1a2b'); c.addColorStop(1,'#3a0b14'); g.fillStyle=c; g.globalAlpha=i===0||i===13?.95:.18; g.fillRect(x-60,0,120,H); }
    g.globalAlpha=.5; const s=g.createRadialGradient(W/2,H*.2,0,W/2,H*.6,H*.7); s.addColorStop(0,'#fff3d6'); s.addColorStop(1,'#fff3d600'); g.fillStyle=s; g.beginPath(); g.moveTo(W/2-60,0); g.lineTo(W/2+60,0); g.lineTo(W/2+380,H); g.lineTo(W/2-380,H); g.fill(); g.globalAlpha=1; },
  stBP:true, stDial:true, stGrid:true,
};
// 馬戲大帳篷剪影（取代巨城）
function stTents(g,W,H,line){
  const tent=(x,w,h,col)=>{ const y=H-40; g.save(); g.beginPath(); g.moveTo(x-w/2,y); g.lineTo(x-w/2,y-h*.42); g.quadraticCurveTo(x-w*.2,y-h*.62,x,y-h); g.quadraticCurveTo(x+w*.2,y-h*.62,x+w/2,y-h*.42); g.lineTo(x+w/2,y); g.closePath();
    if(line){ g.strokeStyle=ST_LINE; g.lineWidth=3; g.stroke(); }
    else { g.clip(); for(let i=-8;i<8;i++){ g.fillStyle=i%2?'#f2ece2':col; g.beginPath(); g.moveTo(x,y-h); g.lineTo(x+i*w/8,y+4); g.lineTo(x+(i+1)*w/8,y+4); g.fill(); } }
    g.restore(); g.strokeStyle=line?ST_LINE:'#e9c46a'; g.lineWidth=line?2:4; g.beginPath(); g.moveTo(x,y-h); g.lineTo(x,y-h-60); g.stroke();
    g.fillStyle=line?ST_LINE:'#d8283a'; g.beginPath(); g.moveTo(x,y-h-60); g.lineTo(x+46,y-h-48); g.lineTo(x,y-h-36); g.fill(); };
  tent(260,360,420,'#2a2228'); tent(1280,360,440,'#2a2228'); tent(560,420,560,'#d8283a'); tent(980,420,580,'#d8283a'); tent(768,640,820,'#16121a');
  if(!line){ g.strokeStyle='#e9c46a'; g.lineWidth=2; g.setLineDash([2,14]); g.beginPath(); g.moveTo(60,140); g.quadraticCurveTo(768,40,1476,140); g.stroke(); g.setLineDash([]); }
}
{ const base=cfTex; cfTex=function(name,w,h,draw){ const o=stClown()&&ST_CLOWN_TEX[name]; return o?base('clown_'+name,w,h,o===true?draw:o):base(name,w,h,draw); }; }
// 命中時噴出的撲克牌、紅緞帶與彩紙
function stClownPop(p,n=6){ if(!p) return; for(let i=0;i<(T3.mobile?Math.ceil(n/2):n);i++){ const back=Math.random()<.35, m=new THREE.Mesh(new THREE.PlaneGeometry(.2,.3),new THREE.MeshBasicMaterial({map:cfTex(back?'clownCardB':'clownCard'+(i%3),64+(back?0:i%3),96,(g,W,H)=>stCard(g,W,H,back)),side:THREE.DoubleSide,transparent:true,fog:false}));
    const a=rnd2(0,6.28), sp=rnd2(1.6,3.4), vx=Math.cos(a)*sp, vz=Math.sin(a)*.6, vy=rnd2(2.2,4.4), w=rnd2(-12,12);
    cfFx(m,1.05,k=>{ const t=k*1.05; m.position.set(p.x+vx*t,Math.max(.05,p.y+.4+vy*t-6*t*t),p.z+.4+vz*t); m.rotation.set(w*t*.6,w*t,w*t*.3); m.material.opacity=k>.75?(1-k)/.25:1; }); }
  cfBurst(p,'#d8283a',n+4,3,.18,{grav:7}); cfBurst(p,'#f4efe6',n,2.6,.14,{grav:7}); }
// 施法時頭上浮出的白面具
function stClownMask(p){ if(!p) return; const m=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:cfTex('clownMask',256,256,g=>{ g.translate(128,128);
    g.fillStyle='#f7f3ec'; g.beginPath(); g.ellipse(0,0,86,110,0,0,6.29); g.fill(); g.strokeStyle='#1a1418'; g.lineWidth=6; g.stroke();
    g.fillStyle='#1a1418'; g.beginPath(); g.ellipse(-36,-22,20,11,-.3,0,6.29); g.ellipse(36,-22,20,11,.3,0,6.29); g.fill();
    g.lineWidth=7; g.beginPath(); g.arc(0,20,46,.25,Math.PI-.25); g.stroke(); stSuit(g,-40,22,12,0,'#d8283a'); }),transparent:true,side:THREE.DoubleSide,fog:false,depthWrite:false}));
  cfFx(m,1.1,k=>{ m.position.set(p.x,p.y+.3+k*.9,p.z+.3); m.scale.setScalar(.6+stEase(k*2)*.6); m.material.opacity=k<.15?k/.15:k>.7?(1-k)/.3:1; m.rotation.y=Math.sin(k*6)*.4; }); }
{ const F=CHARFX.stone, cast=F.cast, hit=F.hit, frame=F.frame;
  for(const k of Object.keys(cast)){ const f=cast[k]; cast[k]=function(c){ stThemeSync(); const r=f.apply(this,arguments); if(stClown()){ stClownMask(stagePoint(c,.95)); vfxLater(260,()=>stClownPop(stagePoint(c,.5),k==='stUlt'?12:6)); } return r; }; }
  F.hit=function(src,tgt){ stThemeSync(); const r=hit.apply(this,arguments); if(r&&stClown()){ const gold=hasBuff(src,'stUlt'); vfxLater(gold?250:235,()=>stClownPop(stagePoint(tgt,.3),gold?4:6)); if(gold) vfxLater(ST_RAIN(ST_HITS).pop(),()=>stClownPop(stagePoint(tgt,.3),10)); } return r; };
  F.frame=function(){ stThemeSync(); return frame.apply(this,arguments); }; }

;
'use strict';
// 溫芙蕾那：舉杯、潑酒、化羽。手動與晶化自動大招共用完整演出。
(()=>{
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),red='#ed103e',gold='#ffbb74',tau=2*Math.PI;
const ease=(t,a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k);};
const wind={armLL:.135,head:.056,spine:.055,x:-.038};
const pour={armUL:.019,armLL:-.342,handL:-.38,head:-.08,spine:-.095,x:.058,skirt:.066,glow:.56};
Object.assign(ANIM,{
  'wf:spill':{dur:.76,keys:[[0,{}],[.21,wind],[.4,pour],[.56,{armLL:-.22,handL:-.25,spine:-.04}],[1,{}]]},
  'wf:split':{dur:.88,keys:[[0,{}],[.15,{armLL:-.16,head:-.065,sy:.97}],
    [.34,{armLL:.17,handL:-.31,spine:.054,y:.062,glow:.82}],
    [.6,{armLL:-.09,head:.09,skirt:-.06}],[1,{}]]},
  'wf:toast':{dur:5.48,keys:[[0,{}],[.1,{armLL:.12,handL:-.16,head:-.084,spine:.032}],
    [.157,{armLL:.18,handL:-.23,head:.047,spine:.035}],
    [.2,{...pour,armLL:-.38,handL:-.62}],[.26,{armLL:-.28,handL:-.43,head:.135}],
    [.52,{head:.11}],[.81,{armLL:-.13,head:-.11}],
    [.86,{head:.045,armLL:.135,handL:-.15}],[.92,{head:-.094,armLL:.048,glow:.48}],[1,{}]]}
});
let textures,front,requested=false,active;
function setBird(url,frontal=false){
  new THREE.TextureLoader().load(url,t=>{
    const slice=(y,h)=>{
      const tex=t.clone();tex.repeat.set(1,h/1254);tex.offset.y=1-(y+h)/1254;
      tex.encoding=THREE.sRGBEncoding;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;T3.warm?.(tex);return tex;
    };
    t.dispose();   // 只用切好的
    if(frontal)front=[slice(0,670),slice(680,574)];else textures=[slice(0,514),slice(550,704)];
  });
}
function frame(a,u){
  if(!requested){
    requested=true;
    const s=document.createElement('script');s.src='assets/bg/wenfu-raven.js';document.head.appendChild(s);
  }
  const t=a.anim.t;
  a.anim.poseK=1;a.anim.pose={armLL:.023*Math.sin(t*1.6),handL:-.04*Math.sin(t*1.6),skirt:.023*Math.cos(t*1.85),head:.02*Math.cos(t)};
}
function rim(c){
  const hand=actorOf(c)?.rig?.bones.handL;
  return hand?hand.localToWorld(V(64/1536,150/1536,.055)):stagePoint(c,.85);
}
function feather(){
  return cfTex('wfFeather',80,208,g=>{
    g.fillStyle='#220b1b';g.strokeStyle='#d02342';g.lineWidth=3;
    g.beginPath();g.moveTo(62,196);g.bezierCurveTo(4,136,-11,56,63,5);g.quadraticCurveTo(89,93,62,196);g.fill();g.stroke();
    g.beginPath();g.moveTo(67,203);g.quadraticCurveTo(27,108,60,16);g.strokeStyle='#f89767';g.stroke();
  });
}
function scatter(p,n){
  cfFlutter(feather(),n,.38,.87,()=>{
    const a=rnd2(0,tau),r=rnd2(1.2,3.8);
    return {p:[p.x,p.y,p.z+.26],v:[r*Math.cos(a),1.6+r*Math.sin(a),rnd2(-1,1)]};
  },{grav:6,aspect:.39});
}
// 酒液沿拋物線拉出帶有高光的尾跡。
function stream(a,b,h,life,width){
  const n=32,idx=[];
  for(let i=0;i<n;i++){const j=i*2;idx.push(j,j+1,j+2,j+1,j+2,j+3);}
  for(const [color,w,dy] of [['#66031d',1,0],['#f31648',.61,.29],['#ffd0a0',.087,.68]]){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array((n+1)*6),3);
    geo.setAttribute('position',pos);geo.setIndex(idx);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,depthWrite:false,fog:false}));
    m.frustumCulled=false;
    cfFx(m,life,k=>{
      for(let i=0;i<=n;i++){
        const f=i/n,q=clamp(k*1.55-.55*(1-f),0,1);
        const r=width*Math.sin(Math.PI*f)*(.78+.18*Math.cos(24*q-7*k));
        const x=a.x+(b.x-a.x)*q,y=a.y+(b.y-a.y)*q+h*Math.sin(q*Math.PI)+r*dy,z=a.z+(b.z-a.z)*q;
        const dx=b.x-a.x,dyPath=b.y-a.y+h*Math.PI*Math.cos(q*Math.PI);
        const kWidth=r*w/(Math.hypot(dx,dyPath)||1);
        pos.setXYZ(i*2,x+dyPath*kWidth,y-dx*kWidth,z);pos.setXYZ(i*2+1,x-dyPath*kWidth,y+dx*kWidth,z);
      }
      pos.needsUpdate=true;m.material.opacity=1-ease(k,.69,1);
    },6100+Math.round(dy*10));
  }
}
function impact(c,tgt,hurt,big){
  const b=stagePoint(tgt,.5);if(!b)return;
  hurt();cfFlash(b,red,big?1.62:1.32);cfBurst(b,red,big?19:14,3.6,.125);scatter(b,big?10:5);
  if(big){
    fxRing(b,red,3.7,cfLife(.58));
    const p=stagePoint(c,.56);
    if(p)cfFlow(b,p,gold,13,.6);
  }
}
function hit(c,tgt,opt,hurt){
  const a=rim(c),b=stagePoint(tgt,.52);
  if(!a||!b)return false;
  if(opt.ult){
    impact(c,tgt,hurt,true);return true;
  }
  if(!['wS1','wS2'].includes(opt.skey))return false;
  const split=opt.skey==='wS2',victim=actorOf(tgt);
  stream(a,b,split?1.96:.55,.39,split?.095:.15);
  if(split)cfSprite(feather(),.66,.27,(k,s)=>{
    s.position.copy(a).lerp(b,k);s.position.y+=1.96*Math.sin(k*Math.PI);s.material.rotation=-Math.PI*k;
  },{aspect:.37});
  vfxLater(237,()=>{if(T3.mode==='battle'&&actorOf(tgt)===victim)impact(c,tgt,hurt,false);});
  return true;
}
// 左右翼各有肩、腕兩段，羽尖滯後於肩部。翼根位於原圖 (1178,1090)。
function raven(root){
  const body=new THREE.Group();root.add(body);
  const part=(tex,w,h,order,segments=1)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,segments,1),
      new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,
        side:THREE.DoubleSide,fog:false}));
    m.renderOrder=order;m.frustumCulled=false;body.add(m);return m;
  };
  const chest=part(textures[0],3.6,1.476,5200);
  const wings=[-1,1].map(d=>{
    const m=part(textures[1],3.4,1.91,d===1?5300:5100,24);
    m.geometry.translate(-1.49,.51,0);m.position.set(.44,.07,d*.08);
    const pos=m.geometry.attributes.position,base=pos.array.slice();
    if(d<0)m.material.color.set('#ae819d');
    return {m,d,pos,base};
  });
  return (p,size,angle,t,dive,fade)=>{
    body.position.copy(p);body.scale.setScalar(size);body.rotation.z=angle;
    chest.material.opacity=fade;
    for(const {m,d,pos,base} of wings){
      const phase=7.7*t+.22*d;
      const lift=.32+.77*Math.sin(phase);
      m.rotation.z=(-.19-.54*lift)*(1-dive)+.18*dive;
      m.rotation.x=d*(.86-.55*lift)*(1-dive)+d*1.23*dive;
      for(let i=0;i<pos.count;i++){
        const x=base[i*3],k=Math.max(0,-x-1.07);
        pos.setY(i,base[i*3+1]+k*k*.18*Math.sin(phase-1.52)*(1-dive));
      }
      pos.needsUpdate=true;m.material.opacity=fade;
    }
  };
}

// 正面迎擊。翼面沿翼根旋轉，兩段飛羽的相位比肩部稍晚。
function apparition(root){
  const group=new THREE.Group();root.add(group);
  function part(w,h,map,order){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,32,2),new THREE.MeshBasicMaterial({
      map,transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false}));
    group.add(m);m.renderOrder=order;return m;
  }
  const head=part(3.65,1.95,front[0],4900);
  const wings=[-1,1].map(side=>{
    const m=part(3.14,1.46,front[1],4750);
    m.geometry.translate(-1.4,-.13,0);
    m.scale.x=-side;m.position.set(side*.56,-.02,-.18);
    const pos=m.geometry.attributes.position;
    return {m,side,pos,base:pos.array.slice()};
  });
  return (center,t,alpha,scale)=>{
    const beat=(t-2.32)*7.6;
    group.visible=alpha>.001;
    group.position.copy(center);group.scale.setScalar(scale);
    head.material.opacity=alpha;
    head.position.y=.068*Math.sin(beat);
    head.rotation.z=.096*Math.cos(beat*.74);
    for(const {m,side,pos,base} of wings){
      m.rotation.z=side*(.16+.48*Math.cos(beat));
      m.rotation.y=side*(.19+.61*ease(t,2.98,3.36));
      for(let i=0;i<pos.count;i++){
        const x=-base[3*i],w=Math.max(0,x-1.12);
        pos.setY(i,base[3*i+1]+.27*w*w*Math.sin(beat-.62));
        pos.setZ(i,.34*w*Math.cos(beat-.35));
      }
      pos.needsUpdate=true;m.material.opacity=alpha;
    }
  };
}
// 月蝕中的瞳孔、裂紋和俯衝時的放射線都以同一個消失點繪製。
function eclipse(root){
  const u={aspect:{value:1},fade:{value:0},clock:{value:0},moon:{value:new THREE.Vector2()},
    blind:{value:0},rush:{value:0},breakK:{value:0},flash:{value:0}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
    fragmentShader:`varying vec2 v;uniform float aspect,fade,clock,blind,rush,breakK,flash;uniform vec2 moon;
      float hash(vec2 p){return fract(sin(dot(p,vec2(17.3,85.1)))*43753.5);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 a=vec2(aspect,1.);
        vec2 p=(v-moon)*a/min(1.,aspect);
        float r=length(p),angle=atan(p.y,p.x);
        float R=.215+.135*blind;
        vec2 q=(v*a+vec2(.055*clock,0.))*vec2(4.,12.);
        float mist=noise(q)*.54+noise(q*2.2)*.29+noise(q*5.)*.17;
        vec3 sky=mix(vec3(.026,.008,.051),vec3(.39,.016,.08),exp(-5.*abs(v.y-.24)));
        sky+=vec3(.92,.05,.066)*exp(-4.*r);
        float maria=noise(p*23.)*.6+noise(p*64.)*.4;
        sky=mix(sky,vec3(1.,.23+.62*maria,.18+.33*maria),1.-smoothstep(R-.004,R,r));
        sky=mix(sky,vec3(.085,.008,.045),smoothstep(.47,.91,mist)*.75);
        sky+=vec3(.96,.55,.27)*step(.998,hash(floor(q*24.)));
        float disk=1.-smoothstep(R-.018,R,length(p+vec2((1.-blind)*.76,0.)));
        sky=mix(sky,vec3(.03,.002,.025),disk*blind);
        float rim=abs(r-R+.006*noise(p*45.+clock));
        sky+=vec3(1.,.29,.12)*blind*(.06/(.018+rim));
        float f=fract(angle*2.71+.14*noise(p*21.)+.07*sin(30.*r));
        float fault=exp(-min(f,1.-f)*77.)*smoothstep(.03,.23,r);
        sky+=vec3(1.,.51,.24)*fault*breakK;
        float line=pow(hash(vec2(floor(angle*129.),floor(clock*18.))),5.);
        sky+=vec3(1.,.15,.083)*rush*line*smoothstep(.08,.61,r);
        sky*=.35+.65*smoothstep(0.,.19,v.y);
        gl_FragColor=vec4(sky+vec3(1.,.61,.44)*flash,fade);
      }`
  }));
  m.frustumCulled=false;m.renderOrder=10;root.add(m);return u;
}
function eyeTex(){
  return cfTex('wfEyes',384,176,g=>{
    g.translate(192,88);g.beginPath();g.moveTo(-181,0);
    g.quadraticCurveTo(0,-144,181,0);g.quadraticCurveTo(0,144,-181,0);
    const c=g.createRadialGradient(0,0,2,0,0,147);
    ['#fff9b4','#ff5949','#d00024','#310112','#0e0008'].forEach((s,i)=>c.addColorStop(i/4,s));
    g.fillStyle=c;g.fill();g.strokeStyle='#ec8a4f';g.lineWidth=4;g.stroke();
    g.fillStyle='#170011';g.beginPath();g.ellipse(0,0,15,71,0,0,tau);g.fill();
    g.fillStyle='white';g.beginPath();g.arc(-19,-21,9,0,tau);g.fill();
  });
}
function wine(root){
  const n=T3.mobile?230:540,geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(n*3),3);
  geo.setAttribute('position',pos);
  const s=new THREE.Points(geo,new THREE.PointsMaterial({size:.066,color:'#ff6546',map:T3.glowTex,
    fog:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  s.frustumCulled=false;s.renderOrder=5600;root.add(s);
  return (a,b,t,back)=>{
    s.visible=t>0&&t<1.17;
    if(!s.visible)return;
    for(let i=0;i<n;i++){
      const k=ease(t-i/n*.38,0,.78),ring=Math.sin(k*Math.PI);
      const r=ring*(.04+(i%47)/(back?96:178)),angle=i*2.4+k*9;
      pos.setXYZ(i,a.x+(b.x-a.x)*k+r*Math.sin(angle)+(back?0:.48*ring),
        a.y+(b.y-a.y)*k+ring*(back?.71:.24)+r*Math.cos(angle),a.z+(b.z-a.z)*k+r);
    }
    pos.needsUpdate=true;s.material.opacity=1-ease(t,.81,1.17);
    s.material.color.set(back?gold:'#ff3045');
  };
}

// 酒流從杯沿捲成漩渦，撞擊後化為向外飛散的晶片。
function vortex(root){
  const trails=[];
  for(const [s,color] of [[1,'#98052d'],[-1,'#ec1746'],[.4,'#ffa565']]){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(66*3),3),idx=[];
    for(let i=0;i<64;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2);
    geo.setIndex(idx);geo.setAttribute('position',pos);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false}));
    m.frustumCulled=false;m.renderOrder=4450;root.add(m);trails.push({m,pos,s});
  }
  const pieces=Array.from({length:T3.mobile?17:38},(_,i)=>{
    const geo=new THREE.OctahedronGeometry(1);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:i%4?'#ba1031':'#ffce8e',transparent:true,depthWrite:false,fog:false}));
    m.renderOrder=6250;root.add(m);
    return {m,a:i*2.4,r:rnd2(1.1,3.6),size:rnd2(.061,.23)};
  });
  return (a,b,dest,t)=>{
    for(const {m,pos,s} of trails){
      m.visible=t>1&&t<2.07;
      if(!m.visible)continue;
      for(let i=0;i<=32;i++){
        const f=i/32,k=ease(t-.34*(1-f),1,1.73),angle=8*k+2*s;
        const swell=Math.sin(k*Math.PI),x=a.x+(b.x-a.x)*k+swell*(.47+.29*Math.cos(angle));
        const y=a.y+(b.y-a.y)*k+swell*(.3+.21*Math.sin(angle));
        const z=a.z+(b.z-a.z)*k+.24*Math.sin(angle)*swell;
        const w=Math.sin(f*Math.PI)*swell*(s===1?.079:.028);
        pos.setXYZ(i*2,x-w,y+w*.32,z);pos.setXYZ(i*2+1,x+w,y-w*.32,z);
      }
      pos.needsUpdate=true;
    }
    const k=ease(t,hitAt-.04,4.73);
    for(const {m,a,r,size} of pieces){
      m.visible=k>0&&k<1;
      if(!m.visible)continue;
      m.position.set(dest.x+r*k*Math.cos(a),dest.y+r*k*Math.sin(a)+.51*Math.sin(k*Math.PI),dest.z+.5+k);
      m.scale.set(size*.24,size,.022);m.rotation.set(k*5,a+k*4,a-1.57);
      m.material.opacity=1-k*k;
    }
  };
}
const hitAt=4.23,end=5.48;
function finale(c){
  active?.stop();
  const actor=actorOf(c),targets=E().map(e=>stagePoint(e,.54)).filter(Boolean);
  if(!actor||!targets.length)return;
  const dest=targets.reduce((s,p)=>s.add(p),V()).multiplyScalar(1/targets.length);
  const origin=stagePoint(c,.54),root=new THREE.Group();
  T3.scene.add(root);

  const speed=timeScale(),start=performance.now(),ms=end*1000/speed;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky=eclipse(root),span=Math.max(...targets.map(p=>Math.abs(p.x-dest.x)))*2+2.2;
  const actors=[...T3.actors.values()].map(a=>({a,vis:a.extra?.visible,
    layers:(a.rig?.meshes||[]).map(m=>[m.material,m.material.opacity])}));
  const ui=['game','huds','banner','fx'].map(id=>$(id).animate([
    {opacity:1},{opacity:0,offset:.08},{opacity:0,offset:.86},{opacity:1}
  ],ms));
  stagePlay(c,'wf:toast');
  const pool=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.ringTex,color:red,transparent:true,depthWrite:false}));
  pool.renderOrder=90;root.add(pool);
  const motes=Array.from({length:T3.mobile?20:39},(_,i)=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:feather(),transparent:true,depthWrite:false}));
    s.renderOrder=5600;root.add(s);return {s,a:tau*i/39,r:rnd2(.28,1.72)};
  });
  const eyes=Array.from({length:6},(_,i)=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:eyeTex(),transparent:true,depthWrite:false,depthTest:false,fog:false}));
    s.renderOrder=4300;root.add(s);return s;
  });
  const liquid=wine(root),spiral=vortex(root);
  let bird,mask,launch,struck=false;
  const crest=origin.clone().lerp(dest,.37);crest.y=3.54;
  const fall=dest.clone().add(V(-3.3,2.76,.18));
  function tick(){
    const t=(performance.now()-start)*speed/1000;
    if(t>=end||T3.mode!=='battle'||actorOf(c)!==actor){stop();return;}
    const fade=ease(t,0,.32)*(1-ease(t,5.09,end));
    const cam=T3.cam,aspect=cam.aspect;
    const lift=ease(t,1.04,1.78),open=ease(t,2.26,2.66),leap=ease(t,2.91,3.41);
    const cut=t>=3.41,returning=t>=4.67;
    const dive=ease(t,3.44,hitAt);
    const glass=rim(c);
    if(!launch&&t>=1){
      launch=glass.clone();
      cfFlash(launch,red,.63,.19);
    }
    const p=fall.clone().lerp(dest,dive);
    p.y+=.43*Math.sin(Math.PI*dive);
    if(textures&&!bird)bird=raven(root);
    if(front&&!mask)mask=apparition(root);
    const wide=Math.min(1,aspect);
    mask?.(crest,t,open*(cut?0:1),(.51+.44*open+3.53*leap)*(.61+.39*wide));
    const side=still||!front;
    const vanish=1-ease(t,hitAt,4.45);
    const sidePos=side?crest.clone().lerp(dest,dive):p;
    bird?.(sidePos,(side?open:cut?1:0)*(1.03+.26*Math.sin(dive*Math.PI)),-.22-.41*dive,t,dive,vanish);
    if(!still){
      // 三次換鏡：跟酒液上升、迎面衝出羽幕、側面落擊，最後回到杯沿。
      const close=origin.clone().add(V(.178,.54,0));
      const focus=close.lerp(crest,lift);
      let h=THREE.MathUtils.lerp(Math.max(1.27+.83*ease(t,.69,1.13),1.36/aspect),
        Math.max(3.8,3.11/aspect)+.48*open,lift);
      if(cut){
        focus.copy(p).lerp(dest,.37+.63*dive);focus.y+=.24;
        h=THREE.MathUtils.lerp(Math.max(4.8,5.42/aspect),Math.max(4.08,span/aspect),dive);
      }
      if(returning){
        focus.copy(origin).add(V(.19,.46,0));h=Math.max(1.77+.65*ease(t,4.72,end),1.66/aspect);
      }
      const d=h/(2*Math.tan(cam.fov*Math.PI/360));
      cam.position.lerp(focus.clone().add(V(0,.045,d)),fade);
      cam.lookAt(T3.camLook.clone().lerp(focus,fade));
      cam.rotateZ(fade*(returning?-.028:cut?.17*(1-dive):.035-.08*lift));
      cam.updateMatrixWorld();
    }
    const gl=glass.clone().project(cam);
    const moon=sky.moon.value;
    moon.set(.5+gl.x*.5,.5+gl.y*.5).lerp(new THREE.Vector2(.5,.5),lift);
    if(cut)moon.set(returning?.75:.26,.74);
    sky.aspect.value=aspect;sky.clock.value=t;sky.fade.value=fade;
    sky.blind.value=lift*(1-ease(t,4.28,4.67));
    sky.breakK.value=ease(t,2.09,2.49)*(1-ease(t,3.3,3.57))+ease(t,4.15,4.24)*(1-ease(t,4.36,4.63));
    sky.rush.value=still?0:ease(t,2.9,3.32)*(1-ease(t,4.21,4.32));
    sky.flash.value=(still?.05:.46)*[2.39,3.41,hitAt,4.67].reduce((n,b)=>n+Math.exp(-(((t-b)*19)**2)),0);
    for(const {a,layers} of actors){
      const hide=a===actor?(returning?0:lift):a.unit.isAlly?1:1-ease(t,3.42,3.88)*(1-ease(t,4.48,4.67));
      for(const [m,o] of layers)m.opacity=o*(1-fade*hide);
      a.shadow.material.opacity*=1-fade;a.ring.material.opacity*=1-fade;
      if(a.extra&&fade>.04)a.extra.visible=false;
    }
    spiral(launch||glass,crest,dest,t);
    if(t<4.24)liquid(launch||glass,crest,t-1,false);
    else liquid(dest,glass,t-4.23,true);
    eyes.forEach((s,i)=>{
      const dir=i%2?1:-1,row=Math.floor(i/2);
      const k=ease(t,1.52+row*.116,1.81+row*.116)*(1-ease(t,2.29,2.53));
      s.position.copy(crest).add(V(dir*(.46+.155*row),.45-row*.42,.03));
      s.scale.set(.77,.35*k,1);s.material.rotation=dir*.29;s.material.opacity=k;
    });
    pool.position.copy(dest);pool.position.y=.05;
    pool.scale.set(1.7+span*dive,.57+.39*dive,1);pool.material.opacity=ease(t,3.7,4.16)*(1-ease(t,4.35,4.67));
    motes.forEach(({s,a,r},i)=>{
      const q=a+t*1.45,burst=ease(t,4.15,4.62);
      const radius=r*(1.22+leap*1.9-(cut?2.32:0)+burst*2.43);
      s.position.copy(cut?p:crest).add(V(Math.sin(q)*radius,Math.cos(q)*radius,.17*Math.cos(a)));
      s.material.rotation=q*2;s.scale.set(.11,.38,1);
      s.material.opacity=ease(t,1.84,2.39)*(1-ease(t,4.47,4.68));
    });
    if(!struck&&t>=hitAt){
      struck=true;scatter(dest,24);cfFlash(dest,'#ffb878',1.8,.17);
      if(!still)threeShake(.46);
    }
  }
  function stop(){
    clearTimeout(timer);ui.forEach(a=>a.cancel());
    for(const {a,layers,vis} of actors){
      for(const [m,o] of layers)m.opacity=o;
      if(a.extra)a.extra.visible=vis??true;
    }
    T3.scene.remove(root);root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
    active=null;
  }
  const timer=setTimeout(stop,ms+40);active={tick,stop};
}
T3.hooks.push(()=>active?.tick());
CHARFX.wenfu={stageOnly:true,get ultRecovery(){return active?(end-hitAt)*1000:480;},get ultWait(){return vfxOn()?hitAt*1000:1000;},
  cast:{wS1:c=>stagePlay(c,'wf:spill'),wS2:c=>stagePlay(c,'wf:split'),wUlt:finale},hit,frame,setBird};
})();


;
'use strict';
// 毛爾斯以持舵的前臂發力，先後仰再壓低重心。
Object.assign(ANIM,{
  'mors:spin':{dur:.77,keys:[
    [0,{}],[.19,{spine:.085,armLL:-.17,handL:-.09}],
    [.39,{x:.1,spine:-.105,armLL:.23,handL:.13,glow:.7}],
    [.69,{x:.055,armLL:.1,head:-.08}],[1,{}]]},
  'mors:roar':{dur:.78,keys:[
    [0,{}],[.25,{spine:.07,head:.14,sy:1.035,armLL:-.15}],
    [.4,{sy:.935,spine:-.11,x:.075,armLL:.12,head:-.09,glow:.95}],
    [.71,{spine:-.05,head:-.045}],[1,{}]]},
  'mors:ult':{dur:2.86,keys:[
    [0,{}],[.12,{sy:.955,spine:-.07,head:-.09}],
    [.25,{spine:.08,armUL:-.055,armLL:-.31,handL:-.11,head:.12,glow:.55}],
    [.41,{spine:.06,armLL:-.24,head:.06,glow:.75}],
    [.52,{x:-.055,spine:.105,armLL:-.35,sy:.98}],
    [.61,{x:.15,sy:.92,head:-.1,spine:-.135,armLL:.32,handL:.12,glow:1}],
    [.74,{x:.11,spine:-.095,armLL:.2}],[.87,{x:.04,head:.07}],[1,{}]]}
});
const morsFire=(p,n=30,S=1)=>{ sfxParticles(n,'#ff5a1f',.5*S,.8,()=>({p:[p.x+rnd2(-.35,.35)*S,p.y+rnd2(-.5,.3),p.z+.3],v:[rnd2(-.6,.6),rnd2(1,3)*S,0]}),{grow:-.6}); sfxParticles(n*.5,'#ffcf6b',.22,.7,()=>({p:[p.x,p.y,p.z+.35],v:[rnd2(-2,2),rnd2(1,4),0]}),{grav:5}); };
const msHelmTex=()=>cfTex('brassHelm',256,256,g=>{
    g.translate(128,128);
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);
      g.fillStyle='#ffbe54';g.fillRect(-4,-113,8,113);
      g.fillStyle='#fff7bc';g.beginPath();g.arc(0,-112,7,0,7);g.fill();
    }
    for(const r of [18,74,86]){
      g.strokeStyle=r===74?'#f44420':'#ffe498';g.lineWidth=r===74?12:5;
      g.beginPath();g.arc(0,0,r,0,7);g.stroke();
    }
  });
function msHelm(p,size,life){
  if(!p)return;
  cfSprite(msHelmTex(),size,life,(k,s)=>{
    s.position.copy(p);s.position.z+=.26;
    s.scale.setScalar(size*(.16+.84*Math.sin(k*Math.PI)));
    s.material.rotation=5*k;
  });
}
// 弧形帆布的羅盤紋。以頂點位移表現風壓。
function msSail(){
  return cfTex('msCompassSail',384,384,g=>{
    const r=g.createLinearGradient(0,0,384,0);
    ['#601624','#ee4724','#ff9537','#c52022','#520d23'].forEach((c,i)=>r.addColorStop(i/4,c));
    g.fillStyle=r;g.fillRect(0,0,384,384);
    g.strokeStyle='#ffd784';g.lineWidth=9;g.strokeRect(12,12,360,360);
    g.lineWidth=2;
    for(let x=48;x<384;x+=48){g.beginPath();g.moveTo(x,0);g.lineTo(x,384);g.stroke();}
    g.translate(192,192);g.strokeStyle='#fff2ab';g.lineWidth=7;
    for(const r of [86,100]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);
      g.fillStyle=i%2?'#fff1b4':'#ffca46';g.beginPath();
      g.moveTo(0,i%2?-153:-108);g.lineTo(32,-30);g.lineTo(0,0);g.lineTo(-32,-30);g.fill();
    }
  });
}
function msClipper(a,b){
  const ship=new THREE.Group(), sails=[], materials=[];
  function part(geo,color,x,y,z,map=null){
    const mat=new THREE.MeshBasicMaterial({color,map,side:THREE.DoubleSide,transparent:true,depthWrite:false});
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x,y,z);mesh.renderOrder=4300+materials.length;
    ship.add(mesh);materials.push(mat);return mesh;
  }
  const gold='#ffc054', oak='#511921';
  function spar(x,y,u,v,w,z,col){
    const m=part(new THREE.BoxGeometry(Math.hypot(u-x,v-y),w,.06),col,(x+u)/2,(y+v)/2,z);
    m.rotation.z=Math.atan2(v-y,u-x);
  }
  const keel=new THREE.Shape();
  const outline=[[-2,.95],[-1.26,.65],[.85,.6],[2.23,1.08],[1.47,.15],[-1.34,.03],[-1.87,.48]];
  keel.moveTo(...outline[0]);outline.slice(1).forEach(v=>keel.lineTo(...v));keel.closePath();
  part(new THREE.ExtrudeGeometry(keel,{depth:.65,bevelEnabled:false}),oak,0,0,-.34);
  spar(-1.92,.7,1.6,.38,.13,.34,'#ad3521');
  for(let i=1;i<outline.length;i++)spar(...outline[i-1],...outline[i],.052,.39,gold);
  for(let i=0;i<8;i++){
    const x=-1.29+i*.38;
    part(new THREE.CircleGeometry(.09,16),gold,x,.39,.41);
    part(new THREE.CircleGeometry(.063,16),'#461023',x,.39,.42);
    part(new THREE.CircleGeometry(.04,12),'#fff1ab',x,.39,.43);
  }
  spar(-1.42,.15,1.5,.24,.026,.42,gold);
  spar(1.5,.24,2.1,.97,.026,.42,gold);
  spar(1.26,.71,2.65,1.35,.07,.08,gold);
  for(const [x,h,w] of [[-1.26,2.38,.93],[-.13,3.12,1.4],[1.03,2.17,.86]]){
    spar(x,.56,x,h,.067,0,gold);
    spar(x,h,x-.77,.7,.016,.01,'#ffd592');
    for(let j=0;j<2;j++){
      const width=w*(j?.72:1), height=(h-.97)*(j?.37:.56), y=j?h-.18:.83+height;
      spar(x-width*.55,y,x+width*.55,y,.052,.12,gold);
      const cloth=part(new THREE.PlaneGeometry(width,height,12,8),'#ffffff',x,y-height/2,.16,msSail());
      sails.push({attr:cloth.geometry.attributes.position,uv:cloth.geometry.attributes.uv,width,height});
    }
    const flag=new THREE.Shape();
    flag.moveTo(0,.05);flag.lineTo(-.68,-.03);flag.lineTo(-.47,-.11);
    flag.lineTo(-.65,-.2);flag.lineTo(0,-.1);flag.closePath();
    part(new THREE.ShapeGeometry(flag),'#ff5524',x,h,.05);
  }
  cfFx(ship,2.08,k=>{
    const t=Math.min(1,Math.max(0,(k-.39)/.41)), run=t*t;
    const rise=1-(1-Math.min(1,k/.38))**3;
    ship.position.lerpVectors(a,b,run);
    ship.position.x+=Math.max(0,k-.8)*6;
    // 起航時從隊伍後方升起，船首越過隊伍後才切到前景。
    ship.renderOrder=0;
    ship.children.forEach((part,i)=>part.renderOrder=(t<.64?1200:4200)+i);
    ship.position.y=-1.68+rise*1.99+Math.sin(t*Math.PI)*.58-Math.max(0,k-.8)*7;
    ship.position.z+=.6-1.4*(1-run);
    ship.rotation.y=-.68+run*.93;
    ship.rotation.z=.21-.11*rise+.11*Math.sin(t*4)-run*.26;
    ship.scale.setScalar(.5+.46*rise+.16*run);
    const alpha=Math.min(1,k*6,Math.max(0,(1-k)*5));
    materials.forEach(m=>m.opacity=alpha);
    for(const {attr,uv,width,height} of sails){
      for(let i=0;i<attr.count;i++){
        const u=uv.getX(i),v=uv.getY(i);
        const billow=Math.sin(v*Math.PI);
        attr.setX(i,width*((u-.5)*(1-.18*v)+.16*billow));
        attr.setY(i,height*(v-.5)-.11*Math.sin(u*Math.PI)*(1-v));
        attr.setZ(i,(1-v)*.06+Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*(.28+.07*Math.sin(k*24+v*5)));
      }
      attr.needsUpdate=true;
    }
  },4200);
}
function msLater(c,ms,fn){
  const a=actorOf(c);
  vfxLater(ms,()=>{if(a&&actorOf(c)===a&&T3.mode==='battle')fn();});
}
function msCharge(c){
  const p=stagePoint(c,0), targets=E().map(e=>stagePoint(e,0)).filter(Boolean);
  if(!p||!targets.length)return;
  stagePlay(c,'mors:ult');
  const center=targets.reduce((s,q)=>s.add(q),new THREE.Vector3()).multiplyScalar(1/targets.length);
  const start=p.clone();start.x+=1.35;
  const end=center.clone();end.x-=1.58;
  cfSky('#390f20',3.15,.86);
  cfFocus(p.x*.65,.02,-2.45,.8);
  msHelm(cfHand(c),2.48,.91);
  msLater(c,510,()=>{
    cfFocus(-.88,.44,-1.02,.96);
    msClipper(start,end);
    morsFire(start,26,1.24);
    threeShake(.25);
  });
  msLater(c,1500,()=>{
    const wake=center.clone();wake.x+=.48;
    cfWave(start,wake,{cols:['#511035','#ef4221','#ffec92'],h:1.75,life:1.23});
    for(let i=0;i<12;i++){
      const y=.18+Math.random()*2.2;
      cfSprite(T3.glowTex,1,.95,(k,s)=>{
        const t=Math.max(0,k-i*.018);
        s.position.lerpVectors(start,center,t*t);s.position.y=y;s.position.z+=.7;
        s.scale.set(2.4*t,.045,1);s.material.color.set('#ffb94a');
      },{add:true});
    }
  });
  msLater(c,1740,()=>cfFocus(center.x*.54,.02,-1.48,.88));
  msLater(c,2160,()=>{threeShake(.82);cfFlash(center,'#ffbb4d',4.8,.32);});
}
CHARFX.mors={
  stageOnly:true,
  get ultWait(){return vfxOn()?2170:1000;},
  get ultRecovery(){return vfxOn()?920:480;},
  cast:{
    msS1(c){
      stagePlay(c,'mors:spin');
      const h=cfHand(c);if(h)cfFlash(h,'#ffbd45',1,.33);
    },
    msS2(c){
      stagePlay(c,'mors:roar');
      msLater(c,215,()=>{
        const m=stagePoint(c,.86);if(!m)return;
        threeShake(.32);
        for(const e of E()){
          const b=stagePoint(e,.52);if(!b)continue;
          const dir=b.clone().sub(m).normalize();
          for(let j=0;j<3;j++){
            const hoop=new THREE.Mesh(new THREE.TorusGeometry(.52,.026,6,36),cfMat(j===1?'#ff5713':'#ffde83'));
            hoop.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);
            cfFx(hoop,.43,k=>{
              const t=Math.max(0,k*1.32-j*.15);
              hoop.position.lerpVectors(m,b,Math.min(t,1));
              hoop.scale.setScalar(.14+t*1.6);hoop.material.opacity=t<1?cfFade(t):0;
            });
          }
          msLater(c,325,()=>{
            cfCrack(b.clone().add(new THREE.Vector3(-.55,0,-.4)),b.clone().add(new THREE.Vector3(.58,0,.44)),'#ff944a',.43,.06);
            cfBurst(b,'#ffb347',9,2,.13);if(e.alive)stagePlay(e,'hurt');
          });
        }
      });
    },
    msUlt:msCharge
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.48);if(!b)return false;
    if(opt.ult){
      hurt();morsFire(b,36,1.35);
      const foot=stagePoint(tgt,0);
      for(let i=-1;i<=1;i++){
        const q=b.clone();q.x+=i*.71;q.y+=i?1.03:1.93;
        cfArrow(foot,q,{col:'#ff3c10',core:'#ffe284',w:.12,len:1.4,life:.34});
      }
      fxRing(foot,'#ffb347',2.7,.56);return true;
    }
    if(opt.skey!=='msS1')return false;
    const a=cfHand(src);if(!a)return false;
    cfSprite(msHelmTex(),.94,.48,(k,s)=>{
      const t=1-Math.abs(1-2*k);
      s.position.lerpVectors(a,b,t);s.position.y+=.62*Math.sin(k*Math.PI*2);s.position.z+=.35;
      s.material.rotation=-k*14;
    });
    msLater(src,240,()=>{morsFire(b,17,.84);hurt();threeShake(.22);});
    return true;
  }
};

;
'use strict';
// 烏斯西：以指揮棒的拍點控制視覺演出，傷害仍由角色檔結算。
Object.assign(ANIM,{
  'ussi:beat':{dur:.76,keys:[
    [0,{}],[.1,{armLL:.15,head:.06}],[.23,{armLL:-.31,handL:-.1,spine:-.055}],
    [.32,{armLL:.05}],[.46,{armLL:-.24,armUL:.045,head:.055}],
    [.57,{armLL:.16,spine:.045}],[.7,{armLL:-.46,spine:-.08,sy:.96,glow:.75}],
    [.84,{armLL:-.19,head:-.05}],[1,{}]]},
  'ussi:flick':{dur:.75,keys:[
    [0,{}],[.22,{armLL:-.24,armLR:.07,sy:.975,head:-.075}],
    [.42,{armLL:.17,armUL:.04,armLR:-.13,spine:.075,y:.06,glow:.7}],
    [.65,{armLL:.09,armLR:-.07,head:.08,skirt:.045}],[1,{}]]},
  'ussi:finale':{dur:3.34,keys:[
    [0,{}],[.12,{armLL:-.35,head:-.14,spine:-.055,sy:.97}],
    [.25,{armLL:.19,handL:.08,head:.105,spine:.06,glow:.46}],
    [.35,{armLL:.18,head:.07,armLR:-.095}],
    [.44,{armLL:-.42,spine:-.095,armLR:.04,glow:.8}],
    [.53,{armLL:.06,armUL:.045,armLR:-.1,head:.08}],
    [.62,{armLL:-.29,spine:-.06,skirt:.08}],
    [.72,{armLL:.23,head:.135,spine:.075,armLR:-.12,glow:.6}],
    [.77,{armLL:.21,head:.08,sy:1.02}],
    [.82,{armLL:-.54,handL:-.11,sy:.935,x:.08,spine:-.14,glow:1}],
    [.89,{armLL:-.39,head:-.14,spine:-.075}],[1,{}]]}
});
function ussiTip(c){
  const bone=actorOf(c)?.rig?.bones.handL;
  return bone?bone.localToWorld(new THREE.Vector3(132/1536,301/1536,.03)):cfHand(c);
}
function ussiCue(c,ms,fn){
  const a=actorOf(c);
  vfxLater(ms,()=>{if(a&&actorOf(c)===a&&T3.mode==='battle')fn();});
}
// 棒尖的殘光逐幀跟隨手骨，以遊戲時間決定長度。
function ussiTrail(c,life){
  const points=[],count=16;
  const geo=new THREE.BufferGeometry();
  const attr=new THREE.Float32BufferAttribute(new Float32Array(count*6),3);
  geo.setAttribute('position',attr);
  const idx=[];
  for(let i=0;i<count-1;i++){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2);}
  geo.setIndex(idx);
  const ribbon=new THREE.Mesh(geo,cfMat('#ffd77a'));
  ribbon.frustumCulled=false;
  cfFx(ribbon,life,k=>{
    const p=ussiTip(c);if(!p)return;
    points.unshift({p,t:k*life});
    while(points.length>count||k*life-points[points.length-1].t>.16)points.pop();
    points.forEach(({p},i)=>{
      const w=.028*(1-i/points.length);
      attr.setXYZ(2*i,p.x-w,p.y+w,p.z+.13);
      attr.setXYZ(2*i+1,p.x+w,p.y-w,p.z+.13);
    });
    attr.needsUpdate=true;geo.setDrawRange(0,6*(points.length-1));
    ribbon.material.opacity=cfFade(k);
  });
  cfSprite(T3.glowTex,.33,life,(k,s)=>{
    const p=ussiTip(c);if(p)s.position.copy(p);
    s.material.color.set('#ffd978');
  },{add:true});
}
const USSI_NOTES=['♪','♫','♩','♬'], ussiNote=()=>cfGlyphTex(USSI_NOTES[Math.floor(Math.random()*4)],Math.random()<.5?'#ff4a2a':'#ffb347');
function ussiShot(a,tgt,ch,col,life,onHit){ const b=stagePoint(tgt,rnd2(.4,.65)); if(!b) return; const s=rnd2(-.5,.7); let n=0;
  cfSprite(cfGlyphTex(ch,col),.95,life,(k,sp)=>{ sp.position.lerpVectors(a,b,k); sp.position.y+=Math.sin(k*3.14)*s; sp.position.z+=.35; sp.material.rotation=Math.sin(k*9)*.35; if(++n%2===0) sfxParticles(2,'#ff5a1f',.2,.35,()=>({p:[sp.position.x,sp.position.y,sp.position.z-.05],v:[0,rnd2(0,.8),0]}),{}); },{fade:false}); vfxLater(life*1000,onHit); }
// 五線譜：五條發光帶，從 a 波浪般捲到 b，音符騎在上面
function ussiStaff(a,b,life,amp=.35){
  const N=40, d=b.clone().sub(a);
  for(let l=0;l<5;l++){ const pos=new Float32Array((N+1)*6), idx=[]; for(let i=0;i<N;i++){ const q=i*2; idx.push(q,q+1,q+2,q+1,q+3,q+2); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(idx);
    const m=new THREE.Mesh(g,cfMat(l%2?'#ff9a2a':'#ff3a1a')); m.frustumCulled=false;
    cfFx(m,life,k=>{ const head=Math.min(1,k/.4), tail=Math.max(0,(k-.6)/.4); for(let i=0;i<=N;i++){ const t=tail+(head-tail)*i/N, y=a.y+d.y*t+Math.sin(t*8-k*16)*amp*Math.sin(Math.min(1,t*1.4)*3.14)+(l-2)*(.13+.1*Math.sin(t*3.14)), x=a.x+d.x*t, z=a.z+d.z*t+.4; pos.set([x,y-.016,z,x,y+.016,z],i*6); } g.attributes.position.needsUpdate=true; m.material.opacity=k>.8?(1-k)*5:1; }); }
  for(let i=0;i<9;i++){ const off=i/9*.45; cfSprite(ussiNote(),rnd2(.55,.8),life,(k,s)=>{ const t=Math.min(1,Math.max(0,(k-off*.8)/.42)); s.position.set(a.x+d.x*t,a.y+d.y*t+Math.sin(t*8-k*16)*amp+(i%5-2)*.14,a.z+d.z*t+.5); s.material.opacity=t<=0||t>=1?0:1; },{fade:false}); }
}
const ussiBurst=(tgt,big)=>{ const p=stagePoint(tgt,.5); if(!p) return; cfFlash(p,'#c02000',big?3:1.5); cfBurst(p,'#ff5a1f',big?50:20,big?5:3,.28); for(let i=0;i<(big?10:3);i++){ const t=ussiNote(), a=Math.random()*6.28, v=rnd2(1,2.4)*(big?1.5:1); cfSprite(t,rnd2(.4,.65),.8,(k,s)=>s.position.set(p.x+Math.cos(a)*v*k,p.y+Math.sin(a)*v*k+k*.5,p.z+.5)); } };
// 舞台兩側的管風琴逐排升起，金色聚光燈從兩翼交叉。
function ussiHall(p){
  const pipe=cfTex('ussiPipe',96,512,g=>{
    const r=g.createLinearGradient(4,0,92,0);
    ['#441326','#96502d','#ffdc89','#fff3c5','#ae592d','#4f1620','#efb158'].forEach((c,i)=>r.addColorStop(i/6,c));
    g.fillStyle=r;g.fillRect(4,13,88,487);
    g.fillStyle='#ffdb8c';
    for(const y of [12,29,347,397,478])g.fillRect(1,y,94,5);
    g.fillStyle='#35101d';g.beginPath();g.moveTo(15,379);g.lineTo(48,355);g.lineTo(81,379);g.lineTo(81,392);g.lineTo(15,392);g.fill();
  });
  const light=cfTex('ussiSpot',256,512,g=>{
    const r=g.createLinearGradient(0,0,0,512);
    r.addColorStop(0,'#fff5badd');r.addColorStop(1,'#f8802910');
    g.fillStyle=r;g.beginPath();g.moveTo(119,0);g.lineTo(137,0);g.lineTo(255,512);g.lineTo(0,512);g.fill();
  });
  for(const d of [-1,1]){
    for(let i=0;i<13;i++){
      const height=2.35+i*.23+.42*Math.cos(i*.82);
      const tube=cfSprite(pipe,1,3.14,(k,s)=>{
        const up=1-(1-Math.min(1,Math.max(0,k*4-i*.043)))**3;
        s.position.set(p.x+d*(.76+i*.39),height*(up-.5),p.z-2.48);
        s.scale.set(.405,height,1);s.material.opacity=cfFade(k)*.88;
      });
      T3.fx[T3.fx.length-1].order=45;
      tube.material.fog=false;
    }
    cfSprite(light,6.4,2.92,(k,s)=>{
      const a=d*(.62-.32*Math.sin(k*Math.PI*2));
      s.position.set(p.x+3*Math.sin(a),2.84,p.z-.36);
      s.scale.x=1.54;s.material.rotation=a;s.material.opacity=.64*cfFade(k);
    },{add:true});
    T3.fx[T3.fx.length-1].order=72;
  }
}
// 琴鍵由外向內依次壓下，最後一拍收束到同一個目標。
function ussiCadence(b){
  const keys=new THREE.Group(),parts=[];
  for(let i=0;i<28;i++){
    const key=new THREE.Group();
    function ivory(w,h,x,y,col,order){
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.08),new THREE.MeshBasicMaterial({
        color:col,transparent:true,depthWrite:false,depthTest:false,fog:false
      }));
      m.renderOrder=4500+order;m.position.set(x,y,.06*order);key.add(m);
    }
    ivory(.255,.79,0,0,'#fff3cb',0);
    ivory(.248,.038,0,.35,'#ed8234',1);
    if(![2,6].includes(i%7))ivory(.15,.46,-.17,.15,'#261227',2);
    keys.add(key);parts.push(key);
  }
  keys.position.copy(b);keys.position.z+=.58;
  cfFx(keys,1.17,k=>{
    parts.forEach((key,i)=>{
      const u=Math.min(1,Math.max(0,(k-i*.012)*4));
      const t=i*Math.PI/14+k*1.2;
      const close=Math.min(1,Math.max(0,(k-.63)/.29));
      const r=(2.14-u*.71)*(1-close**3);
      key.position.set(Math.cos(t)*r,Math.sin(t)*r+.65*(1-close),.34*Math.cos(t));
      key.rotation.z=t-Math.PI/2;key.rotation.x=(1-u)*1.55;
      key.scale.setScalar(u*(1-close*.83));
      key.children.forEach(m=>m.material.opacity=u*(1-close));
    });
  },4400);
}
function ussiFinale(c){
  const p=stagePoint(c,0),target=T(),b=stagePoint(target,.53);
  if(!p||!b)return;
  stagePlay(c,'ussi:finale');ussiTrail(c,3.14);
  cfSky('#1b0718',3.37,.94);cfFocus(p.x*.7,.32,-2.65,1.42);
  ussiHall(p);
  ussiCue(c,490,()=>{
    const h=ussiTip(c);if(!h)return;
    cfFlash(h,'#ffdb83',1.48);
    for(let i=0;i<12;i++){
      cfSprite(ussiNote(),.43,1.25,(k,s)=>{
        const t=i*Math.PI/6+k*4.4,r=1.66*Math.sin(Math.PI*k);
        s.position.set(p.x+r*Math.cos(t),.16+k*2.95+.35*Math.sin(t),p.z+r*Math.sin(t));
        s.material.rotation=.33*Math.cos(t);
      });
    }
  });
  ussiCue(c,1410,()=>{
    cfFocus(.1,.22,-.72,.75);
    const h=ussiTip(c);if(h)ussiStaff(h,b,1.34,.71);
  });
  ussiCue(c,1680,()=>ussiCadence(b));
  ussiCue(c,2030,()=>cfFocus(b.x*.65,.08,-2.05,.98));
  ussiCue(c,2510,()=>{
    const h=ussiTip(c);if(h)cfArrow(h,b,{col:'#ff3825',core:'#ffeb99',len:2.25,w:.095,life:.22});
  });
}
CHARFX.ussi={
  stageOnly:true,
  get ultWait(){return vfxOn()?2740:1000;},
  get ultRecovery(){return vfxOn()?840:480;},
  cast:{
    usS1(c){
      stagePlay(c,'ussi:beat');ussiTrail(c,.75);
      const target=T();
      for(let i=0;i<3;i++)ussiCue(c,145+i*171,()=>{
        const h=ussiTip(c);if(!h)return;
        cfFlash(h,'#ffce79',.54);
        ussiShot(h,target,['♩','♪','♫'][i],i===2?'#ff5947':'#ffdc82',.215,()=>{
          const q=stagePoint(target,.5);if(q)cfFlash(q,'#ff8431',.86);
        });
      });
    },
    usS2(c){stagePlay(c,'ussi:flick');ussiTrail(c,.62);},
    usUlt:ussiFinale
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.5);if(!b)return false;
    if(opt.ult){
      ussiBurst(tgt,true);cfFlash(b,'#ffe7a1',3.2,.32);
      for(const d of [-1,1]){
        const q=b.clone();q.x+=d*1.72;q.y+=1.92;
        cfArrow(b,q,{col:'#f32319',core:'#ffbf43',life:.29,len:1.33,w:.12});
      }
      threeShake(.68);hurt();return true;
    }
    if(opt.skey==='usS1'){
      ussiCue(src,373,()=>{ussiBurst(tgt,false);hurt();});return true;
    }
    if(opt.skey==='usS2'){
      const h=cfHand(src,'R');if(!h)return false;
      for(const d of [-1,1]){
        cfSprite(cfGlyphTex(d===1?'♪':'♬',d===1?'#ffdf87':'#ff5252'),.7,.38,(k,s)=>{
          s.position.lerpVectors(h,b,k);s.position.y+=d*Math.sin(k*Math.PI)*.87;
          s.position.z+=.55;s.material.rotation=d*(k-.5);
        });
      }
      ussiCue(src,335,()=>{cfBurst(b,'#ffbc55',16,2.7);hurt();});return true;
    }
    return false;
  }
};

;
'use strict';
Object.assign(ANIM,{
 'mary:think':{dur:.78,keys:[[0,{}],[.24,{head:-.065,spine:.055}],[.51,{head:.1,armLL:.09,y:.035,glow:.5}],[1,{}]]},
 'mary:point':{dur:.77,keys:[[0,{}],[.26,{head:.07,armLL:.19}],[.48,{x:.07,spine:-.085,armLL:-.06,armUL:.14,glow:.85}],[1,{}]]},
 'mary:ult':{dur:3.1,keys:[[0,{}],[.18,{head:-.09,sy:.97}],[.34,{head:.12,armLL:.17,y:.12,skirt:-.09}],[.52,{armLL:.26,head:.15,y:.25,glow:.65}],[.69,{armUL:.09,armLL:.17,skirt:.095,y:.21,glow:1}],[.84,{sy:.97,spine:-.05}],[1,{}]]}
});
const MARY_G='∑π∫√∞Δθλ∂≈÷×'.split(''), maryG=i=>cfGlyphTex(MARY_G[(i??Math.floor(Math.random()*99))%MARY_G.length],Math.random()<.35?'#60a5fa':'#ffe066');
// 符號繞著 u 轉圈上升
function maryRing(u,n,life,r=.85){ const p=stagePoint(u,.1); if(!p) return; for(let i=0;i<n;i++) cfSprite(maryG(i),.42,life,(k,s)=>{ const a=i/n*6.28+k*5; s.position.set(p.x+Math.cos(a)*r,p.y+.3+k*1.5+i%2*.2,p.z+Math.sin(a)*r*.5); }); }
const maryPop=(tgt,S=1)=>{ const p=stagePoint(tgt,.5); if(!p) return; cfFlash(p,'#ffe066',1.8*S); cfBurst(p,'#fff3a0',26*S,3.5*S,.2); for(let i=0;i<4*S;i++){ const a=Math.random()*6.28, v=rnd2(1,2)*S; cfSprite(maryG(),.4,.75,(k,s)=>s.position.set(p.x+Math.cos(a)*v*k,p.y+Math.sin(a)*v*k+k*.4,p.z+.5)); } };

function maryOrrery(c){
  const p=stagePoint(c,.75);if(!p)return;
  stagePlay(c,'mary:ult');cfSky('#030828',3.12,.94);cfFocus(p.x*.55,.45,-1.57,1.66);
  const sun=p.clone();sun.y+=1.43;
  cfFlash(sun,'#ffce59',2.35,2.4);
  for(let i=0;i<4;i++){
    const r=.56+i*.51, col=['#ffcd68','#80eaff','#ee9dff','#ffe598'][i];
    const orbit=new THREE.Mesh(new THREE.TorusGeometry(r,.011,6,80),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,fog:false}));
    const planet=new THREE.Mesh(new THREE.SphereGeometry(.09+i*.031,20,14),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,fog:false}));
    const rot=new THREE.Euler(1.14,0,(i-1.5)*.5,'ZXY');
    orbit.rotation.copy(rot);orbit.position.copy(sun);
    cfFx(orbit,2.48,k=>{orbit.scale.setScalar(cfFade(k));orbit.material.opacity=.74*cfFade(k);},40);
    cfFx(planet,2.48,k=>{
      const t=i*1.64+k*(12-i);
      planet.position.set(r*Math.cos(t),r*Math.sin(t),0).applyEuler(rot).multiplyScalar(cfFade(k)).add(sun);
      planet.scale.setScalar(cfFade(k));
    });
  }
  for(let i=0;i<36;i++){
    const x=rnd2(-8,8),y=rnd2(.6,5.6);
    cfSprite(T3.glowTex,.13,2.85,(k,s)=>{s.position.set(x,y+.45*k,-2);s.scale.setScalar(.16+.11*Math.sin(19*k+i));},{add:true});
  }
  aliveAllies().forEach((u,i)=>vfxLater(1610+i*115,()=>{
    const q=stagePoint(u,.47);if(!q)return;
    cfArrow(sun,q,{col:'#70aeff',core:'#fff5bc',arc:1.05,life:.43,onHit:()=>{
      cfFlash(q,'#ffe999',1.68);maryRing(u,5,.84);cfPoly(q,5,'#ffe479',{from:.08,to:.82,life:.66});
    }});
  }));
}
CHARFX.mary={
  stageOnly:true,get ultWait(){return vfxOn()?2210:1000;},get ultRecovery(){return vfxOn()?830:480;},
  cast:{
    mrS1(c){ stagePlay(c,'mary:think'); const p=stagePoint(c,1.15), f='∫π²=∑'.split('');
      f.forEach((ch,i)=>vfxLater(80+i*70,()=>cfSprite(cfGlyphTex(ch,'#ffe066'),.5,.9,(k,s)=>s.position.set(p.x+(i-2)*.36,p.y+Math.sin(k*3.14)*.12,p.z+.3))));
      vfxLater(420,()=>aliveAllies().forEach((a,i)=>vfxLater(i*70,()=>{ maryRing(a,6,1.1); const g=stagePoint(a,0); if(g) cfPoly(g,6,'#ffe066',{flat:true,r:.9,from:.3,to:1.1,life:.8,z:0}); }))); },
    mrS2(c){ stagePlay(c,'mary:point'); },
    mrUlt:maryOrrery
  },
  hit(src,tgt,opt,hurt){
    if(opt.chase){   // 靈光滿 5 格的追擊：符號鎖住敵人再收束
      if(cfOnce('maryDec')){ stagePlay(src,'mary:think'); maryRing(src,8,.9); }
      const p=stagePoint(tgt,.5); if(!p) return false; for(let i=0;i<8;i++) cfSprite(maryG(i),.5,.55,(k,s)=>{ const a=i/8*6.28+k*3, r=1.7*(1-k*k); s.position.set(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.8,p.z+.45); });
      cfPoly(p,6,'#ffe066',{r:1.2,from:1.7,to:.25,life:.55,spin:3}); vfxLater(480,()=>{ maryPop(tgt,1.4); const g=stagePoint(tgt,0); if(g) fxRing(g,'#ffe066',2.6,.5); cfSprite(cfGlyphTex('！','#ffe066'),1,.6,(k,s)=>s.position.set(p.x,p.y+1+k*.3,p.z+.6)); threeShake(.3); hurt(); }); return true; }
    if(opt.skey==='mrS2'){ const p=stagePoint(tgt,.5), a=cfHand(src); if(!p) return false; cfFlash(a,'#ffe066',1.2);
      [3,4,6].forEach((n,i)=>vfxLater(i*90,()=>{ const q=stagePoint(tgt,.5); cfPoly(q,n,i===1?'#60a5fa':'#ffe066',{r:.95,from:2.1,to:.35+i*.12,life:.42,spin:i%2?-2.5:2.5}); })); vfxLater(430,()=>{ maryPop(tgt); threeShake(.25); hurt(); }); return true; }
    return false;
  },
};

;
'use strict';
Object.assign(ANIM,{
 'morse:load':{dur:.77,keys:[[0,{}],[.2,{armLL:-.21,head:-.09}],[.47,{armLL:.12,handL:.09,glow:.6}],[.74,{armLL:-.095}],[1,{}]]},
 'morse:shotL':{dur:.49,keys:[[0,{}],[.2,{armLL:-.59,handL:-.13,spine:-.05}],[.36,{armLL:-.45,x:-.06,glow:.75}],[.65,{armLL:-.28}],[1,{}]]},
 'morse:ult':{dur:2.62,keys:[[0,{}],[.18,{head:-.08,armLL:-.16}],[.38,{armLL:.11,spine:.05,glow:.65}],[.56,{armLL:-.62,handL:-.08,spine:-.07}],[.66,{armLL:-.52,glow:1}],[.79,{armLL:-.6,x:-.045}],[.89,{armLL:-.39}],[1,{}]]}
});
function morseMuzzle(src){
  const hand=actorOf(src)?.rig?.bones.handL;
  return hand?hand.localToWorld(new THREE.Vector3(-13/1536,262/1536,0)):cfHand(src);
}
const morseBullet=()=>{ const g=new THREE.Group(), b=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.15,10),new THREE.MeshBasicMaterial({color:'#8fb4d8'})), t=new THREE.Mesh(new THREE.ConeGeometry(.045,.09,10),new THREE.MeshBasicMaterial({color:'#e6f6ff'})); t.position.y=.12; const h=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:'#38bdf8',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7})); h.scale.setScalar(.42); g.add(b,t,h); return g; };
function morseFire(src,tgt,onHit,big){ const a=morseMuzzle(src), b=stagePoint(tgt,rnd2(.4,.65)); if(!a||!b) return; a.y-=.05; cfFlash(a,'#bfe9ff',big?1.5:1,.14); cfBurst(a,'#e6f6ff',8,2,.12);
  cfArrow(a,b,{col:'#1e9bff',core:'#ffffff',len:big?1.5:1,w:big?.07:.045,life:.1,onHit:()=>{ const p=stagePoint(tgt,.5); cfFlash(b,'#8be0ff',big?1.8:1.1,.2); cfBurst(b,'#8be0ff',big?22:10,big?4:2.6,.16); if(p) onHit(); }}); }

function morseAim(c){
  const p=stagePoint(c,.64);if(!p)return;
  stagePlay(c,'morse:ult');cfSky('#061938',2.52,.87);
  cfFocus(p.x*.65,.15,-2.15,1.07);
  const count=Math.min(8,c.chaseB+c.upB);
  for(let i=0;i<count;i++){
    const bullet=morseBullet();
    cfFx(bullet,1.54,k=>{
      const a=i*Math.PI*2/count+k*4,r=1.35*cfFade(k);
      bullet.position.set(p.x+r*Math.cos(a),p.y+.37+r*Math.sin(a),p.z+.4);
      bullet.rotation.z=a-1.57;bullet.scale.setScalar(2*cfFade(k));
    });
  }
  vfxLater(970,()=>{
    cfFocus(.5,.06,-.41,1.36);
    for(const e of E()){
      const q=stagePoint(e,.55);if(!q)continue;
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.023,6,48),cfMat('#54cfff'));
      ring.position.copy(q);ring.position.z+=.33;
      cfFx(ring,.89,k=>{ring.scale.setScalar(.68+1.7*(1-k)**4);ring.material.opacity=cfFade(k);});
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        cfSprite(T3.glowTex,1,.91,(k,s)=>{
          const r=.43+.64*(1-k)**3,t=a-.34*(1-k);
          s.position.set(q.x+r*Math.cos(t),q.y+r*Math.sin(t),q.z+.47);
          s.scale.set(.49,.062,1);s.material.rotation=t;s.material.color.set('#60ebff');
        },{add:true});
      }
    }
  });
}
CHARFX.morse={
  stageOnly:true,get ultWait(){return vfxOn()?1530:1000;},get ultRecovery(){return vfxOn()?1060:480;},
  cast:{
    moS1(c){ stagePlay(c,'morse:load'); const p=stagePoint(c,.4); for(let i=0;i<3;i++) vfxLater(250+i*110,()=>{ const m=morseBullet(), a=i*2.1; cfFx(m,.55,k=>{ m.position.set(p.x+Math.cos(a+k*7)*.95,p.y+k*.5,p.z+Math.sin(a+k*7)*.5); m.rotation.z=k*20; m.scale.setScalar(1.6); }); const h=morseMuzzle(c); cfFlash(h,'#8be0ff',.9,.2); }); fxRing(stagePoint(c,0),'#38bdf8',1.8,.6); },
    moS2(c){ stagePlay(c,'morse:shotL'); const o=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c, a=cfHand(c);   // 和技能同一套挑人規則
      for(let i=0;i<3;i++) vfxLater(140+i*110,()=>{ const m=morseBullet(), b=stagePoint(o,.6); if(!b) return; cfFx(m,.4,k=>{ m.position.lerpVectors(a,b,k); m.position.y+=Math.sin(k*3.14)*.9; m.rotation.z=k*16; m.scale.setScalar(1.8); }); vfxLater(400,()=>{ cfFlash(b,'#fde68a',1,.25); cfBurst(b,'#fde68a',8,1.6,.14); }); }); },
    moUlt:morseAim
  },
  hit(src,tgt,opt,hurt){
    if(opt.chase){
      stagePlay(src,'morse:shotL');
      vfxLater(100,()=>morseFire(src,tgt,()=>{threeShake(.2);hurt();},true));
      return true;
    }
    if(!opt.ult||!opt.roundIndex)return false;
    const i=opt.roundIndex;
    vfxLater((i-1)*108,()=>{
      if(cfOnce('moRound'+i,100/timeScale())){
        const p=stagePoint(src,1.2);
        if(p)cfSprite(cfGlyphTex(String(i),'#94efff'),.75,.18,(k,s)=>s.position.set(p.x,p.y+k*.24,p.z+.4));
        threeShake(.14);
      }
      morseFire(src,tgt,()=>{if(i%3===1)hurt();},false);
    });
    return true;
  },
  frame(a,u,dt){ cfOrbit(a,dt,u.alive?Math.min(6,u.chaseB||0):0,6,morseBullet,{r:.8,y:1.15,speed:1,scale:1.2}); },   // 剩幾顆追擊子彈就浮幾顆
};

;
'use strict';
// 巴德翻開手稿，將書頁收束成一枚批閱印章。
Object.assign(ANIM,{
 'bard:ask':{dur:.76,keys:[[0,{}],[.22,{head:.14,sy:.96}],[.43,{x:.09,y:.1,armLL:.12,glow:.6}],[.75,{head:-.09,skirt:.08}],[1,{}]]},
 'bard:toss':{dur:.63,keys:[[0,{}],[.24,{spine:.07,armLL:.13}],[.52,{spine:-.09,x:.095,armLL:-.17,sy:.96,glow:.7}],[1,{}]]},
 'bard:ult':{dur:2.72,keys:[[0,{}],[.15,{sy:.94,head:-.13}],[.31,{y:.18,armLL:.13,head:.08,skirt:.08}],[.48,{y:.1,head:.15,spine:.045}],[.63,{y:.23,armUL:.1,glow:.65}],[.78,{x:.15,sy:.93,head:-.09,spine:-.13,armLL:-.18,glow:1}],[.92,{x:.055,skirt:-.08}],[1,{}]]}
});
const bardPage=()=>cfTex('page',96,128,g=>{ g.fillStyle='#fff6dc'; g.fillRect(6,4,84,120); g.strokeStyle='#b98a3c'; g.lineWidth=3; g.strokeRect(6,4,84,120); g.fillStyle='#7a5a2a'; g.font='bold 22px serif'; g.fillText('考題',24,30); g.lineWidth=2; g.strokeStyle='#8d7a56'; for(let i=0;i<6;i++){ g.beginPath(); g.moveTo(16,46+i*13); g.lineTo(i%3===2?56:80,46+i*13); g.stroke(); } });
const bardPlume=()=>cfTex('plume',64,128,g=>{ const r=g.createLinearGradient(0,0,0,128); r.addColorStop(0,'#f3d08a'); r.addColorStop(1,'#7a4a20'); g.fillStyle=r; g.beginPath(); g.moveTo(32,4); g.quadraticCurveTo(62,50,34,112); g.quadraticCurveTo(4,60,32,4); g.fill(); g.strokeStyle='#4a2c12'; g.lineWidth=2.5; g.beginPath(); g.moveTo(32,10); g.lineTo(34,126); g.stroke(); });
// 書頁打轉飛向目標
function bardThrow(a,tgt,delay,life,off,onHit){ vfxLater(delay,()=>{ const b=stagePoint(tgt,.55); if(!b) return; const s=rnd2(-.5,1), w=rnd2(8,14);
  cfSprite(bardPage(),.62,life,(k,sp)=>{ sp.position.set(a.x+(b.x+off-a.x)*k,a.y+(b.y-a.y)*k+Math.sin(k*3.14)*s,a.z+(b.z-a.z)*k+.4); sp.material.rotation=k*w; sp.scale.set(.47*Math.max(.2,Math.abs(Math.cos(k*9))),.62,1); },{fade:false}); onHit&&vfxLater(life*1000,onHit); }); }
// 蓋章：大字由大縮小壓在目標身上
function bardStamp(tgt,ch,col,size=1.3){ const p=stagePoint(tgt,.6); if(p) cfSprite(cfGlyphTex(ch,col),size,.75,(k,s)=>{ s.position.set(p.x,p.y,p.z+.6); s.scale.setScalar(size*(k<.18?2.2-k/.18*1.2:1)); s.material.rotation=-.2; s.material.opacity=k<.1?k*10:k>.7?(1-k)/.3:1; },{fade:false}); }

// 書頁雙面可見，使用翻面後也能閱讀的圖紋。
const bardManuscript=()=>cfTex('bardManuscript',256,352,g=>{
  const paper=g.createLinearGradient(0,0,256,0);
  paper.addColorStop(0,'#97562a');paper.addColorStop(.23,'#ffdc91');paper.addColorStop(1,'#fff1cd');
  g.fillStyle=paper;g.fillRect(0,0,256,352);
  g.lineWidth=5;g.strokeStyle='#a36128';g.strokeRect(9,9,238,334);
  g.lineWidth=2;g.strokeRect(17,17,222,318);
  g.save();g.translate(128,96);
  for(let i=0;i<8;i++){
    g.rotate(Math.PI/4);g.beginPath();g.moveTo(0,-61);
    g.quadraticCurveTo(33,-28,0,0);g.quadraticCurveTo(-33,-28,0,-61);g.stroke();
  }
  g.restore();g.fillStyle='#a56636';
  for(let j=0;j<8;j++)for(let i=0;i<6;i++)g.fillRect(38+31*i,178+16*j,14+(i*j)%15,3);
  g.fillStyle='#be332d';g.beginPath();g.arc(186,290,24,0,7);g.fill();
  g.strokeStyle='#ffcb6e';g.beginPath();g.arc(186,290,18,0,7);g.stroke();
});
function bardBook(c){
  const a=stagePoint(c,.57),b=stagePoint(T(),.54);if(!a||!b)return;
  stagePlay(c,'bard:ult');cfSky('#361425',2.78,.8);cfFocus(a.x*.64,.18,-1.87,1.24);
  // 以書脊為軸逐頁翻開
  for(let i=0;i<12;i++){
    const page=new THREE.Mesh(new THREE.PlaneGeometry(1.23,1.68).translate(.615,0,0),
      new THREE.MeshBasicMaterial({map:bardManuscript(),side:THREE.DoubleSide,transparent:true,depthWrite:false}));
    cfFx(page,1.64,k=>{
      const t=Math.max(0,Math.min(1,k*3.2-i*.15));
      page.position.set(a.x,a.y+.36,a.z-.44+i*.012);
      page.rotation.y=-.25-2.64*t;page.rotation.x=-.2;
      page.scale.setScalar(1.34*cfFade(k));
    },90+i);
    cfSprite(bardManuscript(),.43,2.1,(k,s)=>{
      const t=Math.min(1,Math.max(0,k*2.8-1.05-i*.055)),r=Math.sin(Math.PI*k);
      s.position.lerpVectors(a,b,t);s.position.x+=Math.cos(8*k+i)*r*1.44;
      s.position.y+=Math.sin(8*k+i)*r*.6+Math.sin(t*Math.PI)*.83-.38*(1-t);
      s.material.rotation=i+k*7;
    },{aspect:.74});
  }
  vfxLater(1280,()=>{
    cfFocus(b.x*.66,.12,-1.72,1);
    cfSprite(bardPlume(),2.24,1,(k,s)=>{
      s.position.set(b.x+.7+Math.sin(k*13)*.48,b.y+2.3-1.5*k,b.z+.46);
      s.material.rotation=-.64-.2*Math.sin(k*14);
    },{aspect:.5});
  });
}
CHARFX.bard={
  stageOnly:true,get ultWait(){return vfxOn()?2120:1000;},get ultRecovery(){return vfxOn()?770:480;},
  cast:{
    bdS1(c){stagePlay(c,'bard:ask');cfFlash(cfHand(c),'#ffe996',1.1);},
    bdS2(c){stagePlay(c,'bard:toss');bardStamp(c,'✓','#fbe699',.78);},
    bdUlt:bardBook
  },
  hit(src,tgt,opt,hurt){
    const a=cfHand(src,'L'), b=stagePoint(tgt,.5); if(!a||!b) return false;
    if(opt.ult){
      bardStamp(tgt,'✗','#ff4834',2.6);
      cfPoly(b,8,'#ffbc42',{from:1.32,to:.78,life:.48});cfBurst(b,'#fbd176',28,4);
      threeShake(.48);hurt();
      aliveAllies().forEach(u=>{const p=stagePoint(u,.6);if(p)cfFlow(b,p,'#ffe6ad',8,.48);});
      return true;
    }
    if(opt.skey==='bdS1'){ cfSprite(cfGlyphTex('？','#fcd34d'),1.1,.34,(k,s)=>{ s.position.lerpVectors(a,b,k); s.position.y+=Math.sin(k*3.14)*.5; s.position.z+=.4; s.scale.setScalar(.8+k*.7); },{fade:false});
      vfxLater(340,()=>{ cfFlash(b,'#fcd34d',1.8); cfBurst(b,'#fde68a',22,3); threeShake(.22); hurt(); for(let i=0;i<3;i++) cfSprite(bardPage(),.55,1.1,(k,s)=>{ const t=i/3*6.28+k*4; s.position.set(b.x+Math.cos(t)*.95,b.y+.1,b.z+Math.sin(t)*.5+.3); },{aspect:.75}); }); return true; }   // 三張考題＝三層考驗
    if(opt.skey==='bdS2'||opt.chase){ if(opt.chase&&cfOnce('bardChase')) stagePlay(src,'bard:toss');
      for(let i=0;i<5;i++) bardThrow(a,tgt,40+i*55,.28,rnd2(-.35,.35),i===2?()=>{ hurt(); cfBurst(stagePoint(tgt,.5),'#fde68a',16,2.6); }:null); vfxLater(560,()=>{ bardStamp(tgt,'✗','#ff4b3a'); threeShake(.2); }); return true; }
    return false;
  },
};

;
'use strict';
Object.assign(ANIM,{
 'crow:brand':{dur:.71,keys:[[0,{}],[.21,{spine:.055,armLL:.1}],[.46,{spine:-.075,x:.075,armLL:-.14,handL:-.09,glow:.66}],[1,{}]]},
 'crow:charge':{dur:.76,keys:[[0,{}],[.22,{head:-.11,sy:.96}],[.55,{armUL:.055,armLL:.21,head:.07,glow:1}],[1,{}]]},
 'crow:storm':{dur:2.83,keys:[[0,{}],[.17,{head:-.12,spine:-.07,sy:.96}],[.35,{y:.13,armLL:.13,skirt:-.08,glow:.4}],[.54,{y:.19,armLL:.22,head:.1,armUL:.09,glow:.8}],[.68,{y:.18,head:.07}],[.78,{armLL:-.17,spine:-.085,glow:1,sy:.95}],[1,{}]]}
});
const crowFeather=()=>cfTex('crowPlume',96,256,g=>{
  const r=g.createLinearGradient(2,0,92,0);
  r.addColorStop(0,'#ba98ff');r.addColorStop(.42,'#16122c');r.addColorStop(1,'#6743ae');
  g.fillStyle=r;g.strokeStyle='#ae95ff';g.lineWidth=2;
  g.beginPath();g.moveTo(48,222);g.bezierCurveTo(-6,201,8,74,61,6);
  g.quadraticCurveTo(88,67,80,99);g.lineTo(61,133);g.lineTo(81,114);
  g.quadraticCurveTo(77,214,48,222);g.fill();g.stroke();
  g.beginPath();g.moveTo(44,254);g.quadraticCurveTo(40,104,60,23);g.stroke();
});
function crowFork(a,b,life){
  const pts=[];
  for(let i=0;i<=12;i++){
    const p=a.clone().lerp(b,i/12);
    if(i&&i<12){p.x+=rnd2(-.24,.24);p.y+=rnd2(-.13,.13);}
    pts.push(p);
  }
  for(const [w,color] of [[.064,'#803afb'],[.023,'#e6faff']]){
    const bolt=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),36,w,4,false),cfMat(color));
    cfFx(bolt,life,k=>{bolt.material.opacity=(1-k)*(.7+.3*Math.cos(k*30));});
  }
}
function crowStorm(c){
  const p=stagePoint(c,.7);if(!p)return;
  stagePlay(c,'crow:storm');cfSky('#0c0625',2.93,.91);cfFocus(p.x*.62,.29,-2.31,1.84);
  for(const d of [-1,1])for(let i=0;i<12;i++){
    cfSprite(crowFeather(),1,2.47,(k,s)=>{
      const u=Math.min(1,Math.max(0,3.45*k-i*.048)),spread=u*(1-Math.max(0,k-.75)*3.6);
      const angle=.33+i*.135+.32*Math.sin(k*6);
      const r=(.86+i*.064)*spread;
      s.position.set(p.x+d*r*Math.sin(angle),p.y+.38+r*Math.cos(angle),p.z-.33);
      s.material.rotation=-d*angle;s.scale.set(.54*spread,(1.71+.115*i)*spread,1);
    });
    T3.fx[T3.fx.length-1].order=250;
  }
  for(let i=0;i<6;i++)vfxLater(830+i*186,()=>{
    const h=cfHand(c);if(!h)return;
    const q=h.clone().add(new THREE.Vector3(rnd2(-2.9,2.9),4.2,-.52));
    crowFork(q,h,.29);cfFlash(h,'#a493ff',1.24,.21);
  });
  vfxLater(2070,()=>{
    cfBurst(p,'#b687ff',30,3.7);threeShake(.44);
    cfFlutter(crowFeather(),16,.61,1,()=>({p:[p.x,p.y,p.z+.4],v:[rnd2(-3,3),rnd2(.4,2.4),0]}),{grav:4,aspect:.42});
  });
}
CHARFX.crow={
  stageOnly:true,get ultWait(){return vfxOn()?2100:1000;},get ultRecovery(){return vfxOn()?760:480;},
  extraHit:opt=>opt.label==='閃電',
  cast:{
    crS1(c){stagePlay(c,'crow:brand');cfFlash(cfHand(c),'#b785ff',1);},
    crS2(c){
      stagePlay(c,'crow:charge');const h=cfHand(c);if(!h)return;
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        const q=h.clone().add(new THREE.Vector3(Math.cos(a)*1.34,Math.sin(a)*1.34,0));
        vfxLater(i*66,()=>crowFork(q,h,.29));
      }
    },
    crUlt:crowStorm
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.52);if(!b)return false;
    if(opt.extra){
      crowFork(b.clone().add(new THREE.Vector3(rnd2(-1.35,1.35),4,0)),b,.32);
      cfFlash(b,'#c3a2ff',1.54);hurt();return true;
    }
    if(opt.skey!=='crS1')return false;
    const h=cfHand(src);if(!h)return false;
    cfSprite(crowFeather(),1.03,.27,(k,s)=>{s.position.lerpVectors(h,b,k);s.material.rotation=-1.58;},{aspect:.42});
    vfxLater(255,()=>{cfPoly(b,3,'#ba9afe',{from:1.13,to:.44,life:.56});hurt();});
    return true;
  }
};

;
'use strict';
Object.assign(ANIM,{
 'marin:veil':{dur:.77,keys:[[0,{}],[.2,{head:-.07,armLL:-.07}],[.48,{head:.09,y:.07,skirt:.115,armLR:-.07,glow:.7}],[.8,{skirt:-.05}],[1,{}]]},
 'marin:pin':{dur:.75,keys:[[0,{}],[.2,{spine:.095,skirt:-.1}],[.43,{spine:-.12,x:.14,armLL:-.14,skirt:.15,glow:.8}],[1,{}]]},
 'marin:rain':{dur:3,keys:[[0,{}],[.14,{head:-.135,sy:.94,skirt:.095}],[.32,{y:.25,head:.095,armLL:.08,skirt:-.16}],[.46,{y:.34,spine:.1,skirt:.14,glow:.45}],[.61,{y:.26,head:.13,armLR:-.09,glow:.9}],[.75,{y:.08,armLL:-.18,spine:-.09,skirt:-.12}],[.82,{sy:.945,skirt:.11}],[1,{}]]}
});
const marinPearl=()=>cfTex('marinMoon',128,128,g=>{
  const r=g.createRadialGradient(43,34,4,64,64,61);
  ['#fff','#ffe1ff','#b391f4','#5143ac','#9cffff'].forEach((c,i)=>r.addColorStop(i/4,c));
  g.fillStyle=r;g.beginPath();g.arc(64,64,60,0,7);g.fill();
});
function marinShower(c){
  const a=stagePoint(c,.68);if(!a)return;
  stagePlay(c,'marin:rain');cfFocus(a.x*.63,.38,-2.08,1.31);cfSky('#170d42',2.95,.88);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    cfSprite(marinPearl(),.22,1.65,(k,s)=>{
      const r=1.54*Math.sin(Math.PI*k);
      s.position.set(a.x+r*Math.cos(t+6*k),3.5*k+.24+r*.32*Math.sin(t+6*k),a.z+r*Math.sin(t+6*k));
    });
  }
  const moon=a.clone().setY(3.65);
  cfSprite(marinPearl(),1.32,1.95,(k,s)=>{
    s.position.copy(moon);s.scale.setScalar(1.34*Math.min(1,k*1.9)*cfFade(k));
  });
  vfxLater(1310,()=>{
    cfFocus(1.04,.21,-.72,1.34);
    for(const e of E()){
      const b=stagePoint(e,.46);if(!b)continue;
      for(let j=0;j<7;j++){
        const q=b.clone();q.x+=(j-3)*.27;q.y=3.65+Math.cos(j)*.34;
        cfSprite(marinPearl(),.23,1.05,(k,s)=>{
          const t=Math.min(1,k*2.35),fall=Math.max(0,(k-.43-j*.017)*2.08);
          s.position.lerpVectors(moon,q,t);s.position.y+=Math.sin(t*3.14)*.67-3.65*fall*fall;
          s.scale.y=.23+fall*.78;s.scale.x=.22-.13*fall;
        });
      }
    }
  });
}
CHARFX.marin={
  stageOnly:true,get ultWait(){return vfxOn()?2310:1000;},get ultRecovery(){return vfxOn()?800:480;},
  cast:{
    maS1(c){
      stagePlay(c,'marin:veil');
      for(const u of aliveAllies()){
        const p=stagePoint(u,.48);if(!p)continue;
        cfSprite(marinPearl(),1.82,.88,(k,s)=>{
          s.position.copy(p);s.material.opacity=.32*cfFade(k);s.scale.setScalar(1.97*Math.min(1,k*3));
        },{fade:false});
      }
    },
    maS2(c){stagePlay(c,'marin:pin');cfFlash(cfHand(c),'#ddaaff',1);},
    maUlt:marinShower,
    maUlt2:marinShower
  },
  hit(src,tgt,opt,hurt){
    const b=stagePoint(tgt,.5);if(!b)return false;
    if(opt.ult){
      fxRing(stagePoint(tgt,0),'#baafff',2.7,.54);
      cfBurst(b,'#f2c5ff',24,3,.19);cfFlash(b,'#9b7bff',2.1);hurt();return true;
    }
    if(opt.skey!=='maS2')return false;
    const a=cfHand(src);if(!a)return false;
    cfSprite(marinPearl(),.39,.28,(k,s)=>s.position.lerpVectors(a,b,k*k));
    vfxLater(266,()=>{cfPoly(b,4,'#d3aaff',{from:1.1,to:.05,life:.3});hurt();});
    return true;
  }
};

;
'use strict';
Object.assign(ANIM,{
 'lody:guard':{dur:.78,keys:[[0,{}],[.17,{head:-.06,armLL:.1}],[.41,{sy:.91,spine:-.09,armLL:-.15,glow:.7}],[.74,{sy:.955,head:.07}],[1,{}]]},
 'lody:swing':{dur:.58,keys:[[0,{}],[.24,{x:-.08,spine:.11,armLL:.1}],[.46,{x:.18,spine:-.155,armLL:-.21,sy:.94,glow:.9}],[1,{}]]},
 'lody:impact':{dur:2.48,keys:[[0,{}],[.18,{sy:.91,spine:-.09,head:-.12}],[.38,{x:-.12,armLL:.15,spine:.11,glow:.36}],[.55,{x:-.16,head:.09,sy:.96,glow:.75}],[.66,{y:.23,x:.08,armLL:.2,spine:.085}],[.74,{x:.25,sy:.865,spine:-.16,armLL:-.21,glow:1}],[.86,{x:.13,sy:.94}],[1,{}]]}
});
function lodyFault(c){
  const p=stagePoint(c,0);if(!p)return;
  stagePlay(c,'lody:impact');cfFocus(p.x*.54,-.26,-1.85,1.38);cfSky('#38211b',2.44,.73);
  for(let i=0;i<15;i++){
    const t=i*2.4,r=1.25+i%4*.16;
    const m=cfStone(new THREE.DodecahedronGeometry(.095+.038*(i%4)),{gold:.15,jit:.024});
    cfFx(m,1.87,k=>{
      const lift=Math.min(1,k*1.5), crush=Math.max(0,(k-.76)/.24)**2;
      m.rotation.set(k*6,t+k*4,0);
      m.position.set(p.x+r*Math.cos(t+k)*(1-crush),lift*(.74+i%5*.42)*(1-crush),p.z+r*Math.sin(t+k));
      m.scale.setScalar(cfFade(k));
    });
  }
  vfxLater(1420,()=>cfFocus(1.04,-.1,-.87,.94));
  vfxLater(1790,()=>{
    threeShake(.81);fxRing(p,'#ffbf45',4,.52);
    for(const e of E()){const q=stagePoint(e,0);if(q)cfCrack(p,q,'#ffb12a',.86,.14);}
  });
}
CHARFX.lody={
  stageOnly:true,get ultWait(){return vfxOn()?1970:1000;},get ultRecovery(){return vfxOn()?740:480;},
  cast:{
    loS1(c){stagePlay(c,'lody:guard');const a=stagePoint(c,0);if(!a)return;
      for(let i=-2;i<=2;i++)cfRock(a.x+.87-.12*i*i,a.z+.5*i,{r:.24,h:1.33-.25*Math.abs(i),gi:.8,life:.81});},
    loS2(c){stagePlay(c,'lody:swing');for(const u of aliveAllies()){
      const a=stagePoint(u,.46);if(a)cfPoly(a,6,'#ffc654',{from:.14,to:.83,life:.72});
    }},
    loUlt:lodyFault
  },
  hit(src,tgt,opt,hurt){
    if(!opt.counter)return false;
    const p=stagePoint(tgt,0),b=stagePoint(tgt,.48);if(!b||!p)return false;
    if(opt.ult){
      for(let i=-1;i<=1;i++)cfRock(p.x+i*.55,p.z+.24,{tilt:-.37+i*.19,r:.35,h:i?1.45:2.22,life:.77,gi:1});
      cfBurst(b,'#ffbb36',20,3.6);hurt();return true;
    }
    const echo=opt.label==='再現';
    vfxLater(echo?185:0,()=>{
      if(opt.skey!=='loS2'&&cfOnce('loReturn'+echo,150/timeScale()))stagePlay(src,'lody:swing');
      const d=echo?-1:1;
      cfArrow(b.clone().add(new THREE.Vector3(-1,d,.35)),b.clone().add(new THREE.Vector3(1,-d,.35)),
        {col:'#ff8414',core:'#fff1c7',len:1.85,w:.125,life:.16,onHit:()=>{cfBurst(b,'#ffcf51',9,2.3);hurt();}});
    });return true;
  }
};

;
'use strict';
// 水晶流行雨：使用戰鬥中的相機、骨架與敵方座標。以下時間皆為一倍速秒數。
const byFinale=(()=>{
  const hitMs=3120, end=3.56, tau=Math.PI*2;
  const sat=x=>Math.max(0,Math.min(1,x));
  const ease=(t,a,b)=>{ const k=sat((t-a)/(b-a)); return k*k*(3-2*k); };
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

  // file:// 的本機圖片無法直接當 WebGL 貼圖，隨角色延遲載入內嵌的 WebP。
  const skies=new Map(), requested=new Set();
  const skyKey=()=>byChristmas()?'christmas':'quay';
  function preload(){
    const key=skyKey();
    if(requested.has(key))return;
    requested.add(key);
    const script=document.createElement('script');
    script.src=`assets/bg/beryl-${key}.js`;
    document.head.appendChild(script);
  }
  function setSky(url,key='quay'){
    new THREE.TextureLoader().load(url,tex=>{
      tex.minFilter=THREE.LinearFilter;
      tex.generateMipmaps=false;
      skies.set(key,tex);
    });
  }

  function night(root){
    const skyTexture=skies.get(skyKey());
    const u={city:{value:skyTexture||T3.glowTex},ready:{value:skyTexture?1:0},clock:{value:0},horizon:{value:.3},pan:{value:0},
      aspect:{value:1},fade:{value:0},impact:{value:0}};
    const mat=new THREE.ShaderMaterial({
      uniforms:u,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,.99,1.);}`,
      fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D city;
        uniform float ready,clock,horizon,pan,aspect,fade,impact;
        float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
        void main(){
          vec2 p=vec2((vUv.x-.5)*aspect,vUv.y-horizon);
          vec2 uv=vec2(.5+pan+.42*p.x,abs(p.y)*.84);
          if(p.y<0.){
            float n=hash(vec2(floor(p.x*24.),floor(p.y*350.)));
            float ripple=sin(170.*p.y+clock*5.+n*2.+p.x*14.)+sin(410.*p.y-clock*9.+p.x*35.);
            uv.x+=(ripple*.01+(n-.5)*.035)*sqrt(-p.y);
            uv.y+=.017*ripple;
          }
          vec3 col=mix(vec3(.027,.09,.18),texture2D(city,clamp(uv,.002,.998)).rgb,ready);
          col*=.74+.12*smoothstep(.0,.35,p.y);
          if(p.y<0.) col=col*vec3(.57,.68,.78)+vec3(.004,.015,.04);
          col*=1.-.6*smoothstep(.23,.8,length(vUv-.5));
          col+=vec3(.3,.83,.78)*impact*exp(-abs(p.y)*5.);
          gl_FragColor=vec4(col,fade);
        }`
    });
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
    plane.renderOrder=10; plane.frustumCulled=false;root.add(plane);
    return u;
  }

  // 兩圈錯位切面，按視線方向折射顏色。每個切面有獨立法線。
  function crystal(root,color,order){
    const vertices=[], rim=[];
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      rim.push([.56*Math.cos(a),.22,.56*Math.sin(a)]);
    }
    for(let i=0;i<8;i++){
      const a=rim[i],b=rim[(i+1)%8],c=[(a[0]+b[0])*.43,-.25,(a[2]+b[2])*.43];
      const prev=rim[(i+7)%8],d=[(a[0]+prev[0])*.43,-.25,(a[2]+prev[2])*.43];
      vertices.push(...a,0,1,0,...b, ...a,...b,...c, ...a,...c,...d, ...c,0,-1,0,...d);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    const mat=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,transparent:true,depthWrite:true,depthTest:true,
      uniforms:{tint:{value:new THREE.Color(color)},light:{value:0}},
      vertexShader:`varying vec3 N,P;
        void main(){
          N=normalize(normalMatrix*normal); P=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 N,P;
        uniform vec3 tint;uniform float light;
        void main(){
          vec3 n=normalize(N);
          float f=abs(n.z);
          float band=fract(dot(n,vec3(.47,.86,.65))+dot(P,vec3(.8,-.64,.38)));
          float shine=pow(max(0.,dot(n,normalize(vec3(-.42,.33,.85)))),10.);
          vec3 c=mix(tint*.17,tint,band*.75+.21);
          c+=vec3(.54,.92,1.)*(.26*(1.-f)+.4*pow(band,7.));
          c+=vec3(1.,.94,.7)*(shine+.85*pow(1.-f,5.)+light);
          gl_FragColor=vec4(c,1.);
        }`
    });
    const gem=new THREE.Mesh(geo,mat);
    const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({
      color:'#ffe9ad',transparent:true,opacity:.75,depthWrite:false}));
    gem.renderOrder=order;edge.renderOrder=order+1;gem.add(edge);root.add(gem);
    return gem;
  }
  function sprite(root,texture,order,add=true){
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,
      blending:add?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:false,depthTest:false,fog:false}));
    m.renderOrder=order;root.add(m);return m;
  }
  function flare(root,color,order){
    const s=sprite(root,T3.glowTex,order);
    s.material.color.set(color);return s;
  }
  function astrolabe(root,chosen){
    const winter=byChristmas();
    const core=crystal(root,winter?'#e91d40':'#31efc8',5000);
    const bloom=flare(root,winter?'#ffb546':'#28ffee',4900),star=flare(root,'#fff7b2',5020);
    const window=sprite(root,byWindow(),4800,false);
    const hoops=[];
    for(let i=0;i<3;i++){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.006,5,96),
        new THREE.MeshBasicMaterial({color:i===1?'#83fffa':'#ffcd73',transparent:true,depthWrite:false,fog:false}));
      ring.renderOrder=5010;root.add(ring);hoops.push(ring);
    }
    const gems=BY_COL.map((col,i)=>({
      gem:crystal(root,col,5003+i),glint:flare(root,col,4990),
      selected:chosen.includes(['red','green','blue','purple'][i])
    }));
    return (t,p)=>{
      const rise=ease(t,.79,1.56), crack=ease(t,2.01,2.27);
      const size=(.025+.7*rise)*(1-crack);
      core.position.copy(p);core.scale.setScalar(size);core.visible=t>.79&&size>.001;
      core.rotation.set(.22*Math.sin(t*6),t*3+crack*3,.15*Math.sin(t*4));
      core.material.uniforms.light.value=.14*Math.sin(t*6)**8+crack;
      const opening=ease(t,.93,1.67)*(1-crack);
      window.position.copy(p);window.scale.setScalar(opening*3.85);
      window.material.rotation=t*.35;window.material.opacity=.68*opening;
      bloom.position.copy(p);bloom.scale.setScalar(.22+rise*2.75+crack*5);
      bloom.material.opacity=(.4+.46*crack)*ease(t,.12,.58)*(1-ease(t,2.19,2.48));
      star.position.copy(p); star.scale.set(.8+5*rise+10*crack,.035+.25*crack,1);
      star.material.opacity=ease(t,.74,.84)*(.24+.7*crack+.48*Math.exp(-(((t-.86)*14)**2)))*(1-ease(t,2.15,2.42));
      hoops.forEach((ring,i)=>{
        ring.position.copy(p);ring.rotation.set(.55+i*.54,.36*Math.sin(t*3+i),t);
        ring.rotation.order='ZXY';ring.scale.setScalar((1.4+.35*i)*opening+crack*3);
        ring.material.opacity=opening;
      });
      gems.forEach(({gem,glint,selected},i)=>{
        const a=i*tau/4+t*2+crack*2, r=1.56*opening+3*crack;
        const s=(selected ? .36:.2)*ease(t,.93,1.67)*(1-ease(t,2.18,2.43));
        gem.visible=s>.001;
        gem.position.set(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.74,p.z+.6*Math.sin(a));
        gem.rotation.set(.2,t*5+i,-.4*Math.cos(a));gem.scale.setScalar(s);
        gem.material.uniforms.light.value=crack;
        glint.position.copy(gem.position);glint.scale.setScalar(s*4);glint.material.opacity=.75;
      });
    };
  }

  // 水晶離手的弧線與碎裂後的放射光共用一批粒子，避免每個亮點佔一次繪製。
  function sparks(root){
    const count=T3.mobile?88:192, pos=new THREE.BufferAttribute(new Float32Array(count*3),3);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',pos);
    const glow=new THREE.PointsMaterial({map:T3.glowTex,color:'#ffdf95',size:.064,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
    const points=new THREE.Points(geo,glow);
    points.frustumCulled=false;points.renderOrder=5050;root.add(points);
    const seeds=Array.from({length:count},()=>[rnd2(0,tau),rnd2(.2,1),rnd2(-1,1)]);
    return (t,from,to)=>{
      points.visible=t>.78&&t<2.83;
      if(!points.visible)return;
      const burst=t>=2.05;
      glow.opacity=burst?1-ease(t,2.29,2.83):ease(t,.78,1.04)*(1-ease(t,1.48,1.86));
      seeds.forEach(([a,r,z],i)=>{
        const q=ease(t-.34*r,.79,1.57), radius=burst?(t-2.05)*r*10:.21*r*q;
        const p=burst?to.clone():from.clone().lerp(to,q);
        if(!burst){p.y+=Math.sin(Math.PI*q)*.58;p.z+=Math.sin(Math.PI*q)*.48;}
        pos.setXYZ(i,p.x+Math.cos(a)*radius,p.y+Math.sin(a)*radius,p.z+z*radius);
      });
      pos.needsUpdate=true;
    };
  }

  function ripples(root,origin,targets){
    const pools=[origin,...targets].map(p=>[0,1,2].map(i=>{
      const ring=sprite(root,T3.ringTex,100+i);
      ring.position.copy(p);ring.position.y=.035;
      ring.material.color.set(i===1?'#ffc672':'#70e8ff');
      return ring;
    }));
    return t=>pools.forEach((pool,j)=>pool.forEach((ring,i)=>{
      const k=(t-(j?2.78:.12)-i*.1)/(j ? .54:1.18);
      ring.visible=k>0&&k<1;
      if(!ring.visible)return;
      const r=(j?3.4:4.8)*Math.sqrt(k);
      ring.scale.set(r,r*.17,1);ring.material.opacity=Math.sin(k*Math.PI)*.35;
    }));
  }

  // 聖夜櫥窗的雪花隨水晶上升，再跟著碎晶落下。
  function snowField(root){
    const count=T3.mobile?360:740;
    const flakes=Array.from({length:count},()=>[rnd2(-10,10),rnd2(0,11),rnd2(-2,1.4),rnd2(.45,1),rnd2(0,tau)]);
    const pos=new THREE.BufferAttribute(new Float32Array(count*3),3);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',pos);
    const snow=new THREE.Points(geo,new THREE.PointsMaterial({map:T3.glowTex,size:.068,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    snow.frustumCulled=false;snow.renderOrder=4100;root.add(snow);
    return (t,fade)=>{
      const lift=ease(t,1.08,2.15),fall=1.3*t-2.45*lift+2.8*Math.max(0,t-2.2);
      flakes.forEach(([x,y,z,v,phase],i)=>{
        const a=phase+t*1.9+lift*3;
        pos.setXYZ(i,x+.35*Math.sin(a)+t*.33,(y+11-fall*v)%11-1,z+.15*Math.cos(a));
      });
      pos.needsUpdate=true;snow.material.opacity=.86*fade;
    };
  }
  // 以一批線段繪製有景深的雨，稜鏡蓄力時懸停、倒流，再隨碎晶加速。
  function rainField(root){
    const count=T3.mobile?170:400;
    const drops=Array.from({length:count},()=>[rnd2(-13,15),rnd2(0,14),rnd2(-4,2),rnd2(.5,1)]);
    const geo=new THREE.BufferGeometry();
    const pos=new THREE.BufferAttribute(new Float32Array(count*6),3);
    geo.setAttribute('position',pos);
    const lines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({
      color:'#98efff',transparent:true,depthWrite:false,opacity:.26,blending:THREE.AdditiveBlending}));
    lines.frustumCulled=false;lines.renderOrder=4100;root.add(lines);
    return (t,fade)=>{
      const fall=7*Math.min(t,1.06)-2.6*Math.max(0,t-1.28)+15*Math.max(0,t-2.18);
      const len=.06+.33*(1-ease(t,.85,1.2))+.6*ease(t,2.18,2.6);
      drops.forEach(([x,y,z,v],i)=>{
        const h=(y+42-fall*v)%14-1;
        pos.setXYZ(2*i,x+.24*h,h,z);pos.setXYZ(2*i+1,x+.24*(h+len*v),h+len*v,z);
      });
      pos.needsUpdate=true;lines.material.opacity=.28*fade;
    };
  }
  function meteorTex(){
    return cfTex('berylMeteor',128,512,(g,w,h)=>{
      for(const [width,color] of [[62,'#ffffff20'],[21,'#ffffff58'],[6,'#ffffff']]){
        const b=g.createLinearGradient(0,0,0,h);
        b.addColorStop(0,'transparent');b.addColorStop(.87,color);b.addColorStop(1,'transparent');
        g.fillStyle=b;g.beginPath();g.moveTo(w/2,0);
        g.lineTo(w/2+width,h*.85);g.lineTo(w/2,h);g.lineTo(w/2-width,h*.85);g.fill();
      }
    });
  }
  function shower(root,targets,colors){
    const n=T3.mobile?24:52;
    const streaks=Array.from({length:n+targets.length},(_,i)=>{
      const main=i<targets.length;
      const dst=main?targets[i]:V(rnd2(-6,11),rnd2(-3,1),rnd2(-5,-1));
      const col=colors[i%colors.length],tail=sprite(root,meteorTex(),main?6000:70);
      tail.material.color.set(col);
      const spark=main?flare(root,col,6010):null;
      const tip=main?crystal(root,col,6012):null;
      return {tail,dst,spark,tip,hit:main?hitMs/1000:rnd2(2.66,3.47),
        angle:main ? .48:rnd2(.4,.56),duration:main ? .65:rnd2(.38,.85)};
    });
    return t=>streaks.forEach(({tail,dst,spark,tip,hit,angle,duration})=>{
      const k=(t-hit)/duration+1, visible=k>0&&t<hit+(tip ? .09:0);
      tail.visible=visible;
      if(tip) tip.visible=spark.visible=visible;
      if(!visible)return;
      const dist=tip?7*(1-Math.min(k,1)**1.55):10*(1-k*k);
      const len=(tip?6:3)*ease(k,0,.45);
      const dx=Math.sin(angle),dy=Math.cos(angle);
      tail.position.set(dst.x+dx*(dist+len*.36),dst.y+dy*(dist+len*.36),dst.z+.12);
      tail.scale.set(tip?1.5:.42,len,1);
      tail.material.rotation=-angle;tail.material.opacity=tip?1-ease(t,hit,hit+.09):.7;
      if(tip){
        tip.visible=spark.visible=k<1;
        tip.position.set(dst.x+dx*dist,dst.y+dy*dist,dst.z+.1);
        tip.scale.set(.38,.92,.38);tip.rotation.set(0,8*k,-angle,'ZXY');
        tip.material.uniforms.light.value=k*.35;
        spark.position.copy(tip.position);spark.scale.setScalar(1.22);
      }
    });
  }

  function cast(c){
    if(active)active.stop();
    const actor=actorOf(c);
    if(!actor)return;
    const targets=E().map(e=>stagePoint(e,.44)).filter(Boolean);
    if(!targets.length)return;
    const root=new THREE.Group();
    T3.scene.add(root);
    const dest=targets.reduce((sum,v)=>sum.add(v),V()).multiplyScalar(1/targets.length);
    const origin=stagePoint(c,.55), apex=origin.clone().lerp(dest,.45);
    apex.y=5.2;apex.z=0;
    const chosen=c.crys||[], colors=chosen.map(k=>BY_CRYS[k].col);
    const sky=night(root), dial=astrolabe(root,chosen), weather=byChristmas()?snowField(root):rainField(root);
    const meteors=shower(root,targets,colors.length?colors:BY_COL);
    const spray=sparks(root), pools=ripples(root,origin,targets);
    const impact=flare(root,'#fff8ce',7000), halo=flare(root,'#ffb540',4900);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const speed=timeScale(), start=performance.now();
    stagePlay(c,'beryl:zenith');
    const ui=['game','huds','banner','fx'].map(id=>$(id).animate([
      {opacity:1},{opacity:0,offset:.07},{opacity:0,offset:.89},{opacity:1}
    ],end*1000/speed));
    const actors=Array.from(T3.actors.values());
    const restore=[];
    for(const a of actors){
      for(const mesh of a.rig?.meshes||[]){
        const mat=mesh.material, opacity=mat.opacity;
        restore.push((fade,tilt,dive)=>{
          const hide=a===actor?tilt:a.unit.isAlly?1:1-dive;
          mat.opacity=opacity*(1-fade*hide);
        });
      }
      if(a.extra){
        const visible=a.extra.visible;
        restore.push(fade=>{ a.extra.visible=visible&&fade<.4; });
      }
    }
    const span=Math.max(...targets.map(p=>Math.abs(p.x-dest.x)))*2+2.6;
    let launch=null, struck=false;
    function frame(){
      const t=(performance.now()-start)*speed/1000;
      if(t>=end||actorOf(c)!==actor||T3.mode!=='battle'){stop();return;}
      const fade=ease(t,0,.38)*(1-ease(t,3.14,end));
      const push=ease(t,0,.54), tilt=ease(t,.76,1.51), dive=ease(t,2.17,2.92);
      const close=push*(1-ease(t,3.15,end));
      const cam=T3.cam, aspect=cam.aspect;
      // 以世界座標取景，保留左右換位、不同敵人數和直屏的構圖。
      const focus=origin.clone();
      focus.x+=.4*Math.min(aspect,1);focus.y+=.045;
      focus.lerp(apex,tilt).lerp(dest,dive);
      focus.y+=.38*dive;
      const height=THREE.MathUtils.lerp(Math.max(2.83,1.96/aspect),Math.max(4.9,4.7/aspect),tilt);
      const frameH=THREE.MathUtils.lerp(height,Math.max(4.8,span/aspect),dive);
      if(!reduced){
        if(cam.fov>41){
          cam.fov=THREE.MathUtils.lerp(cam.fov,40,close);
          cam.updateProjectionMatrix();
        }
        const d=frameH/(2*Math.tan(cam.fov*Math.PI/360));
        const eye=focus.clone().add(V((tilt-.5)*.48,.28-.65*tilt+1.55*dive,d));
        cam.position.lerp(eye,close);
        cam.lookAt(T3.camLook.clone().lerp(focus,close));
        cam.rotateZ(close*(.043-.135*tilt+.13*dive));
        cam.updateMatrixWorld();
      }
      sky.aspect.value=Math.min(1.98,aspect);sky.fade.value=fade;
      sky.clock.value=t;sky.pan.value=(tilt+dive-1)*.076;
      sky.horizon.value=.38-.55*tilt+.64*dive+.05*Math.max(0,1-aspect);
      if(reduced)sky.horizon.value=.49;
      sky.impact.value=ease(t,3.085,3.13)*(1-ease(t,3.13,3.38));
      restore.forEach(update=>update(fade,tilt,ease(t,2.26,2.8)));
      for(const a of actors){
        a.shadow.material.opacity*=1-fade;
        a.ring.material.opacity*=1-fade;
      }
      const palm=byCoinPoint(c)||origin;
      if(t>=.79&&!launch)launch=palm.clone();
      const q=ease(t,.79,1.57), point=(launch||palm).clone().lerp(apex,q);
      point.y+=Math.sin(Math.PI*q)*.58;
      point.z+=Math.sin(Math.PI*q)*.48;
      halo.position.copy(palm);halo.scale.setScalar(.21+Math.sin(t*9)*.045);
      halo.material.opacity=.58*fade*(1-ease(t,.64,.96));
      dial(t,point);weather(t,fade);meteors(t);spray(t,launch||palm,apex);pools(t);
      if(!struck&&t>=hitMs/1000){
        struck=true;
        if(!reduced)threeShake(.48);
      }
      impact.position.copy(dest);impact.scale.set(11,2.8,1);
      impact.material.opacity=sky.impact.value*(reduced ? .16:.59);
    }
    function stop(){
      clearTimeout(timer);
      ui.forEach(animation=>animation.cancel());
      restore.forEach(update=>update(0,0,0));
      T3.scene.remove(root);
      root.traverse(o=>{
        if(!o.isSprite)o.geometry?.dispose();
        o.material?.dispose();
      });
      active=null;
    }
    // 即使離開戰鬥後 RAF 暫停，也要回收臨時物件。
    const timer=setTimeout(stop,end*1000/speed+30);
    active={frame,stop};
  }
  let active=null;
  T3.hooks.push(()=>active?.frame());
  return {cast,hitMs,preload,setSky};
})();

;
'use strict';
// 持幣手拆出前臂，肘部靠在披肩上。分層手臂的旋轉倍率為 1.9。
Object.assign(ANIM,{
  'beryl:mint':{dur:.94,keys:[
    [0,{}],[.17,{head:-.08,spine:.05,armLL:.036,sy:.975}],
    [.32,{armUL:0.041,armLL:-.32,handL:-.13,y:.04,head:.1,glow:.6}],
    [.61,{armUL:0.027,armLL:-.2,head:.07}],[.83,{head:-.05,sy:.99}],[1,{}]]},
  'beryl:deal':{dur:.76,keys:[
    [0,{}],[.25,{x:-.04,spine:.07,armUL:-0.011,armLL:.06}],
    [.4,{x:.09,spine:-.1,armUL:0.034,armLL:-.5,handL:-.15,glow:.85}],
    [.62,{x:.05,armUL:0.022,armLL:-.32,head:-.07}],[1,{}]]},
  'beryl:bind':{dur:.56,keys:[
    [0,{}],[.3,{spine:.045,head:.08,armUL:0.043,armLL:-.25,glow:.5}],
    [.54,{head:-.12,spine:-.055,armLL:-.32,handL:-.18,sy:.96,glow:1}],
    [.76,{sy:1.015,armLL:-.15}],[1,{}]]},
  // 掌中聚光、翻腕投射、仰視、收指。前臂繞肘關節旋轉。
  'beryl:zenith':{dur:3.45,keys:[
    [0,{}],[.10,{head:-.1,spine:.055,armLL:.045,sy:.97}],
    [.19,{head:.035,spine:.015,armLL:-.12,handL:.09,glow:.4}],
    [.265,{head:.14,spine:-.065,armUL:.03,armLL:-.51,handL:-.19,skirt:.04,glow:.9}],
    [.41,{head:.19,spine:-.04,armLL:-.31,y:.035,glow:.65}],
    [.63,{head:.12,armLL:-.2,y:.065,skirt:-.035,glow:.5}],
    [.75,{head:-.08,spine:-.1,armLL:-.59,handL:-.15,sy:.95,glow:.9}],
    [.88,{head:-.08,armLL:-.32,skirt:.04}],[1,{}]]},
});
const BY_COL=['#ff3355','#2ee07a','#3d7bff','#b45cff'];
const byChristmas=()=>skinOf('beryl')==='beryl_christmas';
// 切面寶石（四色）與金幣貼圖
// 以同一組頂點建立四種琢形，保留金色鑲座和折射高光。
const BY_CUTS=[
  [[48,6],[79,22],[91,61],[80,99],[48,120],[16,99],[5,61],[17,22]],
  [[22,6],[74,6],[89,24],[89,102],[74,120],[22,120],[7,102],[7,24]],
  [[48,5],[85,32],[91,82],[70,115],[26,115],[5,82],[11,32]],
  [[48,5],[78,50],[88,80],[76,107],[48,120],[20,107],[8,80],[18,50]]
];
const byGemTex=i=>cfTex('byGem'+i,96,128,g=>{
  const outer=BY_CUTS[i], col=BY_COL[i];
  const inner=outer.map(([x,y])=>[48+(x-48)*.62,64+(y-64)*.62]);
  function facet(points,fill,edge,width){
    g.beginPath();
    points.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();
    if(fill){ g.fillStyle=fill; g.fill(); }
    g.strokeStyle=edge; g.lineWidth=width; g.stroke();
  }
  facet(outer,col,'#8d561b',8);
  outer.forEach((v,j)=>{
    const n=(j+1)%outer.length;
    facet([v,inner[j],inner[n]],j%2?'#130736aa':'#ffffff80','#fffae88a',1);
    facet([v,outer[n],inner[n]],j%2?'#ffffff50':'#14053066','#fff7d570',1);
  });
  const shine=g.createLinearGradient(28,22,65,103);
  shine.addColorStop(0,'#ffffffeb'); shine.addColorStop(.32,col);
  shine.addColorStop(.65,'#140830a8'); shine.addColorStop(1,col);
  facet(inner,shine,'#fff9d9cc',2);
  facet(outer,null,'#ffe29c',4);
  facet([[28,14],[31,33],[43,36],[31,39],[28,56],[25,39],[12,36],[25,33]],'#fff','#fff7c8',1);
});
const byCoinTex=()=>cfTex(byChristmas()?'byStarCoin':'byCoin',96,96,g=>{ const r=g.createRadialGradient(40,38,4,48,48,44); r.addColorStop(0,'#fff6c8'); r.addColorStop(.5,'#ffc93c'); r.addColorStop(1,'#a8660a');
  g.shadowColor='#ffcf4a'; g.shadowBlur=12; g.fillStyle=r; g.beginPath(); g.arc(48,48,38,0,6.29); g.fill(); g.shadowBlur=0;
  g.strokeStyle='#fff0b0'; g.lineWidth=3; g.beginPath(); g.arc(48,48,29,0,6.29); g.stroke(); g.fillStyle='#8a5200'; g.font='bold 40px Georgia,serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(byChristmas()?'★':'◆',48,50); });
const bySprite=map=>new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false}));
const byGold='#ffda78';
const byOffset=(p,x,y,z=.32)=>p.clone().add(new THREE.Vector3(x,y,z));
function bySpin(size,life,path){
  cfSprite(byCoinTex(),size,life,(k,s)=>{
    s.position.copy(path(k));
    s.scale.x=size*(.1+.9*Math.abs(Math.cos(k*Math.PI*4)));
    s.material.rotation=-.25+k*.5;
  });
}
function byBreak(p,fire=false){
  cfFlash(p,byGold,1.8);
  for(let i=0;i<(T3.mobile?4:8);i++){
    const a=i*2.4;
    cfSprite(byGemTex(i%4),.24,.55,(k,s)=>{
      s.position.copy(byOffset(p,Math.cos(a)*k*1.5,(1+Math.sin(a)*1.5)*k-1.8*k*k));
      s.material.rotation=a+7*k;
    },{aspect:.68});
  }
  if(fire) sfxParticles(24,'#ff761d',.24,.72,()=>({
    p:[p.x+rnd2(-.38,.38),p.y-.48,p.z+.3],v:[rnd2(-.4,.4),rnd2(1,3),0]
  }),{grow:-.7});
}
// 金絲鑲嵌的孔雀晶羽窗。靜態紋樣只畫一次，施法時縮放與旋轉整張貼圖。
function byWindow(){
  if(byChristmas())return cfTex('bySnowWindow',512,512,g=>{
    g.translate(256,256);
    g.strokeStyle='#ffdc8b'; g.lineWidth=3;
    for(const r of [145,211,220]){
      g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke();
    }
    for(let i=0;i<6;i++){
      g.rotate(Math.PI/3);
      g.fillStyle='#a30935ca'; g.strokeStyle='#ffce77'; g.lineWidth=3;
      g.beginPath();g.moveTo(0,0);g.lineTo(24,-103);g.lineTo(0,-217);
      g.lineTo(-24,-103);g.closePath();g.fill();g.stroke();
      g.lineWidth=6;g.strokeStyle='#fffbe9';g.beginPath();
      g.moveTo(0,-24);g.lineTo(0,-250);
      for(const sign of [-1,1]){
        for(const y of [101,158,193]){
          g.moveTo(0,-y);g.lineTo(42*sign,-y-40);
        }
        g.moveTo(0,-102);g.lineTo(74*sign,-128);g.lineTo(68*sign,-61);
      }
      g.stroke();
      g.fillStyle='#41efc7';g.beginPath();g.arc(74,-128,10,0,2*Math.PI);g.fill();
    }
  });
  return cfTex('byWindow',512,512,g=>{
    g.translate(256,256);
    g.strokeStyle='#ffdc8b';
    for(const r of [151,216,236]){
      g.lineWidth=r===216?5:2;
      g.beginPath(); g.arc(0,0,r,0,2*Math.PI); g.stroke();
    }
    const glass=g.createLinearGradient(0,-48,0,-218);
    glass.addColorStop(0,'#08202bcc');
    glass.addColorStop(.6,'#007778cc');
    glass.addColorStop(1,'#85fff1eb');
    for(let i=0;i<16;i++){
      g.rotate(Math.PI/8);
      g.beginPath(); g.moveTo(0,-48);
      g.bezierCurveTo(-5,-98,-59,-164,0,-215);
      g.bezierCurveTo(59,-164,5,-98,0,-48);
      g.fillStyle=glass; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0,-163,14,26,0,0,2*Math.PI);
      g.fillStyle='#103754'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0,-135); g.lineTo(0,-58); g.stroke();
      g.beginPath(); g.moveTo(0,-248); g.lineTo(7,-235);
      g.lineTo(0,-222); g.lineTo(-7,-235); g.closePath();
      g.fillStyle=i%4?'#ffd97e':'#fffce3'; g.fill();
    }
  });
}
function byIris(p,size,life,closing=false){
  cfSprite(byWindow(),size,life,(k,s)=>{
    const t=closing?1-k**3:1-(1-k)**4;
    s.position.copy(p);
    s.scale.setScalar(size*(.08+.92*t));
    s.material.rotation=.55*t+.23*k;
    s.material.opacity=cfFade(k)*(closing ? .7:1);
  });
}
// 金幣中心相對手腕的偏移，跟隨手部骨架和角色朝向。
function byCoinPoint(c){
  const a=actorOf(c), hand=a?.rig?.bones.handL;
  if(!hand) return cfHand(c);
  return hand.localToWorld(new THREE.Vector3(-34/1536,100/1536,0));
}
// 與立繪共用 1024×1536 座標，近景靠下，全身置中。換人時跟立繪一起移除。
function byLobby(host,close){
  const winter=byChristmas();
  const lights=skinOf('beryl')==='beryl_vogue'
    ? [[523,98],[634,250],[546,649],[725,494],[559,225],[729,584],[744,1348]]
    : winter
    ? (close
      ? [[80,392],[166,232],[858,230],[946,398],[560,385],[766,444],[794,1388]]
      : [[130,322],[280,181],[775,178],[910,322],[584,194],[692,217],[732,786]])
    : close
    ? [[131,421],[283,212],[751,249],[911,397],[412,344],[740,392],[431,1367]]
    : [[130,312],[281,158],[755,162],[903,315],[584,194],[692,217],[536,769]];
  const glints=lights.map(([x,y],i)=>{
    const color=['#4affb3','#ff7091','#7bbaff','#da98ff','#84ffdc','#ffe394','#ff9d32'][i];
    return `<g transform="translate(${x} ${y})" style="--phase:${-i*.73}s;color:${color}">
      <defs><radialGradient id="byGlow${i}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
      <circle class="by-light" r="${i===6?115:76}" fill="url(#byGlow${i})"/>
      <path class="by-star" fill="#fffee1" d="M0-54 Q4-4 42 0 Q4 4 0 54 Q-4 4-42 0 Q-4-4 0-54"/>
    </g>`;
  }).join('');
  const sparks=Array.from({length:winter?40:14},(_,i)=>
    `<circle class="${winter?'by-snow':'by-spark'}" cx="${(i*317+48)%1024}" cy="${winter?i*37:350+i*83}" r="${2+i%4}" fill="${winter?'#fff':'#ffdc85'}" style="--phase:${-i*.89}s"/>`).join('');
  host.insertAdjacentHTML('beforeend',`<svg class="by-jewels" aria-hidden="true" viewBox="0 0 1024 1536" preserveAspectRatio="xMidY${close?'Max':'Mid'} meet">
    ${glints}${sparks}</svg>`);
}

CHARFX.beryl={
  lobby:byLobby,
  stageOnly:true,
  get ultWait(){ return vfxOn()?byFinale.hitMs:1000; },
  cast:{
    byS1(c){
      stagePlay(c,'beryl:mint');
      vfxLater(235,()=>{
        const h=byCoinPoint(c),p=stagePoint(c,.46);
        if(!h||!p) return;
        byIris(h,1.3,.58);
        cfFlash(h,byGold,.85);
        for(const i of [-1,0,1]) bySpin(.4,.72,k=>
          byOffset(h.clone().lerp(p,k*k),i*.68*k,4*k*(1-k)*(i? .73:1.12)));
        cfBurst(h,byGold,18,1.6,.12);
      });
    },
    byS2(c){
      stagePlay(c,'beryl:deal');
      const h=byCoinPoint(c);
      if(h) byIris(h,1.35,.34,true);
    },
    byUlt:byFinale.cast,
  },
  hit(src,tgt,opt,hurt){
    const p=stagePoint(tgt,.5);
    if(!p) return false;
    if(opt.chaseKey==='byControl'){
      const snow=byChristmas(), light=snow?'#d6faff':'#58ffda';
      if(cfOnce('byBind',180/timeScale())){
        stagePlay(src,'beryl:bind');
        const h=byCoinPoint(src);
        if(h){
          cfFlash(h,byGold,.92);
          bySpin(.38,.3,k=>byOffset(h,0,1.6*k*(1-k)));
        }
      }
      // 連續追擊間隔 400ms，翻腕時讓彩窗和兩枚已選水晶一起收束。
      byIris(p,2.18,.33,true);
      const gems=src.crys.map(key=>Object.keys(BY_CRYS).indexOf(key));
      for(let i=0;i<4;i++){
        cfSprite(byGemTex(gems[i%2]),.43,.33,(k,s)=>{
          const t=i*Math.PI/2+(snow?-1:1)*1.6*(1-k),r=.96*(1-k**3);
          s.position.copy(byOffset(p,r*Math.cos(t),r*Math.sin(t)));
          s.material.rotation=t+Math.PI/2;
        },{aspect:.75});
      }
      vfxLater(300,()=>{
        if(!actorOf(tgt)) return;
        cfFlash(p,light,1.45);
        cfBurst(p,snow?'#ffffff':byGold,12,2,.15);
        cfPoly(p,snow?6:8,snow?'#ff5371':byGold,{from:.1,to:.88,life:.23});
        hurt();
        if(cfOnce('bySnap',180/timeScale())) threeShake(.23);
      });
      return true;
    }
    if(opt.ult){
      byBreak(p,true);
      cfPoly(byOffset(p,0,-.68),8,byGold,{flat:true,from:.1,to:1.65});
      hurt();
      return true;
    }
    if(opt.skey==='byS2'){
      const h=byCoinPoint(src);
      if(!h) return false;
      bySpin(.46,.32,k=>byOffset(h.clone().lerp(p,k),0,1.6*k*(1-k)));
      cfArrow(h,p,{col:'#ff8724',core:byGold,arc:.4,life:.32,len:.72,
        onHit:()=>{ byBreak(p,true); cfBurst(p,byGold,14); cfPoly(p,8,byGold,{from:.1,to:.86,life:.32}); hurt(); threeShake(.26); }});
      return true;
    }
    return false;
  },
  frame(a,u,dt){
    byFinale.preload();
    cfOrbit(a,dt,Math.min(6,u.coin||0),6,()=>bySprite(byCoinTex()),
      {r:.79,y:.83,speed:1.25,scale:.23});
    if(a.orbit) a.orbit.forEach((m,i)=>{ m.userData.ax=.2+.8*Math.abs(Math.cos(a.orbT*2+i)); });
  }
};

;
'use strict';
// 蜜塔蘭・巴黎之夢。動作與粒子只讀取築夢、睡夢及共享狀態。
(()=>{
const tau=Math.PI*2, gold='#ffce66', rose='#ff4385';
const smooth=(x,a,b)=>{ const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k); };
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
Object.assign(ANIM,{
  'mi:flick':{dur:.69,keys:[
    [0,{}],[.28,{spine:.07,armLL:.18,handL:.16,x:-.045,head:.07}],
    [.45,{spine:-.09,head:-.06,armUL:.035,armLL:-.33,handL:-.16,x:.085,skirt:.06,glow:.8}],
    [.68,{spine:-.04,armLL:-.21,x:.045}],[1,{}]]},
  'mi:echo':{dur:.55,keys:[
    [0,{}],[.24,{spine:-.055,armLL:-.18,head:-.1}],
    [.49,{armLL:.22,handL:.17,spine:.06,head:.08,y:.03,glow:.7}],[1,{}]]},
  'mi:dream':{dur:1,keys:[
    [0,{}],[.24,{head:.05,spine:.025,armLL:.13,glow:.5}],
    [.6,{head:-.19,armLL:-.27,spine:-.11,sy:.945,skirt:-.06}],[1,{}]]},
  'mi:awaken':{dur:.86,keys:[
    [0,{}],[.19,{head:-.13,armLL:-.2,spine:-.065,sy:.96}],
    [.45,{head:.105,armLL:.24,handL:.08,spine:.065,y:.075,glow:1}],
    [.7,{head:.05,armLL:.12,y:.038}],[1,{}]]},
  'mi:curtain':{dur:3.35,keys:[
    [0,{}],[.16,{spine:-.045,head:-.15,armLL:-.25,handL:.07,sy:.96}],
    [.28,{spine:.035,head:.09,armLL:.19,handL:.09,y:.03,glow:.9}],
    [.4,{head:.135,spine:.08,armLL:.25,y:.11,skirt:.055}],
    [.58,{head:.09,armLL:.08,y:.14,skirt:-.065}],
    [.7,{head:-.07,armUL:.03,armLL:-.32,spine:-.075,handL:-.18,y:.065,glow:.95}],
    [.86,{head:-.16,spine:-.095,armLL:-.23,sy:.955}],[1,{}]]}
});
function palm(c){
  const hand=actorOf(c)?.rig?.bones.handL;
  return hand?hand.localToWorld(V(45/1536,130/1536,.045)):stagePoint(c,.84);
}
function starTex(){
  return cfTex('miStar',128,128,g=>{
    g.translate(64,64);
    g.fillStyle='#fff6b7';g.shadowColor='#ff912b';g.shadowBlur=10;
    for(const r of [58,35]){
      g.beginPath();g.moveTo(0,-r);
      for(let i=0;i<4;i++){ g.quadraticCurveTo(4,-4,r,0);g.rotate(tau/4); }
      g.fill();g.rotate(tau/8);g.fillStyle='white';
    }
  });
}
function moonTex(){
  return cfTex('miMoon',256,256,g=>{
    const tint=g.createLinearGradient(25,18,185,232);
    ['#fffad6','#f1a237','#fff0a4','#e45124','#fffac1'].forEach((c,i)=>tint.addColorStop(i/4,c));
    g.fillStyle=tint;g.strokeStyle='#fff3ae';g.lineWidth=4;g.shadowColor='#e63768';g.shadowBlur=14;
    g.beginPath();g.moveTo(178,24);g.bezierCurveTo(-13,-18,-13,277,214,201);
    g.bezierCurveTo(84,203,74,49,178,24);g.fill();g.stroke();
    g.shadowBlur=0;g.fillStyle='#b2194f';
    for(const [x,y,r] of [[87,81,6],[75,119,13],[90,162,8],[115,185,5]]){
      g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.76,y);g.lineTo(x,y+r);g.lineTo(x-r*.76,y);g.fill();
    }
    g.drawImage(starTex().image,124,50,92,108);
  });
}
function burst(p,n,r){
  cfFlutter(starTex(),n,.24,.68,()=>{
    const a=rnd2(0,tau),v=rnd2(.55,1.65)*r;
    return {p:[p.x,p.y,p.z+.1],v:[Math.cos(a)*v,.75+Math.sin(a)*v,rnd2(-.2,.2)]};
  },{grav:3,add:true});
}
// 帶狀網格沿拋物線前進。連續追擊分開走上、下弧。
function trail(start,end,bend,width,tint,life){
  const geo=new THREE.BufferGeometry(),n=24,verts=new THREE.BufferAttribute(new Float32Array(6*(n+1)),3),idx=[];
  for(let i=0;i<n;i++){ const j=i*2;idx.push(j,j+1,j+2,j+1,j+2,j+3); }
  geo.setAttribute('position',verts);geo.setIndex(idx);
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:tint,side:THREE.DoubleSide,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.frustumCulled=false;
  const at=k=>{
    const p=start.clone().lerp(end,k); p.y+=Math.sin(k*Math.PI)*bend;return p;
  };
  cfFx(m,life,k=>{
    for(let i=0;i<=n;i++){
      const f=i/n,u=clamp(1.7*k-.7*(1-f),0,1),p=at(u),w=width*Math.sin(f*Math.PI)*Math.sin(u*Math.PI);
      verts.setXYZ(2*i,p.x,p.y-w,p.z);verts.setXYZ(2*i+1,p.x,p.y+w,p.z);
    }
    verts.needsUpdate=true;m.material.opacity=cfFade(k)*.84;
  });
  cfSprite(starTex(),width*6,life*.6,(k,s)=>{ s.position.copy(at(k));s.material.rotation=k*3; },{add:true});
}
function hit(c,tgt,opt,hurt){
  const actor=actorOf(c),victim=actorOf(tgt);
  if(!actor||!victim)return false;
  const now=performance.now(), follow=!!opt.chase;
  if((now-(actor.miLast??-1000))*timeScale()>140)actor.miHits=0;
  actor.miLast=now;
  const i=actor.miHits++, bend=follow?(i%2?1.65:-.75):.48;
  if(follow&&!i&&!c.sleep)stagePlay(c,'mi:echo');
  const valid=()=>T3.mode==='battle'&&actorOf(c)===actor&&actorOf(tgt)===victim;
  vfxLater(i*86+(follow&&!i?107:0),()=>{
    if(!valid())return;
    const a=palm(c),b=stagePoint(tgt,.54);
    trail(a,b,bend,.12,follow?gold:rose,.38);
    trail(a,b,bend+.07,.036,'#fffbe2',.38);
    cfSprite(moonTex(),follow?.68:.96,.28,(k,s)=>{
      s.position.copy(a).lerp(b,k);s.position.y+=Math.sin(k*Math.PI)*bend;
      s.material.rotation=k*4.9;
    });
    vfxLater(228,()=>{
      if(!valid())return;
      hurt();burst(b,follow?9:15,1.55);
      cfSprite(T3.glowTex,1.9,.35,(k,s)=>{s.position.copy(b);s.material.color.set(follow?gold:rose);},{add:true});
      fxSlash(b,follow?gold:rose,i%2?-1:1,opt.crit?1.3:.91);
    });
  });
  return true;
}
function warmth(c){
  const awake=hasBuff(c,'mitaEmp'),p=stagePoint(c,.5);
  stagePlay(c,awake?'mi:awaken':'mi:dream');
  if(!p)return;
  const n=awake?(c.crystal?9:5):2;
  for(let i=0;i<n;i++)cfSprite(awake?starTex():moonTex(),awake?.55:.51,1.06,(k,s)=>{
    const a=i*tau/n+k*4,r=Math.sin(k*Math.PI)*.97;
    s.position.set(p.x+Math.cos(a)*r,p.y+.96*k+.17*Math.sin(a),p.z+.2+Math.sin(a)*r);
    s.material.rotation=awake?a:.4*Math.sin(a);
  });
  fxRing(p,awake?gold:rose,1.7,cfLife(.89));
}
let requested=false, paris, active;
function setParis(url){
  new THREE.TextureLoader().load(url,t=>{
    t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;paris=t;
  });
}
function frame(a,u,dt){
  if(!requested){
    requested=true;
    const script=document.createElement('script');
    script.src='assets/bg/mitalan-paris.js';document.head.appendChild(script);
  }
  const dream=u.sleep,lit=hasBuff(u,'mitaEmp'),t=a.anim.t;
  a.anim.poseK=1;
  a.anim.pose=dream?{head:-.12,spine:-.05,armLL:-.17,y:.012*Math.cos(2*t)}:
    {armLL:.045*Math.sin(2*t),handL:.045*Math.cos(2*t),head:.025*Math.sin(1.35*t),skirt:.022*Math.sin(t)};
  if(a.anim.dead||!vfxOn()){ a.extra.visible=false;return; }
  a.extra.visible=true;
  if(!a.miLight){
    a.miLight=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:gold,
      blending:THREE.AdditiveBlending,depthWrite:false}));
    a.miLight.renderOrder=4300;a.extra.add(a.miLight);
  }
  a.miLight.position.copy(palm(u)).sub(a.extra.position);
  a.miLight.scale.setScalar((lit?.78:.39)+.09*Math.sin(t*4));
  a.miLight.material.opacity=lit?.85:.54;
  cfOrbit(a,dt,lit?3:dream?2:0,3,()=>new THREE.Sprite(new THREE.SpriteMaterial({
    map:dream?moonTex():starTex(),transparent:true,depthWrite:false
  })),{r:.68,y:dream?1.96:1.05,speed:dream?.72:2,scale:dream?.26:.32});
  for(const s of a.orbit||[])s.material.map=dream?moonTex():starTex();
}

// 舞台背景在螢幕空間繪製，絲絨側幕和金色滾邊隨開場向兩側捲起。
function scenery(root){
  const uniforms={city:{value:paris||T3.glowTex},ready:{value:paris?1:0},
    aspect:{value:1},fade:{value:0},openK:{value:0},pan:{value:0},dawn:{value:0}};
  const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.98,1.);}';
  function plane(order,fragmentShader){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,uniforms,vertexShader,fragmentShader}));
    m.frustumCulled=false;m.renderOrder=order;root.add(m);
  }
  plane(10,`varying vec2 v; uniform sampler2D city; uniform float ready,aspect,pan,fade,dawn;
    void main(){
      vec2 d=vec2(min(.98,aspect*.49),min(1.,2./aspect));
      d.y*=.96;
      float shift=mix(.22-.035*pan,.3-.19*pan,smoothstep(.48,1.25,aspect));
      vec2 uv=(v-.5)*d+vec2(.5+(.995-d.x)*shift,.5)+vec2(0.,.04*(pan-.5));
      vec3 col=mix(vec3(.1,.035,.21),texture2D(city,clamp(uv,.002,.998)).rgb,ready);
      col*=.96-.55*dot(v-.5,v-.5);
      col+=vec3(.44,.19,.08)*exp(-abs(v.y-.33)*6.)*dawn;
      gl_FragColor=vec4(col,fade);
    }`);
  plane(200000,`varying vec2 v;uniform float openK,fade,aspect;
    void main(){
      float x=min(v.x,1.-v.x),s=1.-openK;
      float edge=.013+.52*s+(.14*pow(v.y,4.)+.02*sin(7.*v.y+1.))*openK;
      float dist=(edge-x)*aspect;
      float pleat=sin((x/max(edge,.01))*34.+v.y*2.5);
      vec3 cloth=mix(vec3(.095,.008,.07),vec3(.72,.053,.20),pow(.5+.5*pleat,1.7));
      float trim=1.-smoothstep(.001,.003,min(abs(dist-.005),abs(dist-.016)));
      trim+=step(.69,cos(v.y*185.))*(1.-smoothstep(.001,.004,abs(dist-.032)));
      gl_FragColor=vec4(mix(cloth,vec3(1.,.74,.32),trim),fade*smoothstep(-.002,.001,dist));
    }`);
  return uniforms;
}
function sprite(root,map,order,add=false){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,
    depthTest:false,fog:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));
  s.renderOrder=order;root.add(s);return s;
}
// 月牙的內外弧共用兩個端點。凹面鑲嵌紅寶石，吊星依序擺動。
function ornament(root){
  const group=new THREE.Group();root.add(group);
  const shape=new THREE.Shape();
  shape.moveTo(.48,.88);shape.bezierCurveTo(-1.43,1.27,-1.43,-1.27,.48,-.88);
  shape.bezierCurveTo(-.73,-.72,-.73,.72,.48,.88);
  const light={value:0},alpha={value:0};
  // 獨立的暖金反射帶，避免戰場燈光將月牙正面照成純白。
  function jewelMaterial(ruby){
    return new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{light,alpha,ruby:{value:ruby?1:0}},
      vertexShader:`varying vec3 N,P;void main(){
        N=normalize(normalMatrix*normal);P=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec3 N,P;uniform float light,alpha,ruby;
        void main(){
          vec3 n=normalize(N);
          float band=.5+.5*sin(11.*P.y-4.*P.x+5.*n.x+2.*n.y+light);
          float edge=1.-abs(n.z);
          float flash=pow(max(0.,dot(n,normalize(vec3(.5,.48,1.)))),15.);
          vec3 gold=mix(vec3(.61,.24,.06),vec3(1.,.83,.39),band);
          vec3 red=mix(vec3(.32,.02,.13),vec3(1.,.095,.35),band);
          vec3 c=mix(gold,red,ruby)+vec3(.96,.87,.65)*(flash+.42*edge+.4*pow(band,13.));
          gl_FragColor=vec4(c,alpha);
        }`
    });
  }
  const body=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.065,bevelThickness:.024,
    bevelSize:.025,bevelSegments:3,curveSegments:48}),jewelMaterial(false));
  body.renderOrder=200;group.add(body);
  for(const path of [shape.curves[0],shape.curves[1]]){
    const points=path.getPoints(88).map(p=>V(p.x,p.y,.096));
    const rim=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({color:'#fff6c5',fog:false,transparent:true}));
    rim.renderOrder=210;group.add(rim);
  }
  const gems=[];
  for(let i=-4;i<=4;i++){
    const a=i*.36;
    const ruby=new THREE.Mesh(new THREE.OctahedronGeometry(1),jewelMaterial(i%2===0));
    ruby.position.set(.27-.97*Math.cos(a),.86*Math.sin(a),.107);
    ruby.scale.setScalar(i%2?.041:i===0?.146:.079);
    ruby.renderOrder=250;group.add(ruby);gems.push(ruby);
  }
  const strings=[[-.67,-.67,.29],[-.44,-.84,.41],[-.17,-.93,.25],[.31,.88,.69]].map(([x,y,len])=>{
    const pivot=new THREE.Group();pivot.position.set(x,y,.11);group.add(pivot);
    const wire=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,len,6),
      new THREE.MeshBasicMaterial({color:'#ffdf8e',transparent:true,fog:false}));
    wire.position.y=-len*.5;wire.renderOrder=300;pivot.add(wire);
    const star=sprite(pivot,starTex(),400);star.position.y=-len;star.scale.setScalar(len>.5?.65:.28);
    return pivot;
  });
  const halo=sprite(root,T3.glowTex,150,true);halo.material.color.set('#ff8b45');
  return (p,size,t,fade)=>{
    group.position.copy(p);group.scale.setScalar(size);group.visible=size>.005;
    group.rotation.set(.08*Math.cos(3*t),.38*Math.sin(3*t)+tau*smooth(t,.77,1.52),-.22+.16*Math.sin(t*2));
    gems.forEach((m,i)=>m.rotation.y=t*3+i);
    strings.forEach((m,i)=>m.rotation.z=.21*Math.sin(6*t+i*.68));
    group.traverse(o=>{if(o.material)o.material.opacity=fade;});
    light.value=t*3;alpha.value=fade;
    halo.position.copy(p);halo.scale.setScalar(size*4.4);halo.material.opacity=.48*fade;
  };
}
function constellation(root,allies){
  const particles=Array.from({length:T3.mobile?36:84},(_,i)=>{
    const s=sprite(root,starTex(),500,true),a=i*2.4;
    s.material.color.set(i%3?gold:rose);
    return {s,a,r:rnd2(.6,2.1),delay:rnd2(0,.34),dest:allies[i%allies.length]};
  });
  return (t,p,fade)=>{
    for(const {s,a,r,delay,dest} of particles){
      const open=smooth(t,.68+delay,1.74),send=smooth(t,1.97+delay,2.72+delay);
      const angle=a+open*3+t*.45;
      s.position.copy(p).add(V(Math.cos(angle)*r*1.48,Math.sin(angle)*r,Math.sin(a*7)*.55).multiplyScalar(open));
      s.position.lerp(dest,send);s.position.y+=Math.sin(send*Math.PI)*.46;
      s.material.rotation=angle;s.material.opacity=open*fade*(1-send);
      s.scale.setScalar(.04+r*.053+.038*Math.sin(a+t*6));
    }
  };
}
const hitMs=2850,end=3.32;
function finale(c){
  active?.stop();
  const actor=actorOf(c),origin=stagePoint(c,.55);
  if(!actor||!origin)return;
  const party=aliveAllies().map(u=>stagePoint(u,.71)).filter(Boolean);
  if(!party.length)return;
  const arm=actor.rig?.meshes.find(m=>m.userData.layer===2)?.material;
  const original=arm?.map;
  // 手臂圖層的月牙離手後暫時隱藏，改由舞台上的立體月牙接續。
  const emptyHand=original&&cfTex('miReleased',1024,1536,g=>{
    g.drawImage(original.image,0,0);g.clearRect(821,172,133,155);
  });
  const center=party.reduce((p,q)=>p.add(q),V()).multiplyScalar(1/party.length);
  const root=new THREE.Group();T3.scene.add(root);
  const sky=scenery(root),moon=ornament(root),stars=constellation(root,party);
  const seals=party.map(p=>{
    const s=sprite(root,moonTex(),5900);s.position.copy(p);s.position.y+=1.15;return s;
  });
  const mist=cfTex('miMist',512,160,g=>{
    for(let i=0;i<46;i++){
      const x=54+404*(i/45),y=80+Math.sin(i*5)*19,r=33+22*Math.sin(i/45*Math.PI);
      const dust=g.createRadialGradient(x,y,0,x,y,r);
      dust.addColorStop(0,'#ffe6dc8a');dust.addColorStop(.53,'#ff8aaa47');dust.addColorStop(1,'#c6529900');
      g.fillStyle=dust;g.fillRect(x-r,y-r,2*r,2*r);
    }
  });
  const clouds=party.map((p,i)=>{
    const s=sprite(root,mist,51);s.position.set(p.x,.015,p.z);s.scale.set(2.67,.55,1);
    return s;
  });
  const actors=[...T3.actors.values()];
  const initial=actors.map(a=>[a,(a.rig?.meshes||[]).map(m=>[m,m.material.opacity]),a.extra?.visible]);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speed=timeScale(),start=performance.now(),duration=end*1000/speed;
  const ui=['game','banner','huds','fx'].map(id=>$(id).animate([
    {opacity:1},{opacity:0,offset:.08},{opacity:0,offset:.87},{opacity:1}
  ],duration));
  stagePlay(c,'mi:curtain');
  let launch;
  function frame(){
    const t=(performance.now()-start)*speed/1000;
    if(T3.mode!=='battle'||actorOf(c)!==actor||t>=end){stop();return;}
    const fade=smooth(t,0,.31)*(1-smooth(t,2.89,end));
    const rise=smooth(t,.76,1.72),share=smooth(t,1.99,2.81);
    const cam=T3.cam,aspect=cam.aspect;
    const vertical=1-smooth(aspect,.55,1.08);
    const focus=origin.clone().add(V(Math.min(.43,aspect*.36)+.22*vertical*rise,.16+(.39+.3*vertical)*rise,0));
    focus.lerp(center,share);
    const zoom=Math.max(2.72+1.01*rise,(2.02+rise*1.34)/aspect);
    const width=Math.max(...party.map(q=>Math.abs(q.x-center.x)))*2+2.56;
    const h=THREE.MathUtils.lerp(zoom,Math.max(4.45,width/aspect),share);
    if(!reduced){
      const d=h/(2*Math.tan(cam.fov*Math.PI/360));
      cam.position.lerp(focus.clone().add(V(.12-.26*rise,.13+.83*share,d)),fade);
      cam.lookAt(T3.camLook.clone().lerp(focus,fade));
      cam.rotateZ(.035*fade*(rise*2-1));cam.updateMatrixWorld();
    }
    sky.aspect.value=aspect;sky.fade.value=fade;sky.pan.value=rise;
    sky.openK.value=reduced?1:smooth(t,.12,.74);
    sky.dawn.value=smooth(t,2.42,2.84)*(1-smooth(t,2.84,3.18));
    initial.forEach(([a,meshes])=>{
      const hide=a===actor?0:a.unit.isAlly?1-share:1;
      meshes.forEach(([m,o])=>m.material.opacity=o*(1-fade*hide));
      if(a.extra&&fade>.05)a.extra.visible=false;
      a.shadow.material.opacity*=1-fade;a.ring.material.opacity*=1-fade;
    });
    if(!launch&&t>=.76)launch=palm(c);
    if(original)arm.map=t>.81&&t<2.73?emptyHand:original;
    const apex=origin.clone().add(V(1.14,1.09+.86*vertical,0));
    apex.lerp(center.clone().add(V(0,1.36,0)),share);
    const p=(launch||palm(c)).clone().lerp(apex,rise);
    p.y+=.43*Math.sin(Math.PI*rise)+.42*Math.sin(Math.PI*share);
    const shown=smooth(t,.74,.86)*(1-smooth(t,2.09,2.53));
    moon(p,(.12+rise*.62)*shown,t,shown);stars(t,p,fade);
    clouds.forEach((s,i)=>{
      s.position.x=party[i].x+.12*Math.sin(t*2+i);
      s.material.opacity=fade*(party[i].distanceToSquared(origin)<.25?1:share);
    });
    seals.forEach((s,i)=>{
      const k=smooth(t,2.48+.035*i,2.83);
      s.scale.setScalar(.45*k);s.material.opacity=k*fade;s.material.rotation=.25*Math.sin(t*7+i);
    });
  }
  function stop(){
    clearTimeout(timer);ui.forEach(a=>a.cancel());
    if(original)arm.map=original;
    initial.forEach(([a,meshes,vis])=>{
      meshes.forEach(([m,o])=>m.material.opacity=o);
      if(a.extra)a.extra.visible=vis??true;
    });
    T3.scene.remove(root);
    root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
    active=null;
  }
  const timer=setTimeout(stop,duration+50);active={frame,stop};
}
T3.hooks.push(()=>active?.frame());
function lobby(host,close){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const lights=close?[[853,487],[939,449],[845,560],[308,227],[696,614],[459,721],[722,1236]]:
    [[876,256],[919,237],[910,315],[410,243],[627,339],[509,402],[361,961]];
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 1024 1536');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('preserveAspectRatio',close?'xMidYMax meet':'xMidYMid meet');
  svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen';
  svg.innerHTML=lights.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
    <path fill="#fff2b2" d="M0-55Q3-4 39 0Q3 4 0 55Q-3 4-39 0Q-3-4 0-55">
      <animateTransform attributeName="transform" type="scale" values="0;.95;0;0" keyTimes="0;.12;.29;1" dur="4.7s" begin="-${i*.68}s" repeatCount="indefinite"/>
    </path></g>`).join('');
  host.appendChild(svg);
}
CHARFX.mitalan={stageOnly:true,get ultWait(){return vfxOn()?hitMs:1000;},
  cast:{miS1:c=>stagePlay(c,'mi:flick'),miS2:warmth,miUlt:finale},hit,frame,setParis,lobby};
})();

;
'use strict';
// 時之沙的動作、材質、鏡頭各自獨立，技能結算仍由角色檔負責。
const SandTime=(()=>{
  const original=CHARFX.mitalan;
  const wearing=()=>skinOf('mitalan')==='mitalan_sand';
  const tau=2*Math.PI,gold='#ffc052',jade='#45fff1';
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  const ease=(t,a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k);};
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.assign(ANIM,{
    'sand:turn':{dur:.79,keys:[
      [0,{}],[.2,{x:-.047,armLL:.125,head:.09,spine:.058,skirt:-.05}],
      [.39,{x:.083,y:.046,spine:-.124,armLL:-.28,handL:.13,skirt:.095,glow:.78}],
      [.61,{x:.034,y:.026,armLL:-.19,head:-.11,spine:-.045}],[1,{}]]},
    'sand:tick':{dur:.43,keys:[
      [0,{}],[.24,{armLL:-.14,spine:-.054,head:-.069}],
      [.49,{armLL:.15,handL:-.11,head:.105,spine:.05,glow:.57}],[1,{}]]},
    'sand:hush':{dur:1.1,keys:[
      [0,{}],[.25,{armLL:.11,head:.067,y:.065,glow:.35}],
      [.67,{armLL:-.19,head:-.23,spine:-.113,skirt:.06,y:-.018,sy:.925}],[1,{}]]},
    'sand:reverse':{dur:.86,keys:[
      [0,{}],[.27,{armLL:-.22,head:-.15,sy:.94,spine:-.08}],
      [.49,{armLL:.18,head:.142,y:.132,skirt:-.1,glow:.94}],
      [.77,{y:.071,armLL:.09,spine:.04}],[1,{}]]},
    'sand:eternity':{dur:3.87,keys:[
      [0,{}],[.105,{head:-.135,armLL:-.21,spine:-.065,sy:.958}],
      [.205,{armLL:.16,head:.108,spine:.06,y:.107,skirt:-.088,glow:.74}],
      [.32,{armLL:.235,head:.18,y:.172,handL:.105,skirt:.1}],
      [.51,{y:.19,spine:.07,armLL:.05,skirt:-.07}],
      [.66,{head:-.17,y:.025,armLL:-.26,spine:-.116,skirt:.084}],
      [.742,{x:.05,head:.08,y:.145,armLL:.16,handL:-.126,glow:1}],
      [.9,{y:.075,armLL:-.08,spine:-.048,head:-.078}],[1,{}]]}
  });
  function dial(){
    return cfTex('sandDial',768,768,g=>{
      g.translate(384,384);
      const ring=(r,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,tau);g.stroke();};
      ring(297,60,'#003b43c9');ring(331,5,'#ffe999');ring(345,2,'#f1a044');
      ring(265,4,'#ffdb88');ring(247,2,'#83fff5');ring(86,4,'#ffd789');
      g.textAlign='center';g.textBaseline='middle';g.font='bold 33px Georgia';
      const hours='XII I II III IV V VI VII VIII IX X XI'.split(' ');
      for(let i=0;i<60;i++){
        g.fillStyle='#fff4bd';g.fillRect(-2,-364,4,i%5?13:27);
        if(i%5===0){
          g.fillText(hours[i/5],0,-299);
          g.beginPath();g.moveTo(0,-239);g.lineTo(16,-174);g.lineTo(0,-54);g.lineTo(-16,-174);g.closePath();
          g.lineWidth=3;g.strokeStyle='#ffce68';g.stroke();g.fillStyle='#00767296';g.fill();
        }
        g.rotate(tau/60);
      }
    });
  }
  function needle(){
    return cfTex('sandNeedle',96,512,g=>{
      const metal=g.createLinearGradient(0,0,96,0);
      ['#be6d19','#fff5a2','#ffffff','#ed9e28','#8a4214'].forEach((c,i)=>metal.addColorStop(i/4,c));
      g.fillStyle=metal;g.beginPath();g.moveTo(48,0);
      for(const [x,y] of [[83,119],[56,99],[56,367],[83,419],[48,510],[13,419],[40,367],[40,99],[13,119]])g.lineTo(x,y);
      g.closePath();g.fill();g.fillStyle='#00757c';g.beginPath();g.arc(48,420,16,0,tau);g.fill();
    });
  }
  // 金砂共用一批頂點，每幀依參數更新。
  function grains(n,size){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(n*3),3);
    geo.setAttribute('position',pos);
    const m=new THREE.Points(geo,new THREE.PointsMaterial({color:gold,map:T3.glowTex,size,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    m.frustumCulled=false;m.renderOrder=6700;
    m.fill=fn=>{for(let i=0;i<n;i++)fn(pos,i,i/n);pos.needsUpdate=true;};
    return m;
  }
  function clock(p,r,life,reverse=false){
    cfSprite(dial(),r,life,(k,s)=>{
      s.position.copy(p);s.position.z+=.09;s.material.rotation=(reverse?1:-1)*ease(k,0,.82)*1.9;
      s.scale.setScalar(r*(.45+.55*ease(k,0,.32)));s.material.opacity=.83*cfFade(k);
    });
  }
  function hit(c,tgt,opt,hurt){
    const b=stagePoint(tgt,.56),a=actorOf(c),victim=actorOf(tgt);
    if(!a||!b)return false;
    const now=performance.now(),follow=opt.chase;
    if((now-(a.sandLast??-1e4))*timeScale()>180)a.sandCount=0;
    a.sandLast=now;
    const i=a.sandCount++,angle=follow?2.21*i+.94:.28;
    if(!i){
      if(follow&&!c.sleep)stagePlay(c,'sand:tick');
      clock(b,follow?1.72:2.33,.68,follow);
    }
    const delay=Math.min(i,4)*.085;
    const life=.44+delay;
    let struck=false;
    cfSprite(needle(),1,life,(k,s)=>{
      const t=k*life-delay,q=ease(t,.08,.234),r=1.31-1.94*q;
      const theta=angle+.79*(1-ease(t,0,.13));
      s.position.set(b.x+Math.sin(theta)*r,b.y+Math.cos(theta)*r,b.z+.3);
      s.material.rotation=Math.PI-theta;s.material.opacity=ease(t,0,.046)*(1-ease(t,.25,.42));
      s.scale.set(.25,1.37+.72*q,1);
      if(t>.19&&!struck&&actorOf(tgt)===victim){
        struck=true;hurt();cfFlash(b,follow?jade:gold,1.45,.19);cfBurst(b,gold,17,2.3,.13);
      }
    });
    return true;
  }
  function dream(c){
    const p=stagePoint(c,.52),up=hasBuff(c,'mitaEmp');
    if(!p)return;
    stagePlay(c,up?'sand:reverse':'sand:hush');
    clock(p,2.12,1.13,up);
    const dust=grains(T3.mobile?140:330,.092);
    cfFx(dust,1.15,k=>{
      dust.material.opacity=cfFade(k);
      dust.fill((pos,i,f)=>{
        const y=((f+k*1.35)%1-.5)*2.55,r=.32+.43*Math.abs(y),a=i*2.4+6*k;
        pos.setXYZ(i,p.x+r*Math.sin(a),p.y+(up?y:-y),p.z+r*Math.cos(a));
      });
    });
  }
  let city,active,requested=false;
  function setCity(url){
    new THREE.TextureLoader().load(url,t=>{t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;city=t;});
  }
  function frame(a,u,dt){
    if(!requested){
      requested=true;
      const script=document.createElement('script');script.src='assets/bg/mitalan-sand.js';document.head.appendChild(script);
    }
    const t=a.anim.t,lit=hasBuff(u,'mitaEmp');
    a.anim.poseK=1;
    a.anim.pose=u.sleep?{head:-.135,spine:-.05,armLL:-.109,sy:.97}:
      {armLL:.029*Math.cos(t*1.6),skirt:.036*Math.sin(t*1.8),handL:-.045*Math.cos(t*1.6),y:lit?.049+.021*Math.sin(t*2):0};
    a.extra.visible=u.alive&&vfxOn();
    if(!a.extra.visible)return;
    if(!a.dial){
      a.dial=new THREE.Sprite(new THREE.SpriteMaterial({map:dial(),transparent:true,depthWrite:false}));
      a.extra.add(a.dial);a.dial.position.set(0,1.26,-.15);a.dial.renderOrder=75;
    }
    a.dial.visible=u.sleep||lit;a.dial.material.rotation=t*(lit?.63:-.32);
    a.dial.scale.setScalar(lit?2.35:1.72);a.dial.material.opacity=lit?.78:.48;
  }
  // 立體沙漏由旋轉曲面、鏡圈、三根支柱與兩個砂堆構成。
  function hourglass(root){
    const group=new THREE.Group();root.add(group);
    function mesh(geo,color,x,y,z,order=5200){
      const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,metalness:.35,roughness:.34,
        transparent:true,fog:false,depthWrite:false}));
      group.add(m);m.position.set(x,y,z);m.renderOrder=order;return m;
    }
    const profile=[[-.68,.23],[-.61,.39],[-.5,.418],[-.36,.38],[-.12,.103],[0,.039],[.12,.103],[.36,.38],[.5,.418],[.61,.39],[.68,.23]];
    const glass=mesh(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),48),'#91fff6',0,0,0,5300);
    glass.material.metalness=.12;glass.material.roughness=.11;
    const heaps=[];
    for(const d of [-1,1]){
      mesh(new THREE.CylinderGeometry(.54,.54,.1,48),'#a9590a',0,d*.712,0);
      for(const y of [.65,.77])mesh(new THREE.TorusGeometry(.53,.026,10,56),'#ffce62',0,y*d,0).rotation.x=tau/4;
      mesh(new THREE.CylinderGeometry(.24,.37,.09,32),'#00656a',0,d*.8,0).rotation.z=d<0?Math.PI:0;
      const pile=mesh(new THREE.ConeGeometry(.379,.49,40),'#ff9910',0,0,0);
      pile.rotation.z=d>0?Math.PI:0;pile.material.emissive.set('#9e4000');heaps.push(pile);
    }
    for(let i=0;i<3;i++){
      const x=.5*Math.cos(i*tau/3),z=.5*Math.sin(i*tau/3);
      mesh(new THREE.CylinderGeometry(.024,.024,1.34,10),'#ffc452',x,0,z,5310);
      for(const d of [-1,1]){
        mesh(new THREE.OctahedronGeometry(.084),'#f9ac3a',x,d*.5,z,5310).scale.y=1.72;
        mesh(new THREE.OctahedronGeometry(.085),'#019491',x,d*.713,z,5320);
      }
    }
    return (p,t,size,turn,charge)=>{
      group.visible=size>.005;group.position.copy(p);group.scale.setScalar(size);
      group.rotation.set(.15,1.6*t,Math.PI*turn,'ZXY');
      group.traverse(m=>{if(m.material)m.material.opacity=m===glass?.32:1;});
      heaps.forEach((m,i)=>{
        const h=.04+.96*(i?charge:1-charge);
        m.scale.set(Math.sqrt(h),h,Math.sqrt(h));m.position.y=(i?1:-1)*(.635-.245*h);
      });
      return group;
    };
  }

  const end=3.92;
  function cast(c){
    active?.stop();
    const actor=actorOf(c),origin=stagePoint(c,.57);
    if(!actor||!origin)return;
    const root=new THREE.Group();T3.scene.add(root);
    const sky={mapCity:{value:city||T3.glowTex},aspect:{value:1},fade:{value:0},zoom:{value:0},sun:{value:0}};
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:sky,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
      fragmentShader:`varying vec2 v;uniform sampler2D mapCity;uniform float aspect,fade,zoom,sun;
      void main(){
        float h=min(.99,1.97/aspect)*(1.-.21*zoom),w=h*aspect*.5;
        vec2 uv=(v-.5)*vec2(w,h)+vec2(.5+(.995-w)*(.21+.2*zoom),.5);
        vec3 c=texture2D(mapCity,uv).rgb*(.94-.63*dot(v-.5,v-.5)-.39*zoom);
        gl_FragColor=vec4(c+sun*vec3(.72,.46,.19),fade);
      }`
    }));
    plane.renderOrder=10;plane.frustumCulled=false;root.add(plane);
    const glass=hourglass(root),dust=grains(T3.mobile?720:1650,.053);root.add(dust);
    function sprite(map,order){
      const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,depthWrite:false,transparent:true,fog:false}));
      root.add(s);s.renderOrder=order;return s;
    }
    const face=sprite(dial(),100),hands=[sprite(needle(),120),sprite(needle(),121)];
    const ring=sprite(T3.ringTex,62);ring.material.color.set(gold);
    const arm=actor.rig?.meshes.find(m=>m.userData.layer===2)?.material,originalMap=arm?.map;
    const empty=originalMap&&cfTex('sandOpenPalm',1024,1536,g=>{
      g.drawImage(originalMap.image,0,0);
      g.beginPath();g.moveTo(839,114);g.lineTo(984,114);g.lineTo(984,305);g.lineTo(947,328);g.lineTo(839,332);g.closePath();g.clip();
      g.clearRect(833,104,158,241);
    });
    const actors=[...T3.actors.values()].map(a=>({a,vis:a.extra?.visible,
      layers:(a.rig?.meshes||[]).map(m=>[m.material,m.material.opacity])}));
    const speed=timeScale(),start=performance.now(),duration=1000*end/speed,still=reduced();
    const ui=['game','huds','fx','banner'].map(id=>$(id).animate([
      {opacity:1},{opacity:0,offset:.07},{opacity:0,offset:.91},{opacity:1}
    ],duration));
    stagePlay(c,'sand:eternity');
    let release;
    function tick(){
      const t=(performance.now()-start)*speed/1000;
      if(t>=end||T3.mode!=='battle'||actorOf(c)!==actor){stop();return;}
      const fade=ease(t,0,.34)*(1-ease(t,3.46,end));
      const rise=ease(t,.69,1.39),turn=ease(t,1.22,1.97),flow=ease(t,1.96,2.74);
      const bloom=ease(t,2.65,3.27),zoom=ease(t,.96,1.8)*(1-ease(t,2.74,3.32));
      const cam=T3.cam,aspect=cam.aspect,vertical=1-ease(aspect,.62,1.15);
      sky.aspect.value=aspect;sky.fade.value=fade;sky.zoom.value=zoom;
      sky.sun.value=(still?.09:.41)*Math.exp(-(((t-2.82)*10)**2));
      const palm=actor.rig?.bones.handL.localToWorld(V(40/1536,131/1536,.05))||origin;
      if(!release&&t>=.69)release=palm;
      if(arm)arm.map=t>.74&&t<3.17?empty:originalMap;
      const high=origin.clone().add(V(1.36-.65*vertical,1.03+1.19*vertical,.26));
      const p=(release||palm).clone().lerp(high,rise);
      p.y+=.36*Math.sin(rise*Math.PI);
      const center=p.clone().lerp(origin,bloom);
      const focus=origin.clone().add(V(.29,.08+rise*.45,0)).lerp(p,zoom);
      if(!still){
        const h=Math.max(2.96+.79*rise,2.39/aspect)*(1-.13*zoom);
        const d=h/(2*Math.tan(cam.fov*Math.PI/360));
        cam.position.lerp(focus.clone().add(V(.18*Math.sin(t*3),.06,d)),fade);
        cam.lookAt(T3.camLook.clone().lerp(focus,fade));cam.rotateZ(.054*Math.sin(t*3)*fade);cam.updateMatrixWorld();
      }
      for(const {a,layers} of actors){
        for(const [mat,o] of layers)mat.opacity=o*(1-fade*(a===actor?zoom:1));
        if(a.extra&&fade>.02)a.extra.visible=false;
        a.ring.material.opacity*=1-fade;a.shadow.material.opacity*=1-fade;
      }
      ring.position.copy(origin);ring.position.y=.01;ring.scale.set(2.4+.7*bloom,.37,1);
      ring.material.opacity=.63*fade*(1-zoom);
      const scale=(.18+.85*rise)*ease(t,.69,.8)*(1-ease(t,2.66,2.91));
      const model=glass(p,t,scale,turn,1-flow);
      const r=.62+rise*2.48+.54*bloom;
      face.position.copy(center);face.scale.setScalar(r);face.material.rotation=-.5*t+2.6*turn+flow*1.5;
      face.material.opacity=ease(t,.89,1.55)*fade*.88;
      hands.forEach((s,i)=>{
        const a=(i?-.78:.84)+(i?1:3)*(flow+turn)*Math.PI;
        const len=r*(i?.27:.39);
        s.position.copy(center).add(V(-Math.sin(a)*len*.31,Math.cos(a)*len*.31,.03));
        s.scale.set(.16*len,len,1);s.material.rotation=a;s.material.opacity=face.material.opacity;
      });
      dust.material.opacity=fade;dust.fill((pos,i,f)=>{
        const a=i*2.4+t*(1+i%5*.3),y=((f+flow*1.6)%1-.5)*1.12;
        const w=(.014+.18*y*y)*Math.sin(i*17);
        const q=V(w,y,w).applyEuler(model.rotation).multiplyScalar(scale).add(p);
        const scatter=i%4===0?1:1-ease(t,.6,1.55)+bloom;
        const radius=.43+(i%149)/92;
        const dest=center.clone().add(V(Math.cos(a)*radius,Math.sin(a)*radius,Math.sin(i)*.36));
        if(t<1.55)dest.lerp(origin.clone().add(V(4*f-2,Math.sin(i+t),.26)),1-rise);
        q.lerp(dest,scatter);pos.setXYZ(i,q.x,q.y,q.z);
      });
    }
    function stop(){
      clearTimeout(timer);ui.forEach(a=>a.cancel());
      if(arm)arm.map=originalMap;
      for(const {a,vis,layers} of actors){
        for(const [m,o] of layers)m.opacity=o;
        if(a.extra)a.extra.visible=vis??true;
      }
      T3.scene.remove(root);root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
      active=null;
    }
    const timer=setTimeout(stop,duration+60);active={tick,stop};
  }
  T3.hooks.push(()=>active?.tick());
  function lobby(host,close){
    if(reduced())return;
    const [x,y]=close?[882,373]:[916,232];
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 1024 1536');svg.setAttribute('aria-hidden','true');
    svg.setAttribute('preserveAspectRatio',close?'xMidYMax meet':'xMidYMid meet');
    svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen';
    svg.innerHTML=Array.from({length:23},(_,i)=>`<circle r="${2+i%4}" fill="#ffe286">
      <animateMotion path="M${x} ${y} q${i%2?110:-110} -130 ${i*39%350-175} -${130+i*9}" dur="3.7s" begin="-${i*.16}s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;1;0" dur="3.7s" begin="-${i*.16}s" repeatCount="indefinite"/></circle>`).join('');
    host.appendChild(svg);
  }
  const skin={stageOnly:true,get ultWait(){return vfxOn()?3460:1000;},
    cast:{miS1:c=>stagePlay(c,'sand:turn'),miS2:dream,miUlt:cast},frame,hit,lobby};
  Object.defineProperty(CHARFX,'mitalan',{enumerable:true,get:()=>wearing()?skin:original});
  return {setCity};
})();

;
'use strict';
// 白沫行禮時手掌貼胸，重心和裙襬反向擺動。
Object.assign(ANIM,{
  'baimo:gather':{dur:.76,keys:[
    [0,{}],[.24,{head:-.1,spine:.06,skirt:-.06,sy:.97}],
    [.49,{head:.1,y:.075,skirt:.09,armLR:.06,glow:.65}],
    [.73,{head:.04,y:.02,skirt:-.05}],[1,{}]]},
  'baimo:give':{dur:.78,keys:[
    [0,{}],[.21,{head:.06,spine:.045,skirt:-.08}],
    [.46,{head:-.13,spine:-.105,sy:.94,skirt:.11,glow:.8}],
    [.68,{head:-.08,sy:.97,skirt:.04}],[1,{}]]},
  'baimo:ult':{dur:3.12,keys:[
    [0,{}],[.13,{head:-.12,spine:-.08,sy:.94,skirt:.07}],
    [.24,{head:-.06,spine:-.05,sy:.97,glow:.3}],
    [.39,{y:.19,head:.09,spine:.05,skirt:-.1,glow:.6}],
    [.55,{y:.29,head:.13,skirt:.07,armLR:.08,glow:.85}],
    [.68,{y:.24,head:.035,spine:-.06,skirt:.1}],
    [.75,{y:.12,head:-.095,spine:-.1,glow:1}],
    [.82,{sy:.955,skirt:-.07}],[.93,{head:.05,skirt:.045}],[1,{}]]}
});
const baimoTowerTex=()=>cfTex('ivoryRook',128,256,g=>{
  const pearl=g.createLinearGradient(12,0,116,0);
  ['#bf914b','#fffefa','#fff4cd','#ac8650'].forEach((c,i)=>pearl.addColorStop(i/3,c));
  g.fillStyle=pearl; g.lineWidth=5; g.strokeStyle='#946432';
  g.beginPath();
  for(const [x,y] of [[10,20],[34,20],[34,43],[52,43],[52,20],[76,20],[76,43],[94,43],[94,20],[118,20],[114,75],[90,88],[102,193],[119,207],[121,238],[7,238],[9,207],[26,193],[38,88],[14,75]]) g.lineTo(x,y);
  g.closePath();g.fill();g.stroke();
  g.fillStyle='#009875';g.save();g.translate(64,139);g.rotate(Math.PI/4);
  g.fillRect(-18,-18,36,36);g.strokeRect(-18,-18,36,36);g.restore();
  g.fillStyle='#ffcf65';g.fillRect(19,68,90,8);g.fillRect(14,204,100,8);
});
function bmBloom(c,life){
  const h=cfHand(c); if(!h)return;
  for(let i=0;i<6;i++)cfSprite(baimoPetal(),.28,life,(k,s)=>{
    const a=i*Math.PI/3+k*3,r=.13+.48*k;
    s.position.set(h.x+r*Math.cos(a),h.y+.12+k*.52+r*Math.sin(a),h.z+.28);
    s.material.rotation=a;
  });
}
const baimoPetal=()=>cfTex('petal',48,48,g=>{ const r=g.createLinearGradient(0,0,48,48); r.addColorStop(0,'#ffffff'); r.addColorStop(1,'#a7f3c8'); g.fillStyle=r; g.beginPath(); g.moveTo(24,3); g.bezierCurveTo(46,16,40,40,24,45); g.bezierCurveTo(8,40,2,16,24,3); g.fill(); });
// 象牙塔從地面升起，結尾化成光點
function baimoTower(x,z,h,life,order){ const s=cfSprite(baimoTowerTex(),1,life,(k,sp)=>{ const u=1-Math.pow(1-Math.min(1,k/.25),3), H=h*Math.max(.02,u); sp.scale.set(h*.5,H,1); sp.position.set(x,H/2,z); sp.material.opacity=k>.75?(1-k)/.25:1; },{fade:false}); if(order!=null) T3.fx[T3.fx.length-1].order=order;
  vfxLater(life*720,()=>sfxParticles(22,'#d9ffe9',.2,.9,()=>({p:[x+rnd2(-.2,.2)*h,rnd2(.1,.9)*h,z+.1],v:[rnd2(-.3,.3),rnd2(.5,1.6),0]}),{})); return s; }
const baimoPetals=(p,n,spd,life=1.1)=>cfFlutter(baimoPetal(),n,.26,life,()=>{ const a=Math.random()*6.28; return {p:[p.x+rnd2(-.3,.3),p.y+rnd2(-.3,.3),p.z+.3],v:[Math.cos(a)*spd*rnd2(.4,1),Math.sin(a)*spd*rnd2(.3,.9)+.5,rnd2(-.2,.2)]}; },{grav:1.2});
// 鈴蘭的花冠和葉片分開繪製，花朵跟著花莖垂下。
const bmBell=()=>cfTex('bmBell',160,176,g=>{
  const r=g.createLinearGradient(16,0,144,0);
  ['#57bca6','#fffbe1','#ffffff','#c4ffdf','#549e83'].forEach((c,i)=>r.addColorStop(i/4,c));
  g.fillStyle='#ffcf57';
  for(const x of [61,80,99]){g.beginPath();g.arc(x,137-Math.abs(80-x)*.32,8,0,7);g.fill();}
  g.fillStyle=r; g.lineWidth=3; g.strokeStyle='#fff4b3';
  g.beginPath();g.moveTo(80,19);
  g.bezierCurveTo(13,23,48,94,9,112);
  g.quadraticCurveTo(25,132,45,115);g.quadraticCurveTo(60,146,80,119);
  g.quadraticCurveTo(100,146,115,115);g.quadraticCurveTo(135,132,151,112);
  g.bezierCurveTo(112,94,147,23,80,19);g.fill();g.stroke();
  g.fillStyle='#6ed6a2';g.beginPath();g.moveTo(80,3);g.lineTo(105,32);
  g.lineTo(80,24);g.lineTo(55,32);g.fill();
});
const bmLeaf=()=>cfTex('bmLeaf',128,256,g=>{
  const r=g.createLinearGradient(0,128,128,128);
  r.addColorStop(0,'#a9ffbe');r.addColorStop(.5,'#2eae79');r.addColorStop(1,'#054336');
  g.fillStyle=r;g.strokeStyle='#d8ffaf';g.lineWidth=3;
  g.beginPath();g.moveTo(64,250);g.bezierCurveTo(2,163,-8,112,64,4);
  g.bezierCurveTo(142,132,118,195,64,250);g.fill();g.stroke();
  g.beginPath();g.moveTo(64,235);g.lineTo(64,12);g.stroke();
});
function bmFlower(p,size,life){
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cfSprite(i%2?baimoPetal():bmLeaf(),1,life,(k,s)=>{
      const open=1-(1-Math.min(1,k*2.6))**3;
      const t=a+.35*open, r=size*open*(i%2?.35:.46);
      s.position.set(p.x+r*Math.sin(t),p.y+r*Math.cos(t)+k*.4,p.z+.22);
      s.scale.set(r*1.06,r*1.95,1);s.material.rotation=-t;
    });
  }
  cfFlash(p,'#fff9bb',size*1.8,life*.7);
}
function bmStem(p,dir,h,life){
  const at=t=>new THREE.Vector3(p.x+dir*h*(.45*t**3-.12*t),h*(1.92*t-1.06*t*t),p.z);
  const curve=new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>at(i/12)));
  const stem=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.017,5,false),cfMat('#87d691'));
  stem.geometry.setDrawRange(0,0);
  cfFx(stem,life,k=>{
    stem.geometry.setDrawRange(0,30*Math.floor(48*Math.min(1,k*2.9)));
    stem.material.opacity=cfFade(k);
  },25);
  for(let i=0;i<5;i++){
    const t=.57+i*.106, b=at(t), height=h*(.165-.013*i);
    const drop=.12+.16*(i%2);
    const thread=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,drop,5),cfMat('#b4ed88'));
    thread.position.copy(b);thread.position.y-=drop/2;
    cfFx(thread,life,k=>{thread.material.opacity=cfFade(k)*Math.min(1,Math.max(0,k-t*.345)*12);},26);
    b.y-=drop;
    cfSprite(bmBell(),height,life,(k,s)=>{
      const u=Math.max(0,k-t*.345), a=dir*.38*Math.sin(15*u+i*.42);
      const r=height*Math.min(1,u*12);
      s.position.set(b.x+Math.sin(a)*r*.44,b.y-Math.cos(a)*r*.44,b.z+.04);
      s.material.rotation=a;s.scale.setScalar(r);
    });
  }
}
function bmAfter(c,ms,fn){
  const a=actorOf(c);
  vfxLater(ms,()=>{if(a&&actorOf(c)===a&&T3.mode==='battle')fn();});
}
function bmGarden(c){
  const p=stagePoint(c,0);if(!p)return;
  stagePlay(c,'baimo:ult');
  cfSky('#062d2a',3.25,.9);
  cfFocus(p.x*.64,.12,-2.25,1.48);
  bmBloom(c,1.05);
  for(const d of [-1,1]){
    bmStem(new THREE.Vector3(p.x+d*1.42,0,p.z-.6),-d,3.55,2.95);
    bmAfter(c,430,()=>baimoTower(p.x+d*.91,p.z-.45,1.37,1.9,24));
  }
  bmAfter(c,820,()=>{
    baimoPetals(stagePoint(c,.58),28,1.6,1.6);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      bmAfter(c,i*55,()=>bmFlower(new THREE.Vector3(p.x+1.48*Math.cos(a),.18,p.z+Math.sin(a)),.52,.98));
    }
  });
  bmAfter(c,1490,()=>{
    cfFocus(.45,.05,-.45,1.14);
    const targets=E().map(e=>stagePoint(e,0)).filter(Boolean);
    for(const b of targets){
      for(let j=1;j<=5;j++){
        const q=p.clone().lerp(b,j/5);
        bmAfter(c,110*j,()=>bmFlower(q,j===5?.92:.36,.72));
      }
    }
  });
  bmAfter(c,2370,()=>aliveAllies().forEach((u,i)=>{
    const q=stagePoint(u,0);if(!q)return;
    bmAfter(c,65*i,()=>{
      fxRing(q,'#a9ffdb',1.65,.5);
      cfSprite(bmBell(),.5,.68,(k,s)=>{
        s.position.set(q.x,q.y+.25+k*2.15,q.z+.3);
        s.material.rotation=.25*Math.sin(k*8);
      });
      baimoPetals(q,8,1.1);
    });
  }));
}
CHARFX.baimo={
  stageOnly:true,
  get ultWait(){return vfxOn()?2330:1000;},
  get ultRecovery(){return vfxOn()?940:480;},
  cast:{
    bmS1(c){
      const p=stagePoint(c,.52);if(!p)return;
      stagePlay(c,'baimo:gather');
      for(const d of [-1,1]){
        cfSprite(baimoTowerTex(),.66,.66,(k,s)=>{
          const r=1-k*k;
          s.position.set(p.x+d*1.12*r,p.y-.55+2.95*k*(1-k)+.6*k,p.z+.4);
          s.material.rotation=d*.36*r;
        },{aspect:.5});
      }
      bmAfter(c,505,()=>{bmBloom(c,.42);cfFlash(p,'#fff3bb',1.3);});
    },
    bmS2(c){
      stagePlay(c,'baimo:give');
      const h=cfHand(c);if(!h)return;
      const n=Math.min(2,c.towers);
      aliveAllies().forEach(u=>{
        const q=stagePoint(u,.48);if(!q)return;
        for(let i=0;i<n;i++)cfSprite(bmBell(),.38,.45,(k,s)=>{
          s.position.lerpVectors(h,q,k);s.position.y+=(i?-.46:.86)*Math.sin(k*Math.PI);
          s.material.rotation=Math.cos(k*Math.PI)*.45;
        });
        bmAfter(c,355,()=>bmFlower(q,.68,.56));
      });
    },
    bmUlt:bmGarden
  },
  hit(src,tgt,opt,hurt){
    if(!opt.ult)return false;
    const b=stagePoint(tgt,.42);if(!b)return false;
    bmFlower(b,1.35,.77);baimoPetals(b,17,2.75,.95);
    cfBurst(b,'#faffc9',14,2.6,.18);hurt();return true;
  },
  // 有幾顆象牙塔就浮幾座小塔（最多顯示 6）
  frame(a,u,dt){ cfOrbit(a,dt,u.alive?Math.min(6,u.towers||0):0,6,()=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:baimoTowerTex(),transparent:true,depthWrite:false})); s.userData.ax=.5; return s; },{r:.95,y:1.5,speed:.6,scale:.42}); },
};

;
'use strict';
// 馬爾古：以持槍前臂為軸，讓槍焰、彈道與裝填共用骨架上的位置。
(()=>{
const cyan='#63dcff',white='#e7fbff',tau=Math.PI*2;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function ease(x,a,b){
  const k=clamp((x-a)/(b-a),0,1);
  return k*k*(3-2*k);
}
const aim={armUL:.012,armLL:-.307,spine:-.065,head:.04,skirt:.025};
const recoil={armLL:-.135,spine:.036,head:-.07,x:-.044,skirt:-.04,glow:.64};
Object.assign(ANIM,{
  'marugu:draw':{dur:.52,keys:[
    [0,{}],[.13,{armLL:.04,spine:.04,sy:.975}],[.32,aim],[.44,recoil],
    [.7,{armLL:-.23,spine:-.03}],[1,{}]]},
  'marugu:fire':{dur:.76,keys:[
    [0,{}],[.16,{armLL:.09,spine:.058,head:-.04,x:-.038,sy:.965}],
    [.34,{...aim,x:.055,legUL:.06,legLL:-.09}],[.42,{...aim,x:.065,glow:.5}],
    [.51,recoil],[.7,{armLL:-.25,spine:-.045,x:.018}],[1,{}]]},
  'marugu:load':{dur:.78,keys:[
    [0,{}],[.22,{head:-.13,spine:-.05,armLL:-.15,armLR:.1}],
    [.48,{armLL:.165,head:-.065,spine:.035,skirt:-.03}],
    [.63,{armLL:.18,head:-.06,glow:.57}],[.79,{armLL:-.14,head:.04,spine:-.06}],[1,{}]]},
  'marugu:moon':{dur:1.93,keys:[
    [0,{}],[.13,{armLL:.085,head:-.105,spine:.042,sy:.976}],
    [.34,{...aim,head:.015,x:.026}],[.52,{...aim,x:.035,glow:.55}],
    [.56,{...aim,x:.04,glow:.93}],[.605,{...recoil,armLL:.027,x:-.085,glow:1}],
    [.74,{armLL:-.19,spine:-.035,skirt:.035}],[.9,{armLL:.054,head:-.06}],[1,{}]]}
});
function gun(c,chamber=false){
  const hand=actorOf(c)?.rig?.bones.handL;
  // 槍口 (1007,141)、彈巢 (804,277)，手腕 (760,409)。
  return hand?hand.localToWorld(V((chamber?44:247)/1536,(chamber?132:268)/1536,.035)):cfHand(c);
}
function petal(){
  return cfTex('maruguPetal',96,144,g=>{
    const fill=g.createLinearGradient(20,4,68,134);
    fill.addColorStop(0,'white');fill.addColorStop(.38,'#97faff');fill.addColorStop(1,'#126ebe44');
    g.fillStyle=fill;g.beginPath();g.moveTo(50,139);
    g.bezierCurveTo(32,90,-20,39,31,5);g.lineTo(46,23);
    g.lineTo(58,4);g.bezierCurveTo(115,43,59,101,50,139);g.fill();
    g.strokeStyle='#eeffffbb';g.lineWidth=2;g.stroke();
    g.beginPath();g.moveTo(46,22);g.quadraticCurveTo(60,56,50,136);g.stroke();
  });
}
function sight(){
  return cfTex('maruguSight',384,384,g=>{
    g.translate(192,192);g.strokeStyle='#bcffff';g.fillStyle='#fff3c1';
    for(const r of [119,150,156]){
      g.lineWidth=r===150?3:1.5;
      for(let i=0;i<4;i++){
        g.beginPath();g.arc(0,0,r,i*tau/4+.085,(i+1)*tau/4-.085);g.stroke();
      }
    }
    for(let i=0;i<48;i++){
      g.rotate(tau/48);g.beginPath();
      if(i%12===11){
        g.moveTo(-6,-146);g.lineTo(0,-186);g.lineTo(6,-146);g.lineTo(0,-87);g.fill();
      }else{
        g.moveTo(0,-143);g.lineTo(0,i%3===2?-126:-138);g.stroke();
      }
    }
  });
}
function cartridge(){
  const group=new THREE.Group();
  function part(geometry,color,y){
    const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,fog:false,transparent:true,depthWrite:false}));
    mesh.renderOrder=4100;mesh.position.y=y;group.add(mesh);
  }
  part(new THREE.CylinderGeometry(.047,.047,.172,8),'#1384ce',0);
  part(new THREE.ConeGeometry(.046,.106,8),'#ffe09c',.139);
  part(new THREE.CylinderGeometry(.055,.055,.03,8),'#fff0b0',-.085);
  part(new THREE.CylinderGeometry(.048,.048,.04,8),white,.041);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:T3.glowTex,color:cyan,depthWrite:false,
    transparent:true,opacity:.58,blending:THREE.AdditiveBlending}));
  glow.scale.setScalar(.46);group.add(glow);return group;
}
function load(c){
  const actor=actorOf(c);
  if(!actor)return;
  stagePlay(c,'marugu:load');
  const belt=stagePoint(c,.59);belt.x-=.14;
  for(let i=0;i<2;i++){
    const round=cartridge();let clicked=false;
    cfFx(round,.6,k=>{
      if(actorOf(c)!==actor){round.visible=false;return;}
      const u=ease(k,.16*i,.67+.19*i),arc=Math.sin(Math.PI*u);
      const chamber=gun(c,true);
      round.position.copy(belt).lerp(chamber,u);round.position.y+=arc*(i?.36:.65);
      round.position.z+=.18*arc;round.rotation.z=tau*u-.54;
      round.scale.setScalar(arc*1.5);
      if(!clicked&&u===1){clicked=true;cfFlash(chamber,'#ffcb79',.68,.16);}
    });
  }
  fxRing(belt,cyan,1.3,cfLife(.58));
}
function petals(p,count,size){
  cfFlutter(petal(),count,size,.76,()=>{
    const a=rnd2(0,tau),v=rnd2(.8,2.8);
    return {p:[p.x,p.y,p.z+.12],v:[Math.cos(a)*v,.92+Math.sin(a)*v,rnd2(-.55,.55)]};
  },{grav:5,aspect:.63});
}
function blossom(p,big){
  const n=big?8:5;
  for(let i=0;i<n;i++){
    const a=i*tau/n+.25;
    cfSprite(petal(),1,big?.55:.34,(k,s)=>{
      const length=(big?1.32:.77)*(1-(1-k)**4),r=length*.55;
      s.position.set(p.x-Math.sin(a)*r,p.y+Math.cos(a)*r,p.z+.23);
      s.scale.set(length*(.42-.3*k),length,1);s.material.rotation=a;
      s.material.opacity=(1-k)*.91;
    });
  }
}
function impact(b,big,boost,hurt){
  hurt();cfFlash(b,white,big?1.34:.92);
  if(boost||big)blossom(b,big);
  petals(b,big?22:boost?11:6,big?.32:.22);
  cfBurst(b,cyan,big?21:12,big?3.6:2,.105);
  if(big){
    fxRing(b,cyan,3.5,cfLife(.54));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)threeShake(.4);
  }
}
// 沿槍口與目標之間的直線追蹤彈芯，兩道水紋向後散開。
function tracer(a,b,big){
  const delta=b.clone().sub(a),n=40,indices=[];
  const normal=V(-delta.y,delta.x,0).normalize();
  for(let i=0;i<n;i++){ const j=2*i;indices.push(j,j+1,j+2,j+1,j+2,j+3); }
  for(const [radius,color,alpha,side] of [[.056,'#119cff',.54,0],[.016,white,1,0],[.011,cyan,.88,1],[.008,white,.73,-1]]){
    const geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(6*(n+1)),3);
    geo.setAttribute('position',pos);geo.setIndex(indices);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,fog:false,side:THREE.DoubleSide,
      transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending}));
    m.frustumCulled=false;
    cfFx(m,big?.54:.23,k=>{
      const head=big?ease(k,0,.7):Math.min(1,k/.4);
      const tail=Math.max(0,head-.66,ease(k,big?.45:.21,1));
      for(let i=0;i<=n;i++){
        const f=i/n,u=tail+(head-tail)*f;
        const spread=Math.sin(Math.PI*f),w=radius*spread*(big?1.5:.86);
        const offset=side*spread*(big?.164:.069)*Math.sin(18*u-5*k);
        const x=a.x+delta.x*u,y=a.y+delta.y*u,z=a.z+delta.z*u;
        pos.setXYZ(2*i,x+normal.x*(offset-w),y+normal.y*(offset-w),z);
        pos.setXYZ(2*i+1,x+normal.x*(offset+w),y+normal.y*(offset+w),z);
      }
      pos.needsUpdate=true;m.material.opacity=alpha*(1-k*k);
    },6500);
  }
  cfFlash(a,white,big?1.58:.81,.18);
  cfBurst(a,'#b6f6ff',big?16:6,1.5,.11);
}
function hit(c,tgt,opt,hurt){
  const actor=actorOf(c),victim=actorOf(tgt);
  if(!actor||!victim)return false;
  const auto=opt.label?.startsWith('先發制人'),big=opt.ult;
  if(!auto&&!big&&opt.skey!=='mS1')return false;
  const boost=/強化|彈夾 [12]/.test(opt.label||'');
  const valid=()=>T3.mode==='battle'&&actorOf(c)===actor&&actorOf(tgt)===victim;
  if(big&&active?.actor===actor){
    impact(stagePoint(tgt,.52),true,true,hurt);
    return true;
  }
  if(auto)stagePlay(c,'marugu:draw');
  else if(!actor.anim?.act?.kind.startsWith('marugu:'))stagePlay(c,'marugu:fire');
  vfxLater(auto?165:12,()=>{
    if(!valid())return;
    const a=gun(c),b=stagePoint(tgt,.52);
    tracer(a,b,big);
    vfxLater(92,()=>{if(valid())impact(b,big,boost,hurt);});
  });
  return true;
}

let sea,requested=false,active;
function setSea(url){
  new THREE.TextureLoader().load(url,t=>{
    t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;sea=t;
  });
}
function frame(a,u,dt){
  if(!requested){
    requested=true;
    const script=document.createElement('script');
    script.src='assets/bg/marugu-sea.js';document.head.appendChild(script);
  }
  const t=a.anim.t;
  a.anim.poseK=1;
  a.anim.pose={armLL:.022*Math.sin(1.75*t),head:.02*Math.sin(1.4*t),skirt:.031*Math.sin(t*2.4)};
  cfOrbit(a,dt,u.alive?Math.min(6,u.bullets||0):0,6,cartridge,{r:.82,y:.94,speed:1.29,scale:.79});
}
// 月色一槍：鏡頭貼近槍口，沿彈道切到目標。只在水面扭動反光。
function seascape(root){
  const u={sky:{value:sea||T3.glowTex},ready:{value:sea?1:0},aspect:{value:1},
    pan:{value:0},fade:{value:0},time:{value:0},flash:{value:0}};
  const mat=new THREE.ShaderMaterial({
    uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
    fragmentShader:`varying vec2 v; uniform sampler2D sky;uniform float ready,aspect,pan,fade,time,flash;
      void main(){
        float h=min(.94,1.89/aspect),w=aspect*h*.5;
        float shift=clamp(.722-w*(.23+.13*pan),w*.5,1.-w*.5);
        float portrait=1.-smoothstep(.55,1.15,aspect);
        vec2 uv=(v-.5)*vec2(w,h)+vec2(shift,.5);
        uv.y-=.096*portrait*smoothstep(0.,.45,v.y);
        float water=max(0.,.314-uv.y);
        float ripple=sin(uv.y*447.+time*4.+uv.x*18.)+sin(uv.y*175.+uv.x*7.-time*3.);
        uv+=water*vec2(.025,.008)*ripple;
        vec3 col=mix(vec3(.016,.09,.2),texture2D(sky,uv).rgb,ready);
        col*=1.-.79*dot(v-.5,v-.5);
        col+=vec3(.42,.84,1.)*flash*exp(-13.*abs(v.y-.52));
        gl_FragColor=vec4(col,fade);
      }`
  });
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  plane.frustumCulled=false;plane.renderOrder=10;root.add(plane);
  return u;
}
function sprite(root,tex,order,add=false){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,fog:false,transparent:true,
    depthWrite:false,depthTest:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));
  s.renderOrder=order;root.add(s);return s;
}
const fireAt=1.09,hitAt=1.47,end=1.91;
function finale(c){
  active?.stop();
  const actor=actorOf(c),target=T(),origin=stagePoint(c,.56),dest=stagePoint(target,.52);
  if(!actor||!origin||!dest)return;
  stagePlay(c,'marugu:moon');
  const root=new THREE.Group();T3.scene.add(root);
  const sky=seascape(root),scope=sprite(root,sight(),4800),light=sprite(root,T3.glowTex,4950,true);
  const ripple=sprite(root,T3.ringTex,55,true);
  const scales=Array.from({length:T3.mobile?12:24},(_,i)=>({
    s:sprite(root,petal(),i%3?96:4200),a:rnd2(0,tau),r:rnd2(.4,1.29),x:rnd2(-2,2)
  }));
  const start=performance.now(),speed=timeScale(),duration=end*1000/speed;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ui=['game','huds','banner','fx'].map(id=>$(id).animate([
    {opacity:1},{opacity:0,offset:.12},{opacity:0,offset:.78},{opacity:1}
  ],duration));
  const cast=[...T3.actors.values()].map(a=>({a,vis:a.extra?.visible,
    layers:(a.rig?.meshes||[]).map(m=>[m.material,m.material.opacity])}));
  let launch;
  function tick(){
    const t=(performance.now()-start)*speed/1000;
    if(t>=end||T3.mode!=='battle'||actorOf(c)!==actor){stop();return;}
    const fade=ease(t,0,.31)*(1-ease(t,1.56,end)),push=ease(t,.27,1.02);
    const travel=ease(t,fireAt,hitAt);
    const cam=T3.cam,aspect=cam.aspect;
    if(t>=fireAt&&!launch){
      launch=gun(c);
      tracer(launch,dest,true);
    }
    const barrel=launch||gun(c);
    const p=barrel.clone().lerp(dest,travel);
    if(!reduced){
      const vertical=1-ease(aspect,.55,1.2);
      const focus=origin.clone().add(V(.34-.17*vertical,.055,0));
      focus.lerp(barrel,.33*push).lerp(dest,travel);
      const height=THREE.MathUtils.lerp(Math.max(2.93-.61*push,2.37/aspect),Math.max(3.21,2.55/aspect),travel);
      const d=height/(2*Math.tan(cam.fov*Math.PI/360));
      cam.position.lerp(focus.clone().add(V(-.09,.18,d)),fade);
      cam.lookAt(T3.camLook.clone().lerp(focus,fade));
      cam.rotateZ(fade*(.038-.091*travel));cam.updateMatrixWorld();
    }
    sky.time.value=t;sky.aspect.value=aspect;sky.pan.value=travel;sky.fade.value=fade;
    sky.flash.value=(reduced?.12:.48)*Math.exp(-(((t-hitAt)*14)**2));
    for(const {a,vis,layers} of cast){
      const hide=a===actor?travel:a.unit===target?1-travel:1;
      for(const [m,o] of layers)m.opacity=o*(1-fade*hide);
      if(a.extra)a.extra.visible=vis!==false&&fade<.1;
      a.shadow.material.opacity*=1-fade;a.ring.material.opacity*=1-fade;
    }
    const charge=ease(t,.38,.97);
    scope.position.copy(p);scope.material.rotation=(1-charge)*1.59+travel*1.2;
    scope.scale.setScalar(1.44-.78*charge+travel*1.34);
    scope.material.opacity=ease(t,.24,.6)*(1-ease(t,hitAt,1.63));
    light.position.copy(p);light.material.color.set(cyan);
    light.material.opacity=charge*(1-ease(t,hitAt-.09,hitAt+.07));
    light.scale.setScalar(.12+charge*.39+travel*.23);
    ripple.position.copy(travel<.5?origin:dest);ripple.position.y=.03;
    ripple.scale.set(2+t*.48,.26+t*.066,1);ripple.material.opacity=fade*.57*(1-Math.sin(travel*Math.PI));
    for(const {s,a,r,x} of scales){
      const q=a+t*1.8,rad=r*(1-charge*.94+travel*1.3);
      s.position.set(p.x+Math.cos(q)*rad+x*(1-charge),p.y+Math.sin(q)*rad,p.z+.37*Math.cos(a));
      s.scale.set(.11*Math.cos(q),.21,1);s.material.rotation=q+t;
      s.material.opacity=fade*(1-charge*.84)*(1-travel);
    }
  }
  function stop(){
    clearTimeout(timer);ui.forEach(anim=>anim.cancel());
    for(const {a,vis,layers} of cast){
      for(const [m,o] of layers)m.opacity=o;
      if(a.extra)a.extra.visible=vis??true;
    }
    T3.scene.remove(root);
    root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
    active=null;
  }
  const timer=setTimeout(stop,duration+40);
  active={actor,tick,stop};
}
T3.hooks.push(()=>active?.tick());
CHARFX.marugu={stageOnly:true,get ultWait(){return vfxOn()?hitAt*1000:1000;},
  cast:{mS1:c=>stagePlay(c,'marugu:fire'),mS2:load,mUlt:finale},hit,frame,setSea};
})();

;
'use strict';
// 角色演出共同使用的幾何、時間和骨架介面。時間單位為秒。
const Choreo=(()=>{
  const tau=Math.PI*2, sat=x=>Math.min(1,Math.max(0,x));
  const at=(p,x=0,y=0,z=0)=>p.clone().add(new THREE.Vector3(x,y,z));
  const point=(u,h=.54)=>u&&stagePoint(u,h);
  const field=(units,fn,h=.48)=>units.forEach((u,i)=>{const p=point(u,h);if(p)fn(p,i,u);});
  const team=(fn,h)=>field(aliveAllies(),fn,h), foes=(fn,h)=>field(E(),fn,h);
  function cue(c,t,fn){
    const actor=actorOf(c);
    vfxLater(t*1000,()=>{if(actor&&actorOf(c)===actor&&T3.mode==='battle')fn();});
  }
  function sprite(tex,p,size,life,step,aspect=1,order=5500){
    const s=cfSprite(tex,size,life,(k,m)=>{m.position.copy(p);if(step)step(k,m);},{aspect});
    T3.fx[T3.fx.length-1].order=order;
    return s;
  }
  function mesh(geo,col,life,step,order=5200,opacity=1){
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,transparent:true,depthWrite:false,fog:false}));
    const tick=k=>{m.material.opacity=opacity*cfFade(k);step(k,m);};
    tick(0);cfFx(m,life,tick,order);return m;
  }
  function path(pts,col,w,life,draw=.4,order=5100){
    const curve=new THREE.CatmullRomCurve3(pts),n=Math.min(96,Math.max(16,pts.length*3));
    return mesh(new THREE.TubeGeometry(curve,n,w,5,false),col,life,(k,m)=>{
      const head=Math.ceil(n*sat(k/draw)),tail=Math.floor(n*sat((k-.7)/.3));
      m.geometry.setDrawRange(30*tail,30*(head-tail));
    },order);
  }
  function arc(a,b,col,height=.5,w=.025,life=.5){
    const mid=at(a.clone().lerp(b,.5),0,height,.27);
    return path([a,mid,b],col,w,life);
  }
  function hoop(p,col,r,life,flat=false){
    return mesh(new THREE.TorusGeometry(r,.019,5,60),col,life,(k,m)=>{
      m.position.copy(p);m.scale.setScalar(.04+1-(1-k)**4);if(flat)m.rotation.x=Math.PI/2;
    });
  }
  function beam(a,b,col,w,life){
    const d=b.clone().sub(a),l=d.length(),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    return mesh(new THREE.CylinderGeometry(w,w*.4,l,8),col,life,(k,m)=>{
      const r=Math.sin(Math.PI*k),t=sat(k*4);m.position.lerpVectors(a,b,t*.5);
      m.quaternion.copy(q);m.scale.set(r,t,r);
    },5100,.85);
  }
  function cut(p,col,angle,len=1.3,life=.32){
    const x=len*Math.cos(angle),y=len*Math.sin(angle);
    path([at(p,-x,-y,.32),at(p,0,.18,.52),at(p,x,y,.32)],col,.065,life);
    beam(at(p,-x,-y,.37),at(p,x,y,.37),'#fff9d9',.021,life);
  }
  function glow(p,col,size,life){
    sprite(T3.glowTex,p,size,life,(k,m)=>{m.material.color.set(col);m.scale.setScalar(size*(.68+.32*Math.sin(k*7)));}).material.blending=THREE.AdditiveBlending;
  }
  function texture(key,draw){
    return cfTex('stageArt_'+key,256,256,g=>{
      g.translate(128,128);g.lineJoin=g.lineCap='round';draw(g);
    });
  }
  function scatter(tex,p,n,size,life,r=1.6,fall=1.3){
    for(let i=0;i<n;i++){
      const a=tau*i/n,v=r*rnd2(.54,1.14);
      sprite(tex,p,size*rnd2(.6,1.12),life,(k,m)=>{
        m.position.x+=Math.cos(a)*k*v;m.position.z+=.24+Math.sin(a)*k*.42;
        m.position.y+=(1.15+Math.sin(a)*v)*k-fall*k*k;
        m.material.rotation=a+k*(i%2?4:-4);
      });
    }
  }
  function pulse(p,col,hurt,size=1){
    cfFlash(p,col,size*1.66,.26);cfBurst(p,col,Math.ceil(size*12),size*2.3,.17);hurt();
  }
  function motion(name,dur,keys){
    ANIM[name]={dur,keys:[[0,{}],...keys,[1,{}]]};
  }
  function register(id,hitTime,recovery,cast,hit,options={}){
    CHARFX[id]={stageOnly:true,cast,
      get ultWait(){return vfxOn()?Math.round(hitTime*1000):1000;},
      get ultRecovery(){return vfxOn()?Math.round(recovery*1000):480;},
      hit(c,t,opt,hurt){
        const p=point(t),a=cfHand(c)||point(c);
        if(!a||!p||!hit)return false;
        return hit(c,t,opt,hurt,a,p)!==false;
      },...options};
  }
  return {tau,sat,at,point,team,foes,cue,sprite,mesh,path,arc,hoop,beam,cut,glow,texture,scatter,pulse,motion,register};
})();

;
'use strict';
(()=>{
const base=CHARFX.marugu, key='marugu_rail', wears=()=>skinOf('marugu')===key;
const {at,point,sat,cue,sprite,texture,motion,path,hoop,pulse,scatter}=Choreo;
const amber='#ffc46b', blue='#7fe7ff', impact=2.51, end=3.16;
const ease=x=>{const k=sat(x);return k*k*(3-2*k);};
// 正面立繪中的槍口與彈巢，相對持槍手腕的像素偏移。
const muzzleOffset=[153,350], chamberOffset=[25,170];
let art,loading=false;
function preload(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');script.src='assets/bg/marugu-rail.js';
 script.onload=async()=>{
  try{
   art=Object.fromEntries(await Promise.all(Object.entries(MARUGU_RAIL_ART).map(async ([name,url])=>[name,rigTex(await rigImg(url))])));
  }catch(error){console.warn('零點末班車素材載入失敗',error);}
 };
 document.head.appendChild(script);
}
T3.hooks.push(()=>{if(wears())preload();});
motion('rail:quick',.46,[[.24,{armLL:-.23,spine:-.04}],[.46,{armLL:-.32,handL:.06,glow:.54}],[.59,{armLL:-.11,head:.053}]]);
motion('rail:fire',.67,[[.19,{armLL:-.18,head:-.075,spine:-.055}],[.43,{armLL:-.42,armUL:-.12,spine:-.08,glow:.5}],[.61,{armLL:-.18,handL:.14,x:-.048}]]);
motion('rail:load',.82,[[.24,{armLL:-.31,armLR:.15,head:-.14}],[.46,{armLL:-.22,armLR:.24,handL:-.14}],[.69,{armLL:-.11,armLR:.14,head:.066}]]);
motion('rail:final',end,[[.44,{head:-.06,armLL:-.14}],[.75,{armLL:-.36,glow:.61}],[.82,{armLL:-.15,x:-.07,glow:.9}]]);
function weaponPoint(c,offset){
 const hand=actorOf(c)?.rig?.bones.handL;
 if(!hand)return point(c,.76);
 return hand.localToWorld(new THREE.Vector3(offset[0]/1536,offset[1]/1536,.045));
}
function cartridge(){
 return texture('railRound',g=>{
  const metal=g.createLinearGradient(-41,0,41,0);
  metal.addColorStop(0,'#75412b');metal.addColorStop(.46,'#fff1b4');metal.addColorStop(1,'#b97933');
  g.fillStyle=metal;g.fill(new Path2D('M-40 89V-25Q-29 -78 0 -116Q29 -78 40 -25V89Z'));
  g.fillStyle='#e7fffb';g.fillRect(-40,-11,80,18);g.fillStyle='#52adbc';g.fillRect(-44,94,88,20);
 });
}
function signal(green){
 return texture('railSignal'+green,g=>{
  g.fillStyle='#12212a';g.strokeStyle='#9f8366';g.lineWidth=5;
  g.beginPath();g.roundRect(-63,-110,126,221,34);g.fill();g.stroke();
  [false,true].forEach((isGreen,i)=>{
   g.fillStyle=green===isGreen?(green?'#a1ffd5':'#ff684d'):'#304747';
   g.shadowBlur=green===isGreen?20:0;g.shadowColor=g.fillStyle;
   g.beginPath();g.arc(0,88*i-44,30,0,7);g.fill();
  });
 });
}
function stamp(color){
 return texture('railStamp'+color,g=>{
  g.strokeStyle=color;g.fillStyle='#0c1a2bcf';g.lineWidth=4;
  g.beginPath();g.arc(0,0,106,0,Math.PI*2);g.fill();g.stroke();
  for(let i=0;i<12;i++){
   g.rotate(Math.PI/6);g.fillStyle=color;
   g.fillRect(-2,-100,4,i%3===0?21:10);
  }
  g.lineWidth=5;g.beginPath();g.arc(0,0,58,0,Math.PI*2);g.stroke();
  g.moveTo(-25,-36);g.lineTo(-25,36);g.moveTo(25,-36);g.lineTo(25,36);
  for(const y of [-25,0,25]){g.moveTo(-38,y);g.lineTo(38,y);}
  g.stroke();
 });
}
function splashTexture(){
 return texture('railWaterCrescent',g=>{
  const fill=g.createLinearGradient(-103,50,79,-100);
  fill.addColorStop(0,'#087ce600');fill.addColorStop(.42,'#18a9ffb0');fill.addColorStop(1,'#e6ffff');
  const crest=new Path2D('M-114 91Q-62 92 -39 45Q-27 15 -38 -18Q6 -8 10 -53Q19 -104 69 -111Q50 -72 83 -75Q62 -48 86 -34Q45 -26 49 3Q36 72 -114 91Z');
  g.fillStyle=fill;g.fill(crest);g.strokeStyle='#c3f8ff';g.lineWidth=3;g.stroke(crest);
  g.fillStyle='#d8ffff';
  for(const [x,y,r] of [[28,-83,4],[90,-90,5],[100,-65,3],[-31,-55,5],[-63,8,4],[108,-26,4]]){
   g.beginPath();g.ellipse(x,y,r,r*2,.37,0,7);g.fill();
  }
 });
}
function reload(c){
 stagePlay(c,'rail:load');
 const belt=point(c,.53);if(!belt)return;
 const badge=at(belt,.45,.73,.58);
 sprite(stamp(amber),badge,1.03,.76,(k,m)=>{
  m.material.rotation=-.27+k*.4;
  m.scale.setScalar(.78+.33*ease(k*4));
 });
 const ground=stagePoint(c,0);
 if(ground){hoop(at(ground,0,.035),amber,.92,.74,true);hoop(at(ground,0,.04),blue,1.22,.69,true);}
 for(let i=0;i<2;i++)cue(c,.11+i*.18,()=>{
  const start=at(belt,i?.76:-.58,.29,.51);
  sprite(cartridge(),start,.73,.43,(k,m)=>{
   const cylinder=weaponPoint(c,chamberOffset);if(!cylinder)return;
   m.position.lerpVectors(start,cylinder,ease(k));
   m.position.y+=.86*Math.sin(k*Math.PI);m.position.z+=.3*Math.sin(k*Math.PI);
   m.material.rotation=(i?1:-1)*2.7*k;
  },.48);
  cue(c,.3,()=>{
   const cylinder=weaponPoint(c,chamberOffset);if(!cylinder)return;
   cfFlash(cylinder,amber,1.12,.22);
   cfBurst(cylinder,amber,9,1.35,.092);
  });
 });
}
function frame(actor,unit,dt){
 if(actor.rk!==key){base.frame(actor,unit,dt);return;}
 const {anim,rig}=actor,t=anim.t;
 if(!anim.act&&!anim.dead){
  rig.bones.head.rotation.z+=.057*Math.sin(t*1.4);
  rig.bones.armLL.rotation.z+=.039*Math.sin(t*1.4-.5);
  rig.bones.skirt.rotation.z+=.046*Math.cos(t*1.4);
 }
 cfOrbit(actor,dt,unit.alive?Math.min(6,unit.bullets||0):0,6,()=>
  new THREE.Sprite(new THREE.SpriteMaterial({map:cartridge(),depthWrite:false,transparent:true})),
  {r:.74,y:.76,speed:.91,scale:.19});
 if(actor.orbit)for(const [i,m] of actor.orbit.entries())m.userData.ax=.44+.15*Math.cos(2*t+i);
}
function shoot(c,target,opt,hurt){
 if(!wears())return base.hit(c,target,opt,hurt);
 const p=point(target);if(!p)return false;
 if(opt.ult){pulse(p,blue,hurt,1.25);hoop(at(p,0,-.6),blue,1.04,.44,true);return true;}
 const auto=opt.label?.startsWith('先發制人');
 if(!auto&&opt.skey!=='mS1')return false;
 const a=point(c,.69);if(!a)return false;
 if(auto){
  stagePlay(c,'rail:quick');
  const q=at(a,.46,.95,.58);
  sprite(signal(false),q,.89,.19);
  cue(c,.145,()=>{
   sprite(signal(true),q,.89,.47);
   hoop(at(q,0,-.04), '#8affce',.54,.39);
  });
 }
 const double=opt.label==='彈夾 2 發',victim=actorOf(target),delay=auto?.19:.015;
 for(let i=0;i<(double?2:1);i++)cue(c,delay+i*.16,()=>{
  if(actorOf(target)!==victim)return;
  const start=weaponPoint(c,muzzleOffset);if(!start)return;
  const end=at(p,0,i*.16,.14);
  const middle=start.clone().lerp(end,.5);
  path([start,middle,end],'#178bfb',auto?.087:.117,.39,.36,5505);
  path([start,middle,end],blue,.055,.36,.36,5506);
  path([start,middle,end],'#fff4d6',.029,.31,.36,5510);
  path([start,at(middle,0,.24,.19),end],blue,.024,.43,.42,5511);
  cfFlash(start,amber,1.31,.21);
  cfBurst(start,amber,10,1.46,.112);
  cue(c,.129,()=>{
   if(actorOf(target)!==victim)return;
   pulse(end,blue,i===0?hurt:()=>{},1.19);
   for(const side of [-1,1])sprite(splashTexture(),end,1.52,.54,(k,m)=>{
    m.position.x+=side*(.16+ease(k)*.57);m.position.y+=.5*ease(k)-.2;
    m.scale.x=side*(.72+.86*ease(k*2));m.scale.y=.76+.97*ease(k*2);
    m.material.rotation=side*(.31+.44*k);
   });
   scatter(splashTexture(),end,6,.22,.55,1.38);
   const ground=stagePoint(target,0);
   if(ground)hoop(at(ground,0,.045),blue,1.15,.59,true);
  });
 });
 return true;
}
function finale(c){
 preload();
 const target=T();
 if(!art||!target){base.cast.mUlt(c);return;}
 stagePlay(c,'rail:final');
 const root=new THREE.Group(),started=performance.now(),speed=timeScale();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layer(map,order,col='white'){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
   map,color:col,transparent:true,depthTest:false,depthWrite:false,fog:false,side:THREE.DoubleSide
  }));
  m.frustumCulled=false;m.renderOrder=12800+order;root.add(m);return m;
 }
 const bg=layer(art.railscene,0),portrait=layer(art.railaim,2);
 const cars=[layer(art.railtrain,1),layer(art.railtrain,1)];
 const targetMap=actorOf(target)?.rig?.meshes.find(m=>!m.userData.layer)?.material.map;
 const victim=layer(targetMap||T3.glowTex,3);
 const tint=layer(T3.glowTex,3,amber),beam=layer(T3.glowTex,7,blue);
 const ring=layer(T3.ringTex,8,blue),glint=layer(T3.glowTex,8,'#e6fcff'),flash=layer(null,9,'#d5eeff');
 const droplets=Array.from({length:25},()=>layer(T3.glowTex,8,'#b7f5ff'));
 const ui=['game','huds','banner','fx'].map(id=>$(id)?.animate([
  {opacity:1},{opacity:.06,offset:.12},{opacity:.06,offset:.78},{opacity:1}
 ],end*1000/speed));
 const rainGeo=new THREE.BufferGeometry(),rainPos=new THREE.BufferAttribute(new Float32Array(100*6),3);
 rainGeo.setAttribute('position',rainPos);
 const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({
  color:'#90d6ff',transparent:true,depthTest:false,depthWrite:false
 }));
 rain.renderOrder=12806;rain.frustumCulled=false;root.add(rain);
 cfFx(root,end,k=>{
  const sec=Math.max(k*end,(performance.now()-started)*speed/1000);
  const e=(x,d)=>ease((sec-x)/d),alpha=e(0,.21)*(1-e(2.75,.4));
  const cam=T3.cam,w=cam.aspect,span=Math.min(w,1.84),fit=Math.min(1,w/1.22);
  const unit=4*Math.tan(cam.fov*Math.PI/360);
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(unit);
  function show(m,x,y,h,opacity=1,rot=0){
   const img=m.material.map?.image;
   m.position.set(x*span,y,0);m.scale.set(h*(img?img.width/img.height:1),h,1);
   m.rotation.z=rot;m.material.opacity=alpha*opacity;m.visible=m.material.opacity>.001;
  }
  const opening=e(.42,.56),track=e(1.7,.66),travel=e(2.24,.27),splash=e(impact,.36);
  show(bg,reduced?0:-.07*travel,0,Math.max(1,w/1.77)*(1.12+.1*travel));
  show(portrait,-.195-.21*travel,-.076,(1.1-.17*opening)*fit,1-travel,.016);
  show(victim,.25-.049*travel,-.247+.065*splash,.265*fit,e(1.85,.39),-.29*splash);
  const carMotion=sat((sec-.39)/1.85);
  cars.forEach((car,i)=>show(car,1.33-3.1*carMotion+i*.53,-.042,.32,e(.39,.26)));
  const windowLight=(.5+.5*Math.cos(sec*27))**3;
  show(tint,-.18,-.05,.81,.37*windowLight*e(.29,.28)*(1-track));
  const muzzleX=-.195*span+.661*.93*fit,muzzleY=-.076+.052*.93*fit;
  const targetX=.201*span,targetY=-.247;
  const dx=targetX-muzzleX,dy=targetY-muzzleY;
  show(beam,(muzzleX+dx*travel*.5)/span,muzzleY+dy*travel*.5,.036,
   .98*e(2.24,.075)*(1-e(impact,.15)),Math.atan2(dy,dx));
  beam.scale.x=Math.hypot(dx,dy)*travel;
  show(glint,muzzleX/span,muzzleY,.32,.92*e(2.23,.05)*(1-e(2.32,.12)));
  show(ring,.201,-.199,.28+.77*splash,e(impact,.075)*(1-splash));ring.scale.y*=.33;
  droplets.forEach((m,i)=>{
   const t=Math.max(0,sec-impact),angle=i*2.4;
   show(m,.201+Math.cos(angle)*t*.7,-.19+t*(.29+.73*Math.sin(angle)**2)-.71*t*t,
    .022+.01*(i%4),e(impact,.045)*(1-e(2.78,.29)));
   m.scale.y*=2.25;
  });
  show(flash,0,0,1,(reduced?.16:.47)*e(2.44,.07)*(1-e(impact,.14)));flash.scale.x=w;
  for(let i=0;i<100;i++){
   const y=((i*.217-(reduced?0:sec*.9))%1+1)%1-.5;
   const x=((i*.618)%1-.5)*w+y*.21;
   rainPos.setXYZ(i*2,x,y,0);rainPos.setXYZ(i*2+1,x+.024,y+.075+(i%4)*.008,0);
  }
  rainPos.needsUpdate=true;rain.material.opacity=.3*alpha;
 },12799);
 setTimeout(()=>{
  ui.forEach(a=>a?.cancel());root.traverse(o=>o.material?.dispose());
 },end*1000/speed+85);
}
const cast={mS1:c=>stagePlay(c,'rail:fire'),mS2:reload,mUlt:finale};
CHARFX.marugu={
 ...base,frame,hit:shoot,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wears()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return wears()&&vfxOn()&&art?impact*1000:base.ultWait;},
 get ultRecovery(){return wears()&&vfxOn()&&art?(end-impact)*1000:480;}
};
})();

;
'use strict';
// 貝利爾限定造型・無價之姿
(()=>{
const base=CHARFX.beryl,key='beryl_vogue',wear=()=>skinOf('beryl')===key;
const {at,sat,point,cue,sprite,arc,path,beam}=Choreo;
const ease=x=>{const u=sat(x);return u*u*(3-2*u);};
const gold='#ffd98a',ice='#c1fff5',strike=4.18,duration=5.64;
let art,loading=false;
function load(){
 if(loading||art)return;
 loading=true;
 const s=document.createElement('script');s.src='assets/bg/beryl-vogue.js';
 s.onerror=()=>{loading=false;};
 s.onload=async()=>{
  const a={};
  try{
   await Promise.all(Object.entries(BY_VOGUE_ART).map(async([k,url])=>{
    a[k]=rigTex(await rigImg(url));
   }));
   const img=a.bj.image,w=img.width/2,h=img.height/2;
   a.gems=Object.keys(BY_CRYS).map((_,i)=>cfTex('byJewel'+i,400,400,g=>
    g.drawImage(img,i%2*w,Math.floor(i/2)*h,w,h,0,0,400,400)));
   a.bj.dispose();   // 只用切好的
   art=a;
   cover();cover(true);[a.bw,a.blip,a.be].forEach(photo);   // 先拼好，放招時才不會卡
  }catch(e){console.warn('無價之姿素材載入失敗',e);}
 };
 document.head.appendChild(s);
}
T3.hooks.push(()=>{if(!loading&&wear())load();});
const jewel=(c,i)=>{
 const j=Object.keys(BY_CRYS).indexOf(c.crys[i%2]);
 return art?.gems[j]||byGemTex(j);
};
function plate(map,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:false,fog:false}));
 m.frustumCulled=false;m.renderOrder=order;return m;
}
function star(){
 return cfTex('byBulb',256,256,g=>{
  const l=g.createRadialGradient(128,128,0,128,128,127);
  ['#fff','#fff9deab','#fffadd1a','#fff0'].forEach((c,i)=>l.addColorStop([0,.12,.48,1][i],c));
  g.fillStyle=l;g.fillRect(0,0,256,256);g.translate(128,128);
  g.fillStyle='#fff';
  for(let i=0;i<4;i++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,0,3,i%2?123:56,0,0,7);g.fill();}
 });
}
function flash(p,r=1){
 cfFlash(p,gold,r,.19);
 sprite(star(),p,r*1.38,.26,(k,m)=>{m.material.rotation=k*.43;});
}
function cover(white=false){
 return cfTex('byEdition'+white,768,1024,g=>{
  const grad=g.createLinearGradient(0,0,620,1024);
  grad.addColorStop(0,white?'#403239':'#002c29');grad.addColorStop(1,white?'#9c7957':'#598a78');
  g.fillStyle=grad;g.fillRect(0,0,768,1024);
  if(white)g.drawImage(art.bw.image,-194,88,1050,1575);
  else g.drawImage(art.be.image,-28,92,826,1239);
  g.fillStyle='#fff6dc';g.textAlign='center';g.font='182px "Times New Roman"';g.fillText('VOGUE',384,172,732);
  g.font='bold 17px Arial';g.fillText('S E P T E M B E R     /     0 9',384,34);
  const fade=g.createLinearGradient(0,665,0,1024);
  fade.addColorStop(0,'#0000');fade.addColorStop(1,'#030708dc');g.fillStyle=fade;g.fillRect(0,665,768,359);
  g.fillStyle='#fff9eb';g.font='italic 51px Georgia';g.fillText('The September Issue',384,852);
  g.font='138px "Times New Roman"';g.fillText('BERYL',384,975);
  g.strokeStyle='#ffedcbaa';g.lineWidth=2;g.strokeRect(10,10,748,1004);
 });
}
Object.assign(ANIM,{
 'editor:pose':{dur:.78,keys:[[0,{}],[.19,{head:.092,armLL:.1,spine:-.045}],
  [.38,{head:-.09,armLL:-.14,handL:-.18,glow:.48}],[.7,{spine:.047,head:-.04}],[1,{}]]},
 'editor:sweep':{dur:.82,keys:[[0,{}],[.2,{x:-.08,skirt:.13,spine:.08}],
  [.44,{spine:-.12,x:.16,skirt:-.18,armLR:.14,armLL:-.26,glow:.68}],[.76,{x:.09,head:-.13}],[1,{}]]},
 'editor:shot':{dur:.395,keys:[[0,{}],[.38,{x:.06,head:.12,skirt:-.12,glow:1}],[1,{}]]}
});
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 load();
 const t=a.anim.t,act=a.anim.act,k=act?sat(act.t/act.def.dur):0,kind=act?.kind;
 cfOrbit(a,dt,Math.min(6,u.coin||0),6,i=>bySprite(jewel(u,i)),{r:.87,y:.76,speed:.84,scale:.24});
 if(a.orbit)a.orbit.forEach((m,i)=>m.material.map=jewel(u,i));
 if(!art)return;
 const win=kind==='victory',chase=kind==='editor:shot',lip=!act&&t%8<1.76;
 const white=chase||kind==='editor:sweep'&&k>.31&&k<.84;
 if(!a.editor){
  a.editor=plate(art.bw,0);a.group.add(a.editor);
 }
 const m=a.editor;
 m.visible=!a.anim.dead&&(win||white||lip);
 a.rig.mesh.visible=!m.visible;
 if(!m.visible)return;
 m.renderOrder=a.rig.meshes[0].renderOrder;
 const print=win&&k>.59;
 m.material.map=print?cover(true):lip?art.blip:art.bw;
 m.scale.set(print?.75:2/3,1,1);
 m.position.set(-.079,.494+.008*Math.cos(t*3),.01);
 m.rotation.z=lip?.013*Math.sin(t*4):0;
 if(white){m.position.x+=.17*Math.sin(k*Math.PI);m.rotation.z=.14*(.5-k);}
 if(win){m.position.x-=.19*ease(k*2);m.rotation.z=print?-.055:.08*Math.sin(k*12);}
}
function viewfinder(p,scale,col){
 for(const x of [-1,1])for(const y of [-1,1]){
  const q=at(p,x*.49*scale,y*.61*scale,.38);
  path([at(q,-x*.23*scale),q,at(q,0,-y*.23*scale)],col,.017,.38,.17,5505);
 }
}
function chase(c,p,hurt){
 const a=actorOf(c);
 if(a&&cfOnce('byEditorialShot',150/timeScale())){
  stagePlay(c,'editor:shot');
  const i=a.shotIndex=((a.shotIndex??-1)+1)%3;
  const pos=point(c,.64);flash(pos,1.37);
  if(art){
   const map=[art.bw,art.blip,art.be][i];
   const print=photo(map,i);
   sprite(print,at(pos,-.82,.58),1.86,.39,(k,m)=>{
    m.material.rotation=(i-1)*.16+.12*(1-k);m.position.y+=k*.24;
   },.71,5510);
  }
 }
 viewfinder(p,1.44,ice);
 for(let i=0;i<2;i++)sprite(jewel(c,i),p,.49,.33,(k,m)=>{
  const r=1-ease(k),dir=i?1:-1;
  m.position.x+=dir*r;m.position.y+=dir*.65*r;
  m.material.rotation=dir*r*.9;
 });
 cue(c,.23,()=>{hurt();flash(p,1.72);if(cfOnce('byEditorialKick',155/timeScale()))threeShake(.19);});
}
function photo(map,i){
 return cfTex('byProof'+i,512,720,g=>{
  g.fillStyle='#f6f2e9';g.fillRect(0,0,512,720);
  g.save();g.beginPath();g.rect(12,12,488,652);g.clip();
  g.fillStyle=['#393939','#bfbfbf','#222'][i];g.fillRect(0,0,512,720);
  g.filter='grayscale(1) contrast(1.12)';
  const w=[875,1050,560][i];g.drawImage(map.image,256-w*[.57,.596,.51][i],23,w,1.5*w);
  g.restore();g.fillStyle='#121212';g.font='25px Georgia';g.fillText('VOGUE     /     PARIS',16,699);
  g.font='bold 19px Arial';g.fillText('0'+(i+1),464,698);
 });
}
function hit(c,t,o,hurt){
 if(!wear())return base.hit(c,t,o,hurt);
 const q=point(t);if(!q)return false;
 if(o.chaseKey==='byControl'){chase(c,q,hurt);return true;}
 if(o.ult){hurt();flash(q,2);cfBurst(q,ice,16,2,.18);return true;}
 if(o.skey!=='byS2')return false;
 const p=point(c,.78);if(!p)return false;
 for(let i=0;i<6;i++){
  const h=1.53-i*.47;
  arc(p,q,i%2?ice:gold,h,.016,.43);
  sprite(jewel(c,i),p,.36,.39,(k,m)=>{
   m.position.lerpVectors(p,q,ease(k));m.position.y+=h*Math.sin(Math.PI*k);m.material.rotation=i+k*4;
  });
 }
 cue(c,.29,()=>{flash(q,2);hurt();cfBurst(q,gold,16,1.6,.14);});
 return true;
}
// 伸展台以畫面高度為單位。走秀使用獨立的骨架，避免改到場上的角色。
function runway(c){
 load();
 const actor=actorOf(c),map=actor?.rig?.meshes[0]?.material.map;
 if(!art||!map){stagePlay(c,'editor:pose');flash(point(c),2);return;}
 const root=new THREE.Object3D(),begin=performance.now(),speed=timeScale();
 const add=(map,z)=>{const m=plate(map,13000+z);root.add(m);return m;};
 const black=add(null,0),hall=add(art.br,1),model=add(map,3),portrait=add(art.be,6);
 black.material.color.set('#030405');
 const prints=[art.bw,art.blip,art.be].map((m,i)=>add(photo(m,i),7+i));
 const bulbs=Array.from({length:18},()=>add(star(),10));
 const sheet=add(cover(),15),light=add(null,14);
 const victims=E().map(u=>actorOf(u)?.rig?.meshes[0]?.material.map).filter(Boolean).map(m=>add(m,4));
 const cage=new THREE.Object3D();root.add(cage);
 // 雙尖琢形，兩道腰圍刻面映出伸展台。
 const diamond=new THREE.LatheGeometry([new THREE.Vector2(0,-.5),new THREE.Vector2(.44,-.1),
  new THREE.Vector2(.5,.1),new THREE.Vector2(.27,.335),new THREE.Vector2(0,.5)],8);
 const facets=[];
 for(let i=0;i<8;i++){
  const m=new THREE.Mesh(diamond.clone(),new THREE.MeshBasicMaterial({
   transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:false,
   map:art.br,blending:THREE.AdditiveBlending,
   color:[0xb8ffec,0x1fa488,0xffedaf,0x65d8cf][i%4],fog:false}));
  m.geometry.setDrawRange(i*24,24);m.renderOrder=13011;facets.push(m);cage.add(m);
 }
 diamond.dispose();
 const rim=new THREE.LineSegments(new THREE.EdgesGeometry(facets[0].geometry),
  new THREE.LineBasicMaterial({color:0xcffff3,transparent:true,depthTest:false,depthWrite:false,fog:false}));
 rim.renderOrder=13012;cage.add(rim);
 const shards=Array.from({length:32},(_,i)=>{
  const m=add(art.br,13),g=m.geometry;
  const a=i*2.4,x=Math.cos(a)*.44,y=Math.sin(a)*.43;
  g.setIndex([0,1,2]);
  const uv=g.attributes.uv;
  uv.setXY(0,.5+x,.5+y);uv.setXY(1,.5+x*.42,.5+y*.42);uv.setXY(2,.5-y,.5+x);
  m.material.color.set(i%3?0x70ffde:0xffe8ad);
  return m;
 });
 let walk;
 rigLoad(key).then(r=>{
  if(!root.parent)return;
  walk=r;r.mesh.renderOrder=13003;
  for(const m of r.meshes){m.material.depthTest=false;m.renderOrder=13003;}
  root.add(r.mesh);
 });
 cfFx(root,duration,k=>{
  const s=Math.max(k*duration,(performance.now()-begin)*speed/1000);
  const e=(x,d)=>ease((s-x)/d),cam=T3.cam,w=cam.aspect,fit=Math.min(1,w/1.35),span=Math.min(1.78,w);
  root.visible=s<duration;if(!root.visible)return;
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  const turn=e(5.13,.49),alpha=e(0,.12)*(1-turn);
  function show(m,x,y,h,o=1,z=0){
   m.position.set(x,y,0);m.rotation.z=z;m.scale.set(h*(m.material.map?.image.width/m.material.map?.image.height||1),h,1);
   m.material.opacity=alpha*o;m.visible=m.material.opacity>.002;
  }
  show(black,0,0,1);black.scale.x=w;
  const close=1-e(.45,.28),step=e(.62,1.16),shoot=e(1.68,.19),snap=e(2.85,.34),breakup=e(strike,.51);
  show(hall,0,0,Math.max(1,w/1.77)*(1.09+.16*step),(.27+.73*e(.46,.42))*(1-.79*shoot+.54*snap)*(1-.78*breakup));
  const h=close*3.44+(1-close)*(.38+.47*step);
  const x=-.13*close+.021*Math.sin(s*11),y=-.13-.27*step-.18*close+.022*Math.abs(Math.cos(s*10));
  show(model,x-.09*h,y+.5*h,h,walk?0:1-shoot);
  if(walk){
   const b=walk.bones,t=s*9.6,leg=Math.sin(t);
   walk.mesh.visible=s<1.87;walk.mesh.position.set(x,y,0);walk.mesh.scale.setScalar(h);
   walk.meshes[0].material.opacity=alpha*(1-shoot);
   b.legUL.rotation.z=.089*leg;b.legUR.rotation.z=-.089*leg;
   b.legLL.rotation.z=-.094*Math.max(0,leg);b.legLR.rotation.z=.094*Math.min(0,leg);
   b.skirt.rotation.z=.052*Math.sin(t-.4);b.spine.rotation.z=.033*Math.cos(t);
   b.head.rotation.z=.05*Math.sin(s*4);b.armLL.rotation.z=.05*Math.cos(t);
  }
  prints.forEach((m,i)=>{
   const u=e(1.75+.34*i,.135);
   show(m,(i-1)*.295*span,.05-.08*Math.abs(i-1),(.93-.14*u)*fit,u*(1-snap),.085*(1-i));
  });
  const impact=e(3.29,.56),exit=e(4.28,.33);
  show(portrait,-.25*span*impact,-.19,1.33,snap*(1-exit));
  const cx=.205*span;
  victims.forEach((m,i)=>{
   const f=(i-(victims.length-1)/2)/Math.max(1,victims.length);
   show(m,cx+f*.65*fit+breakup*f,-.035+.57*breakup,.22*fit,impact*(1-breakup),f*breakup*8);
  });
  cage.visible=impact>0&&breakup<1;
  cage.position.x=cx;cage.rotation.y=s*1.34;
  cage.scale.set(.99*fit*impact,.89*impact,.78*fit*impact);
  facets.forEach((m,i)=>{
   const a=i*2.4;m.position.set(breakup*Math.cos(a),breakup*Math.sin(a),0);
   m.material.opacity=(.49+.27*Math.cos(i*2+s*4))*(1-breakup);
  });
  rim.material.opacity=.54*(1-breakup);
  shards.forEach((m,i)=>{
   const a=i*2.4,r=breakup*(.51+i%6*.22);
   show(m,cx+r*Math.cos(a),r*Math.sin(a),.105+i%4*.037,breakup>0?1-breakup:0,a+breakup*4);
   m.scale.x*=.4;m.rotation.y=breakup*i;
  });
  bulbs.forEach((m,i)=>{
   const j=Math.floor(i/2),dir=i%2?1:-1;
   const flick=Math.max(0,Math.cos(s*11+j*14+dir*3))**12;
   show(m,dir*span*(.19+.035*j),-.09+j*.014,.12+.21*flick,flick*(1-snap)*e(.57,.32));
  });
  const glint=Math.max(...[.55,1.78,2.12,2.46,3.14,strike].map(t=>Math.exp(-(((s-t)*19)**2))));
  show(light,0,0,1,.46*glint);light.scale.x=w;
  show(sheet,-turn*span*.46,0,Math.min(.95,1.27*w)*(1.1-.1*e(4.45,.5)),e(4.38,.24),.07*(1-e(4.43,.54)));
  sheet.rotation.y=-turn*1.59;
 },12998);
}
const cast={
 byS1(c){
  stagePlay(c,'editor:pose');
  for(let j=0;j<3;j++)cue(c,.095+j*.155,()=>{
   const p=point(c,.68);if(!p)return;
   const q=at(p,.86*(j-1),.49-.26*Math.abs(j-1),.27);
   flash(q);viewfinder(p,1.65,gold);
   sprite(byCoinTex(),q,.41,.4,(k,m)=>{
    m.position.lerpVectors(q,p,ease(k));m.position.y+=.42*Math.sin(Math.PI*k);
    m.scale.x=.41*Math.abs(Math.cos(k*6));
   });
  });
 },
 byS2(c){stagePlay(c,'editor:sweep');const p=point(c);if(p)flash(p,1.4);},
 byUlt:runway
};
CHARFX.beryl={
 ...base,frame,hit,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wear()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return !wear()?base.ultWait:vfxOn()&&art?strike*1000:1000;},
 get ultRecovery(){return wear()&&vfxOn()&&art?(duration-strike)*1000:480;}
};
})();

;
'use strict';
// 溫芙蕾那・盛夏，禁止加班
(()=>{
const base=CHARFX.wenfu,wear=()=>skinOf('wenfu')==='wenfu_summer';
const {sat,at,point,cue,sprite,arc,hoop,beam,glow}=Choreo;
const ease=x=>{const k=sat(x);return k*k*(3-2*k);};
const blue='#2edcff',white='#eaffff',pink='#ff5275';
let loading=false,art;
function load(){
 if(loading||art)return;
 loading=true;
 const s=document.createElement('script');
 s.src='assets/bg/wenfu-summer.js';
 s.onerror=()=>{loading=false;};
 s.onload=async()=>{
  const loader=new THREE.TextureLoader(),maps={};
  try{
   await Promise.all(Object.entries(WF_SUMMER_ART).map(async([k,url])=>{
    const tex=await new Promise((ok,no)=>loader.load(url,ok,undefined,no));
    tex.encoding=THREE.sRGBEncoding;maps[k]=tex;
   }));
   // 分離船桅與鳥爪，草莓獨立拋物線飛行。
   function cut(key,src,x,y,w,h,d){
    return cfTex('summer-'+key,w,h,g=>{
     if(d)g.clip(new Path2D(d));
     g.drawImage(src.image,-x,-y);
    });
   }
   maps.gull=cut('gull',maps.wb,0,0,1536,615,'M0 0H1536V615H1024V558H0Z');
   maps.ship=cut('ship',maps.wb,173,570,1180,454,'M0 0H825V60H1180V454H0Z');
   maps.chair=cut('chair',maps.wc,0,0,1536,1024,'M0 0H890V148L950 170H1100V0H1536V1024H0Z');
   maps.berry=cut('berry',maps.wc,988,92,68,62);
   maps.wb.dispose();maps.wc.dispose();art=maps;
  }catch(e){console.warn('夏日演出素材載入失敗',e);}
 };
 document.head.appendChild(s);
}
ANIM['holiday:soda']={dur:.79,keys:[[0,{}],[.12,{handL:.22,armLL:.12,head:.06}],
 [.23,{handL:-.22,armLL:-.09}],[.34,{armLL:.16,handL:.19,spine:.07}],
 [.47,{armLL:-.25,handL:-.37,spine:-.09,head:.09,x:.04,skirt:.09}],
 [.7,{armLL:-.12,head:.05,x:-.043}],[1,{}]]};
ANIM['holiday:surf']={dur:.83,keys:[[0,{}],[1,{}]]};
function plane(map,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,transparent:true,depthWrite:false,depthTest:false,fog:false,side:THREE.DoubleSide}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
function drop(){
 return cfTex('sodaDrop',80,80,g=>{
  const r=g.createRadialGradient(36,39,1,40,40,37);
  r.addColorStop(0,'#ffffff22');r.addColorStop(.7,'#4eeafa91');r.addColorStop(.94,'white');r.addColorStop(1,'#ffffff00');
  g.fillStyle=r;g.fillRect(0,0,80,80);g.fillStyle='white';g.beginPath();g.arc(24,21,6,0,7);g.fill();
 });
}
function spray(p,n,span){
 if(!p)return;
 for(let i=0;i<n;i++){
  const v=Math.sin(i*17.1)*span,h=span*(1.4+Math.cos(i*23.7));
  sprite(drop(),p,.055+.036*(i%4),.41+.053*(i%6),(k,m)=>{
   m.position.x+=v*k;m.position.y+=h*k-2.1*span*k*k;m.position.z+=.25+.33*Math.cos(i)*k;
   m.scale.y*=1.8-k;m.material.rotation=-v*.42;
  });
 }
}
function frame(a,u,dt){
 if(a.rk!=='wenfu_summer')return base.frame(a,u,dt);
 load();if(!art)return;
 const act=a.anim.act,kind=act?.kind,t=a.anim.t;
 const win=kind==='victory',surf=kind==='holiday:surf'||a.dash;
 const hurt=kind==='hurt'||kind==='crit',k=act?sat(act.t/act.def.dur):0;
 if(!a.holiday){
  const m=a.holiday=plane(art.wi,0);a.group.add(m);
 }
 const m=a.holiday;
 m.visible=!a.anim.dead&&kind!=='holiday:soda';
 a.rig.mesh.visible=!m.visible;
 if(!m.visible)return;
 m.renderOrder=a.rig.meshes[0].renderOrder;
 m.material.map=win?art.chair:surf?art.wp:art.wi;
 const turn=Math.sin(Math.PI*k),bounce=Math.sin(t*2.14);
 m.scale.setScalar(win?.66:surf?.94:.79);
 if(win)m.scale.x*=1.5;
 m.position.set(0,.47+.022*bounce,0);m.rotation.z=.034*Math.sin(t*1.56);
 if(win){m.position.y=.34+.23*(1-ease(k));m.rotation.z=.2*(1-ease(k));}
 else if(surf){
  m.position.x=.69*turn;m.position.y+=.26*turn;
  m.rotation.z=.24*Math.sin(k*6.28);
 }else if(hurt){
  m.position.x=-.19*turn;m.position.y+=.25*turn;m.rotation.z+=Math.PI*2*ease(k);
  if(a.splashed!==act){a.splashed=act;spray(point(u,.23),16,1.2);}
 }
}
function hit(c,t,o,hurt){
 if(!wear())return base.hit(c,t,o,hurt);
 const q=point(t);if(!q)return false;
 if(o.ult){hurt();spray(q,21,1.8);hoop(q,blue,1.38,.54);cfFlash(q,white,2,.32);return true;}
 if(!['wS1','wS2'].includes(o.skey))return false;
 const surf=o.skey==='wS2',p=surf?point(c,.38):cfHand(c);
 if(!p)return false;
 if(surf){
  p.x+=1.25;
  if(art)sprite(art.wave,p,1.4,.49,(k,m)=>{
   m.position.lerpVectors(p,q,ease(k*1.75));m.position.y+=.36*Math.sin(k*Math.PI)-.31;
   const h=.68+.72*ease(k*2);
   m.scale.set(2*h,h,1);m.material.rotation=.32-.68*k;
  },2,5460);
  else arc(p,q,blue,.87,.08,.47);
 }else{
  p.y+=.13;
  beam(p,q,pink,.132,.33);beam(at(p,0,0,.14),at(q,0,0,.14),white,.044,.34);
  for(let j=0;j<3;j++)arc(p,q,blue,.21*Math.sin(j*4),.031,.37);
 }
 for(let i=0;i<15;i++)sprite(drop(),p,.085+.04*(i%4),.36,(k,m)=>{
  const f=sat(k*1.56-i*.034);m.position.lerpVectors(p,q,f);
  m.position.y+=Math.sin(f*Math.PI)*((surf?1.35:0)+.29*Math.sin(i*7));m.position.z+=.25;
 });
 cue(c,.17,()=>{hurt();spray(q,16,1.34);cfFlash(q,surf?blue:pink,1.75,.27);});
 return true;
}
// 海灘禁止餵食。相機座標以畫面高度為單位，撞擊與傷害共用同一時間點。
const impact=3.78,end=5.04;
function holiday(c){
 load();
 if(!art){stagePlay(c,'holiday:soda');spray(point(c),22,2);return;}
 const root=new THREE.Object3D(),start=performance.now(),speed=timeScale();
 function add(map,z){
  const m=plane(map,12000+z);root.add(m);return m;
 }
 const bg=add(art.wbg,0),seat=add(art.chair,8),fruit=add(art.berry,10);
 const shade=add(art.gull,1),bird=add(art.gull,5),boat=add(art.ship,6);
 shade.material.color.set('#00274a');
 const waves=[2,3,7].map(z=>add(art.wave,z));
 const foam=Array.from({length:56},()=>add(drop(),9));
 const flash=add(null,11);
 const targets=E().map(u=>{
  const map=actorOf(u)?.rig?.meshes.find(m=>!m.userData.layer)?.material.map;
  return map&&add(map,4);
 }).filter(Boolean);
 let shook=false;
 cfFx(root,end,k=>{
  const s=Math.min(end,Math.max(k*end,(performance.now()-start)*speed/1000));
  const cam=T3.cam,w=cam.aspect,a=Math.min(w,1.87),fit=Math.min(1,w/1.25);
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  const e=(t,d)=>ease((s-t)/d),alpha=e(0,.19)*(1-e(4.78,.26));
  function place(m,x,y,h,opacity=1,angle=0){
   const img=m.material.map?.image;
   m.position.set(x*a,y,0);m.scale.set(h*(img?img.width/img.height:1),h,1);
   m.rotation.z=angle;m.material.opacity=alpha*opacity;m.visible=m.material.opacity>.002;
  }
  const pan=e(.88,.69),throwK=sat((s-.89)/.96),back=e(4.02,.18);
  const rise=e(2.03,.76),rush=e(2.97,.81),crash=e(impact,.32);
  const zoom=1.23-.14*pan+.15*rush+.09*back;
  place(bg,.055-.108*pan,.035*rise-.07*rush,Math.max(1,w/1.77)*zoom);
  const h=(.96-.16*e(.1,.78))*fit;
  if(s<4){
   place(seat,-.138-.87*pan,-.07,h,1-pan);
   place(fruit,-.138+.114*fit/a+.39*throwK,.23+.24*4*throwK*(1-throwK)-.39*throwK*throwK,.049+.028*throwK,e(.78,.12)*(1-e(1.79,.09)),-6*throwK);
  }else{
   const close=(1.45+.17*e(4.14,.81))*Math.min(1,w);
   place(seat,.16*close/a,-.20*close,close,back);
   fruit.visible=false;
  }
  place(shade,.23-.26*e(1.78,.48),-.165,.043+.16*e(1.68,.59),.72*e(1.53,.45)*(1-rise));
  shade.scale.x*=1.64;
  const size=(.08+.415*rise+.32*rush)*fit;
  const x=.025-.17*rise+.20*rush,y=-.23+.413*rise-.32*rush-.67*crash;
  const show=e(2.11,.28)*(1-crash);
  place(bird,x,y,size,show,.23*(1-rise)-.24*rush+.046*Math.sin(s*9));
  place(boat,x+(.601-.052*rush)*size/a,y-(.108+.145*rush)*size,.418*size,show,.28-.61*rush-1.35*crash);
  targets.forEach((m,i)=>{
   const f=(i-(targets.length-1)/2)/Math.max(1,targets.length);
   place(m,.304+f*.34+.37*crash,-.32+Math.abs(f)*.17+.51*crash,.19*fit,e(2.72,.36)*(1-crash),-crash*4);
  });
  waves.forEach((m,i)=>{
   const l=e(2.01+.09*i,.49),splash=e(3.57+.05*i,.41);
   const height=.31*l+.11*Math.sin(s*4+i)*l+.72*splash;
   place(m,-.23+.23*i+.13*rush,-.33+.16*height,height,(1-back)*(i===2?.75:1),.15-i*.14);
   if(i===1)m.scale.x*=-1;
  });
  foam.forEach((m,i)=>{
   const hit=s>3.61,dt=s-(hit?3.61:2.05)-(i%8)*.029;
   const vx=Math.sin(i*47)*.91,vy=.58+(i%11)*.116;
   place(m,(hit?.29:0)+vx*dt,-.18+dt*vy-dt*dt*1.17,.014+.012*(i%5),ease(dt/.07)*(1-ease((dt-.47)/.38))*(1-back));
  });
  flash.scale.set(w,1,1);flash.material.opacity=alpha*(.8*e(3.73,.063)*(1-e(3.8,.29))+.55*back*(1-e(4.18,.22)));
  if(!shook&&s>=impact){shook=true;threeShake(.54);}
 },11990);
}
// 選角時預先讀取，讓第一回合立即施放也能顯示海岸。
T3.hooks.push(()=>{if(!loading&&!art&&wear())load();});
const cast={
 wS1(c){stagePlay(c,'holiday:soda');spray(cfHand(c),9,.74);},
 wS2(c){stagePlay(c,'holiday:surf');spray(point(c,.12),21,1.55);},
 wUlt:holiday
};
CHARFX.wenfu={
 ...base,frame,hit,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wear()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return wear()&&vfxOn()&&art?impact*1000:wear()?1000:base.ultWait;},
 get ultRecovery(){return wear()?vfxOn()&&art?(end-impact)*1000:480:base.ultRecovery;}
};
})();

;
'use strict';
(()=>{
const {at,point,team,cue,mesh,path,hoop,beam,glow,motion,register,pulse}=Choreo;
// 柏琳娜：稜鏡將一束白光分成七色，在目標身上重新聚焦。
const spectrum=['#ff5869','#ffad52','#ffed83','#71ffb2','#55dcff','#7398ff','#d697ff'];
motion('bl:weigh',.77,[[.24,{head:.12,spine:.05}],[.51,{head:-.06,glow:.45,armLR:.025}]]);
motion('bl:clean',.78,[[.2,{head:-.1,sy:.97}],[.46,{y:.05,spine:-.05,skirt:.06,glow:.7}]]);
motion('bl:split',2.98,[[.12,{head:-.1,spine:.04}],[.3,{head:.06,y:.09,glow:.48}],[.5,{y:.16,head:.13,skirt:.08}],[.67,{y:.11,head:.02,glow:1}],[.78,{sy:.96,spine:-.09,head:-.09}],[.9,{head:.04}]]);
function crystal(p,r,life){
  const g=new THREE.OctahedronGeometry(r);
  const m=mesh(g,'#94fff0',life,(k,o)=>{
    o.position.copy(p);o.rotation.set(.22,k*6,.1);o.scale.set(1,1.38,1).multiplyScalar(cfFade(k));
  },4800,.4);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:'#fcfbd2',transparent:true,depthWrite:false}));
  edges.renderOrder=4850;m.add(edges);
}
register('berlina',2.28,.72,{
  blS1(c){stagePlay(c,'bl:weigh');const q=point(aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]);
    if(q){crystal(q,.69,.85);cfFlow(point(c),q,'#6dffcd',14,.38);}},
  blS2(c){stagePlay(c,'bl:clean');team((p,i)=>cue(c,i*.076,()=>{
    hoop(p,'#96ffd9',.79,.55);cfBurst(p,'#c2fff0',13,1.42,.15);
  }));},
  blUlt(c){
    const a=point(c),b=point(T());if(!a||!b)return;
    stagePlay(c,'bl:split');cfSky('#042e32',3,.92);cfFocus(a.x*.6,.31,-2,1.15);
    const mid=at(a,1.38,.69,.2);crystal(mid,.96,2.44);
    cue(c,.5,()=>beam(at(a,-1.9,2.73),mid,'#fffbe6',.096,1.76));
    cue(c,1.04,()=>cfFocus(.3,.16,-.85,1.4));
    spectrum.forEach((col,i)=>cue(c,.84+.067*i,()=>{
      const q=at(mid.clone().lerp(b,.57),0,.46+(i-3)*.45,(i-3)*.17);
      path([mid,q,b],col,.048,1.78-i*.06,.68);
    }));
  }
},(c,t,o,h,a,p)=>{
  if(o.label==='反射'){
    crystal(a,.43,.43);beam(a,p,'#9bffea',.076,.32);
    cue(c,.18,()=>pulse(p,'#9bffea',h));return;
  }
  if(!o.ult)return false;
  spectrum.forEach((col,i)=>cfBurst(p,col,6,3.5,.2));cfFlash(p,'#eafffd',3);threeShake(.48);h();
});
})();

;
'use strict';
// 柏琳娜・鏡國的白夜。只在選用造型時讀取鏡框、王座和宮殿。
(()=>{
const {tau,sat,at,point,cue,mesh,sprite,glow,texture,team,arc,motion}=Choreo;
const base=CHARFX.berlina,key='berlina_mirror',wear=()=>skinOf('berlina')===key;
const jade='#6dffe2',pearl='#ecdaff',ease=x=>{const u=sat(x);return u*u*(3-2*u);};
let sheet,hall,loading=false;
function load(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');
 script.src='assets/bg/berlina-mirror.js';
 script.onload=()=>{
  const loader=new THREE.TextureLoader();
  loader.load(BL_MIRROR_ART[0],t=>{sheet=t.image;t.dispose();});
  loader.load(BL_MIRROR_ART[1],t=>{t.encoding=THREE.sRGBEncoding;hall=t;});
 };
 document.head.appendChild(script);
}
function throne(){
 return cfTex('blThrone',704,1254,g=>g.drawImage(sheet,0,0,704,1254,0,0,704,1254));
}
function imageOf(u){
 const r=(typeof u==='string'?T3.actors.get(u):actorOf(u))?.rig;
 return r?.meshes.find(m=>!m.userData.layer)?.material.map;
}
// 依照場上角色取像，身體和鏡中半身像採不同構圖。
function glass(u,mode='full'){
 const a=typeof u==='string'?T3.actors.get(u):actorOf(u),map=imageOf(u);
 if(!sheet)return map||T3.glowTex;
 const img=map?.image;
 return cfTex('blLookingGlass_'+(img?a.rk:'empty')+mode,550,1254,g=>{
  g.drawImage(sheet,704,0,550,1254,0,0,550,1254);
  g.save();g.beginPath();g.ellipse(275,606,201,410,0,0,tau);g.clip();
  g.translate(550,0);g.scale(-1,1);
  if(mode==='smile')g.drawImage(sheet,139,149,384,542,0,148,550,844);
  else if(mode==='queen'&&img)g.drawImage(img,258,0,505,757,0,179,550,873);
  else if(img){
   const scale=Math.min(548/img.width,791/img.height);
   g.drawImage(img,275-img.width*scale/2,593-img.height*scale*.5,img.width*scale,img.height*scale);
  }
  g.restore();
  if(mode==='broken'){
   g.strokeStyle='#edffff';g.shadowColor=jade;g.shadowBlur=9;
   for(let j=0;j<11;j++){
    let x=275,y=580;const angle=tau*j/11;
    g.beginPath();g.moveTo(x,y);
    for(let i=1;i<7;i++){
     x+=Math.cos(angle)*29+Math.sin(7*i+j)*18;y+=Math.sin(angle)*60;
     g.lineTo(x,y);
    }
    g.lineWidth=j%3?2:6;g.stroke();
   }
  }
 });
}
function plane(map,w,h,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,fog:false,side:THREE.DoubleSide}));
 m.frustumCulled=false;m.renderOrder=order;return m;
}
motion('mirror:touch',.81,[[.22,{head:-.09,armUR:.11,handR:.22}],[.48,{x:-.081,armUR:-.14,armLR:-.09,head:.11,glow:.81}],[.78,{armUR:-.052,skirt:.06}]]);
motion('mirror:fan',.86,[[.19,{spine:.065,head:.12}],[.44,{armUR:-.17,armLR:-.16,handR:-.18,y:.09,glow:.75}],[.77,{armUR:.08,skirt:-.11,head:-.08}]]);
motion('mirror:veil',3.32,[[.11,{armUR:-.18,handR:.17,head:.08}],[.21,{head:-.17,skirt:.13,glow:1}],[.77,{head:.12,armUR:.12,glow:.72}],[.92,{head:-.051}]]);
function idle(a){
 if(!sheet||!a.rig||!a.anim)return;
 if(!a.lookingGlass){
  const root=a.lookingGlass=new THREE.Object3D();
  a.group.add(root);
  for(const kind of ['queen','smile']){
   const m=plane(glass(a.unit||a.uid,kind),.367,.829,188+root.children.length);
   root.add(m);
  }
 }
 const root=a.lookingGlass,t=a.anim.t+a.anim.seed;
 root.visible=!a.anim.dead;
 const gesture=ease((Math.sin(t*1.32)-.13)*1.55);
 root.position.set(.325,1.056+.024*Math.sin(t*1.8),-.084);
 root.rotation.set(.06,-.22+.14*Math.sin(t),-.095+.09*gesture);
 const dark=a.anim.act?.kind==='mirror:veil';
 root.children[0].material.opacity=dark?0:.87;
 root.children[1].material.opacity=dark?0:gesture;
 if(!a.anim.act){
  const b=a.rig.bones;
  b.head.rotation.z=.055*Math.sin(t*1.32-.91);
  b.armUR.rotation.z=-.092*gesture;b.handR.rotation.z=.14*gesture;
  b.skirt.rotation.z=.047*Math.sin(t*1.32-.42);
 }
}
function petals(q,n,life){
 const petal=texture('blSwanPetal',g=>{
  const grad=g.createLinearGradient(-88,-52,80,62);
  grad.addColorStop(0,'#96ebd9');grad.addColorStop(.51,'white');grad.addColorStop(1,'#c4a3e6');
  g.fillStyle=grad;g.fill(new Path2D('M-97 47Q-47 -111 99 -48Q66 77 -97 47'));
 });
 for(let j=0;j<n;j++)sprite(petal,q,.12+.043*(j%4),life,(k,m)=>{
  const angle=j*2.4+k*2;
  m.position.x+=Math.cos(angle)*k*1.8;m.position.z+=Math.sin(angle)*k;
  m.position.y+=k*(1.72+Math.sin(j*12))-1.78*k*k;
  m.material.rotation=angle+k*3;m.scale.y*=.28+.72*Math.abs(Math.cos(11*k+j));
 });
}
function butterflies(p){
 const wing=texture('blBlackWing',g=>{
  const d=new Path2D('M-92 14Q-72 -110 102 -98Q111 -11 31 1Q111 104 -6 77L-72 112Z');
  g.fillStyle='#130d25';g.fill(d);g.strokeStyle='#8bf9f4';g.lineWidth=7;g.stroke(d);
  g.stroke(new Path2D('M-92 14L64 -66M-92 14L5 54'));
 });
 for(let i=0;i<3;i++)for(const side of [-1,1]){
  const m=mesh(new THREE.PlaneGeometry(.25,.28).translate(.1,0,0),'white',.76,(k,m)=>{
   m.position.copy(at(p,(i-1)*(.35+k*.6)+.17*Math.sin(7*k+i),-.61+k*2.24,.35));
   m.rotation.set(-.53,side*(.35+.91*Math.sin(23*k+i)),.23*Math.sin(i+k*7));
   m.scale.x=side;
  });
  m.material.map=wing;
 }
}
function shards(q,size=1){
 const n=T3.mobile?14:25;
 for(let i=0;i<n;i++){
  const ang=i*2.4,s=size*(.045+i%4*.022);
  const geo=new THREE.OctahedronGeometry(s);
  mesh(geo,[pearl,jade,'#65779f','#fafaff'][i%4],.72,(k,m)=>{
   const d=(1-(1-k)**3)*size*(.58+i%7*.24);
   m.position.copy(at(q,d*Math.cos(ang),d*Math.sin(ang)+k-1.91*k*k,.9*k*Math.sin(i)));
   m.rotation.set(i+7*k,6*k,ang+3*k);m.scale.set(.8,2.65,.18);
  },5900,.86);
 }
}
function defend(c,t){
 if(!wear()||!vfxOn())return;
 const p=point(t),q=point(c);if(!p||!q)return;
 sprite(glass(c,'queen'),at(p,.32,.22,.3),2.63,.67,(k,m)=>{
  if(k>.32)m.material.map=glass(c,'broken');
  m.position.x+=.12*Math.sin(k*Math.PI);m.material.rotation=-.12*k;
 },.44);
 cue(c,.21,()=>{shards(p,.55);arc(p,q,jade,.42,.018,.46);});
}

// 鏡面從戰場翻入宮殿。王座、敵人倒影和荊棘共用相機座標，保留直式畫面的安全範圍。
function court(c,t){
 const q=point(t);if(!q)return;
 const group=new THREE.Object3D(),life=3.42;
 const add=(map,w,h,order)=>{const m=plane(map,w,h,order);group.add(m);return m;};
 const bg=add(hall||T3.glowTex,2,1,12000);
 const queen=add(sheet?throne():imageOf(c),.51,.91,12005);
 const target=add(glass(t),.37,.84,12006);
 const double=add(glass(c,'smile'),.34,.77,12003);
 const thorn=texture('blThorn',g=>{
  const grad=g.createLinearGradient(-26,0,26,0);
  grad.addColorStop(0,'#b7f9df');grad.addColorStop(.27,'#2f1539');grad.addColorStop(.63,'#050419');grad.addColorStop(1,'#59d2b7');
  g.fillStyle=grad;g.strokeStyle='#a9efeb';g.lineWidth=2;
  const d=new Path2D('M-27 127L-15 51L-51 12L-11 28L-4 -43L-27 -81L-3 -59L0 -127L12 -21L44 -42L15 1L28 127Z');
  g.fill(d);g.stroke(d);
 });
 const spikes=Array.from({length:11},(_,i)=>add(thorn,.24,.8,12007+i));
 const cracks=add(glass(t,'broken'),.37,.84,12021);
 const broken=[];
 // 鏡片用同一個場景的 UV 切割，碎裂後能看見原本戰場。
 for(let i=0;i<22;i++){
  const a=i*tau/22,b=(i+1)*tau/22;
  const m=add(bg.material.map,1,1,12025);
  const g=m.geometry,xy=g.attributes.position,uv=g.attributes.uv;
  [[0,0],[Math.cos(a)*1.18,Math.sin(a)*.59],[Math.cos(b)*1.18,Math.sin(b)*.59]].forEach(([x,y],j)=>{
   xy.setXYZ(j,x,y,0);uv.setXY(j,sat(.5+x*.5),sat(.5+y));
  });
  g.setIndex([0,1,2]);broken.push(m);
 }
 cfFx(group,life,k=>{
  const s=k*life,cam=T3.cam,aspect=cam.aspect,unit=4*Math.tan(cam.fov*Math.PI/360);
  group.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  group.quaternion.copy(cam.quaternion);group.scale.setScalar(unit);
  const intro=ease(s/.44),pan=ease((s-1.28)/.82),breakup=ease((s-2.71)/.67);
  const horizontal=Math.min(aspect,1.85),fit=Math.min(1,aspect*1.36);
  const alpha=intro*(1-breakup);
  bg.scale.setScalar(Math.max(1,aspect/2)*(1.16-.12*intro+.08*pan));
  bg.rotation.z=Math.PI*(1-intro);bg.material.opacity=alpha*(1-ease((s-2.66)/.23));
  queen.position.set(horizontal*(.49-.49*intro-.25*pan),-.044,0);
  queen.scale.setScalar(fit*(1.24-.28*pan));queen.material.opacity=alpha;
  double.position.set(-.31*horizontal,.06,0);double.material.opacity=alpha*(1-pan);
  target.position.set(horizontal*(.68-.56*pan),.012,0);target.scale.setScalar(fit*(.7+.39*pan));
  target.material.opacity=alpha*pan;
  cracks.position.copy(target.position);cracks.scale.copy(target.scale);
  cracks.material.opacity=alpha*ease((s-2.42)/.2);
  spikes.forEach((m,i)=>{
   const a=i*2.4,reach=ease((s-1.96-i*.037)/.33);
   const dist=.76-.52*reach;
   m.position.set(target.position.x+dist*Math.sin(a),target.position.y-dist*Math.cos(a),0);
   m.rotation.z=a;m.scale.y=.7+.35*reach;m.material.opacity=alpha*reach;
  });
  broken.forEach((m,i)=>{
   const a=i*tau/22;
   m.visible=s>=2.7;m.material.opacity=(1-breakup)*.83;
   m.position.set(Math.cos(a)*breakup,Math.sin(a)*breakup,0);
   m.rotation.set(breakup*i*.27,breakup*3,breakup*Math.sin(i));
  });
 },11990);
}
const cast={
 blS1(c){
  stagePlay(c,'mirror:touch');
  const target=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0],p=point(target);if(!p)return;
  const q=at(p,-.95,.21,-.24);
  sprite(glass(target),q,2.78,.84,(k,m)=>m.material.rotation=.16*(1-k),.44,193);
  const map=imageOf(target);
  if(map)sprite(map,q,2.02,.79,(k,m)=>{
   m.position.lerpVectors(q,p,ease((k-.12)/.64));m.material.color.set(jade);m.material.opacity*=.68;
  },map.image.width/map.image.height);
  cue(c,.44,()=>{petals(p,10,.75);glow(p,jade,1.85,.61);});
 },
 blS2(c){
  stagePlay(c,'mirror:fan');team((p,i)=>cue(c,i*.058,()=>{
   butterflies(p);cue(c,.36,()=>{petals(p,9,.79);glow(p,pearl,1.56,.39);});
  }));
 },
 blUlt(c){
  stagePlay(c,'mirror:veil');
  const t=T();if(!t)return;
  const p=point(c);if(p)petals(p,15,1.09);
  court(c,t);
 }
};
const dispatch={};
for(const k of Object.keys(cast))dispatch[k]=c=>{
 if(!wear())return base.cast[k](c);
 load();cast[k](c);
};
CHARFX.berlina={
 ...base,cast:dispatch,transfer:defend,
 get ultWait(){return wear()&&vfxOn()?2720:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?740:base.ultRecovery;},
 hit(c,t,o,hurt){
  if(!wear())return base.hit(c,t,o,hurt);
  const q=point(t);if(!q)return false;
  if(o.label==='反射'){
   const p=point(c);if(!p)return false;
   sprite(glass(c,'broken'),p,2.3,.49,null,.44,209);
   arc(p,q,jade,.57,.037,.42);
   cue(c,.2,()=>{shards(q,.79);hurt();});return true;
  }
  if(!o.ult)return false;
  threeShake(.46);hurt();cue(c,.18,()=>{shards(q,1.46);petals(q,14,.88);cfFlash(q,pearl,2.75,.38);});
  return true;
 }
};
T3.hooks.push(()=>{
 for(const a of T3.actors.values())if(a.rk===key){load();idle(a);}
});
})();

;
'use strict';
(()=>{
const {sat,at,point,foes,cue,sprite,path,arc,glow,texture,scatter,pulse,motion,register}=Choreo;
// 卡爾：枝條由根部延伸，葉片沿著生長方向逐一展開。
motion('ka:tend',.76,[[.24,{spine:-.08,head:-.1}],[.5,{y:.06,head:.07,armLL:.07,glow:.5}]]);
motion('ka:root',.74,[[.18,{spine:.08}],[.4,{x:.09,spine:-.12,sy:.94,armLL:-.09}]]);
motion('ka:grow',2.92,[[.17,{head:-.13,sy:.94}],[.35,{armLL:.105,y:.055,head:.04}],[.57,{y:.14,head:.13,glow:.68,skirt:.11}],[.73,{head:.08,glow:.83}],[.84,{sy:.96,skirt:-.06}]]);
const leaf=()=>texture('seedling',g=>{
  const r=g.createLinearGradient(-72,0,72,0);r.addColorStop(0,'#eaff7c');r.addColorStop(1,'#109359');g.fillStyle=r;
  g.beginPath();g.moveTo(0,112);g.bezierCurveTo(-108,57,-76,-45,24,-116);g.quadraticCurveTo(130,47,0,112);g.fill();
  g.strokeStyle='#fff7af';g.lineWidth=5;g.beginPath();g.moveTo(-4,116);g.lineTo(18,-92);g.stroke();
});
function sapling(c,p,r,life){
  const top=at(p,0,r*1.95);
  path([p,at(p,.11,r),top],'#8b693a',r*.061,life,.38,220);
  for(let i=0;i<7;i++){
    const d=i%2?1:-1,y=.51+i*.205;
    const b=at(p,d*(1.21-i*.115)*r,(y+.46)*r);
    cue(c,i*.075,()=>{
      path([at(p,0,y*r),at(b,-d*.24,-.21),b],'#bbcc62',.033,life-.55,.35,221);
      for(let j=-1;j<=1;j++)sprite(leaf(),b,.81*r,life-.54,(k,s)=>{
        const a=d*.75+j*.91,t=sat(k*4);
        s.position.x+=.23*Math.sin(a)*t;s.position.y+=.27*Math.cos(a)*t;
        s.material.rotation=-a+.11*Math.sin(k*10+i);s.scale.multiplyScalar(t);
      },1,228);
    });
  }
}
register('karl',2.12,.82,{
  kaS1(c){stagePlay(c,'ka:tend');scatter(leaf(),cfHand(c),5,.24,.64,.56);},
  kaS2(c){stagePlay(c,'ka:root');fxRing(point(c,0),'#c2f25d',1.55,.45);},
  kaUlt(c){
    const p=point(c,0);stagePlay(c,'ka:grow');cfSky('#19372b',2.95,.84);
    cfFocus(p.x*.55,.38,-1.52,1.05);sapling(c,at(p,-.4,0,-.65),1.64,2.74);
    cue(c,.78,()=>foes((b,i)=>{
      arc(p,b,'#ffdf82',1.6,.034,1);
      cue(c,.35+i*.092,()=>sapling(c,b,.86,1.67));
    },0));
    cue(c,1.87,()=>foes(b=>scatter(leaf(),b,8,.35,1.03)));
  }
},(c,t,o,h,a,b)=>{
  if(o.skey==='kaS1'){
    sprite(leaf(),a,.47,.33,(k,s)=>{s.position.lerpVectors(a,b,k);s.position.y+=.8*Math.sin(k*Math.PI);s.material.rotation=-5*k;});
  }else sapling(c,point(t,0),.64,1.07);
  cue(c,.28,()=>pulse(b,'#baff56',h));
});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,sprite,path,cut,glow,texture,pulse,motion,register}=Choreo;
motion('tp:blade',.74,[[.19,{spine:.12,armLR:-.11}],[.46,{x:.14,spine:-.12,armLL:-.19,skirt:.12,glow:.9}],[.71,{skirt:-.08}]]);
motion('tp:dance',.78,[[.26,{y:.1,armLL:.12,skirt:.14}],[.53,{x:.046,y:.13,spine:.11,armLR:.12,skirt:-.15}],[.8,{sy:.96}]]);
motion('tp:festival',2.87,[[.12,{sy:.93,spine:.09}],[.31,{y:.22,head:.11,armUL:.1,armUR:-.09,skirt:.17}],[.5,{y:.32,spine:-.09,skirt:-.18,glow:.54}],[.65,{armLL:.14,y:.25,head:.08,skirt:.1}],[.77,{sy:.92,spine:-.12,armLL:-.2,glow:1}],[.9,{y:.06}]]);
const lamp=()=>texture('lantern',g=>{
  const r=g.createRadialGradient(0,0,3,0,0,94);r.addColorStop(0,'#ffffa2');r.addColorStop(.58,'#ff8924');r.addColorStop(1,'#b30d18');
  g.fillStyle=r;g.strokeStyle='#ffb139';g.lineWidth=4;
  g.beginPath();g.ellipse(0,0,82,88,0,0,tau);g.fill();g.stroke();
  for(const x of [-60,-32,0,32,60]){
    g.beginPath();g.moveTo(x*.45,-81);g.quadraticCurveTo(x*1.82,0,x*.45,81);g.stroke();
  }
  g.fillStyle='#61202a';for(const y of [-91,78])g.fillRect(-38,y,76,14);
  g.fillStyle='#ffd65a';g.fillRect(-6,90,12,30);
});
register('tephe',2.19,.81,{
  tpS1(c){stagePlay(c,'tp:blade');cut(point(c),'#ff5a1b',.52,.9);},
  tpS2(c){stagePlay(c,'tp:dance');team(p=>sprite(lamp(),p,.52,.88,(k,s)=>{s.position.y+=k*1.24;s.material.rotation=Math.sin(k*7)*.18;}));},
  tpUlt(c){
    const p=point(c,0);stagePlay(c,'tp:festival');cfSky('#270b21',2.9,.96);cfFocus(p.x*.57,.24,-1.66,1.13);
    for(let i=0;i<24;i++){
      const a=at(p,rnd2(-6,10),-.42,rnd2(-3,-1));
      sprite(lamp(),a,rnd2(.28,.78),2.54,(k,s)=>{s.position.y+=k*(4+i%6*.78);s.position.x+=.37*Math.sin(k*6+i);},1,70);
    }
    for(let d of [-1,1]){
      const pts=Array.from({length:34},(_,i)=>at(p,Math.cos(i*.31)*d*1.26,i*.093,Math.sin(i*.31)*d*.78));
      path(pts,d===1?'#ffb23c':'#ff411a',.052,1.64,.72);
    }
    cue(c,1.23,()=>{cfFocus(1.32,.13,-.92,1.38);foes(b=>{
      sprite(lamp(),b,.92,1.14,(k,s)=>{s.position.y+=3.13*(1-sat(k*1.21)**3);s.material.rotation=.3*Math.sin(k*7);});
    });});
    cue(c,2.14,()=>foes(b=>{cfBurst(b,'#ff7424',25,3.2);cfFlash(b,'#ff9c16',2.08);}));
  }
},(c,t,o,h,a,p)=>{
  if(o.ult){h();if(cfOnce('tpLand'))threeShake(.54);return;}
  cut(p,'#ff4714',-.74);cue(c,.14,()=>pulse(p,'#ffb439',h));
});
})();

;
'use strict';
// 泰普荷・鳳舞千燈
(()=>{
const base=CHARFX.tephe,key='tephe_phoenix',wear=()=>skinOf('tephe')===key;
const {at,sat,tau,point,team,cue,sprite,path,arc,hoop,cut,glow,texture,scatter,pulse,motion}=Choreo;
const fire='#ff602a',gold='#ffd678',jade='#37e4cd',strike=3.92,duration=5.08;
const ease=x=>{const f=sat(x);return f*f*(3-2*f);};
let art,loading=false;
function preload(){
 if(loading||art)return;
 loading=true;
 const s=document.createElement('script');s.src='assets/bg/tephe-phoenix.js';
 s.onerror=()=>{loading=false;};
 s.onload=async()=>{
  const maps={};
  try{
   await Promise.all(Object.entries(TP_PHOENIX_ART).map(async([id,url])=>{
    maps[id]=rigTex(await rigImg(url));
   }));
   const bird=maps.tpfire.image;
   // 翼根沿肩部羽毛交疊，避開尾翎和鳳冠。
   const edges=['M0 0H523L638 298L721 356L667 480L526 570H0Z',
    'M1536 0H1060L936 296L851 354L895 457L1059 578H1536Z'];
   maps.wings=edges.map((d,i)=>cfTex('tpWing'+i,768,584,g=>{
    g.translate(-768*i,0);g.clip(new Path2D(d));g.drawImage(bird,0,0);
   }));
   maps.body=cfTex('tpBody',1536,1024,g=>{
    g.drawImage(bird,0,0);g.globalCompositeOperation='destination-out';
    for(const [i,d] of edges.entries()){
     g.save();g.translate(i?66:-66,0);g.fill(new Path2D(d));g.restore();
    }
   });
   maps.plume=cfTex('tpPlume',360,356,g=>{
    g.clip(new Path2D('M8 319Q69 95 317 19Q315 264 8 319'));g.drawImage(bird,-1044,-85);
   });
   maps.tpfire.dispose();   // 只用切好的
   art=maps;
  }catch(e){console.warn('鳳舞千燈素材載入失敗',e);}
 };
 document.head.appendChild(s);
}
T3.hooks.push(()=>{if(!loading&&wear())preload();});
function plane(map,order,geo=new THREE.PlaneGeometry(1,1)){
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,
  transparent:true,depthWrite:false,depthTest:false,fog:false}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
// 以身高為單位。肩關節控制抬翼，腕關節帶動外翼，翼尖略晚收攏。
function phoenix(parent,order,onlyWings=false){
 const root=new THREE.Object3D();parent.add(root);
 const body=onlyWings?null:plane(art.body,order+1);
 if(body){body.scale.x=1.5;root.add(body);}
 const arms=art.wings.map((map,i)=>{
  const side=i?1:-1,pivot=new THREE.Object3D();
  pivot.position.set(side*.097,.111,0);root.add(pivot);
  const geometry=new THREE.PlaneGeometry(.75,584/1024,28,1);
  const m=plane(map,order,geometry);
  m.position.set(side*(.375-.097),.389-292/1024,0);
  pivot.add(m);
  return {m,side,pivot,rest:geometry.attributes.position.array.slice()};
 });
 function flap(t,fold,alpha){
  if(body)body.material.opacity=alpha;
  for(const {m,side,pivot,rest} of arms){
   m.material.opacity=alpha;
   pivot.rotation.z=side*(.19*Math.sin(t)-.78*fold);
   pivot.rotation.y=side*(.09*Math.cos(t)+.54*fold);
   const pos=m.geometry.attributes.position;
   const bend=.28*Math.sin(t-.89)-.47*fold;
   for(let i=0;i<pos.count;i++){
    const x=rest[3*i],y=rest[3*i+1],r=x*side-.029;
    if(r<=0)continue;
    const angle=bend*ease(r/.225),a=y-.085;
    pos.setXYZ(i,side*(.029+r*Math.cos(angle)-a*Math.sin(angle)),.085+r*Math.sin(angle)+a*Math.cos(angle),-.28*r*fold);
   }
   pos.needsUpdate=true;
  }
 }
 return {root,flap};
}
motion('phoenix:fan',.81,[[.18,{armUL:.135,head:.08,x:-.052,skirt:.11}],
 [.39,{x:.16,armLL:-.42,armUL:-.17,spine:-.12,handL:-.24,glow:.7}],
 [.62,{x:.07,armLL:-.18,head:-.09,skirt:-.115}],[.83,{sy:.96}]]);
motion('phoenix:leap',1.01,[[.15,{sy:.92,skirt:-.09}],[.43,{y:.27,spine:.1,armLL:.12}],
 [.72,{y:.14,armUR:-.17,skirt:.12}],[.87,{sy:.95}]]);
motion('phoenix:rise',duration,[[.08,{head:.1,handL:.19}],[.28,{y:.18,skirt:.12}],
 [.76,{y:.27,armUL:.18}],[.85,{y:.11,spine:-.13,armLL:-.22}],[.94,{sy:.94,glow:.45}]]);
function frame(a,u,dt){
 if(a.rk!==key)return base.frame?.(a,u,dt);
 preload();
 const t=a.anim.t,act=a.anim.act,kind=act?.kind,k=act?sat(act.t/act.def.dur):0;
 if(!act){
  const b=a.rig.bones;
  b.handL.rotation.z+=.135*Math.sin(2.4*t);
  b.armLL.rotation.z+=.083*Math.sin(2.4*t-.5);
  b.armUR.rotation.z+=.052*Math.cos(2*t);b.head.rotation.z+=.04*Math.sin(2*t);
  b.skirt.rotation.z+=.051*Math.sin(2*t-.8);
 }
 if(!art)return;
 const order=a.rig.meshes[0].renderOrder;
 const win=kind==='victory',air=win||kind==='phoenix:leap'&&k>.17&&k<.81;
 if(!a.flight){a.flight=plane(art.tpleap,order);a.group.add(a.flight);}
 const m=a.flight;
 m.visible=!a.anim.dead&&air;a.rig.mesh.visible=!m.visible;
 if(m.visible){
  const jump=win?.61+.09*Math.sin(2*t):Math.sin(k*Math.PI);
  m.renderOrder=order;m.position.set(-.1+.14*jump,.51+.24*jump,0);
  m.scale.setScalar(.89+.08*jump);m.rotation.z=win?.021*Math.sin(t):.39-.78*k;
 }
 if(u.hot&&!a.wings){
  a.wings=phoenix(a.group,order-2,true);a.fired=t;
  if(vfxOn()){const p=point(u);if(p)scatter(art.plume,p,13,.36,.94);}
 }
 if(a.wings){
  const {root,flap}=a.wings,spread=ease((t-a.fired)/.58);
  root.visible=!a.anim.dead;
  root.position.set(-.02,air?.59:.48,-.01);root.scale.setScalar((.34+.59*spread)*(win?1.21:1));
  root.children.forEach(b=>b.children[0].renderOrder=order-2);
  flap(t*3.3,(1-spread)*.74,spread*.9);
 }
}
function lotus(){
 return texture('tpLotus',g=>{
  g.translate(0,69);
  for(let i=-3;i<=3;i++){
   g.save();g.rotate(i*.426);g.strokeStyle=gold;g.lineWidth=4;
   const r=g.createLinearGradient(0,-135,0,0);r.addColorStop(0,'#fff7a4');r.addColorStop(.45,'#ff9428');r.addColorStop(1,'#c92124');
   g.fillStyle=r;const d=new Path2D('M0 0Q-44 -61 0 -130Q44 -61 0 0');
   g.fill(d);g.stroke(d);g.restore();
  }
 });
}
function fan(c){
 stagePlay(c,'phoenix:fan');const p=cfHand(c);
 if(!p)return;glow(p,gold,1.46,.37);
 for(let j=0;j<3;j++){
  const pts=Array.from({length:28},(_,i)=>{
   const a=1.59-i*.102,r=.96-j*.118;
   return at(p,r*Math.cos(a),r*Math.sin(a)-.53,.18);
  });
  path(pts,[gold,fire,jade][j],.032,.59,.62);
 }
}
function dance(c){
 stagePlay(c,'phoenix:leap');
 const p=point(c,.16);if(!p)return;
 for(let i=0;i<3;i++){
  const pts=Array.from({length:52},(_,j)=>{
   const f=j/51,t=i*tau/3+f*7.91;
   return at(p,1.16*Math.cos(t),2.64*f,.77*Math.sin(t));
  });
  path(pts,[gold,jade,fire][i],.045,.97,.69);
 }
 team((q,i)=>cue(c,.22+i*.081,()=>{
  sprite(lotus(),q,.96,.89,(k,m)=>{m.position.y+=k*1.49-.35;m.scale.setScalar(.38+Math.sin(Math.PI*k)*.82);});
  hoop(at(q,0,-.83),gold,.93,.61,true);
 }));
}
function hit(c,t,o,hurt){
 if(!wear())return base.hit(c,t,o,hurt);
 const p=point(t);if(!p)return false;
 if(o.ult){pulse(p,gold,hurt,1.45);return true;}
 if(o.skey!=='tpS1')return false;
 const a=cfHand(c);if(!a)return false;
 for(let i=-1;i<=1;i++){
  arc(a,p,i?fire:gold,i*.69,.034,.38);
  if(art)sprite(art.plume,a,.56,.35,(k,m)=>{
   m.position.lerpVectors(a,p,k);m.position.y+=i*.69*Math.sin(k*Math.PI);
   m.material.rotation=-.83+i*.39*Math.cos(k*Math.PI);
  });
 }
 cue(c,.24,()=>{
  cut(p,gold,-.89,1.21);if(c.hot)cut(p,fire,.89,1.13);
  pulse(p,fire,hurt,1.14);
 });
 return true;
}
// 黑夜的光明。燈火匯向扇尖，金鳳展翼後沿湖面俯衝，最後回到原戰場。
function festival(c){
 preload();stagePlay(c,'phoenix:rise');
 if(!art){base.cast.tpUlt(c);return;}
 const root=new THREE.Object3D(),start=performance.now(),speed=timeScale();
 function add(map,z){const m=plane(map,12000+z);root.add(m);return m;}
 const bg=add(art.tpnight,0),eyes=add(art.tpgaze,10),leap=add(art.tpleap,8);
 const bird=phoenix(root,12005),sun=add(T3.glowTex,3);
 sun.material.color.set(gold);sun.material.blending=THREE.AdditiveBlending;
 const lamp=cfTex('phoenixLamp',96,128,g=>{
  const r=g.createRadialGradient(48,88,2,48,76,49);
  r.addColorStop(0,'#fffed6');r.addColorStop(.45,'#ffcc4c');r.addColorStop(1,'#dc3214');
  g.fillStyle=r;g.strokeStyle='#ffe7a5';g.lineWidth=3;
  const d=new Path2D('M12 20Q48 4 84 20L73 100Q48 114 23 100Z');
  g.fill(d);g.stroke(d);g.fillStyle='#fff8ab';g.beginPath();g.ellipse(48,100,23,6,0,0,tau);g.fill();
 });
 const lights=Array.from({length:38},(_,i)=>add(lamp,i%5?2:9));
 const feathers=Array.from({length:32},()=>add(art.plume,11));
 const flash=add(null,12);flash.material.color.set('#fff6cf');
 const victims=E().map(u=>actorOf(u)?.rig?.meshes.find(m=>!m.userData.layer)?.material.map).filter(Boolean).map(tex=>add(tex,4));
 let landed=false;
 cfFx(root,duration,k=>{
  const s=Math.max(k*duration,(performance.now()-start)*speed/1000);
  const e=(x,d)=>ease((s-x)/d),alpha=e(0,.18)*(1-e(4.51,.55));
  const cam=T3.cam,w=cam.aspect,span=Math.min(w,1.84),fit=Math.min(1,w/1.42);
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  function show(m,x,y,h,o=1,angle=0){
   const img=m.material.map?.image;
   m.position.set(x*span,y,0);m.scale.set(h*(img?img.width/img.height:1),h,1);
   m.rotation.z=angle;m.material.opacity=alpha*o;m.visible=m.material.opacity>.001;
  }
  const open=e(.67,.47),turn=e(1.1,1.15),call=e(1.94,.67),spread=e(2.26,.75);
  const dive=e(3.18,.74),burst=e(strike,.51),returning=e(4.06,.58);
  show(bg,0,0,Math.max(1,w/1.77)*(1.16-.15*open+.14*dive));
  show(eyes,-.06+.055*open,-.042-.88*open,Math.max(1.16,w/1.47)*(1.12-.1*e(0,.73)),1-open);
  const jump=.72+.21*turn;
  show(leap,-.46+.39*open-.135*turn-.44*call,-.19+.18*open+.071*Math.sin(turn*Math.PI),jump*fit,open*(1-call),.24-.47*turn);
  const seedX=-.205+.39/Math.max(1.3,span)*fit;
  show(sun,seedX*(1-spread),.28-.31*spread,.24+.99*call,call*(1-dive));
  lights.forEach((m,i)=>{
   const f=(i*.61803)%1,flow=(.25+(i*.291)%1+s*(.098+i%4*.031))%1;
   const gather=e(1.63+.013*i,.58),fade=e(2.27+i*.006,.22);
   show(m,(f-.5)*(1-gather)+seedX*gather,(flow-.55)*(1-gather)+.28*gather,
    (.026+i%5*.014)*(1-.66*gather),(1-fade)*open,.21*Math.sin(3*s+i));
  });
  const size=(.06+.70*spread+.59*dive)*fit;
  bird.root.visible=s>2.1&&s<4.39;
  bird.root.scale.setScalar(size);
  bird.root.position.set(span*(seedX*(1-spread)-.106*spread+.27*dive),.29-.286*spread-.38*dive-.61*burst,0);
  bird.root.rotation.z=.062-.34*dive;
  bird.flap((s-2.56)*6.5,.96*(1-spread)+.72*dive,alpha*e(2.1,.24)*(1-burst));
  victims.forEach((m,i)=>{
   const f=(i-(victims.length-1)/2)/Math.max(victims.length,1);
   show(m,.265+.46*f,-.34+f*.09,.204*fit,e(2.88,.42)*(1-e(3.92,.13)));
  });
  feathers.forEach((m,i)=>{
   const a=i*2.4,dt=Math.max(0,s-strike),r=dt*(.54+i%6*.24);
   show(m,.2+r*Math.cos(a)/span,-.27+r*(.83+Math.sin(a))-.56*dt*dt,
    .037+.018*(i%5),e(strike,.09)*(1-returning*.5),a+dt*(i%2?6:-5));
  });
  if(s>4.03)show(leap,-.24+.13*returning,.055-.09*returning,.91*fit,returning,.17-.24*returning);
  show(flash,0,0,1,.68*e(3.85,.08)*(1-e(3.94,.29))+.31*e(2.19,.09)*(1-e(2.29,.18)));
  flash.scale.x=w;
  if(!landed&&s>=strike){
   landed=true;threeShake(.46);
   for(const u of E()){const p=point(u);if(p){cfBurst(p,fire,19,2.3,.2);hoop(p,gold,1.26,.62);}}
  }
 },11998);
}
const cast={tpS1:fan,tpS2:dance,tpUlt:festival};
CHARFX.tephe={
 ...base,frame,hit,
 cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>wear()?cast[k](c):base.cast[k](c)])),
 get ultWait(){return wear()&&art&&vfxOn()?strike*1000:base.ultWait;},
 get ultRecovery(){return wear()&&art&&vfxOn()?(duration-strike)*1000:base.ultRecovery;}
};
})();

;
'use strict';
(()=>{
const {tau,at,point,team,cue,mesh,path,hoop,beam,cut,glow,pulse,motion,register}=Choreo;
motion('db:hush',.78,[[.22,{head:-.08,spine:.05}],[.45,{head:.11,armLR:.14,skirt:-.06,glow:.65}]]);
motion('db:night',.76,[[.23,{sy:.97,head:-.08}],[.61,{head:.07,y:.05,armLR:-.09,glow:.55}]]);
motion('db:eclipse',3.06,[[.17,{head:-.095,sy:.96}],[.32,{y:.15,skirt:.08}],[.55,{y:.26,armLR:.11,head:.12,glow:.5}],[.69,{y:.23,spine:-.05,glow:1}],[.79,{sy:.95,head:-.07,skirt:-.086}]]);
function eclipse(p,life,r){
  for(const dark of [false,true]){
    mesh(new THREE.CircleGeometry(r,72),dark?'#160e2e':'#ffe895',life,(k,m)=>{
      m.position.copy(p);m.scale.setScalar(cfFade(k));
      if(dark){m.position.x+=r*(1.42-2.55*k);m.position.y+=r*.13;}
    },dark?92:91);
  }
}
register('dobalina',2.23,.82,{
  dbS1(c){stagePlay(c,'db:hush');cfFlash(cfHand(c,'R'),'#ffd554',.9);},
  dbS2(c){stagePlay(c,'db:night');eclipse(point(c,1.17),.88,.46);},
  dbUlt(c){
    const p=point(c,1.49);stagePlay(c,'db:eclipse');cfSky('#090421',3.09,.96);cfFocus(p.x*.51,.49,-1.42,1.85);
    eclipse(p,2.23,1.25);hoop(p,'#ffcd66',1.37,2.29);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      cue(c,1.27+i*.029,()=>path([p,at(p,.51*Math.cos(a+.32),.51*Math.sin(a+.32)),at(p,1.21*Math.cos(a),1.21*Math.sin(a))],'#fffbba',.015,.83));
    }
    cue(c,1.91,()=>{cfFlash(p,'#ffe293',3.9);team((b,i)=>{for(let j=0;j<4;j++){
      const q=at(p,Math.cos(i+j)*.96,Math.sin(i+j)*.94);
      mesh(new THREE.OctahedronGeometry(.18),'#ffdb7c',.94,(k,m)=>{
        m.position.lerpVectors(q,b,k*k);m.rotation.set(k*3,i,k*8);m.scale.y=1.82;
      });
    }});});
  }
},(c,t,o,h,a,p)=>{
  if(o.chase){
    if(cfOnce('dbChase',145/timeScale()))stagePlay(c,'db:hush');
    for(const d of [-1,1])beam(at(p,d,2.4),p,'#ffdb59',.072,.34);
    cue(c,.18,()=>pulse(p,'#ffe896',h));
  }else{cut(p,'#f5d67e',.63);pulse(p,'#ffce6d',h);}
});
})();

;
'use strict';
(()=>{
const {at,point,cue,mesh,arc,beam,cut,glow,pulse,motion,register}=Choreo;
motion('sm:gauge',.78,[[.25,{head:.08,armLL:.09}],[.43,{spine:-.07,armUL:.07,glow:.68}],[.75,{head:-.04}]]);
motion('sm:mark',.75,[[.23,{spine:.085,skirt:.07}],[.45,{armLL:-.13,spine:-.12,x:.055,glow:.6}]]);
motion('sm:range',2.63,[[.13,{head:-.065,armLL:.08}],[.31,{y:.095,head:.08,skirt:-.07}],[.53,{y:.19,armLL:.12,glow:.55}],[.66,{spine:-.09,armLL:-.16,x:.075,glow:1}],[.84,{armLL:-.09,y:.05}]]);
function ruler(a,b,life){
  beam(a,b,'#77eeff',.019,life);
  for(let i=1;i<20;i++){
    const p=a.clone().lerp(b,i/20);
    beam(p,at(p,0,i%5===0?.41:.17),'#d8ffff',.015,life);
  }
}
register('semira',1.72,1.12,{
  smS1(c){stagePlay(c,'sm:gauge');const b=point(T());if(b)ruler(cfHand(c),b,.55);},
  smS2(c){stagePlay(c,'sm:mark');cfFlash(cfHand(c),'#77eeff',1.32);},
  smUlt(c){
    stagePlay(c,'sm:range');const p=point(c,.74),b=point(T());if(!p||!b)return;
    cfSky('#061e48',2.8,.88);cfFocus(p.x*.65,.21,-2,1.02);
    const n=Math.min(c.light,c.stored.length);
    for(let i=0;i<n;i++){
      const t=(i+.5)*Math.PI/n;
      mesh(new THREE.OctahedronGeometry(.155),c.stored[i]==='S1'?'#afffff':'#72a2ff',1.77+i*.072,(k,m)=>{
        const r=1.5*cfFade(k);m.position.copy(at(p,r*Math.cos(t),r*Math.sin(t),.34));
        m.rotation.y=k*9;m.scale.y=1.94;
      });
    }
    cue(c,.91,()=>{cfFocus(.2,.16,-.75,1.32);ruler(at(p,0,-.36),b,1.36);});
  }
},(c,t,o,h,a,p)=>{
  const delay=(o.storedIndex||0)*.072;
  cue(c,delay,()=>{
    const split=o.skey==='smS2'||o.storedSkill==='S2';
    cfArrow(a,p,{life:.21,arc:split?.73:0,len:1.32,w:.065,col:split?'#6a5cff':'#1ecbff',core:'#ddffff',onHit:()=>{
      if(split)cut(p,'#92bfff',1.15,.84);pulse(p,'#57d9ff',h,.81);
    }});
  });
});
})();

;
'use strict';
(()=>{
const {at,point,cue,mesh,path,beam,glow,pulse,motion,register}=Choreo;
motion('so:jab',.64,[[.18,{x:-.04,spine:.09,sy:.965}],[.42,{x:.18,spine:-.14,armLR:.16,armLL:-.16,glow:.65}],[.66,{x:.05,head:-.045}]]);
motion('so:bob',.76,[[.17,{x:-.045,sy:.945}],[.32,{sy:1.025,armLR:.09}],[.52,{x:.04,sy:.94,spine:-.06}],[.73,{sy:1.02,glow:.57}]]);
motion('so:ko',2.54,[[.13,{sy:.91,x:-.055,head:-.08}],[.26,{x:.04,spine:-.09}],[.39,{x:-.09,spine:.11,sy:.945}],[.57,{x:-.16,sy:.87,head:-.12,armLL:.12,glow:.6}],[.66,{x:.08,sy:.98,armLR:.11}],[.72,{x:.26,spine:-.174,armLL:-.24,armLR:.23,glow:1}],[.86,{x:.12,spine:-.08}]]);
function punch(p,life){
  for(let i=0;i<3;i++)mesh(new THREE.TorusGeometry(.44,.025,5,44),'#c9ff59',life,(k,m)=>{
    m.position.copy(at(p,.54*i+k*.46,0,.32));m.rotation.y=1.03;m.scale.setScalar(.055+1.7*k);
  });
}
register('sos',1.85,.74,{
  soS1(c){stagePlay(c,'so:jab');punch(cfHand(c),.38);},
  soS2(c){stagePlay(c,'so:bob');const p=point(c,1.12);
    for(let i=-1;i<=1;i++)cue(c,(i+1)*.132,()=>cfPoly(at(p,i*.31),4,'#deff39',{from:.03,to:.145,life:.55}));},
  soUlt(c){
    const a=point(c),b=point(T());if(!a||!b)return;
    stagePlay(c,'so:ko');cfSky('#0b241c',2.51,.88);cfFocus(a.x*.74,-.18,-2.8,1.16);
    // 三道擂台繩從場地兩端拉緊
    for(let j=0;j<3;j++){
      const y=.48+j*.49;
      path([new THREE.Vector3(-8,y,-2.6),new THREE.Vector3(0,y-.13,-2.6),new THREE.Vector3(8,y,-2.6)],j===1?'#faf4d5':'#95c32d',.043,2.29,.22,110);
    }
    cue(c,1.12,()=>{cfFocus(b.x*.58,-.06,-2,.98);cfFlow(at(a,1.5,.25),a,'#d7ff59',28,.35);});
    cue(c,1.47,()=>{
      // 收拳後向實際鎖定目標踏進
      const actor=actorOf(c),delta=b.clone().sub(a);delta.y=0;
      if(actor&&delta.length()>1)actor.dash={to:delta.multiplyScalar(1-.9/delta.length()),t:0,go:cfLife(.31),hold:cfLife(.28),back:cfLife(.38)};
      for(let i=0;i<10;i++){
        const y=rnd2(-.85,.92);beam(at(a,0,y),at(b,-.6,y*.84),i%2?'#b5fd29':'#ffffff',rnd2(.008,.03),.39);
      }
    });
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){
    for(let i=0;i<13;i++){const r=i*2.4;beam(b,at(b,Math.cos(r)*2,Math.sin(r)*1.52),'#eaff84',.061,.37);}
    threeShake(.83);pulse(b,'#ceff37',h,1.68);
  }else{cfArrow(a,b,{col:'#95e738',life:.14,len:.86,w:.13,onHit:()=>pulse(b,'#c7ff36',h)});}
});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,foes,cue,sprite,path,cut,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('pr:lash',.71,[[.2,{armLL:.08,spine:.081}],[.42,{x:.115,spine:-.13,armLL:-.17,skirt:.11}],[.71,{head:.09}]]);
motion('pr:burn',.78,[[.26,{sy:.96,head:-.13}],[.52,{y:.067,spine:.064,armLR:.1,glow:.82}]]);
motion('pr:banquet',2.96,[[.16,{spine:.07,head:-.13}],[.34,{head:.05,y:.09,skirt:-.1}],[.49,{y:.14,head:.14,armLL:.14}],[.64,{skirt:.14,armLR:-.1,glow:.65}],[.75,{sy:.955,spine:-.12,glow:1}],[.9,{head:-.06}]]);
const petal=()=>texture('velvet',g=>{
  const r=g.createLinearGradient(0,-94,0,117);r.addColorStop(0,'#ff6b87');r.addColorStop(.46,'#b6083f');r.addColorStop(1,'#31031c');
  g.fillStyle=r;g.strokeStyle='#ff8593';g.lineWidth=3;g.beginPath();g.moveTo(0,115);
  g.bezierCurveTo(-173,-24,-90,-134,0,-85);g.bezierCurveTo(90,-134,173,-24,0,115);g.fill();g.stroke();
});
function rose(p,r,life){
  for(let i=0;i<16;i++){
    const t=i*2.4,layer=i/16;
    sprite(petal(),p,r*(1.12-layer*.73),life,(k,s)=>{
      const a=t+.84*k,d=r*(.66-.63*layer)*sat(k*4);
      s.material.rotation=-a;s.position.x+=d*Math.sin(a);s.position.y+=d*Math.cos(a);
      s.scale.multiplyScalar(sat(k*6-layer));
    },1,4900+i);
  }
}
register('pearl',2.19,.83,{
  prS1(c){stagePlay(c,'pr:lash');scatter(petal(),cfHand(c),6,.24,.62);},
  prS2(c){stagePlay(c,'pr:burn');const p=point(c);rose(at(p,0,.41,-.7),.71,.92);cfBurst(p,'#ff3844',13,1.6);},
  prUlt(c){
    const p=point(c);stagePlay(c,'pr:banquet');cfSky('#2a051c',3,.95);cfFocus(p.x*.62,.32,-1.97,1.16);
    rose(at(p,0,1.18),1.08,1.59);
    const fire=Math.min(10,c.burn||0);
    for(let j=0;j<fire;j++){
      const a=j*tau/fire;cfFlow(at(p,1.5*Math.cos(a),1.6*Math.sin(a)),p,'#fb3620',6,.84);
    }
    cue(c,1.09,()=>{cfFocus(1.05,.09,-.72,1.3);foes(b=>{
      for(const d of [-1,1]){
        const pts=Array.from({length:22},(_,j)=>at(b,d*.68*Math.cos(j*.38),j*.14-1.09,.36*Math.sin(j*.38)));
        path(pts,'#951133',.049,1.48,.6);
      }
      cue(c,.51,()=>rose(at(b,0,.19),.69,.99));
    });});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){scatter(petal(),b,12,.45,.96,2.42);pulse(b,'#f01343',h,1.25);if(cfOnce('prPop'))threeShake(.49);}
  else{cut(b,'#fc285e',-.74);cue(c,.18,()=>{cut(b,'#ffbca2',.74);pulse(b,'#ee3b4c',h);});}
});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,foes,cue,sprite,mesh,arc,hoop,beam,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('nb:salute',.71,[[.25,{head:.12,armLL:.08}],[.5,{y:.085,sy:1.018,glow:.5}],[.78,{sy:.96}]]);
motion('nb:duck',.78,[[.15,{head:.07}],[.43,{sy:.87,spine:-.1,x:-.05}],[.73,{sy:1.025,head:-.09}]]);
motion('nb:parcel',2.92,[[.16,{head:-.12,spine:.07}],[.28,{head:.1,y:.14,skirt:.085}],[.41,{sy:.955}],[.58,{armLR:-.09,head:.14,glow:.75}],[.72,{x:.08,y:.19,armLL:.11}],[.84,{sy:.94,spine:-.06}]]);
const mail=()=>texture('airmail',g=>{
  g.fillStyle='#fff3ce';g.strokeStyle='#804a34';g.lineWidth=5;
  g.fillRect(-112,-72,224,144);g.strokeRect(-112,-72,224,144);
  for(let i=-96;i<112;i+=20){
    g.fillStyle=i%40===-16||i%40===24?'#bc4123':'#335991';g.fillRect(i,-67,10,8);g.fillRect(i,58,10,8);
  }
  g.beginPath();g.moveTo(-110,-65);g.lineTo(0,15);g.lineTo(110,-65);g.stroke();
  g.fillStyle='#b92d1e';g.beginPath();g.arc(0,11,21,0,tau);g.fill();
  g.fillStyle='#ffce4e';g.rotate(.78);g.fillRect(-9,-2,18,18);
});
const wing=()=>texture('nbWing',g=>{
  g.fillStyle='#fff5db';g.strokeStyle='#bc915a';g.lineWidth=4;
  g.beginPath();g.moveTo(-114,67);g.quadraticCurveTo(-124,-41,110,-96);
  for(let i=0;i<4;i++)g.quadraticCurveTo(110-i*42,-29+i*31,45-i*42,-11+i*27);
  g.closePath();g.fill();g.stroke();
});
function flight(p,q,life,scale){
  for(let d=-1;d<=1;d++)sprite(d?wing():mail(),p,scale,life,(k,s)=>{
    s.position.lerpVectors(p,q,k);s.position.y+=Math.sin(k*Math.PI)*1.2;
    if(d){
      s.position.x+=d*scale*.69;s.position.y+=scale*.21;
      s.material.rotation=(d===1?0:Math.PI)+d*.49*Math.sin(k*22);
      s.scale.y*=d;
    }
  });
}
register('napo',2.04,.91,{
  nbS1(c){stagePlay(c,'nb:salute');team(b=>flight(point(c),b,.79,.38));},
  nbS2(c){stagePlay(c,'nb:duck');foes(b=>beam(at(b,.68,3),b,'#ffb441',.042,.66));},
  nbUlt(c){
    stagePlay(c,'nb:parcel');const p=at(point(c),0,1.84);
    cfSky('#4a2941',2.89,.57);cfFocus(p.x*.62,.49,-1.63,1.24);
    flight(at(p,-4,-1.04),p,1.18,1.15);
    cue(c,.93,()=>{cfFlash(p,'#ffe3aa',2);scatter(mail(),p,9,.4,.97,1.54);});
    cue(c,1.23,()=>team((q,i)=>cue(c,.065*i,()=>{
      flight(p,q,.79,.56);cue(c,.68,()=>{hoop(q,'#ffcf74',.89,.66);cfBurst(q,'#95ffb4',15,1.86);});
    })));
  }
},(c,t,o,h,a,b)=>{
  const egg=mesh(new THREE.SphereGeometry(.22,16,12),'#ffefcd',.33,(k,m)=>{
    m.position.copy(at(b,.62*(1-k),3.2*(1-k*k)));m.scale.y=1.33;m.rotation.z=k*6;
  });
  cue(c,.3,()=>{scatter(wing(),b,5,.37,.67);pulse(b,'#ffb03e',h);});
});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,mesh,arc,hoop,beam,glow,texture,pulse,motion,register}=Choreo;
motion('ds:step',.76,[[.16,{x:-.1,sy:.95,head:.09}],[.32,{y:.085,armLL:.1}],[.56,{x:.11,sy:.955,spine:-.11}],[.77,{head:-.08,y:.046}]]);
motion('ds:spin',.78,[[.22,{spine:.11,skirt:-.12}],[.43,{spine:-.12,x:.1,armLL:-.14,glow:.77}],[.72,{y:.09,skirt:.1}]]);
motion('ds:floor',2.91,[[.1,{x:.08,sy:.93}],[.22,{x:-.09,y:.1,head:.09}],[.35,{x:.12,sy:.97,armLL:-.1}],[.47,{head:-.1,spine:.12,y:.06}],[.61,{sy:.92,skirt:.13}],[.74,{armLL:.13,y:.24,glow:1}],[.85,{head:.09,sy:.94}],[.94,{y:.04}]]);
const colors=['#ff479c','#6af7ff','#c285ff','#fff49c'];
function mirror(p){
  const tile=texture('mirrorTile',g=>{
    g.fillStyle='#251745';g.fillRect(-128,-128,256,256);
    for(let x=-128;x<128;x+=16)for(let y=-128;y<128;y+=16){
      g.fillStyle=colors[Math.floor(Math.random()*4)];g.fillRect(x,y,14,14);
    }
  });
  const globe=mesh(new THREE.SphereGeometry(.79,32,18),'#ffffff',2.72,(k,m)=>{
    m.position.copy(at(p,0,1.8*(1-sat(k*4))));m.rotation.y=k*6.8;m.rotation.z=.22;
  });globe.material.map=tile;
}
register('disco',2.17,.78,{
  dsS1(c){stagePlay(c,'ds:step');team((p,i)=>hoop(p,colors[i%4],.89,.82,true),.06);},
  dsS2(c){stagePlay(c,'ds:spin');const p=point(allies[0]);if(p)cfPoly(p,4,'#88f8ff',{from:1,to:.1,life:.62});},
  dsUlt(c){
    stagePlay(c,'ds:floor');cfSky('#1c0c43',2.91,.98);cfFocus(-.45,.36,-1.04,1.53);
    const p=new THREE.Vector3(0,3.74,-.43);mirror(p);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      mesh(new THREE.CylinderGeometry(.014,.5,1,8),colors[i%4],2.62,(k,m)=>{
        const t=a+4.6*k, q=new THREE.Vector3(6*Math.cos(t),.06,2*Math.sin(t));
        m.position.lerpVectors(q,p,.5);m.scale.y=q.distanceTo(p);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),p.clone().sub(q).normalize());
      },230,.29);
    }
    for(let i=-5;i<=5;i++)for(let j=-1;j<=1;j++){
      mesh(new THREE.PlaneGeometry(.92,.92),colors[(i+5+j+1)%4],2.65,(k,m)=>{
        m.position.set(i,.042,j);m.rotation.x=-Math.PI/2;m.material.opacity*=.34+.26*Math.sin(k*19+i+j);
      },30);
    }
    cue(c,1.72,()=>foes((b,i)=>beam(p,b,colors[i%4],.137,.78)));
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){hoop(b,'#65fbff',1.09,.52);pulse(b,'#ff63ce',h,1.3);return;}
  for(let i=0;i<3;i++)cue(c,i*.065,()=>arc(a,b,colors[i],(i-1)*.71,.044,.37));
  cue(c,.26,()=>pulse(b,'#63ddff',h));
});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,foes,cue,mesh,path,arc,glow,pulse,motion,register}=Choreo;
motion('fh:throw',.78,[[.22,{head:.086,armLR:.068}],[.41,{armLR:-.14,spine:-.09,x:.049,glow:.61}],[.75,{head:-.045}]]);
motion('fh:catalyst',.77,[[.25,{spine:.07,head:-.06}],[.54,{head:.085,armLL:.13,glow:.71}]]);
motion('fh:lab',2.82,[[.13,{head:-.075,spine:.04}],[.32,{head:.12,armLR:-.06}],[.5,{x:.06,glow:.6,skirt:.06}],[.7,{head:.05,armLL:.14}],[.76,{spine:-.1,armLR:-.15,sy:.94,glow:1}],[.86,{sy:1.02}]]);
const previous=new WeakMap();
function molecule(p,scale,life){
  const group=new THREE.Group();
  const ball=(r,col)=>new THREE.Mesh(new THREE.SphereGeometry(r,14,9),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false}));
  const nucleus=ball(.29,'#83fde1');group.add(nucleus);
  for(let i=0;i<6;i++){
    const a=tau*i/6,q=new THREE.Vector3(Math.cos(a),Math.sin(a),i%2?.46:-.46);
    const atom=ball(.165,i%2?'#dcff56':'#58dfff');atom.position.copy(q);group.add(atom);
    const bond=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,q.length(),6),cfMat('#98ffcc'));
    bond.position.copy(q).multiplyScalar(.5);bond.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),q.normalize());group.add(bond);
  }
  cfFx(group,life,k=>{
    group.position.copy(p);group.rotation.set(k*3,k*5,k*2);
    group.scale.setScalar(scale*cfFade(k));
  },4100);
}
register('fangh',2.08,.82,{
  fhS1(c){stagePlay(c,'fh:throw');previous.delete(c);cfFlash(cfHand(c,'R'),'#97f693',.85);},
  fhS2(c){stagePlay(c,'fh:catalyst');team(p=>molecule(p,.36,.76));foes(p=>cfBurst(p,'#63e69a',8,1.75));},
  fhUlt(c){
    stagePlay(c,'fh:lab');const p=point(c);
    cfSky('#052737',2.82,.92);cfFocus(p.x*.61,.2,-1.83,1.08);molecule(at(p,1.25,.74),1.08,1.68);
    cue(c,1.04,()=>{cfFocus(1.35,.12,-.81,1.41);foes(b=>{
      arc(at(p,1.25,.74),b,'#60ffc7',1,.037,.87);
      for(let i=0;i<7;i++){
        const q=at(b,rnd2(-.81,.81),-.75,.24);
        mesh(new THREE.SphereGeometry(rnd2(.11,.32),12,10),'#76eabc',1.67,(k,m)=>{
          m.position.copy(q);m.position.y+=k*(1.4+i*.37);m.position.x+=Math.sin(k*6+i)*.23;
        },4100,.35);
      }
    });});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){molecule(b,.71,.74);pulse(b,'#8cff67',h);return;}
  const start=previous.get(c)||cfHand(c,'R')||a;previous.set(c,b);
  const delay=(o.bounce||0)*.131;
  cue(c,delay,()=>{
    const mid=at(start.clone().lerp(b,.5),.49,.93,.38);
    path([start,mid,b],'#78ff9e',.025,.26,.56);
    mesh(new THREE.SphereGeometry(.14,12,10),'#c7fa68',.17,(k,m)=>{
      m.position.lerpVectors(start,b,k);m.position.x+=.49*Math.sin(k*Math.PI);m.position.y+=.93*Math.sin(k*Math.PI);
    });
    cue(c,.15,()=>pulse(b,'#89fe66',h,.68));
  });
});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,cue,sprite,mesh,arc,hoop,beam,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('fu:cover',.75,[[.22,{head:-.085,sy:.965}],[.55,{y:.039,skirt:.09,glow:.58}]]);
motion('fu:invest',.77,[[.18,{head:.08,spine:.065}],[.43,{armLL:-.095,spine:-.07,glow:.59}],[.68,{head:-.06}]]);
motion('fu:balance',2.91,[[.18,{head:-.085,spine:.065,skirt:.09}],[.37,{head:.105,y:.075}],[.52,{spine:-.045,armLR:-.06,glow:.62}],[.66,{skirt:-.09,head:.09}],[.76,{sy:.97,glow:.9}],[.91,{head:-.07}]]);
const coin=()=>texture('squareCash',g=>{
  const r=g.createLinearGradient(-82,-81,93,88);r.addColorStop(0,'#ffffbc');r.addColorStop(.48,'#ffbd37');r.addColorStop(1,'#a54a12');
  g.fillStyle=r;g.strokeStyle='#ffd989';g.lineWidth=8;
  g.beginPath();g.arc(0,0,108,0,tau);g.fill();g.stroke();
  g.strokeStyle='#b5641a';g.beginPath();g.arc(0,0,87,0,tau);g.stroke();g.strokeRect(-36,-36,72,72);g.clearRect(-27,-27,54,54);
});
function scales(p){
  const gold='#ffcd5d';
  beam(at(p,0,-2.73),at(p,0,.33),gold,.072,2.52);
  const angle=k=>.51*Math.sin(k*13)*Math.max(0,1-k*1.2);
  mesh(new THREE.BoxGeometry(4.55,.09,.12),gold,2.58,(k,m)=>{m.position.copy(p);m.rotation.z=angle(k);},240);
  for(const d of [-1,1]){
    function tip(k){return at(p,d*2.17*Math.cos(angle(k)),d*2.17*Math.sin(angle(k)));}
    for(const side of [-1,1]){
      mesh(new THREE.CylinderGeometry(.015,.015,1.32,5),gold,2.58,(k,m)=>{
        m.position.copy(at(tip(k),side*.31,-.57));m.rotation.z=side*.5;
      },245);
    }
    mesh(new THREE.SphereGeometry(.75,20,8,0,tau,Math.PI/2,Math.PI/2),gold,2.58,(k,m)=>{
      m.position.copy(at(tip(k),0,-1.14));m.scale.y=.31;
    },250);
    sprite(coin(),p,.72,2.58,(k,s)=>{s.position.copy(at(tip(k),0,-.73));s.scale.x*=.12+.88*Math.abs(Math.cos(k*11));});
  }
}
register('fur',2.12,.88,{
  fuS1(c){stagePlay(c,'fu:cover');team(p=>{cfPoly(p,6,'#ffe58d',{from:.12,to:.79,life:.81});sprite(coin(),p,.54,.75);});},
  fuS2(c){stagePlay(c,'fu:invest');cfFlash(point(c),'#ffaa2c',1.2);},
  fuUlt(c){
    stagePlay(c,'fu:balance');const a=point(c,1.54);cfSky('#4a190b',2.99,.88);cfFocus(a.x*.68,.33,-1.32,1.73);
    scales(at(a,0,0,-.62));
    cue(c,1.5,()=>team((p,i)=>{
      cue(c,.087*i,()=>{scatter(coin(),p,7,.36,.94);hoop(at(p,0,-.72),'#ffe485',.96,1.01,true);});
    }));
  }
},(c,t,o,h,a,b)=>{
  sprite(coin(),a,.66,.36,(k,s)=>{s.position.lerpVectors(a,b,k);s.position.y+=Math.sin(k*Math.PI);s.scale.x*=Math.abs(Math.cos(k*11));});
  cue(c,.31,()=>pulse(b,'#ffb53a',h));
});
})();

;
'use strict';
(()=>{
const {sat,at,point,foes,cue,mesh,path,hoop,glow,pulse,motion,register}=Choreo;
motion('ls:stomp',.78,[[.16,{y:.12,legLL:.16,head:.08}],[.4,{sy:.895,spine:-.13,glow:.75}],[.7,{sy:1.017,head:-.08}]]);
motion('ls:lock',.77,[[.23,{spine:.09,head:-.11}],[.5,{spine:-.08,x:.04,armLR:-.075,glow:.7}]]);
motion('ls:trap',2.9,[[.12,{head:.15,spine:.08}],[.34,{sy:.94,head:-.1}],[.48,{skirt:.12,armUL:.07}],[.6,{y:.21,legLL:.21,head:.12}],[.69,{y:.15,glow:.76}],[.76,{sy:.86,spine:-.13,skirt:-.08,glow:1}],[.87,{sy:1.02}]]);
function cage(p,r,life){
  for(let d of [-1,1]){
    const pts=Array.from({length:32},(_,j)=>{
      const a=j*.25,radius=r*(1-.36*j/31);return at(p,Math.cos(a)*d*radius,j*.076,Math.sin(a)*radius*d);
    });
    path(pts,d===1?'#8dd434':'#873bd4',.052,life,.63);
    for(let i=4;i<31;i+=5){
      mesh(new THREE.ConeGeometry(.084,.36,5),'#c2fa5d',life,(k,m)=>{
        m.position.copy(pts[i]);m.rotation.z=d*1.03;m.scale.setScalar(sat(k*5-i*.1));
      });
    }
  }
}
register('lindsay',2.2,.76,{
  lsS1(c){stagePlay(c,'ls:stomp');const q=point(T(),0);if(q)cfCrack(point(c,0),q,'#99ee37',.66);},
  lsS2(c){stagePlay(c,'ls:lock');cfPoly(point(c),4,'#ad5aff',{from:1.41,to:.1,life:.47});},
  lsUlt(c){
    const a=point(c,0);stagePlay(c,'ls:trap');cfSky('#160b2b',2.96,.93);cfFocus(a.x*.64,-.16,-1.9,.93);
    for(let i=0;i<3;i++)cue(c,i*.18,()=>hoop(a,'#a7ef44',1.7,.67,true));
    cue(c,.83,()=>{cfFocus(1.26,.02,-.98,1.61);foes((b,i)=>{
      cfCrack(a,b,'#ae63ff',1.33,.08);
      cue(c,.31+.082*i,()=>cage(b,.85,1.62));
    },0);});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){pulse(b,'#9cea30',h,1.16);if(cfOnce('lsThorn'))threeShake(.5);}
  else if(o.skey==='lsS1'){cfRock(b.x,b.z,{h:1.34,gi:.25});pulse(b,'#b8ff58',h);}
  else{cfPoly(b,4,'#af65ff',{from:1.25,to:.12,life:.38});cue(c,.31,()=>pulse(b,'#a8ee34',h));}
});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,foes,cue,sprite,arc,hoop,beam,cut,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('gs:tear',.56,[[.23,{head:.075,sy:.98}],[.46,{x:.065,spine:-.08,skirt:.08,glow:.72}],[.78,{head:-.06}]]);
motion('gs:promise',.77,[[.28,{head:-.135,spine:.075}],[.55,{y:.075,glow:.62,head:.05}]]);
motion('gs:stare',2.93,[[.13,{head:-.14,sy:.96}],[.34,{head:-.09,y:.12,skirt:.085}],[.49,{y:.23,spine:.055}],[.65,{y:.25,head:.135,glow:.75}],[.77,{head:-.1,spine:-.06,y:.085,glow:1}],[.86,{sy:.96}]]);
const eye=()=>texture('onyxEye',g=>{
  g.beginPath();g.moveTo(-122,0);g.quadraticCurveTo(0,-137,122,0);g.quadraticCurveTo(0,137,-122,0);
  g.fillStyle='#140d2e';g.strokeStyle='#c59bff';g.lineWidth=5;g.fill();g.stroke();g.clip();
  const r=g.createRadialGradient(0,0,17,0,0,66);
  r.addColorStop(0,'#ff98c7');r.addColorStop(.45,'#994bf3');r.addColorStop(1,'#331675');
  g.fillStyle=r;g.beginPath();g.arc(0,0,64,0,tau);g.fill();
  for(let j=0;j<36;j++){g.rotate(tau/36);g.fillStyle='#fddcff93';g.fillRect(-1,33,2,11+j%4*4);}
  g.fillStyle='#100719';g.beginPath();g.ellipse(0,0,14,55,0,0,tau);g.fill();
  g.fillStyle='#fff';g.beginPath();g.arc(-19,-27,9,0,tau);g.fill();
});
const vow=()=>texture('oathHeart',g=>{
  g.fillStyle='#da5fbb';g.strokeStyle='#ffd4fb';g.lineWidth=7;
  g.beginPath();g.moveTo(0,102);g.bezierCurveTo(-224,-30,-68,-155,0,-62);g.bezierCurveTo(68,-155,224,-30,0,102);g.fill();g.stroke();
  g.strokeStyle='#2c103f';g.beginPath();g.moveTo(0,-62);g.lineTo(-13,-8);g.lineTo(18,6);g.lineTo(-4,78);g.stroke();
});
register('gauss',2.17,.8,{
  gsS1(c){stagePlay(c,'gs:tear');glow(point(c),'#e588fe',1,.41);},
  gsS2(c){stagePlay(c,'gs:promise');const a=point(c),b=point(c.bond)||a;
    arc(a,b,'#ffaae6',.81,.026,.85);for(let i=0;i<2;i++)hoop(at(a,i*.26,.28,.35),'#fff6ae',.29,.76);},
  gsUlt(c){
    const a=point(c);stagePlay(c,'gs:stare');cfSky('#09021c',2.92,.98);cfFocus(a.x*.64,.44,-1.96,1.24);
    const iris=at(a,0,1.88,-.46);
    sprite(eye(),iris,3.51,2.52,(k,s)=>{
      s.scale.y*=sat((k-.09)*5)*(1-.93*Math.exp(-((k-.49)**2)*700));
    },1,250);
    cue(c,1.14,()=>{cfFocus(.62,.27,-.75,1.47);foes((q,i)=>{
      const p=at(q,0,1.36);
      cue(c,.09*i,()=>{
        sprite(eye(),p,1.59,1.28,(k,s)=>{s.scale.y*=sat(5*k)*(1-sat((k-.67)*6));});
        cue(c,.63,()=>beam(p,q,'#bf58ff',.14,.48));
      });
    });});
  }
},(c,t,o,h,a,p)=>{
  if(o.ult){scatter(vow(),p,6,.31,.8);cut(p,'#bc68ff',1.26);pulse(p,'#dd79ff',h);return;}
  if(o.chase&&cfOnce('gsChasePose',160/timeScale()))stagePlay(c,'gs:tear');
  sprite(vow(),a,.71,.33,(k,s)=>{s.position.lerpVectors(a,p,k);s.position.y+=Math.sin(k*Math.PI)*.59;});
  cue(c,.28,()=>{cut(p,'#ffa7ee',.87,.78);pulse(p,'#d957c2',h,.76);});
});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,foes,cue,sprite,mesh,cut,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('mc:rain',.75,[[.19,{spine:.075,armLL:.09}],[.45,{x:.089,armLL:-.12,armLR:.07,skirt:.11,spine:-.09}],[.73,{head:-.09}]]);
motion('mc:see',.78,[[.28,{head:.095,sy:.98}],[.56,{armLR:-.11,head:-.07,glow:.5}]]);
motion('mc:shore',3.15,[[.16,{head:-.12,armLL:-.07}],[.32,{spine:.08,skirt:-.115,y:.055}],[.45,{armLL:.15,y:.145,skirt:.125}],[.62,{head:.09,armLR:-.12,glow:.68}],[.73,{spine:-.14,x:.16,skirt:-.125,glow:1}],[.85,{head:-.1,x:.07}],[.94,{sy:.965}]]);
const camellia=()=>texture('tsubaki',g=>{
  for(let j=0;j<14;j++){
    g.rotate(2.4);g.fillStyle=j<7?'#b41646':'#ef3360';g.strokeStyle='#ff95ad';g.lineWidth=3;
    g.beginPath();g.ellipse(0,-52+j*3,48-j*1.4,62-j*2.4,0,0,tau);g.fill();g.stroke();
  }
  g.fillStyle='#ffe379';for(let j=0;j<12;j++){g.rotate(tau/12);g.fillRect(-3,3,6,19);}
});
function rain(p,r,n,life){
  for(let j=0;j<n;j++){
    const q=at(p,rnd2(-r,r),rnd2(1.5,3.8),rnd2(-.22,.37));
    mesh(new THREE.BoxGeometry(.016,.58,.017),'#ffcee4',life,(k,m)=>{
      m.position.copy(q);m.position.y-=k*4.6;m.position.x-=k*.7;m.rotation.z=-.15;
    },4600,.73);
  }
}
function parasol(p){
  const group=new THREE.Group();
  for(let j=0;j<24;j++){
    const material=new THREE.MeshBasicMaterial({color:j%2?'#b61444':'#e54162',side:THREE.DoubleSide,transparent:true,depthWrite:false});
    const panel=new THREE.Mesh(new THREE.CircleGeometry(1.58,5,j*tau/24,tau/24-.014),material);
    group.add(panel);
  }
  group.position.copy(p);
  cfFx(group,2.43,k=>{
    group.rotation.set(-.39,.26,k*2.3);group.scale.setScalar(sat(k*3.8)*(1-sat((k-.78)*4.6)));
    group.children.forEach(m=>m.material.opacity=.87*cfFade(k));
  },180);
  for(let j=0;j<8;j++)sprite(camellia(),p,.33,2.23,(k,s)=>{
    const t=j*tau/8+k*2.1,r=1.26*sat(k*3.5);s.position.x+=Math.cos(t)*r;s.position.y+=Math.sin(t)*r*.92;
  },1,201);
}
function shore(c){
  const p=point(c,.8),q=point(T());if(!p||!q)return;
  stagePlay(c,'mc:shore');cfSky('#38102b',3.02,.94);cfFocus(p.x*.63,.36,-2,1.27);
  parasol(at(p,0,.24,-.58));rain(p,3.5,30,1.78);
  cue(c,1.26,()=>{
    cfFocus(q.x*.65,.03,-1.61,1.47);rain(q,2.26,25,1.13);
    for(let i=0;i<14;i++){
      const a=i*tau/14;
      sprite(camellia(),p,.38,1.37,(k,s)=>{
        const u=sat(k*1.77),r=1.19*(1-sat((k-.52)*4));
        s.position.lerpVectors(p,q,u);s.position.x+=r*Math.cos(a+k*3);s.position.y+=r*Math.sin(a+k*3);
        s.material.rotation=k*6;
      });
    }
  });
}
function drizzle(c){stagePlay(c,'mc:rain');const b=point(T());if(b)rain(b,1.05,12,.67);}
function reveal(c){stagePlay(c,'mc:see');foes(b=>sprite(camellia(),b,.63,.73,(k,s)=>s.material.rotation=k*3));}
register('michiko',2.29,.86,{
  mcS1:drizzle,mcS2:reveal,mcE1:drizzle,mcE2:reveal,mcUlt:shore,
  mcUltX(c){
    if(c.higan){shore(c);return;}
    stagePlay(c,'mc:see');scatter(camellia(),point(c),8,.36,1.14);
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){cut(b,'#ff396d',.71,2.08);scatter(camellia(),b,11,.37,.95,2.14);pulse(b,'#ff9aca',h,1.46);threeShake(.46);}
  else{cut(b,'#ff73b0',-.61);pulse(b,'#fface3',h);}
},{windup:c=>vfxOn()&&c.crystal&&!c.higan?650:0});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,sprite,mesh,arc,glow,texture,pulse,motion,register}=Choreo;
motion('fl:call',.74,[[.23,{head:.11,spine:.05}],[.48,{armLL:.13,x:.04,glow:.66}],[.78,{head:-.055}]]);
motion('fl:listen',.77,[[.19,{head:-.12,sy:.97}],[.43,{head:.12,y:.063}],[.64,{head:.055,armLL:-.08,glow:.5}]]);
motion('fl:signal',2.86,[[.16,{head:.11,spine:.07}],[.34,{head:-.075,skirt:-.09}],[.47,{y:.085,armUL:.09,armLL:.13,glow:.55}],[.65,{y:.18,spine:-.06,skirt:.13}],[.77,{sy:.935,armLL:-.17,glow:1}],[.91,{head:.04}]]);
const sunDial=()=>texture('sunDial',g=>{
  for(let i=0;i<36;i++){
    g.rotate(tau/36);g.fillStyle=i%3?'#ffcd6b':'#fff7b2';
    g.beginPath();g.moveTo(-7,46);g.lineTo(0,i%3?95:124);g.lineTo(7,46);g.fill();
  }
  for(const r of [41,54,82]){g.strokeStyle='#ffe19a';g.lineWidth=3;g.beginPath();g.arc(0,0,r,0,tau);g.stroke();}
});
function transmit(a,b,life){
  const d=b.clone().sub(a);
  for(let j=0;j<4;j++){
    mesh(new THREE.TorusGeometry(.55,.026,5,42),j%2?'#fff3ad':'#ffab38',life,(k,m)=>{
      const t=sat(k*1.5-j*.16);m.position.lerpVectors(a,b,t);m.scale.setScalar(.18+1.64*t);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.clone().normalize());m.material.opacity*=Math.sin(t*Math.PI);
    });
  }
}
register('flower',2.21,.71,{
  flS1(c){stagePlay(c,'fl:call');cfFlash(cfHand(c,'R'),'#ffe19d',.9);},
  flS2(c){stagePlay(c,'fl:listen');team((p,i)=>cue(c,i*.08,()=>sprite(sunDial(),p,.95,.7,(k,s)=>s.material.rotation=k*1.35)));},
  flUlt(c){
    const p=point(c,.7),a=at(p,0,.49,-.5);stagePlay(c,'fl:signal');
    cfSky('#311842',2.9,.87);cfFocus(p.x*.67,.28,-1.73,1.28);
    sprite(sunDial(),a,4.25,2.46,(k,s)=>{s.material.rotation=k*2.4;s.scale.multiplyScalar(sat(k*3));},1,145);
    for(let i=0;i<30;i++){
      mesh(new THREE.BoxGeometry(.125,1,.08),i%3?'#ffc766':'#ff755a',2.68,(k,m)=>{
        const y=(.35+Math.sin(i*.61-k*18)**2*1.9)*cfFade(k);
        m.position.set((i-15)*.38,y*.5,-2.71);m.scale.y=y;
      },56,.56);
    }
    cue(c,1.26,()=>{cfFocus(.58,.06,-.63,1.13);foes((b,i)=>cue(c,i*.056,()=>transmit(a,b,1.11)));});
  }
},(c,t,o,h,a,b)=>{
  if(o.ult){sprite(sunDial(),b,1.95,.47,(k,s)=>s.material.rotation=k*3.2);pulse(b,'#ffbc48',h,1.18);}
  else{transmit(a,b,.41);cue(c,.314,()=>pulse(b,'#ffe67b',h));}
});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,team,cue,sprite,path,arc,hoop,glow,texture,scatter,pulse,motion,register}=Choreo;
motion('md:touch',.78,[[.21,{head:.06,skirt:-.09}],[.48,{spine:-.083,armLL:.09,x:.066,glow:.65}],[.71,{head:-.05}]]);
motion('md:field',.77,[[.2,{sy:.97,head:-.08}],[.45,{y:.085,skirt:.11}],[.63,{armLR:.08,glow:.61}]]);
motion('md:summer',2.98,[[.13,{head:-.12,spine:-.055}],[.27,{y:.07,head:.06,skirt:-.076}],[.41,{x:.077,skirt:.14,spine:.084}],[.54,{y:.13,armLL:.093,head:.09}],[.72,{glow:.94,armLR:-.06,skirt:-.13}],[.82,{sy:.955}],[.92,{head:.045}]]);
const rose=()=>texture('gardenRose',g=>{
  for(let i=0;i<5;i++){
    g.rotate(tau/5);g.fillStyle='#168653';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-66,-53,0,-123);g.quadraticCurveTo(57,-39,0,0);g.fill();
  }
  for(let j=0;j<18;j++){
    g.rotate(2.4);g.beginPath();g.ellipse(0,-51+2.86*j,53-j*2.3,46-1.89*j,.44,0,tau);
    g.fillStyle=j%2?'#d91943':'#ff4861';g.fill();g.lineWidth=3;g.strokeStyle='#ffa48f';g.stroke();
  }
});
function trellis(c,p,d){
  const pts=Array.from({length:22},(_,j)=>at(p,d*2.31*Math.cos(j*.074),3.36*Math.sin(j*.074),-.72));
  path(pts,'#2f9962',.063,2.74,.52,135);
  path(pts.map((q,i)=>at(q,.096*Math.sin(i),.13*Math.cos(i))),'#aad559',.022,2.69,.56,134);
  for(let i=0;i<11;i++)cue(c,.11+i*.12,()=>sprite(rose(),pts[i*2],.49+i%3*.14,2.62-i*.114,(k,s)=>{
    s.scale.multiplyScalar(sat(k*5));s.material.rotation=i+k;
  },1,143));
}
register('mandy',2.12,.92,{
  mdS1(c){stagePlay(c,'md:touch');glow(cfHand(c),'#baf494',1,.4);},
  mdS2(c){stagePlay(c,'md:field');const p=point(c);for(let j=0;j<3;j++)cue(c,j*.126,()=>hoop(p,'#93ffb8',.4+.27*j,.52));},
  mdUlt(c){
    const p=point(c,0);stagePlay(c,'md:summer');cfSky('#124538',3,.75);cfFocus(p.x*.63,.18,-1.61,1.66);
    for(const d of [-1,1])trellis(c,p,d);
    cue(c,1.31,()=>team((b,i)=>{
      const a=at(p,0,3.28);const mid=at(b,0,1.15);
      cue(c,i*.083,()=>{
        arc(a,mid,'#c5ff95',.41,.022,.8);
        sprite(rose(),a,.66,1.33,(k,s)=>{s.position.lerpVectors(a,mid,sat(k*2));s.material.rotation=k*4.18;});
        cue(c,.65,()=>{scatter(rose(),b,5,.33,.84,1.35);cfFlash(b,'#8dfcae',1.66);});
      });
    }));
  }
},(c,t,o,h,a,b)=>{
  path([a,at(a.clone().lerp(b,.5),0,.56),b],'#6effaf',.052,.52);
  sprite(rose(),b,.72,.65,(k,s)=>s.material.rotation=k*4);
  cue(c,.27,()=>pulse(b,'#ec4759',h));
});
})();

;
'use strict';
// 道具共用 256px 畫布，座標以中心為原點。
const StageProps=(()=>{
  const {tau,at,texture,sprite,scatter,cue}=Choreo;
  // 秒、抬頭角度、重心起伏、衣襬幅度、手臂自由度。抱物或合掌時雙手跟隨上身。
  const idle={
    balloon:[3.1,.044,.054,.032,.13], arthur:[5.7,.012,0,.008,0],
    limobai:[3.8,.013,.002,.032,.12], mibai:[2.4,.041,.017,.042,.57],
    lolita:[4.2,.054,.003,.019,0], samik:[2.9,.034,.006,.02,.18],
    mick:[3.2,.023,.003,.028,.44], melanie:[5.2,.015,.034,.028,0],
    sarah:[2.2,.025,.011,.043,.36], horace:[4.6,.01,.002,.014,0],
    duming:[4.7,.02,.006,.032,.08], hollow:[4,.022,.003,.023,0],
    fanny:[2.6,.044,.014,.039,.33], belle:[3.2,.028,.004,.025,.12],
    haina:[5,.026,.019,.03,.15], moss:[3.6,.021,.004,.026,.09],
    jasmine:[2.1,.016,.005,.027,.39]
  };
  T3.hooks.push(()=>{
    for(const {key,anim,rig} of T3.actors.values()){
      const pose=idle[key];
      if(!pose||!rig||!anim||anim.act||anim.dead||anim.poseK)continue;
      const [period,nod,lift,sway,free]=pose,t=(anim.t+anim.seed)*tau/period;
      const b=rig.bones;
      b.head.rotation.z=b.head.userData.rest+nod*Math.sin(t-.6);
      b.skirt.rotation.z=b.skirt.userData.rest+sway*Math.sin(t-.94);
      for(const joint of [b.armUL,b.armUR,b.armLL,b.armLR]){
        joint.rotation.z=joint.userData.rest+.042*free*Math.sin(t+.3);
      }
      rig.mesh.position.y=lift*(1+Math.sin(t));
    }
  });
  function motif(id,...layers){
    return ()=>texture(id,g=>{
      for(const [color,svg,width] of layers){
        const p=new Path2D(svg);
        if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke(p);}
        else{g.fillStyle=color;g.fill(p,'evenodd');}
      }
    });
  }
  function travel(tex,a,b,size,life,h=0,turn=0){
    return sprite(tex(),a,size,life,(k,m)=>{
      m.position.lerpVectors(a,b,k);m.position.y+=4*h*k*(1-k);
      m.material.rotation=k*turn;
    });
  }
  function spin(tex,p,size,life,turn=tau,order=5500){
    return sprite(tex(),p,size,life,(k,m)=>{m.material.rotation=k*turn;},1,order);
  }
  function burst(tex,p,n=8,size=.35){scatter(tex(),p,n,size,.76);}
  function rain(c,tex,p,n,span,size,life){
    for(let i=0;i<n;i++)cue(c,span*i/n,()=>{
      const q=at(p,rnd2(-2,2),-1,rnd2(-.3,.6));
      travel(tex,at(q,.84,4),q,size,life,0,rnd2(-5,5));
    });
  }
  return {motif,travel,spin,burst,rain};
})();

;
'use strict';
// 萬有逆引專用骨架。直接在原圖的 UV 上分出前臂，不改動立繪或其他造型的骨架。
const StoneGesture=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x));
 function smooth(x){x=clamp(x);return x*x*(3-2*x);}
 const paths={
  R:'M213 180H398V339L347 353Q363 369 382 389Q414 382 436 427L424 446L385 446Q373 458 358 439L334 425L308 392L297 410H213Z',
  L:'M752 559L790 530L813 543L1020 611V732H871L777 606Z'
 };
 const masks={};
 function mask(side){
  if(masks[side])return masks[side];
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=1536;
  const g=sheet.getContext('2d'),body=side==='body';
  g.fillStyle=body?'white':'black';g.fillRect(0,0,1024,1536);
  g.fillStyle=body?'black':'white';
  for(const key of body?['L','R']:[side])g.fill(new Path2D(paths[key]));
  return masks[side]=new THREE.CanvasTexture(sheet);
 }
 function bind(r){
  const body=r.meshes[0],b=r.bones,sk=body.skeleton;
  const origin=b.root.userData.w,px=(x,y)=>new THREE.Vector3((x-r.points.hipC.x)/1536,origin.y+(r.points.hipC.y-y)/1536,0);
  const inv=v=>new THREE.Matrix4().makeTranslation(-v.x,-v.y,0);
  const index=name=>sk.bones.indexOf(b[name]);
  const fingers=[];
  // 露出手臂之後才看得到的袖口內側，放在衣服後面。
  const lining=cfTex('psiSleeve',1024,1536,g=>{
   g.fillStyle='#680e18';g.fill(new Path2D('M302 436Q329 353 387 364L441 502L351 514Z'));
   g.fillStyle='#674e4c';g.fill(new Path2D('M334 425L384 386L445 406L423 477L348 470Z'));
   g.fillStyle='#ac715d';g.beginPath();g.ellipse(402,420,36,30,.1,0,Math.PI*2);g.fill();
   g.beginPath();g.ellipse(775,548,24,20,-.48,0,Math.PI*2);g.fill();
  });
  function layer(map,alpha,order,bounds,weights){
   const [x0,y0,x1,y1,step]=bounds;
   const geo=new THREE.PlaneGeometry(1,1,Math.ceil((x1-x0)/step),Math.ceil((y1-y0)/step));
   const {uv,position}=geo.attributes,ids=[],mix=[];
   for(let i=0;i<uv.count;i++){
    const x=x0+(x1-x0)*uv.getX(i),y=y1-(y1-y0)*uv.getY(i),v=px(x,y);
    uv.setXY(i,x/1024,1-y/1536);position.setXYZ(i,v.x,v.y,0);
    const [first,second,w=0]=weights(x,y);
    ids.push(first,second??first,0,0);mix.push(1-w,w,0,0);
   }
   geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));
   geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(mix,4));
   const mat=rigMaterial(map,r.uni);mat.alphaMap=alpha;
   const m=new THREE.SkinnedMesh(geo,mat);
   m.bind(sk,new THREE.Matrix4());m.frustumCulled=false;
   m.userData.layer=order;m.renderOrder=body.renderOrder+order;
   r.mesh.add(m);r.meshes.push(m);
  }
  // 肘、腕以袖口和掌根為支點，朝向鏡頭的手額外設三組指節。
  function joint(bone,pos){
   bone.userData.w=pos;bone.position.copy(pos).sub(bone.parent.userData.w);
   bone.userData.restPos=bone.position.clone();
   sk.boneInverses[sk.bones.indexOf(bone)]=inv(pos);
  }
  joint(b.armLR,px(392,418));joint(b.handR,px(308,335));
  joint(b.armLL,px(771,547));joint(b.handL,px(879,630));
  for(const [x,y] of [[310,272],[338,308],[268,339]]){
   const finger=new THREE.Bone();b.handR.add(finger);
   const pos=px(x,y);finger.position.copy(pos).sub(b.handR.userData.w);
   fingers.push(finger);
  }
  // 新骨架沿用身體綁定矩陣。另建骨矩陣緩衝區以容納指節。
  const extra=new THREE.Skeleton([...sk.bones,...fingers],[...sk.boneInverses,...fingers.map(f=>inv(b.handR.userData.w.clone().add(f.position)))]);
  const firstFinger=sk.bones.length;
  const {uv,skinIndex,skinWeight}=body.geometry.attributes;
  for(let i=0;i<uv.count;i++){
   const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
   // 屈膝那側的鞋跟和另一側的褲腳很靠近。沿兩腿間的空隙分配權重，
   // 膝蓋以上平滑混合，同一隻鞋的所有頂點則完全跟著小腿。
   if(y>646&&x>Math.max(326,450-(y-680)*.206)){
    const cut=626-100*smooth((y-951)/75);
    const span=6+58*(1-smooth((y-800)/115));
    const left=smooth(.5+(x-cut)/span),kneeL=smooth((y-742)/188),kneeR=smooth((y-928)/150);
    skinIndex.setXYZW(i,index('legUL'),index('legLL'),index('legUR'),index('legLR'));
    skinWeight.setXYZW(i,left*(1-kneeL),left*kneeL,(1-left)*(1-kneeR),(1-left)*kneeR);
   }else if(x<455&&y>408&&y>535-(340-x)*.35&&x<460-Math.max(0,y-755)*.23){
    const weight=smooth((y-420)/570);
    skinIndex.setXYZW(i,index('chest'),index('skirt'),0,0);
    skinWeight.setXYZW(i,1-weight,weight,0,0);
   }else{
    for(let j=0;j<4;j++){
     const k=i*4+j,n=sk.bones[skinIndex.array[k]].name;
     if(n.startsWith('hand')||n.startsWith('armL'))skinIndex.array[k]=index('armU'+n.slice(-1));
    }
   }
  }
  skinIndex.needsUpdate=skinWeight.needsUpdate=true;
  body.material.alphaMap=mask('body');body.material.needsUpdate=true;
  layer(lining,null,-1,[298,332,810,585,18],x=>[index(x>620?'armUL':'armUR')]);
  layer(body.material.map,mask('L'),1,[739,506,1024,738,7],x=>{
   if(x<806)return [index('armUL'),index('armLL'),smooth((x-756)/50)];
   return [index('armLL'),index('handL'),smooth((x-858)/49)];
  });
  layer(body.material.map,mask('R'),2,[200,174,450,469,4],(x,y)=>{
   if(x>298&&y<277)return [index('handR'),firstFinger,smooth((277-y)/38)];
   if(x>328&&y<333)return [index('handR'),firstFinger+1,smooth((x-328)/34)];
   if(x<290&&y>336)return [index('handR'),firstFinger+2,smooth((y-336)/32)];
   if(y>367&&x>334)return [index('armUR'),index('armLR'),smooth((410-x)/53)];
   return [index('armLR'),index('handR'),smooth((y<316?1:(367-y)/59)+(320-x)/115)];
  });
  r.meshes[r.meshes.length-1].bind(extra,new THREE.Matrix4());
  return {fingers};
 }

 // 由肩到腕依序發力。skirtK 在這些專用關鍵幀裡記錄指節收合程度。
 const {motion}=Choreo;
 motion('psi:lift',.92,[
  [.15,{head:-.14,spine:.04,armLR:.89,handR:-.21,armLL:-.26,handL:-.19,skirtK:.79}],
  [.34,{y:.11,head:-.05,armUR:-.12,armLR:.07,handR:.38,armLL:.17,legLL:.14,glow:.52}],
  [.54,{y:.21,head:.07,armUR:-.16,armLR:-.26,handR:-.22,armUL:.1,armLL:.61,handL:.26,legLL:.25,legUR:-.08,glow:.78}],
  [.79,{y:.17,head:.05,armLR:.22,handR:-.19,armLL:.36,legLL:.17,skirtK:.44}]
 ]);
 motion('psi:grip',.88,[
  [.18,{x:-.05,y:.09,head:-.07,spine:.09,armUR:-.14,armLR:-.14,handR:-.19,armLL:.14,legLL:.21}],
  [.41,{x:-.04,y:.13,head:.05,spine:.065,armLR:.1,handR:.36,armUL:.13,armLL:.74,handL:.16,glow:.46}],
  [.57,{x:.055,y:.14,spine:-.068,armLR:.42,handR:.23,armUL:.14,armLL:.61,handL:-.29,skirtK:.49,legUR:.09}],
  [.72,{x:.091,y:.076,head:-.1,spine:-.1,armLR:1.04,handR:-.34,armLL:.06,handL:-.47,skirtK:1,glow:.92}],
  [.88,{x:.054,y:.081,armLR:.75,armLL:-.15,skirtK:.71}]
 ]);
 motion('psi:store',.83,[
  [.24,{head:-.09,armLR:.47,handR:.28,armLL:.22,skirtK:.18,y:.12}],
  [.48,{head:.06,armUR:-.1,armLR:-.13,handR:.31,armLL:.65,legLL:.24,y:.19}],
  [.63,{head:-.16,armUR:-.05,armLR:-.06,handR:-.32,armLL:.42,skirtK:1,y:.16,glow:.93}],
  [.84,{armLR:.58,handR:-.24,armLL:.14,skirtK:.91,y:.11}]
 ]);
 motion('psi:invert',3.72,[
  [.075,{y:.065,head:-.12,armLR:.93,handR:.19,armLL:-.23,skirtK:.68,spine:.045}],
  [.165,{x:.015,y:.187,armLR:.17,handR:.36,armLL:.15,handL:-.15,head:.083,legUR:-.077,legLL:.23}],
  [.225,{x:.036,y:.275,armUR:-.14,armLR:-.18,handR:-.11,armLL:.26,head:.04,legLL:.29,legUR:-.11,glow:.6}],
  [.268,{x:.081,y:.31,head:-.085,spine:-.07,armLR:.28,handR:-.41,armUL:.16,armLL:.81,handL:.26,legLL:.28,skirtK:.83,glow:1}],
  [.414,{x:.18,y:.41,head:.09,spine:.073,armLR:.94,handR:-.25,armUL:.18,armLL:1.04,handL:.13,legLL:.17,legLR:-.13}],
  [.57,{x:.236,y:.47,head:.034,armLR:-.13,handR:.23,armUL:.11,armLL:.97,handL:.38,legLL:.33,legUR:-.1,glow:.6}],
  [.681,{x:.23,y:.49,head:.072,armUR:-.09,armLR:-.23,handR:-.17,armUL:.17,armLL:1.19,handL:-.13,legLL:.34,skirtK:.55,glow:.84}],
  [.749,{x:.3,y:.13,head:-.14,spine:-.13,armUR:.13,armLR:1.13,handR:-.44,armLL:-.31,handL:-.31,skirtK:1,legLL:.06,glow:1}],
  [.81,{x:.26,y:.065,head:-.13,spine:-.08,armLR:1.27,armLL:-.31,handL:.18,skirtK:.92,legUR:.09}],
  [.928,{x:.1,y:.15,head:.01,armLR:.49,handR:.09,armLL:.12,legLL:.25,skirtK:.42}]
 ]);
 motion('psi:pluck',.51,[
  [.25,{head:.05,armLR:.09,handR:.27,armLL:.34,y:.135,legLL:.17}],
  [.47,{head:-.09,spine:-.052,armLR:.73,handR:-.36,armLL:.17,skirtK:.97,x:.055,y:.11,glow:.76}],
  [.75,{armLR:.99,handR:-.22,armLL:-.11,y:.073,skirtK:.68}]
 ]);
 motion('psi:sweep',.5,[
  [.21,{armLR:.65,armLL:-.25,handL:-.34,head:-.058,y:.079}],
  [.5,{armUL:.13,armLL:.74,handL:.42,armLR:.16,handR:.26,spine:.065,head:.07,y:.16,legLL:.17,glow:.81}],
  [.76,{armLL:.62,handL:-.23,armLR:.35,skirtK:.54,y:.145}]
 ]);
 motion('psi:drop',.52,[
  [.24,{armLR:-.17,armLL:.86,head:.083,y:.185,legLL:.23}],
  [.49,{armLR:1.03,armLL:-.22,handR:-.24,handL:-.3,spine:-.068,head:-.14,skirtK:.96,y:.05,glow:.94}],
  [.76,{armLR:1.12,armLL:-.13,head:-.078,skirtK:.89,y:.073}]
 ]);
 // 連續的關節速度。只有轉向才停止，指尖、袖口與膝蓋延後跟上肩膀。
 function sample(act,n){
  const {keys,dur}=act.def;
  const lag=n==='skirtK'?.053:n.startsWith('hand')?.041:n.startsWith('armL')?.022:n.startsWith('leg')?.034:0;
  const t=clamp((act.t-lag)/(dur-lag));
  let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
  const v=j=>keys[j][1][n]??0;
  const slope=j=>(v(j+1)-v(j))/(keys[j+1][0]-keys[j][0]);
  function tangent(j){
   if(!j||j===keys.length-1)return 0;
   const a=slope(j-1),b=slope(j);
   return a*b<=0?0:2*a*b/(a+b);
  }
  const len=keys[i+1][0]-keys[i][0],u=(t-keys[i][0])/len;
  return v(i)+(v(i+1)-v(i))*smooth(u)+len*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1));
 }
 function pose(a){
  const {anim,rig:r}=a;
  if(!anim||!r)return;
  const control=r.psi||(r.psi=bind(r)),b=r.bones;
  const {act}=anim,t=anim.t+anim.seed;
  const casting=act&&act.kind.startsWith('psi:');
  if(control.mote)control.mote.visible=!act&&!anim.dead;
  if(anim.dead||(act&&!casting)){
   control.fingers.forEach(f=>f.rotation.z=0);
   return;
  }
  const sw=Math.sin(1.8*t),lag=Math.sin(1.8*t-.84),u=(t%6.4)/6.4;
  // 懸浮時手心托起碎晶，略停後翻掌放下。另一手和雙腿延遲回擺。
  const toss=smooth((u-.22)/.15)*(1-smooth((u-.51)/.17));
  const flick=Math.exp(-(((u-.51)/.056)**2));
  const idle={
   spine:.037*lag-.03*toss,head:.046*sw-.105*toss+.081*flick,
   armUR:.055*lag,armLR:.81+.16*sw-.99*toss,handR:-.2+.24*lag+.47*toss-.55*flick,
   armUL:.065*Math.cos(t*1.8),armLL:.18+.23*lag+.27*toss,handL:.2*Math.sin(t*1.8-1.3),
   legLL:.12+.15*lag,legUL:.043*sw,legUR:-.046*lag,legLR:.081*sw,
   x:.035*Math.cos(t*1.35),y:.108+.047*sw+.052*toss,skirtK:.56-.49*toss+.76*flick
  };
  const w=casting?smooth(act.t/.093)*smooth((act.def.dur-act.t)/.143):0;
  const value=n=>casting?idle[n]*(1-w)+sample(act,n)*w:idle[n];
  for(const n of Object.keys(idle))if(b[n])b[n].rotation.z=b[n].userData.rest+value(n);
  r.mesh.position.set(value('x'),value('y'),0);
  if(act?.kind==='psi:invert'){
   const s=act.t,arc=smooth((s-.87)/.71)-smooth((s-2.47)/.46);
   const recoil=Math.exp(-(((s-2.86)/.122)**2));
   r.mesh.position.x+=.49*arc;
   r.mesh.position.y+=.17*arc;
   b.legUR.rotation.z+=.18*arc;
   b.legLL.rotation.z+=.23*arc;
   b.head.rotation.z-=.086*recoil;
   b.armUL.rotation.z+=.16*arc-.11*recoil;
  }
  const c=clamp(value('skirtK'));
  control.fingers[0].rotation.z=-.39*c;
  control.fingers[1].rotation.z=.31*c;
  control.fingers[2].rotation.z=.37*c;
  if(!casting){
   if(!control.mote){
    const crystal=new THREE.Group();
    const tex=cfTex('psiSatellite',128,128,g=>{
     g.translate(64,64);g.shadowColor='#40ffd3';g.shadowBlur=18;
     g.fillStyle='#60ffc6';g.fill(new Path2D('M0 -50L27 0L0 50L-27 0Z'));
     g.fillStyle='#035f61';g.fill(new Path2D('M0 -47L0 1L24 0ZM0 47L0 1L-24 0Z'));
     g.lineWidth=2;g.strokeStyle='#fff1aa';g.stroke(new Path2D('M0 -50L27 0L0 50L-27 0Z'));
    });
    for(let j=0;j<3;j++){
     const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthWrite:false,transparent:true,fog:false}));
     m.renderOrder=4100;crystal.add(m);
    }
    control.mote=crystal;r.mesh.add(crystal);
   }
   const m=control.mote;
   b.handR.updateWorldMatrix(true,false);
   r.mesh.worldToLocal(b.handR.getWorldPosition(m.position));
   m.position.x-=.081+.026*sw;
   m.position.y+=.054+.071*toss+.069*flick;
   m.children.forEach((s,i)=>{
    const angle=t*3.7+i*Math.PI;
    s.position.set(i?.054*Math.cos(angle):0,i?.021*Math.sin(angle):0,.025);
    s.scale.setScalar(i?.026:.071+.014*toss);s.material.rotation=.18*lag+i*angle;
   });
  }
  b.skirt.rotation.z=lag*.096+.052*Math.sin(t*3.6-.86)+.23*value('x')-.13*value('spine');
 }
 return {pose};
})();

;
'use strict';
// 萬有逆引。時間皆為一倍速秒數，僅修改渲染層。
const StoneInversion=(()=>{
const {tau,sat,point,at,team,cue,sprite,mesh,beam,arc}=Choreo;
const {motif}=StageProps;
const mint='#54ffc2',gold='#ffcb66';
const ease=x=>{const u=sat(x);return u*u*(3-2*u);};
// file:// 也可載入城市貼圖，只有這套造型上場才會下載。
let loadingCity=false,city;
function preloadCity(){
 if(loadingCity)return;
 loadingCity=true;
 loadCounterArt();
 const script=document.createElement('script');
 script.src='assets/bg/stone-inversion.js';
 script.onload=()=>new THREE.TextureLoader().load(STONE_INVERSION,map=>{
  map.encoding=THREE.sRGBEncoding;
  city=map;
 });
 document.head.appendChild(script);
}



// 城市與地面共用一個全螢幕材質，沿著風眼扭曲天際線。地面以反向取樣形成倒影。
const screenVertex=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,.999,1.);}
`;
function skyline(){
 const material=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{sky:{value:T3.glowTex},time:{value:0},alpha:{value:0},force:{value:0},aspect:{value:1}},
  vertexShader:screenVertex,
  fragmentShader:`
   uniform sampler2D sky;
   uniform float time,alpha,force,aspect;
   varying vec2 vUv;
   float hash(vec2 v){return fract(sin(dot(v,vec2(41.23,82.71)))*3491.7);}
   void main(){
    vec2 q=vec2((vUv.x-.5)*min(2.15,aspect),vUv.y-.393);
    float d=abs(q.y);
    vec2 st=vec2(.5+.424*q.x,.252+d*1.19);
    if(q.y<0.){
     float f=sin(117.*d+q.x*15.-4.*time)+.62*sin(251.*d-31.*q.x+time*2.);
     st.x+=.012*f+.035*d*hash(floor(q*vec2(23.,342.)));
     st.y+=.026*f;
    }
    vec2 p=(st-vec2(.69,.705))*vec2(2.,1.);
    float r=length(p);
    float twist=(.32+.25*force)*exp(-3.*r)*sin(time*1.4-r*6.);
    st+=vec2(-p.y*.5,p.x)*twist;
    vec3 col=texture2D(sky,clamp(st,.002,.998)).rgb;
    col*=.8+.16*force;
    if(q.y<0.){
     float rip=length(vec2(q.x-.18,q.y*3.8));
     float b=sin(rip*28.-time*3.+sin(q.x*23.));
     col=col*vec3(.28,.46,.59)+vec3(.01,.052,.094);
     col+=vec3(.09,.65,.49)*pow(.5+.5*b,9.)*.52*exp(-1.2*rip);
    }
    col+=vec3(.06,.42,.34)*exp(-18.*d);
    col*=1.-.62*smoothstep(.23,.78,length(vUv-.5));
    gl_FragColor=vec4(col,alpha);
   }`
 });
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 m.renderOrder=10;m.frustumCulled=false;return m;
}

// 用同一個引力透鏡畫指尖小核心、夾擊點和大招的黑洞。盤面與光子環分開著色。
function lens(p,r,life,tilt,order=180){
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{time:{value:0},fade:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 vUv;
   uniform float time,fade;
   void main(){
    vec2 p=(vUv-.5)*vec2(7.,4.);
    float r=length(p),a=atan(p.y,p.x);
    float rim=abs(r-.79);
    float side=sin(a*3.+time*7.+sin(a*7.-time*8.));
    float halo=exp(-4.5*rim)*(.73+.24*side)+1.2*exp(-56.*rim);
    float mask=smoothstep(.73,.8,r);
    vec2 v=vec2(p.x,(p.y-.16*exp(-2.*p.x*p.x))*4.5);
    float d=length(v),phi=atan(v.y,v.x);
    float swirl=phi*4.-d*13.+time*11.;
    float noise=sin(swirl+sin(swirl*2.25+d*19.))*.5+.5;
    float bands=.5+.5*sin(d*59.+sin(phi*5.-time*9.)+noise*3.);
    float disc=exp(-abs(d-1.27)*1.38)*(.24+noise*.72+pow(bands,4.)*.84);
    float beam=exp(-abs(p.y)*29.)*smoothstep(.75,1.1,r)*(1.-smoothstep(1.,3.4,r));
    float corona=exp(-abs(r-.83-.055*side)*18.)*mask;
    disc+=.47*exp(-abs(r-.96)*7.)*pow(.5+.5*sin(107.*r+a*4.-time*7.+side),3.);
    vec3 c=vec3(.003,.008,.035)+vec3(.045,1.,.72)*(halo+corona*.43);
    c+=vec3(1.,.73,.23)*(disc*.84+.94*beam)*mask;
    c+=vec3(.88,1.,.94)*(exp(-rim*87.)+max(0.,disc-.62)*1.6)*mask;
    float alpha=max(1.-mask,halo*1.8+corona+disc+beam);
    gl_FragColor=vec4(c,fade*min(1.,alpha)*(1.-smoothstep(1.61,2.,abs(p.y))));
   }`
 });
 const m=new THREE.Mesh(new THREE.PlaneGeometry(7,4),mat);
 m.position.copy(p);m.rotation.z=tilt;
 cfFx(m,life,k=>{
  const open=1-(1-sat(k*3.6))**3,collapse=ease((k-.79)/.21);
  m.scale.setScalar(r*open*(1-collapse));
  m.rotation.z=tilt-.21*k+.25*collapse;
  mat.uniforms.time.value=k*life;
  mat.uniforms.fade.value=sat(k*9)*sat((1-k)*12);
 },order);
 return m;
}

// 高亮的十字星與細長衍射光，分別用於抓取瞬間和地面衝擊。
function flare(p,r,life,angle=0){
 const tex=cfTex('psiFlare',1024,256,(g,w,h)=>{
  g.translate(w/2,h/2);
  for(const [rot,len,width,c] of [[0,510,19,'#10ffbb'],[0,454,3,'#fff2a9'],[1.47,122,3,'#fffadc'],[-.72,85,1,'#98ffe0'],[.56,84,1,'#ffbc55']]){
   g.save();g.rotate(rot);g.scale(len,width);
   const light=g.createRadialGradient(0,0,0,0,0,1);
   light.addColorStop(0,'white');light.addColorStop(.14,c);light.addColorStop(1,'transparent');
   g.fillStyle=light;g.fillRect(-1,-1,2,2);g.restore();
  }
 });
 sprite(tex,p,r,life,(k,m)=>{
  m.material.rotation=angle;const s=1-(1-k)**5;
  m.scale.set(r*(.33+s)*4,r*(1-k*.63),1);
  m.material.opacity=sat(k*12)*(1-k*k);
 },4,6100).material.blending=THREE.AdditiveBlending;
}
function fragments(p,size,life,inward=false){
 const n=T3.mobile?46:98,geo=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(n*9),3),colors=[];
 for(let i=0;i<n;i++){
  const c=i%4?new THREE.Color(mint):new THREE.Color(gold);
  colors.push(c.r,c.g,c.b,.94,1,.86,c.r*.2,c.g*.3,c.b*.32);
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const m=mesh(geo,'white',life,(k,o)=>{
  o.position.copy(p);
  for(let i=0;i<n;i++){
   const u=sat((k-i%9*.017)*1.2),f=inward?1-u*u:1-(1-u)**3;
   const a=i*2.4+(inward?u*1.8:.12*f),x=Math.cos(a),y=Math.sin(a);
   const d=size*(.29+i*31%67/92)*f,w=.006+size*.002*(i%3),z=Math.sin(i*35)*d*.66;
   const l=size*(i%5?.08:.25)*Math.sin(Math.PI*u);
   pos.setXYZ(i*3,x*d-y*w,y*d+x*w,z);
   pos.setXYZ(i*3+1,x*d+y*w,y*d-x*w,z);
   pos.setXYZ(i*3+2,x*(d+l),y*(d+l),z);
  }
  pos.needsUpdate=true;
 },5130);
 m.frustumCulled=false;m.material.vertexColors=true;m.material.blending=THREE.AdditiveBlending;
}

// 收束的弧形衝擊面，外緣亮、中心半透明。弧上分叉的電流隨位移拖出殘影。
function pressure(p,angle,r,life,closing,order=5220){
 const tex=cfTex('psiCrescent',512,512,g=>{
  g.translate(256,256);
  for(let i=0;i<54;i++){
   const t=i/54,a=.61+.62*Math.sin(i*3.61)**2,d=218-84*t*t;
   g.beginPath();g.arc(0,0,d,-a+i%5*.086,a-i%4*.07);
   g.lineWidth=i===0?5:i%4?1:9;
   g.strokeStyle=i===0?'#ffffff':i%7?'#21ffbc':'#ffe882';
   g.globalAlpha=i===0?1:(1-t)**2*(i%4?.87:.25);g.shadowColor='#00ffbb';g.shadowBlur=i===0?19:5;g.stroke();
  }
  g.globalAlpha=.66;g.lineWidth=1.5;g.strokeStyle='white';
  for(let i=0;i<8;i++){
   g.rotate(.23);g.beginPath();g.moveTo(145,-141);
   for(let j=1;j<10;j++)g.lineTo(145-5*j+9*Math.sin(i+j*11),-141+5*j+12*Math.sin(i*j*7));
   g.stroke();
  }
 });
 sprite(tex,p,r,life,(k,m)=>{
  const d=closing?1-k**2:1-(1-k)**4;
  m.scale.setScalar(r*(.26+2.18*d));
  m.material.rotation=angle+(closing?1-d:d)*.32;
  m.material.opacity=.78*sat(k*8)*sat((1-k)*7);
 },1,order).material.blending=THREE.AdditiveBlending;
}
// 落雷從地表分叉向上，保留中心的金白亮線。
function bolt(p,h,life){
 const tex=cfTex('psiBolt',384,1024,(g,w,height)=>{
  g.translate(w/2,height);g.lineJoin='round';
  for(let i=0;i<12;i++){
   const branch=new Path2D(),dir=i%2?1:-1;
   branch.moveTo(0,0);
   for(let j=1;j<=48;j++){
    const f=j/48;
    const n=(Math.sin(j*.63)+.52*Math.cos(j*1.6)+.41*Math.sin(j*3.57))*19;
    const split=i?dir*Math.max(0,f-(i%6)*.11)*(120+Math.cos(i*34)*110)+Math.sin(j*2.51+i)*11:0;
    branch.lineTo((n+split)*Math.min(1,f*7),-height*f);
   }
   for(const [c,width,blur] of [[i%3?mint:gold,i?3:14,21],['#fffce5',i?1:4,5]]){
    g.strokeStyle=c;g.shadowColor=c;g.shadowBlur=blur;g.lineWidth=width;g.stroke(branch);
   }
  }
 });
 sprite(tex,at(p,0,h/2),h,life,(k,m)=>{
  m.scale.set(h*.42*(1-.55*k),h,1);
  m.material.opacity=(1-k)**2*(.8+.2*Math.cos(k*19));
 },.42,5350).material.blending=THREE.AdditiveBlending;
}
function shield(p,life){
 const m=mesh(new THREE.SphereGeometry(1,48,28),mint,life,(k,o)=>{
  const u=1-(1-sat(k*2.9))**3;o.position.copy(p);
  o.scale.set(1.31*u,1.57*u,1.22*u);
  o.material.opacity*=.78;
 },4080);
 m.material.side=THREE.FrontSide;m.material.blending=THREE.AdditiveBlending;
 m.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 nv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnv=normalMatrix*normal;');
  s.fragmentShader='varying vec3 nv;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`
   vec3 n=normalize(nv);
   float rim=pow(1.-abs(n.z),2.5);
   float wave=pow(.5+.5*sin(39.*n.y+6.*n.x),12.);
   gl_FragColor.rgb+=vec3(.84,.38,.14)*wave;
   gl_FragColor.a*=.048+rim*2.42+wave*.14;`);
 };
}
function camera(c,p,center,life){
 const a=actorOf(c),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const target=p.clone(),eye=p.clone(),look=p.clone();
 // 視線隨手勢越過隊列，再沿重力井下墜。相機的軌道和注視點分開求值。
 cfFx(new THREE.Group(),life,k=>{
  if(reduce||T3.mode!=='battle'||actorOf(c)!==a)return;
  const cam=T3.cam,t=k*life,e=(start,d)=>ease((t-start)/d);
  const push=e(0,.86),flight=e(.87,.94),orbit=e(1.42,1.22),drop=e(2.51,.36),back=e(2.85,.62);
  const hand=cfHand(c,'R');
  target.copy(p);target.y+=.67;
  if(hand)target.lerp(hand,.38*push);
  target.lerp(at(center,0,1.84+.69*orbit-1.72*drop),flight);
  const angle=-.29+.46*push+.21*flight-.78*orbit+.42*drop;
  const dist=4.36-1.88*push+5.99*flight-2.33*orbit+1.37*drop+3.6*back+Math.max(0,1.38-cam.aspect)*2.2;
  eye.copy(target);eye.x+=Math.sin(angle)*dist;eye.z+=Math.cos(angle)*dist;
  eye.y+=.47-.82*push+1.42*flight+1.61*orbit-1.8*drop+back;
  const weight=e(0,.46)*(1-e(2.89,.58));
  cam.position.lerp(eye,weight);cam.lookAt(look.copy(T3.camLook).lerp(target,weight));
  cam.rotateZ((.054-.14*push+.21*flight-.32*orbit+.2*drop)*weight);
  cam.updateMatrixWorld();
 });
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,vertexShader:screenVertex,uniforms:{t:{value:0}},
  fragmentShader:`varying vec2 vUv;uniform float t;
   void main(){
    vec2 p=vUv-.5;
    float a=atan(p.y,p.x),d=length(p);
    float lines=pow(.5+.5*sin(a*172.+sin(71.*a)*6.+t*9.),10.);
    float fade=smoothstep(0.,.24,t)*(1.-smoothstep(2.95,3.46,t));
    float border=smoothstep(.5-.061*fade,.502-.061*fade,abs(p.y));
    float pressure=smoothstep(2.26,2.72,t)*(1.-smoothstep(2.72,2.86,t));
    float impact=exp(-abs(t-2.84)*10.);
    float speed=lines*smoothstep(.19,.66,d)*(.16+impact);
    vec3 color=mix(vec3(.002,.005,.02),vec3(.25,1.,.72),min(1.,speed+impact));
    gl_FragColor=vec4(color*(1.-border),max(border,fade*(.62*smoothstep(.23,.75,d)+pressure*.39+impact*.23+speed)));
   }`
 });
 const bars=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 bars.frustumCulled=false;
 cfFx(bars,life,k=>mat.uniforms.t.value=k*life,150000);
}
function field(a,on,active,dt){
 if(!a.panorama&&!on)return;
 if(!a.panorama){a.panorama=skyline();a.extra.add(a.panorama);}
 const m=a.panorama,u=m.material.uniforms;
 if(city)u.sky.value=city;
 u.force.value=active?.32:1;u.aspect.value=T3.cam.aspect;
 u.time.value+=dt*(active?.56:timeScale());
 u.alpha.value+=((on&&city?(active?.96:1):0)-u.alpha.value)*sat(dt*timeScale()*8);
 m.visible=u.alpha.value>.01;
 if(!on||!vfxOn())return;
 a.stDust=(a.stDust||0)+dt;
 if(a.stDust>.12){
  a.stDust=0;
  const start=new THREE.Vector3(rnd2(-6.7,6.7),.05,rnd2(-2,1.6));
  sprite(T3.glowTex,start,.14,1.95,(k,s)=>{
   s.position.y+=k*k*3.6;s.position.x+=Math.sin(3*k)*.59;
   s.material.color.set(start.x>0?gold:mint);s.scale.set(.067,.29,.1);s.material.rotation=.2-.6*k;
  });
 }
}
const shard=motif('psiShard',['#09283c','M-86 16L-46 -80L40 -99L87 12L-10 98Z'],
 ['#4ab9a1','M-86 16L-46 -80L40 -99L-15 -8Z'],[mint,'M-86 16L-46 -80L40 -99L87 12L-10 98ZM-86 16L-15 -8L40 -99M-15 -8L-10 98',9]);
function rock(life,size,i,move){
 const geo=new THREE.DodecahedronGeometry(1),pos=geo.attributes.position,colors=[];
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
  const scale=.92+.26*Math.sin(6*x+3*y+8*z+i);
  pos.setXYZ(j,scale*x,scale*y,scale*z);
  const light=geo.attributes.normal.getY(j)*.5+.5;
  colors.push(.006+.22*light**6,.014+.48*light**5,.048+.32*light**4);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const m=mesh(geo,'#ffffff',life,(k,o)=>{
  o.scale.set(size,size*(.47+i%4*.19),size*.73);
  o.rotation.set(i*.55+k*3,i+k*4,i*2.2-k*3);
  move(k,o);
  o.children.forEach(edge=>edge.material.opacity=o.material.opacity*.56);
 },4800);
 m.material.vertexColors=true;m.material.side=THREE.FrontSide;
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo,62),new THREE.LineBasicMaterial({color:i%4?mint:gold,transparent:true,opacity:0,depthWrite:false,fog:false}));
 edges.renderOrder=4801;m.add(edges);
}
// Ribbon vertices spiral up from the floor and fold inwards as the hand closes.
function vortex(p,r,h,life,count){
 const n=48;
 for(let i=0;i<count;i++){
  const geo=new THREE.PlaneGeometry(1,1,n,1),pos=geo.attributes.position;
  const band=mesh(geo,i%3?mint:'#d7fff5',life,(k,m)=>{
   m.position.copy(p);
   const open=sat(k*3.6)*(1-sat((k-.78)/.22)**2);
   for(let j=0;j<=n;j++){
    const u=j/n,f=(i%4+u*2.4)/5.4,angle=i*2.4+u*5.1+8*k+6*k*k;
    const radius=r*(.46+.65*f)*open,thickness=r*(i%3?.012:.005)*Math.sin(u*Math.PI);
    const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius*.67;
    const y=h*open*(f+.08*Math.cos(angle*2+k*4))+.06;
    pos.setXYZ(j,x,y+thickness,z);pos.setXYZ(j+n+1,x,y-thickness,z);
   }
   pos.needsUpdate=true;
  },i%3?160:4900,i%3?.51:.68);
  band.material.blending=THREE.AdditiveBlending;band.frustumCulled=false;
 }
}
function uproot(p,r,h,life,n){
 for(let i=0;i<n;i++){
  const a=i*2.4,d=r*(.55+.5*(i*17%23)/23),lift=h*(.27+.72*(i*13%19)/19);
  rock(life,r*(i%5===0?.132:.032+.018*(i%4)),i,(k,m)=>{
   const u=sat((k-.016*(i%8))*2.74),fall=sat((k-.76)/.24)**2;
   const angle=a+4.2*k*k+1.4*k,rad=d*(1-.31*u+.33*fall);
   m.position.set(p.x+Math.cos(angle)*rad,p.y-.14+((1-(1-u)**3)*lift+.13*Math.sin(10*k+i))*(1-fall),p.z+Math.sin(angle)*rad*.62);
  });
 }
}
// Stage rebuilds these transforms every frame. Never change combat positions or statuses.
function suspend(t,life,height,dx){
 const a=actorOf(t);if(!a)return;
 cfFx(new THREE.Group(),life,k=>{
  if(actorOf(t)!==a||a.anim?.dead)return;
  const rise=sat(k*2.5),fall=sat((k-.73)/.27);
  const u=rise*rise*(3-2*rise)*(1-fall**3);
  a.group.position.y+=height*u;
  a.group.position.x+=dx*u;
  if(life>1.5){
   const phase=k*5.1+dx*1.25;
   a.group.position.z+=.68*Math.sin(phase)*u;
   a.group.position.x+=.51*Math.cos(phase)*u;
   a.group.position.y+=.23*Math.sin(phase*1.6)*u;
  }
  if(a.rig){
   a.rig.mesh.rotation.z+=u*(dx*.38+.14*Math.sin(7*k));
   a.rig.uni.uGlowCol.value.set(mint);a.rig.uni.uGlow.value=Math.max(a.rig.uni.uGlow.value,u);
  }
 });
}
function quake(q,r){
 fxRing(q,mint,r,.49);
 for(let i=0;i<6;i++){
  const a=i*tau/6+.14;
  cfCrack(q,at(q,Math.cos(a)*r,0,Math.sin(a)*r*.67),mint,.72,.046);
 }
 cfBurst(q,mint,16,3,.16,{grav:7});
}
// 每輪反擊共享一次鏡頭和一個落點，只有受擊動作和跳字逐敵人處理。
const gestures=['pluck','sweep','drop'];
let counterSheet;
function loadCounterArt(){
 const sc=document.createElement('script');
 sc.src='assets/bg/stone-riposte.js';
 sc.onload=()=>new THREE.TextureLoader().load(STONE_RIPOSTE,tex=>{
  tex.minFilter=THREE.LinearFilter;
  tex.generateMipmaps=false;
  counterSheet=tex;
 });
 document.head.appendChild(sc);
}
// 一棟樓分成數個可獨立斷裂的樓段。窗戶、柱、樓板和天台裝置合併成每段一個網格。
let cube;
function storey(level,count,style){
 if(!cube)cube=new THREE.BoxGeometry(1,1,1).toNonIndexed();
 const {position,normal,uv}=cube.attributes,xyz=[],normals=[],coords=[],tints=[];
 const w=1.04+(style===1?.18:0),d=.9,h=.78;
 function box(x,y,z,sx,sy,sz,tint,glass=false){
  for(let i=0;i<position.count;i++){
   const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
   xyz.push(x+position.getX(i)*sx,y+position.getY(i)*sy,z+position.getZ(i)*sz);
   normals.push(nx,ny,nz);
   if(glass&&!ny){
    const u=uv.getX(i)*(nx?.7:1)+.1*((level*3+style)%7);
    coords.push(u,(level+uv.getY(i))*.5);
   }else coords.push(-1,-1);
   tints.push(...tint);
  }
 }
 const steel=[.075,.15,.22],rim=[.35,.59,.63],light=[.22,1,.74];
 box(0,0,0,w,h,d,steel,true);
 box(0,h*.5,0,w+.042,.042,d+.045,steel);
 for(const s of [-1,1]){
  for(const t of [-1,1])box(s*w/2,0,t*d/2,.044,h,.044,rim);
  box(w/2*s,0,0,.05,h,.073,steel);
  box(-.31*w*s,0,d*.5,.047,h,.042,steel);
  if(style===1)box(w*.5*s,.24,0,.072,.042,d+.08,rim);
  if(style===2)box(0,.2,s*d/2,.104,.4,.09,steel);
 }
 if(level===count-1){
  // 天台女兒牆、機房、航空障礙燈。
  box(0,.41,0,w+.066,.044,d+.07,light);
  box(0,.48,0,w*.82,.14,d*.86,steel);
  box(-.12,.62,-.08,.52,.17,.46,rim);
  for(let j=0;j<4;j++)box(.28,.56,-.32+j*.19,.18,.09,.13,steel);
  for(const s of [-1,1]){
   box(.28*s,.8,-.15,.026,.63,.025,rim);
   box(.28*s,1.12,-.15,.042,.064,.042,[1,.12,.033]);
  }
  if(style!==1){
   box(0,.93,.08,.074,.67,.064,steel);box(0,1.36,.08,.025,.33,.025,rim);
   box(0,1.53,.08,.052,.065,.052,[1,.18,.06]);
  }
 }else if(!level){
  box(0,-.41,0,w+.12,.12,d+.12,steel);
  for(let j=0;j<8;j++){
   const length=.12+.23*(j*7%5)/5;
   box((j%4-1.5)*.29,-.43-length/2,j<4?.34:-.34,.039,length,.045,rim);
  }
 }else if(level%2===0){
  box(0,.335,0,w+.058,.025,d+.061,light);
 }
 const geo=new THREE.BufferGeometry();
 for(const [key,data,n] of [['position',xyz,3],['normal',normals,3],['uv',coords,2],['color',tints,3]])
  geo.setAttribute(key,new THREE.Float32BufferAttribute(data,n));
 return geo;
}
function towerMaterial(style){
 return new THREE.ShaderMaterial({
  uniforms:{facade:{value:counterSheet||T3.glowTex},pulse:{value:0},opacity:{value:1},variant:{value:style}},
  transparent:true,depthWrite:false,vertexColors:true,
  vertexShader:`
   varying vec2 st;varying vec3 paint,n;varying float alt;
   void main(){
    st=uv;paint=color;n=normalize(normalMatrix*normal);
    vec4 world=modelMatrix*vec4(position,1.);alt=world.y;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   uniform sampler2D facade;uniform float pulse,opacity,variant;
   varying vec2 st;varying vec3 paint,n;varying float alt;
   void main(){
    if(alt<0.)discard;
    vec3 col=paint;
    if(st.x>=0.){
     vec3 tex=texture2D(facade,fract(st)).rgb;
     col=mix(tex,tex.bgr,variant*.18);
     col+=vec3(.01,.08,.12)*smoothstep(.6,.96,fract(st.x*.43-st.y*.87));
    }
    col*=.56+.48*max(0.,dot(n,normalize(vec3(-.49,.65,.58))));
    float sweep=exp(-abs(alt-pulse*5.)*5.);
    col+=vec3(.05,1.,.61)*(.16*sweep+.36*pow(1.-abs(n.z),3.));
    gl_FragColor=vec4(col,opacity);
   }`
 });
}
// 先按整棟樓的局部座標取姿勢，碰撞時鎖定各段的位置，接著分別做拋物線運動。
function skyscraper(p,beat,life,side,scale){
 const style=beat===3?(side===1?1:2):beat,count=style===1?6:5;
 const mat=towerMaterial(style),root=new THREE.Object3D(),blocks=[];
 const duration=life+(beat===3?.69:.4),spin=new THREE.Quaternion();
 const lean=new THREE.Euler(0,0,0,'ZXY'),axis=new THREE.Vector3(0,1,0);
 const mid=p.clone(),offset=new THREE.Vector3();
 for(let j=0;j<count;j++){
  const m=new THREE.Mesh(storey(j,count,style),mat);
  m.frustumCulled=false;
  root.add(m);blocks.push(m);
 }
 // 外輪廓有一層念力，沿著樓層帶出光痕。
 const edgeMat=new THREE.LineBasicMaterial({color:mint,transparent:true,depthWrite:false});
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(style===1?1.29:1.11,.78*count,.97)),edgeMat);
 edge.renderOrder=295;root.add(edge);
 cfFx(root,duration,k=>{
  const t=k*duration,f=sat(t/life),after=Math.max(0,t-life);
  const wind=ease(f/.48),fall=sat((f-.47)/.53)**2;
  let x,y,z,roll;
  if(beat===0){
   // 拔地而起，在頂點傾斜，屋頂橫貫敵陣。
   x=1.65-.57*wind-1.15*fall;y=.66+2.07*wind-2.14*fall;
   z=-1.8+.95*fall;roll=.14+.45*wind+.95*fall;
  }else if(beat===1){
   // 橫甩一棟公寓，從遠處旋入鏡頭。
   x=-4.22+4.96*f;y=2.8+.54*Math.sin(f*Math.PI)-2.09*f*f;
   z=-3.6+2.85*f;roll=-.92-.54*wind-.33*fall;
  }else if(beat===2){
   // 屋頂朝下，從高處沿斜線急墜。
   x=1.21-.6*wind-.84*fall;y=4.41-.79*wind-2.5*fall;
   z=-2.15+1.39*f;roll=2.61+.17*wind-.46*fall;
  }else{
   // 最後兩棟從左右對撞，斷面向外翻落。
   x=side*(3.24-1.88*f*f);y=2.48+.26*wind-1.55*fall;
   z=-1.54+side*.27;roll=side*(.28+.53*wind+.55*fall);
  }
  mid.set(p.x+x,p.y+y,p.z+z);
  lean.set(.18+.22*Math.sin(f*4+side),.52+side*f*.69,roll);
  spin.setFromEuler(lean);axis.set(0,1,0).applyQuaternion(spin);
  mat.uniforms.opacity.value=sat(t/.047)*(1-ease((k-.78)/.22));
  mat.uniforms.pulse.value=1-f;
  edge.position.copy(mid);edge.quaternion.copy(spin);edge.scale.setScalar(scale);
  edgeMat.opacity=.9*sat(t/.04)*(1-sat(after/.06));
  for(let j=0;j<count;j++){
   const m=blocks[j],d=j-(count-1)/2;
   const b=Math.max(0,after-.013*Math.abs(d));
   const dir=Math.sin(j*14.6+beat);
   offset.copy(axis).multiplyScalar(d*.78*scale);
   m.position.copy(mid).add(offset);
   m.position.x+=(d*1.96+dir*2.7)*b;
   m.position.y=Math.max(.06,m.position.y+(dir*2.86+1.5)*b-24*b*b);
   m.position.z+=Math.cos(7.2*j)*3.4*b;
   m.scale.setScalar(scale*(1-.45*ease(b/.33)));
   m.quaternion.copy(spin);m.rotateZ(dir*b*5.8);m.rotateX(b*(j-2)*3.5);
   m.renderOrder=206+Math.round(m.position.z*8);
  }
 },196);
}
// 靈壓持續到最後一輪收招，連發中避免反覆切鏡、重疊暗幕。
function pressureField(a,center,life,beat,solo){
 let f=a.psiField;
 if(!f?.screen.parent){
  const u={amount:{value:0},warm:{value:0},time:{value:0},origin:{value:new THREE.Vector2()},aspect:{value:1}};
  const mat=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:false,uniforms:u,vertexShader:screenVertex,
   fragmentShader:`
    varying vec2 vUv;
    uniform vec2 origin;
    uniform float amount,warm,time,aspect;
    void main(){
     vec2 p=(vUv-origin)*vec2(aspect,1.);
     float a=atan(p.y,p.x),d=length(p);
     float r=sin(117.*a+sin(39.*a)*3.+d*1.6);
     float rays=pow(.5+.5*r,14.)*(.42+.58*pow(.5+.5*sin(31.*a+time*8.),3.));
     float mask=smoothstep(.19,1.07,length(vUv-.5)*1.85);
     vec3 tint=mix(vec3(.06,.86,.61),vec3(.98,.55,.09),warm);
     vec3 col=vec3(.008,.016,.069)+tint*(rays*.59*mask+.37*exp(-5.*d));
     gl_FragColor=vec4(col,amount*(.36+.53*mask));
    }`
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  screen.frustumCulled=false;
  f=a.psiField={screen,u,focus:center.clone(),amount:0,elapsed:0};
  // 每輪刷新同一個倒數，讓舞台照常回收網格。
  cfFx(screen,life+.51,()=>{},49);
  const fx=f.fx=T3.fx[T3.fx.length-1];
  fx.step=(k,dt)=>{
   if(T3.mode!=='battle'||!T3.actors.has(a.uid)){screen.visible=false;return;}
   const step=dt*timeScale();
   f.elapsed+=step;
   f.amount=Math.min(1,f.amount+step*7.4);
   const power=f.amount*ease((1-k)*2.26);
   f.focus.lerp(f.goal,sat(step*10));
   const cam=T3.cam,portrait=cam.aspect<1;
  const zoom=power*(portrait?.36:1)*(f.solo?1.95:1.38);
   cam.position.z-=zoom;
   const pan=power*(portrait?.12:.32)*f.focus.x;
   cam.position.x+=pan;
   cam.lookAt(at(T3.camLook,pan,.32*power));
   cam.rotateZ(.027*power*Math.sin(f.elapsed*6.7));
   cam.updateMatrixWorld();
   const ndc=at(f.focus,0,1.43).project(cam);
   u.origin.value.set(.5+.5*ndc.x,.5+.5*ndc.y);
   u.amount.value=power;u.time.value=f.elapsed;u.aspect.value=cam.aspect;
   u.warm.value+=(f.warm-u.warm.value)*sat(step*13);
  };
 }
 f.goal=center;f.solo=solo;f.warm=beat===1?1:0;
 f.fx.t=0;f.fx.life=cfLife(life+.51);
}

// 衝擊掀起的岩片繞敵陣公轉，最後循拋物線落回地面。
function eject(p,r,life,boost){
 const count=T3.mobile?10:boost?23:16;
 for(let i=0;i<count;i++){
  const a=i*2.4,h=(.44+1.34*(i*13%21)/21)*(boost?1.25:1);
  rock(life,.045+.12*(i%7)/7,i,(k,m)=>{
   const f=sat((k-.012*(i%8))*1.11),angle=a+.73*f;
   const d=r*(.21+(.6+.31*Math.sin(i*5))*f);
   m.position.set(p.x+d*Math.cos(angle),.02+4*h*f*(1-f),p.z+d*Math.sin(angle)*.69);
   m.scale.y*=1.72;
  });
 }
}

// 碎玻璃共用一個幾何，按拋射角和重力分散。
function wreckage(p,width,final){
 const n=T3.mobile?44:96,geo=new THREE.BufferGeometry();
 const pos=new THREE.Float32BufferAttribute(new Float32Array(n*9),3),colors=[];
 for(let j=0;j<n;j++){
  const c=j%3===0?[.96,.66,.25]:[.51,1,.96];
  colors.push(...c,...c,.05,.18,.27);
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const shards=mesh(geo,'white',final?.76:.51,k=>{
  for(let j=0;j<n;j++){
   const angle=2.4*j,d=(.2+(.41+j%7*.059)*k)*width*.64;
   const x=p.x+Math.cos(angle)*d,y=.08+Math.max(0,k*(2+j%11-10*k)),z=p.z+Math.sin(angle)*d*.62;
   const a=angle+12*k,w=.016+.009*(j%4);
   pos.setXYZ(j*3,x,y,z);pos.setXYZ(j*3+1,x+w*Math.sin(a),y+w*Math.cos(a),z+w);
   pos.setXYZ(j*3+2,x+w*2*Math.cos(a),y-w*2*Math.sin(a),z);
  }
  pos.needsUpdate=true;
 },4880,.93);
 shards.material.vertexColors=true;shards.frustumCulled=false;
 const dust=cfTex('psiDust',256,256,g=>{
  for(let i=0;i<36;i++){
   const x=128+Math.cos(i*2.4)*i*2,y=128+Math.sin(i*2.4)*i*1.6;
   const s=g.createRadialGradient(x,y,0,x,y,54);
   s.addColorStop(0,'#bdd3e5b0');s.addColorStop(.52,'#58647766');s.addColorStop(1,'#27395300');
   g.fillStyle=s;g.fillRect(0,0,256,256);
  }
 });
 for(let i=-4;i<=4;i++){
  sprite(dust,p,1,final?.8:.49,(k,m)=>{
   m.position.x+=i*width*(.052+.084*k);m.position.y+=.19+k*(.66+.26*Math.sin(i*13));
   m.material.rotation=i+k*.56;m.material.opacity*=.74*(1-k);
   m.scale.setScalar(.61+2.34*k);
  },1,i%2?3900:314);
 }
}
function wave(c,targets,beat,life,boost){
 const a=actorOf(c);if(!a||!targets.length||T3.mode!=='battle')return;
 const center=targets.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).divideScalar(targets.length);
 center.y=0;
 const span=Math.max(...targets.map(p=>Math.abs(p.x-center.x)));
 const width=Math.min(8,Math.max(5.35,span*2+4.23));
 pressureField(a,center,life,beat,targets.length===1);
 for(const dir of beat===3?[-1,1]:[beat===1?-1:1]){
  skyscraper(center,beat,life,dir,Math.min(1.12,.95+span*.074));
 }
 for(let j=0;j<3;j++){
  const start=at(center,beat===1?-5:2.6-j*.53,beat===0?.1:4.65,-1.3);
  stream([start,at(start,0,beat===0?3.7:-1),at(center,-2+j*2,3.41,-1),at(center,j-1,.24)],life+.14,.045,false,188);
 }
 if(beat===0)eject(center,width*.42,life+.14,boost);
 cue(c,life,()=>{
  wreckage(center,width,beat===3);
  quake(center,width*.52);
  flare(at(center,0,.41),width*.35,.29,.03);
  threeShake(beat===3?.56:beat===2?.43:.27);
 });
}
// 同步結算的所有目標先收齊，再於本幀結束前播放一次大範圍演出。
function gather(c,p,life,boost,final=false){
 const a=actorOf(c);if(!a)return 0;
 const key=final?'psiFinal':'psiRound';
 if(!a[key]){
  const beat=final?3:a.psiNext||0;
  const targets=a[key]={beat,points:[]};
  if(!final){
   a.psiNext=(beat+1)%3;
   stagePlay(c,'psi:'+gestures[beat]);
   cue(c,.082,()=>{
    flare(cfHand(c,beat===1?'L':'R'),.89,.26,beat===1?.15:-.34);
    if(beat===2)flare(cfHand(c,'L'),.71,.27,.43);
   });
  }
  const collect=final?fn=>setTimeout(fn,0):queueMicrotask;
  collect(()=>{
   a[key]=null;
   if(actorOf(c)===a)wave(c,targets.points,beat,life,boost);
  });
 }
 a[key].points.push(p.clone());
 return a[key].beat;
}
// 沿三次曲線推進帶狀光刃。切線決定寬度方向，尾端收細，亮邊和暗部採不同顏色。
function stream(points,life,width,warm=false,order=5100){
 const curve=new THREE.CubicBezierCurve3(...points),n=28,geo=new THREE.PlaneGeometry(1,1,n,2);
 const pos=geo.attributes.position,colors=[];
 for(let i=0;i<3;i++)for(let j=0;j<=n;j++){
  if(i===1)colors.push(1,1,.86);
  else if(warm)colors.push(.87,.25,.014);
  else colors.push(.01,.74,.48);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const p=new THREE.Vector3(),t=new THREE.Vector3();
 const band=mesh(geo,'white',life,(k,m)=>{
  const head=1-(1-sat(k/.72))**2,tail=ease((k-.21)/.79);
  for(let j=0;j<=n;j++){
   const u=j/n,q=tail+(head-tail)*u;
   curve.getPoint(q,p);curve.getTangent(q,t);
   const w=width*Math.sin(Math.PI*u)*(.12+u)*Math.min(1,(head-tail)*5);
   for(let i=0;i<3;i++)pos.setXYZ(i*(n+1)+j,p.x+(i-1)*t.y*w,p.y-(i-1)*t.x*w,p.z);
  }
  pos.needsUpdate=true;
 },order,.76);
 band.frustumCulled=false;band.material.vertexColors=true;
 band.material.blending=THREE.AdditiveBlending;
}
// 三方向拉扯只借用每幀重設的模型座標。反擊間隔比末段飄字短，下一輪不繼承上輪位移。
function tug(t,beat,life){
 const a=actorOf(t);if(!a)return;
 const mark=a.psiTug={};
 const duration=life+.19;
 cfFx(new THREE.Group(),duration,progress=>{
  if(actorOf(t)!==a||a.anim?.dead||a.psiTug!==mark)return;
  const k=sat(progress*duration/life);
  const rise=ease(k*2.5),drop=1-ease((k-.68)/.32),w=rise*drop;
  a.group.position.y+=w*[1.14,.56,.73][beat];
  a.group.position.x+=w*[-.33,.47,-.08][beat];
  if(a.rig){
   a.rig.mesh.rotation.z+=w*[.23,-.27,.075][beat];
   a.rig.uni.uFlash.value=Math.min(.17,a.rig.uni.uFlash.value);
   a.rig.uni.uGlowCol.value.set(beat===1?gold:mint);
   a.rig.uni.uGlow.value=Math.max(w,a.rig.uni.uGlow.value);
  }
 });
}
function riposte(c,t,p,times,hurt){
 const life=times[times.length-1]/1000,boost=times.length>1;
 const a=actorOf(t);
 if(a){p.x=a.home.x+a.off.x;p.y-=a.group.position.y-(a.lift||0);}
 const beat=gather(c,p,life,boost);
 const q=at(p,[-.33,.47,-.08][beat],[1.14,.56,.73][beat]);
 const hand=cfHand(c,beat===1?'L':'R');
 tug(t,beat,life);

 if(beat!==2){
  stream([hand,at(hand,1.02,.8),at(q,-1.44,-1),q],.35,.037,beat===1,213);
 }
 times.forEach((ms,i)=>{
  const last=i===times.length-1,aim=last?p:q;
  if(!last)cue(c,(ms-117)/1000,()=>{
   const angle=beat*.93+i*2.16,dx=Math.cos(angle),dy=Math.sin(angle);
   stream([at(q,1.37*dx,1.37*dy),at(q,dx-dy*.55,dy+dx*.55),q,at(q,-.46*dx,-.46*dy)],.196,.049,i%2===1);
  });
  cue(c,ms/1000,()=>{
   const col=mint;
   if(last){
    cfBurst(aim,col,12,2.6,.13);
    flare(aim,1.13,.31,[1.18,-.17,0][beat]);
   }
   cfFlash(aim,col,last?.82:.39,.13);
   if(!i||last)hurt();
  });
 });
 return true;
}
return {
 name:'psi',color:mint,token:shard,wait:3280,preloadCity,field,suspend,riposte,
 stS1(c,p){
  stagePlay(c,'psi:lift');
  const ground=point(c,0),core=at(p,0,.18);
  fragments(core,2.28,.43,true);
  vortex(ground,1.35,2.44,1.08,5);
  cue(c,.21,()=>{
   shield(core,.94);uproot(ground,1.78,2.17,.97,10);
   flare(cfHand(c,'R'),1.64,.57,-.07);quake(ground,2.1);
   for(let i=0;i<3;i++)pressure(core,tau*i/3,1.66,.65,false,195);
  });
 },
 stS2(c,p){
  stagePlay(c,hasBuff(c,'stUlt')?'psi:store':'psi:grip');
  const hand=cfHand(c,'R');
  if(hasBuff(c,'stUlt')){
   lens(hand,.39,.69,-.26,4620);fragments(hand,2.58,.55,true);
   for(let i=0;i<3;i++)pressure(hand,i*tau/3,1.37,.57,true);
   cue(c,.51,()=>{flare(hand,2.22,.45,.23);fragments(hand,1.18,.39);});
  }else{
   const t=T(),q=t&&point(t,.62);if(!q)return;
   flare(hand,1.49,.4,.03);
   for(const dir of [-1,1]){
    arc(hand,q,dir===1?mint:gold,dir*.56,.022,.38);
    pressure(q,dir===1?-.3:Math.PI-.3,2.31,.65,true);
   }
   lens(q,.86,.71,.46);fragments(q,2.44,.63,true);
  }
 },
 stUlt(c,p){
  stagePlay(c,'psi:invert');
  const base=point(c,0),foes=E().map(t=>[t,point(t,0)]).filter(pair=>pair[1]);
  const center=foes.reduce((sum,[,q])=>sum.add(q),new THREE.Vector3()).divideScalar(foes.length||1);
  const core=at(center,0,2.74,-1.02);
  camera(c,p,center,3.48);
  const seed=lens(cfHand(c,'R'),.209,1.44,-.24,5100);
  actorOf(c).psiSeed=seed;
  fragments(at(p,0,.48),2.54,.89,true);
  cue(c,.74,()=>flare(cfHand(c,'R'),.97,.36,-.15));
  cue(c,1.02,()=>{
   quake(base,2.37);
   const actor=actorOf(c),from=seed.position.clone();
   actor.psiSeed=null;
   const path=[from,at(from,.64,1.68,1.21),at(core,-2.37,.82,1.52),core];
   const arc=new THREE.CubicBezierCurve3(...path);
   stream(path,.63,.084,false,5099);
   cfFx(new THREE.Group(),.42,k=>arc.getPoint(1-(1-k)**2,seed.position));
   // 沿著碎石的螺旋拔起整排樓群，最後連同目標一起墜地。
   for(let i=0;i<7;i++){
    const block=new THREE.Group(),style=i%3,mat=towerMaterial(style);
    for(let j=0;j<5;j++){
     const floor=new THREE.Mesh(storey(j,5,style),mat);
     floor.renderOrder=75+i;floor.position.y=(j-2)*.775;block.add(floor);
    }
    const scale=.47+.12*(i%4);
    block.scale.setScalar(scale);
    cfFx(block,1.79,k=>{
     const lift=ease((k-.037*i)/.49),fall=sat((k-.77)/.23)**2;
     const theta=(i-3)*.44-.61+1.19*k*k;
     const radius=5.1-1.34*lift-1.83*fall;
     block.position.set(center.x+Math.sin(theta)*radius,-1.86+(3.17+.46*(i%3))*lift-3.56*fall,center.z-1.32-Math.cos(theta)*radius*.56);
     block.rotation.set(-.23*lift,theta+k,.84*Math.sin(theta)*lift+fall);
     mat.uniforms.pulse.value=k;mat.uniforms.opacity.value=.87*lift*(1-fall);
    },0);
   }
   fragments(core,5.75,1.63,true);
   for(const [t,q] of foes){
    suspend(t,1.8,1.54,(center.x-q.x)*.46-.22);
    cfCrack(base,q,mint,.71,.067);
    fxRing(q,mint,1.5,.56);
    beam(q,at(q,0,3),mint,.056,.46);
   }
   uproot(center,3.97,4.85,1.8,26);
   vortex(center,3.82,4.49,1.8,7);
  });
  cue(c,1.38,()=>lens(core,2.03,1.42,.31));
  cue(c,1.89,()=>{
   for(let i=0;i<3;i++)pressure(core,i*tau/3,3.06,.82,true,198);
   fragments(core,4.21,.81,true);
  });
  cue(c,2.57,()=>{
   flare(core,3.15,.36,.085);
   beam(core,center,'#e0fff0',.21,.42);
  });
  cue(c,2.8,()=>{
   threeShake(.63);
   quake(center,4.62);fragments(at(center,0,.61),5.29,.74);
   flare(at(center,0,.51),4.48,.56);
   for(let i=0;i<3;i++)pressure(at(center,0,.38),tau*i/3,4.33,.65,false);
   for(const [,q] of foes){
    bolt(q,5.4,.41);
    cfFlash(q,mint,2.33,.31);
   }
   team(q=>shield(q,.76));
  });
 },
 strike(p,life,heavy,i){
  const angle=i*1.91+.19;
  for(const dir of [-1,1]){
   const start=at(p,dir*2.13*Math.cos(angle),dir*1.42*Math.sin(angle)+.38);
   rock(life+.073,heavy?.41:.22,i+dir+2,(k,m)=>{
    const u=sat(k*(life+.073)/life);
    m.position.lerpVectors(start,p,u*u);m.position.y+=Math.sin(u*Math.PI)*.3;
   });
   arc(start,p,i%2?gold:mint,.28,.019,life+.06);
  }
  if(heavy)fragments(p,1.9,life,true);
 },
 impact(p,heavy,i){
  flare(p,heavy?1.35:.71,heavy?.34:.21,i*1.91+.19);
  if(!heavy)return;
  fragments(p,1.56,.46);
  pressure(p,1.12,1.24,.33,false);
  pressure(p,4.26,1.24,.33,false);
  if(cfOnce('psiCrush',170/timeScale()))threeShake(.36);
 },
 finish(p,c){
  gather(c,p,.21,true,true);
  const floor=at(p,0,-p.y);
  cfCrack(floor,at(floor,.94,0,.36),mint,.42,.042);
  fragments(p,2.1,.52);
 }
};
})();

;
'use strict';
// 基礎石的三套造型共用反擊判定與跳字時間，換裝只切換演出。
(()=>{
const {tau,sat,point,at,team,cue,sprite,mesh,hoop,beam,arc,path,cut,glow,texture,motion}=Choreo;
const {motif,travel,spin,burst}=StageProps;
const gold='#ffda81',frost='#dffaff',aqua='#72ffe6';
// 圖集只在史詩造型上場時讀入。以同一張畫布更新貼圖，兼容直接開檔。
let loading=false,panels;
const cells=[[0,0,767,510],[773,0,762,511],[0,542,833,482],[815,512,721,512]];
function icon(i){
 const [, ,w,h]=cells[i];
 return cfTex('stEpic'+i,w,h,()=>{});
}
function loadEpic(){
 if(loading)return;
 loading=true;
 const sc=document.createElement('script');
 sc.src='assets/bg/stone-epics.js';
 sc.onload=()=>{
  const img=new Image();
  img.onload=()=>cells.forEach(([x,y,w,h],i)=>{
   const tex=icon(i),g=tex.image.getContext('2d');
   g.drawImage(img,x,y,w,h,0,0,w,h);
   if(i===2)g.clearRect(789,211,44,271);
   if(i===3)g.clearRect(0,0,24,190);
   tex.needsUpdate=true;
  });
  img.src=STONE_EPICS[0];
  new THREE.TextureLoader().load(STONE_EPICS[1],tex=>{panels=tex;});
 };
 document.head.appendChild(sc);
}
const deer=()=>icon(0),parcel=()=>icon(1),whale=()=>icon(2),jelly=()=>icon(3);
function snow(){return texture('stSnow',g=>{
 g.strokeStyle=frost;g.lineWidth=7;g.shadowColor='#59c3ff';g.shadowBlur=12;
 for(let i=0;i<6;i++){g.stroke(new Path2D('M0 0V-109M-28 -85L0 -58L28 -85M-21 -33L0 -17L21 -33'));g.rotate(tau/6);}
});}
function star(){return texture('stGoldLight',g=>{
 g.fillStyle='#fff8c1';g.shadowColor='#ff9f0d';g.shadowBlur=24;
 g.fill(new Path2D('M0 -115Q9 -9 73 0Q9 9 0 115Q-9 9 -73 0Q-9 -9 0 -115'));
});}
function bubble(){return texture('stBubble',g=>{
 const light=g.createRadialGradient(-12,-10,26,0,0,104);
 light.addColorStop(0,'#0084ff00');light.addColorStop(.75,'#65e5ff38');light.addColorStop(1,'#95faffdd');
 g.fillStyle=light;g.beginPath();g.arc(0,0,104,0,tau);g.fill();
 g.strokeStyle='#efffff';g.lineWidth=13;g.beginPath();g.arc(0,0,81,3.68,4.46);g.stroke();
});}
function backdrop(sea){
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{map:{value:panels||T3.glowTex},clock:{value:0},fade:{value:0},sea:{value:sea?1:0},aspect:{value:1}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D map;uniform float clock,fade,aspect,sea;
   void main(){
    vec2 uv=(v-.5)*min(vec2(1.),vec2(aspect*.5,2./aspect))+.5;
    float t=clock;
    float r=sin(uv.x*23.+uv.y*9.+t*1.6)+sin(uv.y*47.+t*1.3);
    uv.x+=sea*.0023*r;
    vec3 col=texture2D(map,vec2(clamp(uv.x,.003,.997),.5*(1.-sea+clamp(uv.y,.008,.992)))).rgb;
    float ray=pow(.5+.5*sin(uv.x*35.-uv.y*13.+t+.32*r),5.);
    col+=mix(vec3(1.,.48,.08),vec3(.14,.88,1.),sea)*ray*(.024+sea*.13)*uv.y;
    col*=.65+.3*smoothstep(.22,.85,v.y);
    gl_FragColor=vec4(col,fade);
   }`
 });
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 m.renderOrder=10;m.frustumCulled=false;return m;
}
// 緞帶的翻面有金色織邊。海流沿波峰滾動，在回捲處留下泡沫。
function trail(sea,life,width,curve,order=216){
 const n=58,geo=new THREE.PlaneGeometry(1,1,n,1),pos=geo.attributes.position;
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{k:{value:0},sea:{value:sea?1:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float k,sea;
   void main(){
    float d=v.y,x=v.x-k*.71;
    float edge=smoothstep(.39,.45,abs(d-.5));
    float foam=smoothstep(.73,1.,d+.063*sin(x*79.)+.085*sin(x*129.+d*11.));
    vec3 silk=mix(vec3(.62,.012,.072)+vec3(.39,.12,.14)*sin(x*28.+d),vec3(1.,.81,.39),edge);
    vec3 tide=mix(vec3(.065,.16,.65),vec3(.05,.95,.97),d)+foam*.78;
    float a=mix(.96,.25+.51*d+foam*.18,sea);
    gl_FragColor=vec4(mix(silk,tide,sea),a*smoothstep(.0,.1,k)*(1.-smoothstep(.7,1.,k)));
   }`
 });
 const band=new THREE.Mesh(geo,material);band.frustumCulled=false;
 cfFx(band,life,k=>{
  material.uniforms.k.value=k;
  const head=sat(k*1.86),tail=sat((k-.49)*1.96);
  for(let j=0;j<=n;j++){
   const u=j/n,t=tail+(head-tail)*u,p=curve(t,k);
   const w=width*Math.sin(Math.PI*u)**.64,twist=sea?.21:Math.sin(10*t-6*k)*1.4;
   for(const s of [0,1]){
    const dy=w*(s?-.5:.5);
    pos.setXYZ(j+s*(n+1),p.x,p.y+dy*Math.cos(twist),p.z+dy*Math.sin(twist));
   }
  }
  pos.needsUpdate=true;
 },order);
}
function swirl(p,sea,r,life){
 trail(sea,life,sea?.48:.21,(t,k)=>{
  const a=t*tau*1.65+k*3.8;
  return at(p,r*Math.cos(a),-.86+1.92*t,.61*r*Math.sin(a));
 });
 fxRing(at(p,0,-p.y),sea?aqua:gold,r*1.33,life*.74);
}
function pearls(p,n,r,life){
 for(let i=0;i<n;i++){
  const x=r*Math.cos(i*2.4)*(.36+i%4*.22);
  sprite(bubble(),p,.08+i%5*.044,life,(k,m)=>{
   m.position.x+=x*(.26+k)+.14*Math.sin(k*7+i);
   m.position.y+=k*r*(1.16+i%4*.32)-.31;m.position.z+=.47*Math.sin(i);
  });
 }
}
function globe(p,life){
 const m=mesh(new THREE.SphereGeometry(1,40,24),frost,life,(k,m)=>{
  m.position.copy(p);m.scale.setScalar(.09+2.17*(1-(1-sat(k*1.65))**3)+.32*k);
 },4310);
 m.material.side=THREE.FrontSide;m.material.blending=THREE.AdditiveBlending;
 m.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 norm;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnorm=normalMatrix*normal;');
  shader.fragmentShader='varying vec3 norm;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
   vec3 n=normalize(norm);
   float highlight=pow(max(0.,dot(n,normalize(vec3(-.5,.65,.48)))),72.);
   gl_FragColor.a*=.035+.86*pow(1.-abs(n.z),2.6)+.76*highlight;`);
 };
}

// 每套獨立骨架關鍵幀。聖誕款雙手捧球，主要動作由膝蓋與身體重心帶動。
motion('noel:wind',.83,[[.28,{sy:.93,head:-.12}],[.61,{y:.12,legLL:.2,skirt:.08,glow:.75}]]);
motion('noel:hop',.71,[[.19,{sy:.9}],[.42,{x:.14,y:.17,legLL:-.15}],[.71,{x:.08,sy:.94}]]);
motion('noel:globe',2.93,[[.16,{head:-.12,sy:.94}],[.28,{y:.13,head:.09}],[.42,{y:.05,skirt:.1}],[.58,{y:.24,legLL:.21,glow:1}],[.76,{sy:.93,head:-.08}],[.9,{y:.09}]]);
motion('sea:light',.83,[[.28,{armUL:.14,head:.11}],[.59,{y:.17,armUR:-.18,glow:.8}]]);
motion('sea:dive',.8,[[.23,{y:.15,spine:.08}],[.53,{spine:-.16,x:.22,skirt:.19}],[.8,{x:.11}]]);
motion('sea:call',3.18,[[.17,{y:.13,head:.1,armUL:.11}],[.36,{y:.25,x:-.1,legLR:.14}],[.54,{y:.34,armUR:-.22,skirt:.17}],[.74,{y:.12,spine:-.15,x:.22,glow:1}],[.92,{y:.04}]]);
motion('noel:counter',.39,[[.4,{y:.083,head:.08,legLL:.13}]]);
motion('sea:counter',.39,[[.46,{spine:-.1,armUR:-.13,x:.12}]]);
function snowstorm(c,p){
 for(let i=0;i<48;i++)cue(c,i*.035,()=>{
  const q=at(p,rnd2(-5,5),3.7,rnd2(-2,1));
  travel(snow,q,at(q,.92,-5),rnd2(.1,.37),1.55,0,3);
 });
}
const winter={
 name:'noel',color:gold,token:parcel,wait:2450,
 stS1(c,p){
  stagePlay(c,'noel:wind');swirl(p,false,1.1,1.04);
  team(q=>{spin(snow,q,1.36,.82,2);glow(q,gold,1.36,.58);burst(star,q,5,.28);});
 },
 stS2(c,p){
  stagePlay(c,'noel:hop');
  const t=T(),q=t&&point(t);
  const end=hasBuff(c,'stUlt')||!q?at(p,.15,1.04):q;
  trail(false,.78,.27,t=>{const v=p.clone().lerp(end,t);v.y+=1.34*Math.sin(Math.PI*t);return v;},4300);
  burst(star,p,8,.36);cue(c,.37,()=>spin(parcel,end,1.18,.49,-.45));
 },
 stUlt(c,p){
  stagePlay(c,'noel:globe');cfFocus(p.x*.78,.22,-2.23,1.24);
  globe(at(p,0,.19),2.31);snowstorm(c,p);swirl(p,false,1.87,1.45);
  cue(c,.54,()=>{
   const origin=new THREE.Vector3(-9,2.03,-1.56);
   const fly=t=>at(origin,t*18,1.54*Math.sin(t*Math.PI)+.39*Math.sin(t*10));
   sprite(deer(),origin,3.66,2.08,(k,m)=>{
    m.position.copy(fly(k));m.material.rotation=.12*Math.cos(k*7);
   },1.5,178);
   trail(false,2.27,.32,t=>fly(t));
   for(let i=0;i<20;i++)cue(c,i*.09,()=>burst(star,fly(i*.044),3,.32));
  });
  cue(c,1.06,()=>{cfFocus(-.33,.32,.37,1.69);team((q,i)=>cue(c,i*.085,()=>{
   const top=at(q,0,3.35);
   sprite(parcel(),top,.93,1.28,(k,m)=>{m.position.y-=3.35*k*k;m.material.rotation=.39*Math.cos(k*6);},1.5);
  }));});
  cue(c,2.32,()=>team(q=>{burst(snow,q,6,.46);glow(q,gold,1.54,.48);}));
 },
 strike(p,life,heavy,i){
  const q=at(p,(i%2?1:-1)*(heavy?.66:1.24),heavy?3.36:2.21);
  sprite(heavy?parcel():snow(),q,heavy?1.23:.79,life+.06,(k,m)=>{
   const f=sat(k*(life+.06)/life);
   m.position.lerpVectors(q,p,f*f);m.material.rotation=(1-f)*1.87;
  },heavy?1.5:1);
  if(heavy)trail(false,life+.16,.16,t=>{const v=q.clone().lerp(p,t);v.x+=.38*Math.sin(t*tau);return v;});
 },
 impact(p){
  burst(snow,p,5,.39);burst(star,p,6,.32);fxRing(at(p,0,-p.y),gold,1.47,.38);
 },
 finish(p){
  swirl(p,false,1.12,.66);burst(star,p,11,.5);
  spin(snow,p,2.57,.57,1.24,205);
 }
};
const ocean={
 name:'sea',color:aqua,token:jelly,wait:2690,
 stS1(c,p){
  stagePlay(c,'sea:light');swirl(p,true,1.15,1.15);pearls(p,11,1.63,1.04);
  for(let i=-1;i<=1;i++)travel(jelly,at(p,i*.74,-1),at(p,i*1.03,1.47),1.05,1.11,.27);
 },
 stS2(c,p){
  stagePlay(c,'sea:dive');
  const t=T(),q=t&&point(t);
  if(!q||hasBuff(c,'stUlt')){swirl(p,true,1.68,.88);pearls(p,12,1.46,.93);return;}
  trail(true,.91,.79,(t,k)=>{const v=p.clone().lerp(q,t);v.y+=Math.sin(t*5.45-k*3)*.72;return v;});
  pearls(q,8,1.34,.83);
 },
 stUlt(c,p){
  stagePlay(c,'sea:call');cfFocus(p.x*.71,.16,-1.92,1.28);
  pearls(p,19,2.57,1.67);
  for(let i=0;i<9;i++)cue(c,.074*i,()=>{
   const q=at(p,Math.sin(3.53*i)*2.25,-1,i%2?-.53:.17);
   sprite(jelly(),q,.73+i%3*.27,1.84,(k,m)=>{
    m.position.y+=4*k;m.position.x+=.33*Math.sin(5*k+i);
    m.material.rotation=.15*Math.sin(9*k+i);
   },1.4,i%3?186:4100);
  });
  cue(c,.66,()=>{
   cfFocus(.15,.52,.64,2.19);
   const start=new THREE.Vector3(-10,1.05,-2.04);
   sprite(whale(),start,4.74,2.48,(k,m)=>{
    m.position.x+=20*k;m.position.y+=2.06*Math.sin(k*Math.PI);m.material.rotation=.38*Math.cos(k*Math.PI)-.12;
   },1.74,147);
   for(let i=0;i<3;i++)trail(true,2.34,.48+i*.19,(t,k)=>new THREE.Vector3(-9+t*18,1.12+i*.32+.53*Math.sin(9*t-6*k+i),-1.1+i*.38));
   for(let i=0;i<11;i++)cue(c,i*.16,()=>pearls(at(start,i*1.47),4,1.6,1.04));
  });
  cue(c,2.37,()=>team(q=>{swirl(q,true,.96,.83);glow(q,aqua,1.68,.57);}));
 },
 strike(p,life,heavy,i){
  const side=i%2?1:-1;
  if(heavy){
   trail(true,life+.31,1.06,(t,k)=>at(p,side*(t*3.65-1.83),-1.08+1.46*Math.sin(t*Math.PI)+k*.64,.25));
   sprite(jelly(),at(p,0,-1.21),1.23,life+.21,(k,m)=>{m.position.y+=k*2.15;m.position.x+=side*.34*Math.sin(k*6);},1.4,204);
  }else{
   const start=at(p,side*1.37,-1.08);
   arc(start,p,i%2?aqua:'#ab9cff',.75,.027,life+.06);
   travel(bubble,start,p,.46,life,.75);
  }
 },
 impact(p){
  pearls(p,6,1.08,.55);cfBurst(p,aqua,8,2,.134,{grav:2});
  fxRing(at(p,0,-p.y),aqua,1.42,.44);
 },
 finish(p){
  pearls(p,11,1.35,.88);
  for(const side of [-1,1])trail(true,.89,.79,t=>at(p,side*(1.35-t*1.86),-.91+2.84*t*t));
 }
};

const archive=StoneInversion;
const variants={stone_noel:winter,stone_abyss:ocean,stone_archive:archive};
const theme=()=>variants[skinOf('stone')];
function pose(a,v){
 if(v===archive)return StoneGesture.pose(a);
 const anim=a.anim;
 if(!anim||anim.dead||anim.act)return;
 const t=anim.t+anim.seed,b=a.rig.bones;
 const idle=(k,angle)=>{b[k].rotation.z=b[k].userData.rest+angle;};
 const sw=Math.sin(t*1.76);
 idle('head',.038*sw);idle('skirt',.038*Math.sin(t*1.86-.43));
 if(v===winter){
  for(const k of ['armUL','armUR','armLL','armLR'])idle(k,0);
  idle('legLL',.084*sw);
 }else{
  a.rig.mesh.position.y=.046+.038*sw;
  idle('armUL',.023*sw);idle('armLL',.04*Math.sin(t));
  idle('armUR',.056*Math.cos(t));idle('armLR',.028*sw);
 }
}
function token(v){
 const obj=new THREE.Sprite(new THREE.SpriteMaterial({map:v.token(),transparent:true,depthWrite:false,fog:false}));
 obj.userData.ax=1;obj.renderOrder=116;return obj;
}
function frame(a,u,dt,v){
 pose(a,v);
 if(v!==archive)loadEpic();
 if(v===archive){
  v.preloadCity();a.rig.uni.uGlowCol.value.set(v.color);
  if(a.psiSeed?.parent)a.psiSeed.position.copy(at(cfHand(u,'R'),-.21,.075));
  else a.psiSeed=null;
 }
 const active=u.alive&&hasBuff(u,'stUlt'),stance=u.alive&&hasBuff(u,'stStance');
 cfOrbit(a,dt,stance?u.alter:0,5,()=>token(v),{r:1.07,y:1.28,speed:active?2.65:1.04,scale:active?.47:.34});
 if(!a.skinWall){
  a.skinWall=Array.from({length:6},()=>{const m=token(v);a.extra.add(m);return m;});
 }
 a.skinWall.forEach((m,i)=>{
  m.visible=u.alive&&u.subOn&&i<u.subLayers;
  const r=(i-2.5)*.42;
  m.position.set(1.18*Math.cos(r),.62+.09*Math.cos(T3.t*3+i),1.23*Math.sin(r));
  m.scale.setScalar(.36);m.material.rotation=r;
 });
 const on=u.alive&&(active||performance.now()<(a.revealUntil||0));
 if(v===archive)return v.field(a,on,active,dt);
 if(!a.panorama&&!on)return;
 if(!a.panorama){a.panorama=backdrop(v===ocean);a.extra.add(a.panorama);}
 const m=a.panorama,uniforms=m.material.uniforms;
 if(panels)uniforms.map.value=panels;
 uniforms.aspect.value=T3.cam.aspect;uniforms.clock.value+=dt;
 const alpha=on&&panels?(performance.now()<a.revealUntil?1:.9):0;
 uniforms.fade.value+=(alpha-uniforms.fade.value)*sat(dt*6*timeScale());
 m.visible=uniforms.fade.value>.01;
 if(!on||!vfxOn())return;
 a.motes=(a.motes||0)+dt;
 if(a.motes>.15){
  a.motes=0;
  const start=new THREE.Vector3(rnd2(-6,6),v===winter?4.7:0,rnd2(-3,1));
  travel(v===winter?snow:bubble,start,at(start,.84,v===winter?-5:4.7),rnd2(.11,.24),2.64,.21,3);
 }
}
const base=CHARFX.stone;
const cast={};
for(const [key,original] of Object.entries(base.cast)){
 cast[key]=function(c){
  const v=theme();if(!v)return original.call(base.cast,c);
  const p=point(c),a=actorOf(c);if(!p||!a)return;
  if(v!==archive)loadEpic();
  if(key==='stUlt')a.revealUntil=performance.now()+cfLife(v.wait/1000+.13)*1000;
  v[key](c,p);
 };
}
CHARFX.stone={
 ...base,cast,
 get stageOnly(){return !!theme()||base.stageOnly;},
 get ultWait(){return theme()?.wait||base.ultWait;},
 frame(a,u,dt){
  const v=variants[a.rk];if(!v)return base.frame(a,u,dt);
  frame(a,u,dt,v);
 },
 hit(c,t,opt,hurt){
  const v=theme();if(!v)return base.hit(c,t,opt,hurt);
  const p=point(t);if(!opt.quake||!p)return false;
  const sub=opt.label==='替代工程',boost=hasBuff(c,'stUlt');
  const times=boost?ST_RAIN(sub?ST_HITS+2:ST_HITS):[sub?350:235];
  if(v===archive&&!sub)return v.riposte(c,t,p,times,hurt);
  if(!sub&&cfOnce('stWardrobe',180/timeScale()))stagePlay(c,v.name+':counter');
  if(v===archive)v.suspend(t,times[times.length-1]/1000,boost?.52:.32,-.19);
  times.forEach((ms,i)=>{
   const last=i===times.length-1,fly=Math.min(ms,boost?185:310);
   const aim=v===archive&&!last?at(p,-.19,.52):p;
   cue(c,(ms-fly)/1000,()=>v.strike(aim,fly/1000,last,i));
   cue(c,ms/1000,()=>{
    cfFlash(aim,v.color,last?1.84:.66,.18);
    if(v===archive)v.impact(aim,last,i);
    else if(last){v.impact(p);if(cfOnce('stEpicHit',128/timeScale()))threeShake(boost?.31:.17);}
    if(!i||last)hurt();
   });
  });
  return true;
 },
 finish(c,t){
  const v=theme(),p=point(t);if(!v||!p)return false;
  v.finish(p,c);cfFlash(p,v.color,v===archive?1.45:2.81,.41);stagePlay(t,'crit');
  if(v!==archive&&cfOnce('stWardrobeFinal'))threeShake(.55);
  return true;
 }
};
T3.hooks.push(()=>{
 if(T3.mode==='battle')return;
 for(const a of T3.actors.values())if(variants[a.rk])pose(a,variants[a.rk]);
});
})();

;
'use strict';
(()=>{
const base=CHARFX.stone,key='stone_genesis',active=()=>skinOf('stone')===key;
const {point,at,cue,sprite,motion,mesh,hoop,beam,pulse,sat}=Choreo;
const gold='#ffd078',blue='#71b8ff',end=4.9,strike=3.88;
const ease=x=>{const y=sat(x);return y*y*(3-2*y);};
let art,loading=false;
function preload(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');
 script.src='assets/bg/stone-genesis.js';
 script.onload=async()=>{
  try{art=Object.fromEntries(await Promise.all(Object.entries(ST_GENESIS_ART).map(async ([k,url])=>[k,rigTex(await rigImg(url))])));}
  catch(error){console.warn('萬象奠基者素材',error);}
 };
 document.head.appendChild(script);
}
T3.hooks.push(()=>{if(active())preload();});
motion('genesis:assemble',1,[[.2,{head:-.13,armLL:.16}],[.55,{armUL:.13,armLR:-.22,y:.11,glow:.82}],[.8,{head:.09,skirt:.13}]]);
motion('genesis:throw',.8,[[.25,{spine:.13,armLL:.15}],[.55,{spine:-.14,armUL:-.19,handL:-.32,x:.11,glow:1}]]);
motion('genesis:counter',.55,[[.28,{armLL:.11,head:-.12}],[.58,{handL:-.34,armLL:-.16,head:.12,glow:.68}]]);
motion('genesis:rise',end,[[.2,{armLL:.22,head:-.14,y:.13}],[.68,{armUL:.14,armLR:-.24,y:.25,glow:.9}],[.88,{spine:-.08,handL:-.3}]]);
function plane(tex,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map:tex,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,fog:false}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
function lattice(p,r,life){
 const geo=new THREE.BoxGeometry(r,r,r);
 const box=mesh(geo,gold,life,(k,m)=>{
  m.position.copy(p);m.rotation.set(.8+k*2,.7+k*3,.26);
  m.scale.setScalar(.15+.85*ease(k*3));
 },5200,.8);
 box.material.wireframe=true;
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 if(!a.anim.act&&!a.anim.dead){
  const t=a.anim.t,b=a.rig.bones;
  b.head.rotation.z+=.055*Math.sin(t*1.6);b.armLL.rotation.z+=.085*Math.sin(t*1.9);
  b.skirt.rotation.z+=.05*Math.cos(t*1.85);
 }
 if(!art)return;
 if(!a.genesis){
  const root=new THREE.Group();a.group.add(root);
  for(let i=0;i<3;i++)root.add(plane(art.stblock,0));
  a.genesis=root;
 }
 const strong=hasBuff(u,'stUlt'),t=a.anim.t;
 a.genesis.visible=u.alive;
 a.genesis.children.forEach((m,i)=>{
  const phase=t*(strong?.81:1.19)+i*2.094, radius=strong?1.42:.59;
  m.renderOrder=a.rig.meshes[0].renderOrder-3;
  m.position.set(radius*Math.cos(phase),.89+.22*Math.sin(phase),.2*Math.sin(phase));
  const h=strong?.43:.15;
  m.scale.set(h*1.5,h,1);m.rotation.z=.21*Math.sin(phase);
  m.material.opacity=strong?.96:.62;
 });
}
function castOne(c){
 stagePlay(c,'genesis:assemble');const p=point(c);if(!p)return;
 for(let i=0;i<6;i++)cue(c,i*.07,()=>{
  const q=at(p,1.45*Math.cos(i*1.047),.61*Math.sin(i*1.047),.35);
  lattice(q,.51,.85);beam(q,p,i%2?gold:blue,.043,.43);
 });
 hoop(at(p,0,-.71),gold,1.46,.94,true);
}
function castTwo(c){
 stagePlay(c,'genesis:throw');const p=point(c);if(!p)return;
 lattice(at(p,.62,.48),.84,.77);hoop(p,blue,1.3,.66);
 if(hasBuff(c,'stUlt'))for(let i=0;i<3;i++)cue(c,i*.1,()=>lattice(at(p,-.84+i*.8,.88),.42,.61));
}
function collapse(c,p,large,hurt){
 const n=large?3:1;
 for(let i=0;i<n;i++)cue(c,.095*i,()=>{
  const from=at(p,-1.84+i*1.25,3.1+i*.6,-.38);
  if(art)sprite(art.stblock,from,large?2.9:2.22,.62,(k,m)=>{
   m.position.lerpVectors(from,p,ease(k*1.54));m.material.rotation=.39-k*1.25;
  },1.5);
  beam(from,p,i%2?blue:gold,.16,.51);
  cue(c,.38,()=>{
   if(i===n-1)pulse(p,gold,hurt,large?2:1.42);
   hoop(at(p,0,-.46),gold,large?1.68:1.12,.59,true);
   for(let j=0;j<6;j++)mesh(new THREE.DodecahedronGeometry(.16+j*.025),j%2?gold:blue,.64,(k,m)=>{
    const t=j*2.4;m.position.copy(at(p,Math.cos(t)*k*2.6,2.1*k-2.7*k*k,Math.sin(t)*k));
    m.rotation.set(j+k*6,k*4,k);
   });
  });
 });
}
function finale(c){
 preload();stagePlay(c,'genesis:rise');
 if(!art){castOne(c);return;}
 const root=new THREE.Group();
 function add(map,z){const m=plane(map,12300+z);root.add(m);return m;}
 const bg=add(art.stworld,0),hero=add(art.stlord,6),flash=add(null,10);
 const core=add(T3.glowTex,4);core.material.color.set(blue);
 const blocks=Array.from({length:11},()=>add(art.stblock,2));
 const ring=add(cfTex('genesisDial',512,512,g=>{
  g.translate(256,256);g.strokeStyle=gold;g.fillStyle=gold;
  for(const r of [147,171,200,224]){
   g.lineWidth=r===200?4:1.5;g.beginPath();g.arc(0,0,r,0,7);g.stroke();
  }
  for(let i=0;i<48;i++){g.rotate(Math.PI/24);g.fillRect(-2,-224,4,i%4===0?19:8);}
 }),5);
 cfFx(root,end,k=>{
  const s=k*end,e=(t,d)=>ease((s-t)/d),cam=T3.cam,w=cam.aspect,span=Math.min(w,1.9);
  const a=e(0,.23)*(1-e(4.32,.59));
  root.position.set(0,0,-2).applyQuaternion(cam.quaternion).add(cam.position);
  root.quaternion.copy(cam.quaternion);root.scale.setScalar(4*Math.tan(cam.fov*Math.PI/360));
  function show(m,x,y,h,o=1,angle=0){
   const img=m.material.map?.image;m.position.set(x*span,y,0);
   m.scale.set(h*(img?img.width/img.height:1),h,1);m.rotation.z=angle;
   m.material.opacity=o*a;m.visible=m.material.opacity>.001;
  }
  const pan=e(.88,.68),build=e(1.38,1.32),ignite=e(3.37,.55);
  show(bg,-.045*pan,0,Math.max(1,w/1.77)*(1.18-.05*pan+.14*ignite));
  show(hero,-.01-.28*pan,-.15,Math.min(1.36,w*1.03)-.27*pan,1-.26*build,.02*pan);
  show(core,.19,.035,.19+.42*build,.47*e(1.14,.55));
  show(ring,.19,.035,(.52+.48*build)*Math.min(1,w),e(.97,.68),s*.51);
  blocks.forEach((m,i)=>{
   const turn=i*2.4+s*(.28+.42*ignite),pull=e(1.17+i*.095,.96);
   const radius=(.63-.38*pull)+.31*ignite;
   show(m,.19+Math.cos(turn)*radius/span,.04+Math.sin(turn)*radius*.77,
    (.12+i%3*.041)*(1+.55*ignite),e(.9+i*.11,.37),turn*.59);
  });
  show(flash,0,0,1,.48*e(3.82,.1)*(1-e(strike,.41)));flash.scale.x=w;
 },12299);
 cue(c,strike,()=>{const p=point(c);if(p){hoop(p,gold,2.15,.77);cfBurst(p,blue,21,2.82,.15);}});
}
CHARFX.stone={
 ...base,frame,
 get stageOnly(){return active()||base.stageOnly;},
 get ultWait(){return active()&&art&&vfxOn()?strike*1000:base.ultWait;},
 get ultRecovery(){return active()&&art&&vfxOn()?(end-strike)*1000:base.ultRecovery;},
 cast:{...base.cast,stS1:c=>active()?castOne(c):base.cast.stS1(c),
  stS2:c=>active()?castTwo(c):base.cast.stS2(c),stUlt:c=>active()?finale(c):base.cast.stUlt(c)},
 hit(c,t,opt,hurt){
  if(!active())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p||!opt.quake)return false;
  if(opt.label!=='替代工程'&&cfOnce('genesisCounter',180/timeScale()))stagePlay(c,'genesis:counter');
  collapse(c,p,hasBuff(c,'stUlt'),hurt);return true;
 },
 finish(c,t){
  if(!active())return base.finish(c,t);
  const p=point(t);if(!p)return false;
  collapse(c,p,true,()=>stagePlay(t,'crit'));return true;
 }
};
})();

;
'use strict';
(()=>{
const base=CHARFX.stone,key='stone_boiler',wear=()=>skinOf('stone')===key;
const {at,point,sat,cue,sprite,hoop,motion,mesh}=Choreo;
const copper='#ff9e49',brass='#ffd897',steel='#94d8df',hitAt=4.28,duration=5.52;
const ease=x=>{const v=sat(x);return v*v*(3-2*v);};
let art,requested=false;
function preload(){
 if(requested)return;
 requested=true;
 const script=document.createElement('script');script.src='assets/bg/stone-boiler.js';
 script.onload=async()=>{
  try{
   const maps=Object.fromEntries(await Promise.all(Object.entries(ST_BOILER_ART).filter(([k])=>k!=='boilclose'&&k!=='boilpipe').map(async ([k,url])=>[k,rigTex(await rigImg(url))])));
   const image=maps.boilhammer.image;
   maps.parts=[
    [0.43,.01,.33,.31,'M2 54L53 0H219L256 63L247 236L213 256H19L0 205Z'],
    [.36,.32,.24,.29,'M191 0L256 22L129 256L0 235L119 8Z'],
    [.01,.69,.78,.30,'M28 103L99 54L155 17L239 0L256 191L237 256H12L0 191Z']
   ].map(([x,y,w,h,outline],i)=>cfTex('boilerMachinery'+i,256,256,g=>{
    g.clip(new Path2D(outline));
    g.drawImage(image,x*image.width,y*image.height,w*image.width,h*image.height,0,0,256,256);
   }));
   art=maps;
  }
  catch(error){console.warn('零號鍋爐素材',error);}
 };
 document.head.appendChild(script);
}
T3.hooks.push(()=>{if(wear())preload();});
// 先屈膝、轉肩，再放出機械臂。手腕和衣尾比肘部晚一拍收回。
function stroke(name,seconds,poses){
 motion('boiler:'+name,seconds,poses.map(([k,drive,brace,lever,glow=0])=>[k,{
  x:.069*drive,y:-.042*brace,legUL:-.115*brace,legLL:.21*brace,legUR:.08*brace,legLR:-.13*brace,
  spine:-.105*drive,head:.054*drive-.112*brace,armUR:-.14*drive,armLR:-.55*drive,
  handR:.19*drive-.13*brace,armLL:-.29*lever,handL:.35*lever,skirt:-.14*drive,glow
 }]));
}
stroke('assemble',.91,[[.16,-.44,.56,.4],[.39,1,.08,-.52,.68],[.57,.68,.32,-.9],[.81,.12,0,.37]]);
stroke('load',.83,[[.21,.22,.1,-.85],[.4,-.42,.94,1,.74],[.62,.47,0,.73],[.83,.2,.16,-.16]]);
stroke('counter',.7,[[.19,.84,.13,-.3],[.38,1,0,.36],[.53,-.64,1,1,.87],[.69,-.36,.63,.68],[.86,.14,.08,.12]]);
stroke('final',duration,[
 [.065,-.38,.61,-.8],[.09,-.49,.75,1,.48],[.17,.84,.02,.65],[.23,1.15,0,-.33,.76],
 [.28,.49,.46,-.57],[.39,.24,.16,.37],[.58,.85,.06,-.6],[.704,1.21,0,-.88,.54],
 [.741,1.06,.12,.22],[.776,-.7,1.13,1,1],[.803,-.51,.88,.87,.35],[.883,.23,.04,-.27],[.96,.05,.2,.04]
]);
// 把前臂與鍋爐分開綁定，手肘轉動時背上的吊車保持剛性。
function bindPress(r){
 const body=r.meshes[0],sk=body.skeleton,idx=n=>sk.bones.indexOf(r.bones[n]);
 const geo=body.geometry.clone(),arm=new THREE.SkinnedMesh(geo,rigMaterial(body.material.map,r.uni));
 const shape=new Path2D('M0 504H181L219 501Q235 420 338 416Q432 411 448 521L427 577L378 614L382 699L305 762H0Z');
 for(const m of [body,arm]){
  const front=m===arm;
  m.material.alphaMap=cfTex('boilerArm'+front,1024,1536,g=>{
   g.fillStyle=front?'black':'white';g.fillRect(0,0,1024,1536);
   g.fillStyle=front?'white':'black';g.fill(shape);
  });
  m.material.needsUpdate=true;
  const {uv,skinWeight:w,skinIndex:id}=m.geometry.attributes;
  for(let i=0;i<uv.count;i++){
   const x=1024*uv.getX(i),y=1536*(1-uv.getY(i));
   if(front){
    const wrist=ease((276-x)/83);
    id.setXYZW(i,idx('armLR'),idx('handR'),0,0);w.setXYZW(i,1-wrist,wrist,0,0);
   }else if(x<462&&y<690){
    id.setXYZW(i,idx('chest'),0,0,0);w.setXYZW(i,1,0,0,0);
   }else if(x<460&&y>=690){
    const tail=ease((y-690)/390);
    id.setXYZW(i,idx('spine'),idx('skirt'),0,0);w.setXYZW(i,1-tail,tail,0,0);
   }
  }
  id.needsUpdate=w.needsUpdate=true;
 }
 arm.bind(sk,new THREE.Matrix4());arm.frustumCulled=false;arm.userData.layer=1;
 r.mesh.add(arm);r.meshes.push(arm);r.pressBound=true;
}
function plate(map,order){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 m.renderOrder=order;m.frustumCulled=false;return m;
}
function gauge(){
 return cfTex('boilerGauge',384,384,g=>{
  g.translate(192,192);
  const metal=g.createLinearGradient(-154,-154,154,154);
  metal.addColorStop(0,'#fff3c9');metal.addColorStop(.48,'#cc803b');metal.addColorStop(1,'#5f301c');
  g.fillStyle=metal;g.beginPath();g.arc(0,0,171,0,7);g.fill();
  g.fillStyle='#231921';g.beginPath();g.arc(0,0,145,0,7);g.fill();
  for(let i=0;i<11;i++){
   g.save();g.rotate(-2.19+i*.438);g.fillStyle=i>7?'#ff675a':'#ffe2a6';
   g.fillRect(-3,-129,6,i%2?13:22);g.restore();
  }
  g.fillStyle='#ffe3ad';g.font='21px serif';g.textAlign='center';g.fillText('PRESSURE',0,87);
 });
}
function needle(){
 return cfTex('boilerNeedle',384,384,g=>{
  g.translate(192,192);g.fillStyle='#ff8351';g.fill(new Path2D('M0 -128L-8 22L8 22Z'));
  g.fillStyle='#f7bf75';g.beginPath();g.arc(0,0,16,0,7);g.fill();
 });
}
function steamMap(){
 return cfTex('boilerSteam',240,240,g=>{
  for(let i=0;i<11;i++){
   const x=120+Math.sin(i*2.4)*52,y=120+Math.cos(i*3.1)*48,r=36+i%5*8;
   const fill=g.createRadialGradient(x,y,3,x,y,r);
   fill.addColorStop(0,'#d8f9ff95');fill.addColorStop(.54,'#99b9cb66');fill.addColorStop(1,'#9fb4bc00');
   g.fillStyle=fill;g.fillRect(x-r,y-r,r*2,r*2);
  }
 });
}
function steam(p,spread=1,count=8){
 for(let i=0;i<count;i++)sprite(steamMap(),p,.7,.78,(k,m)=>{
  m.position.x+=Math.cos(i*2.4)*k*spread;
  m.position.z+=Math.sin(i*2.4)*k*.4;
  m.position.y+=(.28+(i%5)*.19)*k;
  m.scale.setScalar(.32+1.01*k);m.material.rotation=i+k*.54;m.material.opacity*=.61;
 });
}
function exhaust(a){
 const root=a.group;
 if(!root)return;
 root.updateMatrixWorld(true);
 for(const [x,y] of [[-.175,.932],[.026,.9]]){
  const vent=root.localToWorld(new THREE.Vector3(x,y,.045));
  steam(vent,.34,3);
 }
}
function pressure(p,full=false){
 for(const [i,map] of [gauge(),needle()].entries())sprite(map,p,1.24,.81,(k,m)=>{
  m.scale.setScalar(.96+.41*ease(k*4));
  if(i)m.material.rotation=2.19-(full?4.38:2.91)*ease(k*1.8);
  m.position.z+=i*.02;
 },1,5600+i);
}
// 大地工程存續期間，保留可實際作戰的鑄造廠背景與地板。
function foundryField(actor,powered,dt){
 if(!actor.foundry&&!powered)return;
 if(!actor.foundry){
  const material=new THREE.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,
   uniforms:{panorama:{value:art.boilfactory},ratio:{value:1},clock:{value:0},fade:{value:0}},
   vertexShader:`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,.99,1.);}`,
   fragmentShader:`varying vec2 vUv;
    uniform sampler2D panorama;
    uniform float ratio,clock,fade;
    void main(){
     vec2 uv=vUv;
     float xWidth=min(1.,ratio/1.7778);
     uv.x=.5+.24*(1.-xWidth)+(uv.x-.5)*xWidth;
     uv.y=.05+uv.y*.94;
     vec3 city=texture2D(panorama,uv).rgb;
     float smoke=sin(uv.x*13.+uv.y*16.-clock*.65)+.46*sin(uv.x*29.-uv.y*8.+clock*.51);
     float haze=smoothstep(.15,1.25,smoke)*(1.-smoothstep(.22,.59,uv.y));
     vec2 furnace=(uv-vec2(.752,.74))*vec2(1.8,1.);
     float heat=exp(-dot(furnace,furnace)*115.)*(.51+.49*sin(clock*3.5));
     city=city*.86+vec3(.95,.26,.035)*heat*.26+vec3(.26,.36,.43)*haze*.14;
     gl_FragColor=vec4(city,fade*smoothstep(.06,.45,vUv.y));
    }`
  });
  const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  backdrop.renderOrder=10;backdrop.frustumCulled=false;
  const deck=new THREE.GridHelper(14,12,0xf5ac66,0xbb731f);
  deck.position.y=.04;deck.renderOrder=12;
  deck.material.transparent=true;deck.material.depthWrite=false;
  actor.extra.add(backdrop,deck);
  actor.foundry={backdrop,deck};
 }
 const {backdrop,deck}=actor.foundry,uniforms=backdrop.material.uniforms;
 uniforms.ratio.value=T3.cam.aspect;uniforms.clock.value+=dt;
 uniforms.fade.value+=((powered?1:0)-uniforms.fade.value)*sat(dt*(powered?6:3.5));
 backdrop.visible=uniforms.fade.value>.01;
 deck.visible=backdrop.visible;
 deck.position.x=-actor.extra.position.x;deck.position.z=-actor.extra.position.z;
 deck.material.opacity=uniforms.fade.value*(.25+.06*Math.sin(uniforms.clock.value*2.7));
 if(powered&&vfxOn()&&cfOnce('boilerFloorSteam',460/timeScale())){
  steam(new THREE.Vector3(rnd2(-6,6),.08,rnd2(-3,-1.7)),2.1,3);
 }
}
function frame(a,u,dt){
 if(a.rk!==key){base.frame(a,u,dt);return;}
 if(!a.rig.pressBound)bindPress(a.rig);
 const t=a.anim.t;
 if(!a.anim.act&&!a.anim.dead){
  const b=a.rig.bones,cycle=t%5.4,turn=ease((cycle-2.4)/.83)-ease((cycle-3.5)/.69);
  b.head.rotation.z+=.049*Math.sin(t*1.72)-.108*turn;
  b.armLR.rotation.z+=.073*Math.sin(t*1.72-.6)-.32*turn;
  b.handR.rotation.z+=.17*Math.sin(t*1.72-1.4)+.25*turn;
  b.armLL.rotation.z-=.18*turn;
  a.rig.bones.handL.rotation.z+=.11*Math.sin(t*1.72-.44);
  a.rig.bones.skirt.rotation.z+=.034*Math.cos(t*2);
 }
 if(!art)return;
 if(!a.boiler){
  a.boiler=new THREE.Group();a.group.add(a.boiler);
  for(let i=0;i<3;i++)a.boiler.add(plate(art.boilhammer,0));
 }
 const stone=findAlly('stone');
 const powered=!!(stone?.alive&&hasBuff(stone,'stUlt'));
 foundryField(a,powered||a.anim.act?.kind==='boiler:final',dt);
 a.boiler.visible=powered;
 if(!powered)return;
 a.boiler.children.forEach((m,i)=>{
  m.renderOrder=a.rig.meshes[0].renderOrder-6;
  m.position.set(-.74+i*.64,.83+.055*Math.sin(t*3+i),-.05);
  m.rotation.z=(i-1)*.13;m.scale.set(.46,.73,1);
  m.material.opacity=.68+.2*Math.sin(t*2+i)**2;
 });
 if(vfxOn()&&cfOnce('boilerIdleExhaust',760/timeScale()))exhaust(a);
}
function construct(c){
 const p=point(c);if(!p)return;
 stagePlay(c,'boiler:assemble');
 for(let i=0;i<3;i++)cue(c,.04+i*.083,()=>{
  const q=at(p,(i-1)*1.14,.16+(2-i)*.47,.38);
  const slot=at(p,1.02,.17+(2-i)*.58,.29);
  if(art)sprite(art.parts[i],q,.89,.58,(k,m)=>{
   m.position.lerpVectors(q,slot,ease(k*1.76));m.position.y+=.42*Math.sin(Math.PI*k);
   m.material.rotation=(i-1)*.98*(1-ease(k*2));
  });
  sfx('boilerLatch');cfBurst(q,brass,5,1.16,.079);
 });
 if(art)cue(c,.33,()=>sprite(art.boilhammer,at(p,.98,.4),2.22,.73,(k,m)=>{
  m.position.y+=.68*ease(k*3);m.material.rotation=-.31+.29*ease(k*3);
 },.67));
 cue(c,.42,()=>steam(at(p,.64,.11),1.01));
}
function charge(c){
 const p=point(c);if(!p)return;
 stagePlay(c,'boiler:load');
 pressure(at(p,.71,.88,.47),hasBuff(c,'stUlt'));
 hoop(at(p,0,-.64),copper,1.23,.67,true);
 cue(c,.32,()=>{
  sfx('boilerVent');cfFlash(at(p,.32,.16,.42),copper,1.15,.24);
  const actor=actorOf(c);if(actor)exhaust(actor);
  steam(at(p,.34,.09),1.43,10);
 });
}
function powerHammer(q,heavy,index){
 const height=heavy?3.3:2.81;
 const geometry=new THREE.PlaneGeometry(height*.67,height,1,18);
 const m=plate(art.boilhammer,5530);
 m.geometry.dispose();m.geometry=geometry;
 const rest=geometry.attributes.position.array.slice(),pos=geometry.attributes.position;
 cfFx(m,.76,k=>{
  const drop=ease((k-.11)/.36),rebound=ease((k-.53)/.36),extension=drop*(1-rebound);
  m.quaternion.copy(T3.cam.quaternion);
  m.rotateZ((index-1)*.15*(1-drop));
  m.position.copy(at(q,.2,2.23+.61*(1-drop)-.12*rebound));
  for(let n=0;n<pos.count;n++){
   const x=rest[n*3],y=rest[n*3+1],plunger=1-ease((y/height+.47)/.88);
   pos.setXYZ(n,x-.17*extension*plunger,y-(heavy?1.23:1.49)*extension*plunger,0);
  }
  pos.needsUpdate=true;
  m.material.opacity=ease(k/.15)*(1-ease((k-.71)/.29));
 },5530);
}
function hammer(c,p,count,hurt){
 for(let i=0;i<count;i++)cue(c,i*.21,()=>{
  const heavy=count>1,last=i===count-1,q=at(p,heavy?(i-1)*.36:0,0,.25);
  const ground=at(q,0,-.66);
  hoop(ground,i%2?steel:copper,heavy?1.47:1.15,.53,true);
  if(art)powerHammer(q,heavy,i);
  cue(c,.37,()=>{
   if(last)hurt();
   sfx('boilerHammer');
   cfFlash(q,copper,last?2.48:1.22,.22);
   cfBurst(q,brass,last?17:8,2.62,.11);
   steam(ground,heavy?2.42:1.62);
   if(last&&cfOnce('boilerImpact',180/timeScale()))threeShake(heavy?.38:.24);
  });
 });
}
function cinematic(c){
 preload();
 if(!art){construct(c);return;}
 stagePlay(c,'boiler:final');
 cue(c,.46,()=>sfx('boilerLatch'));
 cue(c,1.29,()=>sfx('boilerVent'));
 for(let i=0;i<3;i++)cue(c,2.38+i*.43,()=>sfx('boilerHammer'));
 const actor=actorOf(c),base=point(c,0),anvil=at(base,1.85,0,-.15);
 const press=new THREE.Group(),wheel=new THREE.Group(),ram=new THREE.Group();
 wheel.renderOrder=ram.renderOrder=3100;
 press.position.copy(anvil);press.add(wheel,ram);wheel.position.set(0,3.29,0);
 const iron='#253347',bronze='#b65b26',rim='#ffc665',hot='#ff7824';
 const mats=new Map();
 function part(parent,geometry,color,x,y,z){
  if(!mats.has(color))mats.set(color,new THREE.ShaderMaterial({
   transparent:true,depthWrite:true,
   uniforms:{base:{value:new THREE.Color(color)},heat:{value:color===hot?1:0}},
   vertexShader:`varying vec3 N,P,local;varying float height;
    void main(){
     vec4 pos=modelViewMatrix*vec4(position,1.);
     height=(modelMatrix*vec4(position,1.)).y;P=pos.xyz;N=normalMatrix*normal;local=position;
     gl_Position=projectionMatrix*pos;
    }`,
   fragmentShader:`varying vec3 N,P,local;varying float height;
    uniform vec3 base;uniform float heat;
    void main(){
     if(height<0.)discard;
     vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
     float grain=fract(sin(dot(floor(local.xy*390.),vec2(12.9898,78.233)))*43758.54);
     float brushed=sin(local.y*531.+grain*1.5)*.042+grain*.084;
     float key=max(0.,dot(n,normalize(vec3(-.57,.81,.38))));
     float stripe=pow(max(0.,1.-abs(r.y-.32+r.x*.34)),13.);
     float edge=pow(1.-max(0.,dot(v,n)),3.);
     vec3 metal=base*(.13+.62*key+brushed)+vec3(.94,.72,.42)*stripe*.75;
     metal+=vec3(.46,.7,.87)*edge*.61+base*max(0.,-r.y)*.35;
     metal+=min(heat,1.)*vec3(.96,.34,.03)+max(0.,heat-1.)*vec3(.08,.14,.07);
     gl_FragColor=vec4(metal,1.);
    }`
  }));
  const o=new THREE.Mesh(geometry,mats.get(color));parent.add(o);
  o.position.set(x,y,z);o.renderOrder=3100;return o;
 }
 const box=(parent,x,y,z,w,h,d,col)=>part(parent,new THREE.BoxGeometry(w,h,d),col,x,y,z);
 const drum=(parent,y,r,h,col)=>part(parent,new THREE.CylinderGeometry(r,r,h,12),col,0,y,0);
 const shadow=plate(T3.glowTex,150);
 shadow.material.color.set('#130805');shadow.scale.set(4.1,3.2,1);shadow.rotation.x=-Math.PI/2;
 shadow.position.y=.015;press.add(shadow);
 // 鍛床及雙導軌
 for(const [y,r,h,col] of [[.11,1.09,.22,iron],[.24,1.01,.06,rim],[.31,.89,.09,bronze],[.38,.74,.06,hot]])drum(press,y,r,h,col);
 for(const side of [-1,1]){
  box(press,.85*side,1.68,-.31,.16,2.93,.25,bronze);
  box(press,.85*side,1.69,-.16,.062,2.68,.06,rim);
  for(const y of [.48,2.86,3.15])box(press,.85*side,y,-.31,.33,.15,.41,iron);
 }
 for(const [r,tint,tube] of [[.91,bronze,.12],[.83,rim,.037],[.67,hot,.03],[.31,rim,.048]]){
  part(wheel,new THREE.TorusGeometry(r,tube,8,48),tint,0,0,.09);
 }
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10;
  box(wheel,Math.sin(a)*1.03,Math.cos(a)*1.03,0,.16,.18,.23,i%5?bronze:rim).rotation.z=-a;
  if(i%4===0)box(wheel,Math.sin(a)*.46,Math.cos(a)*.46,0,.13,.87,.12,rim).rotation.z=-a;
 }
 const hub=part(wheel,new THREE.CylinderGeometry(.29,.29,.29,12),iron,0,0,.09);
 hub.rotation.x=Math.PI/2;
 const cap=part(wheel,new THREE.CylinderGeometry(.18,.18,.33,6),bronze,0,0,.13);
 cap.rotation.x=Math.PI/2;
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,dx=Math.cos(a),dy=Math.sin(a);
  const bolt=part(wheel,new THREE.CylinderGeometry(.049,.049,.09,6),rim,.93*dx,.93*dy,.191);
  bolt.rotation.x=Math.PI/2;
  box(ram,.553*dx,.12,.553*dy,.069,.23,.07,bronze).rotation.y=-a;
  box(press,1.066*dx,.11,1.066*dy,.083,.19,.087,bronze).rotation.y=-a;
 }
 for(const side of [-1,1]){
  const pipe=part(press,new THREE.CylinderGeometry(.095,.095,2.35,10),iron,1.08*side,1.54,-.27);
  for(const y of [.46,.63,2.33,2.6])part(press,new THREE.CylinderGeometry(.124,.124,.084,12),rim,pipe.position.x,y,-.27);
 }
 const pin=part(wheel,new THREE.CylinderGeometry(.134,.134,.38,12),rim,0,.62,.32);
 pin.rotation.x=Math.PI/2;
 const rod=box(press,0,0,.38,.18,1,.14,bronze);
 for(const [y,r,h,col] of [[.51,.22,.67,rim],[.31,.51,.15,bronze],[.12,.56,.23,iron],[-.04,.58,.09,hot],[-.18,.64,.19,bronze],[-.31,.66,.07,rim]])drum(ram,y,r,h,col);
 // 同一剛體上的固定零件按材質合批。連桿、活塞、曲柄仍各自運動。
 for(const group of [press,wheel,ram])for(const mat of mats.values()){
  const parts=group.children.filter(m=>m.material===mat&&m!==rod);
  if(parts.length<2)continue;
  const pos=[],norm=[];
  for(const m of parts){
   m.updateMatrix();
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
   g.applyMatrix4(m.matrix);
   pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
   group.remove(m);g.dispose();if(g!==m.geometry)m.geometry.dispose();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  const fixed=new THREE.Mesh(geo,mat);fixed.renderOrder=3100;group.add(fixed);
 }
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const look=base.clone(),eye=base.clone();
 cfFx(press,duration,k=>{
  if(T3.mode!=='battle'||actorOf(c)!==actor)return;
  const t=k*duration,e=(s,d)=>ease((t-s)/d),rise=e(.86,1.28),exit=e(4.69,.81);
  press.position.y=-4.52*(1-rise+exit);
  press.rotation.y=.32-.54*e(1.45,2.74);
  // 曲柄銷與活塞只有一條定長連桿。最後一次鎖在上死點，再落錘。
  const rev=e(1.67,.71)+e(2.38,.43)+e(2.81,.43);
  const angle=Math.PI*(1+2*rev+e(3.24,.59)+e(3.96,.32)+.19*Math.sin((t-hitAt)*18)*e(hitAt,.08)*(1-e(4.36,.38)));
  wheel.rotation.z=angle;
  const x=-.62*Math.sin(angle),y=3.29+.62*Math.cos(angle),joint=y-Math.sqrt(1.19**2-x*x);
  ram.position.y=joint-.72;
  rod.position.set(x/2,(y+joint)/2,.38);rod.scale.y=1.19;rod.rotation.z=Math.atan2(-x,y-joint);
  mats.get(hot).uniforms.heat.value=.75+1.8*e(2.21,1.81)+2*Math.exp(-Math.abs(t-hitAt)*12);
  // 視線由掌心轉向曲柄，跟著錘頭下壓，再回到隊伍。
  if(reduce)return;
  const cam=T3.cam,track=e(.88,1.41),wind=e(3.19,.69),slam=e(3.94,.39),out=e(4.34,.93);
  look.lerpVectors(base,anvil,track);
  look.y=1.54+.55*track+.18*wind-1.2*slam+.38*out;
  look.x-=.25+.56*track;
  eye.copy(look);eye.x+=-1.1+2.45*e(.08,2.3)-2.06*e(2.36,2.04);
  eye.y+=.46-.94*track+1.25*slam;
  eye.z+=2.56+3.84*track-.67*wind+.27*slam+Math.max(0,1.4-cam.aspect)*2.6;
  const weight=e(0,.62)*(1-e(4.42,1.06));
  cam.position.lerp(eye,weight);
  cam.lookAt(T3.camLook.clone().lerp(look,weight));cam.rotateZ(.054*Math.sin(t*2.1)*weight);cam.updateMatrixWorld();
 },3100);
 cue(c,.86,()=>{cfFlash(cfHand(c,'R'),brass,1,.37);steam(anvil,1.12,9);});
 for(const t of [2.38,2.81,3.24,hitAt])cue(c,t,()=>{
  const p=at(anvil,0,.43,.26),final=t===hitAt;
  cfBurst(p,brass,final?46:13,final?4.6:2.55,.092);
  cfFlash(p,copper,final?3:.91,.21);hoop(p,brass,final?4.2:1.26,.46,true);
  for(const side of [-1,1])steam(at(anvil,side*1.08,2.73,-.27),.49,final?8:3);
  if(final)steam(p,2.7,17);
 });
 cue(c,hitAt,()=>{
  const p=point(c,.3);if(!p)return;
  sfx('boilerVent');steam(p,2.3,14);hoop(at(p,0,-.37),copper,2.31,.83,true);threeShake(.35);
 });
}
CHARFX.stone={
 ...base,frame,
 get stageOnly(){return wear()||base.stageOnly;},
 get ultWait(){return wear()&&art&&vfxOn()?hitAt*1000:base.ultWait;},
 get ultRecovery(){return wear()&&art&&vfxOn()?(duration-hitAt)*1000:base.ultRecovery;},
 cast:{...base.cast,stS1:c=>wear()?construct(c):base.cast.stS1(c),
  stS2:c=>wear()?charge(c):base.cast.stS2(c),stUlt:c=>wear()?cinematic(c):base.cast.stUlt(c)},
 hit(c,t,opt,hurt){
  if(!wear())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p||!opt.quake)return false;
  if(opt.label!=='替代工程'&&cfOnce('boilerCounter',190/timeScale()))stagePlay(c,'boiler:counter');
  hammer(c,p,hasBuff(c,'stUlt')?3:1,hurt);return true;
 },
 finish(c,t){
  if(!wear())return base.finish(c,t);
  const p=point(t);if(!p)return false;
  hammer(c,p,3,()=>stagePlay(t,'crit'));return true;
 }
};
})();

;
'use strict';
(()=>{
const base=CHARFX.stone,key='stone_chess',wear=()=>skinOf('stone')===key;
const {at,point,cue,motion,sat}=Choreo;
const gold='#ffce70',red='#f13554',ground=.046;
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
const powered=c=>c?.alive&&hasBuff(c,'stUlt');
const mobile=()=>innerWidth<=820||innerHeight<=520;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const effects=new Set();
// 棋具由本檔持有。舞台會 dispose T3.fx 內的幾何，因此只透過舞台 hook 更新。
function play(c,group,life,step,cleanup){
 const actor=actorOf(c);
 if(!actor||T3.mode!=='battle')return;
 T3.scene.add(group);
 effects.add({actor,c,group,life:cfLife(life),time:0,step,cleanup});
 step(0);
}
T3.hooks.push(dt=>{
 for(const fx of effects){
  fx.time+=dt;
  if(fx.time>=fx.life||T3.mode!=='battle'||actorOf(fx.c)!==fx.actor){
   T3.scene.remove(fx.group);effects.delete(fx);fx.cleanup?.();
  }else fx.step(fx.time/fx.life);
 }
});

let assets;
const stoneGLSL=`
 float hash(vec3 p){p=fract(p*.3183099+vec3(.17,.53,.81))*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);
 }
 float veins(vec3 p){
  float n=noise(p*2.4),fine=noise(p*9.4);
  float band=abs(sin(7.7*p.y+3.2*p.x+4.4*p.z+5.4*n+fine*.75));
  return (1.-smoothstep(.025,.32,band))*(.32+.68*n);
 }
 // 以反射向量取樣虛擬棚燈，一面中性柔光，另一面是夕陽金光。
 vec3 environment(vec3 r,float gloss){
  float soft=pow(max(0.,dot(r,normalize(vec3(-.52,.76,.52)))),gloss);
  float rim=pow(max(0.,dot(r,normalize(vec3(.62,.41,-.69)))),gloss*.66);
  float strip=exp(-abs(r.x+.22)*32.)*smoothstep(-.08,.44,r.y)*smoothstep(.05,.48,r.z);
  return vec3(.035,.042,.055)+soft*vec3(1.25,1.20,1.08)+rim*vec3(1.78,.88,.32)+strip*vec3(.62,.67,.72);
 }`;
const surfaceVertex=`
 varying vec3 localP,worldP,viewN;
 void main(){
  localP=position;worldP=(modelMatrix*vec4(position,1.)).xyz;
  viewN=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
 }`;
function stoneMaterial(kind){
 return new THREE.ShaderMaterial({
  transparent:true,uniforms:{kind:{value:kind},mist:{value:0},clipFloor:{value:0}},vertexShader:surfaceVertex,
  fragmentShader:`
   varying vec3 localP,worldP,viewN;uniform float kind,mist,clipFloor;
   ${stoneGLSL}
   void main(){
    if(clipFloor>.5&&worldP.y<.037)discard;
    vec3 n=normalize((vec4(viewN,0.)*viewMatrix).xyz),v=normalize(cameraPosition-worldP);
    vec3 r=reflect(-v,n);
    float light=max(0.,dot(n,normalize(vec3(-.48,.81,.33))));
    float edge=pow(1.-max(0.,dot(v,n)),3.);
    float vein=veins(localP);
    vec3 diffuse,reflection;
    if(kind<.5){
     diffuse=mix(vec3(.005,.007,.012),vec3(.017,.023,.032),vein)*(.56+light);
     reflection=environment(r,35.)*(.17+edge*.42);
     reflection+=vec3(.33,.16,.053)*edge*smoothstep(-.35,.83,n.x-n.z);
    }else if(kind<1.5){
     diffuse=mix(vec3(.76,.68,.53),vec3(.38,.33,.25),vein*.43)*(.57+.43*light);
     reflection=environment(r,27.)*(.065+edge*.11);
    }else if(kind<2.5){
     diffuse=vec3(.093,.043,.009)*(.25+.75*light);
     reflection=environment(r,23.)*vec3(.92,.57,.21)*(.92+edge*.25);
    }else{
     diffuse=vec3(.11,.023,.012)*(.6+light);
     reflection=environment(r,18.)*.15;
    }
    vec3 color=diffuse+reflection;
   float haze=mist*smoothstep(4.,20.,distance(cameraPosition,worldP));
    color=mix(color,vec3(.23,.115,.112),haze);
    gl_FragColor=vec4(color,1.);
    #include <encodings_fragment>
   }`
 });
}
// 將同材質零件合成一個網格，保留每塊零件的曲面法線。
function combine(parts){
 const positions=[],normals=[],indices=[];
 for(const g of parts){
  const {position,normal}=g.attributes,offset=positions.length/3;
  for(let i=0;i<position.count;i++){
   positions.push(position.getX(i),position.getY(i),position.getZ(i));
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
  }
  if(g.index)for(const i of g.index.array)indices.push(offset+i);
  else for(let i=0;i<position.count;i++)indices.push(offset+i);
  g.dispose();
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 g.setIndex(indices);return g;
}
const foot=[[0,0],[.34,0],[.35,.055],[.32,.105],[.258,.15],[.249,.21]];
const kingProfile=[...foot,[.204,.253],[.146,.32],[.115,.47],[.13,.65],[.174,.79],[.157,.855],
 [.183,.91],[.215,.96],[.197,1.015],[.128,1.065],[0,1.065]];
const lathe=(profile,n=16)=>new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),n);
const box=(x,y,z,w,h,d)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const oval=(x,y,z,w,h,d,tilt=0,n=12)=>new THREE.SphereGeometry(1,n,8).scale(w,h,d).rotateZ(tilt).translate(x,y,z);
const ring=(y,r,w)=>new THREE.TorusGeometry(r,w,5,16).rotateX(Math.PI/2).translate(0,y,0);
function loft(sections,n=12){
 const vertices=[],faces=[];
 sections.forEach(([x,y,z,rx,rz,tilt],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,f=Math.cos(a)*rx;
   vertices.push(x+f*Math.cos(tilt),y+f*Math.sin(tilt),z+rz*Math.sin(a));
   if(i){
    const p=(i-1)*n+j,q=(i-1)*n+(j+1)%n;
    faces.push(p,p+n,q,q,p+n,q+n);
   }
  }
 });
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(faces);g.computeVertexNormals();
 return g;
}
function horse(){
 const neck=loft([[-.045,.53,0,.17,.14,0],[-.04,.67,0,.22,.179,0],[-.108,.82,0,.185,.164,.23],
  [-.12,1.014,0,.16,.142,.3],[-.021,1.18,0,.147,.116,-.07],[.055,1.25,0,.06,.078,0],[.06,1.268,0,0,0,0]]);
 // 鼻樑和下顎向前收窄，眼窩及鼻孔放在口鼻兩側。
 const stone=[lathe([...foot,[.216,.252],[.139,.324],[.111,.467],[.161,.54],[.19,.574],[0,.574]]),neck,
  oval(.112,1.105,0,.197,.124,.133,-.54),oval(.249,.994,0,.158,.075,.093,-.58),
  oval(.326,.954,0,.083,.07,.105,-.33),oval(.143,1.024,0,.119,.1,.137,.28)];
 const goldParts=[ring(.061,.337,.012),ring(.225,.234,.015),ring(.54,.163,.019)];
 const dark=[];
 for(const z of [-1,1]){
  stone.push(oval(.026,1.275,z*.086,.046,.137,.039,-.24,9));
  dark.push(oval(.036,1.308,z*.104,.022,.071,.023,-.24,8),
   oval(.113,1.14,z*.112,.061,.039,.024,-.39,9),oval(.36,.977,z*.087,.029,.022,.015,-.55,8));
  goldParts.push(oval(.119,1.139,z*.128,.022,.018,.011,0,8));
 }
 stone.push(loft([[-.19,.56,0,.06,.075,0],[-.268,.72,0,.107,.121,.36],[-.265,.93,0,.10,.122,.26],
  [-.208,1.104,0,.096,.101,-.25],[-.115,1.22,0,.08,.066,-.55],[-.036,1.248,0,0,0,0]]));
 for(let i=0;i<5;i++)goldParts.push(oval(-.293+.008*i*i,.71+.103*i,0,.044,.025,.127-.009*i,.24,8));
 return [combine(stone),combine(goldParts),combine(dark)];
}
motion('court:place',.88,[[.21,{head:-.11,armLL:.26,handL:.19}],[.48,{spine:-.064,armLL:-.36,handL:-.38,skirt:.09,glow:.6}],[.73,{armLL:-.16,handL:.11}]]);
motion('court:order',.68,[[.22,{armLL:-.17,head:-.08}],[.47,{armLL:.33,handL:.31,head:.07,glow:.6}],[.7,{armLL:.14,handL:-.18}]]);
motion('court:mate',4.6,[[.11,{head:-.11,armLL:-.19}],[.21,{armLL:.36,handL:.17,head:.06,glow:.7}],[.42,{armLL:.15,skirt:.14,y:.11}],[.64,{armLL:.27,handL:.16}],[.72,{armLL:-.29,handL:-.4,head:-.08,glow:1}],[.84,{armLL:-.13,head:.06}]]);
function flatMaterial(fragment,options={}){
 return new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{amount:{value:0},phase:{value:0},size:{value:1}},
  vertexShader:`varying vec2 uvP;void main(){uvP=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 uvP;uniform float amount,phase,size;void main(){${fragment}}`,...options
 });
}
function loadAssets(){
 if(assets)return assets;
 const rookFoot=[lathe([...foot,[.218,.245],[0,.245]]),combine([ring(.06,.344,.013),ring(.211,.25,.012)])];
 const rookTower=[lathe([[0,.241],[.222,.241],[.229,.292],[.177,.345],[.17,.525],[.216,.674],[0,.674]]),
  combine([ring(.282,.219,.014),ring(.65,.205,.017)])];
 const merlons=Array.from({length:6},(_,i)=>box(0,.807,.221,.145,.17,.111).rotateY(i*Math.PI/3));
 const rookTop=[combine([lathe([[0,.671],[.224,.671],[.27,.702],[.27,.752],[.194,.755],[.194,.716],[0,.716]]),...merlons]),
  ring(.751,.268,.012)];
 const rookParts=[rookFoot,rookTower,rookTop];
 const king=[lathe(kingProfile),combine([ring(.057,.344,.014),ring(.224,.237,.014),ring(.896,.18,.014)])];
 const crown=combine([box(0,-.015,0,.091,.306,.087),box(0,.03,0,.298,.081,.093)]);
 const knight=horse();
 const rook=[0,1].map(i=>combine(rookParts.map(parts=>parts[i].clone())));
 const geometry={rook:[rook],tower:rookParts,king:[king,[null,crown]],knight:[knight]};
 const unitPlane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const reflection=new THREE.ShaderMaterial({
  transparent:true,side:THREE.DoubleSide,depthWrite:false,
  uniforms:{amount:{value:0},tint:{value:new THREE.Color()}},
  vertexShader:`
   varying float height,valid,haze;
   void main(){
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    height=p.y-.046;valid=step(.07,cameraPosition.y);
    haze=1.-smoothstep(7.,22.,distance(cameraPosition,p));
    float f=(cameraPosition.y-.046)/max(.05,cameraPosition.y-.046+height);
    p=mix(cameraPosition,vec3(p.x,.046-height,p.z),clamp(f,0.,1.));
    p.y=.048;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float height,valid,haze;uniform float amount;uniform vec3 tint;
   void main(){
    float fade=exp(-max(0.,height)*1.9)*smoothstep(-.025,.03,height)*valid;
    gl_FragColor=vec4(tint,amount*fade*haze);
   }`
 });
 const shadow=flatMaterial(`
  float d=length((uvP-.5)*2.);
  gl_FragColor=vec4(.048,.023,.022,amount*exp(-4.5*d*d)*(1.-smoothstep(.65,1.,d)));
 `);
 const grid=flatMaterial(`
  vec2 p=(uvP-.5)*size,c=floor(p+.5),q=abs(fract(p+.5)-.5);
  float wave=smoothstep(-.5,.12,phase-abs(c.x)-abs(c.y));
  float stroke=smoothstep(.445,.475,max(q.x,q.y))*(1.-smoothstep(.476,.499,max(q.x,q.y)));
  gl_FragColor=vec4(1.,.67,.26,amount*wave*(.16+.54*stroke));
 `,{blending:THREE.AdditiveBlending});
 const pulse=flatMaterial(`
  float d=length((uvP-.5)*2.);
  float w=d-phase*.78-.08;
  float glow=exp(-w*w*1300.)+.24*exp(-w*w*130.);
  gl_FragColor=vec4(1.,.68,.29,amount*glow*(1.-smoothstep(.83,1.,d)));
 `,{blending:THREE.AdditiveBlending});
 const crack=cfTex('stoneChessCrack',128,128,(g,w,h)=>{
  g.translate(w/2,h/2);g.lineJoin='miter';g.lineCap='round';
  const paths=[[[0,0],[-12,9],[-15,23],[-46,38],[-55,54]],[[0,0],[14,4],[22,19],[46,22],[59,42]],
   [[0,0],[4,-11],[22,-21],[30,-37],[49,-53]],[[0,0],[-16,-8],[-29,-24],[-51,-33]],
   [[-29,-24],[-36,-43],[-30,-54]],[[-15,23],[-3,32],[3,54]],[[22,19],[34,10],[54,6]]];
  for(const [color,width] of [['#251620',5],['#ffd476',1.6]]){
   g.strokeStyle=color;g.lineWidth=width;
   for(const path of paths){
    g.beginPath();for(const [x,y] of path)g.lineTo(x,y);g.stroke();
   }
  }
 });
 const cracks=flatMaterial('',{uniforms:{amount:{value:0},map:{value:crack}},fragmentShader:`
  varying vec2 uvP;uniform float amount;uniform sampler2D map;
  void main(){vec4 ink=texture2D(map,uvP);gl_FragColor=vec4(ink.rgb,ink.a*amount);}
 `});
 assets={geometry,crown,unitPlane,reflection,shadow,grid,pulse,cracks,stone:[0,1,2,3].map(stoneMaterial)};
 return assets;
}
function uniforms(mesh,values){
 const names=Object.keys(values);
 mesh.onBeforeRender=()=>{
  for(const name of names)mesh.material.uniforms[name].value=values[name];
  mesh.material.uniformsNeedUpdate=true;
 };
 return values;
}
function piece(kind,white=false,order=3320,haze=0,clipFloor=0){
 const a=loadAssets(),root=new THREE.Group(),parts=[];
 for(const [i,geos] of a.geometry[kind].entries()){
  const group=new THREE.Group();root.add(group);parts.push(group);
  if(kind==='king'&&i===1)group.position.y=1.19;
  geos.forEach((geo,j)=>{
   if(!geo)return;
   const m=new THREE.Mesh(geo,a.stone[j===0?Number(white):j+1]);
   m.renderOrder=order;group.add(m);uniforms(m,{mist:haze,clipFloor});
  });
 }
 return {root,parts,white};
}
function plane(mat,order){
 const m=new THREE.Mesh(loadAssets().unitPlane,mat);m.renderOrder=order;return m;
}
function onGround(group,token,reflect=true){
 const a=loadAssets(),shadow=plane(a.shadow,31),shade=uniforms(shadow,{amount:0});
 group.add(shadow);
 // 使用同一個輪廓的鏡像頂點，沿視線投到棋盤上，沒有額外的場景 render。
 const reflections=token.parts.flatMap(part=>{
  if(!reflect||!part.children[0])return [];
  const source=part.children[0];
  const mesh=new THREE.Mesh(source.geometry,a.reflection);mesh.frustumCulled=false;mesh.renderOrder=24;
  const values=uniforms(mesh,{amount:0,tint:new THREE.Color(token.white?'#dec5a5':'#140e1c')});
  group.add(mesh);return [{mesh,source,values}];
 });
 return (scale,alpha=1,reflectNow=true)=>{
  const root=token.root,height=Math.max(0,root.position.y-ground);
  shadow.position.copy(root.position);shadow.position.y=.052;
  shadow.scale.set(scale*(1.05+height*.3),1,scale*(.83+height*.3));
  shade.amount=alpha*.85*Math.exp(-height*2.5);
  shadow.visible=root.visible&&scale>.02;
  root.updateWorldMatrix(true,true);
  for(const {mesh,source,values} of reflections){
   // 棋盤群組在 actor.extra 底下，將棋子的世界矩陣換回群組座標。
   mesh.matrixAutoUpdate=false;
   mesh.matrix.copy(group.matrixWorld).invert().multiply(source.matrixWorld);
   mesh.visible=reflectNow&&root.visible&&source.parent.visible&&scale>.02;
   values.amount=alpha*.21*Math.exp(-height*.8);
  }
 };
}
function court(a){
 const group=new THREE.Group();
 // 遠景的雲層緩慢掠過，棋盤在世界座標中隨相機產生透視。
 const shared=loadAssets();
 const skyMaterial=shared.sky||(shared.sky=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,uniforms:{time:{value:0},fade:{value:0},aspect:{value:1.7}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 v;uniform float time,fade,aspect;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.1,287.5)))*43758.54);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  void main(){
   vec2 p=v-vec2(.64,.76);p.x*=aspect;float d=length(p);
   vec2 q=v*vec2(4.1*aspect,12.)+vec2(time*.08,0.);
   float n=noise(q)*.52+noise(q*2.2)*.29+noise(q*5.)*.13+noise(q*12.)*.06;
   vec3 col=mix(vec3(.103,.064,.2),vec3(.94,.47,.32),exp(-d*4.));
   col+=vec3(1.,.81,.46)*(.84*(1.-smoothstep(.085,.088,d))+.65*exp(-abs(d-.126)*600.)+.35*exp(-abs(d-.152)*500.));
   col=mix(col,vec3(.97,.81,.68)*n,smoothstep(.41,.71,n+.67-v.y));
   gl_FragColor=vec4(col,fade);
  }`
 }));
 const sky=new THREE.Mesh(shared.skyPlane||(shared.skyPlane=new THREE.PlaneGeometry(2,2)),skyMaterial);
 sky.frustumCulled=false;sky.renderOrder=9;group.add(sky);
 const skyFade=uniforms(sky,{time:0,fade:0,aspect:1.7});
 const floorMaterial=shared.floor||(shared.floor=new THREE.ShaderMaterial({
  transparent:true,uniforms:{fade:{value:0}},vertexShader:surfaceVertex,
  fragmentShader:`
   varying vec3 worldP;uniform float fade;
   ${stoneGLSL}
   void main(){
    vec2 p=worldP.xz*.8,cell=floor(p),q=abs(fract(p)-.5);
    float white=mod(cell.x+cell.y,2.),grain=veins(vec3(p.x,p.y,white*.82));
    vec3 black=mix(vec3(.027,.019,.034),vec3(.075,.057,.079),grain);
    vec3 cream=mix(vec3(.46,.328,.22),vec3(.28,.196,.139),grain);
    vec3 stone=mix(black,cream,white);
    float border=smoothstep(.462,.47,max(q.x,q.y))*(1.-smoothstep(.48,.489,max(q.x,q.y)));
    stone=mix(stone,vec3(.55,.295,.095),border*.64);
    vec3 v=normalize(cameraPosition-worldP);
    stone+=environment(reflect(-v,vec3(0,1,0)),14.)*(.09+.22*pow(1.-abs(v.y),4.));
    float d=distance(cameraPosition,worldP),haze=smoothstep(8.,24.,d);
    float alpha=fade*(1.-smoothstep(17.,26.,d));
    if(alpha<.012)discard;
    gl_FragColor=vec4(mix(stone,vec3(.19,.102,.104),haze),alpha);
    #include <encodings_fragment>
   }`
 }));
 const floor=plane(floorMaterial,15),floorFade=uniforms(floor,{fade:0});
 floor.position.y=.035;floor.scale.set(36,1,36);group.add(floor);
 const army=Array.from({length:8},(_,i)=>{
  const pawn=piece(i%3?'rook':'knight',i>3,64,.97),m=pawn.root;
  m.position.set((i-3.5)*2,ground,-5-Math.abs(i-3.5)*.5);
  m.rotation.y=i<4?.45:Math.PI+.45;
  group.add(m);
  return {m,grounding:onGround(group,pawn,i>=2&&i<=5)};
 });
 a.extra.add(group);
 return {group,skyFade,floorFade,army};
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 const c=findAlly('stone'),t=a.anim.t,act=a.anim.act;
 if(!a.court){
  a.court=court(a);a.court.fade=0;
  a.token=piece('king').root;a.group.add(a.token);
  rigLoad('stone_throne').then(r=>{
   a.seat=r;a.group.add(r.mesh);r.mesh.visible=false;
   // 王座保持剛性，只有伸出的手肘及腕部參與下令。
   const m=r.meshes[0],{uv,skinWeight:w,skinIndex:id}=m.geometry.attributes;
   for(let i=0;i<uv.count;i++){
    const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
    const arm=ease((x-731)/85)*ease((y-361)/73)*ease((561-y)/59),hand=ease((x-819)/46);
    id.setXYZW(i,...['root','armLL','handL'].map(n=>m.skeleton.bones.indexOf(r.bones[n])),0);
    w.setXYZW(i,1-arm,arm*(1-hand),arm*hand,0);
   }
   w.needsUpdate=id.needsUpdate=true;
  }).catch(err=>console.warn('王座',err));
 }
 const f=a.court,active=powered(c),mate=act?.kind==='court:mate'?act.t:0;
 const seated=!!(a.seat&&!a.anim.dead&&(active||mate>1.85));
 f.fade=sat(f.fade+(active||mate>.48?1:-1)*dt*timeScale()*2);f.group.visible=f.fade>0;
 f.group.position.set(-a.extra.position.x,0,-a.extra.position.z);
 f.skyFade.time=t;f.skyFade.aspect=innerWidth/Math.max(1,innerHeight);f.skyFade.fade=f.fade;
 f.floorFade.fade=f.fade;
 const small=mobile();
 if(f.group.visible)f.army.forEach(({m,grounding},i)=>{
  const rise=ease((f.fade-.04*(i%4))/.87);
  m.visible=rise>.01;m.scale.setScalar(2.55*rise);
  grounding(2.55*rise,f.fade*(small?.52:.7),!small||i===2||i===5);
 });
 const b=a.rig.bones;
 if(!act&&!a.anim.dead){
  b.head.rotation.z+=.058*Math.sin(t*1.4);
  b.armLL.rotation.z+=.096*Math.sin(t*2);
  b.handL.rotation.z+=.14*Math.cos(t*2);
  b.skirt.rotation.z+=.045*Math.sin(t*1.7);
 }
 a.rig.mesh.visible=!seated;
 if(a.seat)a.seat.mesh.visible=seated;
 if(seated){
  const r=a.seat;
  r.mesh.position.y=.07+.033*Math.sin(t*2);
  r.mesh.scale.setScalar(1.08);
  r.bones.armLL.rotation.z=b.armLL.rotation.z*.8;r.bones.handL.rotation.z=b.handL.rotation.z;
  r.uni.uFlash.value=a.rig.uni.uFlash.value;
  r.meshes[0].renderOrder=a.rig.meshes[0].renderOrder;
 }
 a.token.visible=!a.anim.dead&&(!act||mate>0&&mate<.85);
 const hand=(seated?a.seat:a.rig).bones.handL;
 a.group.worldToLocal(hand.getWorldPosition(a.token.position));
 a.token.position.x+=.045;a.token.position.y+=.049+.013*Math.sin(t*3);a.token.position.z+=.08;
 a.token.scale.setScalar(.11);a.token.rotation.y=t*1.7;
}
function groundLight(group,p,material,width,cells=1){
 const mesh=plane(material,33),v=uniforms(mesh,{amount:0,phase:0,size:cells});
 mesh.position.set(p.x,.061,p.z);mesh.scale.set(width,1,width);group.add(mesh);
 return (phase,alpha)=>{mesh.visible=alpha>.005;v.amount=alpha;v.phase=phase;};
}
function dust(group,p,width){
 const a=loadAssets();
 if(!a.dust){
  const seed=[];
  for(let i=0;i<24;i++)seed.push((i*.61803399)%1,i/24,(i*.373)%1);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(seed,3));
  const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{phase:{value:0},spread:{value:1},pixels:{value:1}},
   vertexShader:`
    uniform float phase,spread,pixels;varying float alpha;
    void main(){
     float angle=position.x*6.283185,life=clamp(phase,0.,1.);
     float radius=spread*(.34+life*(.54+.27*position.y));
     vec3 p=vec3(cos(angle)*radius,life*(.78+.57*position.z)-life*life,sin(angle)*radius);
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp((.5+life)*(18.+position.z*14.)*pixels/max(1.,-v.z),1.,36.);
     alpha=(1.-life)*smoothstep(0.,.12,life)*(.34+.31*position.z);
    }`,
   fragmentShader:`
    varying float alpha;
    void main(){
     float d=length(gl_PointCoord-.5)*2.;
     gl_FragColor=vec4(.78,.61,.43,alpha*exp(-3.*d*d)*(1.-smoothstep(.75,1.,d)));
    }`
  });
  a.dust={geometry,material};
 }
 const mesh=new THREE.Points(a.dust.geometry,a.dust.material);
 mesh.position.set(p.x,ground+.038,p.z);mesh.renderOrder=3490;mesh.frustumCulled=false;
 const v=uniforms(mesh,{phase:0,spread:width,pixels:1});group.add(mesh);
 return k=>{mesh.visible=k>0&&k<1;v.phase=sat(k);v.pixels=T3.renderer.getPixelRatio();};
}
function build(c){
 stagePlay(c,'court:place');
 const p=point(c,0);if(!p)return;
 const group=new THREE.Group(),a=loadAssets();
 const tiles=groundLight(group,at(p,0,0,.65),a.grid,3.6,3);
 const towers=[-1,1].map(d=>{
  const token=piece('tower',d<0,3320,0,1),root=token.root;
  root.position.set(p.x+1.08*d,ground,p.z+.71);group.add(root);
  return {token,grounding:onGround(group,token,!mobile()||d===1),dustUp:dust(group,root.position,.63)};
 });
 for(const t of [.23,.38,.53])cue(c,t,()=>sfx('boilerLatch'));
 play(c,group,.9,k=>{
  const t=.9*k,exit=ease((t-.72)/.18);
  tiles(3.7*ease(t/.32),.84*(1-exit));
  towers.forEach(({token,grounding,dustUp},i)=>{
   const delay=.038*i,root=token.root,scale=1.93;
   root.scale.setScalar(scale);root.position.y=ground-2.2*exit;
   token.parts.forEach((section,j)=>{
    const u=(t-delay-.15*j)/.23,rise=1-(1-sat(u))**3;
    const settle=Math.max(0,u-.82);
    const recoil=Math.sin(settle*16)*Math.exp(-settle*14)*.09;
    section.visible=u>0;
    section.position.y=-(.31+j*.34)*(1-rise)+recoil;
    section.scale.set(1+.07*recoil,1-.44*recoil,1+.07*recoil);
   });
   grounding(scale,ease(t/.18)*(1-exit));dustUp((t-delay-.42)/.44);
  });
 });
}
function exchangePath(p,d,k,height,pos){
 return pos.set(p.x+d*(1.10-2.20*k),ground+height*Math.sin(Math.PI*k),p.z+.75+d*.54*Math.sin(Math.PI*k));
}
function trail(group,p,d){
 const a=loadAssets();
 if(!a.trail){
  const geometry=new THREE.PlaneGeometry(1,1,24,1);
  const material=flatMaterial(`
   float edge=1.-smoothstep(.07,.5,abs(uvP.y-.5));
   float tail=smoothstep(max(-.08,phase-.67),phase-.23,uvP.x);
   float head=1.-smoothstep(phase-.035,phase+.01,uvP.x);
   gl_FragColor=vec4(1.,.65,.2,amount*edge*tail*head);
  `,{blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:`
   varying vec2 uvP;uniform float size;
   void main(){
    uvP=uv;
    float s=sin(3.141593*uv.x);
    vec3 p=vec3(size*(1.10-2.20*uv.x),.08+s*.13,.75+size*.54*s+(uv.y-.5)*.25);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`});
  a.trail={geometry,material};
 }
 const m=new THREE.Mesh(a.trail.geometry,a.trail.material);m.position.copy(p).setY(0);
 m.renderOrder=3400;m.frustumCulled=false;group.add(m);
 const v=uniforms(m,{amount:0,phase:0,size:d});
 return (phase,amount)=>{v.phase=phase;v.amount=amount;};
}
function castle(c){
 stagePlay(c,'court:order');
 const p=point(c,0);if(!p)return;
 const a=loadAssets(),group=new THREE.Group();
 const tokens=['king','rook'].map((kind,i)=>{
  const d=i===0?1:-1,token=piece(kind,i===0,3320,0,1);
  group.add(token.root);
  const end=exchangePath(p,d,1,0,new THREE.Vector3());
  return {d,token,grounding:onGround(group,token,!mobile()||i===0),trace:trail(group,p,d),
   mark:groundLight(group,end,a.grid,1.27),ring:groundLight(group,end,a.pulse,1.8),dustUp:dust(group,end,.55)};
 });
 cue(c,.48,()=>sfx('boilerHammer'));
 play(c,group,.7,k=>{
  const t=k*.7,swap=ease((t-.10)/.38),exit=ease((t-.58)/.12),pop=ease(t/.13);
  const land=sat((t-.48)/.22);
  for(const {d,token,grounding,trace,mark,ring,dustUp} of tokens){
   const root=token.root,scale=1.76*pop*(1-.25*exit);
   exchangePath(p,d,swap,d>0?.51:.23,root.position);
   root.position.y-=1.65*exit;
   root.rotation.set(0,.57*d*(1-2*swap),d*.21*Math.sin(Math.PI*swap));
   root.scale.setScalar(scale);
   grounding(scale,pop*(1-exit));
   trace(swap,.96*pop*(1-land));mark(1,.9*ease(land*6)*(1-land));
   ring(land,.82*ease(land*9)*(1-land));dustUp(land);
  }
 });
}
function strikePath(p,d,t,impact,pos){
 const run=sat(t/impact),straight=ease(run/.57),cut=ease((run-.49)/.51);
 const hop=Math.sin(Math.PI*run);
 return pos.set(p.x-d*3.05*(1-straight),ground+1.02*hop,p.z+.31+d*1.45*(1-cut));
}
function echoMaterial(){
 const a=loadAssets();
 return a.echo||(a.echo=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{amount:{value:0}},vertexShader:surfaceVertex,
  fragmentShader:`
   varying vec3 worldP,viewN;uniform float amount;
   void main(){
    vec3 v=normalize((viewMatrix*vec4(cameraPosition-worldP,0.)).xyz);
    float edge=pow(1.-max(0.,dot(v,normalize(viewN))),2.);
    gl_FragColor=vec4(1.,.53,.18,amount*(.075+.65*edge));
   }`
 }));
}
const lastImpact=new WeakMap(),strikeGroups=new Map();
let impactCount=0;
function strike(c,t,hurt,finish=false){
 const p=point(t,0),double=powered(c)||finish;
 if(!p||!actorOf(c)||T3.mode!=='battle')return false;
 if(actorOf(c).anim?.act?.kind!=='court:mate'&&cfOnce('courtOrder',200/timeScale()))
  stagePlay(c,double?'court:order':'court:place');
 const time=double?.47:.4,life=time+.29,group=new THREE.Group(),a=loadAssets();
 const inUse=[...strikeGroups.values()].reduce((total,n)=>total+n,0);
 const count=Math.min(double?2:1,Math.max(0,(mobile()?2:3)-inUse));
 const riders=Array.from({length:count},(_,i)=>{
  const token=piece('knight',i===1,3530,0,1);group.add(token.root);
  const echoes=Array.from({length:mobile()?1:2},()=>{
   const m=new THREE.Mesh(a.geometry.knight[0][0],echoMaterial());m.renderOrder=3520;group.add(m);
   return {m,v:uniforms(m,{amount:0})};
  });
  return {token,echoes,d:i===0?1:-1,grounding:onGround(group,token,false)};
 });
 if(count)strikeGroups.set(group,count);
 if(count)play(c,group,life,k=>{
  const t=k*life,down=ease((t-time-.095)/.195);
  for(const {token,echoes,d,grounding} of riders){
   const root=token.root,turn=ease((t/time-.49)/.41);
   strikePath(p,d,t,time,root.position);
   root.position.y-=down*1.8;
   root.rotation.set(0,(d>0?0:Math.PI)+turn*Math.PI/2,.20*Math.sin(t/time*Math.PI)*(1-down));
   const scale=(finish?2.12:1.75)*ease(t/.11)*(1-.18*down);
   root.scale.setScalar(scale);grounding(scale,1-down);
   echoes.forEach(({m,v},i)=>{
    const delay=.065+.058*i,back=t-delay;
    m.visible=back>0&&t<time+.065;
    strikePath(p,d,back,time,m.position);
    m.rotation.copy(root.rotation);m.scale.setScalar(scale*(.94-.12*i));
    v.amount=.49/(1+i)*ease(back/.12)*(1-ease((t-time)/.065));
   });
  }
 },()=>strikeGroups.delete(group));
 cue(c,time,()=>{
  hurt();
  const now=performance.now(),actor=actorOf(t);
  if(!actor||impactCount>=(mobile()?2:3)||now-(lastImpact.get(actor)??-Infinity)<94/timeScale())return;
  lastImpact.set(actor,now);sfx('boilerHammer');
  impactCount++;
  const impact=new THREE.Group(),q=at(p,0,0,.31),mark=groundLight(impact,q,a.grid,1.3);
  const wave=groundLight(impact,q,a.pulse,finish?3.9:2.8),dustUp=dust(impact,q,.75);
  const crack=plane(a.cracks,35),ink=uniforms(crack,{amount:0});crack.position.copy(q).setY(.065);impact.add(crack);
  play(c,impact,.43,k=>{
   const alpha=1-ease((k-.40)/.60),scale=(finish?1.85:1.43)*ease(k/.23);
   crack.scale.set(scale,1,scale);ink.amount=alpha;mark(1,alpha*.68);wave(k,(1-k)*.58);dustUp(k);
  },()=>impactCount--);
 });
 return true;
}
const kingBands=[1,4,6,8,11,13,15];
const seamAngle=(row,step)=>step*Math.PI/8+.12*Math.sin(row*1.73+step*Math.PI/2);
function kingVertex(row,step){
 const [r,y]=kingProfile[row],angle=seamAngle(row,step);
 return new THREE.Vector3(r*Math.sin(angle),y,r*Math.cos(angle));
}
function cutKing(small){
 const a=loadAssets(),key=small?'smallShards':'shards';
 if(a[key])return a[key];
 const fragments=[],step=small?2:1;
 // 六層、不等高的石楔。手機把相鄰兩層合成一塊，保留完整的輪廓。
 for(let band=0;band<6;band+=step)for(let sector=0;sector<4;sector++){
  const lo=kingBands[band],hi=kingBands[band+step],start=sector*4,end=start+4;
  const vertices=[],center=new THREE.Vector3(),low=new THREE.Vector3(0,kingProfile[lo][1],0);
  const high=new THREE.Vector3(0,kingProfile[hi][1],0),tri=(p,q,r)=>vertices.push(p,q,r);
  for(let j=start;j<end;j++){
   tri(low,kingVertex(lo,j+1),kingVertex(lo,j));
   tri(high,kingVertex(hi,j),kingVertex(hi,j+1));
   for(let i=lo;i<hi;i++){
    const p=kingVertex(i,j),q=kingVertex(i,j+1),r=kingVertex(i+1,j),s=kingVertex(i+1,j+1);
    tri(p,q,r);tri(q,s,r);
   }
  }
  for(let i=lo;i<hi;i++){
   const l=new THREE.Vector3(0,kingProfile[i][1],0),h=new THREE.Vector3(0,kingProfile[i+1][1],0);
   const p=kingVertex(i,start),q=kingVertex(i+1,start),r=kingVertex(i,end),s=kingVertex(i+1,end);
   tri(l,p,q);tri(l,q,h);tri(l,s,r);tri(l,h,s);
  }
  for(const p of vertices)center.add(p);
  center.divideScalar(vertices.length);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flatMap(p=>[
   p.x-center.x,p.y-center.y,p.z-center.z
  ]),3));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  fragments.push({geometry,center,sector,band});
 }
 return a[key]=fragments;
}
function marbleCracks(parent){
 const a=loadAssets();
 if(!a.seams){
  const pos=[];
  const line=(i,j,k,l)=>{
   for(const v of [kingVertex(i,j),kingVertex(k,l)])pos.push(v.x*1.025,v.y+.002,v.z*1.025);
  };
  for(const i of kingBands.slice(1,-1))for(let j=0;j<16;j++)line(i,j,i,j+1);
  for(let j=0;j<16;j+=4)for(let i=2;i<15;i++)line(i,j,i+1,j);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const material=new THREE.LineBasicMaterial({color:'#673832',depthWrite:false,transparent:true});
  a.seams={geometry,material};
 }
 const lines=new THREE.LineSegments(a.seams.geometry,a.seams.material);
 parent.add(lines);lines.renderOrder=3360;return lines;
}
function breakKing(scene,royal,small){
 const a=loadAssets();
 const debris=cutKing(small).map(({geometry,center,sector,band},i)=>{
  const mesh=new THREE.Mesh(geometry,a.stone[1]);mesh.renderOrder=3360;scene.add(mesh);
  uniforms(mesh,{mist:0,clipFloor:1});
  const angle=sector*Math.PI/2+.64+.55*Math.sin(i*7.32),speed=.64+band*.29;
  return {mesh,center,x:Math.sin(angle)*speed+1.1,z:Math.cos(angle)*speed,
   up:.64+.22*band,floor:geometry.boundingSphere.radius*1.32,spin:.7+.3*Math.sin(i*5.1)};
 });
 const cross=new THREE.Mesh(a.crown,a.stone[2]);cross.renderOrder=3365;scene.add(cross);
 uniforms(cross,{mist:0,clipFloor:0});
 const origin=new THREE.Vector3(),crown=new THREE.Vector3(),scale=2.32;
 // 每塊以自己的起點求落地時間。碰撞後一次短彈跳，之後只在棋盤上滑停。
 function fall(mesh,start,age,floor,vx,vz,up,spin,tilt,gravity,bounce){
  const drop=Math.max(0,start.y-floor),hit=(up+Math.sqrt(up*up+2*gravity*drop))/gravity;
  const elapsed=Math.max(0,age-hit),speed=(gravity*hit-up)*bounce,air=Math.min(age,hit);
  const roll=.20*(1-Math.exp(-elapsed*6)),travel=air+roll;
  const y=age<hit?start.y+up*air-.5*gravity*air*air:floor+Math.max(0,speed*elapsed-gravity*.5*elapsed*elapsed);
  mesh.position.set(start.x+vx*travel,y,start.z+vz*travel);
  const rotation=air+roll;
  mesh.rotation.set(spin*rotation*5.4,rotation*spin*4.0,tilt-rotation*spin*6.4);
 }
 return (age,exit)=>{
  const visible=age>=0&&exit<1;
  cross.visible=visible;
  debris.forEach(({mesh})=>{mesh.visible=visible;});
  if(!visible)return;
  royal.updateMatrix();
  for(const {mesh,center,x,z,up,floor,spin} of debris){
   origin.copy(center).applyMatrix4(royal.matrix);
   fall(mesh,origin,age,ground+floor,x,z,up,spin,royal.rotation.z,25,.24);
   mesh.scale.setScalar(scale*(1-exit));
  }
  crown.set(0,1.19,0).applyMatrix4(royal.matrix);
  fall(cross,crown,age,ground+.18,1.25,2.86,.78,1.35,royal.rotation.z,23,.24);
  cross.rotation.x+=ease((age-.46)/.48)*1.25;
  cross.scale.setScalar(scale*(1-exit));
 };
}
function flash(group,p,color,materials){
 const material=new THREE.SpriteMaterial({
  map:T3.glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color
 });
 materials.push(material);
 const s=new THREE.Sprite(material);
 s.renderOrder=3600;group.add(s);s.position.copy(p);
 return (age,life,size,position)=>{
  if(position)s.position.copy(position);
  s.visible=age>=0&&age<life;
  if(s.visible){s.scale.setScalar(size*(.65+age/life));s.material.opacity=(1-age/life)*.75;}
 };
}
function fitMobile(cam,target,subjects,weight){
 if(!weight)return;
 const test=new THREE.Vector3(),bounds=new THREE.Box2(),offset=new THREE.Vector3();
 const side=new THREE.Vector3(),up=new THREE.Vector3();
 for(let i=0;i<3;i++){
  cam.updateMatrixWorld();
  bounds.makeEmpty();
  for(const {position,scale,royal} of subjects){
   const s=scale.x;
   for(const x of [-.46,.48])for(const y of [0,royal?1.38:1.36])
    bounds.expandByPoint(test.copy(position).add(offset.set(x*s,y*s,0)).project(cam));
  }
  const span=bounds.getSize(new THREE.Vector2()),mid=bounds.getCenter(new THREE.Vector2());
  const desiredY=cam.aspect>1?.12:.055;
  const roomX=Math.max(0,.84-span.x/2),roomY=Math.max(0,.58-span.y/2);
  const correctionX=mid.x-THREE.MathUtils.clamp(mid.x,-roomX,roomX);
  const correctionY=mid.y-desiredY-THREE.MathUtils.clamp(mid.y-desiredY,-roomY,roomY);
  const distance=cam.position.distanceTo(target),viewHeight=distance/cam.projectionMatrix.elements[5];
  side.setFromMatrixColumn(cam.matrixWorld,0);up.setFromMatrixColumn(cam.matrixWorld,1);
  offset.copy(side).multiplyScalar(correctionX*viewHeight*cam.aspect);
  offset.addScaledVector(up,correctionY*viewHeight).multiplyScalar(weight);
  cam.position.add(offset);target.add(offset);
  const dolly=Math.max(0,span.y/1.16-1,span.x/1.68-1);
  cam.position.addScaledVector(test.copy(cam.position).sub(target),Math.min(.52,dolly)*weight);
  cam.lookAt(target);
 }
}
function mate(c){
 stagePlay(c,'court:mate');
 const p=point(c,0),foes=E().map(e=>point(e,0)).filter(Boolean);
 if(!p||!foes.length||T3.mode!=='battle')return;
 const a=loadAssets(),small=mobile(),still=reduced(),scene=new THREE.Group();
 const q=foes.reduce((s,x)=>s.add(x),new THREE.Vector3()).divideScalar(foes.length);
 const king=piece('king',true),horse=piece('knight'),royal=king.root,knight=horse.root;
 royal.position.copy(at(q,0,0,.88)).setY(ground);
 scene.add(royal,knight);
 const kingGround=onGround(scene,king,true),horseGround=onGround(scene,horse,!small);
 const cracks=still?null:marbleCracks(royal),burst=still?null:breakKing(scene,royal,small);
 const landing=at(q,.57,0,.88);
 const cellCenter=x=>(Math.floor(x/1.25)+.5)*1.25;
 const tileCenter=new THREE.Vector3(cellCenter(landing.x),ground,cellCenter(landing.z));
 const tiles=groundLight(scene,tileCenter,a.grid,8.75,7),wave=groundLight(scene,landing,a.pulse,5.8);
 const approach=groundLight(scene,at(p,0,0,.18),a.pulse,3.9);
 const crownDust=still?null:dust(scene,landing,1.8);
 const materials=[];
 const hitFlash=flash(scene,at(q,0,1.41,.88),red,materials),landFlash=flash(scene,at(landing,0,.24),gold,materials);
 const handFlash=flash(scene,p,gold,materials);
 const destination=at(q,-2.68,0,.89).setY(ground);
 const contact=3.28,hold=.08,split=3.53;
 play(c,scene,4.6,k=>{
  const t=k*4.6,e=(s,d)=>ease((t-s)/d),fly=e(.78,1.3);
  const held=still?t:t-Math.min(hold,Math.max(0,t-contact));
  const rush=ease((held-2.51)/.79);
  const hand=cfHand(c)||p;
  knight.position.lerpVectors(hand,destination,fly);
  knight.position.y+=1.56*Math.sin(fly*Math.PI)+1.13*Math.sin(rush*Math.PI);
  knight.position.x+=1.86*rush;
  knight.rotation.y=(1-fly)*5;knight.rotation.z=.32-.59*rush;
  const horseScale=e(.7,.21)*(.21+1.56*fly)*(1-e(3.74,.61));
  knight.scale.setScalar(horseScale);knight.visible=horseScale>.01;
  const fall=still?sat((t-contact)/.47):sat((Math.min(t,split)-contact-hold)/(split-contact-hold));
  royal.rotation.z=still?-.94*ease(fall):-.56*fall**2;
  royal.position.y=ground+(still?.43:.12)*fall;
  const kingScale=2.32*e(1.22,.84)*(still?1-e(3.94,.44):1);
  royal.scale.setScalar(kingScale);royal.visible=kingScale>.01&&(still||t<split);
  if(cracks)cracks.visible=t>=contact&&t<split;
  if(burst)burst(t-split,e(4.24,.35));
  kingGround(kingScale,royal.visible?1:0);horseGround(horseScale);
  const land=e(3.75,.087)*(1-e(4.18,.42));
  tiles(6.5*sat((t-3.75)/.62),land*.93);
  wave(sat((t-3.75)/.63),land*.7);crownDust?.((t-3.75)/.68);
  approach(e(1.86,.68),e(1.86,.08)*(1-e(2.02,.5))*.76);
  handFlash(t-.8,.36,1.42,hand);
  hitFlash(t-contact,.22,2.45);landFlash(t-3.75,.21,2.62);
  if(still)return;
  const cam=T3.cam,over=e(.88,1.28)-e(2.18,.96);
  const target=at(p,0,1.44).lerp(at(q,-1.03,1.39,.72),fly);
  const eye=at(target,-.86+2.4*fly-2.18*rush,.21+6.8*over+.48*rush,2.94+3.42*fly+1.84*over+Math.max(0,1.32-cam.aspect)*3);
  const reveal=e(3.65,.61),w=e(0,.58)*(1-e(4.18,.42));
  target.lerp(at(p,0,1.27),reveal);eye.lerp(at(p,-.43,1.58,4.13),reveal);
  // 橫拿手機時整個畫面被往上推（T3.viewY），特寫要退後並抬高，才不會切到頭
  if(small&&cam.aspect>1){
   eye.sub(target).multiplyScalar(1.3).add(target);
   const lift=2*(T3.viewY||0)/innerHeight*eye.distanceTo(target)/cam.projectionMatrix.elements[5];
   eye.y+=lift;target.y+=lift;
  }
  cam.position.lerp(eye,w);target.lerp(T3.camLook,1-w);cam.lookAt(target);
  if(small&&knight.visible&&t>=1.25&&t<4.15){
   const subjects=[knight];
   if(royal.visible)subjects.push({position:royal.position,scale:royal.scale,royal:true});
   else if(t>=split)subjects.push({position:landing,scale:royal.scale,royal:true});
   fitMobile(cam,target,subjects,e(1.25,.25)*(1-e(3.79,.36)));
  }
  cam.rotateZ(-.09*over);cam.updateMatrixWorld();
 },()=>materials.forEach(material=>material.dispose()));
 // 音效沿用戰鬥 cue，由同一組時間常數對齊接觸與落地。
 cue(c,.8,()=>sfx('boilerLatch'));
 cue(c,contact,()=>sfx('boilerLatch'));
 cue(c,3.75,()=>{sfx('boilerHammer');if(!still)threeShake(.36);});
}
CHARFX.stone={...base,frame,
 get stageOnly(){return wear()||base.stageOnly;},
 get ultWait(){return wear()&&vfxOn()?3750:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?850:base.ultRecovery;},
 cast:{...base.cast,stS1:c=>wear()?build(c):base.cast.stS1(c),
 stS2:c=>wear()?castle(c):base.cast.stS2(c),stUlt:c=>wear()?mate(c):base.cast.stUlt(c)},
 hit(c,t,opt,hurt){return wear()?!!opt.quake&&strike(c,t,hurt):base.hit(c,t,opt,hurt);},
 finish(c,t){return wear()?strike(c,t,()=>stagePlay(t,'crit'),true):base.finish(c,t);}
};
})();


;
'use strict';
(()=>{
const {at,point,team,cue,sprite,path,hoop,cut,glow,pulse,motion,register}=Choreo;
const red='#ff3b32',jade='#36efac';
motion('lm:palm',.65,[[.23,{sy:.94,x:-.08}],[.42,{x:.19,armLL:.19,spine:-.12}],[.71,{x:.06}]]);
motion('lm:sweep',.74,[[.16,{armLR:.14}],[.52,{sy:.89,skirt:.17,head:.09}]]);
motion('lm:balance',2.87,[[.18,{armLL:.16,sy:.95}],[.38,{armLR:-.15,spine:.07}],[.56,{sy:.89,head:-.09}],[.72,{x:.16,armLL:-.2,glow:1}],[.87,{x:.05}]]);
register('limobai',2.05,.82,{
 lmS1(c){stagePlay(c,'lm:palm');hoop(cfHand(c),red,.47,.44);},
 lmS2(c){stagePlay(c,'lm:sweep');cut(point(c),jade,.11,.84,.49);},
 lmUlt(c){
  stagePlay(c,'lm:balance');const p=point(c),{atk,deb}=state.castCount;
  cfFocus(p.x*.8,.11,-2.2,2.24);cfSky('#201117',2.8);
  for(const [i,col] of [[1,red],[-1,jade]]){
   path(Array.from({length:42},(_,j)=>at(p,i*Math.cos(j*.15)*1.55,i*Math.sin(j*.15)*1.33,j*.02)),col,.059,2,.73);
   sprite(T3.glowTex,p,1.14,1.94,(k,m)=>{m.material.color.set(col);m.position.x+=i*(1-k)*2*Math.cos(k*8);m.position.y+=i*(1-k)*1.6*Math.sin(k*8);});
  }
  cue(c,1.91,()=>{const col=atk===deb?'#ffdb8a':atk>deb?red:jade;cfFlash(p,col,3,.42);team(q=>hoop(at(q,0,-.81),col,.8,.79,true));});
 }
},(c,t,o,h,a,p)=>{const col=o.skey==='lmS2'?jade:red;cut(p,col,col===red?.75:-.31);pulse(p,col,h);});
})();

;
'use strict';
(()=>{
const {point,team,foes,cue,path,arc,pulse,motion,register}=Choreo;
const {motif,travel,spin,burst}=StageProps;
const inks=['#00c3ff','#ff3284','#ffcc26'];
function paint(i){return motif('oil'+i,[inks[i],'M-119 29L-48 2Q-77 -34 -106 -62L-36 -32Q-10 -104 20 -41L46 -113L39 -27Q66 -47 108 -17L55 4L102 77L24 37Q-12 104 -38 54L-94 83L-48 32Z'],['#fffbd7','M-28 -9Q-15 -31 6 -24',8]);}
motion('mb:dab',.81,[[.24,{armLL:.19,y:.074}],[.51,{armLL:-.17,head:.11}]]);
motion('mb:stroke',.71,[[.2,{spine:.11,armUL:.12}],[.48,{x:.115,spine:-.13,armUL:-.17}]]);
motion('mb:mural',3.01,[[.13,{y:.15,armUL:.15}],[.28,{y:.04,head:.11}],[.43,{y:.19,armUR:-.13}],[.58,{armUL:.12,skirt:.15}],[.71,{spine:-.15,x:.19,armLL:-.2}],[.89,{sy:.94}]]);
register('mibai',2.19,.82,{
 mbS1(c){stagePlay(c,'mb:dab');team((q,i)=>travel(paint(i%3),cfHand(c),q,.67,.68,.71));},
 mbS2(c){stagePlay(c,'mb:stroke');arc(cfHand(c),point(T()),inks[1],.67,.074,.58);},
 mbUlt(c){
  stagePlay(c,'mb:mural');const a=cfHand(c),b=point(T());cfSky('#30386a',2.89);cfFocus(a.x*.52,.26,-1.28,1.32);
  inks.forEach((col,i)=>cue(c,.33*i,()=>{
   for(let n=0;n<4;n++)path(Array.from({length:25},(_,j)=>a.clone().lerp(b,j/24).add(new THREE.Vector3(0,Math.sin(j*.25+i*2)*(1.24+n*.064),.06*n))),col,n?.016:.089,1.78,.66);
  }));
  cue(c,1.65,()=>{cfFocus(.8,.17,-1.1,.94);foes((q,i)=>spin(paint(i%3),q,2.25,.86,1));});
 }
},(c,t,o,h,a,p)=>{inks.forEach((col,i)=>burst(paint(i),p,o.ult?6:2));pulse(p,inks[0],h);});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,cue,hoop,glow,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const bear=motif('teddy',['#512851','M-92 -28A31 31 0 1 1 -44 -66Q0 -88 44 -66A31 31 0 1 1 92 -28Q104 57 0 69Q-104 57 -92 -28Z'],['#e9abeb','M-79 -9Q-77 -66 0 -59Q77 -66 79 -9Q79 55 0 53Q-79 55 -79 -9'],['#351433','M-51 -24L-25 2M-51 2L-25 -24M30 -13L43 -13M-10 11L0 20L10 11',9],['#ff568b','M0 74L-49 52V105L0 84L49 105V52Z']);
motion('loli:hide',.77,[[.25,{sy:.91,head:-.11}],[.59,{head:.11,armLR:.1}]]);
motion('loli:hug',.83,[[.33,{armLR:-.1,armLL:.1,head:.08}],[.55,{y:.07,glow:.4}]]);
motion('loli:gift',3,[[.21,{head:.14,sy:.95}],[.37,{spine:-.12,armLL:.16}],[.57,{y:.14,skirt:.13}],[.73,{sy:.92,head:-.11}],[.88,{y:.05}]]);
register('lolita',2.2,.8,{
 loliS1(c){stagePlay(c,'loli:hide');team(p=>travel(bear,p,at(p,0,1.37),.71,.7,0,.36));},
 loliS2(c){stagePlay(c,'loli:hug');team(p=>glow(p,'#ffbaff',1.84,.71));},
 loliUlt(c){
  const p=point(c),b=point(aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c,1.12);
  stagePlay(c,'loli:gift');cfSky('#40133e',2.91);cfFocus(p.x*.78,.14,-2,1.3);
  for(let i=-3;i<=3;i++)travel(bear,at(p,i*.58,3.4),at(p,i*.58,1.42+.09*i*i),.65,1.3,-.6,i*.16);
  cue(c,.94,()=>{cfFocus(b.x*.71,.25,-1.78,1.65);travel(bear,p,b,1.34,1.37,1.76,tau);});
  cue(c,2.14,()=>{burst(bear,b);hoop(b,'#ffbbef',.92,.75);});
 }
});
})();

;
'use strict';
(()=>{
const {at,point,foes,cue,arc,hoop,glow,pulse,motion,register}=Choreo;
const {motif,travel}=StageProps;
const bomb=motif('waterBomb',['#ffcf6d','M-7 -56Q2 -118 73 -97',14],['#193b89','M-26 -48V-74H26V-48A78 78 0 1 1 -26 -48'],['#56efff','M-67 13Q-51 -40 12 -36L-16 -17Z M-62 52Q14 99 69 15Q55 127 -62 52'],['#fff599','M70 -113L75 -99L102 -95L79 -86L68 -65L62 -88L41 -96L65 -100Z']);
motion('sk:pull',.8,[[.26,{x:.08,spine:-.08}],[.53,{x:-.09,armUL:.16}]]);
motion('sk:aim',.75,[[.37,{sy:.92,head:-.14}],[.58,{glow:.91}]]);
motion('sk:toss',2.93,[[.14,{x:-.08,armLL:.16}],[.25,{sy:.86}],[.38,{y:.22,armUL:-.23,x:.14}],[.57,{sy:.93}],[.68,{head:.09,x:-.07}],[.77,{x:-.19,spine:.12}]]);
register('samik',2.07,.86,{
 skS1(c){stagePlay(c,'sk:pull');cfFlow(point(T()),cfHand(c),'#22faff',23,.56);},
 skS2(c){stagePlay(c,'sk:aim');hoop(point(T()),'#5fdfff',.64,.7);},
 skUlt(c){
  stagePlay(c,'sk:toss');const a=cfHand(c);cfFocus(a.x*.74,0,-2,1.16);cfSky(c.echo?'#421e68':'#0b234c',2.88);
  travel(bomb,a,at(a,1.6,4),1.02,1.24,-1,5);
  cue(c,1.06,()=>{cfFocus(1.32,.18,-1.28,1.39);foes(q=>{
    for(let i=-1;i<=1;i++)travel(bomb,at(q,i*1.45,4.2),at(q,i*.31),i?.67:1.39,1.14,1,i*6);
    hoop(at(q,0,-.7),'#5afaff',1,1.16,true);
  });});
 }
},(c,t,o,h,a,b)=>{
 if(!o.ult){travel(bomb,a,b,.48,.34,.5,3);cue(c,.29,()=>pulse(b,'#5bd6ff',h));return;}
 for(let i=0;i<7;i++)arc(b,at(b,i*.36-1,-.66),i%2?'#2968fe':'#80ffff',1.5+.38*Math.sin(4*i),.059,.72);
 threeShake(.35);pulse(b,'#68ddff',h,1.54);
});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,team,cue,sprite,path,cut,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const ace=motif('rubyAce',['#ffefd5','M-71 -108H71V108H-71Z'],['#831229','M-64 -100H64V100H-64Z',5],['#db1035','M0 -63L41 0L0 63L-41 0Z M-47 -90L-37 -76L-47 -62L-57 -76Z M47 90L37 76L47 62L57 76Z']);
motion('mk:deal',.79,[[.31,{head:.12,armLR:.15}],[.6,{armLR:-.14}]]);
motion('mk:snap',.63,[[.22,{x:-.05}],[.49,{armUR:-.16,x:.11,spine:-.08}]]);
motion('mk:bluff',2.72,[[.14,{head:-.09,armUR:.12}],[.32,{spine:-.15,head:-.12}],[.52,{spine:.06,armLR:-.17}],[.69,{x:.15,armUR:-.2}],[.9,{x:-.08}]]);
register('mick',1.91,.81,{
 mkS1(c){stagePlay(c,'mk:deal');burst(ace,point(c),5,.57);},
 mkS2(c){stagePlay(c,'mk:snap');team(q=>travel(ace,point(c),q,.43,.56,.26,3));},
 mkUlt(c){
  stagePlay(c,'mk:bluff');const a=point(c),b=point(T());cfSky('#300615',2.61,.94);cfFocus(a.x*.65,.18,-2,1.02);
  for(let i=-4;i<=4;i++){
   const t=i*.34; sprite(ace(),a,1.25,2,(k,m)=>{
    const u=sat((k-.48-i*.019)*2.64);
    m.position.lerpVectors(at(a,1.41*Math.sin(t),1.34*Math.cos(t),.32),b,u);
    m.material.rotation=-t*(1-u)+u*tau;
   });
  }
  cue(c,1.18,()=>{cfFocus(b.x*.66,0,-2.2,1.14);path([[0,1.46],[1,0],[0,-1.46],[-1,0],[0,1.46]].map(([x,y])=>at(b,x,y,.51)),'#ff2547',.039,1.16);});
 }
},(c,t,o,h,a,b)=>{if(o.ult){cut(b,'#fb1436',1.16,2);burst(ace,b,9,.61);pulse(b,'#ff2741',h,1.26);}
 else{travel(ace,a,b,.62,.31,.06,5);cue(c,.24,()=>pulse(b,'#f93d45',h));}});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,cue,mesh,hoop,beam,glow,pulse,motion,register}=Choreo;
const gold='#ffca52';
function halo(p,r,life){
 hoop(p,gold,r,life);
 for(let i=0;i<16;i++){
  const t=i*tau/16;
  mesh(new THREE.ConeGeometry(.059*r,r*(i%2?.38:.86),4),i%2?gold:'#fff1a2',life,(k,m)=>{
   const a=t+k*.81;m.rotation.z=a;m.position.copy(at(p,-Math.sin(a)*r*1.33,Math.cos(a)*r*1.33));
  },350);
 }
}
motion('me:halo',.81,[[.41,{y:.14,head:.09,glow:.84}]]);
motion('me:lock',.81,[[.22,{armLL:.11}],[.55,{spine:-.1,armLR:-.15}]]);
motion('me:dawn',3.14,[[.16,{head:-.09,sy:.96}],[.4,{y:.22,skirt:-.1}],[.63,{y:.35,armUL:.12,armUR:-.12,glow:1}],[.86,{y:.13}]]);
register('melanie',2.29,.85,{
 meS1(c){stagePlay(c,'me:halo');halo(point(c,1),.34,.77);},
 meS2(c){stagePlay(c,'me:lock');halo(point(T()),.61,.8);},
 meUlt(c){
  stagePlay(c,'me:dawn');const a=point(c),p=at(a,0,1.28,-1.18);
  cfSky('#592941',3.1);cfFocus(a.x*.66,.25,-1.73,1.45);
  halo(p,1.52,2.77);glow(p,gold,3.22,2.94);
  team((q,i)=>cue(c,.39+.19*i,()=>cfFlow(q,p,gold,26,.85)));
  cue(c,1.49,()=>{cfFocus(-.8,.28,.12,1.37);for(let i=-6;i<=6;i++)beam(p,at(a,i*1.4,-1.21),i%2?gold:'#fff3ae',.11,1.35);});
  cue(c,2.21,()=>cfFlash(p,'#fff7b9',5,.61));
 }
},(c,t,o,h,a,b)=>{beam(a,b,gold,.077,.34);pulse(b,gold,h);});
})();

;
'use strict';
(()=>{
const {at,point,team,foes,cue,mesh,hoop,glow,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const flame=motif('rescue',['#ff4818','M0 -117Q80 -46 43 -2L79 -34Q109 82 4 106Q-95 106 -78 -29L-44 1Q-60 -38 0 -117'],['#ffef7e','M0 90Q-57 75 -27 19L-16 40L13 -42Q72 65 0 90']);
const cross=motif('aid',['#ffe9b2','M-26 -86H26V-26H86V26H26V86H-26V26H-86V-26H-26Z']);
motion('sa:aid',.82,[[.2,{sy:.93}],[.45,{x:.16,skirt:.14,armLL:.13}],[.74,{x:.04}]]);
motion('sa:flare',.76,[[.24,{armUL:.18,spine:.08}],[.5,{armUL:-.22,x:.11}]]);
motion('sa:rescue',3,[[.18,{x:.1,sy:.92}],[.31,{y:.11,x:.21,skirt:.15}],[.45,{x:.3,sy:.88}],[.66,{armLL:.22,y:.04,glow:.92}],[.84,{spine:.12,x:-.09}]]);
register('sarah',2.17,.83,{
 saS1(c){stagePlay(c,'sa:aid');team(p=>{hoop(p,'#ff9031',.78,.78);travel(cross,p,at(p,0,.77),.6,.77);});},
 saS2(c){stagePlay(c,'sa:flare');travel(flame,cfHand(c),point(T()),.74,.38,.83);},
 saUlt(c){
  const p=point(c);stagePlay(c,'sa:rescue');cfFocus(p.x*.72,0,-2,1.22);cfSky('#300d14',2.98,.93);
  for(let i=-8;i<=8;i++)mesh(new THREE.BoxGeometry(.88,3.6,.71),'#321f30',2.68,(k,m)=>{
    m.position.set(i,.2+Math.sin(17*i)-k*k*2,-3.7);m.rotation.z=.16*Math.sin(i);
  },45);
  travel(flame,p,at(p,2,3.18),1.24,1.49,.69);cue(c,1.26,()=>{
   cfFocus(.32,.12,-.52,1.49);cfFlash(at(p,2,3),'#fff391',5,.71);
   foes(q=>{for(let i=-2;i<=2;i++)travel(flame,at(q,i*.3,-1),at(q,i*.43,1.3),1.09,1.32,-.93,i*.21);});
  });
 }
},(c,t,o,h,a,b)=>{burst(flame,b,o.ult?11:4,.58);pulse(b,'#ff6e19',h,o.ult?1.5:.81);});
})();

;
'use strict';
(()=>{
const {sat,at,point,team,cue,mesh,path,beam,glow,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const die=motif('dice',['#ffe4a4','M-90 -90H90V90H-90Z'],['#714021','M-75 -75H75V75H-75Z',6],['#472437','M-52 -49H-46M46 49H52M-52 49H-46M46 -49H52M-3 0H3',24]);
function frame(p,r,t){
 for(let x of [-1,1])for(let y of [-1,1]){
  const a=at(p,x*r,y*r*.68,.72);
  path([at(a,-.33*x),a,at(a,0,-.27*y)],'#fff3b7',.025,t);
 }
}
motion('hr:roll',.76,[[.24,{armLR:.18}],[.56,{head:-.09,armLR:-.12}]]);
motion('hr:flash',.7,[[.39,{spine:-.13}],[.48,{x:-.05,head:.11}]]);
motion('hr:shutter',2.91,[[.16,{sy:.89}],[.32,{x:.11,head:-.11}],[.51,{head:.08,x:-.09}],[.66,{spine:-.11}],[.75,{spine:.09,glow:.82}]]);
register('horace',2.12,.79,{
 hrS1(c){stagePlay(c,'hr:roll');travel(die,cfHand(c),at(point(c),1,-.6),.61,.72,.7,6);},
 hrS2(c){stagePlay(c,'hr:flash');E().slice(0,2).forEach(e=>frame(point(e),.81,.6));},
 hrUlt(c){
  stagePlay(c,'hr:shutter');const a=point(c),p=point(T());cfFocus(a.x*.72,0,-1.75,.91);cfSky('#211925',2.68);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   mesh(new THREE.PlaneGeometry(.97,.97),(i+j)%2?'#593638':'#ffd786',2.46,(k,m)=>{
    m.rotation.x=-Math.PI/2;m.position.set(i-3,.04,j-1.5);m.scale.setScalar(sat(k*5-i*.33));
   },31);
  }
  cue(c,.81,()=>{cfFocus(p.x*.54,.06,-1.32,1.38);frame(p,2,1.46);frame(p,1.23,1.13);});
  cue(c,1.5,()=>team(q=>frame(q,.71,1.08)));
  cue(c,2.04,()=>{cfFlash(p,'#fffde1',5,.38);team(q=>burst(die,q,3));});
 }
},(c,t,o,h,a,b)=>{beam(a,b,'#ffec98',.048,.27);pulse(b,'#ffdc5f',h);});
})();

;
'use strict';
(()=>{
const {at,point,team,foes,cue,sprite,mesh,hoop,cut,pulse,motion,register}=Choreo;
const {motif,travel}=StageProps;
const raven=motif('carrion',['#110e2b','M0 -18L13 -35L32 -29L17 -23L16 -7Q57 -72 120 -95L92 -47L114 -51L83 -22L100 -21L51 6L17 12L32 58L0 44L-24 60L-10 15Q-55 5 -105 -16L-77 -14L-113 -41L-85 -34L-120 -86Q-58 -73 0 -18'],['#9160f6','M-98 -68L-13 -6L-75 -31L-39 -18L-54 -10L-13 3L0 22L16 -3L87 -56L34 -27L91 -77L2 -10Z']);
motion('dm:veil',.84,[[.4,{head:-.13,armLL:.12,skirt:.09}]]);
motion('dm:claw',.68,[[.19,{spine:.08}],[.45,{armLR:-.19,x:.11}]]);
motion('dm:murder',3.03,[[.22,{head:-.12,armLL:.13}],[.43,{y:.18,skirt:.12}],[.59,{armUR:-.2,y:.22}],[.74,{sy:.9,x:.1}],[.9,{head:.12}]]);
register('duming',2.27,.76,{
 dmS1(c){stagePlay(c,'dm:veil');team(p=>travel(raven,at(p,-.61),at(p,.46,1.12),.67,.74,.4));},
 dmS2(c){stagePlay(c,'dm:claw');foes(p=>{for(let i=-1;i<=1;i++)cut(at(p,i*.22),'#763fe6',-1,.72);});},
 dmUlt(c){
  stagePlay(c,'dm:murder');const p=point(c);cfSky('#160d32',3,.97);cfFocus(p.x*.66,.44,-1.5,1.49);
  mesh(new THREE.CircleGeometry(1.36,58),'#c7aeff',2.49,(k,m)=>m.position.copy(at(p,1,1.61,-2)),54);
  for(let i=0;i<23;i++)cue(c,i*.043,()=>sprite(raven(),p,.78+i%4*.12,1.84,(k,m)=>{
   const a=k*7+i*2.4;m.position.x+=Math.cos(a)*1.41+7*k**3;m.position.y+=1.22+Math.sin(a)*.73-k**4*1.42;
   m.scale.y*=.4+.63*Math.sin(k*29+i);m.material.rotation=.34*Math.cos(a);
  }));
  cue(c,1.51,()=>{cfFocus(.91,0,-1.2,1.32);foes(q=>hoop(at(q,0,-.78),'#ad72ff',.94,1.35,true));});
 }
},(c,t,o,h,a,b)=>{travel(raven,a,b,.79,.34,.76);cue(c,.26,()=>pulse(b,'#a759ff',h));});
})();

;
'use strict';
(()=>{
const {at,point,foes,cue,mesh,beam,cut,glow,pulse,motion,register}=Choreo;
const mint='#61ffd6';
function cell(p,r,life){
 mesh(new THREE.IcosahedronGeometry(r,0),mint,life,(k,m)=>{
  m.position.copy(p);m.rotation.set(k*3,k*4,0);m.scale.setScalar(.1+Math.sin(k*Math.PI));
 },5300,.72).material.wireframe=true;
}
motion('ho:melt',.75,[[.35,{sy:.89,head:-.1,skirt:.12}],[.64,{sy:1.03}]]);
motion('ho:invert',.76,[[.26,{armLL:.17,armLR:-.13}],[.51,{x:-.09,spine:.09}]]);
motion('ho:mind',2.91,[[.23,{head:.09,sy:.96}],[.43,{y:.13,armLL:.11}],[.61,{y:.18,head:-.14,skirt:.11}],[.72,{x:.14,armUR:-.18,glow:1}],[.85,{x:.03}]]);
register('hollow',2.14,.77,{
 hoS1(c){stagePlay(c,'ho:melt');foes(q=>cell(q,.84,.71));},
 hoS2(c){stagePlay(c,'ho:invert');foes(q=>beam(q,point(c),mint,.06,.66));},
 hoUlt(c){
  stagePlay(c,'ho:mind');const p=point(c);cfSky('#022b31',2.89,.96);cfFocus(p.x*.5,.12,-1.46,1.2);
  cell(p,1.49,1.75);
  const nodes=Array.from({length:18},(_,i)=>at(p,.48*i,1.25*Math.sin(i*2),1.2*Math.cos(i*5)));
  nodes.forEach((q,i)=>cue(c,.25+.059*i,()=>{
   cell(q,.28+i%3*.081,1.3);if(i)beam(nodes[i-1],q,mint,.037,1.2);
   if(i>=3)beam(nodes[i-3],q,'#d2ffee',.016,1.21);
  }));
  cue(c,1.23,()=>{cfFocus(1.19,.2,-1.12,1.34);foes(q=>cell(q,1.31,1.53));});
 }
},(c,t,o,h,a,p)=>{cut(p,mint,o.label?.includes('2')?-.66:.66,.87);pulse(p,mint,h,.73);});
})();

;
'use strict';
// 三款史詩造型沿用角色的施放節奏，換裝時切換演出，不改動傷害或被動流程。
(()=>{
const {tau,at,point,team,foes,cue,sprite,mesh,path,arc,hoop,beam,cut,glow,texture,scatter,pulse,motion}=Choreo;
let scenes,loading=false;
function preload(){
 if(loading)return;
 loading=true;
 const s=document.createElement('script');
 s.src='assets/bg/stage-epics.js';
 s.onload=()=>{rigImg(EPIC_SCENES).then(img=>{scenes=img;['ussi_luna','disco_arcade','hollow_ink'].forEach((k,i)=>skinOf(SKINS[k].char)===k&&backdropTex(i));});};
 document.head.appendChild(s);
}
// 圖一載好就先切，放招時才不會卡
function backdropTex(i){
 return cfTex('epicStage'+i,1254,412,g=>{
  g.drawImage(scenes,0,[2,420,838][i],1254,412,0,0,1254,412);
  const fade=g.createLinearGradient(0,335,0,412);
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,1254,412);
 });
}
function backdrop(i,life){
 if(!scenes)return;
 const map=backdropTex(i);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map,transparent:true,depthWrite:false,depthTest:false,fog:false}));
 cfFx(m,life,k=>{
  const cam=T3.cam,u=4*Math.tan(cam.fov*Math.PI/360);
  m.position.set(0,.158*u,-2).applyQuaternion(cam.quaternion).add(cam.position);
  m.quaternion.copy(cam.quaternion);
  m.scale.set(Math.max(cam.aspect,2.07)*u*(1+.04*k),.69*u,1);
  m.material.opacity=cfFade(k);
 },12);
}
function epic(key,cast,hit,frame){
 const id=SKINS[key].char,base=CHARFX[id],active=()=>skinOf(id)===key;
 CHARFX[id]={
  ...base,
  get ultWait(){return base.ultWait;},
  get ultRecovery(){return base.ultRecovery;},
  cast:Object.fromEntries(Object.keys(cast).map(k=>[k,c=>active()?cast[k](c):base.cast[k](c)])),
  hit(c,t,o,hurt){
   if(!active())return base.hit(c,t,o,hurt);
   const p=point(t),a=cfHand(c);
   if(!p||!a)return false;
   return hit(c,o,hurt,a,p);
  },
  frame(a,u,dt){
   if(a.rk!==key)return base.frame?.(a,u,dt);
   preload();
   if(!a.anim.act&&!a.anim.dead)frame(a.rig.bones,a.anim.t+a.anim.seed);
  }
 };
}
// 月下指揮席
const silver='#c8f7ff',iris='#8f9bff',gold='#ffda88';
const tip=c=>{
 const bone=actorOf(c)?.rig?.bones.handL;
 return bone?bone.localToWorld(new THREE.Vector3(163/1536,206/1536,.035)):point(c,.95);
};
function crescent(){
 return texture('silverLuna',g=>{
  const l=g.createLinearGradient(-98,90,94,-101);l.addColorStop(0,'#6675e4');l.addColorStop(.5,'#ebffff');l.addColorStop(1,gold);
  g.fillStyle=l;g.fill(new Path2D('M23 -114 A116 116 0 1 0 109 39 C-6 106 -84 -52 23 -114Z'));
  g.fillStyle=gold;g.fill(new Path2D('M52 -71L59 -30L90 -22L59 -17L52 24L45 -17L14 -22L45 -30Z'));
 });
}
function stave(a,p,life){
 for(let i=-2;i<=2;i++){
  const pts=Array.from({length:32},(_,j)=>{
   const f=j/31,q=a.clone().lerp(p,f);
   q.y+=.125*i+Math.sin(f*tau)*.62;q.z+=.38*Math.sin(f*Math.PI);return q;
  });
  path(pts,i?iris:gold,.012,life,.63);
 }
 for(let i=0;i<8;i++)sprite(cfGlyphTex(i%2?'♪':'♫',silver),a,.52,life,(k,m)=>{
  const f=Math.min(1,k*.93+.071*i);m.position.lerpVectors(a,p,f);
  m.position.y+=.12*(i%4-2)+Math.sin(f*tau)*.62;m.position.z+=.35;m.material.rotation=.3*Math.cos(f*tau);
 });
}
epic('ussi_luna',{
 usS1(c){
  stagePlay(c,'ussi:beat');const q=point(T());if(!q)return;
  for(let i=0;i<3;i++)cue(c,.08+i*.155,()=>{
   const a=tip(c);if(!a)return;
   arc(a,q,i%2?silver:iris,i%2?-.5:.57,.02,.32);
   sprite(crescent(),a,.48,.29,(k,m)=>{m.position.lerpVectors(a,q,k);m.position.y+=(i%2?-.5:.57)*Math.sin(k*Math.PI);m.material.rotation=5*k;});
  });
 },
 usS2(c){stagePlay(c,'ussi:flick');const p=tip(c);if(p)glow(p,gold,1.3,.53);},
 usUlt(c){
  stagePlay(c,'ussi:finale');const p=point(T());if(!p)return;
  backdrop(0,3.43);cfFocus(-.8,.17,-1,1.45);
  const a=tip(c);if(!a)return;
  for(let i=0;i<12;i++){
   const theta=i*tau/12;
   sprite(crescent(),a,.62,2.68,(k,m)=>{
    const f=theta+4*k,r=Math.sin(Math.PI*k)*2.35;
    m.position.lerpVectors(a,p,k);m.position.x+=r*Math.cos(f);m.position.y+=r*.68*Math.sin(f)+.97*Math.sin(k*Math.PI);
    m.material.rotation=f;
   });
  }
  cue(c,.44,()=>stave(a,p,2.21));
  cue(c,1.56,()=>{
   cfFocus(p.x*.46,.15,-1.24,1.47);
   sprite(crescent(),p,3.3,1.46,(k,m)=>{m.material.rotation=-k*2.6;m.scale.setScalar(3.3*Math.sin(Math.PI*k));});
   for(let i=0;i<6;i++)cue(c,.095*i,()=>beam(at(p,-1.8+i*.68,4.3),p,i%2?silver:iris,.084,.62));
  });
 }
},(c,o,h,a,p)=>{
 if(o.ult){scatter(crescent(),p,13,.43,.73,2.45);pulse(p,silver,h,1.7);threeShake(.4);return true;}
 if(o.skey==='usS2')stave(a,p,.43);
 else if(o.skey!=='usS1')return false;
 cue(c,.29,()=>{cut(p,gold,.7,.78);pulse(p,iris,h);});return true;
},(b,t)=>{b.handL.rotation.z+=.115*Math.sin(2*t);b.armLL.rotation.z+=.054*Math.sin(2*t-.55);b.skirt.rotation.z+=.04*Math.sin(t);});

// 滿分滑行
const neon=['#ff369f','#23f6ff','#ffe23b','#a674ff'];
function pixel(i){
 return texture('arcade'+i,g=>{
  const mask=['01100110','11111111','11111111','11111111','01111110','00111100','00011000'];
  mask.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='0')return;
   const a=x*27-108,b=y*27-95;g.fillStyle='#26164f';g.fillRect(a-6,b-6,39,39);
  }));
  mask.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='1'){g.fillStyle=y===1&&x===1?'white':neon[i];g.fillRect(x*27-108,y*27-95,27,27);}
  }));
 });
}
function cubes(p,n){
 for(let i=0;i<n;i++)mesh(new THREE.BoxGeometry(.115,.115,.115),neon[i%4],.54,(k,m)=>{
  m.position.copy(at(p,Math.sin(i*2.4)*k*1.22,k*(2.5+Math.cos(i*2.4))-2.1*k*k,k*Math.cos(i)));
  m.rotation.set(k*7,k*4,i);
 });
}
motion('ds:skate',.79,[[.2,{sy:.91,legLR:.15}],[.48,{x:.33,y:.09,spine:-.15,legUR:-.12,skirt:.12}],[.74,{x:.18,head:.08}]]);
epic('disco_arcade',{
 dsS1(c){
  stagePlay(c,'ds:step');team((p,i)=>cue(c,.065*i,()=>{
   sprite(pixel(i%4),p,.66,.72,(k,m)=>m.position.y+=.34+k*.91);
   hoop(at(p,0,-.77),neon[i%4],.86,.61,true);
  }));
 },
 dsS2(c){stagePlay(c,'ds:skate');const p=point(allies[0]);if(p)scatter(pixel(2),p,5,.29,.62);},
 dsUlt(c){
  stagePlay(c,'ds:floor');backdrop(1,2.9);cfFocus(0,.35,-.84,1.79);
  const q=new THREE.Vector3(0,2.74,-.7);
  sprite(pixel(0),q,1.83,2.51,(k,m)=>{m.scale.setScalar(1.62+.21*Math.sin(24*k));m.position.y+=.16*Math.sin(12*k);});
  for(let i=0;i<6;i++){
   const z=i*.79-2;
   path([at(q,-7,-2.67,z),at(q,7,-2.67,z)],neon[i%4],.022,2.65,.36,54);
   for(let j=0;j<5;j++)mesh(new THREE.BoxGeometry(.31,.03,.28),neon[i%4],2.48,(k,m)=>{
    m.position.set((j*2.6+18*k)%13-6.5,.07,z-.3);m.rotation.y=Math.PI/4;
   },55);
  }
  for(let i=0;i<12;i++)sprite(pixel(i%4),q,.38,2.19,(k,m)=>{
   const t=i*tau/12+k*5,r=Math.sin(k*Math.PI)*3.4;
   m.position.x+=r*Math.cos(t);m.position.y+=r*.41*Math.sin(t)-.61*k;m.position.z+=r*.5*Math.sin(t);
  });
  cue(c,1.73,()=>foes((p,i)=>{beam(q,p,neon[i%4],.18,.62);beam(q,p,'#ffffff',.066,.55);}));
 }
},(c,o,h,a,p)=>{
 if(o.ult){cubes(p,14);pulse(p,neon[0],h,1.25);return true;}
 if(o.skey!=='dsS2')return false;
 for(let i=0;i<3;i++)sprite(pixel(i),a,.49,.41,(k,m)=>{
  m.position.lerpVectors(a,p,k);m.position.y+=(i-1)*.82*Math.sin(k*Math.PI);
 });
 cue(c,.29,()=>{cubes(p,9);pulse(p,neon[2],h);});return true;
},(b,t)=>{b.spine.rotation.z+=.04*Math.sin(3*t);b.legLR.rotation.z+=.093*Math.cos(t*3);b.head.rotation.z+=.05*Math.cos(3*t);});

// 紙上雲山
const red='#ed482e',ink='#152733',paper='#fff1cf';
function crane(){
 return texture('foldBird',g=>{
  const faces=[
   ['#b42317','M-119 -16L-71 -39L-30 29L-56 27L-75 -22Z'],
   ['#ffa36a','M-44 31L-63 -91L20 5Z'],
   ['#d93c28','M-43 34L-8 -26L46 31Z'],
   ['#ff7050','M-12 15L77 -98L34 33Z'],
   ['#8e1a19','M-38 35L11 4L116 44L42 36Z'],
   ['#fa503d','M-36 34L38 34L-5 65Z']
  ];
  for(const [col,d] of faces){const shape=new Path2D(d);g.fillStyle=col;g.strokeStyle=paper;g.lineWidth=2;g.fill(shape);g.stroke(shape);}
 });
}
function flock(a,b,n,life){
 for(let i=0;i<n;i++)sprite(crane(),a,.54+i%3*.12,life,(k,m)=>{
  const t=Math.min(1,k*1.21),f=Math.sin(t*Math.PI);
  m.position.lerpVectors(a,b,t);m.position.y+=f*(.83+Math.sin(i*4)*1.31);
  m.position.z+=f*Math.cos(i*2.4);m.scale.x=-(.54+i%3*.12);m.material.rotation=.43*Math.cos(t*Math.PI);
 });
}
epic('hollow_ink',{
 hoS1(c){stagePlay(c,'ho:melt');const a=cfHand(c);if(a)foes(p=>flock(a,p,2,.56));},
 hoS2(c){stagePlay(c,'ho:invert');const a=point(c);if(a)foes(p=>{arc(p,a,red,1,.024,.64);flock(p,a,2,.71);});},
 hoUlt(c){
  stagePlay(c,'ho:mind');backdrop(2,2.86);
  const a=cfHand(c);if(!a)return;
  const q=new THREE.Vector3(0,2.01,-3);
  cfFocus(-.25,.32,-.92,1.8);
  for(let i=0;i<15;i++){
   const p=at(q,-6+i*.88,.82*Math.sin(i*1.7),1.65);
   cue(c,i*.058,()=>flock(a,p,1,1.48));
  }
  cue(c,1.57,()=>foes(p=>{flock(at(p,1.61,2.92),p,3,.82);hoop(p,red,1,.65);}));
 }
},(c,o,h,a,p)=>{
 const second=o.label?.includes('2');
 cue(c,second?.21:.09,()=>{
  cut(p,second?red:ink,second?-.76:.76,.96);scatter(crane(),p,4,.26,.53);
  pulse(p,second?red:paper,h,.75);
 });return true;
},(b,t)=>{b.armLL.rotation.z+=.036*Math.sin(1.7*t);b.skirt.rotation.z+=.048*Math.sin(t);b.head.rotation.z+=.041*Math.cos(t);});
})();

;
'use strict';
(()=>{
const {sat,at,point,team,foes,cue,sprite,hoop,pulse,motion,register}=Choreo;
const {motif,travel}=StageProps;
const wave=motif('surf',['#1462c7','M-121 100Q-83 69 -63 -14C-23 -144 110 -115 110 -9Q77 -80 35 -28Q-10 27 119 99Z'],['#21cefc','M-110 96Q-63 32 -41 -27Q-13 -91 54 -74Q-42 -41 66 95Z'],['#edffff','M-80 6C-36 -129 106 -131 112 -4Q94 -25 90 8Q78 -17 65 4Q81 -55 18 -49Q-41 -52 -80 6M-72 102Q-27 7 -15 57L14 32L9 72L76 102Z']);
function tide(p){hoop(at(p,0,-.81),'#6afaff',.92,.67,true);}
function card(c){tide(point(c));}
motion('fn:foam',.82,[[.26,{y:.11,head:.12}],[.61,{sy:.93,skirt:-.12}]]);
motion('fn:surge',.74,[[.15,{x:-.06}],[.4,{y:.16,x:.14,armLL:.15}],[.66,{sy:.91}]]);
motion('fn:break',3,[[.14,{sy:.93}],[.32,{y:.25,skirt:.13}],[.45,{y:.33,head:.12}],[.59,{x:.28,y:.18,armUL:-.16}],[.74,{sy:.88,x:.24}],[.9,{x:.09}]]);
register('fanny',2.21,.79,{
 fnC0:card,fnC1:card,
 fnS1(c){stagePlay(c,'fn:foam');team(tide);},
 fnS2(c){stagePlay(c,'fn:surge');foes(q=>travel(wave,at(q,-1),q,1.31,.58));},
 fnUlt(c){
  stagePlay(c,'fn:break');cfSky('#042753',2.88,.94);cfFocus(-1.19,.07,-1.34,1.14);
  for(let i=0;i<5;i++)cue(c,i*.14,()=>{
   const p=new THREE.Vector3(-5.2,1.06,i*.92-2);
   sprite(wave(),p,3.74,2.18,(k,m)=>{
    m.position.x+=11*k;m.position.y+=.51*Math.sin(k*7+i);
    m.scale.y*=sat(k*5)*(.87+.25*Math.sin(6*k));
   },1.31,i<2?231:5300);
  });
  cue(c,1.1,()=>cfFocus(1.22,.22,-.82,1.48));
 }
},(c,t,o,h,a,b)=>{cfBurst(b,'#beffff',24,3,.25);tide(b);pulse(b,'#089aff',h,o.ult?1.53:.81);});
})();

;
'use strict';
(()=>{
const {at,point,team,foes,cue,sprite,pulse,motion,register}=Choreo;
const {motif,travel,rain,burst}=StageProps;
const coin=motif('oldCash',['#f3ac30','M-99 0A99 99 0 1 1 99 0A99 99 0 1 1 -99 0M-28 -28H28V28H-28Z'],['#fff4a3','M-84 0A84 84 0 1 1 84 0A84 84 0 1 1 -84 0M-36 -36H36V36H-36Z',9],['#ac451c','M-60 -12V12M60 -12V12M-12 -60H12M-12 60H12',12]);
motion('be:pay',.71,[[.25,{armLR:.17}],[.47,{x:.12,spine:-.09}]]);
motion('be:collect',.79,[[.3,{x:.11,armUL:-.09}],[.63,{x:-.1,head:.12}]]);
motion('be:fortune',2.98,[[.16,{head:.11,sy:.94}],[.35,{armLL:.17,y:.09}],[.51,{skirt:.11,spine:.09}],[.67,{x:.18,sy:.92,armLL:-.2}],[.85,{head:-.11}]]);
register('belle',2.14,.84,{
 beS1(c){stagePlay(c,'be:pay');travel(coin,cfHand(c),point(T()),.66,.42,.62,4);},
 beS2(c){stagePlay(c,'be:collect');foes((q,i,u)=>{if(u.gem)team(p=>travel(coin,q,p,.43,.69,.62,4));});},
 beUlt(c){
  stagePlay(c,'be:fortune');const a=point(c),b=point(T());cfSky('#093027',2.9);cfFocus(a.x*.48,.21,-1.2,1.21);
  rain(c,coin,a,19,1.13,.53,1.04);
  foes(q=>{for(let i=-1;i<=1;i++)travel(coin,q,at(b,0,2),.65,1.54,1.5,i*5);});
  cue(c,1.17,()=>{cfFocus(b.x*.59,0,-1.76,1.51);
   sprite(coin(),at(b,0,2),2.49,1.21,(k,m)=>{m.position.y-=2.74*k**3;m.material.rotation=k*3;});
  });
 }
},(c,t,o,h,a,p)=>{if(o.ult)threeShake(.4);burst(coin,p,o.ult?14:4,.44);pulse(p,'#ffbf38',h);});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,cue,path,beam,pulse,motion,register}=Choreo;
const {motif,travel,spin,burst}=StageProps;
const star=motif('fortuneStar',['#ffc459','M0 -112L29 -35L109 -32L50 18L66 99L0 54L-66 99L-50 18L-109 -32L-29 -35Z'],['#fff7dc','M0 -87L4 0L-86 -25L-21 -23ZM0 0L83 -24L35 14L49 72ZM0 0L-49 72L0 36Z']);
motion('hn:rise',.84,[[.18,{x:-.06}],[.54,{x:.15,y:.14,armLR:.13}]]);
motion('hn:fall',.81,[[.27,{x:-.11,y:.14}],[.6,{x:-.19,sy:.91,skirt:.14}]]);
motion('hn:orbit',3.12,[[.2,{armLL:.14,head:.13}],[.43,{y:.21,skirt:.09}],[.62,{y:.31,spine:.09}],[.73,{x:.14,spine:-.11,armLL:-.23}],[.84,{sy:.94}]]);
register('haina',2.3,.82,{
 hnS1(c){stagePlay(c,'hn:rise');team(p=>travel(star,p,at(p,0,1.15),.44,.68,0,2));},
 hnS2(c){stagePlay(c,'hn:fall');burst(star,point(c),6,.49);},
 hnUlt(c){
  stagePlay(c,'hn:orbit');cfSky('#100937',3.04,.96);const a=point(c),b=point(T()),p=at(b,-1,2.18);
  cfFocus(-.21,.41,.38,1.54);
  const pts=Array.from({length:9},(_,i)=>at(a,Math.cos(i*tau/9)*1.86,Math.sin(i*tau/9)*1.65));
  path([...pts,pts[0]],'#9773fd',.019,1.57,.52);
  pts.forEach((q,i)=>{spin(star,q,.56,1.1,1.25);cue(c,.81+.057*i,()=>travel(star,q,p,.52,.65,.73,5));});
  cue(c,1.63,()=>{cfFocus(b.x*.61,.32,-1.65,1.23);travel(star,p,b,2.19,.79,.41,3);beam(p,b,'#fff394',.12,.82);});
 }
},(c,t,o,h,a,b)=>{burst(star,b,13,.58);pulse(b,'#ffdb72',h,1.56);threeShake(.33);});
})();

;
'use strict';
(()=>{
const {sat,at,point,team,foes,cue,mesh,path,hoop,cut,glow,pulse,motion,register}=Choreo;
const brass='#ffbd67';
function radio(p,n=3){
 for(let i=1;i<=n;i++)hoop(p,brass,i*.29,.74);
}
function send(c){radio(point(c),2);}
motion('mx:code',.79,[[.19,{head:.1,armLR:.11}],[.38,{head:-.08}],[.62,{head:.09}]]);
motion('mx:decode',.75,[[.38,{spine:-.1,x:.09}],[.67,{head:-.12}]]);
motion('mx:radio',2.87,[[.15,{sy:.95,head:-.09}],[.31,{head:.09,armLR:.13}],[.42,{head:-.05}],[.58,{x:.08,armLL:-.11}],[.74,{x:-.1,spine:.14,glow:.75}]]);
register('moss',2.09,.78,{
 mxC0:send,mxC1:send,
 mxS1(c){stagePlay(c,'mx:code');team(q=>radio(q,2));},
 mxS2(c){stagePlay(c,'mx:decode');foes(q=>{radio(q);cut(q,brass,-.91,.56);});},
 mxUlt(c){
  stagePlay(c,'mx:radio');const a=point(c),b=point(T());cfFocus(a.x*.68,.17,-1.81,1.03);cfSky('#261e25',2.73);
  radio(a,5);
  [...'...---...'].forEach((s,i)=>cue(c,.12*i,()=>{
   const q=at(a,.57*i,1.41);const w=s==='-'?.44:.13;
   mesh(new THREE.BoxGeometry(w,.13,.12),brass,1.94-i*.12,(k,m)=>m.position.lerpVectors(q,b,sat((k-.45)*2.1)));
  }));
  cue(c,1.12,()=>{cfFocus(.38,0,-.88,1.43);
   path(Array.from({length:73},(_,i)=>{const p=a.clone().lerp(b,i/72);p.y+=i%2?Math.sin(i*1.1)*.81:0;return p;}),'#ffdf98',.026,1.13,.68);
  });
  cue(c,2.04,()=>team(q=>radio(q,2)));
 }
},(c,t,o,h,a,b)=>{radio(b,4);pulse(b,brass,h,1.3);});
})();

;
'use strict';
(()=>{
const {at,point,team,foes,cue,path,cut,glow,pulse,motion,register}=Choreo;
const {motif,spin,burst}=StageProps;
const flower=motif('jasmine',['#fffde8','M0 -21Q-73 -108 0 -115Q56 -108 22 -20Q113 -76 107 -13Q108 41 23 8Q110 78 51 98Q0 109 0 21Q-8 123 -67 91Q-103 55 -24 7Q-124 27 -106 -34Q-85 -79 0 -21'],['#ffcf39','M-20 0A20 20 0 1 1 20 0A20 20 0 1 1 -20 0']);
function bolt(a,b,w=.05){
 const pts=Array.from({length:13},(_,i)=>{const p=a.clone().lerp(b,i/12);if(i&&i<12){p.y+=rnd2(-.29,.29);p.x+=rnd2(-.24,.24);}return p;});
 path(pts,'#ffcb00',w,.37,.13);path(pts.map(p=>at(p,0,0,.05)),'#ffffe9',w*.45,.33,.11);
}
motion('js:find',.64,[[.32,{sy:.89,spine:-.09}],[.53,{x:.16}]]);
motion('js:step',.74,[[.14,{x:-.15}],[.28,{x:.22,skirt:.12}],[.57,{x:-.07}],[.71,{x:.16}]]);
motion('js:swap',2.73,[[.16,{sy:.84,spine:-.14}],[.33,{x:.33,glow:1}],[.45,{x:-.14,sy:.91}],[.61,{x:.27,y:.16}],[.7,{x:.42,skirt:.17}],[.85,{x:.11,sy:.93}]]);
register('jasmine',1.98,.75,{
 jsS1(c){stagePlay(c,'js:find');spin(flower,point(T()),.86,.74,2);},
 jsS2(c){stagePlay(c,'js:step');team(q=>bolt(point(c),q,.025));},
 jsUlt(c){
  stagePlay(c,'js:swap');const a=point(c);cfSky('#172215',2.63,.96);cfFocus(a.x*.64,.15,-1.88,.76);
  burst(flower,a,13);let prev=a;
  foes((q,i)=>{const from=prev;prev=q;
   cue(c,.62+.21*i,()=>{bolt(from,q,.091);cut(q,'#faff58',i%2?.72:-.72,1.63);burst(flower,q);});
  });
  cue(c,.78,()=>cfFocus(.81,.23,-.7,1.51));
  cue(c,1.78,()=>foes(q=>bolt(at(q,.41,4),q,.104)));
 }
},(c,t,o,h,a,b)=>{if(!o.ult)bolt(a,b);burst(flower,b,6);pulse(b,'#ffe623',h,o.ult?1.29:.68);});
})();

;
'use strict';
(()=>{
const {tau,sat,at,point,team,foes,cue,sprite,arc,hoop,cut,glow,texture,pulse,motion,register}=Choreo;
const {motif,travel,burst}=StageProps;
const pink='#ff83c2',milk='#fff5ff',ink='#512870';
function heart(col){
 return texture('foil'+col,g=>{
  const shape=new Path2D('M0 70C-151 -9 -70 -136 0 -69C70 -136 151 -9 0 70Z');
  const grad=g.createRadialGradient(-34,-52,4,0,-5,91);
  grad.addColorStop(0,'#fffafd');grad.addColorStop(.29,col);grad.addColorStop(.77,col);
  grad.addColorStop(.91,col===ink?'#24112e':'#c47ebc');grad.addColorStop(1,milk);
  g.fillStyle=grad;g.fill(shape);g.lineWidth=3;g.strokeStyle='#ffc2e8';g.stroke(shape);
  g.fillStyle=col;g.fill(new Path2D('M0 65L-10 82H10Z'));
  g.strokeStyle=milk;g.lineWidth=7;g.stroke(new Path2D('M-64 -38Q-62 -61 -45 -64M47 22L60 4'));
  g.lineWidth=2;g.stroke(new Path2D('M0 82Q20 97 -6 120'));
  g.fillStyle='#ee589f';g.fill(new Path2D('M0 77L-21 68V88L0 80L21 88V68Z'));
 });
}
const sweet=motif('taffy',['#ff94c1','M-49 0L-103 -46V46ZM49 0L103 -46V46Z'],[milk,'M-54 0A54 54 0 1 1 54 0A54 54 0 1 1 -54 0'],['#ff509e','M0 0Q-8 -15 -19 0C-30 37 33 40 35 0Q34 -36 -2 -41',12]);
function gift(c,u,count,col){
 const a=cfHand(c),b=point(u,1.06);if(!a||!b)return;
 for(let i=0;i<count;i++){
  const end=at(b,(i-(count-1)*.5)*.31,i%2*.23);
  sprite(heart(col),a,count===1?1.15:.79,.88,(k,m)=>{
   const s=sat(k*1.68);m.position.lerpVectors(a,end,s);m.position.y+=Math.sin(s*Math.PI)*.74+.18*k;
   m.material.rotation=.21*Math.sin(i+6*k);
  });
 }
 cue(c,.54,()=>{burst(sweet,b,6,.34);glow(b,pink,1.5,.41);});
}
motion('bal:send',.84,[[.21,{sy:.94,head:.11}],[.47,{y:.15,armLL:.1,skirt:-.09}],[.73,{y:.06,head:-.07}]]);
motion('bal:pop',.8,[[.2,{x:-.06,armLL:.12}],[.42,{x:.095,head:-.15,armLL:-.13}],[.65,{y:.1,skirt:.12}]]);
motion('bal:parade',3.18,[[.14,{sy:.91,head:.09}],[.31,{y:.25,skirt:.13,legLL:.1}],[.49,{y:.33,head:-.12,armUR:-.12}],[.66,{y:.22,head:.12,skirt:-.12}],[.78,{y:.37,glow:1}],[.92,{sy:.95}]]);
register('balloon',2.32,.86,{
 balS1(c){stagePlay(c,'bal:send');gift(c,balPick(c),balK(c,'balS1'),milk);},
 balS2(c){
  stagePlay(c,'bal:pop');const n=balK(c,'balS2');
  foes(q=>{for(let i=0;i<n;i++){
   const a=at(q,(i-(n-1)*.5)*.39,1.55+i%2*.26);
   sprite(heart(ink),a,n===1?1.37:.96,.46,(k,m)=>{
    m.position.lerpVectors(a,q,k*k);m.scale.multiplyScalar(.68+.7*k);
   });
  }});
 },
 balUlt(c){
  stagePlay(c,'bal:parade');const p=point(c),pool=[milk,pink,ink,'#c5abff'];
  cfFocus(p.x*.74,.35,-1.84,1.43);cfSky('#361344',3.1,.95);
  // 從舞台後方升起兩側氣球拱門，糖果沿著彩帶送往全隊。
  for(let i=0;i<17;i++){
   const a=i*Math.PI/16;
   const end=at(p,3.54*Math.cos(a),3.03*Math.sin(a)-.52,-.82);
   cue(c,.041*Math.min(i,16-i),()=>sprite(heart(pool[i%4]),end,1.35,2.71,(k,m)=>{
    m.position.y-=3.61*(1-sat(k*3))**3;m.position.y+=sat((k-.7)*3)**2*2.13;
    m.material.rotation=.23*Math.sin(i+k*9);
   },1,240));
  }
  cue(c,1.19,()=>{cfFocus(-1.38,.22,-.47,1.65);
   team((q,i)=>{const a=at(p,0,1.44),b=at(q,0,.89);
    arc(a,b,pool[i%4],.84,.023,1.18);travel(sweet,a,b,.81,1.14,.84,tau);
   });
  });
  cue(c,2.19,()=>team(q=>{
   const b=at(q,0,1.04);burst(sweet,b,8,.44);
   travel(()=>heart(pink),b,at(b,0,.71),.96,.94);
   hoop(at(q,0,-.72),pink,.77,.76,true);
  }));
 }
},(c,t,o,h,a,p)=>{
 burst(()=>heart(ink),p,7,.5);cut(p,pink,.46,.68);pulse(p,'#d17bff',h,.91);
},{card(c,t){gift(c,t,1,pink);}});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,foes,cue,sprite,path,hoop,beam,glow,texture,pulse,motion,register}=Choreo;
const gold='#ffdc78',light='#fff9dd',fire='#ff5021';

function card(n){
  return texture('lucisCard'+n,g=>{
    g.fillStyle=light;g.fillRect(-70,-108,140,216);
    g.strokeStyle='#c98523';g.lineWidth=6;g.strokeRect(-67,-105,134,210);
    g.lineWidth=2;g.strokeRect(-58,-96,116,192);
    g.fillStyle='#dc8322';
    for(const [x,y] of [[-27,-49],[27,49],[0,0],[27,-49],[-27,49]].filter((_,i)=>i===2?n%2:i<2||n>=4)){
      g.beginPath();g.moveTo(x,y-19);g.lineTo(x+12,y);g.lineTo(x,y+19);g.lineTo(x-12,y);g.fill();
    }
  });
}
function send(c,n){
  const a=cfHand(c),b=at(a,1.13,.52,.38);
  glow(a,gold,1,.39);
  sprite(card(n),a,.76,.72,(k,m)=>{
    m.position.lerpVectors(a,b,k);m.position.y+=.5*Math.sin(Math.PI*k);
    m.material.rotation=.4-.85*k;m.scale.x=.76*(.12+.88*Math.abs(Math.cos(tau*k)));
  });
  cue(c,.56,()=>cfBurst(b,gold,12,1.6,.12));
}
function lance(){
  return texture('lucisLance',g=>{
    g.fillStyle=gold;g.fillRect(-119,-3,183,6);
    for(const side of [-1,1]){
      g.save();g.scale(1,side);g.fillStyle=side<0?light:fire;
      g.fill(new Path2D('M122 0 L48 15 Q24 34 -12 22 L33 10 L9 0Z'));
      g.restore();
    }
    g.fillStyle='#fff';g.fill(new Path2D('M122 0L46 -5L24 0L46 5Z'));
  });
}
function blaze(){
  return texture('lucisFlame',g=>{
    const fill=g.createLinearGradient(0,98,0,-118);
    fill.addColorStop(0,light);fill.addColorStop(.36,'#ffcf56');fill.addColorStop(.7,fire);fill.addColorStop(1,'#fa201100');
    g.fillStyle=fill;
    g.fill(new Path2D('M0 114 Q-82 86 -49 3 Q-43 39 -28 41 C-54 -42 22 -59 -9 -124 Q53 -75 21 15 Q46 3 44 -38 Q90 57 0 114'));
    g.fillStyle=light;
    g.fill(new Path2D('M0 114 Q-38 80 -6 25 Q-9 53 4 57 Q22 31 18 8 Q46 78 0 114'));
  });
}
motion('lc:give',.78,[[.28,{sy:.94,head:.1}],[.54,{y:.09,armLL:-.12,glow:.7}],[.8,{head:-.06}]]);
motion('lc:rise',.96,[[.2,{sy:.94}],[.52,{y:.18,armLL:-.16,skirt:.09,glow:1}],[.79,{y:.1}]]);
motion('lc:throw',2.55,[[.13,{sy:.9,head:.1}],[.36,{y:.81,skirt:.13,legLL:.11}],[.52,{y:.94,x:-.09,armUR:.08}],[.62,{x:.21,y:.78,head:.13,glow:1}],[.78,{y:.27}],[.86,{sy:.91}]]);
register('lucis',1.86,.69,{
  lcC0(c){stagePlay(c,'lc:give');send(c,c.cards[0]);},
  lcC1(c){stagePlay(c,'lc:give');send(c,c.cards[1]);},
  lcC2(c){stagePlay(c,'lc:give');send(c,c.cards[2]);},
  lcC3(c){stagePlay(c,'lc:give');send(c,c.cards[3]);},
  lcS1(c){
    stagePlay(c,'lc:give');
    const p=point(c);
    cfFlash(p,'#ff143a',2,.32);cfBurst(p,'#ff1741',14,1.7,.16);
    // 讀取技能結算時實際打出的點數。
    const before=state.enPlayed;
    cue(c,.36,()=>send(c,Math.min(5,Math.max(2,state.enPlayed-before))));
  },
  lcS2(c){
    stagePlay(c,'lc:rise');
    const p=point(c,0);
    [light,fire].forEach((color,i)=>{
      const pts=Array.from({length:41},(_,j)=>{
        const k=j/40,a=k*tau*1.5+i*Math.PI;
        return at(p,.39*Math.cos(a),k*3.3,.39*Math.sin(a));
      });
      path(pts,color,.094,.96,.47);path(pts,light,.038,.89,.45);
    });
    cue(c,.32,()=>team(q=>{
      hoop(q,gold,.78,.85,true);hoop(q,light,.57,.65,true);
      glow(q,gold,1.38,.78);
    },.04));
  },
  lcUlt(c){
    stagePlay(c,'lc:throw');
    const p=point(c);
    cfSky('#451725',2.42,.84);cfFocus(p.x*.75,.46,-1.4,1.33);
    hoop(at(p,0,-.7),gold,.91,.65,true);
    cue(c,.87,()=>{
      const a=cfHand(c,'R'),b=point(T(),.39);
      if(!b)return;
      a.y+=.37;
      const angle=Math.atan2(b.y-a.y,b.x-a.x);
      glow(a,gold,1.6,.52);
      sprite(lance(),a,2.48,.99,(k,m)=>{
        const t=Math.max(0,(k-.57)/.43);
        m.position.lerpVectors(a,b,t*t);m.material.rotation=angle+1.36*Math.max(0,1-k*2);
      });
      cue(c,.56,()=>{
        cfFocus(b.x*.8,.2,b.z,1.24);
        beam(a,b,fire,.12,.5);beam(a,b,light,.052,.5);
      });
    });
    cue(c,1.76,()=>foes(q=>{
      const base=at(q,0,-.68);
      hoop(base,fire,1,.69,true);
      for(let i=-2;i<=2;i++){
        const height=3.4-Math.abs(i)*.6;
        sprite(blaze(),base,height,.79,(k,m)=>{
          const rise=1-(1-k)**6;
          m.position.y+=height*.41*rise;
          m.position.x+=i*(.26+.28*k)*rise;
          m.material.rotation=-i*.23+.06*Math.sin(k*14+i);
          m.scale.set(height*(.55-.27*k),height*rise,1);
        });
      }
      glow(q,fire,2.6,.61);cfBurst(q,fire,22,3,.24);
    }));
  }
},(c,t,o,h,a,p)=>{pulse(p,light,h,1.17);});
})();

;
'use strict';
(()=>{
const {tau,at,point,foes,cue,sprite,path,glow,texture,scatter,motion,register}=Choreo;
function kapok(single=false){
  return texture(single?'mxPetal':'mxBloom',g=>{
    const grad=g.createLinearGradient(0,0,0,-110);
    grad.addColorStop(0,'#ffbd43');grad.addColorStop(.4,'#cb092a');grad.addColorStop(1,'#ff5041');
    g.fillStyle=grad;g.strokeStyle='#ffdf89';g.lineWidth=4;
    if(single){g.translate(0,94);g.scale(1.25,1.75);}
    for(let i=0;i<(single?1:5);i++){
      g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-85,-73,-32,-122,0,-107);
      g.bezierCurveTo(53,-126,67,-54,0,0);g.fill();g.stroke();
      g.beginPath();g.moveTo(0,0);g.lineTo(6,-47);g.stroke();g.rotate(tau/5);
    }
    if(!single)for(let i=0;i<16;i++){
      g.rotate(tau/16);g.fillStyle='#fff7a1';g.beginPath();g.arc(0,18+i%3*6,5,0,tau);g.fill();
    }
  });
}
function bloom(p,size,life){
  sprite(kapok(),p,size,life,(k,m)=>{
    m.scale.setScalar(size*(1-(1-k)**7));m.material.rotation=k*.8;
  });
}
function swirl(p,n,r,life){
  for(let i=0;i<n;i++)sprite(kapok(true),p,.15+.07*(i%4),life,(k,m)=>{
    const a=i*2.4+k*tau*1.4,d=r*(.55+.45*Math.sin(k*Math.PI));
    m.position.add(new THREE.Vector3(d*Math.cos(a),r*(k-.5)+(i%9-4)*.19,d*Math.sin(a)));
    m.material.rotation=a*1.7;
  });
}
function launch(c,t,pill){
  const a=cfHand(c,'R'),b=point(t);
  if(!a||!b)return;
  const life=pill?.32:.45;
  glow(a,'#ffe883',1,life);
  sprite(kapok(pill),a,1,life,(k,m)=>{
    m.position.lerp(b,k*k);m.position.y+=.55*Math.sin(Math.PI*k);
    m.scale.setScalar(pill?.43:Math.min(1,k*5));m.material.rotation=k*4;
  });
  cue(c,life,()=>{
    cfFlash(b,'#ff7947',1.6,.32);
    scatter(kapok(true),b,pill?7:22,.29,.65,pill?.7:1.6);
  });
}
motion('mx:flick',.76,[[.22,{x:-.08,armLR:.12}],[.48,{x:.16,armLR:-.17,head:.08}],[.72,{x:.08}]]);
motion('mx:coil',1.1,[[.25,{sy:.96,head:.09}],[.61,{y:.16,armLR:.09,glow:.65}]]);
motion('mx:gale',2.5,[[.15,{sy:.93}],[.43,{y:.49,armLR:.16,skirt:.08}],[.63,{y:.42,armLR:-.19,glow:1}],[.9,{y:.05}]]);
register('maxin',1.55,.95,{
  xnS1(c){
    stagePlay(c,'mx:flick');
    const hand=cfHand(c);
    glow(hand,'#85ffae',1.1,.8);
    const scales=texture('mxScales',g=>{
      g.strokeStyle='#c7ffb1';g.shadowColor='#16ff94';g.shadowBlur=12;g.lineWidth=6;
      for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
        g.beginPath();g.arc(j*37+i*16-32,i*39-90,19,0,Math.PI);g.stroke();
      }
    });
    sprite(scales,at(hand,-.06,.16,.2),.52,.78);
    launch(c,T(),false);
  },
  xnS2(c){
    stagePlay(c,'mx:coil');
    const p=point(c);
    swirl(p,22,1,1.45);
    const vine=Array.from({length:55},(_,i)=>at(p,.72*Math.cos(i*.31),i*.04-1,.72*Math.sin(i*.31)));
    path(vine,'#458657',.042,1.5,.48);
    vine.forEach((q,i)=>{
      if(i%3)return;
      cue(c,i*.013,()=>{
        path([q,at(q,.06,.11),at(q,.15,.16)],'#cfdd74',.022,.72);
        if(i%9===0)bloom(q,.57,.85);
      });
    });
  },
  xnUlt(c){
    stagePlay(c,'mx:gale');cfSky('#360e25',2.5,.8);
    foes((p,i)=>{
      cue(c,.18+i*.06,()=>swirl(p,40,2.3,2.1));
      for(let j=0;j<7;j++)cue(c,1.14+j*.067,()=>{
        const q=at(p,.54*Math.cos(j*2.4),j*.23-.66,.55);
        bloom(q,.47+j%3*.14,1);
        glow(q,'#ff4835',.8,.62);
      });
    });
  }
},(c,t,opt,hurt,a,p)=>{cfBurst(p,'#ff5242',12,1.5,.14);hurt();},{
  card(c,t){stagePlay(c,'mx:flick');launch(c,t,true);}
});
})();

;
'use strict';
(()=>{
const {tau,at,point,foes,cue,sprite,mesh,beam,hoop,glow,texture,motion,register}=Choreo;
const gold='#ffd475', violet='#a05bff', frost='#e5f6ff';

function featherInk(colors){
  return texture('egFeather'+colors.join(''),g=>{
    const dye=g.createLinearGradient(-106,0,104,0);
    colors.forEach((col,i)=>dye.addColorStop(i/Math.max(1,colors.length-1),col));
    g.shadowColor=colors[0];g.shadowBlur=13;g.fillStyle=dye;
    g.beginPath();g.moveTo(-108,24);g.quadraticCurveTo(-73,8,-57,1);
    g.bezierCurveTo(-47,-29,44,-63,103,-34);
    g.bezierCurveTo(65,10,-2,47,-59,13);g.closePath();g.fill();
    g.shadowBlur=0;g.strokeStyle='#fff5dc';g.lineWidth=3;
    g.beginPath();g.moveTo(-106,24);g.quadraticCurveTo(-5,-14,83,-30);g.stroke();
    g.globalAlpha=.65;g.lineWidth=1.4;
    for(let i=0;i<13;i++){
      const x=-57+i*10,y=6-i*2.7;
      g.beginPath();g.moveTo(x+17,y-3);g.lineTo(x-3,y-19*Math.sin((i+1)*.21));
      g.moveTo(x+17,y-3);g.lineTo(x+6,y+17*Math.sin((i+1)*.22));g.stroke();
    }
  });
}

function wing(g){
  const light=g.createLinearGradient(0,-89,0,89);
  light.addColorStop(0,'#ffffff');light.addColorStop(.54,'#e9f7ff');light.addColorStop(1,'#9dbde6');
  g.fillStyle=light;g.strokeStyle='#acc7ea';g.lineWidth=1.5;
  g.beginPath();g.moveTo(0,29);g.bezierCurveTo(31,-46,87,-44,117,-94);
  g.quadraticCurveTo(116,-49,105,-20);
  for(let i=0;i<9;i++){
    const x=106-i*10,y=-18+i*7;
    g.quadraticCurveTo(x+12,y+23,x-8,y+28);g.lineTo(x-4,y+7);
  }
  g.quadraticCurveTo(11,66,0,29);g.fill();g.stroke();
}

function egretInk(){
  return texture('egBird',g=>{
    g.shadowColor='#c5e4ff';g.shadowBlur=11;
    wing(g);g.save();g.scale(-1,1);wing(g);g.restore();
    g.fillStyle='#fff9e7';g.beginPath();g.moveTo(-29,64);
    g.quadraticCurveTo(-28,35,-6,20);g.quadraticCurveTo(20,9,15,-5);
    g.bezierCurveTo(13,-18,-7,-20,1,-31);g.quadraticCurveTo(8,-41,25,-32);
    g.lineTo(51,-29);g.lineTo(27,-24);g.quadraticCurveTo(20,-21,22,-13);
    g.bezierCurveTo(53,18,-6,51,-29,64);g.fill();
  });
}

function sunInk(){
  return texture('egSun',g=>{
    const light=g.createRadialGradient(0,0,10,0,0,107);
    light.addColorStop(0,'#fff9d6');light.addColorStop(.65,'#ffc46e');light.addColorStop(1,'#efa95800');
    g.fillStyle=light;g.beginPath();g.arc(0,0,108,0,tau);g.fill();
    g.strokeStyle='#fff1bf';g.lineWidth=3;
    for(const r of [67,81]){g.beginPath();g.arc(0,0,r,0,tau);g.stroke();}
    for(let i=0;i<24;i++){
      g.rotate(tau/24);g.beginPath();g.moveTo(0,-86);g.lineTo(0,i%2?-99:-110);g.stroke();
    }
  });
}

function risingLights(p,count,color){
  for(let i=0;i<count;i++)sprite(T3.glowTex,p,.29,.68,(k,m)=>{
    m.material.color.set(color);
    m.position.x+=(i-(count-1)/2)*(.19+.31*k);
    m.position.y+=.12+i*.1+1.58*k;
  });
}

motion('eg:reflect',.86,[[.25,{head:.07,armUL:.08}],[.57,{y:.1,armLL:.14,glow:.65}],[.82,{armLL:.05}]]);
motion('eg:spread',1.05,[[.2,{sy:.96}],[.49,{y:.2,armUL:.14,armUR:-.19,skirt:.08}],[.72,{y:.09,glow:.6}]]);
motion('eg:solstice',2.48,[[.17,{head:-.07}],[.42,{y:.32,armUL:.16,armUR:-.19}],[.67,{y:.41,glow:1,skirt:.08}],[.91,{y:.05}]]);

register('egret',1.85,.63,{
  egS1(c){
    const target=T(),foot=point(target,0),body=point(target);
    stagePlay(c,'eg:reflect');
    if(!foot||!body)return;
    cue(c,.09,()=>{
      const lantern=at(cfHand(c,'L'),.16,-.22,.12);
      glow(lantern,gold,.9,.63);
      risingLights(lantern,4,violet);
      beam(lantern,at(foot,0,.07,.2),gold,.06,.5);
      mesh(new THREE.CircleGeometry(.72,48),'#261342',.73,(k,m)=>{
        m.position.copy(at(foot,0,.023,.16));m.rotation.x=-Math.PI/2;
        m.scale.set(.35+.75*Math.min(1,k*5),.63,1);
      },5200,.85);
      const actor=actorOf(target);
      const mirror=actor?.rig?.meshes.find(m=>m.userData.layer===0)?.material.map;
      if(mirror){
        mesh(new THREE.PlaneGeometry(1.25,.77),'#c8a1ff',.66,(k,m)=>{
          m.position.copy(at(foot,0,.033,.21));m.rotation.x=Math.PI/2;
          m.scale.x=actor.face*(1+.065*Math.sin(k*tau*3));
        },5201,.64).material.map=mirror;
      }
      hoop(at(foot,0,.038,.16),violet,.75,.68,true);
    });
    cue(c,.31,()=>{
      sprite(featherInk([violet,frost]),at(foot,0,.16,.35),1.74,.46,(k,m)=>{
        m.position.y+=(body.y-foot.y+.68)*Math.min(1,k*2.6);
        m.material.rotation=1.2;m.scale.set(1.74,1.4,1);
      });
    });
  },
  egS2(c){
    const p=point(c,.72);
    stagePlay(c,'eg:spread');
    if(!p)return;
    const body=actorOf(c).rig?.meshes.find(m=>m.userData.layer===0);
    const behind=(body?.renderOrder??0)-1;
    for(const side of [-1,1]){
      const flare=texture('egWing'+side,g=>{
        g.scale(side,1);g.translate(-106,-20);g.scale(1.9,.92);wing(g);
      });
      sprite(flare,p,2.45,.84,(k,m)=>{
        const spread=1-(1-k)**5;
        m.position.copy(point(c,.72)||p);
        m.position.x+=side*(.42+spread*.52);m.position.z-=.13;
        m.scale.set(2.45*(.4+.6*spread),2.45,1);
        m.material.rotation=side*(.42-.51*spread);
      },1,behind);
    }
    risingLights(at(p,0,.12,.36),3,gold);
    const plume=featherInk([gold,frost]);
    foes((q,i)=>{
      cue(c,.17+i*.035,()=>{
        for(let j=0;j<9;j++)sprite(plume,at(q,-1.18+(j%3)*.6,1.14+Math.floor(j/3)*.3,.36),.53,.56,(k,m)=>{
          m.position.x+=1.8*k;m.position.y-=2*k;
          m.material.rotation=-.65-(j%3)*.13;
        });
      });
    });
  },
  egUlt(c){
    stagePlay(c,'eg:solstice');cfSky('#10132f',2.48,.92);
    sprite(sunInk(),new THREE.Vector3(0,1.22,-2.8),3.85,2.38,(k,m)=>{
      m.position.y+=2.24*(1-(1-k)**3);
    },1,5050);
    cue(c,.76,()=>{
      sprite(egretInk(),new THREE.Vector3(-8,2.9,.35),7.4,1.62,(k,m)=>{
        m.position.x+=16*k;m.position.y+=1.13*Math.sin(Math.PI*k);
        m.scale.set(7.4,4.1+.82*Math.sin(k*tau*2),1);
        m.material.rotation=.1-.22*k;
      });
    });
  }
},(c,t,opt,hurt)=>{hurt();},{
  feather(c,targets,info){
    const hand=cfHand(c,'R');
    if(!hand)return;
    const colors=[...info.elems.map(elemCol),gold];
    const plume=featherInk(colors);
    const halo=info.resonance&&elemCol(info.resonance);
    const origin=at(hand,0,.19+.08*(info.index-(info.total-1)/2),.3);
    glow(origin,halo||gold,.7,.23);
    for(const target of targets){
      const p=point(target);
      if(!p)continue;
      const end=at(p,0,0,.44);
      const angle=Math.atan2(end.y-origin.y,end.x-origin.x);
      sprite(plume,origin,1.35,.39,(k,m)=>{
        m.position.lerp(end,Math.min(1,k*1.57));
        m.position.y+=.43*Math.sin(Math.PI*k);
        m.material.rotation=angle+.24*(1-k);
      });
      cue(c,.21,()=>{
        cfFlash(end,halo||gold,1.08,.20);
        if(halo)hoop(end,halo,1.06,.22);
      });
    }
  }
});
})();

;
'use strict';
(()=>{
if(typeof THREE==='undefined') return;
const {tau,sat,at,point,team,cue,sprite,mesh,glow,texture,motion,register}=Choreo;
const amber='#ff9b47', gold='#ffd68d', cream='#fff0d0';

const flame=texture('ccFlame',g=>{
  const heat=g.createLinearGradient(0,91,0,-108);
  heat.addColorStop(0,cream);heat.addColorStop(.42,amber);heat.addColorStop(1,'#db532f');
  g.shadowColor=amber;g.shadowBlur=24;g.fillStyle=heat;
  g.beginPath();g.moveTo(-22,91);g.bezierCurveTo(-99,61,-54,12,-69,-44);
  g.quadraticCurveTo(-29,-26,-31,17);g.bezierCurveTo(12,-17,24,-77,3,-107);
  g.bezierCurveTo(69,-79,41,-20,54,-2);g.quadraticCurveTo(75,-10,78,-38);
  g.bezierCurveTo(112,22,59,102,-22,91);g.fill();
  g.shadowBlur=0;g.fillStyle=cream;g.beginPath();g.moveTo(-18,76);
  g.quadraticCurveTo(-45,52,18,-6);g.quadraticCurveTo(52,58,-18,76);g.fill();
});

const cup=texture('ccCup',g=>{
  g.shadowBlur=20;g.shadowColor=gold;
  g.strokeStyle='#f2c487';g.lineWidth=12;g.beginPath();g.ellipse(63,9,24,25,-.35,0,tau);g.stroke();
  g.fillStyle=cream;g.beginPath();g.ellipse(0,58,85,14,0,0,tau);g.fill();
  g.beginPath();g.moveTo(-65,-19);g.bezierCurveTo(-61,69,58,69,65,-19);g.closePath();g.fill();
  g.shadowBlur=0;g.fillStyle='#63331d';g.beginPath();g.ellipse(0,-19,65,16,0,0,tau);g.fill();
  g.strokeStyle=gold;g.lineWidth=3;g.stroke();
  g.strokeStyle='#ffe6bb';g.beginPath();g.moveTo(-13,-36);
  g.bezierCurveTo(-39,-64,16,-54,-3,-90);g.moveTo(13,-40);g.quadraticCurveTo(37,-64,22,-77);g.stroke();
});

const sweets=[['#e58b53','#603322'],['#f5b585','#a44b39'],['#ffd89c','#874321']].map(([icing,base],i)=>
  texture('ccSweet'+i,g=>{
    g.shadowBlur=24;g.shadowColor=amber;
    g.fillStyle=base;g.beginPath();g.roundRect(-70,-25,140,83,i===1?34:13);g.fill();
    g.shadowBlur=0;g.fillStyle=icing;g.beginPath();g.ellipse(0,-26,70,27,0,0,tau);g.fill();
    g.fillStyle=cream;g.beginPath();g.ellipse(0,17,64,7,0,0,Math.PI);g.fill();
    g.beginPath();g.moveTo(-25,-31);g.quadraticCurveTo(-15,-64,0,-67);
    g.quadraticCurveTo(16,-67,25,-31);g.quadraticCurveTo(0,-16,-25,-31);g.fill();
    g.fillStyle='#ad4729';g.beginPath();g.arc(i*5-5,-66,10,0,tau);g.fill();
  }));

const windowLight=texture('ccWinterWindow',g=>{
  g.fillStyle='#251f36';g.strokeStyle='#966345';g.lineWidth=9;
  g.beginPath();g.roundRect(-88,-100,176,200,[62,62,5,5]);g.fill();g.stroke();
  g.fillStyle='#ebe2dc';
  for(let i=0;i<25;i++){
    const x=(i*43)%146-73,y=(i*59)%165-78;
    if(y<-55&&Math.abs(x)>53)continue;
    g.beginPath();g.arc(x,y,1+i%3*.55,0,tau);g.fill();
  }
  g.beginPath();g.ellipse(30,-49,14,14,0,0,tau);g.fill();
  g.beginPath();g.moveTo(0,-96);g.lineTo(0,98);g.moveTo(-86,-3);g.lineTo(86,-3);g.stroke();
});

function embers(p,count,life,spread){
  for(let i=0;i<count;i++)sprite(T3.glowTex,p,.15+i%3*.075,life,(k,m)=>{
    const a=i*tau/count;
    m.material.color.set(i%3?amber:cream);
    m.position.x+=Math.cos(a)*spread*k;
    m.position.y+=(.8+Math.sin(a)*spread)*k;
    m.position.z+=.24+Math.sin(a)*k*.18;
  });
}

function steam(p){
  for(let i=0;i<13;i++)sprite(T3.glowTex,p,.35,.56,(k,m)=>{
    const t=i/12,a=t*tau*1.65+k*tau*.55;
    m.material.color.set(i%3?amber:cream);
    m.material.opacity*=.62;
    m.position.x+=Math.cos(a)*(.65-.22*k);
    m.position.y+=t*1.4-.55+.7*k;
    m.position.z+=.32+Math.sin(a)*.48;
  });
}

motion('cc:pour',.69,[[.17,{x:-.08,armLR:-.16,head:-.04}],[.37,{x:.14,armUR:-.29,armLR:.32}],[.62,{x:.08,armLR:.16}]]);
motion('cc:share',.72,[[.24,{sy:.97,head:.06}],[.48,{y:.06,armUR:-.14,armLR:.17,glow:.35}]]);
motion('cc:hearth',2.42,[[.16,{sy:.97,head:.07}],[.36,{y:.12,armUL:.29,armLL:.12}],[.62,{y:.16,glow:.86,head:-.05}],[.87,{glow:.25}]]);

register('coconette',1.93,.56,{
  ccS1(c){
    const target=T();
    stagePlay(c,'cc:pour');
    cue(c,.12,()=>{
      const hand=cfHand(c,'R'),p=point(target);
      if(!hand||!p)return;
      const end=at(p,0,0,.35);
      for(let i=0;i<10;i++)sprite(flame,hand,.84,.31+i*.01,(k,m)=>{
        const t=sat(k*1.14-i*.049), taper=1-i*.052;
        m.position.lerp(end,t);
        m.position.y+=Math.sin(Math.PI*t)*(.96+i*.027);
        m.scale.set(.61*taper,.84*taper,1);
        m.material.rotation=(end.x>hand.x?-1:1)*(.7+1.15*t);
      });
      cue(c,.22,()=>{
        embers(end,12,.42,.89);
        for(let i=0;i<5;i++)sprite(flame,at(end,(i-2)*.22,-.42+i%2*.20),.5,.75,(k,m)=>{
          m.position.y+=k*.39;m.material.rotation=.2*Math.sin(k*tau*3+i);
        });
      });
    });
  },
  ccS2(c){
    // 始動之焰：自己與所有薪火隊友都有，每名隊友各飛一杯
    const mates=cocoMates(), others=mates.filter(a=>a!==c);
    stagePlay(c,'cc:share');
    cue(c,.1,()=>{
      const hand=cfHand(c,'R'); if(!hand) return;
      (others.length?others:[c]).forEach(a=>{ const p=point(a); if(!p) return;
        const end=at(p,.39,.2,.57);
        sprite(cup,hand,1.16,.54,(k,m)=>{
          const t=1-(1-sat(k*1.6))**2;
          m.position.lerp(end,t);m.position.y+=.49*Math.sin(Math.PI*t);
          m.material.rotation=.27*Math.sin(t*Math.PI);
        }); });
      cue(c,.25,()=>mates.forEach(a=>{ const p=point(a); if(p) steam(p); }));
    });
  },
  ccUlt(c){
    const hearth=cfHand(c,'L');
    const party=[];team(p=>party.push(p),.9);
    if(!hearth||!party.length)return;
    const center=party.reduce((p,q)=>p.add(q),new THREE.Vector3()).multiplyScalar(1/party.length);
    stagePlay(c,'cc:hearth');cfSky('#3d2026',2.43,.9);
    for(const x of [-4,0,4])sprite(windowLight,new THREE.Vector3(x,3.45,-3.7),3.25,2.4,null,1,-12);
    cue(c,.26,()=>{
      const fire=at(cfHand(c,'L')||hearth,0,-.15,.26);
      glow(fire,amber,3.4,1.36);embers(fire,18,1.16,2);
      sprite(flame,fire,2.3,1.08,(k,m)=>{
        m.position.y+=.97*k;m.scale.set(1.15+Math.sin(k*Math.PI),2.3,1);
        m.material.rotation=.14*Math.sin(k*tau*3);
      });
      sweets.forEach((sweet,i)=>{
        const display=at(center,(i-1)*1.07,1.05,.48);
        const wide=Math.max(.66,(Math.max(...party.map(p=>p.x))-Math.min(...party.map(p=>p.x)))*.5);
        sprite(sweet,fire,1.38,2.11,(k,m)=>{
          const rise=1-(1-sat((k-i*.04)/.33))**3;
          const travel=sat((k-.52)/.24),a=i*tau/3+k*tau*1.6;
          m.position.lerp(display,rise).lerp(at(center,Math.cos(a)*wide,.52+Math.sin(a)*.15,.6+Math.sin(a)*.55),travel);
          m.position.y+=.55*Math.sin(rise*Math.PI);
          m.material.rotation=.13*Math.sin(a);
          m.scale.setScalar(1.38*(.44+.56*rise-.28*travel));
        });
      });
    });
    cue(c,1.59,()=>party.forEach(p=>glow(at(p,0,-.36,.28),gold,1.45,.72)));
  }
},(c,t,opt,hurt)=>{
  if(opt.skey!=='ccS1')return false;
  hurt();
},{
  copy(c,target,{left}){
    const from=cfHand(c,'L'),p=point(target,.64),actor=actorOf(target);
    if(!from||!p)return;
    const end=at(p,.22,.06,.29);
    sprite(sweets[left%sweets.length],from,.9,.235,(k,m)=>{
      m.position.lerp(end,k);m.position.y+=.74*Math.sin(k*Math.PI);m.material.rotation=-.48*k;
    });
    cue(c,.19,()=>{
      embers(end,9,.22,.72);
      // 只重用隊友已預熱的圖層。殘影放在原角色後面，讓下一個技能照常播放。
      if(!actor?.rig)return;
      const top=point(target,1),base=point(target,0);
      const height=top.y-base.y, width=height*actor.rig.aspect;
      const center=base.lerp(top,.5);
      for(const layer of actor.rig.meshes){
        const ghost=mesh(new THREE.PlaneGeometry(width,height),gold,.22,(k,m)=>{
          m.position.copy(center);
          m.position.x-=(.12+.36*k)*actor.face;
          m.position.z-=.09;
          m.scale.x=actor.face;
        },layer.renderOrder-4,.38);
        ghost.material.map=layer.material.map;
      }
    });
  }
});
})();

;
'use strict';
(()=>{
if(typeof THREE==='undefined') return;
const {tau,sat,at,point,team,foes,cue,sprite,mesh,path,hoop,glow,texture,scatter,motion,register}=Choreo;
const mint='#b6ffc5', green='#54d995', violet='#c88afb';
const leafPath='M-60 61Q-93 -47 72 -75Q77 47 -60 61Z';

const leaf=texture('yxLeaf',g=>{
  const fill=g.createLinearGradient(-70,65,72,-75);
  fill.addColorStop(0,'#19896a'); fill.addColorStop(1,mint);
  g.shadowBlur=16; g.shadowColor=green;
  g.fillStyle=fill; g.fill(new Path2D(leafPath));
  g.shadowBlur=0; g.strokeStyle='#e4ffdb'; g.lineWidth=4;
  g.stroke(new Path2D('M-71 72Q-37 16 54 -59M-29 19L-45 -8M-11 2L22 1M11 -17L3 -39'));
});

const shield=texture('yxShield',g=>{
  const edge=new Path2D('M0 -102Q39 -75 81 -75V-22Q76 62 0 104Q-76 62 -81 -22V-75Q-39 -75 0 -102Z');
  g.shadowColor=green; g.shadowBlur=18; g.fillStyle='#397b6570'; g.strokeStyle=mint; g.lineWidth=4;
  g.fill(edge); g.stroke(edge);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    g.save(); g.translate(53*Math.sin(a),-67*Math.cos(a)); g.rotate(a+.65); g.scale(.23,.23);
    g.fillStyle=mint; g.fill(new Path2D(leafPath)); g.restore();
  }
});

function orbit(p,life,count,from){
  for(let i=0;i<count;i++)sprite(leaf,p,.32,life,(k,m)=>{
    const a=i*tau/count+k*tau*1.15, arrive=from?sat(k*3):1;
    m.position.x+=Math.cos(a)*.66;
    m.position.y+=.47*Math.sin(a+.6);
    m.position.z+=.33+.22*Math.sin(a);
    if(from)m.position.lerp(from,1-arrive);
    m.material.rotation=a-.9;
    m.scale.setScalar(.32*(1-.5*sat((k-.65)/.35)));
  });
}

// 從圖鑑翻出的壓花標本
const page=texture('yxSpecimen',g=>{
  g.fillStyle='#fff3cc';g.fillRect(-106,-120,212,240);
  g.strokeStyle='#ba8d4c';g.lineWidth=3;g.strokeRect(-96,-110,192,220);
  g.rotate(-.35);g.fillStyle='#36654e';g.fillRect(-2,-80,4,172);
  for(let i=0;i<6;i++)for(const s of [-1,1]){
    g.save();g.translate(0,58-i*23);g.scale(s*(.45-.039*i),.29);g.translate(60,-58);
    g.fill(new Path2D(leafPath));g.restore();
  }
});
function turn(c,life){
  const start=cfHand(c,'R');if(!start)return;
  const geo=new THREE.PlaneGeometry(.35,.45,12,1);
  const pos=geo.attributes.position,original=pos.array.slice();
  const sheet=mesh(geo,'#ffffff',life,(k,m)=>{
    m.position.copy(cfHand(c,'R')||start).add(new THREE.Vector3(.17,.18,.26));
    for(let i=0;i<pos.count;i++){
      const x=original[i*3]+.175,angle=Math.PI*sat(k*1.45-x*.8);
      pos.setXYZ(i,x*Math.cos(angle),original[i*3+1]+.6*x*Math.sin(angle),x*Math.sin(angle));
    }
    pos.needsUpdate=true;
    m.rotation.x=-.48;m.rotation.z=-.17;
  });
  sheet.material.map=page;
}
const petal=texture('yxLily',g=>{
  g.translate(0,116);
  const grad=g.createLinearGradient(0,0,0,-230);
  grad.addColorStop(0,'#80cb58');grad.addColorStop(.38,'#fff6b1');grad.addColorStop(1,'#ffffff');
  g.fillStyle=grad;g.fill(new Path2D('M0 0 Q-98 -120 0 -234 Q98 -120 0 0'));
  g.strokeStyle='#d8bb68';g.lineWidth=3;g.stroke(new Path2D('M0 0 Q-10 -80 0 -184'));
});
function lily(p,r,life){
  for(let i=0;i<9;i++){
    const a=i*tau/9;
    sprite(petal,p,r,life,(k,m)=>{
      const open=sat((k-i*.018)*2.9),s=r*(i%3?.85:1.12)*open;
      const angle=a+.42*open+.6*k*k,d=s*(.39+.75*sat((k-.72)/.28));
      m.position.x+=Math.cos(angle)*d;m.position.y+=Math.sin(angle)*d;
      m.position.z+=.13+.2*(1-open);
      m.material.rotation=angle-Math.PI/2;m.scale.set(s*(.46+.54*open),s,1);
    });
  }
  glow(at(p,0,0,.35),'#fff9a2',r,life);
}
function bind(p,life,h){
  for(const side of [-1,1]){
    const pts=[];
    for(let j=0;j<=28;j++){
      const t=j/28,a=t*8+.6;
      pts.push(at(p,side*.71*Math.cos(a),h*t,.22+side*.56*Math.sin(a)));
    }
    path(pts,'#174833',.067,life,.56);
    path(pts.map(q=>at(q,.016,0,.06)),mint,.014,life,.56);
    for(let j=4;j<28;j+=5)sprite(leaf,pts[j],.5,life,(k,m)=>{
      m.scale.setScalar(.59*sat((k-j*.02)*8));m.material.rotation=side*j;
    });
  }
}
// 拱窗從後景依次升起，月光穿過玻璃
const windowArt=cfTex('yxGlass',384,768,g=>{
  const pane=new Path2D('M12 768V216 Q12 80 192 8 Q372 80 372 216V768Z');
  const glass=g.createLinearGradient(0,0,0,768);
  glass.addColorStop(0,'#183554');glass.addColorStop(.38,'#3ba497');glass.addColorStop(1,'#041b26');
  g.fillStyle=glass;g.fill(pane);g.clip(pane);
  g.strokeStyle='#c4e8ba';g.lineWidth=9;g.stroke(pane);
  g.strokeStyle='#163439';g.lineWidth=6;
  for(let i=0;i<7;i++){
    const x=12+60*i;
    g.stroke(new Path2D('M'+x+' 768V236Q'+x+' 135 192 45'));
    g.stroke(new Path2D('M0 '+(215+i*91)+'h384'));
  }
  g.translate(192,207);
  for(let i=0;i<8;i++){
    g.rotate(tau/8);g.strokeStyle='#cde8b9';g.lineWidth=2;
    g.stroke(new Path2D('M0 0Q-52 -56 0 -134Q52 -56 0 0'));
  }
});
function conservatory(){
  cfSky('#061829',4.25,.98);
  for(let i=-3;i<=3;i++){
    const p=new THREE.Vector3(i*3.5,2.2,-4.7);
    sprite(windowArt,p,7,4.2,(k,m)=>{
      const rise=1-(1-sat(k*4-Math.abs(i)*.14))**3;
      m.position.y-=6*(1-rise);m.material.opacity*=.78;
      m.scale.set(3.5,7+.35*Math.sin(k*Math.PI),1);
    },.5,-16);
    for(let j=0;j<4;j++)sprite(leaf,at(p,Math.sin(j*4),-2,1),.31,4,(k,m)=>{
      m.position.y+=k*(3+j);m.position.x+=Math.sin(k*7+j);
      m.material.rotation=k*5+j;
    },1,-10);
  }
}
motion('yx:press',.77,[[.21,{head:-.11,armLR:.24,spine:-.06}],[.38,{armLR:-.27,armLL:-.21,x:.12,glow:.41}],[.68,{handL:.09,armLL:.12}]]);
motion('yx:pollen',.8,[[.2,{head:-.08,armLL:.23}],[.57,{armUL:.29,armLL:-.41,handL:-.21,y:.065,glow:.66}],[.8,{head:.06,armUL:.12}]]);
motion('yx:herbarium',4.25,[
  [.09,{head:-.14,spine:-.06,armLR:.24}],[.19,{armLR:-.25,armLL:.21,head:-.05}],
  [.33,{armUL:.29,armLL:-.12,y:.085,head:.09,glow:.4}],
  [.5,{armUL:.16,armLL:.19,handL:.16,y:.12,spine:.06}],
  [.68,{x:-.09,armLL:.31,head:.12,armLR:.17,glow:.62}],
  [.78,{x:.13,armUL:-.22,armLL:-.43,handL:-.17,spine:-.12,head:-.1,glow:1}],
  [.87,{armUL:-.16,armLL:-.2,spine:-.04}],[.95,{head:-.08,armLR:.14}]
]);
register('yushuxin',3.32,.93,{
  yxS1(c){
    stagePlay(c,'yx:press');turn(c,.36);
    cue(c,.12,()=>{
      const q=cfHand(c,'R');if(!q)return;
      const start=at(q,.15,.27,.31);
      foes(p=>{
        for(const d of [-1,0,1])sprite(leaf,start,.58,.32,(k,m)=>{
          m.position.lerp(p,sat(k*1.6));m.position.y+=d*.68*Math.sin(Math.PI*sat(k*1.6));
          m.material.rotation=2*k+d;m.position.z+=.32;
        });
        cue(c,.18,()=>{bind(at(p,0,-.94),.49,1.66);glow(p,violet,1.65,.34);});
      });
      team(p=>orbit(p,.58,2,start));
    });
  },
  yxS2(c){
    stagePlay(c,'yx:pollen');
    cue(c,.16,()=>{
      const q=cfHand(c);if(!q)return;
      const bud=at(q,0,.24,.28);lily(bud,.48,.61);
      team(p=>{
        for(let i=0;i<6;i++)sprite(T3.glowTex,bud,.24,.62,(k,m)=>{
          m.position.lerp(p,sat(k*1.48));m.position.y+=Math.sin(k*Math.PI)*(1+i*.12);
          m.position.x+=Math.sin(i+k*tau)*.45;m.material.color.set(i%2?mint:'#ffe698');
        });
        cue(c,.37,()=>{hoop(at(p,0,-.83),mint,.82,.42,true);lily(p,.41,.45);});
      });
    });
  },
  yxUlt(c){
    stagePlay(c,'yx:herbarium');conservatory();turn(c,.65);
    const targets=[];foes(p=>targets.push(p),0);
    cue(c,.43,()=>{
      const book=cfHand(c,'R');if(!book)return;
      for(let i=0;i<7;i++)sprite(page,book,.56,1.32,(k,m)=>{
        const t=sat(k*1.45-i*.07);
        m.position.x+=t*(i-3)*1.23;m.position.y+=t*2.5+Math.sin(t*Math.PI);
        m.position.z+=.35-t;m.material.rotation=(i-3)*t*.46;
      });
    });
    cue(c,1.12,()=>{
      const q=cfHand(c);if(!q)return;
      lily(at(q,0,.2,.26),.78,1.32);
      targets.forEach(p=>path([q,at(q,.68,1),at(p,-.81,2.3),p],mint,.032,.94,.75));
    });
    cue(c,1.79,()=>targets.forEach(p=>bind(p,1.94,2.6)));
    cue(c,2.47,()=>targets.forEach(p=>lily(at(p,0,1.6,.84),1.13,1.14)));
    cue(c,3.32,()=>{
      targets.forEach(p=>{
        const q=at(p,0,1.29,.75);
        cfFlash(q,'#fff6cc',2.7,.31);cfBurst(q,violet,21,2.64,.2);
        scatter(petal,q,12,.48,.84,2.26,2.8);hoop(q,violet,1.55,.41);
      });
      team(p=>orbit(p,.82,5));
    });
  }
},(c,t,opt,hurt)=>{
  if(opt.skey!=='yxS1'&&opt.skey!=='yxUlt')return false;
  hurt();
},{
  frame(a,u){
    if(a.anim.act||a.anim.dead)return;
    const t=a.anim.t,b=a.rig.bones,s=Math.sin(t*1.68);
    b.armLL.rotation.z+=.067*s;b.handL.rotation.z+=.076*Math.cos(t*1.68);
    b.head.rotation.z+=.046*s-.026;b.armLR.rotation.z-=.023*s;
    if(vfxOn()&&t>=(a.yxRead||0)){a.yxRead=t+5.8;turn(u,.86);}
  },
  cure(t,{save}){
    if(T3.mode!=='battle'||!T3.on||!vfxOn())return;
    const p=point(t);if(!p)return;
    lily(at(p,0,-.28,.42),save?.92:.52,save?.72:.48);
    if(save)sprite(shield,at(p,0,0,.65),1.83,.58,(k,m)=>{
      m.scale.setScalar(1.83*(.55+.45*sat(k*3)));m.position.y+=.13*k;
    });
  }
});
})();

;
'use strict';
(()=>{
if(typeof THREE==='undefined') return;
const {tau,sat,at,point,cue,sprite,mesh,path,hoop,glow,texture,scatter,motion,register}=Choreo;
const moss='#b9df67', gold='#ffd398', wood='#684730';
const ease=k=>1-(1-sat(k))**3;

let panorama,requested=false;
function preload(){
  if(requested)return;
  requested=true;
  const script=document.createElement('script');
  script.src='assets/bg/jupiter-marsh.js';
  script.onload=()=>rigImg(JP_MARSH).then(img=>{panorama=rigTex(img);});
  document.head.appendChild(script);
}
// 同一片天空延續到吟誦結束。球面經度帶動雲帶，水面反向取樣。
function night(){
  const uniforms={sky:{value:panorama||marsh},clock:{value:0},fade:{value:0},
    aspect:{value:1},rise:{value:0},pulse:{value:0},level:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader:`varying vec2 uv0;
    uniform sampler2D sky;
    uniform float clock,fade,aspect,rise,pulse,level;
    vec3 giant(vec2 p,vec3 bg){
      float r=length(p);
      vec2 q=mat2(.982,.189,-.189,.982)*p;
      float orbit=length(q*vec2(1.,3.8));
      float rings=smoothstep(1.15,1.19,orbit)*(1.-smoothstep(1.64,1.67,orbit));
      float stripe=.34+.19*sin(orbit*119.)+.11*sin(orbit*208.);
      rings=rings*stripe+.76*exp(-abs(orbit-1.79)*152.);
      vec3 dust=vec3(1.,.71,.33)*rings;
      vec3 col=bg+vec3(.85,.42,.12)*.48*exp(-abs(r-1.)*7.);
      if(r<1.){
        vec3 n=vec3(q,sqrt(1.-r*r));
        float lon=atan(n.x,n.z)+clock*.27;
        vec2 storm=vec2(sin(lon-.6)*.7,(q.y+.22)*1.8);
        float eye=length(storm)+2.*step(.0,-cos(lon-.6));
        float y=q.y+.024*sin(lon*6.+q.y*9.)+.013*cos(lon*11.-q.y*16.)+.09*exp(-eye*6.);
        float bands=sin(y*16.)+.49*sin(y*41.+sin(lon*5.))+.17*cos(y*103.+3.*sin(lon*4.));
        vec3 clouds=mix(vec3(.61,.23,.15),vec3(1.,.87,.62),smoothstep(-1.,.91,bands));
        clouds=mix(clouds,vec3(.94,.31,.11)+.12*sin(eye*65.+clock*2.),1.-smoothstep(.08,.17,eye));
        float diffuse=max(0.,dot(n,normalize(vec3(-.74,.47,.6))));
        col=clouds*(.27+.87*diffuse)+vec3(.15,.55,.53)*pow(1.-n.z,3.);
      }
      if(r>=1.||q.y<0.)col+=dust;
      return col;
    }
    void main(){
      vec2 uv=uv0;
      float water=1.-smoothstep(.42,.45,uv.y);
      float wave=.006*sin(uv.y*173.+clock*2.3+uv.x*9.)+.004*sin(uv.y*316.-clock*3.);
      uv.x+=water*wave;
      vec2 crop=vec2(min(1.,aspect/1.74),min(1.,1.74/aspect));
      vec3 bg=texture2D(sky,.5+(uv-.5)*crop).rgb;
      vec2 p=vec2((uv.x-.54)*aspect,mix(uv.y,.875-uv.y+wave,water)-(.21+.518*rise));
      float radius=(.218+.022*pulse+.004*level)*min(1.,aspect*1.4);
      vec3 scene=giant(p/radius,bg);
      scene=mix(scene,bg,.71*water);
      scene+=vec3(.25,.68,.39)*pulse*exp(-abs(uv.y-.44)*12.);
      gl_FragColor=vec4(scene,fade*(.73+.27*smoothstep(.04,.39,uv0.y)));
    }`});
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  screen.frustumCulled=false;screen.renderOrder=12;
  return screen;
}
function realm(a,c,dt){
  preload();
  const t=a.anim.t,act=a.anim.act,chant=act?.kind==='jp:chant',alive=c?.alive&&!a.anim.dead;
  const level=alive&&vfxOn()?c.jpN||0:0;
  const on=level>0||chant;
  const b=a.rig.bones;
  if(!a.jpWisps){
    a.jpWisps=Array.from({length:3},()=>{
      const wisp=new THREE.Sprite(new THREE.SpriteMaterial({map:spore,transparent:true,depthWrite:false,fog:false}));
      wisp.renderOrder=4170;
      b.handL.add(wisp);
      return wisp;
    });
  }
  a.jpWisps.forEach((m,i)=>{
    m.visible=alive&&vfxOn();
    const angle=t*3+i*tau/3;
    m.position.set(.034+.062*Math.cos(angle),.087+.031*Math.sin(angle*2+t),.07);
    m.scale.setScalar(.042+.021*Math.sin(angle)**2);
  });
  if(alive&&!act){
    const wave=Math.sin(t*1.76),lag=Math.sin(t*1.76-.93);
    const beckon=Math.pow(.5+.5*Math.cos(t*1.17),6);
    b.head.rotation.z+=wave*.052-beckon*.13;
    b.armLL.rotation.z+=lag*.1+beckon*.24;
    b.handL.rotation.z+=.17*wave-.29*beckon;
    b.skirt.rotation.z+=lag*.057;
    b.armUR.rotation.z+=.041*wave;
    b.handR.rotation.z-=.041*wave;
    if(level){
      a.rig.mesh.position.y+=.079+.027*wave;
      b.legLL.rotation.z+=.095+.072*lag;
      b.legUR.rotation.z-=.076;
    }
  }
  if(!a.jpSky&&!on)return;
  if(!a.jpSky){
    a.jpSky=night();a.extra.add(a.jpSky);
    a.jpMoons=Array.from({length:6},()=>{
      const m=new THREE.Sprite(new THREE.SpriteMaterial({map:rune,transparent:true,depthWrite:false,fog:false}));
      a.group.add(m);return m;
    });
  }
  const u=a.jpSky.material.uniforms,step=dt*timeScale();
  u.clock.value+=dt;
  u.aspect.value=T3.cam.aspect;u.sky.value=panorama||marsh;
  u.fade.value=sat(u.fade.value+(on?1:-1)*step*1.65);
  u.rise.value=sat(u.rise.value+(on?1:-1)*step*.71);
  u.pulse.value=Math.max(0,u.pulse.value-step*2.4);
  u.level.value=level;
  a.jpSky.visible=u.fade.value>0;
  a.jpMoons.forEach((m,i)=>{
    m.visible=i<level;
    if(!m.visible)return;
    const angle=t*1.7+tau*i/level;
    m.position.set(.41*Math.cos(angle),.27+.087*Math.sin(angle*2),.24*Math.sin(angle));
    m.renderOrder=a.rig.meshes[0].renderOrder+(Math.sin(angle)>0?6:-6);
    m.scale.setScalar(.089+u.pulse.value*.045);m.material.rotation=t*.52+i;
  });
  if(on&&cfOnce('jpMist',146/timeScale())){
    const q=new THREE.Vector3(rnd2(-6,6),.07,rnd2(-3,2));
    sprite(spore,q,.135,1.8,(k,m)=>{
      m.position.y+=k*1.88;m.position.x+=Math.sin(5*k+q.z)*.3;
    },1,127);
  }
}
const marsh=cfTex('jpMarsh',1024,512,(g,w,h)=>{
  const fill=g.createLinearGradient(0,0,0,h);
  fill.addColorStop(0,'#070b21'); fill.addColorStop(.54,'#172e3d');
  fill.addColorStop(.62,'#425954'); fill.addColorStop(.64,'#11292e'); fill.addColorStop(1,'#041019');
  g.fillStyle=fill; g.fillRect(0,0,w,h);
  const haze=g.createRadialGradient(512,311,10,512,311,290);
  haze.addColorStop(0,'#a4a56b84'); haze.addColorStop(.47,'#768c615e'); haze.addColorStop(1,'#33544700');
  g.fillStyle=haze; g.fillRect(0,0,w,325);
  for(let i=0;i<120;i++){
    const x=(i*233)%w, y=(i*97)%302;
    g.fillStyle=i%6?'#b8d2c46b':'#f8d7a9b0';
    g.fillRect(x,y,i%6?1:2,1);
  }
  for(let i=0;i<73;i++){
    const x=(i*277)%w, y=327+(i*37)%185, len=8+(i%13)*8;
    g.fillStyle=i%3?'#6e9a8529':'#cfb47a50'; g.fillRect(x,y,len,1+i%3*.35);
  }
  for(let i=0;i<78;i++){
    const x=(i*127)%w, y=328+i%4*2, len=6+(i*19)%51;
    g.strokeStyle=i%3?'#0b232a':'#274344'; g.lineWidth=1+i%4;
    g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x-3,y-len*.41,x+i%9-4,y-len); g.stroke();
  }
});

const spore=texture('jpSpore',g=>{
  const light=g.createRadialGradient(0,0,3,0,0,99);
  light.addColorStop(0,'#fbffd5'); light.addColorStop(.15,'#dfff94');
  light.addColorStop(.38,'#a4da566d'); light.addColorStop(1,'#6eb34800');
  g.fillStyle=light; g.fillRect(-106,-106,212,212);
  g.strokeStyle='#eafaa98e'; g.lineWidth=2;
  for(let i=0;i<7;i++){
    g.rotate(tau/7); g.beginPath(); g.moveTo(8,0);
    g.quadraticCurveTo(26,-8,46,0); g.stroke();
  }
});

const bark=texture('jpBark',g=>{
  const fill=g.createLinearGradient(-63,54,71,-55);
  fill.addColorStop(0,'#311f1d'); fill.addColorStop(.43,'#7c5436');
  fill.addColorStop(.62,'#be8852'); fill.addColorStop(1,'#ffe0a2');
  const shard=new Path2D('M-63 48L-30 -64L16 -98L68 -50L55 51L15 92Z');
  g.fillStyle=fill; g.fill(shard); g.save(); g.clip(shard);
  g.lineWidth=4; g.strokeStyle='#f7c47e94';
  for(let i=0;i<6;i++){
    g.beginPath(); g.moveTo(-68+i*16,80);
    g.bezierCurveTo(-54+i*18,26,-31+i*12,-33,-24+i*18,-92); g.stroke();
  }
  g.restore();
});

const vapor=texture('jpVapor',g=>{
  for(let i=0;i<8;i++){
    const x=(i*51)%154-77, y=(i*39)%126-63;
    const puff=g.createRadialGradient(x,y,4,x,y,48);
    puff.addColorStop(0,i%2?'#9dd659aa':'#517c4cbb');
    puff.addColorStop(1,'#527b3600'); g.fillStyle=puff;
    g.fillRect(x-48,y-48,96,96);
  }
});

const band=texture('jpBand',g=>{
  for(let i=0;i<5;i++){
    const ink=g.createLinearGradient(-117,0,117,0);
    ink.addColorStop(0,'#89534000'); ink.addColorStop(.28,['#d69365','#ffdda1','#9d543e','#f1bc78','#fff0be'][i]);
    ink.addColorStop(.66,'#edd4a5'); ink.addColorStop(1,'#bc623100');
    g.strokeStyle=ink; g.lineWidth=2.4+i%2; g.shadowColor=gold; g.shadowBlur=i===1?9:0;
    g.beginPath(); g.ellipse(0,0,108+i*2,32+i*3,-.27,.02,tau); g.stroke();
  }
});

const rune=texture('jpRune',g=>{
  const mark=new Path2D('M0 -76L34 -19L0 39L-34 -19ZM0 -45V74M-24 20L0 56L24 20M-58 -12H-42M42 -12H58');
  g.shadowColor=gold; g.shadowBlur=26; g.strokeStyle='#9d623a'; g.lineWidth=21; g.stroke(mark);
  g.shadowBlur=0; g.strokeStyle='#fff0ba'; g.lineWidth=9; g.stroke(mark);
});

function root(p,side,i,filigree=false){
  const s=side*(.48+i*.16), h=.88+i*.23;
  const points=filigree
    ? [at(p,s*.5,.38,.64),at(p,s*.77,h*.53,.71),at(p,-s*.12,h*.79,.68),at(p,-s*.39,h*1.12,.59)]
    : [at(p,s,.03,.12),at(p,s*.91,h*.43,.48),at(p,s*.47,h*.97,.52),at(p,-s*.36,h*1.2,.58)];
  const life=filigree?.43:.48;
  path(points,filigree?'#678b48':wood,filigree?.027:.061,life,.33);
  path(points.map(q=>at(q,.016,.011,.05)),filigree?moss:'#c29456',.013,life,.33,5150);
  if(i<3){
    const fork=points[1], tip=at(fork,s*.34,.16,.06);
    path([fork,at(fork,s*.16,.19,.045),tip],filigree?moss:'#9a6942',filigree?.013:.026,life,.38,5130);
  }
}

function invocation(c){
  const actor=actorOf(c),start=point(c,0);
  if(!actor||!start)return;
  stagePlay(c,'jp:chant');
  const life=3.78;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    cfFx(new THREE.Group(),life,k=>{
      if(T3.mode!=='battle'||actorOf(c)!==actor)return;
      const t=k*life;
      const phase=(at,d)=>{const x=sat((t-at)/d);return x*x*(3-2*x);};
      const open=phase(.73,1.42),seal=phase(2.42,.71),weight=phase(0,.58)*(1-phase(3.06,.71));
      const cam=T3.cam,aim=start.clone().lerp(new THREE.Vector3(0,0,-1.1),.81*open-.4*seal);
      aim.y=1.36+.22*open-.25*seal;
      const eye=at(aim,-.88+1.94*open-1.3*seal,.32+.67*open,3.4+6.19*open-2.25*seal+Math.max(0,1.4-cam.aspect)*2.6);
      cam.position.lerp(eye,weight);cam.lookAt(T3.camLook.clone().lerp(aim,weight));
      cam.rotateZ(.049*Math.sin(t*2.1)*weight);cam.updateMatrixWorld();
    });
  }
  cue(c,.51,()=>{
    const palm=cfHand(c,'L');
    glow(palm,moss,.97,.42);
    for(let i=0;i<8;i++){
      const angle=tau*i/8;
      sprite(spore,palm,.22,1.07,(k,m)=>{
        m.position.x+=k*Math.cos(angle+k*4)*1.34;
        m.position.y+=k*2.31;
        m.position.z+=k*Math.sin(angle+k*4);
      });
    }
  });
  cue(c,1.19,()=>{
    hoop(start,gold,2.43,.78,true);
    for(let i=0;i<9;i++){
      const angle=tau*i/9;
      const pts=Array.from({length:25},(_,j)=>{
        const k=j/24,r=.27+k*1.73;
        return at(start,r*Math.cos(angle+k*3),.08+2.62*k,r*Math.sin(angle+k*3)*.59);
      });
      path(pts,i%2?gold:moss,.019,1.38,.62,177);
    }
  });
  cue(c,2.03,()=>{
    for(let i=0;i<12;i++){
      const angle=tau*i/12;
      const from=at(start,3.44*Math.cos(angle),3.17+.82*Math.sin(angle),-1.17);
      sprite(rune,from,.32,.98,(k,m)=>{
        const dest=cfHand(c,'L')||start;
        m.position.lerp(dest,k*k);
        m.position.x+=Math.sin(k*Math.PI)*1.27*Math.cos(angle+k*3);
        m.material.rotation=angle+k*4;
      });
    }
  });
  cue(c,3,()=>{
    if(actor.jpSky)actor.jpSky.material.uniforms.pulse.value=1;
    glow(cfHand(c,'L'),gold,1.85,.42);
    hoop(start,moss,3.87,.72,true);threeShake(.18);
    E().forEach(e=>{const q=point(e,0);if(q&&rotN(e))hoop(q,gold,1.08,.63,true);});
  });
}
motion('jp:staff',.89,[
 [.19,{x:-.04,y:.052,armUR:-.18,armLR:-.28,head:.082,skirt:.08}],
 [.32,{x:.049,y:-.035,armUR:.11,armLR:.12,head:-.14,legLL:.18,spine:-.09,glow:.61}],
 [.49,{x:.026,y:-.015,armLR:.074,armLL:.23,skirt:-.14}],
 [.74,{head:.05,armUR:-.05,handL:.18}]
]);
motion('jp:spore',.92,[
 [.16,{x:-.052,armUL:.16,armLL:.31,handL:.28,head:-.12}],
 [.33,{x:.109,armUL:-.21,armLL:-.35,handL:-.39,spine:-.094,legUR:-.13,glow:.7}],
 [.55,{x:.065,armUL:-.13,armLL:-.21,handL:.21,skirt:.19}],
 [.78,{head:.083,armLL:.14,skirt:-.071}]
]);
motion('jp:chant',3.78,[
 [.12,{head:-.145,armLL:.31,handL:.29,spine:-.048,legLL:.12}],
 [.24,{x:.035,y:.062,head:.094,armUR:-.16,armLR:-.21,armLL:.48,handL:-.15}],
 [.36,{x:.067,y:.22,armUR:-.28,armLR:-.36,armLL:.22,legLL:.28,legUR:-.12,skirt:.15,glow:.47}],
 [.52,{x:.115,y:.31,head:.14,armUR:-.31,armLR:-.4,armUL:.14,armLL:.31,legLL:.24,legUR:-.18,skirt:.08}],
 [.67,{x:.13,y:.27,head:.04,armUR:-.22,armLR:-.32,armLL:.47,handL:.24,legLL:.35,legUR:-.18,skirt:-.06}],
 [.79,{x:.17,y:.13,head:-.15,armLL:-.35,handL:-.28,armUR:.06,legLL:.16,skirt:-.19,glow:1}],
 [.88,{x:.082,y:.063,head:-.1,armLL:-.18,armUR:.042,skirt:-.08}],
 [.97,{y:.077,head:.06,armLL:.11}]
]);
motion('jp:release',.57,[[.27,{armLL:.27,handL:.33,y:.12,head:.08}],[.54,{armLL:-.31,handL:-.38,y:.054,head:-.085,glow:.65}],[.8,{y:.082,armLL:-.09}]]);
register('jupiter',3,.78,{
  jpS1(c){
    stagePlay(c,'jp:staff');
    cue(c,.25,()=>{
      const hand=cfHand(c,'R'), floor=point(c,0);
      if(!hand||!floor)return;
      const p=new THREE.Vector3(hand.x,.06,floor.z+.21);
      const target=point(T(),0);
      if(target)for(const side of [-1,1]){
        const roots=Array.from({length:18},(_,i)=>{
          const q=p.clone().lerp(target,i/17);
          q.y=.092+.08*Math.sin(i*.91);q.z+=side*.31*Math.sin(i*.64);return q;
        });
        path(roots,side>0?moss:gold,.031,.51,.54);
      }
      hoop(p,gold,.73,.37,true); glow(at(p,0,.06),gold,.76,.29);
    });
  },
  jpS2(c){
    stagePlay(c,'jp:spore');
    const target=point(T(),.6);
    if(!target)return;
    cue(c,.26,()=>{
      const hand=cfHand(c,'L');
      if(!hand)return;
      for(let i=0;i<5;i++)sprite(spore,at(hand,0,.12,.21),.47-i*.055,.39,(k,m)=>{
        const t=ease((k-i*.06)*1.14);
        m.position.lerp(target,t);
        m.position.y+=Math.sin(t*Math.PI)*(.39+i*.21);
        m.position.z+=Math.sin(t*tau+i)*.37;
        m.position.z+=.34;
      });
    });
  },
  jpUlt:invocation
},(c,t,opt,hurt,a,p)=>{
  if(opt.skey==='jpS1'){
    const floor=point(t,0);
    if(!floor)return false;
    for(let i=0;i<4;i++)root(floor,i%2?1:-1,i);
    hoop(at(floor,0,.05,.3),'#b98e57',.85,.38,true);
    if(t.alive&&rotN(t)>0){
      for(const side of [-1,1])sprite(vapor,at(p,side*.45,.09,.58),1.25,.37,(k,m)=>{
        m.position.x-=side*.45*ease(k); m.scale.setScalar(1.25-.98*ease(k)); m.material.rotation=side*k*1.7;
      });
      cue(c,.18,()=>{
        for(let i=0;i<3;i++)sprite(bark,at(p,(i-1)*.31,i===1?.2:-.12,.71),.49,.38,(k,m)=>{
          m.scale.setScalar(.49*(.3+.7*ease(k*5))); m.material.rotation=(i-1)*.54;
        });
      });
    }
  }else if(opt.skey==='jpS2'){
    const floor=point(t,0);
    if(!floor)return false;
    for(let i=0;i<4;i++)root(floor,i%2?1:-1,i,true);
    glow(at(p,0,.09,.65),moss,1.65,.34);
    scatter(spore,at(p,0,.09,.68),5,.27,.36,.85);
  }else return false;
  hurt();
},{
  rot(c,e,{layers,boost,sing}){
    if(T3.mode!=='battle'||!vfxOn())return;
    const p=point(e,.57);
    if(!p)return;
    p.z+=.63;
    const power=.5*sat(layers/10)+.25*sat(boost/JP_UPMAX)+.25*sat(sing/6);
    const scale=.78+power*(sing?1.5:.69);
    sprite(band,p,scale*1.69,.44,(k,m)=>{
      m.scale.setScalar(scale*(.42+1.46*ease(k))); m.material.rotation=.1+k*.75;
    });
    scatter(bark,p,2+Math.round(power*(sing?7:3)),.23+power*.17,.39,scale,.71);
    scatter(spore,p,2+Math.round(power*(sing?7:3)),.25+power*.2,.46,scale*1.29,.45);
    if(sing){
      const actor=actorOf(c);
      if(actor?.jpSky)actor.jpSky.material.uniforms.pulse.value=1;
      if(actor?.anim&&!actor.anim.act&&cfOnce('jpRelease',380/timeScale()))stagePlay(c,'jp:release');
      const floor=point(e,0);
      for(let i=0;i<Math.min(6,2+sing);i++){
        const angle=tau*i/Math.min(6,2+sing);
        root(floor,i%2?1:-1,i%4,true);
        sprite(spore,p,.33,.47,(k,m)=>{
          const radius=(1-k)**2*scale;
          m.position.x+=Math.cos(angle+k*5)*radius;
          m.position.y+=Math.sin(angle+k*5)*radius*.78;
        });
      }
      cue(c,.22,()=>{
        glow(p,gold,scale*1.45,.32);
        hoop(floor,moss,scale,.44,true);
        if(cfOnce('jpBloom',190/timeScale()))threeShake(.1+.03*sing);
      });
    }
  },
  frame(actor,c,dt){
    // 握杖手和長杖共用圖層。杖頭與杖尾只跟隨手掌，避免屈肘折彎杖身。
    const rig=actor.rig;
    if(actor.rk==='jupiter'&&!rig.staffBound&&rig.layers.includes('armR')){
      const arm=rig.meshes[rig.meshes.length-1];
      const {uv,skinIndex,skinWeight}=arm.geometry.attributes;
      const palm=arm.skeleton.bones.indexOf(rig.bones.handR);
      for(let i=0;i<uv.count;i++){
        const x=uv.getX(i)*1024,y=(1-uv.getY(i))*1536;
        if(y>410&&y<680&&x>212)continue;
        skinIndex.setXYZW(i,palm,0,0,0);
        skinWeight.setXYZW(i,1,0,0,0);
      }
      skinIndex.needsUpdate=skinWeight.needsUpdate=true;
      rig.staffBound=true;
    }
    if(actor.rk==='jupiter'&&actor.anim.act?.kind.startsWith('jp:')){
      const {armUR,armLR,handR}=rig.bones;
      handR.rotation.z-=.87*(armUR.rotation.z+armLR.rotation.z);
    }
    realm(actor,jpOn()||c,dt);
  }
});
})();


;
'use strict';
(()=>{
if(typeof THREE==='undefined')return;
const base=CHARFX.jupiter,key='jupiter_toy',wear=()=>skinOf('jupiter')===key;
const {motion,point,at,cue,hoop,sat,cut,glow}=Choreo;
const ruby='#ca1436',gold='#ffbd55',ink='#231731',cream='#fff1c8';
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
let room,requested=false;
function preload(){
 if(requested)return;
 requested=true;
 const script=document.createElement('script');
 script.src='assets/bg/jupiter-toy.js';
 script.onload=()=>rigImg(JP_TOY_ROOM).then(img=>{room=rigTex(img);});
 document.head.append(script);
}
T3.hooks.push(()=>{if(wear())preload();});
motion('toy:command',.88,[
 [.21,{head:-.11,armLL:.38,handL:.36,legLL:.12}],
 [.4,{x:.08,spine:-.07,armLL:-.46,handL:-.37,skirt:.13,glow:.51}],
 [.64,{x:.05,armLL:-.25,head:.06,handL:.14}]
]);
motion('toy:wind',.92,[
 [.18,{head:-.13,armLR:.21,armLL:-.2,handL:-.29}],
 [.38,{x:-.04,head:.05,armLL:.29,handL:.42,legLL:.18}],
 [.55,{x:.095,armLL:-.28,handL:-.34,glow:.71,skirt:-.15}],
 [.8,{head:.08,armLL:.14}]
]);
motion('toy:open',4.21,[
 [.11,{head:-.17,armLL:-.21,handL:-.18,armLR:.12}],
 [.24,{x:.04,y:-.036,armLL:-.36,legLL:.16,spine:-.063}],
 [.35,{x:.08,y:.16,armUL:.21,armLL:.48,handL:.21,head:.13,legUR:-.14,legLL:.21,glow:.68}],
 [.51,{x:.14,y:.24,head:.087,armLL:.32,handL:-.18,legLL:.34,skirt:.13}],
 [.68,{x:.17,y:.17,armLL:-.21,handL:.26,head:-.14,legUL:.19,legLL:.17}],
 [.78,{x:.1,y:.27,armUL:.16,armLL:.39,handL:.28,head:.09,glow:.8,legLL:.3}],
 [.9,{y:.086,armLL:.17,head:.06,legLL:.13}]
]);
motion('toy:tug',.59,[[.23,{head:.08,y:.09,armLL:.27,handL:.3}],[.49,{x:.055,armLL:-.33,handL:-.42,head:-.12,glow:.8}],[.74,{armLL:-.12,skirt:.11}]]);
function part(parent,color,x,y,z,w,h,d,round=false){
 const geo=round?new THREE.CylinderGeometry(w/2,w/2,h,14):new THREE.BoxGeometry(w,h,d);
 const mat=new THREE.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.21,transparent:true,shininess:43});
 mat.color.convertSRGBToLinear();mat.emissive.convertSRGBToLinear();
 const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.renderOrder=4300;parent.add(m);return m;
}
function guard(){
 const body=new THREE.Group(),limbs=[];
 part(body,ruby,0,.59,0,.35,.43,.31,true);
 part(body,cream,0,.93,0,.32,.25,.3,true);
 part(body,ink,0,1.18,0,.38,.31,.31,true);
 for(const y of [.43,.76,1.06,1.34])part(body,gold,0,y,0,.39,.037,.32,true);
 for(let i=0;i<3;i++)part(body,gold,0,.52+i*.078,.18,.052,.045,.04);
 for(const side of [-1,1]){
  part(body,ink,side*.07,.95,.15,.036,.061,.024);
  for(const arm of [true,false]){
   const pivot=new THREE.Group();body.add(pivot);limbs.push(pivot);
   pivot.position.set(side*(arm?.236:.092),arm?.734:.39,0);
   part(pivot,arm?ruby:ink,0,-.15,0,.118,.32,.12,true);
   part(pivot,arm?gold:ink,0,-.32,.031,.135,.114,.18);
  }
 }
 return {body,limbs};
}
function march(c,target){
 const p=point(c,0);
 for(let i=0;i<3;i++){
  const {body,limbs}=guard();
  cfFx(body,1.03,k=>{
   const run=sat((k-.07*i)/.68);
   body.position.lerpVectors(p,target,ease(run));
   body.position.z+=.43+(i-1)*.59;
   body.position.y+=.15*Math.abs(Math.sin(run*14))+.56*ease((run-.74)/.26);
   body.rotation.y=1.06-run*.58;body.rotation.z=-.46*run;
   body.scale.setScalar(.88*ease(run*5)*(1-ease((run-.84)/.16)));
   limbs.forEach((l,j)=>l.rotation.x=(j===1||j===2?-1:1)*.88*Math.sin(run*14));
  },4300);
 }
}
function blocks(q,n){
 for(let i=0;i<n;i++){
  const group=new THREE.Group(),size=.29+i%3*.093;
  part(group,[ruby,ink,gold][i%3],0,0,0,size,size,size);
  part(group,cream,0,0,size*.51,size*.56,size*.56,.022).rotation.z=.785;
  cfFx(group,.81,k=>{
   const a=i*2.4;
   group.position.copy(at(q,Math.cos(a)*k*1.81,k*(1-k)*(3+i%4)+.14,Math.sin(a)*k+.42));
   group.rotation.set(i+4*k,k*5,3*k);group.scale.setScalar(1-ease((k-.54)/.46));
  },4300);
 }
}
function chest(c,p){
 const box=new THREE.Group(),lid=new THREE.Group();
 box.position.copy(at(p,1.39,0,.31));box.add(lid);lid.position.set(0,.91,-.55);
 part(box,ink,0,.1,0,1.88,.18,1.13);
 for(const s of [-1,1]){
  part(box,ruby,0,.54,.55*s,1.86,.81,.08);
  part(box,ruby,.91*s,.54,0,.09,.81,1.1);
  for(const x of [-.83,-.54,.54,.83])part(box,gold,x,.54,.61*s,.059,.89,.051);
 }
 for(const y of [.17,.94])part(box,gold,0,y,0,1.97,.073,1.24);
 part(box,ink,0,.985,0,1.86,.032,1.1);
 for(let i=0;i<7;i++){
  const x=(i-3)*.22;
  const cube=part(box,[gold,ruby,cream][i%3],x,.99,.17*Math.sin(i),.23,.21,.24);
  cube.rotation.z=.31*Math.cos(i);
  const stud=part(box,gold,x,.55,.61,.087,.087,.056);
  stud.rotation.z=Math.PI/4;
 }
 part(lid,ruby,0,.12,.56,1.97,.22,1.23);
 for(const x of [-.82,-.54,.54,.82])part(lid,gold,x,.14,.56,.064,.26,1.26);
 part(lid,gold,0,.035,1.19,.31,.33,.07).rotation.z=.785;
 part(lid,ink,0,.035,1.24,.12,.13,.04);
 cfFx(box,2.36,k=>{
  const t=k*2.36;
  lid.rotation.x=-1.86*ease((t-.98)/.54)+.12*Math.sin(t*19)*ease((t-1.48)/.13)*(1-ease((t-1.61)/.38));
  box.rotation.y=-.37+.39*ease(t/1.84);
  box.scale.setScalar(.91*ease(t/.53)*(1-ease((t-1.89)/.47)));
 },4250);
 cue(c,1.17,()=>{sfx('boilerLatch');glow(at(p,1.18,1.15,.87),gold,2.1,.54);});
}
function show(c){
 const actor=actorOf(c),p=point(c,0);if(!actor||!p)return;
 stagePlay(c,'toy:open');chest(c,p);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 cfFx(new THREE.Group(),4.21,k=>{
  if(reduced||T3.mode!=='battle'||actorOf(c)!==actor)return;
  const t=k*4.21,open=ease((t-.67)/1.19),pull=ease((t-1.85)/1.26);
  const target=at(p,.67+.58*open,1.22-.08*open,.3).lerp(new THREE.Vector3(0,1.15,0),pull);
  const eye=at(target,-.8*(1-open),.31+open*2.29,4.51-1.17*open+8.61*pull+2*Math.max(0,1.3-T3.cam.aspect));
  const weight=ease(t/.5)*(1-ease((t-3.36)/.84));
  T3.cam.position.lerp(eye,weight);
  T3.cam.lookAt(T3.camLook.clone().lerp(target,weight));
  T3.cam.rotateZ(.06*weight+Math.PI*2*ease((t-1.49)/1.09));
  T3.cam.updateMatrixWorld();
 });
 cue(c,1.58,()=>blocks(at(p,1.18,.91),11));
 cue(c,3.26,()=>{
  sfx('boilerLatch');threeShake(.21);
  E().forEach(e=>{const q=point(e,0);if(q)hoop(q,gold,1.07,.59,true);});
 });
}
function theatre(a){
 const stage=new THREE.Group();a.extra.add(stage);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,
  uniforms:{room:{value:room},opacity:{value:0},time:{value:0},aspect:{value:1}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D room;uniform float opacity,time,aspect;
  void main(){
   vec2 crop=vec2(min(1.,aspect/1.77),min(1.,1.77/aspect));
   vec2 uv=.5+(v-.5)*crop*.97+vec2(.012*sin(time*.43),.008*cos(time*.57));
   vec3 color=texture2D(room,uv).rgb;
   color+=vec3(.083,.029,.006)*(.5+.5*sin(time*2.+v.x*5.));
   gl_FragColor=vec4(color,opacity*(.78+.22*smoothstep(.04,.38,v.y)));
  }`
 });
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 wall.frustumCulled=false;wall.renderOrder=12;stage.add(wall);
 const lines=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({
  color:gold,transparent:true,depthWrite:false,depthTest:false
 }));
 lines.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6*3*16),3));
 lines.frustumCulled=false;lines.renderOrder=3890;stage.add(lines);
 const soldiers=[guard(),guard()];
 soldiers.forEach(g=>{g.body.children.forEach(m=>m.renderOrder=120);stage.add(g.body);});
 return {wall,lines,stage,soldiers,fade:0};
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 const c=jpOn()||u,t=a.anim.t,act=a.anim.act,b=a.rig.bones;
 if(!act&&!a.anim.dead){
  const lean=Math.sin(t*1.7),pet=Math.pow((1+Math.cos(t*1.28))/2,6);
  b.head.rotation.z+=.052*lean+.127*pet;
  b.armLR.rotation.z+=.092*pet;
  b.armLL.rotation.z+=.077*lean-.18*pet;
  b.handL.rotation.z+=.17*Math.sin(t*1.7-.7);
  b.skirt.rotation.z+=.064*Math.sin(t*1.7-.95);
  if(c.jpN)a.rig.mesh.position.y+=.067+.034*lean;
 }
 const on=c.alive&&vfxOn()&&(c.jpN||act?.kind==='toy:open'&&act.t>1.65);
 if(!a.toys&&!on)return;
 const f=a.toys||(a.toys=theatre(a)),v=f.wall.material.uniforms;
 f.fade=sat(f.fade+(on?1:-1)*dt*timeScale()*2);
 f.stage.visible=f.fade>0;
 if(!f.stage.visible)return;
 f.stage.position.copy(a.extra.position).multiplyScalar(-1);
 f.wall.visible=!!room;
 v.room.value=room;v.time.value=t;v.opacity.value=f.fade;v.aspect.value=T3.cam.aspect;
 const positions=f.lines.geometry.attributes.position;
 let count=0;
 for(const enemy of E()){
  const target=actorOf(enemy);if(!target)continue;
  const q=target.group.position;
  const high=target.scale*.68;
  for(const side of [-1,0,1]){
   if(count+2>positions.count)break;
   const dx=side*target.scale*.17;
   positions.setXYZ(count++,q.x+dx,q.y+high-.11*Math.abs(side),q.z+.12);
   positions.setXYZ(count++,q.x+dx*1.7+.21*Math.sin(t*2+side),q.y+high+9*ease(f.fade),q.z+.08);
  }
 }
 positions.needsUpdate=true;f.lines.geometry.setDrawRange(0,count);
 f.lines.material.opacity=f.fade*(.54+.15*Math.sin(t*3));
 f.soldiers.forEach(({body,limbs},i)=>{
  const side=i?1:-1;
  body.position.set(side*6.79,.05+.067*Math.abs(Math.cos(t*5)),-2.93);
  body.scale.setScalar(1.46*f.fade);body.rotation.y=-side*.42;
  limbs.forEach((m,j)=>m.rotation.x=(j===1||j===2?-1:1)*.47*Math.sin(t*5+i));
 });
}
function tug(c,e,{layers,sing,boost}){
 if(!wear())return base.rot(c,e,{layers,sing,boost});
 if(!vfxOn()||T3.mode!=='battle')return;
 const a=actorOf(c),target=actorOf(e),p=point(e,0);
 if(!a||!target||!p)return;
 if(!a.anim?.act)stagePlay(c,'toy:tug');
 const mark=target.toyMark={};
 cfFx(new THREE.Group(),.51,k=>{
  if(actorOf(e)!==target||target.anim?.dead||target.toyMark!==mark)return;
  const lift=ease(k/.44)*(1-ease((k-.52)/.25));
  target.group.position.y+=lift*(sing?.7:.23);
  if(target.rig)target.rig.mesh.rotation.z+=.18*lift;
 });
 cue(c,.38,()=>{
  blocks(p,Math.min(8,2+Math.ceil(layers/2)));
  hoop(p,sing?gold:ruby,.81+boost*.14,.4,true);
  if(sing&&cfOnce('toyImpact',170/timeScale())){sfx('boilerHammer');threeShake(.18);}
 });
}
function windup(c){
 stagePlay(c,'toy:wind');
 const hand=cfHand(c,'L'),p=point(T());if(!hand||!p)return;
 const jack=new THREE.Group();
 part(jack,ruby,0,0,0,.55,.52,.48);
 for(const side of [-1,1]){
  part(jack,ink,.12*side,.052,.25,.062,.088,.032);
  part(jack,gold,.15*side,.37,0,.118,.31,.13);
 }
 const spring=new THREE.Group();jack.add(spring);
 for(let i=0;i<6;i++){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.15,.022,5,18),new THREE.MeshBasicMaterial({color:gold,transparent:true}));
  ring.rotation.x=Math.PI/2;ring.position.y=-i*.113;spring.add(ring);
 }
 cfFx(jack,.83,k=>{
  const u=ease(k/.76);
  jack.position.lerpVectors(hand,p,u);jack.position.z+=.39;
  jack.position.y+=Math.abs(Math.sin(u*6.28))*(1.22-.65*u);
  spring.scale.y=.42+.82*Math.abs(Math.sin(u*6.28));
  jack.rotation.z=.32*Math.sin(u*10);jack.scale.setScalar(ease(k/.19)*(1-ease((k-.78)/.22)));
 },4250);
}
CHARFX.jupiter={
 ...base,frame,rot:tug,
 get ultWait(){return wear()&&vfxOn()?3260:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?950:base.ultRecovery;},
 cast:{
  jpS1(c){
   if(!wear())return base.cast.jpS1(c);
   stagePlay(c,'toy:command');const q=point(T(),0);if(q)march(c,q);
  },
  jpS2:c=>wear()?windup(c):base.cast.jpS2(c),
  jpUlt:c=>wear()?show(c):base.cast.jpUlt(c)
 },
 hit(c,t,opt,hurt){
  if(!wear())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p)return false;
  cue(c,opt.skey==='jpS1'?.43:.32,()=>{
   hurt();cut(p,gold,opt.skey==='jpS1'?-.46:.65,1.39,.31);
   cfBurst(p,ruby,9,1.9,.13);sfx('boilerLatch');
  });return true;
 }
};
})();


;
'use strict';
(()=>{
if(typeof THREE==='undefined')return;
const base=CHARFX.jupiter,key='jupiter_night',wear=()=>skinOf('jupiter')===key;
const {point,at,cue,hoop,path,sprite,motion,glow,sat,cut,texture}=Choreo;
const mint='#52ffdf',amber='#ffbe54',red='#fc4734';
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
let fox,sky,loading=false;
function load(){
 if(loading)return;
 loading=true;
 const script=document.createElement('script');
 script.src='assets/bg/jupiter-night.js';
 script.onload=async()=>{[fox,sky]=await Promise.all(JP_NIGHT.map(async url=>rigTex(await rigImg(url))));};
 document.head.append(script);
}
T3.hooks.push(()=>{if(wear())load();});
motion('night:scroll',.91,[
 [.19,{armLR:.38,head:.12,spine:.05,legLL:.12}],
 [.43,{x:.07,armLR:-.58,armUR:-.22,head:-.11,skirt:.15,glow:.66}],
 [.67,{x:.03,armLR:-.28,armLL:.22,skirt:-.09}]
]);
motion('night:seal',.84,[
 [.2,{head:-.13,armLL:.29,handL:.36}],
 [.45,{x:.098,spine:-.12,armLL:-.44,handL:-.31,legLL:.19,glow:.75}],
 [.74,{armLL:-.16,handL:.18,skirt:-.13}]
]);
motion('night:parade',3.68,[
 [.13,{head:.16,armLR:.42,armLL:-.21,y:-.024}],
 [.26,{x:-.05,head:-.08,spine:.09,armUR:.21,armLR:.49,legLL:.19}],
 [.38,{x:.11,armUR:-.26,armLR:-.48,armLL:.31,y:.115,skirt:.16,glow:.78}],
 [.56,{x:.16,head:.12,armLL:.48,handL:.27,legLL:.33,legUR:-.13,y:.26,skirt:-.11}],
 [.7,{x:.19,y:.21,head:.07,armLL:.27,handL:.39,legLL:.24}],
 [.79,{x:.22,y:.048,spine:-.11,armLL:-.46,handL:-.35,head:-.14,glow:.93,skirt:.19}],
 [.92,{x:.05,y:.061,armLL:-.13,head:.06}]
]);
const fire=texture('nightFlame',g=>{
 g.shadowColor=mint;g.shadowBlur=21;g.fillStyle='#23caa5';
 g.fill(new Path2D('M0 103C-115 73 -28 0 -43 -54Q-27 -44 -17 -19Q11 -45 4 -110C104 9 76 91 0 103'));
 g.fillStyle='#ecffdf';g.fill(new Path2D('M0 86Q-52 66 0 -28Q66 70 0 86'));
});
const parasol=texture('nightUmbrella',g=>{
 g.strokeStyle='#ffc461';g.lineWidth=11;g.stroke(new Path2D('M0 -79V83L33 96'));
 g.fillStyle='#ce2d28';g.fill(new Path2D('M-111 6L0 -104L111 6Q72 -9 50 11Q24 -8 0 12Q-29 -7 -51 11Q-84 -8 -111 6'));
 g.lineWidth=4;g.stroke(new Path2D('M-96 -6L0 -99L97 -6M-52 2L0 -99L52 2'));
 g.fillStyle='#ffebbd';g.beginPath();g.arc(0,-33,25,0,7);g.fill();
 g.fillStyle='#221223';g.beginPath();g.arc(7,-33,13,0,7);g.fill();
});
const badger=texture('nightTanuki',g=>{
 const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
 for(const s of [-1,1]){disc(s*44,81,21,'#381f26');disc(s*55,-82,24,'#4c2931');}
 disc(0,35,65,'#a55d37');disc(1,41,47,'#ffe2ae');disc(0,-38,74,'#bc7546');
 for(const s of [-1,1]){disc(s*30,-37,27,'#392532');disc(s*31+4,-39,9,'#ffde78');}
 disc(0,-13,20,'#fff2c7');disc(0,-21,9,'#261c2b');
 g.fillStyle='#6bc657';g.fill(new Path2D('M0 -95Q-62 -132 -71 -88Q-24 -70 0 -95'));
});
function run(map,start,end,life,height,size,order=3900){
 return sprite(map,start,size,life,(k,m)=>{
  const travel=k*k*(2-k);
  m.position.lerpVectors(start,end,travel);
  m.position.y+=Math.sin(Math.PI*k)*height;
  m.material.rotation=map===fox?.43-k*.92:.23*Math.sin(k*13);
  if(map!==fox)m.position.y+=.13*Math.abs(Math.sin(k*11));
 },map===fox?map.image.width/map.image.height:1,order);
}
function flames(c){
 const hand=cfHand(c,'L'),q=point(T());if(!hand||!q)return;
 for(let i=0;i<5;i++){
  const mid=at(hand.clone().lerp(q,.5),0,.32+i*.27,(i-2)*.34);
  path([hand,mid,q],i%2?amber:mint,.014,.59,.67);
  sprite(fire,hand,.31,.62,(k,m)=>{
   m.position.lerp(q,ease(k));m.position.y+=Math.sin(Math.PI*ease(k))*(.32+i*.27);
   m.position.z+=Math.sin(Math.PI*ease(k))*(i-2)*.34;
  });
 }
}
// 尾巴從腰後伸出，根部固定，尾尖的擺動比中段晚半拍。
function tail(){
 const fur=cfTex('nightFur',128,512,g=>{
  const gradient=g.createLinearGradient(0,0,128,0);
  ['#387389','#82cdd6','#fffbed','#fffbeb','#87caca','#27678b'].forEach((c,i)=>gradient.addColorStop(i/5,c));
  g.fillStyle=gradient;g.fillRect(0,0,128,512);
  for(let i=0;i<98;i++){
   const x=(i*17)%128,y=(i*41)%512;
   g.strokeStyle=i%3?'#fffde475':'#08475c60';
   g.lineWidth=1+i%3;g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+12,y+28,x-3,y+67);g.stroke();
  }
  g.strokeStyle='#ffb754';g.lineWidth=9;
  for(const y of [365,383]){
   g.beginPath();g.moveTo(0,y);g.lineTo(64,y+41);g.lineTo(128,y);g.stroke();
  }
 });
 const geo=new THREE.PlaneGeometry(1,1,1,22);
 const colors=[];
 for(let i=0;i<=22;i++)for(let j=0;j<2;j++){
  const tip=ease((i/22-.55)/.24);
  colors.push(.11+.89*tip,.77+.21*tip,.74-.17*tip);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:fur,vertexColors:true,transparent:true,opacity:.93,depthWrite:false,side:THREE.DoubleSide}));
 m.frustumCulled=false;return m;
}
function fan(m,t,index,count){
 const pos=m.geometry.attributes.position;
 const theta=.21+(index-(count-1)/2)*.319+.064*Math.sin(t*2+index);
 const angle=count===1?.24:theta;
 const dx=-Math.cos(angle),dy=Math.sin(angle);
 for(let i=0;i<=22;i++){
  const u=i/22,wave=u*(.105*Math.sin(6*u-2.6*t+index*.86)+.16*u);
  const width=.084*Math.sin(Math.PI*u)**.66;
  for(let j=0;j<2;j++){
   const d=wave+(j?width:-width);
   pos.setXYZ(i*2+j,dx*u*.79-dy*d,dy*u*.79+dx*d,0);
  }
 }
 pos.needsUpdate=true;
}
function realm(a){
 const mat=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
  uniforms:{art:{value:sky},fade:{value:0},clock:{value:0},aspect:{value:1}},
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 st;uniform sampler2D art;uniform float clock,fade,aspect;
  void main(){
   vec2 p=(st-.5)*vec2(min(1.,aspect/1.77),min(1.,1.77/aspect));
   p*=.96-.16*(1.-fade);p.x+=.011*sin(clock*.43);
   vec3 col=texture2D(art,p+.5).rgb;
   col+=vec3(.012,.047,.04)*sin(p.x*16.+clock)*smoothstep(.32,.8,st.y);
   gl_FragColor=vec4(col,fade*(.72+.28*smoothstep(.06,.35,st.y)));
  }`});
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 screen.renderOrder=12;screen.frustumCulled=false;a.extra.add(screen);
 return {screen,tails:[],fade:0};
}
function frame(a,u,dt){
 if(a.rk!==key)return base.frame(a,u,dt);
 const c=jpOn()||u,t=a.anim.t,act=a.anim.act,b=a.rig.bones;
 const chanting=c.alive&&vfxOn()?c.jpN:0;
 const on=chanting||act?.kind==='night:parade'&&act.t>.65;
 if(!act&&!a.anim.dead){
  b.head.rotation.z+=.067*Math.sin(t*1.61);
  b.armLR.rotation.z+=.083*Math.sin(t*1.61-.6);
  b.armLL.rotation.z+=.106*Math.cos(t*1.61);
  b.handL.rotation.z+=.17*Math.sin(t*2.14);
  b.skirt.rotation.z+=.06*Math.cos(t*1.61-.87);
  if(chanting)a.rig.mesh.position.y+=.055+.028*Math.sin(t*2);
 }
 if(!a.night)a.night=realm(a);
 const f=a.night,v=f.screen.material.uniforms;
 f.fade=sat(f.fade+(on?1:-1)*dt*timeScale()*1.86);
 f.screen.visible=!!sky&&f.fade>0;
 v.art.value=sky;v.fade.value=f.fade;v.clock.value=t;v.aspect.value=T3.cam.aspect;
 const count=chanting||Number(!!on);
 while(f.tails.length<count){
  const m=tail();m.scale.setScalar(0);a.group.add(m);f.tails.push(m);
 }
 f.tails.forEach((m,i)=>{
  m.scale.setScalar(sat(m.scale.x+(i<count?1:-1)*dt*timeScale()*3.1));
  m.visible=m.scale.x>0;if(!m.visible)return;
  m.position.set(-.04,.49+a.rig.mesh.position.y,-.035);
  m.renderOrder=a.rig.meshes[0].renderOrder-4;fan(m,t,i,count);
 });
 if(!a.fires){
  a.fires=Array.from({length:3},()=>{
   const m=new THREE.Sprite(new THREE.SpriteMaterial({map:fire,depthWrite:false,transparent:true}));
   m.renderOrder=4100;b.handL.add(m);return m;
  });
 }
 a.fires.forEach((m,i)=>{
  const angle=t*2+i*2.094;
  m.position.set(.069*Math.cos(angle),.12+.054*Math.sin(angle),.04);
  m.scale.setScalar(.067+.013*Math.sin(4*t+i));m.visible=vfxOn()&&c.alive;
 });
}
function parade(c){
 const p=point(c,0),a=actorOf(c);if(!p||!a)return;
 stagePlay(c,'night:parade');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced)cfFx(new THREE.Group(),3.68,k=>{
  if(T3.mode!=='battle'||actorOf(c)!==a)return;
  const t=k*3.68,pan=ease((t-.77)/1.64),weight=ease(t/.47)*(1-ease((t-2.93)/.72));
  const aim=at(p,-.14,1.28).lerp(new THREE.Vector3(.28,1.54,-.6),pan);
  const eye=at(aim,-.93+1.78*pan,.14+.95*pan,3.32+5.94*pan+2.6*Math.max(0,1.46-T3.cam.aspect));
  T3.cam.position.lerp(eye,weight);T3.cam.lookAt(T3.camLook.clone().lerp(aim,weight));
  T3.cam.rotateZ(.048*Math.sin(t*2.3)*weight);T3.cam.updateMatrixWorld();
 });
 cue(c,.42,()=>{sfx('camelotBell');glow(cfHand(c,'R'),amber,1.25,.49);});
 for(let i=0;i<10;i++)cue(c,.79+i*.148,()=>{
  const start=cfHand(c,'R'),end=new THREE.Vector3(5.4,.36+i%3*.18,-1.2+i%3*.73);
  start.z-=.42;
  run([parasol,badger,fox||fire][i%3],start,end,1.42,.51+.55*(i%3),i%3===2?1.6:1.09,172);
 });
 for(let i=0;i<8;i++)cue(c,1.19+i*.14,()=>{
  for(const d of [-1,1]){
   const q=new THREE.Vector3(d*(1.45+.55*i),.28,-4.4+i*.81);
   sprite(fire,q,.58,1.51,(k,m)=>{m.position.y+=k*1.97;m.position.x+=.21*Math.sin(i+k*6);},1,226);
  }
 });
 cue(c,2.82,()=>{
  sfx('camelotBell');hoop(p,mint,3.88,.8,true);
  E().forEach(e=>{const q=point(e,0);if(q)hoop(q,amber,1.25,.58,true);});
  threeShake(.19);
 });
}
function ambush(c,e,info){
 if(!wear())return base.rot(c,e,info);
 const q=point(e,0);if(!q||!vfxOn())return;
 const a=actorOf(c);
 if(a?.anim&&!a.anim.act)stagePlay(c,'night:seal');
 const size=1.03+.055*info.layers+.093*info.sing;
 const shadow=Choreo.mesh(new THREE.CircleGeometry(1,36),'#180f34',.71,(k,m)=>{
  m.position.copy(at(q,0,.065,.12));m.rotation.x=-Math.PI/2;
  m.scale.set(size*ease(k*6),.49,1);
 },164,.92);
 shadow.material.depthTest=false;
 hoop(q,red,size*.86,.51,true);
 run(fox||fire,at(q,-.69,.06,.41),at(q,1.27,1.27,.62),.58,.56,size);
 cue(c,.26,()=>{
  cut(at(q,0,.92,.63),mint,.64,1.85,.41);
  cfBurst(at(q,0,.71),amber,12,2.05,.08);
  if(cfOnce('jpFox',154/timeScale())){sfx('camelotClash');threeShake(.15);}
 });
}
CHARFX.jupiter={
 ...base,frame,rot:ambush,
 get ultWait(){return wear()&&vfxOn()?2820:base.ultWait;},
 get ultRecovery(){return wear()&&vfxOn()?860:base.ultRecovery;},
 cast:{
  jpS1(c){
   if(!wear())return base.cast.jpS1(c);
   stagePlay(c,'night:scroll');
   const end=point(T(),0);if(!end)return;
   cue(c,.13,()=>run(parasol,cfHand(c,'R'),at(end,0,.31,.34),.58,.69,1.21));
   cue(c,.24,()=>run(badger,cfHand(c,'R'),at(end,.37,.31,.54),.56,.35,.92));
  },
  jpS2(c){
   if(!wear())return base.cast.jpS2(c);
   stagePlay(c,'night:seal');cue(c,.16,()=>flames(c));
  },
  jpUlt:c=>wear()?parade(c):base.cast.jpUlt(c)
 },
 hit(c,t,opt,hurt){
  if(!wear())return base.hit(c,t,opt,hurt);
  const p=point(t);if(!p)return false;
  cue(c,.34,()=>{hurt();glow(p,mint,1.47,.38);cfBurst(p,amber,10,1.63,.1);});
  return true;
 }
};
})();


;
'use strict';
(()=>{
if(typeof THREE==='undefined') return;
const {tau,sat,at,point,team,foes,cue,sprite,mesh,beam,hoop,glow,texture,scatter,motion,register}=Choreo;
const gold='#ffcf79', ivory='#fff2d7', water='#8beaff', deep='#257db1';

const note=texture('clNote',g=>{
  g.shadowColor='#e9a236'; g.shadowBlur=20;
  g.fillStyle=gold; g.strokeStyle=ivory; g.lineWidth=3;
  const shape=new Path2D('M-18 38V-63Q2 -60 30 -77V12C30 45 -15 51 -14 26Q-10 9 21 13V-42L-9 -34V38C-9 64 -56 76 -58 53Q-57 31 -18 38Z');
  g.fill(shape); g.stroke(shape);
});

const staff=texture('clStaff',g=>{
  const ink=g.createLinearGradient(-120,0,120,0);
  ink.addColorStop(0,'#7ccfff00'); ink.addColorStop(.23,water);
  ink.addColorStop(.74,ivory); ink.addColorStop(1,'#ffda8e00');
  g.strokeStyle=ink; g.lineWidth=2.4; g.shadowColor=water; g.shadowBlur=9;
  for(let j=-2;j<=2;j++){
    const y=j*11;
    g.beginPath(); g.moveTo(-124,y+18); g.bezierCurveTo(-45,y+58,20,y-65,124,y-22); g.stroke();
  }
});

const spotlight=texture('clSpotlight',g=>{
  const tint=g.createLinearGradient(0,-112,0,122);
  tint.addColorStop(0,'#fff4d6d0'); tint.addColorStop(.43,'#ffce7470'); tint.addColorStop(1,'#ffda8900');
  g.fillStyle=tint;
  g.fill(new Path2D('M-6 -117H6L92 110Q0 143 -92 110Z'));
});

const moon=texture('clMoon',g=>{
  const halo=g.createRadialGradient(0,0,14,0,0,118);
  halo.addColorStop(0,'#d5eaffbe'); halo.addColorStop(.54,'#5c9cf056'); halo.addColorStop(1,'#5c9cf000');
  g.fillStyle=halo; g.fillRect(-128,-128,256,256);
  g.fillStyle='#e9f6ff'; g.beginPath(); g.arc(0,0,34,0,tau); g.fill();
});

const sea=cfTex('clNightSea',512,128,(g,w,h)=>{
  const fill=g.createLinearGradient(0,0,0,h);
  fill.addColorStop(0,'#142e5a00'); fill.addColorStop(.16,'#226791'); fill.addColorStop(.54,'#132f53'); fill.addColorStop(1,'#08132800');
  g.fillStyle=fill; g.fillRect(0,0,w,h);
  for(let i=0;i<68;i++){
    const x=(i*151)%w, y=18+(i*47)%99, width=9+i%8*6;
    const sheen=g.createLinearGradient(x,y,x+width,y);
    sheen.addColorStop(0,'#7cd0ff00'); sheen.addColorStop(.5,i%4?'#7cd0ff65':'#d1edffa0'); sheen.addColorStop(1,'#7cd0ff00');
    g.fillStyle=sheen; g.fillRect(x,y,width,1+i%3);
  }
  // 左右淡出，寬螢幕才不會露出硬邊
  const side=g.createLinearGradient(0,0,w,0); [[0,0],[.12,1],[.88,1],[1,0]].forEach(([p,a])=>side.addColorStop(p,`rgba(0,0,0,${a})`));
  g.globalCompositeOperation='destination-in'; g.fillStyle=side; g.fillRect(0,0,w,h); g.globalCompositeOperation='source-over';
});

const clock=texture('clClock',g=>{
  const face=g.createRadialGradient(-27,-35,10,0,0,102);
  face.addColorStop(0,'#446288'); face.addColorStop(1,'#101937');
  g.beginPath(); g.arc(0,0,101,0,tau); g.fillStyle=face; g.fill();
  g.strokeStyle='#d9ae64'; g.lineWidth=7; g.stroke();
  g.lineWidth=2; g.beginPath(); g.arc(0,0,87,0,tau); g.stroke();
  for(let i=0;i<12;i++){
    g.rotate(tau/12);
    g.fillStyle=i%3?gold:ivory; g.fillRect(-2,-82,4,i%3?9:16);
  }
  g.lineWidth=6; g.strokeStyle=ivory;
  g.stroke(new Path2D('M-41 25L0 0L25 -56'));
  g.beginPath(); g.arc(0,0,7,0,tau); g.fill();
});

const crest=cfTex('clWaveCrest',384,256,g=>{
  const lip=new Path2D('M0 253C70 240 100 152 158 88C208 30 289 8 345 55C374 81 379 119 338 130C353 98 321 81 283 105C231 138 258 212 353 253Z');
  const fill=g.createLinearGradient(115,255,280,28);
  fill.addColorStop(0,'#081d4d00'); fill.addColorStop(.35,'#1457a8'); fill.addColorStop(.76,'#55d7f1'); fill.addColorStop(1,'#f0ffff');
  g.fillStyle=fill; g.fill(lip);
  g.save(); g.clip(lip);
  for(let i=0;i<12;i++){
    g.strokeStyle=i%2?'#e7ffff75':'#3278c689'; g.lineWidth=2+i%4;
    g.beginPath(); g.moveTo(8+i*14,259); g.bezierCurveTo(94+i*9,240,126+i*7,91,253+i*8,53+i*3); g.stroke();
  }
  g.restore();
  g.strokeStyle='#d9fbff'; g.shadowColor='#7deaff'; g.shadowBlur=13; g.lineWidth=6;
  g.stroke(new Path2D('M67 214C115 154 151 75 220 50C291 24 366 49 361 106'));
  g.fillStyle='#efffff';
  for(const [x,y,r] of [[341,37,4],[355,49,6],[372,77,4],[373,117,5],[329,125,4],[284,23,4],[263,26,2]]){
    g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
  }
});

const bronze=new THREE.MeshPhongMaterial({color:'#d58c3c',emissive:'#4e2d13',specular:'#ffe3a1',shininess:70});
const trim=new THREE.MeshPhongMaterial({color:'#e6bd74',emissive:'#634117',shininess:85});
const stone=new THREE.MeshPhongMaterial({color:'#354373',emissive:'#111b30',flatShading:true});
const roof=new THREE.MeshPhongMaterial({color:'#2f718d',emissive:'#10263e',flatShading:true});
const masonry=new THREE.MeshPhongMaterial({color:'#59678a',emissive:'#15243e'});
const clockFace=new THREE.MeshBasicMaterial({map:clock,transparent:true,depthWrite:false,fog:false});
const bellProfile=[[.06,0],[.51,0],[.52,.06],[.42,.15],[.34,.34],[.28,.61],[.20,.77],[.09,.84],[.06,.8],[.15,.72],[.21,.58],[.26,.32],[.32,.12],[.43,.04],[.06,.04]]
  .map(([x,y])=>new THREE.Vector2(x,y-.76));

function part(group,geometry,material,x,y,z){
  const m=new THREE.Mesh(geometry,material);
  m.position.set(x,y,z); group.add(m); return m;
}

function makeBell(parent,x,y,z,size){
  const bell=new THREE.Group();
  bell.position.set(x,y,z); bell.scale.setScalar(size); parent.add(bell);
  part(bell,new THREE.LatheGeometry(bellProfile,30),bronze,0,0,0);
  for(const [r,h] of [[.49,-.69],[.36,-.47],[.22,-.06]]){
    part(bell,new THREE.TorusGeometry(r,.019,5,28),trim,0,h,0).rotation.x=Math.PI/2;
  }
  part(bell,new THREE.SphereGeometry(.095,12,8),trim,0,-.8,0);
  part(bell,new THREE.TorusGeometry(.09,.026,6,14),trim,0,.11,0);
  return bell;
}

function tower(x,life){
  const group=new THREE.Group(), bellY=[3.25,3.95,4.48];
  const bells=bellY.map((y,i)=>makeBell(group,(i-1)*1.06,y,.69,[1.1,.91,.74][i]));
  for(const [width,height,y] of [[3.95,.25,.16],[3.56,.35,.43],[2.66,2.37,1.70],[3.67,.24,2.9],[3.68,.25,4.55]]){
    part(group,new THREE.BoxGeometry(width,height,1.37),stone,0,y,0);
    part(group,new THREE.BoxGeometry(width+.09,.07,1.47),trim,0,y+height/2,.01);
  }
  for(const x of [-1.72,-.56,.56,1.72]){
    part(group,new THREE.CylinderGeometry(.11,.16,1.65,8),stone,x,3.69,.45);
    part(group,new THREE.BoxGeometry(.32,.14,.34),trim,x,4.49,.45);
  }
  for(const x of [-.98,0,.98]){
    part(group,new THREE.BoxGeometry(.13,1.73,.13),trim,x,1.66,.72);
  }
  for(let row=0;row<8;row++){
    const y=.69+row*.25;
    for(const side of [-1,1])part(group,new THREE.BoxGeometry(.94,.037,.048),masonry,side*.81,y,.69);
  }
  for(const x of [-1.31,1.31]){
    part(group,new THREE.BoxGeometry(.16,2.16,.18),masonry,x,1.65,.69);
    part(group,new THREE.BoxGeometry(.23,.14,.21),trim,x,2.69,.69);
  }
  part(group,new THREE.CircleGeometry(.59,36),trim,0,2.02,.771);
  part(group,new THREE.PlaneGeometry(1.4,1.4),clockFace,0,2.02,.786);
  part(group,new THREE.ConeGeometry(2.65,1.43,4),roof,0,5.38,0).rotation.y=Math.PI/4;
  part(group,new THREE.BoxGeometry(3.76,.07,3.76),masonry,0,4.69,0);
  part(group,new THREE.ConeGeometry(.22,.64,6),trim,0,6.37,0);
  group.rotation.y=-.19;
  group.scale.setScalar(.81);
  group.position.set(x,-6.55,-3.6);
  cfFx(group,life,k=>{
    group.position.y=-6.55*(1-sat(k/.25))**3-6.55*sat((k-.83)/.17)**2;
    bells.forEach((bell,i)=>{
      const t=Math.max(0,k*life-(.72+i*.25));
      bell.rotation.z=Math.sin(t*22)*.46*Math.exp(-4*t);
    });
  },-9);
  return bells;
}

function ripple(p,r,life){
  for(let i=0;i<3;i++)mesh(new THREE.TorusGeometry(r,.023-i*.003,6,42),[ivory,water,deep][i],life,(k,m)=>{
    m.position.copy(p); m.position.z-=i*.1;
    m.rotation.y=.33*Math.cos(k*3);
    m.scale.setScalar(.16+.84*(1-(1-k)**3)*(1-i*.17));
  });
}

function chime(frequency,seconds,volume){
  if(!AU.on||AU.ctx?.state!=='running')return;
  const t=AU.ctx.currentTime, life=seconds/timeScale();
  tone(t,frequency,life,volume,'sine',AU.fx);
  tone(t,frequency*2.01,life*.75,volume*.46,'sine',AU.fx);
  tone(t,frequency*2.76,life*.48,volume*.24,'triangle',AU.fx);
}

function surf(a,b,life){
  const direction=Math.sign(b.x-a.x)||1;
  for(let i=0;i<3;i++){
    const wave=mesh(new THREE.PlaneGeometry(1.5,1),'#ffffff',life,(k,m)=>{
      const t=sat(k*1.18-i*.065), h=(1.38+t*1.07)*(1-i*.13);
      m.position.lerpVectors(a,b,t);
      m.position.x-=direction*i*.55;
      m.position.y=h*.47;
      m.position.z+=.36-i*.42;
      m.rotation.y=.17-i*.14;
      m.scale.set(direction*h,h,1);
    },5800-i,.93-i*.12);
    wave.material.map=crest;
  }
}

motion('cl:tune',.67,[[.20,{armUR:-.14,armLR:.18,head:-.05}],[.43,{armUR:.16,armLR:-.16,sy:.98}],[.69,{glow:.29}]]);
motion('cl:arrange',.84,[[.18,{armUR:-.07,armLR:.19}],[.46,{armUR:.15,armLR:-.19,armUL:.12,head:.035}],[.72,{armUL:-.09,glow:.33}]]);
motion('cl:conduct',2.34,[[.22,{armUR:-.13,armLR:.18,y:.06}],[.34,{armUR:.13,armLR:-.16}],[.44,{armUR:-.13,armLR:.13}],[.58,{armUR:.17,armUL:-.14,y:.14,glow:.52}],[.79,{armUR:-.11,armUL:.07,glow:.28}]]);

register('clara',1.72,.64,{
  clS1(c){
    stagePlay(c,'cl:tune');
    const end=point(T());
    if(!end)return;
    cue(c,.12,()=>{
      const hand=cfHand(c,'R');
      if(!hand)return;
      const start=at(hand,.09,.28,.3), finish=at(end,0,.07,.35);
      chime(440,.32,.08);
      glow(start,gold,.88,.24);
      for(let i=0;i<3;i++)mesh(new THREE.TorusGeometry(.22+i*.055,.022,6,36),[ivory,water,deep][i],.2,(k,m)=>{
        m.position.lerpVectors(start,finish,sat(k*1.3-i*.12));
        m.rotation.y=.85;
        m.scale.setScalar(.53+k*.78);
      });
    });
  },
  clS2(c){
    stagePlay(c,'cl:arrange');
    const p=point(c,.91);
    if(!p)return;
    sprite(staff,at(p,.46,.34,.6),1.05,.73,(k,m)=>{
      m.scale.x=.25+2.34*sat(k*2.6); m.material.rotation=.08;
    });
    cue(c,.26,()=>team(q=>{
      const dest=at(q,0,.04,.48);
      for(let i=0;i<3;i++){
        const start=at(p,i*.2,.4,.56), end=at(dest,(i-1)*.34,-.22,.12);
        sprite(note,dest,.31,.53,(k,m)=>{
          m.position.lerpVectors(start,end,sat(k*1.36));
          m.position.y+=Math.sin(k*Math.PI)*.63;
          m.material.rotation=(i-1)*.24;
        });
      }
      cue(c,.21,()=>glow(dest,water,1.04,.3));
    }));
  },
  clUlt(c){
    const targets=[];
    foes(p=>targets.push(p),0);
    const solo=point(T());
    if(!targets.length)return;
    stagePlay(c,'cl:conduct');
    cfSky('#061126',2.32,.98);
    sprite(moon,new THREE.Vector3(-2.9,4.05,-4.75),3.8,2.3,null,1,-18);
    sprite(sea,new THREE.Vector3(.8,.54,-4.45),3,2.32,null,10,-16);
    const bells=tower(.64,2.33);
    for(let i=0;i<3;i++)cue(c,.72+i*.25,()=>{
      const p=bells[i].getWorldPosition(new THREE.Vector3());
      p.y-=.32; p.z+=.57;
      chime([147,196,262][i],.71,.15);
      ripple(p,1.66+i*.14,.52);
      glow(p,gold,1.82,.32);
    });
    cue(c,1.26,()=>targets.forEach(p=>{
      surf(at(p,-3.05,0,-.30),at(p,.85,0,.12),.72);
    }));
    cue(c,1.64,()=>targets.forEach(p=>{
      const hit=at(p,0,1.04,.42);
      ripple(hit,1.42,.46);
      glow(hit,water,1.66,.3);
      scatter(note,hit,3,.25,.48,.86);
    }));
    if(solo)cue(c,1.86,()=>{
      const a=at(solo,-3.1,.05,.52), b=at(solo,2.47,.28,.58);
      beam(a,b,gold,.09,.34); beam(a,b,ivory,.033,.34);
      glow(at(solo,0,.16,.55),gold,1.48,.32);
    });
  }
},(c,t,opt,hurt,a,p)=>{
  if(opt.skey==='clS1'){
    const mark=at(p,0,.3,.53);
    ripple(at(p,0,0,.3),.88,.38);
    sprite(note,mark,.54,.49,(k,m)=>{m.position.y+=k*.3;});
    hurt();
    return;
  }
  if(opt.skey!=='clUlt')return false;
  if(cfOnce('clara:hurt:'+t.uid,130))hurt();
},{
  encore(c,u){
    if(!T3.on||T3.mode!=='battle'||!vfxOn())return;
    const p=point(u,.98);
    if(!p)return;
    chime(587,.34,.085);
    sprite(spotlight,at(p,0,.3,.44),3.2,.36,null,.79,4900);
    const group=new THREE.Group();
    const bell=makeBell(group,0,0,0,.65);
    group.position.copy(at(p,0,.57,.51));
    cfFx(group,.36,k=>{
      group.scale.setScalar(Math.max(.001,sat(k*11)*sat((1-k)*6)));
      bell.rotation.z=Math.sin(k*18)*.47*(1-k);
    },5400);
    ripple(at(p,0,.27,.46),.64,.35);
    glow(at(p,0,.26,.47),gold,.91,.31);
  }
});
})();

;
'use strict';
(()=>{
if(typeof THREE==='undefined') return;

const {tau,sat,at,point,cue,sprite,beam,hoop,glow,texture,scatter,motion,register}=Choreo;
const violet='#a271fc', pale='#e7ceff', ink='#180d2a';
const live=()=>T3.on&&T3.mode==='battle'&&vfxOn();

const crescent=(key,shades)=>texture(key,g=>{
  const edge=new Path2D('M-119 49C-62 -81 43 -101 119 31C39 -49 -52 -30 -119 49Z');
  const fill=g.createLinearGradient(-92,41,60,-72);
  shades.forEach((color,i)=>fill.addColorStop(i/(shades.length-1),color));
  g.fillStyle=fill; g.fill(edge);
  g.shadowBlur=12; g.shadowColor=violet; g.strokeStyle=shades[2]; g.lineWidth=2;
  g.stroke(new Path2D('M-119 49C-62 -81 43 -101 119 31'));
  g.shadowBlur=0;
  g.save(); g.clip(edge);
  for(let i=0;i<8;i++){
    g.strokeStyle=i%2?'#d6adff5e':'#53258990'; g.lineWidth=1+i%3;
    g.stroke(new Path2D(`M-120 ${45+i*5}Q-12 ${-103+i*7} 122 ${28+i*3}`));
  }
  g.restore();
});
const slash=crescent('cainSlash',['#16092500','#6633b2','#f0d8ff']);
const moonless=crescent('cainMoonless',['#05030a','#0e0719','#745097']);

const fog=texture('cainFog',g=>{
  for(let i=0;i<12;i++){
    const t=i*2.4,x=Math.cos(t)*(16+i*5),y=Math.sin(t)*(12+i*3),r=46-i*1.7;
    const cloud=g.createRadialGradient(x,y,3,x,y,r);
    cloud.addColorStop(0,i%3?'#100a24ba':'#54377aa4');
    cloud.addColorStop(.48,i%3?'#2312379e':'#49316580');
    cloud.addColorStop(1,'#1b0d2a00');
    g.fillStyle=cloud; g.fillRect(x-r,y-r,r*2,r*2);
  }
});

const eclipse=texture('cainEclipse',g=>{
  const halo=g.createRadialGradient(0,0,26,0,0,127);
  halo.addColorStop(0,'#eeeeff'); halo.addColorStop(.4,'#bb96f79e'); halo.addColorStop(1,'#522a8000');
  g.fillStyle=halo; g.fillRect(-128,-128,256,256);
  const face=g.createRadialGradient(-12,-14,1,0,0,51);
  face.addColorStop(0,'#faf3ff'); face.addColorStop(1,'#b49ccf');
  g.beginPath(); g.arc(0,0,48,0,tau); g.fillStyle=face; g.fill();
  g.save(); g.clip();
  g.fillStyle='#8869a73a';
  for(const [x,y,r] of [[16,19,18],[-14,-23,14],[-25,12,12],[24,-17,9]]){
    g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
  }
  g.restore();
});
const veil=texture('cainEclipseVeil',g=>{
  g.beginPath(); g.arc(0,0,49,0,tau);
  g.fillStyle='#090511'; g.fill();
  g.strokeStyle='#a376e0'; g.lineWidth=1.4; g.stroke();
});
const spark=texture('cainShard',g=>{
  g.fillStyle=pale; g.shadowColor=violet; g.shadowBlur=22;
  g.fill(new Path2D('M-9 9L27 -36L10 2L-25 31Z'));
});

// Build an alpha silhouette once from the portrait and share its texture across all shadow effects.
const shade=cfTex('cainSilhouette',256,384,(g,w,h)=>{
  const portrait=new Image();
  portrait.onload=()=>{
    g.drawImage(portrait,0,0,w,h);
    g.globalCompositeOperation='source-in';
    const fill=g.createLinearGradient(0,0,w,h);
    fill.addColorStop(0,'#a376d7'); fill.addColorStop(.33,'#31204c'); fill.addColorStop(.77,'#0b0717');
    fill.addColorStop(1,'#422767');
    g.fillStyle=fill; g.fillRect(0,0,w,h);
    g.globalCompositeOperation='source-over';
    shade.needsUpdate=true;
    T3.warm?.(shade);
  };
  if(location.protocol==='file:') rigPack().then(pack=>{portrait.src=pack.cain.img.full;}).catch(()=>{});
  else portrait.src='assets/chars/cain.webp?v='+ART_META.cain.v;
});

function ghost(from,to,life,{size=2.5,lean=-.12,tex=shade,aspect=2/3}={}){
  sprite(tex,from,size,life,(k,m)=>{
    m.position.lerpVectors(from,to,sat(k*1.4));
    m.material.rotation=lean;
    m.material.opacity=.84*cfFade(k);
    if(tex!==shade) m.material.color.set('#271738');
  },aspect,5480);
}

function smoke(from,to,life,size=1.6,layer=0){
  sprite(fog,from,size,life,(k,m)=>{
    m.position.lerpVectors(from,to,sat(k*1.22));
    m.position.y+=k*.28;
    m.scale.set(size*(1.15+k),size*(.54+k*.48),1);
    m.material.rotation=(layer-.5)*.52+k*.43;
    m.material.opacity=.92*cfFade(k);
  },1,5470+layer);
}

function cut(p,angle,size,life=.26,dark=false){
  sprite(dark?moonless:slash,at(p,0,0,.65),size,life,(k,m)=>{
    m.material.rotation=angle+.22*(1-k);
    m.scale.set(size*(1.28+k*.46),size*(.67+k*.16),1);
    m.position.x+=k*.25;
  },1,5600);
}

function lunge(from,to,p,spin,life=.27){
  ghost(from,to,life,{size:2.05,lean:spin*.25});
  smoke(at(from,0,-.26,-.1),at(to,0,-.37,-.1),life,1.05);
  cut(p,spin,1.54,life*.82);
}

motion('cain:slide',.62,[
  [.18,{spine:.12,head:-.09,armUL:.11,armUR:.22,sy:.94}],
  [.44,{spine:-.14,armUL:.35,armLL:.12,armUR:-.31,skirt:.12,glow:.39}],
  [.64,{spine:-.07,armUL:.17,armUR:-.13,skirt:.08}]
]);
ANIM['cain:slide'].dash=true;
motion('cain:substitute',.71,[
  [.29,{spine:.07,armUL:-.13,armUR:.13,sy:.97}],
  [.53,{spine:-.08,armUL:.19,armUR:-.22,glow:.38}],
  [.73,{head:.06,skirt:.12}]
]);
motion('cain:eclipse',1.16,[
  [.24,{head:-.07,spine:.06,armUL:.08,armUR:-.11,glow:.24}],
  [.58,{head:-.12,spine:.035,armUL:.13,armUR:-.14,glow:.38}],
  [.9,{head:.02,sy:.96,armUL:-.1,armUR:.1}]
]);
motion('cain:fall',.72,[
  [.22,{y:1.05,armUL:.19,armUR:-.24,spine:.05}],
  [.36,{y:1.16,armUL:.28,armUR:-.26,skirt:-.1,glow:.48}],
  [.55,{y:.06,spine:-.19,armUL:.29,armUR:-.22,sy:.93,glow:.65}],
  [.77,{y:0,spine:-.1,sy:.97}]
]);
ANIM['cain:fall'].dash=true;

register('cain',1.57,.92,{
  kzS1(c){
    const target=T(),p=point(c,.55);
    if(!p||!target)return;
    ghost(at(p,-.21,0,-.05),at(p,.72,-.15,.15),.28,{lean:-.23});
    smoke(at(p,0,-.51,.1),at(p,1.13,-.59,.35),.31);
    stagePlay(c,'cain:slide',target);
  },
  kzS2(c){
    const p=point(c,.53);
    if(!p)return;
    const slot=lineIdx(c), before=new Map();
    aliveAllies().forEach(u=>before.set(lineIdx(u),{u,p:point(u,.53)}));
    stagePlay(c,'cain:substitute');
    smoke(at(p,0,-.3,.21),at(p,0,.1,.25),.5,1.8);
    // allyPick is scoped to skill resolution. Read the resulting swap so the effect follows the actual teammate.
    cue(c,.34,()=>{
      const partner=before.get(lineIdx(c));
      const q=partner?.p;
      ghost(p,p,.42,{lean:0});
      if(!q||partner.u===c||lineIdx(partner.u)!==slot)return;
      const cached=RIG_CACHE.get(artKey(partner.u.id));
      if(cached) cached.then(({texs})=>{
        if(!live()||!actorOf(partner.u))return;
        const tex=texs.full;
        ghost(q,q,.39,{lean:0,tex,aspect:tex.image.width/tex.image.height});
      }).catch(()=>{});
      else ghost(q,q,.39,{lean:0});
      smoke(at(p,0,-.16,.37),at(q,0,.12,.35),.42,1.58);
      smoke(at(q,0,-.16,.12),at(p,0,.12,.1),.42,1.58,1);
      stagePlay(partner.u,'cast');
    });
  },
  kzUlt(c){
    const target=T(),p=point(target,.57);
    if(!p)return;
    stagePlay(c,'cain:eclipse');
    cfSky('#0b0418',2.13,.97);
    const moon=at(p,-1.05,3.1,-4.1);
    sprite(eclipse,moon,3.65,1.04,null,1,-18);
    sprite(veil,moon,3.65,1.04,(k,m)=>{
      m.position.x-=1.68*(1-sat(k/.47));
      m.material.opacity=sat(k*14)*(1-sat((k-.83)/.17));
    },1,-17);
    for(const [i,[x,y,z]] of [[-3.8,0,-.9],[2.9,.75,-.58],[-2.6,1.5,.68],[3.25,-.25,1.05]].entries()){
      cue(c,.38+i*.15,()=>{
        lunge(at(p,x,y,z),at(p,-x*.57,-y*.29,-z*.64),p,i%2?-.48:.52,.31);
      });
    }
    cue(c,1.13,()=>stagePlay(c,'cain:fall',target));
    cue(c,1.51,()=>{
      beam(at(p,.14,3.02,.63),at(p,-.18,-.46,.63),violet,.125,.31);
      cut(at(p,0,.22,.15),-1.22,3.28,.38,true);
      glow(at(p,0,0,.42),violet,2.15,.31);
      hoop(at(p,0,-.56,.2),violet,1.45,.41,true);
      scatter(spark,at(p,0,.08,.54),T3.mobile?5:9,.47,.43,2.6);
    });
  }
},(c,t,opt,hurt,_hand,p)=>{
  switch(opt.label){
    case '刃影':
    case '霧影':
    case '無月斬':
      hurt(); return;
    case '無月之夜':
      cut(p,-.63,1.07,.16); hurt(); return;
  }
  if(opt.skey==='kzUlt'){hurt(); return;}
  if(opt.skey!=='kzS1') return false;
  cut(p,.11,1.85,.27);
  if(opt.label==='吸收影子'){
    smoke(at(p,-1.22,-.29,.42),at(p,0,.06,.56),.28,1.26);
    cue(c,.085,()=>{
      cut(at(p,0,.12,.3),-.27,2.4,.33);
      glow(at(p,0,.07,.46),violet,1.55,.24);
    });
  }
  hurt();
},{
  shadows(c,{blade,mist,finish,target,foes}){
    if(!live())return;
    const p=point(target,.56);
    const targets=foes.map(u=>point(u,.48)).filter(Boolean);
    const spacing=Math.min(.092,.25/Math.max(1,blade-1,mist-1));
    for(let i=0;p&&i<blade;i++)cue(c,.035+i*spacing,()=>{
      const side=i%2?1:-1;
      lunge(at(p,side*(2.3+i*.24),.16+i*.13,-.58+i*.33),
            at(p,-side*1.66,-.1,.71-i*.24),p,side*.42,.24);
    });
    for(let i=0;i<mist;i++)cue(c,.04+i*spacing,()=>{
      const side=i%2?-1:1;
      targets.forEach(q=>smoke(at(q,-side*1.45,-.49,i*.13),at(q,side*1.46,.16,.53),.32,1.82,i%2));
    });
    if(finish&&p)cue(c,.45,()=>{
      cut(p,-.22,4.55,.41,true);
      scatter(spark,at(p,0,0,.64),T3.mobile?4:7,.39,.37,2.3);
    });
  }
});
})();

;
'use strict';
(()=>{
if(typeof THREE==='undefined')return;
const {tau,sat,at,point,team,foes,cue,sprite,mesh,path,hoop,glow,texture,motion,register}=Choreo;
const gold='#ffc16b', ivory='#fff3cc', ice='#93c5ed';

const lantern=texture('agnesLantern',g=>{
  const halo=g.createRadialGradient(0,0,8,0,0,116);
  halo.addColorStop(0,'#fff1b9');halo.addColorStop(.34,'#ffad526e');halo.addColorStop(1,'#ff8a2900');
  g.fillStyle=halo;g.fillRect(-128,-128,256,256);
  const glass=g.createLinearGradient(-47,0,47,0);
  glass.addColorStop(0,'#a04822');glass.addColorStop(.42,'#ffffd4');glass.addColorStop(1,'#c36229');
  g.fillStyle=glass;g.strokeStyle='#ffda87';g.lineWidth=5;
  g.beginPath();g.moveTo(-56,-43);g.lineTo(0,-63);g.lineTo(56,-43);g.lineTo(38,45);g.lineTo(-38,45);g.closePath();g.fill();g.stroke();
  g.strokeStyle='#915220';g.lineWidth=7;
  g.beginPath();g.arc(0,-63,13,Math.PI,0);g.moveTo(-52,-39);g.lineTo(52,-39);g.moveTo(-39,42);g.lineTo(39,42);g.stroke();
  g.fillStyle='#fff9d7';g.beginPath();g.moveTo(-12,25);g.quadraticCurveTo(-18,-5,17,-28);
  g.quadraticCurveTo(21,7,-12,25);g.fill();
});

function plume(key,shade,light){
  return texture(key,g=>{
    const color=g.createLinearGradient(0,-85,0,63);
    color.addColorStop(0,light);color.addColorStop(.62,shade);color.addColorStop(1,'#fffbde');
    g.fillStyle=color;g.shadowColor=shade;g.shadowBlur=13;
    g.beginPath();g.moveTo(-104,49);g.quadraticCurveTo(-70,12,-54,9);
    g.bezierCurveTo(-62,-42,38,-77,105,-58);
    g.bezierCurveTo(84,-10,-4,63,-61,25);g.closePath();g.fill();
    g.shadowBlur=0;g.strokeStyle='#fff8dc';g.lineWidth=3;
    g.beginPath();g.moveTo(-106,52);g.quadraticCurveTo(-15,-8,91,-52);g.stroke();
    g.lineWidth=1.2;
    for(let i=0;i<15;i++){
      const x=-64+i*9,y=22-i*4.5,w=Math.sin(Math.PI*(i+1)/17);
      g.beginPath();g.moveTo(x+12,y);g.lineTo(x-6,y-w*40);g.moveTo(x+12,y);g.lineTo(x+1,y+w*33);g.stroke();
    }
  });
}
const feather=plume('agnesFeather','#ffc063','#fff8db');
const white=plume('agnesWhite','#c0dff7','#fffefa');

const water=texture('agnesWater',g=>{
  const band=g.createLinearGradient(-128,0,128,0);
  band.addColorStop(0,'#8eb5ef00');band.addColorStop(.27,'#93b9ed59');
  band.addColorStop(.5,'#fff3afc0');band.addColorStop(.73,'#f9984d69');band.addColorStop(1,'#ffc87800');
  g.fillStyle=band;g.fillRect(-128,-128,256,256);g.strokeStyle=band;
  for(let i=0;i<22;i++){
    const y=-125+i*12,span=25+i%4*17;
    g.lineWidth=i%4===0?3:1;
    g.beginPath();g.moveTo(-span,y);g.quadraticCurveTo(0,y+16,span,y-2);g.stroke();
  }
});
const hangingLamp=new THREE.SpriteMaterial({map:lantern,transparent:true,depthWrite:false});
const incoming=new WeakSet();

T3.hooks.push(()=>{
  if(T3.mode!=='battle')return;
  T3.actors.forEach(actor=>{
    const unit=actor.unit;
    const active=unit?.isAlly&&unit.alive&&hasBuff(unit,'agLamp')&&!incoming.has(unit);
    if(!actor.agnesLamp&&active){
      const lamp=new THREE.Sprite(hangingLamp);
      lamp.scale.setScalar(.37);lamp.renderOrder=5500;actor.group.add(lamp);actor.agnesLamp=lamp;
    }
    if(actor.agnesLamp){
      actor.agnesLamp.visible=!!active;
      actor.agnesLamp.position.set(.23,(actor.rig?.headY??.85)*.59+.025*Math.sin(T3.t*4),.16);
    }
  });
});

const birdBody=texture('agnesEgretBody',g=>{
  const dye=g.createLinearGradient(0,-56,0,86);
  dye.addColorStop(0,'#fffff5');dye.addColorStop(.36,'#fff0b3');dye.addColorStop(1,'#ff9b5388');
  g.fillStyle=dye;g.shadowColor=gold;g.shadowBlur=17;
  g.beginPath();g.moveTo(-116,75);g.lineTo(-55,36);
  g.bezierCurveTo(-29,-3,12,3,23,-16);g.bezierCurveTo(34,-33,14,-30,23,-45);
  g.quadraticCurveTo(34,-66,57,-49);g.lineTo(115,-43);g.lineTo(59,-36);
  g.quadraticCurveTo(48,-33,49,-18);g.bezierCurveTo(55,20,16,52,-19,56);g.closePath();g.fill();
  g.shadowBlur=0;g.fillStyle='#9b541f';g.beginPath();g.arc(48,-46,3,0,tau);g.fill();
});

function lampSource(c){
  const hand=cfHand(c,'L');
  return hand&&at(hand,0,-.32,.18);
}
function ripples(p,life=.7){
  hoop(p,gold,1.05,life,true);
  hoop(at(p,0,.015,0),ice,1.48,life,true);
}
function floorLight(a,b,width,life){
  const length=Math.hypot(b.x-a.x,b.z-a.z);
  const light=mesh(new THREE.PlaneGeometry(width,Math.max(.4,length)),0xffffff,life,(k,m)=>{
    const extent=.08+.92*sat(k*3);
    m.position.lerpVectors(a,b,extent*.5);m.position.y=.05;
    m.rotation.set(-Math.PI/2,0,Math.atan2(b.x-a.x,b.z-a.z));
    m.scale.set(1,extent,1);
  },5100,.82);
  light.material.map=water;
}

function lakeLanterns(center){
  const count=T3.mobile?104:132, positions=new Float32Array(count*3);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const lights=new THREE.Points(geometry,new THREE.PointsMaterial({
    map:lantern,color:'#ffeecc',size:.74,transparent:true,depthWrite:false,fog:false
  }));
  lights.frustumCulled=false;
  const origins=Array.from({length:count},(_,i)=>({
    x:center.x+((i%22)-10.5)*.72+.12*Math.sin(i*81),
    z:center.z+Math.floor(i/22)*.69-2.9+.22*Math.cos(i*71),
    lift:.22+(i*17%19)*.044,
    delay:(i*13%23)*.013
  }));
  const tick=k=>{
    lights.material.opacity=Math.min(1,k*7,(1-k)*5)*.89;
    origins.forEach(({x,z,lift,delay},i)=>{
      const up=sat((k-delay)*2.6);
      geometry.attributes.position.setXYZ(i,x+.13*up*Math.sin(i+3*k),up*lift-.08,z);
    });
    geometry.attributes.position.needsUpdate=true;
  };
  tick(0);cfFx(lights,2.58,tick,5120);
  for(let i=0;i<8;i++){
    const p=at(center,(i-3.5)*1.34,.03,1.53+.31*Math.sin(i*2.4));
    sprite(lantern,p,.61,2.46,(k,m)=>{
      const rise=sat(k*4-i*.09);
      m.position.y+=rise*(.31+(i%3)*.16);
      m.position.x+=.08*Math.sin(k*tau+i);
    },1,5130);
    const reflection=mesh(new THREE.PlaneGeometry(.65,1.12),gold,2.46,(k,m)=>{
      m.position.copy(p);m.rotation.x=-Math.PI/2;
      m.material.opacity*=sat(k*4-i*.09)*(.72+.22*Math.sin(12*k+i));
    },5125,.59);
    reflection.material.map=water;
  }
}

function lightEgret(origin){
  const life=1.36, bird=new THREE.Group(), wings=[];
  const make=(tex,w,h)=>{
    const material=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,depthWrite:false,fog:false});
    return new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  };
  const body=make(birdBody,5.3,3.2);body.renderOrder=5573;bird.add(body);
  for(const side of [-1,1]){
    const wing=new THREE.Group();wing.position.set(-.32,-.16,side*.12);bird.add(wing);wings.push(wing);
    const shoulder=make(white,1.77,1.41);
    shoulder.rotation.z=1.52;shoulder.position.set(-.19,.15,side*.13);
    shoulder.renderOrder=5572;wing.add(shoulder);
    for(let i=0;i<8;i++){
      const quill=make(i>4?feather:white,2.9-i*.14,1.04-i*.048);
      quill.position.set(-.43-i*.15,.33+i*.137,side*(.22+i*.19));
      quill.rotation.set(side*.17,side*(.24+i*.08),.1+i*.12);
      quill.renderOrder=5570+(side===1?2:0);
      wing.add(quill);
    }
  }
  const tick=k=>{
    bird.position.copy(origin);bird.position.x+=9.5*k;
    bird.position.y+=1.26*Math.sin(k*Math.PI*.8);bird.position.z-=.95*k;
    bird.rotation.set(.09*Math.sin(k*tau),-.3,.17-.24*k);
    bird.scale.setScalar(.22+.69*sat(k*3.3));
    wings.forEach((wing,i)=>{
      const side=i===0?-1:1;
      wing.rotation.x=side*(.34+.61*Math.sin(k*tau*1.8));
      wing.rotation.y=side*.34;
    });
    bird.traverse(o=>{if(o.material)o.material.opacity=Math.min(1,k*8,(1-k)*5);});
  };
  tick(0);cfFx(bird,life,tick,5571);
  for(let i=0;i<14;i++){
    const p=at(origin,i*.58,.68+.79*Math.sin(i*.15),.34);
    const delay=i*.028;
    sprite(i%3===0?feather:white,p,.72,life,(k,m)=>{
      const t=sat((k-delay)*1.45);
      m.visible=k>=delay;m.position.x-=t*.9;m.position.y-=t*1.45;
      m.material.rotation=.4+t*2+i;
    });
  }
}

motion('ag:light',.9,[[.17,{armUL:.12,armLL:-.21,head:.04}],[.38,{armUL:-.12,armLL:.26,glow:.72}],[.72,{armLL:.08}]]);
motion('ag:path',.91,[[.17,{armUL:.13,armLL:-.15,x:-.08}],[.38,{armUL:-.24,armLL:.25,x:.16,glow:.65}],[.7,{skirt:.08}]]);
motion('ag:return',2.6,[[.17,{head:.07,armLL:.14}],[.44,{armUL:-.18,armLL:.28,armUR:.1}],[.63,{y:.16,glow:1,armUL:-.24,skirt:.14}],[.85,{head:-.12,armLL:.15}]]);

register('agnes',1.89,.75,{
  agS1(c){
    stagePlay(c,'ag:light');
    const selected=state.execQueue?.[state.execIdx]?.ally;
    const target=(selected?.alive?selected:null)||egOn()||
      aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
    if(!hasBuff(target,'agLamp')){
      incoming.add(target);
      vfxLater(600,()=>incoming.delete(target));
    }
    cue(c,.21,()=>{
      const start=lampSource(c),end=point(target,.59),foot=point(target,0);
      if(!start||!end||!foot)return;
      end.x+=.43;end.z+=.3;
      glow(start,gold,1.18,.47);
      sprite(lantern,start,.91,.53,(k,m)=>{
        m.position.lerp(end,sat(k*1.48));m.position.y+=.62*Math.sin(Math.PI*sat(k*1.48));
        m.material.rotation=.43*Math.sin(k*tau)*(1-k);
      });
      cue(c,.24,()=>{
        floorLight(at(point(c,0),0,0,.14),foot,1.08,.54);
        ripples(at(foot,0,.06,.23));glow(end,gold,1.3,.48);
      });
    });
  },
  agS2(c){
    stagePlay(c,'ag:path');
    const origin=point(c,0);
    if(!origin)return;
    cue(c,.13,()=>{
      const source=lampSource(c);
      if(source)glow(source,gold,1.56,.55);
      foes(foot=>{
        const start=at(origin,0,.055,.12),end=at(foot,0,.055,.16);
        floorLight(start,end,1.22,.71);
        for(const side of [-1,1]){
          path([at(start,0,.015,side*.17),at(start.clone().lerp(end,.45),0,.06,side*.62),
            at(end,0,.03,side*.27)],side===1?gold:ice,.024,.65,.25);
        }
        cue(c,.15,()=>{
          ripples(end,.59);
          glow(at(end,0,.26,.12),gold,1.68,.43);
        });
      },0);
    });
  },
  agUlt(c){
    stagePlay(c,'ag:return');
    const origin=point(c,0);
    if(!origin)return;
    cfSky('#101d37',2.64,.94);
    lakeLanterns(origin.clone().multiplyScalar(.31));
    ripples(at(origin,0,.045,.16),1.26);
    cue(c,.43,()=>{
      for(let i=0;i<(T3.mobile?32:48);i++){
        const angle=i*2.39996,r=2+(i%7)*.66,delay=(i%9)*.021;
        const p=at(origin,Math.cos(angle)*r,.32+(i%8)*.38,Math.sin(angle)*r*.61);
        sprite(white,p,.47+(i%4)*.11,.94,(k,m)=>{
          const t=sat((k-delay)*1.27),hand=lampSource(c);
          if(hand)m.position.lerp(hand,t*t);
          m.position.y+=Math.sin(t*Math.PI)*.79;
          m.material.rotation=angle+t*2.3;
        });
      }
    });
    cue(c,1.24,()=>{
      const p=lampSource(c)||at(origin,0,1.2,0);
      glow(p,gold,3.48,.61);glow(p,ivory,1.62,.72);
      lightEgret(at(p,-2.3,.4,.46));
      team(foot=>ripples(at(foot,0,.045,.12),1.03),0);
    });
  }
},(c,t,opt,hurt)=>{
  if(opt.skey!=='agS2')return false;
  hurt();
},{
  remnant(ag,eg,targets){
    const start=lampSource(ag),relay=point(eg,.67);
    const ends=targets.map(t=>point(t,.53)).filter(Boolean).sort((a,b)=>a.x-b.x);
    if(!start||!relay||!ends.length)return;
    const far=at(ends[ends.length-1],1.15,.03,.37);
    const near=at(ends[0],0,.02,.32);
    const chain=new THREE.CatmullRomCurve3([start,at(relay,0,.18,.48),near,far]);
    glow(start,gold,1.15,.22);
    for(let i=0;i<4;i++){
      sprite(feather,start,1.76-i*.26,.56-i*.012,(k,m)=>{
        const s=sat(k-i*.038);chain.getPoint(s,m.position);
        const tangent=chain.getTangent(s);
        m.material.rotation=Math.atan2(tangent.y,tangent.x)+.52;
        m.material.opacity*=1-i*.2;
      });
    }
    ends.forEach((p,i)=>cue(ag,.31+i*.1/Math.max(1,ends.length-1),()=>{
      glow(at(p,0,0,.42),gold,1.29,.17);
    }));
  }
});
})();

;
'use strict';
(()=>{
const {tau,at,point,team,foes,cue,sprite,mesh,path,glow,texture,motion,register}=Choreo;
const silk='#98efff', pearl='#fff4c7', gold='#ffca50', night='#452466';

// 每圈絲線在兩條放射線之間微微內凹，破網留出斷口。
function lace(broken=false){
  return texture(broken?'ctTorn':'ctLace',g=>{
    g.strokeStyle=silk;g.shadowColor='#43cfff';g.shadowBlur=5;g.lineWidth=2;
    const xy=(i,r)=>[r*Math.cos(i*tau/12),r*Math.sin(i*tau/12)];
    for(let i=0;i<12;i++){
      g.beginPath();g.moveTo(0,0);g.lineTo(...xy(i,broken&&i%4===0?48:119));
      for(let r=27;r<120;r+=23){
        if(broken&&r>40&&i%4===0)continue;
        g.moveTo(...xy(i,r));g.quadraticCurveTo(...xy(i+.5,r*.78),...xy(i+1,r));
      }
      g.stroke();g.fillStyle=pearl;g.beginPath();g.arc(...xy(i,96),3,0,tau);g.fill();
    }
  });
}
function veil(p,life,broken=false){
  sprite(lace(broken),at(p,0,0,.48),2.3,life,(k,m)=>{
    const r=2.3*(1-(1-k)**6);
    m.scale.set(r,r,1);m.material.rotation=.35*k;
  });
}
function wrap(p,col){
  for(const s of [-1,1]){
    path(Array.from({length:41},(_,i)=>{
      const a=s*tau*i/16;
      return at(p,.78*Math.cos(a),i*.044-.85,.65*Math.sin(a));
    }),col,.023,1.05,.53);
  }
}
motion('ct:weave',.86,[[.23,{sy:.96,head:.08}],[.58,{y:.11,armLR:.07,glow:.7}]]);
motion('ct:bind',.82,[[.25,{x:-.1,head:-.06}],[.52,{x:.2,head:.1,armLL:.045}],[.76,{x:.09}]]);
motion('ct:dream',2.56,[[.15,{sy:.94,head:.09}],[.43,{y:.44,skirt:.1,head:-.08}],[.68,{y:.49,glow:1,armLR:.06}],[.9,{y:.06}]]);
register('cotton',1.7,.86,{
  ctS1(c){
    stagePlay(c,'ct:weave');
    const a=cfHand(c);
    team(p=>{
      path([a,at(a.clone().lerp(p,.5),0,.65,.32),at(p,0,0,.36)],silk,.014,.65);
      cue(c,.19,()=>veil(p,.92));
    });
    for(const s of [-1,1])sprite(T3.glowTex,a,.52,1,(k,m)=>{
      m.material.color.set(gold);m.position.x+=s*.56*Math.sin(2*k);m.position.y+=1.75*k;
    });
  },
  ctS2(c){
    stagePlay(c,'ct:bind');
    const b=point(T());
    if(!b)return;
    cue(c,.16,()=>{
      const a=at(cfHand(c),-.12,.05);
      for(let i=-2;i<=2;i++)path([a,at(a.clone().lerp(b,.35),0,i*.14,.2),
        at(a.clone().lerp(b,.7),0,-i*.09,.24),b],i?silk:pearl,.018,.59,.42);
    });
    cue(c,.4,()=>{wrap(b,silk);veil(b,.88,true);});
  },
  ctUlt(c){
    stagePlay(c,'ct:dream');cfSky('#242151',2.6,.82);
    const base=point(c,0);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      path([base,at(base,2*Math.cos(a),.12,2*Math.sin(a)),
        at(base,7*Math.cos(a+.42),.28,7*Math.sin(a+.42))],i%3?silk:pearl,.013,2.4,.44);
    }
    mesh(new THREE.PlaneGeometry(14,14),'#ffffff',2.48,(k,m)=>{
      m.position.copy(base);m.position.y+=.08;m.rotation.x=-Math.PI/2;
      m.scale.setScalar(Math.min(1,k*2.3));
    }).material.map=lace();
    cue(c,.87,()=>team(p=>{
      glow(at(p,0,-.65),'#665da4',1.65,1.53);
      mesh(new THREE.SphereGeometry(1.16,24,16),silk,1.61,(k,m)=>{
        m.position.copy(p);m.scale.setScalar(1-(1-k)**6);
      },5200,.19);
      veil(p,1.5);
    }));
    cue(c,1.37,()=>foes(p=>{wrap(p,night);glow(p,'#aa70ff',1.6,.74);}));
  }
},(c,t,opt,hurt,a,p)=>{cfBurst(p,silk,10,1.3,.1);hurt();});
})();

;
'use strict';
(()=>{
const {sat,at,point,foes,cue,sprite,hoop,beam,cut,glow,pulse,motion,register}=Choreo;
const {motif}=StageProps;
const gold='#ffce5b',fire='#ff4921';
const blade=motif('crownBlade',
 ['#973011','M-9 -113H9V-68L68 -86L52 -55L17 -45L13 83L0 124L-13 83L-17 -45L-52 -55L-68 -86L-9 -68Z'],
 ['#ffcb54','M-5 -107H5V-63L60 -79L44 -60L12 -49L10 82L0 117L-10 82L-12 -49L-44 -60L-60 -79L-5 -63Z'],
 ['#ffffdd','M-7 -45L2 -43L0 109L-7 80ZM-52 -73L-13 -60L-40 -63ZM52 -73L13 -60L40 -63Z'],
 ['#ab0d25','M0 -74L11 -60L0 -45L-11 -60Z']);
const lancet=motif('lancet',
 ['#8b1a20','M-57 122V-34Q-57 -78 0 -119Q57 -78 57 -34V122Z'],
 ['#ffb738','M-49 121V-34Q-49 -73 0 -111Q49 -73 49 -34V121M0 -110V122M-48 -37L48 25M48 -37L-48 25M-48 25L48 89M48 25L-48 89',4],
 ['#ffef9e','M0 -90L12 -55L35 -49L10 -43L0 -15L-10 -43L-35 -49L-12 -55Z']);
motion('ar:thrust',.69,[[.22,{sy:.96,head:-.09}],[.43,{x:.17,skirt:.12,glow:.66}],[.71,{x:.04}]]);
motion('ar:order',.78,[[.21,{head:.07,skirt:-.13}],[.43,{sy:.92,head:-.12}],[.63,{sy:1.02,glow:.7}]]);
motion('ar:coronation',3.14,[[.15,{head:-.14,sy:.97}],[.33,{head:.08,skirt:-.12,glow:.54}],[.52,{head:.15,skirt:.14,glow:.92}],[.66,{sy:1.04}],[.72,{sy:.9,head:-.14,glow:1}],[.84,{sy:1.012,skirt:-.1}]]);
function plunge(q,size,delay,c){
 cue(c,delay,()=>sprite(blade(),q,size,1.17,(k,m)=>{
  m.position.y+=3.12-3.05*sat(k/.67)**5;
  m.material.rotation=.17*(1-sat(k*2));
 }));
}
register('arthur',2.26,.88,{
 arS1(c){
  stagePlay(c,'ar:thrust');const a=point(c),b=point(T());
  sprite(blade(),a,1.54,.41,(k,m)=>{m.position.lerpVectors(a,b,sat(k*1.37));m.material.rotation=1.57;});
  beam(a,b,gold,.06,.44);
 },
 arS2(c){
  stagePlay(c,'ar:order');foes(p=>{
   sprite(blade(),p,1.33,.61,(k,m)=>{m.position.y+=1.64*(1-sat(k*2)**2);m.material.rotation=-.38;});
  });
 },
 arUlt(c){
  const a=point(c),stack=c.arAutoCast?0:c.sword;
  stagePlay(c,'ar:coronation');cfSky('#300b1c',3.08,.97);cfFocus(a.x*.72,.34,-2.16,1.39);
  for(let i=-3;i<=3;i++){
   const p=at(a,i*1.42,.68-.17*Math.abs(i),-2.08);
   sprite(lancet(),p,4.62,2.45,(k,m)=>{m.position.y-=4*(1-sat(k*4-Math.abs(i)*.16))**2;},.67,32);
  }
  // 主動大招的劍術每五層凝成一柄光劍，超過一圈時以亮度表現。
  const n=Math.min(10,Math.floor(stack/5));
  for(let i=0;i<n;i++){
   const r=(i-(n-1)*.5)*.29;
   const q=at(a,Math.sin(r)*1.83,Math.cos(r)*1.67);
   sprite(blade(),q,1.16,1.56,(k,m)=>{m.material.rotation=-r;m.position.y+=.23*Math.sin(k*4);});
  }
  glow(at(a,0,.12),gold,1.48+Math.min(stack,80)*.034,1.64);
  cue(c,1.27,()=>{cfFocus(1.24,.35,-1.35,1.67);foes(q=>{
   hoop(at(q,0,-.8),fire,.93,1.54,true);
   plunge(q,3.96,.2,c);
   cue(c,.83,()=>beam(at(q,0,4),at(q,0,-1),'#fff8ae',.23,.58));
  });});
 }
},(c,t,o,h,a,p)=>{
 if(o.ult){
  if(cfOnce('royalImpact',200/timeScale()))threeShake(.53);
  for(let i=-2;i<=2;i++)beam(at(p,0,-.79),at(p,i*.69,1.2-.47*Math.abs(i)),i%2?fire:gold,.074,.63);
  cut(p,gold,1.57,1.91,.5);pulse(p,fire,h,1.58);
 }else{cut(p,gold,o.skey==='arS1'?.06:-.96);pulse(p,fire,h,.86);}
});
})();

;
'use strict';
(()=>{
const key='arthur_camelot',base=CHARFX.arthur;
const wearing=()=>skinOf('arthur')===key;
const {point,at,cue,sat,hoop,cut,motion,beam}=Choreo;
const gold='#ffce80',red='#e34b3a',light='#fff4cc';
const smooth=x=>{x=sat(x);return x*x*(3-2*x);};
const long={duration:4.12,hit:3.26,cuts:[
 {t:1.85,a:-.52,from:.62,to:-1.91,r:1.43},
 {t:2.25,a:.52,from:-2.0,to:.8,r:1.51},
 {t:2.67,a:-.17,from:.92,to:-1.68,r:1.63},
 {t:3.26,a:-.67,from:-.33,to:-2.39,r:2.7}
]};
const short={duration:1.14,hit:.74,cuts:[
 {t:.27,a:-.51,from:.59,to:-1.8,r:1.21},
 {t:.49,a:.47,from:-1.88,to:.76,r:1.31},
 {t:.74,a:-.43,from:.98,to:-2.23,r:1.96}
]};
function comboMotion(name,sequence){
 const full=sequence===long;
 const frames=full?[
  [.31,{x:-.08,y:-.039,head:-.14,spine:-.09,armLL:.32,legLL:.14}],
  [1.18,{x:-.03,y:.04,head:.12,armUL:.2,armLL:.68,handL:.24,skirt:-.09}]
 ]:[];
 sequence.cuts.forEach((strike,i)=>{
  const dir=i===1?-1:1,fin=i===sequence.cuts.length-1;
  const push=full?.09*(i+1):.055*(i+1);
  frames.push(
   [strike.t-(fin&&full?.25:full?.17:.102),{
    x:push-.12,y:-.045,spine:-.14*dir,head:-.08*dir,armUL:.22*dir,
    armLL:.46*dir,handL:.24*dir,legLL:.2,legUR:-.12,skirt:.105*dir
   }],
   [strike.t,{
    x:push+.07,y:fin?-.025:.016,spine:.115*dir,head:.054*dir,armUL:-.24*dir,
    armLL:-.51*dir,handL:-.27*dir,legUL:.16,legUR:-.17,skirt:-.19*dir,glow:fin?1:.59
   }],
   [strike.t+(full?.09:.045),{
    x:push+.045,spine:.07*dir,armLL:-.31*dir,handL:-.14*dir,
    legUL:.12,legUR:-.11,skirt:-.23*dir,glow:fin?.56:.28
   }]
  );
 });
 frames.push([sequence.duration-.12,{x:.028,armLL:.12,skirt:.065}]);
 motion(name,sequence.duration,frames.map(([time,pose])=>[time/sequence.duration,pose]));
}
comboMotion('camelot:draw',long);
comboMotion('camelot:quick',short);
motion('camelot:lunge',.72,[[.28,{x:-.05,armLL:.34}],[.54,{x:.16,armLL:-.27,spine:.08,skirt:-.14}],[.79,{x:.07,armLL:-.13}]]);
motion('camelot:guard',.83,[[.25,{armUL:.19,armLL:.41,head:-.08}],[.56,{armLL:-.32,legLL:.13,skirt:-.15,glow:.5}],[.78,{armLL:-.12}]]);
let bridge,excalibur,loading=false;
const rest=2.96;   // 平時的角度：劍尖朝下，和立繪一致
function loadBridge(){
 if(loading)return;
 loading=true;
 const source=document.createElement('script');
 source.src='assets/bg/arthur-camelot.js';
 source.onload=()=>rigImg(CAMELOT_BRIDGE).then(img=>bridge=rigTex(img)).catch(()=>{});
 document.head.append(source);
 const blade=document.createElement('script');
 blade.src='assets/bg/arthur-sword.js';
 blade.onload=()=>rigImg(CAMELOT_SWORD).then(img=>excalibur=rigTex(img)).catch(()=>{});
 document.head.append(blade);
}
T3.hooks.push(()=>{if(wearing())loadBridge();});
// 劍用 GPT 畫的聖劍（assets/bg/arthur-sword.js），原點在握把，劍尖朝 +y；單位與立繪相同（1536px＝1）
function sword(){
 const u=1/1536,geo=new THREE.PlaneGeometry(210*u,925*u);
 geo.rotateZ(Math.PI);geo.translate(5*u,317.5*u,0);
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:excalibur,transparent:true,side:THREE.DoubleSide,depthWrite:false,depthTest:false}));
 m.frustumCulled=false;m.renderOrder=3430;
 const g=new THREE.Group();g.add(m);
 return g;
}
function bridgeView(life){
 const mat=new THREE.ShaderMaterial({
  depthWrite:false,depthTest:false,transparent:true,
  uniforms:{art:{value:bridge},amount:{value:0},t:{value:0},aspect:{value:T3.cam.aspect}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D art;uniform float amount,t,aspect;
  void main(){
   vec2 p=v-.5;float zoom=1.06+.13*smoothstep(.6,2.7,t);
   vec2 uv=.5+p/zoom*vec2(min(1.,aspect/1.55),1.)+vec2(.027*sin(t*.75),0.);
   vec3 c=texture2D(art,uv).rgb;
   float morning=smoothstep(3.05,3.49,t),fog=.49+.18*sin(12.*uv.x+5.*uv.y+t*.7);
   c=mix(c,c*vec3(1.28,1.06,.83)+vec3(.11,.063,.01),morning);
   c=mix(c,vec3(.43,.48,.61),fog*.25*(1.-smoothstep(.3,.6,v.y)));
   gl_FragColor=vec4(c,amount*smoothstep(.03,.44,v.y));
  }`
 });
 const surface=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 surface.frustumCulled=false;
 cfFx(surface,life,k=>{
  const t=k*life;
  mat.uniforms.art.value=bridge;
  mat.uniforms.aspect.value=T3.cam.aspect;
  mat.uniforms.t.value=t;
  mat.uniforms.amount.value=bridge?smooth((t-.42)/.68)*(1-smooth((t-3.56)/.56)):0;
 },11);
}
function retainSword(a){
 if(!excalibur)return loadBridge();
 if(!a.camelotSword){
  a.camelotSword=sword();a.group.add(a.camelotSword);
 }
 const grip=cfHand(a.unit,'L'),s=a.camelotSword,b=a.rig.bones,act=a.anim.act;
 if(!grip)return;
 const t=act?.t||0,kind=act?.kind;
 const full=kind==='camelot:draw',quick=kind==='camelot:quick';
 const sequence=full?long:quick?short:null;
 let angle=rest,pitch=0,yaw=0;
 if(sequence){
  const cuts=sequence.cuts;
  let elapsed=full?.36:0,from=angle;
  for(const strike of cuts){
   const wind=strike.t-(full?.158:.103);
   if(t<=strike.t){
    const phase=smooth((t-wind)/(strike.t-wind));
    angle=t<wind?from+(strike.from-from)*smooth((t-elapsed)/Math.max(.03,wind-elapsed)):strike.from+(strike.to-strike.from)*phase;
    pitch+=Math.sin(phase*Math.PI)*.57;
    yaw+=strike.a*phase;
    break;
   }
   angle=from=strike.to;elapsed=strike.t;
  }
  if(t>sequence.hit){
   const back=smooth((t-sequence.hit)/(sequence.duration-sequence.hit));
   angle+=(rest-angle)*back;
  }
 }
 s.visible=!a.anim.dead;
 s.position.copy(a.group.worldToLocal(grip));
 s.rotation.set(pitch,yaw,angle);
 if(kind==='camelot:lunge')s.rotation.z=rest-4.52*Math.sin(Math.PI*sat(t/.72));
 if(kind==='camelot:guard')s.rotation.z=rest-3.78*Math.sin(Math.PI*sat(t/.83));
 if(!act)b.head.rotation.z+=.02*Math.sin(a.anim.t*1.2);
}
function spirits(c,p){
 const paper=cfTex('camelotRetinue',192,256,g=>{
  g.translate(96,128);
  g.fillStyle='#1b2039';g.strokeStyle='#ffcc84';g.lineWidth=3;
  const body=new Path2D('M-24 -68L-18 -102L7 -115L24 -91L25 -59L51 -42L48 -16L32 71L34 114L12 118L0 59L-10 116L-33 116L-29 63L-46 -17L-47 -39Z');
  g.fill(body);g.stroke(body);
  g.fillStyle='#331d31';g.fill(new Path2D('M12 -38L48 -32L57 34L31 73L9 27Z'));
  g.stroke(new Path2D('M16 -34L46 -28L52 33L31 66L15 26ZM33 -16L39 36M23 10L44 5M-15 -80H11'));
  g.stroke(new Path2D('M-72 65L-60 -106L-53 -120L-47 -103L-62 67'));
 });
 for(let i=0;i<11;i++){
  const left=i<5?-1:1,row=i%5;
  const q=at(p,1.5+row*1.41,.81,-2.0-left*1.03-row*.22);
  Choreo.sprite(paper,q,1.7,3.26,(k,s)=>{
   const t=k*3.26,enter=smooth((t-.78-row*.074)/.57),exit=smooth((t-2.71)/.52);
   s.position.x+=1.48*enter+.52*exit;
   s.position.y+=Math.sin(t*12-row)*.047*enter;
   s.material.opacity=.74*enter*(1-exit);
  },.7,65);
 }
}
function impact(c,t,hurt,p){
 hurt();cut(p,gold,-.28,1.77,.38);hoop(at(p,0,-.73),red,1.42,.45,true);cfBurst(at(p,0,-.2),gold,13,2.8,.078);
 return true;
}
// Each cut carries a curved edge from the sword hand into the enemy formation.
function sweep(c,center,strike,fin,auto){
 const start=cfHand(c,'L');
 if(!start)return;
 const end=at(center,auto?.25:.59,strike.a>0?.94:.63,.55);
 const travel=new THREE.Vector3().subVectors(end,start);
 const horizontal=new THREE.Vector3(1,strike.a,.12).normalize();
 const normal=new THREE.Vector3(-horizontal.y,horizontal.x,0);
 const segments=32,geo=new THREE.PlaneGeometry(1,1,segments,2);
 const attrs=geo.attributes.position,colors=[];
 for(let row=0;row<3;row++)for(let i=0;i<=segments;i++){
  colors.push(...(row===1?[1,.88,.58]:[.99,fin?.39:.24,.07]));
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,
  blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false});
 const ribbon=new THREE.Mesh(geo,mat);
 ribbon.frustumCulled=false;
 const position=new THREE.Vector3();
 cfFx(ribbon,fin?.43:.28,k=>{
  const reach=1-(1-k)**3,tail=smooth((k-.1)/.9)*.83;
  for(let i=0;i<=segments;i++){
   const u=i/segments,q=tail+u*(reach-tail),bend=Math.sin(Math.PI*q);
   position.copy(start).addScaledVector(travel,q).addScaledVector(normal,bend*(strike.a>0?-.75:.7)*strike.r);
   for(let j=0;j<3;j++){
    const offset=(j-1)*Math.sin(Math.PI*u)*(fin?.33:.19)*(1-.65*k);
    attrs.setXYZ(j*(segments+1)+i,position.x+normal.x*offset,position.y+normal.y*offset,position.z);
   }
  }
  attrs.needsUpdate=true;mat.opacity=sat(k*14)*(1-k)**1.5;
 },3440);
 sfx('camelotClash');threeShake(fin?(auto?.17:.42):.08);
 if(!fin)return;
 beam(at(start,0,-.19),end,light,auto?.07:.11,.21);
 for(let i=0;i<(auto?2:6);i++)cue(c,.028*i,()=>{
  const p=start.clone().lerp(end,(i+1)/(auto?2:6));
  hoop(at(p,0,-.52),gold,auto?.92:1.34,.4,true);
  cfFlash(p,gold,auto?.79:1.21,.22);
 });
}
function ultimate(c){
 const auto=c.arAutoCast,scene=auto?short:long,actor=actorOf(c),p=point(c,0);
 if(!actor||!p)return;
 stagePlay(c,auto?'camelot:quick':'camelot:draw');
 const enemies=E().map(e=>point(e,0)).filter(Boolean);
 const center=enemies.length?enemies.reduce((s,v)=>s.add(v),new THREE.Vector3()).divideScalar(enemies.length):at(p,4);
 if(!auto){
  loadBridge();bridgeView(scene.duration);spirits(c,p);
  const grip=cfHand(c,'L');
  const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.61,0),new THREE.MeshPhongMaterial({
   color:'#586070',emissive:'#393440',transparent:true,depthWrite:false
  }));
  stone.position.set(grip.x,.23,grip.z-.04);
  stone.rotation.set(.24,.49,-.11);stone.scale.set(1.02,.61,.82);
  cfFx(stone,1.72,k=>{
   stone.material.opacity=smooth(k/.17)*(1-smooth((k-.63)/.37));
   stone.position.y=.22-.38*smooth((k-.69)/.31);
  },155);
  cue(c,1.11,()=>sfx('camelotBell'));
  cue(c,.18,()=>sfx('camelotBell'));
  cue(c,.61,()=>{
   sfx('boilerLatch');
   cfBurst(at(cfHand(c,'L'),0,-.23),gold,19,1.91,.088);
   hoop(p,gold,1.36,.69,true);
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced)cfFx(new THREE.Group(),scene.duration,k=>{
   if(actorOf(c)!==actor||T3.mode!=='battle')return;
   const t=k*scene.duration,track=smooth((t-1.3)/1.36),swing=smooth((t-1.68)/1.54);
   const cam=T3.cam,q=at(p,-.07,1.25).lerp(at(center,-1.1,1.14),.49*track+.29*swing);
   const eye=at(q,-.86+1.21*track, .08+1.06*track,3.7+2.89*track+.72*swing+Math.max(0,1.4-cam.aspect)*3);
   const w=smooth(t/.49)*(1-smooth((t-3.4)/.68));
   cam.position.lerp(eye,w);cam.lookAt(T3.camLook.clone().lerp(q,w));cam.rotateZ((.045-.09*swing)*w);cam.updateMatrixWorld();
  });
 }
 scene.cuts.forEach((strike,i)=>cue(c,strike.t,()=>sweep(c,center,strike,i===scene.cuts.length-1,auto)));
 if(!auto)cue(c,3.83,()=>sfx('boilerLatch'));
}
CHARFX.arthur={
 ...base,
 windup(c){return wearing()&&vfxOn()?1000*(c.arAutoCast?short:long).hit:base.ultWait;},
 get ultRecovery(){return wearing()&&vfxOn()?(actorOf(findAlly('arthur'))?.anim?.act?.kind==='camelot:draw'?860:400):base.ultRecovery;},
 frame(a){if(a.rk===key)retainSword(a);},
 cast:{
  ...base.cast,arUlt:c=>wearing()?ultimate(c):base.cast.arUlt(c),
  arS1(c){if(!wearing())return base.cast.arS1(c);stagePlay(c,'camelot:lunge');},
  arS2(c){if(!wearing())return base.cast.arS2(c);stagePlay(c,'camelot:guard');}
 },
 hit(c,t,opt,hurt){const p=point(t);if(!wearing()||!p)return base.hit(c,t,opt,hurt);
  if(opt.ult)return impact(c,t,hurt,p);
  hurt();cut(p,opt.skey==='arS1'?light:red,opt.skey==='arS1'?.17:-.72,1.36,.31);
  if(opt.skey==='arS2')hoop(at(p,0,-.66),gold,.87,.39,true);
  return true;}
};
})();


;
'use strict';
(()=>{
const {tau,sat,at,point,cue,sprite,mesh,path,hoop,glow,texture,motion,register}=Choreo;
const IRON='#414d58', CYAN='#4cdef5', BRIGHT='#d2fbff', GOLD='#ffc86a';
const LAND=1.48, RECOVERY=.65;

motion('rk:needles',.84,[
  [.23,{head:.06,armUL:.11,armLL:.21,handL:.16,spine:.045}],
  [.48,{x:-.029,armLL:.30,handL:.21,skirt:.08,glow:.42}],
  [.59,{x:.057,spine:-.075,armUL:-.14,armLL:-.19,handL:-.24,glow:.72}],
  [.76,{x:.026,armLL:-.085,skirt:-.09}]
]);
motion('rk:charge',.98,[
  [.17,{head:-.07,armUR:-.095,armLR:-.16,armLL:.15}],
  [.42,{y:.045,spine:.045,armLL:.27,handL:.13,glow:.53}],
  [.67,{y:.065,head:.07,armLL:.19,skirt:.10,glow:.81}],
  [.84,{armLL:.08,handL:-.08,skirt:-.06}]
]);
motion('rk:collapse',LAND+RECOVERY,[
  [.12,{x:-.05,armUL:.15,armLL:.25,handL:.18,head:.06}],
  [.30,{y:.09,armUL:.19,armLL:.36,handL:.27,skirt:.13,glow:.55}],
  [.48,{y:.12,armUL:.21,armLL:.31,handL:.12,head:.11,glow:.82}],
  [.60,{x:.055,y:.04,armUL:-.09,armLL:-.17,handL:-.14,spine:-.09}],
  [LAND/(LAND+RECOVERY),{x:.10,y:-.08,armUL:-.25,armLL:-.29,handL:-.21,spine:-.14,skirt:-.16,glow:1}],
  [.84,{x:.048,y:-.034,armLL:-.11,head:-.04,skirt:.07}]
]);

motion('rk:pluck',.30,[
  [.24,{armLL:.13,handL:.19,head:.035}],
  [.50,{armLL:-.10,handL:-.23,x:.018,glow:.28}],
  [.77,{handL:-.08}]
]);
motion('rk:sweep',.30,[
  [.23,{spine:.06,armUL:.12,armLL:.12,skirt:.06}],
  [.51,{spine:-.08,armUL:-.13,armLL:-.08,handL:-.14,x:.039,skirt:-.08}],
  [.78,{armUL:-.04,spine:-.024}]
]);
motion('rk:drop',.30,[
  [.24,{y:.026,armUL:.12,armLL:.19,head:.04}],
  [.53,{y:-.027,armUL:-.075,armLL:-.16,handL:-.16,head:-.075,glow:.25}],
  [.78,{armLL:-.05}]
]);
motion('rk:grip',.80,[
  [.18,{x:-.035,armLL:.24,handL:.18,spine:.041,glow:.42}],
  [.42,{x:.049,y:-.035,armUL:-.11,armLL:-.23,handL:-.23,spine:-.09,glow:.83}],
  [.66,{armLL:-.13,handL:-.12,skirt:-.09}],
  [.83,{head:.045,skirt:.04}]
]);

function smooth(from,to,value){
  const k=sat((value-from)/(to-from));
  return k*k*(3-2*k);
}

const flux=()=>texture('raykonFlux',g=>{
  const lobes=new Path2D();
  for(const side of [-1,1]){
    for(const width of [68,120,160]){
      lobes.moveTo(side*9,0);
      lobes.bezierCurveTo(side*width,-width*.94,side*width,width*.94,side*9,0);
    }
  }
  g.strokeStyle='#163f51'; g.lineWidth=6; g.stroke(lobes);
  g.strokeStyle=CYAN; g.lineWidth=2.5; g.stroke(lobes);
  g.setLineDash([3,11]); g.strokeStyle=BRIGHT; g.lineWidth=3.4; g.stroke(lobes);
  g.setLineDash([]);
  g.fillStyle=GOLD; g.fillRect(-4,-4,8,8);
});

const cell=()=>cfTex('raykonCell',128,196,g=>{
  g.translate(64,98);
  const glass=new Path2D('M-22 -64H22Q43 -64 43 -43V63Q43 84 22 84H-22Q-43 84 -43 63V-43Q-43 -64 -22 -64Z');
  const tint=g.createLinearGradient(-43,0,43,0);
  tint.addColorStop(0,'#244957'); tint.addColorStop(.45,'#7de8ff'); tint.addColorStop(1,'#2b5b70');
  g.fillStyle=tint; g.fill(glass);
  g.strokeStyle='#313a47'; g.lineWidth=7; g.stroke(glass);
  const caps=new Path2D('M-26 -90H26V-63H-26ZM-42 62H42V83H-42Z');
  g.fillStyle=IRON; g.fill(caps);
  g.strokeStyle=GOLD; g.lineWidth=3; g.stroke(caps);
  g.fillStyle=BRIGHT; g.fill(new Path2D('M9 -49L-22 12H-2L-13 51L25 -10H4Z'));
  g.strokeStyle='#d2fbffb3'; g.stroke(new Path2D('M-31 -40V42'));
});

const filing=()=>texture('raykonFiling',g=>{
  g.fillStyle='#26333d'; g.fill(new Path2D('M-105 49L-61 -66L100 -53L44 67Z'));
  g.fillStyle='#596e7c'; g.fill(new Path2D('M-92 46L-55 -57L89 -45L38 58Z'));
  g.fillStyle='#a8bbc7'; g.fill(new Path2D('M-55 -57L89 -45L53 -9L-73 3Z'));
});

const spark=()=>texture('raykonSpark',g=>{
  g.fillStyle='#865226'; g.fill(new Path2D('M-18 -86L32 -24L17 77L-34 28Z'));
  g.fillStyle=GOLD; g.fill(new Path2D('M-16 -75L24 -22L14 62L-25 26Z'));
  g.fillStyle='#fff4cd'; g.fill(new Path2D('M-16 -75L24 -22L-7 -12Z'));
});

function field(p,size,life){
  sprite(flux(),p,size,life,(k,m)=>{
    m.scale.setScalar(size*(.44+.56*smooth(0,.36,k)));
    m.material.rotation=k*1.92;
    m.material.opacity*=.82;
  });
}

function sparks(p,count,size,life,spread,tex){
  for(let i=0;i<count;i++){
    const angle=tau*i/count;
    const speed=spread*(.65+.35*Math.random());
    sprite(tex,p,size*(.66+.34*Math.random()),life,(k,m)=>{
      m.position.x+=Math.cos(angle)*speed*k;
      m.position.y+=(.30+Math.sin(angle)*speed)*k-.66*k*k;
      m.position.z+=.20+Math.sin(angle)*k*.26;
      m.material.rotation=angle+k*(i%2?4:-4);
    });
  }
}

function bolt(a,b,bend,width,life,color=CYAN){
  const points=Array.from({length:7},(_,i)=>{
    const k=i/6, p=a.clone().lerp(b,k);
    p.y+=Math.sin(k*Math.PI)*bend*(i%2?.98:.37);
    p.z+=Math.sin(k*Math.PI)*.20;
    return p;
  });
  path(points,color,width,life,.43,5300);
}

function metal(geo,color,life,step){
  const normals=geo.attributes.normal, colors=[];
  for(let i=0;i<normals.count;i++){
    const light=sat(.58-.23*normals.getX(i)+.26*normals.getZ(i)+.22*normals.getY(i));
    colors.push(light*.89,light*.97,light);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const piece=mesh(geo,color,life,step);
  piece.material.vertexColors=true;
  return piece;
}

function needle(a,b,life,hover=0,phase=0,scale=1){
  const dir=b.clone().sub(a);
  const aim=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  metal(new THREE.OctahedronGeometry(1).scale(.09,.30,.075),'#9faebc',life,(k,m)=>{
    const flight=sat((k-hover)/(1-hover));
    m.position.lerpVectors(a,b,flight*flight);
    m.position.y+=Math.sin(k*tau+phase)*.08*(1-flight);
    m.quaternion.copy(aim);
    m.rotateY(phase+k*6);
    m.scale.setScalar(scale);
    m.material.opacity=smooth(0,.13,k);
  });
}

function strike(p,kind){
  if(kind==='chip'){
    cfFlash(p,CYAN,.52,.10);
    sparks(p,3,.13,.15,.48,filing());
    return;
  }
  const slam=kind==='ult', burst=kind==='burst';
  const big=slam||burst;
  cfFlash(p,BRIGHT,slam?2.6:burst?1.85:1.18,big?.25:.17);
  field(p,slam?3.35:burst?2.35:1.25,big?.46:.25);
  sparks(p,slam?18:burst?8:5,big?.22:.14,big?.46:.29,big?1.75:.88,filing());
  sparks(p,slam?13:burst?6:4,big?.17:.12,big?.34:.23,big?1.45:.74,spark());
}

function charge(c){
  stagePlay(c,'rk:charge');
  cue(c,.10,()=>{
    const hand=cfHand(c);
    if(!hand)return;
    const p=at(hand,0,.35,.27);
    sprite(cell(),p,1.23,.88,(k,m)=>{
      m.position.y+=.44*Math.sin(k*Math.PI);
      m.material.rotation=Math.sin(k*tau)*.16;
    },.65,5530);
    field(at(p,0,.23,-.06),2.3,.88);
    for(let i=0;i<3;i++)cue(c,.12+i*.17,()=>{
      const q=at(p,0,.16+i*.1,.10);
      bolt(at(q,-.30,-.20),at(q,.30,.27),i%2?-.20:.20,.018,.25);
      sparks(q,5,.12,.29,.75,spark());
    });
    cue(c,.62,()=>{
      const palm=cfHand(c);
      if(!palm)return;
      bolt(at(p,0,.27),palm,-.16,.024,.24,BRIGHT);
      glow(palm,CYAN,.90,.26);
    });
  });
}

function gather(c){
  stagePlay(c,'rk:collapse');
  const a=cfHand(c), b=point(T(),.53);
  if(!a||!b)return;
  const impact=at(b,0,0,.23);
  const center=at(impact,0,2,-.10);
  const dir=Math.sign(b.x-a.x)||1;
  cfSky('#162936',LAND+.55,.74);
  cfFocus(a.x+(b.x-a.x)*.65,.65,-.77,LAND);
  bolt(a,center,.46,.032,.74);
  field(center,4,1.26);

  const slab=new THREE.Shape();
  slab.moveTo(-.34,-.13);
  slab.lineTo(.24,-.19);
  slab.lineTo(.36,.06);
  slab.lineTo(.08,.25);
  slab.lineTo(-.27,.18);
  slab.closePath();
  const up=new THREE.Vector3(0,1,0);
  for(let i=0;i<22;i++){
    const angle=i*2.39996;
    const y=(i+.5)/11-1, ring=Math.sqrt(1-y*y);
    const edge=new THREE.Vector3(Math.cos(angle)*ring,y,Math.sin(angle)*ring);
    const from=at(center,edge.x*4.8,edge.y*3.05,edge.z*2.7);
    if(i%4===0)from.x=a.x-dir*(.4+i*.07);
    const start=.06+i%6*.037;
    const geo=new THREE.ExtrudeGeometry(slab,{depth:.09,bevelSize:.022,bevelThickness:.02,bevelSegments:1});
    const color=i%7===0?'#8b6742':['#596975','#70828e','#8497a2','#61717d'][i%4];
    const spin=new THREE.Vector3();
    const form=new THREE.Vector3();
    metal(geo,color,LAND,(k,m)=>{
      const sec=k*LAND, pull=smooth(start,.85,sec), fall=sat((sec-1.02)/(LAND-1.02))**2;
      spin.copy(edge).applyAxisAngle(up,k*2.8).multiplyScalar(.78-.27*fall);
      form.lerpVectors(center,impact,fall).add(spin);
      m.position.lerpVectors(from,form,pull);
      m.rotation.set(angle+k*9*(1-pull),angle*.4+k*3,angle-pull*1.8);
      m.scale.setScalar(.62+i%4*.22);
      m.material.opacity=smooth(start,start+.12,sec);
    });
  }
  metal(new THREE.IcosahedronGeometry(.59,1),'#677986',LAND,(k,m)=>{
    const sec=k*LAND, form=smooth(.58,.93,sec), fall=sat((sec-1.02)/(LAND-1.02))**2;
    m.position.lerpVectors(center,impact,fall);
    m.rotation.y=k*2.8;
    m.scale.setScalar(form*(1-.17*fall));
    m.material.opacity=form;
  });
  cue(c,.94,()=>{
    cfFlash(center,BRIGHT,1.82,.25);
    field(center,2.1,.23);
  });
}

function raykonChase(opt){
  return opt.chase&&(opt.label==='碎鐵'||opt.label==='磁爆');
}

register('raykon',LAND,RECOVERY,{
  rkS1(c){
    stagePlay(c,'rk:needles');
    const p=point(c,.64);
    if(p)field(at(p,0,0,.3),1.96,.68);
  },
  rkS2:charge,
  rkUlt:gather
},(c,t,opt,hurt,a,b)=>{
  const p=at(b,0,0,.32);
  if(raykonChase(opt)){
    if(opt.label==='碎鐵'){
      const from=at(a,0,0,.12);
      needle(from,p,.13,.12,0,.72);
      bolt(from,p,.24,.013,.16);
      cue(c,.13,()=>{strike(p,'chip');hurt();});
    }else{
      if(cfOnce('raykonGrip_'+uidOf(c),140/timeScale())){
        field(at(a,0,0,.25),1.55,.30);
        glow(a,CYAN,.82,.22);
      }
      cue(c,.13,()=>{
        const hand=cfHand(c)||a;
        for(let i=-1;i<=1;i++)needle(at(hand,0,i*.18,.20),p,.22,.08,i,1.05);
        bolt(hand,p,.54,.029,.32);
        bolt(at(hand,0,.13,.10),p,-.38,.016,.28,BRIGHT);
      });
      cue(c,.35,()=>{strike(p,'burst');hurt();});
    }
  }else if(opt.skey==='rkS1'){
    for(let i=0;i<5;i++){
      const angle=tau*i/5;
      needle(at(a,.34*Math.cos(angle),.38*Math.sin(angle),.28),p,.4,.41,angle);
    }
    cue(c,.16,()=>{
      field(at(a,0,0,.27),1.06,.27);
      bolt(a,p,.28,.015,.30);
    });
    cue(c,.40,()=>{strike(p,'needle');hurt();});
  }else if(opt.skey==='rkUlt'){
    strike(p,'ult');
    const floor=point(t,0);
    if(floor){
      hoop(at(floor,0,.05,.15),CYAN,3.1,.65,true);
      for(let i=-1;i<=1;i++)bolt(p,at(floor,i*1.63,.08,.70-Math.abs(i)*.25),.23,.024,.38,i?CYAN:BRIGHT);
    }
    threeShake(.60);
    hurt();
  }else return false;
},{extraHit:raykonChase});
})();

;
'use strict';
// 技能新敘述（使用者逐位重寫的版本），由 Godot 版 data/heroes 匯出：g 定位、p 天賦、s 技能、t 名詞、c 晶化、h 塑造／流變
// 要改文字直接改這裡；怎麼套進遊戲在 js/ui/terms22.js
const TEXT22={
 agnes:{"g":"餘暉/輔助/增益","p":[["長明燈","餘暉溢出上限的部分，以及每次打出餘暉的 20%，會存成燈油，最多 30 點。\n每回合開始倒回最多 10 點餘暉，並染成上回合最多的屬性。"],["引羽","我方餘暉疊到 20／30／40 點時，我方全體攻擊力增加 20／30／45%，持續到回合結束。\n照鷺鷥每打出 4 道光羽，追加一道殘羽。"]],"s":{"agS1":"注入 6 點餘暉。\n指定一名隊友持燈，持續兩回合，沒有指定時給照鷺鷥。\n照鷺鷥在場時，每回合第一次施放不消耗點數。","agS2":"造成全範圍基礎攻擊力 ×150% 魔法傷害。\n兩回合內，餘暉與光羽對敵人的穿透增加 30%、爆擊傷害增加 40%。","agUlt":"注入 8 點餘暉。\n持續兩回合：餘暉上限增加 10 點，光羽上限多一道，共鳴只需 3 點同屬性，共鳴加成由 30% 提高到 50%。"},"t":{"光羽":"照鷺鷥在場時，每 10 點餘暉聚成一道，造成全範圍物理傷害。","共鳴":"一道光羽中有 5 點以上同屬性時觸發，該光羽傷害提升。","持燈":"攻擊時染色由 1 點變成 3 點，每放一次技能再注入 2 點餘暉。","殘羽":"造成全範圍基礎攻擊力 ×425% 物理傷害，算照鷺鷥的傷害。","燈油":"存起來的餘暉，每回合開始倒回最多 10 點。","餘暉":"我方共用，上限 10 點。我方回合結束時，每 1 點打出一次我方平均攻擊力 ×95% 的傷害。"}},
 arthur:{"g":"大招/輸出","p":[["遇見","每回合開始立即獲得 2 層遇見。遇見滿 2 層時立刻消耗，免費釋放一次大招。\n每釋放一次大招，自身獲得 1 層戰術，最多 30 層。"],["騎士技巧","敵人血量低於 70／50／30% 時，立刻釋放一次大招，每名敵人每個門檻一次。\n成功擊殺敵人時，自身獲得 1 層榮耀，最多 5 層。"]],"s":{"arS1":"造成單體基礎攻擊力 ×235% 物理傷害，本次傷害享有大招增益。\n自身獲得 1 點大招點和 5 層劍術。","arS2":"造成全範圍基礎攻擊力 ×195% 物理傷害，本次傷害享有大招增益。\n自身獲得 1 層遇見和 5 層劍術。","arUlt":"造成全範圍基礎攻擊力 ×600% 物理傷害。\n只有一名敵人時倍率增加 120%；兩名以上時，每名敵人使倍率增加 80%。\n主動釋放時消耗全部劍術。大招擊殺敵人時獲得 1 層遇見。"},"t":{"劍術":"可以疊加。主動釋放大招時全部消耗，每層使大招倍率增加 100%；免費的大招不消耗也不享有。","戰術":"每層大招傷害提升 3%。","榮耀":"每層物理傷害提升 10%。","遇見":"滿 2 層時立刻消耗，免費釋放一次大招。"}},
 baimo:{"g":"生存/淨化","p":[["象牙塔","入場獲得 3 顆象牙塔，之後每回合開始再獲得 1 顆。\n我方任一角色被攻擊時消耗 1 顆，同一次攻擊最多消耗 1 顆。"],["真理白","自身的治療可以爆擊，並提升等同 25% 爆擊率的治療量。\n每累積消耗 2 顆象牙塔，獲得 1 點大招點。"]],"s":{"bmS1":"獲得 2 顆象牙塔。\n我方全體爆擊率增加 15%，持續兩回合。","bmS2":"立即消耗 2 顆象牙塔並觸發效果。\n我方全體防禦力增加 15%，持續兩回合。","bmUlt":"造成全範圍自身生命值 ×20% 魔法傷害。\n淨化我方所有減益，並獲得 2 顆象牙塔。"},"t":{"象牙塔":"每消耗 1 顆，恢復我方全體自身生命值 ×9% 的血量。"},"c":[["獲得餘暉系統——我方回合結束時，每一點餘暉打一次 攻擊×95%（2.6 修正）。","每消耗一顆象牙塔，當回合餘暉傷害 +5%（最多 20%）並轉換成一點餘暉；餘暉發射時再附加 白沫爆率×25% 的傷害。","技能1 立即獲得兩點餘暉，並讓我方獲得餘暉協助：每名存活隊友提供餘暉穿透 10%。技能2 使本回合餘暉上限 +10，且每回合第一次施放不消耗行動格。","大招給敵人兩回合「餘暉均衡」：餘暉打到這些敵人時，複製 65% 傷害給其他也有餘暉均衡的敵人（2.6 修正）。"]]},
 balloon:{"g":"輔助/增益/調節","p":[["甜心夢","每回合開始，自身技能隨機一個獲得調節。\n每當獲得調節時，我方全體基礎攻擊力增加 15%，整場有效，不可疊加。"],["同步歡樂","使用魔法傷害的隊友，從自身獲得的增益變為兩倍。\n每有一名使用魔法傷害的隊友，開局大招點增加 1 點。"]],"s":{"balS1":"指定一名隊友魔法攻擊力增加 12%、爆擊率增加 15%、爆擊傷害增加 20%，持續兩回合。沒有指定時給攻擊力最高的隊友。\n有調節時效果變為兩倍。","balS2":"造成全範圍基礎攻擊力 ×200% 魔法傷害。\n敵人魔法防禦減少 10%、造成的傷害減少 10%，持續兩回合。\n有調節時減益變為兩倍。","balUlt":"自身進入兩回合的歡樂氣球，我方全體也獲得調節二。\n結束後返還 1 點大招點。"},"t":{"歡樂氣球":"兩個技能必定有調節，效果由兩倍變成四倍。每回合可以打出一張甜心氣球。","甜心氣球":"特殊卡，不消耗點數，給一名隊友 1 點大招點。","調節":"技能強化一回合。調節二倍率 ×1.15，調節三倍率 ×1.3；自身的技能改為增益或減益變為兩倍。"}},
 bard:{"g":"輔助/追擊/驅散/淨化","p":[["致中的想法","我方造成傷害時，追擊釋放一次檢定測驗，並獲得 1 點大招點，每回合觸發一次。"],["反饋結果","以任何方式釋放檢定測驗後，我方穿透增加 20%、爆擊傷害增加 20%，持續兩回合。"]],"s":{"bdS1":"造成單體基礎攻擊力 ×180% 魔法傷害。\n獲得 2 點大招點，並給予敵人 3 層考驗。","bdS2":"造成兩位敵人基礎攻擊力 ×165% 魔法傷害，並驅散其所有增益。","bdUlt":"造成單體基礎攻擊力 ×500% 魔法傷害。\n淨化我方全體減益，我方技能傷害穿透增加 10%，持續三回合。"},"t":{"成果":"每層傷害提升 10%，最多 3 層。","考驗":"我方攻擊帶有考驗的敵人時，自身獲得 1 層成果。"}},
 belle:{"g":"追擊/治療/增益","p":[["綠寶石","我方攻擊帶有寶石的敵人時，恢復我方全體血量，敵方每顆寶石恢復基礎攻擊力 ×15%，每次行動一次。\n敵方場上寶石最多 30 顆，敵人退場時寶石轉移到其他敵人身上。"],["盤算","敵方每累積 3 顆寶石，自動釋放一次奢侈攻擊。\n隊友的追擊命中敵人時，給予該敵人 1 顆寶石。"]],"s":{"beS1":"造成單體基礎攻擊力 ×185% 物理傷害，並給予敵人 1 顆寶石。\n敵人原本就帶有寶石時，敵方每顆寶石使本次爆擊傷害增加 2%，並清除我方每人一層減益。","beS2":"收回敵方所有寶石，每顆恢復基礎攻擊力 ×50% 的血量，平均分給我方全體。\n收回的寶石平均分到我方身上。","beUlt":"收回所有寶石並轉移到目標身上。\n造成單體基礎攻擊力 ×500% 物理傷害，每收回 1 顆寶石倍率增加 10%。\n給予敵人三回合的重擔。"},"t":{"寶石":"在敵人身上時，每顆使我方爆擊率與爆擊傷害增加 1.5%。在我方身上時，被攻擊會消耗 1 顆並抵擋 50% 傷害。","重擔":"我方追擊對其造成的傷害提升 25%。"}},
 berlina:{"g":"減傷/治療/轉移","p":[["心理治療","入場時自身生命值上限提高 50%。\n自身在場時，我方獲得 50% 免傷。"],["移情","替隊友承受敵人傷害的 85%。\n每回合結束時，恢復本回合承受傷害總量 ×5% 的血量。"]],"s":{"blS1":"指定一名隊友或自身，恢復自身生命值 ×50% 的血量。沒有指定時給血量比例最低的人。\n觸發初診。","blS2":"清除我方全體各一層減益。\n觸發初診。","blUlt":"造成單體自身生命值 ×15% 魔法傷害，本次攻擊必定爆擊。"},"t":{"初診":"每回合第一次施放辨別自我或調劑時不消耗點數，仍獲得 1 點大招點。兩個技能共用一次。"},"c":[["天賦1 強化——入場生命上限 +100%（取代 +50%）。獲得「反射條」（上限＝柏琳娜生命上限×2），記錄柏琳娜承受的敵方傷害；每回合結束反傷 反射條×30%。","天賦2 改寫——回合結束回復 本回合承受傷害×6%＋反射條×4%；依反射條比例給我方全體爆擊率與爆擊傷害，最多 +60%。","技能1 被回復的人攻擊 +12%；技能2 我方全體獲得 20% 免傷。","大招改為 柏琳娜生命值×20%＋反射條×30% 的魔法傷害（必定爆擊）。"]]},
 beryl:{"g":"薪火/追擊/輸出","p":[["水晶之心","開場從四顆水晶中挑選兩顆。\n我方每讓敵人疊 1 層燃燒，獲得 1 層薪火；敵方燃燒消退時，薪火減少消退量的一半。\n每層薪火使自身追擊攻擊力增加 0.4%、追擊傷害增加 1%。\n我方每累積獲得 20 層薪火，消耗 1 枚貨幣釋放水晶掌控。"],["破碎水晶","一回合內消耗 2 枚以上貨幣時，下回合水晶掌控所需的薪火減少 5 層。\n敵人剩下 4／3／2／1 名時，薪火堆疊效率為 ×1／1.25／1.5／2。\n敵人倒下時，燃燒轉移給燃燒最少的敵人，同樣獲得薪火。\n回合結束時依本回合疊的薪火，下回合獲得對應的水晶重亮。"]],"s":{"byS1":"獲得 3 枚貨幣並進入預算。","byS2":"造成單體基礎攻擊力 ×235% 物理傷害，並給予敵人 8 層燃燒。\n我方薪火低於上限一半時，再獲得 4 層薪火。","byUlt":"造成全範圍基礎攻擊力 ×350% 物理傷害，每層薪火倍率增加 2%。\n消耗 60% 薪火，每消耗 1 層使自身爆擊率與爆擊傷害增加 1%，持續三回合。\n獲得 5 枚貨幣，自身攻擊力增加 25%。"},"t":{"四顆水晶":"紅：每回合獲得 10 層薪火。綠：水晶掌控所需減少 5 層。藍：薪火上限增加 30 層。紫：每 3 次水晶掌控再追擊一次。","水晶掌控":"追擊全範圍，基礎攻擊力 ×205% 物理傷害。","水晶重亮":"本回合疊的薪火未滿 15／15～34／35 層以上時，下回合開始把 10／30／50 層薪火算進水晶掌控的累積。","燃燒":"每層於回合結束造成基礎攻擊力 ×30% 物理傷害，最多 30 層。敵人回合開始時消耗 3 層，超過 20 層時消耗翻倍。","薪火":"我方共用，上限 80 層，隊上每多一名薪火角色上限增加 20 層。","貨幣":"每消耗 1 枚，水晶掌控倍率永久增加 3%，最多 65 層。","預算":"貨幣全部用完時，下回合再獲得 3 枚貨幣。"},"h":[["璀璨切面",["水晶掌控所需的累積薪火 20 → 15。新增「豪擲」：一回合內消耗 4 枚以上貨幣時，回合結束免費釋放一次水晶掌控（不消耗貨幣）。","水晶掌控基礎倍率 205% → 250%；每消耗一枚貨幣的永久倍率 +3% → +4%（上限仍 65 層）。","免費的 倍率 235% → 300%、燃燒 8 → 12 層；來財與超出預算的貨幣 3 → 4 枚。","每層薪火的追擊傷害 +1.4% → +2%；水晶重亮低／中／高 10／30／50 → 20／40／60 層。","水晶流行雨倍率 350% → 450%，消耗薪火 60% → 40%；施放後的貨幣 5 → 8 枚。"]]]},
 cain:{"g":"位移/主C/單體","p":[["雙影","自身離開一個站位時，在原地留下影子，每格最多一道，被隊友擠動也算。前半站位留下刃影，後半站位留下霧影。\n我方行動結束時影子一起出手，兩種影子都有時追加無月斬。"],["夜步","累積取得 5／10／15 顆核石時依序解鎖，整場有效：\n影子可以爆擊／每格可以留兩道影子／無月斬改為打全範圍。"]],"s":{"kzS1":"自身向前一格，已在最前時繞到最後。\n造成單體基礎攻擊力 ×210% 物理傷害。\n踩到自己留下的影子時吸收一道，倍率增加 120%。","kzS2":"和指定的隊友交換站位，兩人原本的位置都留下影子。沒有指定時選最遠的隊友。\n消耗最多 5 顆核石，每顆使本回合影子與無月斬傷害提升 15%。","kzUlt":"造成單體基礎攻擊力 ×700% 物理傷害，並立刻引爆場上所有影子。\n進入兩回合的無月之夜。"},"t":{"刃影":"造成單體基礎攻擊力 ×180% 物理傷害。","核石":"站位腳下的石頭，位移到新位置時拾取。拾取後攻擊力增加 50%，持續一回合。","無月之夜":"我方每有一人位移，自身立刻補一刀單體基礎攻擊力 ×120% 物理傷害，每回合最多 8 刀。","無月斬":"造成單體基礎攻擊力 ×400% 物理傷害。","霧影":"造成全範圍基礎攻擊力 ×90% 物理傷害，敵人防禦力減少 8%，持續兩回合，最多 3 層。"}},
 clara:{"g":"大招/副C/輔助","p":[["自動演奏","大招點上限變為 8 點，入場獲得 3 點大招點與一張安可曲。\n隊友釋放單體大招時獲得 4 層獨奏，釋放其他大招時獲得 4 層合奏，免費的大招也算，各最多 20 層。\n隊友每釋放一次大招，自身獲得 1 點大招點，每回合最多 4 點。"],["尾聲","入場時，自身攻擊力增加 35%。\n一次大招消耗 10 層以上獨奏與合奏時，下回合開始獲得一張安可曲。\n每消耗 1 層，自身大招傷害增加 1%，最多 40%；物理創傷增加 1%，最多 100%，當次大招立即生效。"]],"s":{"clS1":"造成單體基礎攻擊力 ×200% 物理傷害。\n敵人受到的大招傷害提升 15%，持續兩回合。\n指定一名隊友獲得 1 點大招點，沒有指定時給攻擊力最高的隊友。","clS2":"我方大招爆擊傷害增加 25%，持續兩回合。\n敵人只有一名時獲得 5 層獨奏，否則獲得 5 層合奏。","clUlt":"消耗所有大招點、獨奏與合奏，造成全範圍基礎攻擊力 ×700% 物理傷害。\n超過 4 點的部分，每點大招點倍率增加 60%，滿 8 點時這份加成翻倍。"},"t":{"合奏":"大招消耗時，每層倍率增加 50%。","安可曲":"特殊卡，最多持有一張，不消耗點數。讓大招點最高的隊友立刻釋放一次大招，不消耗對方的大招點。這次獲得的獨奏或合奏加倍，自身再獲得 1 點大招點。","物理創傷":"造成的物理傷害提升。","獨奏":"大招消耗時，每層對目標的倍率增加 100%。"}},
 coconette:{"g":"薪火/輔助/增益","p":[["餘溫","解鎖薪火，每回合開始獲得 5 層薪火，給敵人疊燃燒也會獲得薪火。\n每 10 層薪火使我方全體傷害提升，最多計算 100 層：場上有 1／2／3 名以上薪火角色時，每 10 層提升 0.5／1／5%。"],["續杯","敵人燃燒上限增加 5 層；場上有三名以上薪火角色時，改為增加 10 層。\n我方行動結束時，本回合沒有釋放大招的薪火角色獲得 1 點大招點，包含自己。\n入場時自身獲得 2 點大招點。"]],"s":{"ccS1":"給予敵人 4 層燃燒，再造成單體基礎攻擊力 ×170% 魔法傷害。\n追加一次固定傷害：該敵人本回合受到的我方技能傷害 ×10%，每 20 層薪火再增加 1%，最多 15%。","ccS2":"自身與全體薪火隊友獲得三回合的始動之焰。\n獲得 10 層薪火。","ccUlt":"不消耗點數。\n下回合開始時，選擇我方任一角色的一個技能，獲得 3 張複製品。"},"t":{"始動之焰":"每次攻擊命中敵人時多附加 1 層燃燒，爆擊傷害增加 35%。","燃燒":"每層於回合結束造成基礎攻擊力 ×30% 物理傷害，最多 30 層。敵人回合開始時消耗 3 層，超過 20 層時消耗翻倍。","薪火":"我方共用，隊上每多一名薪火角色上限增加 20 層。","複製品":"施放時不消耗點數、不占出手次數，也不給大招點。每打出一張，自身獲得 1 點大招點，沒用完的在回合結束消失。每回合限一次的技能和能量技能不能複製。"}},
 cotton:{"g":"餘暉/生存/增益","p":[["細拿之絲","我方餘暉上限增加 5 點，入場獲得 3 點餘暉。\n我方以任何方式獲得餘暉時，自動釋放一次建構網，每回合最多三次。"],["棉絲構織網","我方每擁有 500 點護盾，全體爆擊率增加 2%、爆擊傷害增加 3.5%，最多 35%／60%。\n回合結束時護盾總量達到 1500／3500／6000，下回合開始注入 2／4／6 點餘暉。\n每釋放兩次建構網，自身獲得 1 點大招點。"]],"s":{"ctS1":"給予我方全體基礎攻擊力 ×200% 的護盾，每人最多疊到 ×1050%。\n注入 2 點餘暉。","ctS2":"造成單體基礎攻擊力 ×190% 魔法傷害。\n敵人物理與魔法防禦減少 20%，受到我方的物理與魔法傷害提升 15%，持續兩回合。\n注入 2 點餘暉。","ctUlt":"清除我方所有減益，給予我方全體三回合的保護夢。\n敵方全體抗暴率減少 20%，受到的餘暉傷害提升 15%，持續三回合。"},"t":{"保護夢":"無法被賦予減益，每回合開始餘暉上限增加 5 點並注入 2 點餘暉。","抗暴率":"減少時，我方對其爆擊率增加。","餘暉":"我方共用，上限 10 點。我方回合結束時，每 1 點打出一次我方平均攻擊力 ×95% 的傷害。"}},
 crow:{"g":"副輸出/輔助/削弱","p":[["驚動聲","擁有 10 格靈光，我方每造成一次物理傷害獲得 1 格。\n每回合結束消耗 1 格靈光，打出一道閃電。"],["轉換敏感","自身每造成一次附加傷害，給予敵人 1 層負荷，最多 40 層。"]],"s":{"crS1":"造成單體基礎攻擊力 ×175% 物理傷害。\n獲得 1 格靈光，並給予敵人標記。","crS2":"獲得 2 格靈光。\n我方全體物理傷害提升 15%，整場有效，不可疊加。","crUlt":"進入三回合強化：每回合獲得 1 格靈光，回合結束時消耗 1～4 格靈光，打出對應次數的閃電。"},"t":{"標記":"閃電優先攻擊的對象。","負荷":"每層物理防禦減少 0.75%，永久且不可驅散。","閃電":"單體基礎攻擊力 ×60% 物理附加傷害，優先攻擊帶有標記的敵人。","靈光":"打出閃電時消耗，最多 10 格。"},"c":[["靈光格增加成 16 格；力場二／三階時，每回合結束消耗的靈光變成二／三格（放出二／三道閃電）。","每次成功降低敵人防禦（疊負荷），我方力場點數上限 +3（最多 +36），並提高我方大招傷害 3%（最多 36%）。","技能1 再獲得兩格靈光；閃電打中帶標記的敵人時為我方注入兩點力場。我方攻擊力 +5%，力場一／二／三階時變成 10／15／20%。技能2 改寫：注入六格靈光，兩回合內我方每注入一次力場點數獲得一格靈光。","大招改為每回合不獲得靈光，而是預備雷電並消耗靈光放出閃電；期間每道閃電讓自身雷電傷害 +5%（最多 50%），且雷電吃得到技能／大招威力。力場一／二／三階時閃電穿透 12／24／36%。"]]},
 disco:{"g":"輔助/調節/增益","p":[["能量獲取","我方所有技能可以獲得調節。\n我方以調節二／三施放技能時，自身獲得 1／2 點大招點。"],["夜光迪斯可","黑夜能量超過 10／20／30 層時，我方技能與追擊傷害提升 15／25／35%。"]],"s":{"dsS1":"我方全體爆擊率增加 25%。\n自身獲得 7 層黑夜能量，持續三回合，再次施放會疊加並重新計算回合。","dsS2":"造成單體基礎攻擊力 ×195% 魔法傷害。\n隊伍第一位角色的調節提高一階，持續一回合。","dsUlt":"造成全範圍基礎攻擊力 ×400% 魔法傷害，並驅散敵方所有增益。\n本回合我方全體的調節提高兩階。"},"t":{"告白之舞":"提高 40% 爆擊率和 20% 爆擊傷害，並把溢出的爆擊率以（黑夜能量 ×2%）的轉換比轉成爆擊傷害。","告解":"大招點數 -1，卡牌點數 -1；並且每回合第一次釋放不佔格子。","舞蹈":"每層提供 0.6% 魔法穿透和 1% 魔法獨立創傷，整場保留。","調節":"技能強化一回合。調節二倍率 ×1.15，調節三倍率 ×1.3。","黑夜能量":"層數越高，我方技能與追擊傷害越高，最多疊加 100 點。"},"c":[["調節效果進化——自身給予的調節每一階變成 +0.25，並且最高可以疊加到調節四。\n自身調節處於 1／2／3／4 階時，自身大招的魔法傷害翻倍 25／50／75／100%。\n調節也可以作用於自身的大招，只有水晶迪斯可自己可以。","黑夜能量疊加到 10／20／30／40 時，我方技能與追擊傷害提升 20／35／50／65%。\n每獲得 1 點黑夜能量，水晶迪斯可自己疊加一層舞蹈。","與我同行：不再提供爆擊率提升，改為給予我方全體告白之舞。自身獲得 10 層黑夜能量，持續三回合；自身處在告白之舞時會獲得告解。自身黑夜能量超過 30 時，告白之舞的增益數值翻倍。\n不醉不歸：改成我方全體都可以獲得調節，提高兩階，持續兩回合；並且根據黑夜能量 10／20／30／40，調節的數值翻倍 25／50／75／100%。","大招倍率提高為 800%，本次攻擊爆擊傷害提高 25%。每當驅散敵方增益，自身大招倍率 +100%，最多 +400%，永久。\n自身處在調節二以上時，大招額外獲得 25% 魔法傷害提升。"]]},
 dobalina:{"g":"燒血/輸出","p":[["真實性","入場時自身生命值上限提高 15%，並獲得 2 點大招點。"],["咬牙","處在增幅時，我方每有人主動失去 1 次生命值，自身傷害提升 20%，單回合最多 15 次。"]],"s":{"dbS1":"失去當前 10% 生命值。\n造成單體基礎攻擊力 ×195% 物理傷害。","dbS2":"失去當前 10% 生命值。\n指定一名隊友物理傷害提升 25%、爆擊傷害增加 25%，持續兩回合。沒有指定時給攻擊力最高的隊友。","dbUlt":"我方全體失去當前 15% 生命值，進入三回合的增幅。"},"t":{"增幅":"防禦力增加 40%、攻擊力增加 25%。回合結束時追擊一次，造成全範圍基礎攻擊力 ×295% 物理傷害。"},"c":[["入場我方生命 +15%（取代自身 +15%），入場獲得四點大招點數；開啟「死血容器」（顯示在隊伍左方）：我方每失去 1 點生命 +1 點死血。","天賦2 改寫（不再計算咬牙）：每回合結束時，死血每滿 500 點消耗一次，每消耗 1 點死血我方大招傷害 +0.0005%（設計稿數值，依本作血量換算），最多 45%。","技能1、2 改寫消耗：我方全體失去當前 15% 生命，並消耗 500 死血回復我方「消耗量×5」的生命。","大招改為我方失去當前 35% 生命，防禦 +70%、攻擊 +40%；期間每回合注入 250 死血、自身大招點 +1，隊友行動時消耗 100 死血讓自身爆傷 +1%（最多 15%）。"]]},
 duming:{"g":"力場/輔助/增益","p":[["輓歌","力場每個階段所需點數減少 10 點，上限不變。\n力場每成功升一階，我方獲得兩回合的波紋曲，重複獲得時延長兩回合，最多五回合。"],["渡河","力場每溢出 2 點，獲得 1 層電波魂，最多 50 層。\n溢出的爆擊率以 1:1 轉為我方大招傷害，最多 20%。"]],"s":{"dmS1":"我方進入兩回合的暗助。\n自身獲得 12 點反斗，並注入 8 點力場。","dmS2":"造成全範圍基礎攻擊力 ×225% 魔法傷害。\n力場一／二／三階時，倍率增加 20／40／80%；每層電波魂使技能傷害提升 1%。\n注入 8 點力場。","dmUlt":"持續三回合：每回合開始自動打出冥界與黑手，不消耗點數，也不給大招點；期間不再獲得大招點。\n力場三階的倒數延長一回合。"},"t":{"力場":"我方共用的能量，自身在場時 20／55／90 點進入一／二／三階，上限 100 點。二階三回合內沒有升上三階、或三階滿兩回合後，都會退回 30 點。","反斗":"力場退回一階時，直接注入 12 點力場並移除反斗。","暗助":"我方全體的大招花費點數 -2，且不占行動格。","波紋曲":"攻擊力增加 15%。","電波魂":"每層使我方爆擊率增加 2%、爆擊傷害增加 1%。"}},
 egret:{"g":"餘暉/主C/群體","p":[["聚光成羽","我方餘暉上限變為 40 點。\n回合結束打出餘暉時，每 10 點聚成一道光羽，最多 4 道，不滿 10 點的部分照原本方式打出。"],["染色","入場時，自身攻擊力增加 45%。\n隊友攻擊時，將 1 點餘暉染成該隊友的屬性。一道光羽中有 5 點以上同屬性時觸發共鳴。\n每打出一道光羽，自身物理傷害提升 5%，最多 75%，整場保留。"]],"s":{"egS1":"造成單體基礎攻擊力 ×220% 物理傷害。\n注入 7 點餘暉並染成自身屬性，本回合餘暉與光羽以自身攻擊力計算。\n自身爆擊率增加 25%、爆擊傷害增加 50%，整場有效，不可疊加。","egS2":"造成全範圍基礎攻擊力 ×180% 物理傷害。\n敵人物理防禦減少 35%，持續兩回合。\n注入 5 點餘暉。","egUlt":"持續兩回合：聚成光羽只需 8 點餘暉，最多 5 道；光羽中每有一種屬性，傷害提升 10%。"},"t":{"光羽":"造成全範圍基礎攻擊力 ×850% 物理傷害。一道光羽視為 10 發餘暉。","共鳴":"該光羽傷害提升 30%，並視為該屬性的攻擊。","餘暉":"我方共用，上限 10 點。我方回合結束時，每 1 點打出一次我方平均攻擊力 ×95% 的傷害。"}},
 fangh:{"g":"中毒/輔助","p":[["化學溶劑","我方的中毒可以爆擊。\n我方攻擊命中敵人時，給予敵人 2 層中毒，持續兩回合。同一人同一次行動對同一個敵人只疊一次。"],["平衡轉化","我方全體大招點儲存上限增加 4 點，釋放一次大招仍消耗 4 點。\n入場時自身獲得 1 點大招點。"]],"s":{"fhS1":"彈射三次，每次造成基礎攻擊力 ×75% 魔法傷害。\n給予命中的敵人 3 層中毒，持續兩回合，重複命中同一個敵人時每次只加 1 層。","fhS2":"我方爆擊率增加 25%、爆擊傷害增加 25%，持續兩回合。\n給予敵方全體 3 層中毒，持續兩回合。","fhUlt":"造成全範圍基礎攻擊力 ×300% 魔法傷害。\n製造三回合的實驗領域。"},"t":{"中毒":"每層於回合結束造成基礎攻擊力 ×20% 真實傷害。","實驗領域":"中毒的持續回合不會減少，領域結束時消耗；中毒傷害提升 15%；每回合給予敵人 2 層中毒，持續兩回合。"}},
 fanny:{"g":"副輸出/能量點數","p":[["水與平衡","自身技能改由能量序列自動施放。\n我方打出偶數點的能量卡時，全體攻擊力增加 25%，持續一回合；打出奇數點時，自身爆擊傷害增加 40%。"],["以水重塑","每回合開始，若全隊能量卡總點數低於能量卡角色數 ×3，改寫其中一張，使它不會是 1 點。"]],"s":{"fnS1":"消耗 2 點能量，每回合只放一次。\n我方全體爆擊率增加 35%，本回合每打出 1 點能量再增加 3% 穿透，最多計算 12 點，持續兩回合。","fnS2":"消耗 3 點能量。\n造成全範圍基礎攻擊力 ×205% 魔法傷害。\n本回合使用的能量超過能量卡角色數 ×2 時，倍率增加 45%。","fnUlt":"累積消耗 10 點能量後可以釋放，不消耗點數。\n造成全範圍基礎攻擊力 ×500% 魔法傷害。\n我方獲得兩回合的協調，自身獲得兩回合的再現。"},"t":{"再現":"每次釋放水怒時，自動再釋放一次。","協調":"分配到的能量卡增加 1 點。","能量序列":"由左到右消耗全隊共用的能量，自動施放能量角色的技能，放完一輪還有能量就從頭再來。每回合提供兩張 1～4 點的能量卡。"}},
 flower:{"g":"負面狀態/削弱/增益/調節","p":[["混亂時刻","自身攻擊敵人時觸發混亂時刻，隨機給予兩種減益，持續一回合。"],["趁你病要你命","敵人身上超過三種不同減益時陷入盲目，我方進入關鍵。"]],"s":{"flS1":"造成單體基礎攻擊力 ×190% 物理傷害。\n本次混亂時刻改為給予四種減益，有調節時再多兩種。","flS2":"我方全體防禦力增加 35%、攻擊力增加 15%，持續兩回合。\n有調節時，清除我方各一層減益。","flUlt":"造成全範圍基礎攻擊力 ×375% 物理傷害。\n敵人超過 2／4 種減益時，本次傷害提升 15／30%。\n自身的調節提高一階，持續兩回合。"},"t":{"混亂時刻":"從下列減益中隨機挑選：3 層中毒、5 層燃燒、4 層觸電、2 層污染、防禦力減少 20%、抗暴率減少 30%、眩暈、大招封印、僵硬、造成的傷害減少 15%。","盲目":"受到我方的傷害提升 15%、防禦力減少 15%。","調節":"技能強化一回合。調節二倍率 ×1.15，調節三倍率 ×1.3。","關鍵":"物理傷害提升 20%、爆擊傷害增加 15%。"}},
 fur:{"g":"輔助/增益/護盾","p":[["緊急投資","敵人攻擊我方時，立即釋放分散風險並獲得 1 點大招點，每回合最多三次。"],["優秀的市場","我方每擁有 500 點護盾，爆擊率增加 2%、爆擊傷害增加 3.5%，最多 20%／35%。"]],"s":{"fuS1":"給予我方全體自身防禦力 ×250% 的護盾，可以疊加，每人最多疊到 ×700%。","fuS2":"造成單體自身防禦力 ×200% 傷害。\n敵人造成的傷害減少 15%，持續兩回合。","fuUlt":"製造三回合的市場領域。"},"t":{"市場領域":"我方獲得 25% 免傷，並反彈敵方造成傷害的 25%。"}},
 gauss:{"g":"追擊/副輸出/控制","p":[["與你相遇","綁定一名隊友，為隊伍裡第一個不是自己的角色。\n綁定隊友每主動施放技能或大招，追擊釋放一次愛心～撕碎～，並獲得 1 點大招點。\n每次追擊使自身與綁定隊友爆擊率增加 4%，最多 12 層。"],["不同機緣巧合","依綁定隊友的屬性獲得效果：\n土／水：追擊變為全範圍，兩人穿透增加 15%。\n火／木：回合結束額外追擊一次，兩人追擊傷害提升 20%。\n光／暗：追擊再獲得 1 點大招點，兩人大招傷害提升 25%。"]],"s":{"gsS1":"造成單體基礎攻擊力 ×175% 魔法傷害，並給予敵人 1 層魅惑。","gsS2":"自身每追擊一次獲得 1 層誓言，滿 6 層時強化不同機緣巧合。","gsUlt":"無法主動釋放，大招點滿 4 點時自動釋放。\n造成全範圍基礎攻擊力 ×400% 魔法傷害，本次攻擊必定爆擊。\n敵人有 50% 機率被控制，並失去 2 點大招點。"},"t":{"誓言":"滿 6 層時，土／水的追擊必定爆擊；火／木的追擊傷害提升 15%；光／暗釋放大招後，我方全體攻擊力增加 15%。","魅惑":"累積 3 層時被控制一回合。","共振":"自身與綁定隊友共用同一份層數，整場戰鬥都不會消失。"},"c":[["自身的傷害類型與綁定隊友相同（物理或魔法）。\n每次追擊的爆擊率由 4% 變為 6%，兩人溢出的爆擊率以 1:1 轉為爆擊傷害。\n自身每追擊一次，我方全體該類型的傷害提升 0.5%，最多 100%。\n隊友打出追擊時，自身也追擊一次愛心～撕碎～。","不同機緣巧合的數值翻倍：穿透 30%、追擊傷害 40%、大招傷害 50%；回合結束額外追擊兩次；追擊額外獲得 2 點大招點。\n自身與綁定隊友共用大招點，滿 8 點才能釋放；任一人行動一次獲得 2 點。\n自身的大招不再自動釋放，改為與綁定隊友的大招一起釋放，共消耗 8 點。","愛心～撕碎～的追擊倍率變為 300%，每追擊一次提高 4%，最多提高 300%。","大招倍率 400% → 1200%，並搶在綁定隊友的大招之前釋放。\n綁定隊友的大招穿透增加 50%。"]],"h":[["同頻共振",["自身每追擊 3 次，綁定隊友立刻追擊一次，造成單體基礎攻擊力 ×80% 傷害。","獲得共振：自身或綁定隊友每追擊一次，兩人傷害提升 0.5%，最多 10%。","綁定隊友每主動施放技能或大招，自身的追擊由 1 次變為 2 次。\n自身每主動施放技能，綁定隊友追擊一次。","大招倍率 1200% → 1500%，釋放後自身與綁定隊友各追擊 2 次。","自身每追擊 2 次，綁定隊友就追擊一次；共振最多提升 10% → 20%。"]]]},
 haina:{"g":"位移/輔助","p":[["黑砂","四個站位腳下各有核石，我方位移到新位置時拾取，原位置重新生成一顆。"],["幸運","自身或隊友每被位移一次，獲得 1 層換新，最多 25 層。\n每累積五次，隨機一個位置的核石翻倍。"]],"s":{"hnS1":"自身向前一格。\n我方全體技能與大招傷害提升 25%，持續兩回合。\n持有超過 2 顆核石時消耗 2 顆，場上其他位置各隨機多出 1～2 顆。","hnS2":"自身向後兩格，被擠動的隊友各獲得 3 顆核石。\n下回合起持續兩回合：我方每回合多行動一次並增加 3 點點數，全體穿透增加 25%。","hnUlt":"不需要大招點，消耗 9 顆核石釋放。\n造成單體基礎攻擊力 ×700% 物理傷害，我方全體隨機位移。\n持續兩回合：拾取核石時額外獲得 1 顆，持有核石的隊友獲得幸運星。"},"t":{"幸運星":"物理傷害提升 25%，攻擊後隨機前後位移一格。","換新":"每層自身爆擊率增加 1%、爆擊傷害增加 2%。","核石":"站位腳下的石頭，位移到新位置時拾取。拾取後攻擊力增加 50%，持續一回合。"}},
 hollow:{"g":"力場/主C/魔法","p":[["腦細胞分裂","入場時我方全體處在氣場，不與其他領域衝突。\n力場達到一／二／三階時，自身獲得對應的腦細胞，效果累加。"],["超現實主義","每 1 點力場使自身技能威力增加 0.36%。\n敵人血量首次低於 80／50／20% 和倒下時，各自動釋放一次記憶的堅持。"]],"s":{"hoS1":"造成全範圍基礎攻擊力 ×155% 魔法傷害。\n敵人血量低於 80／50／20% 時，技能傷害提升 10／25／50%。\n消耗 6 點力場，力場三階中或自動釋放時不消耗。","hoS2":"每回合限一次。\n造成全範圍基礎攻擊力 ×165% 魔法傷害。\n只命中一名敵人時注入 14 點力場，兩名以上時每名敵人 8 點，最多 20 點。","hoUlt":"注入 24 點力場，進入三回合的入侵。\n自動釋放一次記憶的堅持，不消耗點數，也不給大招點。"},"t":{"入侵":"自身攻擊視為克制所有屬性，傷害提升 20%，技能也享有大招傷害加成。","力場":"我方共用的能量，30／65／100 點進入一／二／三階。二階三回合內沒有升上三階、或三階滿兩回合後，都會退回 30 點。","氣場":"技能傷害提升 15%。","腦細胞":"一階：記憶的堅持多打一次並無視防禦，形象的叛逆額外注入 14 點力場。二階：技能無視敵人的增益，自身爆擊率與爆擊傷害增加 35%，超過 100% 的爆擊率轉為爆擊傷害。三階：自身技能與大招傷害提升 25%。"}},
 horace:{"g":"餘暉/輔助","p":[["不會隨機的骰子","我方餘暉疊到 6／13／20 層時，我方全體攻擊力增加 10／22／40%，持續到回合結束。\n餘暉每打到第 3 的倍數發時，穿透增加 50%。"],["保障機制","我方餘暉上限增加 5 點。\n餘暉清空時，返還 10% 的餘暉。"]],"s":{"hrS1":"持續兩回合：\n我方每回合多行動一次，並增加 3 點點數。\n站在自身前方的隊友每放一次技能，注入 3 點餘暉；後方的隊友放技能時，當回合餘暉傷害提升 15%。","hrS2":"造成兩位敵人基礎攻擊力 ×175% 魔法傷害。\n注入 3 點餘暉。","hrUlt":"本回合餘暉每打出一發，之後的倍率累積增加 1%。\n餘暉爆擊率增加 25%，以自身的爆擊傷害計算。"},"t":{"餘暉":"我方共用，上限 10 點。我方回合結束時，每 1 點打出一次我方平均攻擊力 ×95% 的傷害。"}},
 jasmine:{"g":"位移/副輸出","p":[["閃電石","每回合開始，把場上 2 顆核石改寫成閃電石，數量不變。"],["換位","我方累積位移 4／8／12 次時，全體物理傷害提升 15／25／40%，整場累積。"]],"s":{"jsS1":"自身向前一格。\n敵人防禦力減少 30%，我方全體爆擊率增加 20%、爆擊傷害增加 45%，持續兩回合。","jsS2":"自身進入兩回合的連閃。","jsUlt":"造成全範圍基礎攻擊力 ×450% 物理傷害，並把場上核石全部改寫成閃電石。\n持續兩回合：位移對換位與連閃都算兩次，閃電石的技能傷害加成提高到 50%。"},"t":{"核石":"站位腳下的石頭，位移到新位置時拾取。拾取後攻擊力增加 50%，持續一回合。","連閃":"我方行動結束時，本回合每位移一次就攻擊目標一次，造成單體基礎攻擊力 ×75% 物理傷害，最多 12 次。","閃電石":"拾取的隊友技能傷害提升 35%，持續兩回合。"}},
 jupiter:{"g":"中毒/輸出/爆發","p":[["木腐質","解鎖腐質。每結算一次，下一次腐質傷害 ×1.18，最多提升十次。\n入場時獲得 1 點大招點。"],["放逐大地","敵人身上每有 1 層腐質，受到我方的中毒傷害提升 5%。\n我方每人每回合第一次攻擊到敵人時，給予敵人 2 層中毒，持續兩回合。\n每回合開始，自身沒有在吟誦時獲得 1 點大招點。"]],"s":{"jpS1":"造成單體基礎攻擊力 ×175% 物理傷害。\n消耗敵人身上最多 3 層中毒，變成等量的腐質，持續三回合。","jpS2":"造成單體基礎攻擊力 ×175% 物理傷害。\n敵人有 3 層以上中毒時，立即結算最多 3 層腐質，不消耗層數。腐質也算在中毒的層數內。","jpUlt":"進入吟誦，大招點上限變為 10 點。\n進入時與每回合開始，敵人身上每有 1 層腐質，獲得 1 點大招點。\n之後每回合開始消耗 2／4／6／8／10 點大招點維持，點數不足或已經付完 10 點時結束，並返還 3 點。"},"t":{"中毒":"每層於回合結束造成基礎攻擊力 ×20% 真實傷害。","吟誦":"自身攻擊力增加 20%、真實傷害提升 15%；腐質傷害乘以吟誦的累積回合數，並至少視為已提升三次；每 1 點大招點使我方中毒傷害與中毒爆擊傷害增加 3%。","腐質":"也算中毒，單一敵人最多 10 層，優先結算。每層結算時造成基礎攻擊力 ×40% 真實傷害。"}},
 karl:{"g":"增益/輔助","p":[["綠樹盎然","敵人入場時獲得 1 顆幼苗，不可驅散，也不可免疫。"],["植物標記","我方攻擊幼苗在成樹以上的敵人時，爆擊傷害增加 20%。"]],"s":{"kaS1":"造成單體基礎攻擊力 ×185% 魔法傷害。\n敵人的幼苗進入下一階段。","kaS2":"造成單體基礎攻擊力 ×185% 魔法傷害。\n敵人的幼苗處在老樹時，防禦力減少 13%，持續兩回合。","kaUlt":"敵方全體的幼苗立刻提高三個階段。"},"t":{"幼苗":"分為五個階段，效果累加。初長：我方對其爆擊率增加 5%。發育：改為 15%。小樹：我方對其魔法傷害提升 10%。成樹：改為 20%。老樹：全部效果翻倍。"}},
 leno:{"g":"力場/主C/魔法/單體","p":[["地層沉積","入場時爆擊率增加 10%。\n琥珀光最多 60 層，沉積最多 240 層，整場有效。\n力場三階結束時，所有琥珀光轉成等量的沉積，每 2 層再注入 1 點力場。\n力場進入三階時獲得 3 點大招點，三階期間大招點上限增加 5 點。"],["礦脈共鳴","帶有礦脈的敵人受到我方攻擊時，自身獲得 1 層琥珀光；魔法攻擊再多 1 層，並使其魔法防禦減少 1%，最多 50%。\n處於鑽掘時，每回合我方行動結束自動發動崩岩。"]],"s":{"lnS1":"造成單體基礎攻擊力 ×300% 魔法傷害，並給予敵人 1 層裂隙。\n獲得 4 層琥珀光，並注入 10 點力場。","lnS2":"給予一名敵人礦脈，自身進入兩回合的鑽掘，重複施放時回合數相加。\n敵人已經帶有礦脈時，改為獲得 4 層琥珀光並給予其 1 層裂隙。\n注入 10 點力場。","lnUlt":"造成單體基礎攻擊力 ×700% 魔法傷害，並給予敵人 1 層裂隙。\n立刻發動一次崩岩，不消耗鑽掘的回合。\n注入 10 點力場。"},"t":{"力場":"我方共用的能量，30／65／100 點進入一／二／三階。二階三回合內沒有升上三階、或三階滿兩回合後，都會退回 30 點。","崩岩":"攻擊帶有礦脈的敵人，造成單體基礎攻擊力 ×400% 魔法傷害，享有大招加成，並注入 20 點力場。","沉積":"每層自身攻擊力增加 0.3%、傷害提升 3%，與琥珀光獨立相乘。","琥珀光":"每層自身攻擊力增加 0.3%、傷害提升 3%，與沉積獨立相乘。","礦脈":"同時只有一名敵人帶有。敵人倒下時，礦脈與裂隙轉移給血量比例最低的敵人，首領優先。","裂隙":"崩岩命中時消耗 1 層，依力場階數強化。一階：獲得 3 層琥珀光。二階：倍率增加 200%，每層琥珀光再增加 5%。三階：倍率增加 600%，每層琥珀光與沉積再增加 5%。","鑽掘":"每回合我方行動結束時，自動發動崩岩。"}},
 limobai:{"g":"負面狀態/追擊","p":[["東河西山","我方每給予敵人 1 層減益累積 1 點，滿 4 點時追擊釋放古來武術。\n我方每追擊一次，自身獲得 1 層天時，持續兩回合。"],["兩土分界之義","我方施放攻擊類技能時，古來武術傷害提升 10%，最多 30%，自身獲得 1 層舞龍。\n我方施放減益類技能時，敵方減益延長一回合，每個減益最多兩次，並視為給予一次減益。每回合觸發一次。"]],"s":{"lmS1":"攻擊類技能。\n造成單體基礎攻擊力 ×205% 物理傷害。\n自身攻擊力增加 25%，持續一回合。\n紅土之界中會重複再施放一次。","lmS2":"減益類技能。\n造成單體基礎攻擊力 ×185% 物理傷害。\n隨機給予兩種減益，持續一回合；綠土之界中再多一種。","lmUlt":"進入三回合的增幅，依我方至今施放的技能類型決定：\n攻擊類較多時進入紅土之界，減益類較多時進入綠土之界，一樣多時進入陰陽調和。"},"t":{"古來武術":"追擊單體，基礎攻擊力 ×185% 物理傷害，並再給予敵人一種減益。","天時":"每層穿透增加 3%。","紅土之界":"追擊傷害提升 20%、穿透增加 10%，每回合紅來眼界獲得調節，倍率 ×1.15。","綠土之界":"古來武術只需 3 點，每回合開始給予敵人一種減益。","舞龍":"每層爆擊率增加 5%，最多 7 層。","陰陽調和":"攻擊力與爆擊傷害增加 15%。"}},
 lindsay:{"g":"中毒/群體/輸出","p":[["蔓延","每回合開始給予敵方全體 1 層中毒，持續一回合。\n攻擊帶有 2／4／6 層以上中毒的敵人時，自身物理傷害提升 10／20／35%。"],["趁虛而入","自身給予敵人中毒時，爆擊傷害增加 35%，持續一回合。"]],"s":{"lsS1":"造成單體基礎攻擊力 ×200% 物理傷害。\n敵人中毒超過 3／6 層時，倍率增加 25／50%。\n給予敵人 1 層中毒，持續兩回合。","lsS2":"造成兩位敵人基礎攻擊力 ×180% 物理傷害。\n敵人中毒超過 3／6 層時，倍率增加 15／30%。\n給予敵人 1 層中毒，持續兩回合，並獲得 1 點大招點。","lsUlt":"造成全範圍基礎攻擊力 ×400% 物理傷害。\n敵人中毒超過 3／6 層時，倍率增加 50／100%。\n之後立即結算敵方全體的中毒並清空，下一回合給予被結算的敵人 1 層中毒，持續兩回合。"},"t":{"中毒":"每層於回合結束造成基礎攻擊力 ×20% 真實傷害。"},"c":[["天賦1 新增——林賽每次攻擊帶有中毒的敵人，疊加一層「纏繞」（最多 10 層，不會消失）。回合結束時每層纏繞額外結算 5% 中毒，並消耗結算掉的中毒。","天賦2 新增——纏繞結算不再消耗中毒；林賽賦予敵人中毒時獲得「百病纏身」，我方中毒結算 +15%，持續一回合。我方回合結束時自動釋放一次技能1，並獲得一點大招點。","技能1 新增——施放時立刻觸發目標身上最多 6 層纏繞（自動釋放的技能1 也算）。","大招結算中毒時，額外再觸發一次全部纏繞。"]]},
 lody:{"g":"輸出/反擊/護盾","p":[["蓄勢待發","每被攻擊一次，自身反擊傷害提升 1%、防禦力增加 1%，最多 50 層。"],["復仇主義","每觸發一次反擊，獲得 1 層復仇，最多 20 層。"]],"s":{"loS1":"進入三回合的反制。","loS2":"給予我方全體護盾，每層復仇提供基礎攻擊力 ×8%。\n造成全範圍基礎攻擊力 ×135% 魔法傷害，視為反擊。","loUlt":"造成全範圍基礎攻擊力 ×350% 魔法傷害，視為反擊。\n獲得 3 次再現，爆擊傷害增加 15%，持續兩回合。"},"t":{"再現":"反擊時消耗 1 次，再反擊一次。","反制":"我方被攻擊時反擊全範圍，造成基礎攻擊力 ×95% 魔法傷害，每層復仇倍率增加 2%。每次反擊獲得 1 層憤怒。","復仇":"強化反制的倍率與一斬的護盾。","憤怒":"每層攻擊力增加 3%，最多 5 層。"},"c":[["蓄勢待發改為我方任何人被攻擊都疊層，每層 +2% 反擊傷害、+1% 防禦（上限 50 層）。","隊友反擊也會疊加復仇；每層復仇使我方全體免傷 +1%、反擊傷害 +3%（最多 20%／60%）。","第二刀鋒倍率 95% → 140%，每回合第一次施放不耗行動格，每次反擊為血量最低的隊友回復 攻擊×40% 生命。敵人整回合沒有攻擊時，回合結束自動反擊一次。","大招倍率 350% → 500%，再現 3 → 5 次；隊友反擊時，洛第也會消耗一次再現跟著反擊。"]]},
 lolita:{"g":"生存/燒血/增益","p":[["鬼玩人","開局獲得 3 層鬼魂。\n我方全體每失去共 2000 點血量，或敵方累積造成 2000 點傷害，獲得 1 層鬼魂。每回合最多獲得 6 層，最多持有 16 層。\n每回合開始時持續消耗鬼魂，直到我方全體補滿血量或鬼魂用完。"],["陰陽平衡","我方全體生命值上限提高 10%，入場時我方全體失去當前 20% 生命值。\n每消耗 1 層鬼魂，我方生命值上限提高 5%，最多 50%。\n只要還有鬼魂，我方角色血量歸零時不會倒下，立刻消耗鬼魂恢復血量，直到該角色補滿或鬼魂用完。"]],"s":{"loliS1":"我方全體失去當前 10% 生命值。\n我方全體攻擊力增加 20%、穿透增加 15%，持續兩回合。","loliS2":"恢復我方全體 20% 血量，並進入三回合的除魔。","loliUlt":"指定一名隊友獲得三回合的歡樂。沒有指定時給攻擊力最高的隊友。"},"t":{"歡樂":"生命值上限提高 15%、大招傷害提升 25%，每損失 50 點血量爆擊傷害增加 0.5%。","除魔":"我方每損失 1000 點血量，自身獲得 1 點大招點。","鬼魂":"每消耗 1 層，恢復我方全體自身生命值 ×10% 的血量。"}},
 lucis:{"g":"能量卡/輔助","p":[["女武神","我方每消耗 1 點能量，獲得 1 層武神之怒。\n武神之怒達到 10／30／50／70 層時，我方能量角色的大招傷害提升 10／15／20／30%。"],["光火之神力","我方獲得光力與火力兩種等級，每回合開始重整為 1 級。\n每消耗 1 點能量，光力提高 1 級；每釋放一次能量技能，火力提高 1 級。"]],"s":{"lcS1":"消耗 1 點能量，每回合只放一次。\n自身失去 10% 生命值，立刻生成並打出一張 2～5 點的能量卡。\n能量序列中右邊那張技能的施放者攻擊力增加 18%，持續一回合。","lcS2":"消耗 2 點能量，每回合只放一次。\n光力與火力提高 2 級，持續兩回合。\n我方獲得兩回合的能量永續。","lcUlt":"累積消耗 10 點能量後可以釋放，不消耗點數。\n造成全範圍基礎攻擊力 ×600% 魔法傷害，每層武神之怒倍率增加 3%。\n給予敵人三回合的瓦解心智。\n我方能量技能爆擊率增加 35%、爆擊傷害增加 60%，持續三回合。"},"t":{"光力":"每級使能量技能穿透增加 5%。","武神之怒":"每層使我方能量技能傷害提升 0.5%，最多 70%。","火力":"每級使能量技能傷害提升 5%。","瓦解心智":"物理與魔法防禦減少 20%。","能量序列":"由左到右消耗全隊共用的能量，自動施放能量角色的技能，放完一輪還有能量就從頭再來。每回合提供兩張 1～4 點的能量卡。","能量永續":"每回合開始額外獲得兩張能量卡，多行動一次，並增加 3 點點數。"}},
 mandy:{"g":"力場/輔助","p":[["賦能","入場時力場直接擁有 30 點並進入一階，自身在場時至少維持一階。\n入場獲得 2 點大招點。"],["影域","敵人血量低於 70／40／10% 時，自動釋放一次撫摸感知，每個門檻各一次。"]],"s":{"mdS1":"造成單體基礎攻擊力 ×175% 魔法傷害。\n力場一／二／三階時，傷害提升 20／40／60%。\n注入 10 點力場。","mdS2":"進入三回合的千兆狀態。","mdUlt":"不消耗點數。\n每 1 點力場使我方全體爆擊率增加 0.36%，溢出的爆擊率轉為爆擊傷害。\n力場三階倒數中時，倒數延長一回合。"},"t":{"力場":"我方共用的能量，30／65／100 點進入一／二／三階。二階三回合內沒有升上三階、或三階滿兩回合後，都會退回 30 點。","千兆狀態":"每回合結束注入 10 點力場，我方爆擊傷害永久增加 5%，最多 25%；我方溢出的爆擊率轉為爆擊傷害。"}},
 marin:{"g":"反擊/大招/範圍/副輸出","p":[["反應紀錄","自身每進入反擊時獲得 3 層決心，最多 50 層。"],["協同合作","自身每釋放一次大招，我方大招傷害提升 2%，最多 20 層。\n以反擊方式釋放大招時，再獲得 1 點大招點。"]],"s":{"maS1":"進入兩回合的反擊預備。","maS2":"造成單體基礎攻擊力 ×150% 物理傷害，獲得 1 層明珠。","maUlt":"造成全範圍基礎攻擊力 ×335% 傷害，視為反擊傷害。\n敵人只剩一名時，倍率增加 115%。"},"t":{"反擊預備":"我方任一人被攻擊時，釋放一次如雨咆哮，不消耗大招點，每回合一次。期間我方全體受到的傷害減少 25%。","明珠":"下一次如雨咆哮傷害提升 20%。","決心":"每層反擊傷害提升 1%。"},"c":[["反應紀錄改為每次進入反擊疊一層決心，每層 +10% 反擊傷害（共 50%），由我方全體共享。","協同合作全體共享，每次大招提供的大招增傷改為 3%，上限 33%。","反射動作免傷提高到 40%，反擊預備延長為三回合；反擊後再獲得一點大招能量。","大招倍率改為 攻擊×425% 物理傷害，敵人只剩一名時改為 +175%。"],["反應紀錄改寫——我方每反擊一次疊一層決心（一次範圍反擊算一次），每層使我方全體反擊傷害 +4%、反擊爆率 +1.5%、反擊爆傷 +2%，永久，上限 40 層（+160%／+60%／+80%）。","協同合作全體共享，每次大招使我方大招傷害 +3%，上限 33%。我方每反擊 4 次觸發一次「回聲」，以 60% 的傷害重現那次反擊（回聲不算反擊）。","反射動作持續三回合：每回合第一次被攻擊時反擊釋放大招（獲得兩點大招能量），之後兩次被攻擊改為全體反擊 攻擊×160% 物理傷害；期間全隊免傷 25%。弱點攻擊使目標受到的反擊傷害 +30%，持續兩回合。","大招倍率 攻擊×425% 物理傷害（敵人只剩一名時 +175%），並獲得三回合增益——我方全體反擊爆傷 +40%，且每反擊 2 次就觸發回聲。"]]},
 marugu:{"g":"輸出/技能/子彈","p":[["上膛","每回合開始增加 1 顆強化子彈，釋放技能會消耗 1 顆強化子彈。\n每當消耗自身任何子彈，疊加 1 層槍術，最多疊加 8 層。"],["先發制人","每回合開始自身獲得 1 顆幸運子彈，消耗幸運子彈能使自己增加 10% 攻擊力，持續一回合，不可疊加。"]],"s":{"mS1":"造成單體基礎攻擊力 ×200% 物理傷害。\n本次攻擊爆擊傷害增加 15%。","mS2":"獲得 2 顆強化子彈，並且使自身獲得增加 15% 爆擊率和增加 15% 防禦力提升，持續兩回合。","mUlt":"造成單體基礎攻擊力 ×550% 物理傷害。\n給自身持續兩回合的準心狀態。"},"t":{"幸運子彈":"使自身可以多釋放一次技能，不消耗點數。","強化子彈":"使用技能攻擊時消耗 1 顆，使本次傷害爆擊傷害 +30%。","槍術":"每層提供 3% 的爆擊率提升。","準心":"獲得 25% 技能倍率提升。"},"c":[["每回合獲得兩顆強化子彈；落花槍法本身的爆傷加成改為 35%。","落花槍法改為三段彈夾，依裝填的強化子彈數（0／1／2 顆）倍率為 200／235／270%。","先發制人強化——每回合第一次施放落花槍法時，自動裝填一顆強化子彈（幸運子彈照舊）。","大招倍率提高到 700%，每回合再自動為落花槍法裝填一顆子彈（與晶化三可疊加）。"]]},
 mary:{"g":"輔助/追擊/輸出","p":[["解密技巧","擁有 5 格靈光。隊友主動攻擊時獲得 1 格，滿 5 格時自動釋放解密技巧。"],["答案！","我方每追擊一次，自身獲得 1 格靈光，我方攻擊力增加 20%，持續一回合。"]],"s":{"mrS1":"我方全體爆擊率增加 20%、爆擊傷害增加 20%，持續兩回合。","mrS2":"造成兩位敵人基礎攻擊力 ×130% 魔法傷害。\n我方全體追擊傷害提升 15%，持續三回合。","mrUlt":"我方全體爆擊傷害增加 35%、防禦力增加 50%，持續兩回合。"},"t":{"解密技巧":"追擊全範圍，造成基礎攻擊力 ×215% 魔法傷害。之後我方追擊傷害提升 25%，持續一回合。","靈光":"滿 5 格時全部消耗，釋放解密技巧。"}},
 maxin:{"g":"異常/大招/增益/輸出","p":[["碎花常","我方以任何方式攻擊到敵人時，給予敵人 1 層碎花常。"],["異錯卡","每疊加一次碎花常，自身獲得 1 層鱗片。\n鱗片達到 15／25／35／45／55／65／75 層時，每回合開始獲得 1／2／3／4／5／6／7 張苦苦片。\n擁有碎花常的敵人處於幽夢。"]],"s":{"xnS1":"造成單體基礎攻擊力 ×200% 魔法傷害。\n自身穿透增加 20%，持續兩回合。","xnS2":"自身獲得兩回合的顧花。","xnUlt":"造成全範圍基礎攻擊力 ×650% 魔法傷害，並給予敵人 10 層碎花常。\n敵人防禦力減少 30%、自身魔法傷害提升 10%、苦苦片倍率變為 65%，持續兩回合。"},"t":{"幽夢":"受到的大招與追擊傷害提升 25%。","碎花常":"減益，不可被清除，最多 200 層。每層使自身對其大招傷害提升 0.6%。","苦苦片":"特殊卡，攻擊敵人造成魔法傷害。","顧花":"自身攻擊給予的碎花常翻倍；木棉花與大招追加附加魔法傷害，敵人每層碎花常使倍率增加 20%。","鱗片":"層數越高，每回合開始獲得的苦苦片越多。"}},
 melanie:{"g":"餘暉/輸出","p":[["新光燦爛","每回合開始注入 1 點餘暉。\n餘暉累計打出 5／10／15 下後，下一回合自身攻擊力增加 10／15／25%。"],["正反兩面","每回合開始為我方注入 10 點餘光，隨機分給隊友。"]],"s":{"meS1":"自身攻擊力增加 15%、爆擊傷害增加 25%，不可疊加。\n注入 2 點餘暉，本回合餘暉改以自身攻擊力計算。","meS2":"持續兩回合：餘暉鎖定目前的敵人、餘暉上限翻倍、每打出一發倍率增加 2%，每回合多獲得 2 點餘光。","meUlt":"持續兩回合：餘光全部分給自身，每次打出餘暉後保留 15% 的數量到下一次。"},"t":{"餘光":"只持續一回合。隊友行動時，把自己的餘光轉成餘暉。","餘暉":"我方共用，上限 10 點。我方回合結束時，每 1 點打出一次我方平均攻擊力 ×95% 的傷害。"}},
 mibai:{"g":"輔助/行動格/爆擊","p":[["藝術氣氛","氣氛達到 10／20／30 層時，我方全體依序獲得：\n造成的傷害提升 15%／爆擊率增加 35%／每回合多行動一次並增加 3 點點數，且同一角色每回合可以出手三次。"],["力場","我方每回合開始獲得 4 層魅力。\n每當有人施放技能，消耗 2 層魅力，自身獲得 2 層氣氛。"]],"s":{"mbS1":"自身獲得 5 層氣氛。\n我方爆擊傷害增加 35%、爆擊率增加 25%，持續三回合，期間溢出的爆擊率轉為爆擊傷害。\n自身下一次施放技能不消耗點數。","mbS2":"造成單體基礎攻擊力 ×175% 魔法傷害。\n給予敵人兩回合的靈感提取。","mbUlt":"造成全範圍基礎攻擊力 ×195% 魔法傷害。\n我方爆擊率增加 25%，持續兩回合。\n自身獲得 5 層氣氛。"},"t":{"氣氛":"層數越高，我方全體獲得的增益越多。","靈感提取":"我方每次攻擊該敵人，自身獲得 2 層氣氛。","魅力":"有人施放技能時消耗，轉為自身的氣氛。"}},
 michiko:{"g":"調節/副輸出","p":[["預備籌劃","開局第一回合，自身的調節提高一階。\n以調節二／三施放技能時，本次技能傷害提升 20／40%。"],["紅色燈下的花","釋放大招後，下一回合調節再提高一階。\n每回合第一次以調節二／三施放技能時，獲得 1 點大招點。"]],"s":{"mcE1":"造成單體基礎攻擊力 ×200% 物理傷害。\n調節二：下回合本技能至少為調節二。\n調節三：下回合所有技能為調節三。","mcE2":"敵方全體物理防禦減少 30%。\n自身物理傷害提升 30%，整場有效，不可疊加。\n調節二：穿透增加 15%，持續一回合。\n調節三：驅散敵方所有增益。","mcUltX":"造成單體基礎攻擊力 ×650% 物理傷害。\n下一回合調節提高一階；回合開始時若處在調節，額外釋放一次小雨與拍打，不消耗點數，也不給大招點。"},"t":{"調節":"技能強化一回合。調節二倍率 ×1.15，調節三倍率 ×1.3。"},"c":[["不再能正常釋放卡牌，變成能量卡機制。天賦1 改寫——每打出一次能量卡，美智子獲得一次調節（持續兩回合，重新獲得時疊一階並刷新回合）。以調節一／二／三／四／五施放技能時，技能增傷 20／40／60／80／100%；倍率調節一為原倍率，調節二 ×1.15，之後每高一階再 +0.15。","天賦2 改寫——每次釋放完大招解鎖調節六／七；以超過調節四的狀態施放技能時，自己的能量卡獲得一次升點（1～2 點，每回合一次，下回合發牌時生效）。","技能1 改成消耗 2 點能量，不再給下回合調節進化；改為本回合行動中我方每消耗一次能量，下一次技能倍率 +20%（回合結束清空）。技能2 美人看破改成消耗 1 點能量，並成為「一卡」（每回合只放一次）；物理增傷 +60%，調節二起提供的穿透 +30%。","大招改成累積消耗 12 點能量即可釋放，不再提供調節。釋放後先進入「彼岸」狀態，回合結束才真正打出大招；期間我方每消耗 1 點能量，大招倍率 +20%。"]]},
 mick:{"g":"燒血/副C","p":[["暗色","入場時自身生命值上限提高 20%。\n我方全體累積損失血量達到 5000／15000／25000 時，我方爆擊率增加 35／45／55%，溢出的爆擊率轉為爆擊傷害。"],["償還","每回合我方失去血量累積到 2500 時，我方全體各獲得 1 顆償還子彈。"]],"s":{"mkS1":"進入三回合的預備。","mkS2":"造成單體自身生命值 ×18% 物理傷害。\n我方全體各獲得 2 顆穿甲子彈。","mkUlt":"造成單體自身最大生命值 ×30% 物理傷害。\n我方累積損失血量超過 5000／15000／25000 時，倍率增加 2／5／10%。"},"t":{"償還子彈":"攻擊時消耗，追加米克生命值 ×18% 物理傷害，並使我方全體失去 10% 生命值、爆擊率增加 30%，持續兩回合。","穿甲子彈":"攻擊時消耗 1 顆，穿透增加 32%。","預備":"每回合開始恢復自身最大生命值 ×10% 的血量，生命值上限提高 10%，可以疊加；每回合結束失去 10% 生命值，並追擊自身生命值 ×22% 物理傷害。"}},
 mitalan:{"g":"技能/輸出/追擊","p":[["巴黎之夢","開局獲得 1 層築夢。\n每回合結束時消耗 1 層築夢發動夢擊；有額外的築夢時多消耗 1 層，倍率提高到 225%。"],["晚安","每消耗 1 層築夢，獲得 1 層寫實夢境。"]],"s":{"miS1":"造成單體基礎攻擊力 ×175% 物理傷害，並消耗所有寫實夢境。\n消耗 1 層築夢發動夢擊，夢擊爆擊時獲得 1 層築夢。","miS2":"獲得 2 層築夢，並進入睡夢。","miUlt":"進入兩回合強化：\n創意構建溫暖不再進入睡夢，直接獲得 5 層築夢。\n雲中之物與回合結束時，多消耗 1 層築夢再發動一次夢擊。"},"t":{"夢擊":"追擊單體，造成基礎攻擊力 ×195% 物理傷害。","寫實夢境":"每層使雲中之物倍率增加 10%，最多 30%。","睡夢":"本回合無法再行動，下回合解除。期間回合結束或隊友追擊時，獲得 2 層築夢。","築夢":"發動夢擊時消耗。","夢痕":"整場戰鬥都不會消失。"},"c":[["天賦1 改寫——巴黎之夢的追擊倍率變成 220%，有額外築夢時倍率提高到 270%。","每累積一層寫實夢境，觸發一次天賦1（巴黎之夢追擊）；寫實夢境每層倍率加成改為 +20%（最多 60%）。","技能1 雲中之物造成的傷害倍率統一變成 220%（本體與追擊）。","大招期間爆率與爆傷 +25%；技能2 強化時（不睡覺）獲得的築夢從 5 層變成 9 層。"]],"h":[["巴黎夢遊",["隊友打出追擊時，消耗 1 層築夢跟著發動一次夢擊，倍率 220%。每次行動最多 4 次，睡夢中也會觸發。","沒有進入睡夢時，隊友每追擊 2 次獲得 1 層築夢。","獲得夢痕：每發動一次夢擊獲得 1 層，每層使夢擊倍率提升 3%，最多 20 層。","讓世界與我共享的強化由兩回合變為三回合，期間每次行動最多跟隨的夢擊由 4 次變為 6 次。","夢痕上限 20 → 40 層，夢擊的爆擊傷害提升 30%。"]]]},
 mors:{"g":"增益/副輸出/大招","p":[["賦予相應","自身每消耗 1 層技術記憶，獲得 1 點大招點，並轉為 1 層活用記憶。"],["賦予者","每回合開始獲得 2 層技術記憶。"]],"s":{"msS1":"造成單體基礎攻擊力 ×195% 魔法傷害。\n獲得 1 層技術記憶。","msS2":"敵方全體防禦力減少 25%、抗暴率減少 15%，持續兩回合。","msUlt":"造成全範圍基礎攻擊力 ×275% 魔法傷害，本次攻擊爆擊傷害增加 50%。\n消耗所有技術記憶。"},"t":{"技術記憶":"消耗時，每層獲得 1 點大招點與 1 層活用記憶。","抗暴率":"減少時，我方對其爆擊率增加。","活用記憶":"每層使我方全體大招傷害提升 1%，最多 30%。"}},
 morse:{"g":"輸出/輔助/子彈","p":[["穩定投資","自身每次追擊後，我方全體獲得 1 顆升級子彈。"],["火藥庫","我方每消耗一次子彈，自身獲得 1 層成果，最多 8 層。"]],"s":{"moS1":"自身獲得 3 顆追擊子彈。","moS2":"指定一名隊友獲得 3 顆美妙子彈。沒有指定時給攻擊力最高的隊友。","moUlt":"消耗自身所有子彈，每顆造成全範圍基礎攻擊力 ×60% 物理傷害，最多 8 次。"},"t":{"升級子彈":"下一次攻擊時消耗，技能倍率增加 20%。","成果":"每層爆擊傷害增加 3%。","美妙子彈":"每回合開始消耗 1 顆，該隊友傷害提升 15%，持續一回合。","追擊子彈":"每回合開始消耗 1 顆，追擊單體，造成基礎攻擊力 ×180% 物理傷害。"}},
 moss:{"g":"能量點數/治療","p":[["回聲","自身技能改由能量序列自動施放。\n我方每消耗 1 點能量，自身治療量提升 1%，最多 30%。\n我方每次獲得治療時，能量角色傷害提升 10%，持續一回合，不可疊加。"],["破解","我方打出的能量點數累積到 15／30／45／60 時，全體攻擊力增加 3／6／9／12%。"]],"s":{"mxS1":"消耗 2 點能量。\n我方全體生命值上限提高 8%，持續兩回合，並恢復基礎攻擊力 ×100% 的血量。","mxS2":"消耗 2 點能量。\n敵方全體造成的傷害減少 20%、防禦力減少 10%，整場有效。","mxUlt":"累積消耗 6 點能量後可以釋放，不消耗點數。\n造成單體基礎攻擊力 ×400% 物理傷害。\n持續三回合：我方每消耗一次能量，恢復我方全體基礎攻擊力 ×35% 的血量。"},"t":{"能量序列":"由左到右消耗全隊共用的能量，自動施放能量角色的技能，放完一輪還有能量就從頭再來。每回合提供兩張 1～4 點的能量卡。"}},
 napo:{"g":"反傷/生存/輔助","p":[["選擇性","隊伍中有土屬性或水屬性隊友時，入場獲得 1 點大招點。"],["振奮","我方防禦力增加 30%，處在反傷時再獲得 20% 免傷。\n自身被攻擊時，自動釋放一次波波“鴿”。"]],"s":{"nbS1":"我方全體獲得兩回合的反傷，土屬性與水屬性隊友防禦力再增加 25%。\n主動釋放時獲得 1 點大招點。","nbS2":"造成全範圍基礎攻擊力 ×200% 物理傷害。\n敵方造成的傷害減少 25%，持續兩回合。","nbUlt":"恢復我方全體基礎攻擊力 ×350% 的血量，並各獲得 2 層秘笈。"},"t":{"反傷":"反彈受到傷害的 45%。","秘笈":"傷害提升 35%，土屬性與水屬性隊友再增加 20% 穿透。每次攻擊後消耗 1 層。"}},
 pearl:{"g":"燃燒/大招/範圍/輸出","p":[["斧頭下的秘密","攻擊燃燒達到 10／20／30 層的敵人時，自身物理傷害提升 15／20／25%。"],["主宰者","自身免疫持續傷害。\n自身每攜帶 5 層燃燒，穿透增加 5%，最多 25%。"]],"s":{"prS1":"造成單體基礎攻擊力 ×175% 物理傷害，並給予敵人 4 層燃燒。\n敵人帶有燃燒時，本次攻擊爆擊率增加 15%。\n自身燃燒達到 3 層時消耗 3 層，本次攻擊爆擊傷害增加 15%。","prS2":"自身獲得 5 層燃燒。\n持續兩回合：每回合開始再獲得 2 層燃燒，防禦力增加 20%。","prUlt":"造成全範圍基礎攻擊力 ×550% 物理傷害。\n消耗自身最多 10 層燃燒，每層倍率增加 15%。\n把目標最多 10 層燃燒轉移到自身。"},"t":{"燃燒":"每層於回合結束造成基礎攻擊力 ×30% 物理傷害，最多 30 層。敵人回合開始時消耗 3 層，超過 20 層時消耗翻倍。"}},
 raykon:{"g":"力場/追擊/物理","p":[["磁電體質","每回合開始獲得 5 點電荷。\n我方每注入 20 點力場，自身再獲得 5 點電荷。電荷最多 80 點。\n蓄電可以疊加三層。\n每次追擊疊加一層超時代發電，最多 60 層。"],["轉換場","入場時注入 10 點力場，每回合結束再注入 5 點力場。\n力場階數越高，碎鐵與磁爆越強。\n力場處在三階時，磁爆獲得磁場干擾。"]],"s":{"rkS1":"造成單體基礎攻擊力 ×250% 物理傷害。\n自身獲得持續三回合的導電，並注入 10 點力場。","rkS2":"我方群體獲得持續三回合的萬磁。\n每當我方注入 10 點力場，我方全體獲得一層磁充力，最多 25 層。\n獲得 15 點電荷，自身獲得一層蓄電，並注入 10 點力場。","rkUlt":"造成單體基礎攻擊力 ×2000% 物理傷害。\n自身獲得持續三回合的磁爆通換術。\n獲得 10 點電荷，自身獲得一層蓄電，並注入 20 點力場。"},"t":{"兩磁半阻":"增益與傷害不為同類型時，數值衰減 50%。","力場":"我方共用的能量，30／65／100 點進入一／二／三階。二階三回合內沒有升上三階、或三階滿兩回合後，都會退回 30 點。","導電":"自身追擊造成的傷害提升 30%（碎鐵與磁爆都是追擊）。","碎鐵":"追擊單體，基礎攻擊力 ×150% 物理傷害。力場未開／一／二／三階時，每輪連續發動 2／3／4／5 次；二階起爆擊率 +20%，三階再穿透 +30%。","磁充力":"每層使物理傷害提升 4%。首次施放磁瓶充能後開始累積，持續整場戰鬥。","磁場干擾":"本次碎鐵每攻擊一次，磁爆倍率提高 30%，最多計算 15 次，使磁爆以 750% 結算。電荷的加成另外計算。","磁爆":"碎鐵結束後的最後一擊，基礎攻擊力 ×300% 物理傷害，同樣受力場二階、三階加成。力場三階時改為攻擊全體。","磁爆通換術":"自身的大招、追擊與技能互相享有彼此的增益，非同類型的增益會獲得兩磁半阻。","萬磁":"大招傷害提升 15%，攻擊力提升 20%。","蓄電":"最多三層。本回合雙方行動結束後，消耗全部蓄電與電荷：每層發動一輪碎鐵，全部結束後每層再發動一次磁爆，每層享有同一份電荷加成。力場三階、三層時共 15 次碎鐵與 3 次磁爆。已滿三層時再次獲得，改為獲得 10 點電荷。","超時代發電":"每層使我方全體的技能傷害與大招傷害提升 1%，持續整場戰鬥。","電荷":"發動碎鐵與磁爆時全部消耗。每 10 點使每次碎鐵倍率 +30%、磁爆倍率 +80%。"},"h":[["永磁線圈",["電荷上限 80 → 100。新增「剩磁」：蓄電釋放後，保留本次消耗電荷的三成，並立即獲得一層蓄電。","碎鐵倍率 150% → 200%，磁爆倍率 300% → 450%；每 10 點電荷的加成，碎鐵 +30% → +40%、磁爆 +80% → +110%。","懸針倍率 250% → 350%，導電的追擊傷害 +30% → +50%；磁瓶充能獲得的電荷 15 → 25 點。","入場注入的力場 10 → 20 點，每回合結束注入 5 → 10 點；磁充力每層物理傷害 +4% → +5%。","萬鐵歸位倍率 2000% → 3000%；兩磁半阻的衰減 50% → 25%。蓄電上限 3 → 4 層，萬鐵歸位獲得的蓄電 1 → 2 層。"]]]},
 samik:{"g":"輸出/群體/大招","p":[["再現","自身每累積釋放兩次大招，立刻再釋放一次，本次爆擊傷害增加 50%。"],["知識萃取","我方每釋放一次大招，轟炸派對倍率增加 50%，最多 500%，整場有效。"]],"s":{"skS1":"造成單體基礎攻擊力 ×175% 魔法傷害。\n給予敵人 2 層萃取。","skS2":"造成單體基礎攻擊力 ×175% 魔法傷害。\n自身獲得專注。","skUlt":"造成全範圍基礎攻擊力 ×600% 魔法傷害，選定的敵人倍率再增加 150%。\n下一次大招返還 1 點大招點。"},"t":{"專注":"對大招選定的敵人，大招傷害提升 30%。","萃取":"我方攻擊該敵人時消耗 1 層，攻擊者獲得 1 點大招點。"}},
 sarah:{"g":"燃燒/薪火/輔助/生存","p":[["紅刀","解鎖薪火，每回合開始獲得 2 層薪火。\n我方任一隊友被攻擊時，消耗 2 層薪火自動釋放戰地天使，每回合最多兩次。\n每次自動釋放獲得 1 點大招點；大招點已滿時改為獲得 1 層蓄勢待發。"],["救援精神","每回合獲得 1 層救護之心。\n自身攻擊時消耗所有救護之心，轉成等量的曙光。\n我方處在護盾下時，獲得 20% 免傷。"]],"s":{"saS1":"給予我方全體基礎攻擊力 ×175% 的護盾，可以疊加，並清除各一層減益。\n之後我方處在護盾下時，傷害提升 15%。\n薪火超過 45 層時，再多清除一層減益。","saS2":"造成單體基礎攻擊力 ×175% 魔法傷害，並給予敵人 5 層燃燒。\n我方薪火超過 50 層時，倍率增加 125%。","saUlt":"造成全範圍基礎攻擊力 ×350% 魔法傷害，並給予敵人 3 層燃燒。\n本次攻擊爆擊傷害增加 35%。\n薪火超過 30 層時，我方攻擊力增加 25%，持續三回合，並獲得 5 層光暈。"},"t":{"光暈":"攻擊敵人時，1 層光暈轉成 1 層燃燒。","救護之心":"自身攻擊時全部消耗，轉成曙光。","曙光":"每層使我方全體爆擊率增加 7%，最多 49%，整場有效。","燃燒":"每層於回合結束造成基礎攻擊力 ×30% 物理傷害，最多 30 層。敵人回合開始時消耗 3 層，超過 20 層時消耗翻倍。","蓄勢待發":"滿 2 層時，自動釋放大招。","薪火":"我方共用，自身的薪火沒有上限，並隨敵方身上的燃燒總層數變化。"}},
 semira:{"g":"輸出/單體/爆發","p":[["紀錄儀表","擁有 10 格靈光，每施放一次技能獲得 1 格。\n每消耗 1 格靈光，自身爆擊傷害增加 7%，持續到回合結束。"],["儲存裝置","回合結束時，儲存本回合沒有施放的技能，每儲存一個獲得 1 格靈光。"]],"s":{"smS1":"造成單體基礎攻擊力 ×155% 魔法傷害，本次攻擊爆擊率增加 20%。\n在釋放靈性中打出時，每打出一發，倍率再疊加 10%。","smS2":"造成兩位敵人基礎攻擊力 ×120% 魔法傷害。\n給予敵人兩回合的裂痕。\n額外儲存一次距離，每回合一次。","smUlt":"本回合爆擊率增加 25%。\n依序打出儲存的技能，每打出一個消耗 1 格靈光，直到沒有儲存或靈光用完。"},"t":{"儲存":"保留技能，等釋放靈性時一次打出。","裂痕":"魔法防禦減少 20%。","靈光":"釋放靈性打出儲存的技能時消耗，最多 10 格。"}},
 sos:{"g":"技能/大招/輸出","p":[["激昂之心","技能視為大招，享有大招增益。\n自身每有 1 點大招點，大招傷害提升 30%。"],["以身入局","入場獲得 2 點大招點。\n每放完一次技能獲得 1 點脈絡，最多 4 點。"]],"s":{"soS1":"造成單體基礎攻擊力 ×200% 魔法傷害，本次攻擊爆擊率增加 35%。\n連續行動時，每連續一次倍率增加 10%。","soS2":"自身獲得 3 層視野和 1 點大招點。","soUlt":"造成單體基礎攻擊力 ×500% 魔法傷害。\n消耗脈絡擴充大招點上限，並進入四回合的熱烈。"},"t":{"熱烈":"魔法傷害提升 25%，每回合第一次技能不消耗點數，每回合可以出手三次。期間大招點鎖定，不會消耗，也不能釋放大招；結束時清空。","脈絡":"釋放大招後消耗，每點使大招點上限增加 1 點，持續三回合。","視野":"技能傷害提升 35%，每次攻擊後消耗 1 層。"}},
 stone:{"g":"主C/反擊","p":[["沙盤推演","進場時我方全體獲得土木保護。\n每回合記錄敵方攻擊我方的次數，下回合開始時，以 10 減去次數得到交付日。\n次數超出 10 次的部分，每次獲得 1 層延期，持續一回合。"],["地脈","敵方每攻擊一次獲得 4 層地脈、我方每攻擊一次獲得 2 層、敵方沒有攻擊時獲得 10 層，最多 40 層。\n自身每次反擊命中時，給予敵人 1 層沉陷，最多 40 層。"]],"s":{"stS1":"進入三回合的開工日。\n每回合結束，對敵方全體發動交付程序。","stS2":"造成單體基礎攻擊力 ×250% 物理傷害，視為反擊。\n自身獲得 6 層工程進度，敵方每攻擊一次減少 1 層。回合結束時：\n還有剩餘：下回合自身反擊爆擊傷害增加 45%。\n被打完：下回合我方全體獲得 35% 免傷與超出交付。","stUlt":"只需 3 點大招點，自身大招點上限也只有 3 點。\n進入兩回合的大地工程，並獲得加速工程。\n期間土木保護的免傷翻倍，由 35% 提高到 70%。\n期間施放替代工程不會打出，改為本回合大招額外反擊 1 次、反擊倍率增加 30%。"},"t":{"交付日":"每天使反擊傷害提升 20%，至少提升 40%，持續一回合。","交付程序":"反擊全範圍，造成基礎攻擊力 ×220% 物理傷害。","加速工程":"每回合的交付程序額外反擊一次，並附加本回合反擊傷害 ×25% 的傷害。","土木保護":"永久獲得 35% 免傷。","地脈":"每層使反擊傷害提升 3%，獨立相乘。達到 10／20／30／40 層時，加速工程的額外反擊變成 2／3／4／5 次。","大地工程":"自身大招傷害提升 12%，反擊享有大招增益。","工序":"每層使交付程序倍率增加 25%，最多 5 層，持續到開工日結束。","延期":"每層自身爆擊傷害增加 10%、爆擊率增加 5%。","沉陷":"每層物理防禦減少 1%，永久。","超出交付":"我方攻擊力增加 30%。","開工日":"期間每當我方攻擊、我方反擊或敵方攻擊時，獲得 1 層工序。"},"h":[["地基塑造",["地脈最高等級變成 50，在 50 大招反擊次數為 8。並且在地脈達到 30 層時，自身獲得「趕工」，可以連續三次行動。","工序倍率提升為 35%。交付程序倍率提高為 250%。","替代工程倍率提升為 300%。工程期間增加倍率提高為 50%。","沙盤推演提升為 交付×30%，最少有 60%。土木保護新增效果：我方處於該效果下反擊穿透 +10%。","工程建構提升為持續三回合。自身大招傷害增益 +24%。"]]]},
 tephe:{"g":"燃燒/副C/輔助","p":[["火花","敵人燃燒達到 30 層時，自身進入火熱，整場有效。"],["魅力於此","任一敵人燃燒達到 10／20／30 層時，自身攻擊力增加 500／2000／3500 點，達成一次後整場有效。"]],"s":{"tpS1":"造成單體基礎攻擊力 ×175% 物理傷害，並給予敵人 3 層燃燒。","tpS2":"我方全體獲得三回合的超火焰。","tpUlt":"造成全範圍物理傷害，敵人每層燃燒提供基礎攻擊力 ×15%。\n給予敵方全體 5 層燃燒，目標再多 5 層。\n接下來三回合，敵人每回合開始獲得 2 層燃燒。"},"t":{"火熱":"物理傷害提升 25%，焰刀給予的燃燒層數翻倍。","燃燒":"每層於回合結束造成基礎攻擊力 ×30% 物理傷害，最多 30 層。敵人回合開始時消耗 3 層，超過 20 層時消耗翻倍。","超火焰":"攻擊敵人時給予 3 層燃燒，每人每回合觸發一次。"},"c":[["入場獲得 50 層薪火，自身變成薪火角色（我方每疊一層燃燒，泰普荷獲得一層薪火，上限 80，每多一名薪火角色 +20）。天賦1 強化——敵人燃燒達到 30 層進入「火熱」時，物理傷害 +35%，薪火效率 +25%。自身釋放大招不消耗行動格。","天賦2 改寫——泰普荷的薪火大於 30／50／70 時，我方全體攻擊 +15／25／35%，泰普荷自身再 +500／1000／2000 攻擊力。超過上限的薪火最多額外儲存 40 層，釋放大招後一口氣返回。","技能1 改為群體攻擊，給予 5 層燃燒（火熱時 10 層），打到的敵人物理防禦 -25%（兩回合）。技能2 再讓自身薪火效率 +10%（永久），超火焰期間我方爆率 +20%、爆傷 +35%。","大招改寫——立刻消耗一半薪火，造成 消耗薪火（最多 70）×35% 攻擊力的全體物理傷害，之後全體敵人 +10 層燃燒。"]]},
 ussi:{"g":"輸出/大招","p":[["創作靈感","每次釋放大招獲得 1 層創作，最多 5 層。"],["結構性文法","我方每釋放一次大招，自身爆擊率增加 4%、爆擊傷害增加 8%，最多 7 層。"]],"s":{"usS1":"造成單體基礎攻擊力 ×170% 魔法傷害。\n消耗 1 層破壞靈感，偷走敵方 1 點大招點。","usS2":"造成兩位敵人基礎攻擊力 ×150% 魔法傷害。\n消耗 1 層破壞靈感，恢復 15% 血量。","usUlt":"造成單體基礎攻擊力 ×650% 魔法傷害。\n獲得 2 層破壞靈感。"},"t":{"創作":"每層大招傷害提升 10%。","破壞靈感":"施放技能時消耗 1 層，觸發額外效果。"},"c":[["結構性文法數值翻倍（每層 8% 爆率、16% 爆傷）但只能疊五層，且由我方全體共享；疊滿五層時，我方全體釋放大招不佔行動格。","我方全體可以額外儲存四點大招點數（最多 8 點），創作靈感的大招增傷改為我方全體共享。","技能與大招打中敵人時給予一層「提煉」，並獲得一點大招點數。","開局釋放一次大招，且大招不佔行動格。\n我方全體的大招花費點數 -2。"]]},
 wenfu:{"g":"燒血/輸出","p":[["一杯之夢","每當失去 1 次生命值或是攻擊 1 次敵人，獲得 1 層品嚐，最多獲得 12 層。"],["孤獨之夢","入場時自身生命值上限提高 20%。\n受到傷害時會恢復自身最大生命值 ×6%。"]],"s":{"wS1":"造成單體基礎攻擊力 ×225% 物理傷害。\n失去當前 10% 生命值增加本次攻擊 15% 穿透，並給予敵人兩回合的重傷。","wS2":"造成兩位敵人基礎攻擊力 ×195% 物理傷害。\n失去當前 10% 生命值增加本次攻擊 15% 穿透。","wUlt":"造成全範圍基礎攻擊力 ×425% 物理傷害。\n恢復自身最大生命值 ×60% 血量，本次攻擊穿透增加 15%。"},"t":{"品嚐":"每層獲得 5% 傷害提升和 5% 防禦力。","重傷":"敵方自身恢復血量減少 60%。"},"c":[["天賦1 改寫——我方全體累積燒血量達 10000／25000／40000 時，一杯之夢進入 I／II／III 階。","一杯之夢 1／2／3 階時，生命值 +50／70／100%，大招倍率 +75／150／300%。","入場生命 +50%（取代 +20%），入場時損失一半生命；受到傷害回復最大生命 15%。當回合損失超過自身生命 25% 時獲得兩點大招。大招點滿且生命高於 30% 時，扣除當前 10% 生命自動釋放大招。","一杯之夢 1／2／3 階時，每 1000 點生命提供 25／50／75 攻擊力；技能1、2 的燒血量翻倍。"]],"h":[["第一夜的酒",["品嚐上限 7 → 12 層，每層傷害 +5% → +8%（防禦仍是 +5%）。","血紅水、水化箭倍率 185% → 280%。","受到傷害時的回復 6% → 10%；生命低於 50% 時，技能與大招穿透再 +20%。","品嚐滿層後，每失去一次生命獲得 1 點大招點（每回合最多 2 點）。","大招倍率 415% → 650%；品嚐滿層時，大招爆傷 +50%。"]],["酒已成血",["一杯之夢 I／II／III 階所需的燒血量減少 25%（10000／25000／40000 → 7500／18750／30000）。","血紅水、水化箭倍率 185% → 280%；一杯之夢 I／II／III 階時再 +20／40／60%。","受到傷害時的回復 15% → 20%；自動大招的生命門檻 30% → 15%。","品嚐回歸——每失去一次生命獲得一層品嚐，每層傷害 +4%，最多 12 層。","一杯之夢 I／II／III 階的大招倍率加成 +75／150／300% → +100／200／400%。"]]]},
 yushuxin:{"g":"中毒/治療/輔助","p":[["藥草醫學","我方血量低於 40% 時或回合結束時，消耗 1 層百草。\n受到致命傷時，立刻消耗所有百草擋下，恢復量減半。"],["草毒一體","受過百草治療的人，下回合開始獲得 1 層藥草學，最多 1 層。"]],"s":{"yxS1":"造成全範圍基礎攻擊力 ×175% 物理傷害，並給予敵人 2 層中毒，持續兩回合。\n我方每人獲得 2 層百草，最多 2 層。\n我方中毒傷害提升 15%、獲得 15% 免傷，持續兩回合。","yxS2":"下回合開始持續三回合：我方每回合多行動一次並增加 3 點點數，每人每回合可以出手三次。","yxUlt":"造成全範圍基礎攻擊力 ×600% 物理傷害，並立刻結算敵方中毒。\n我方獲得三回合的毒性理解。"},"t":{"中毒":"每層於回合結束造成基礎攻擊力 ×20% 真實傷害。","毒性理解":"中毒傷害提升 25%、中毒爆擊傷害增加 35%。","毒草":"不可清除，單一敵人最多 4 層。每層在回合結束額外結算 10% 中毒，不消耗中毒，並使其受到的真實傷害提升 10%，包含中毒。","百草":"持有時受到的所有傷害減免 30%。\n每消耗 1 層，恢復雨書欣最大生命值 ×40% 的血量。","藥草學":"攻擊敵人時消耗，給予敵人 1 層毒草。"}}
};

;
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

;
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
  fxCount++; if(!u.isAlly&&!/heal|info/.test(cls||'')){ const n=/^[-−]?([\d,]+)/.exec(String(txt).trim()); if(n) Juice.hurt(+n[1].replace(/,/g,'')); }
  const now=performance.now(), gap=110*Math.min(1,(typeof state!=='undefined'&&state.speed)||1), q=fnumNext.get(u);
  const at=q&&q.t>now?q.t:now, i=q&&q.t>now-900?q.i+1:0; fnumNext.set(u,{t:at+gap,i});
  setTimeout(()=>{ const s=stageScreen(stagePoint(u,.8)); if(!s) return;
    const f=document.createElement('div'); f.className='fnum '+(cls||''); f.textContent=txt;
    const a=actorOf(u), tint=u.isAlly?'#ffb3a7':(typeof state!=='undefined'&&state.acting&&state.acting.isAlly&&CHARS[state.acting.id]?elemCol(CHARS[state.acting.id].elem):'#fff');
    f.style.setProperty('--tint',tint);
    f.style.left=(s.x+[0,-56,56][i%3]+rnd(-6,6))+'px'; f.style.top=(s.y-[0,14,28][i%3]+rnd(-6,6))+'px'; fxAdd(f,1350); },at-now);
}
// 「誰・招式」：大的走畫面橫幅，小的寫在那個人頭上
function banner(text,color,big){
  const i=text.indexOf('・'), who=i>0?text.slice(0,i):'', word=i>0?text.slice(i+1):text;
  if(big) return Juice.band(word,who);
  const u=allies.find(a=>who&&a.name.includes(who))||state.acting, s=u&&stageScreen(stagePoint(u,1.06)); s?pop22(s.x,s.y-18*U22(),word,34,'#fff4cf'):pop22(innerWidth/2,innerHeight*.3,word,40,'#fff4cf');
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
    + (u.isAlly&&(u.adj||dsSteps(u))?`<span class="bf good">調節${ADJ_NAME[Math.min(dsSteps(u)?4:3,1+(u.adj||0)+dsSteps(u))]}</span>`:'')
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
// 全部站同一條線，我方左、敵方右；照每個人的實際寬度排，排不下整隊一起縮小（battle.gd 的 _stand）
const ground22=()=>{ const H=innerHeight/U22(); return H-(innerHeight<520?322:350)-Math.max(0,H-1080)*.35; };
const share22=u=>u.isAlly?1:u.size?u.size/2.3:u.key==='abyss'?1.5:u.boss?1.35:u.key==='slime'?.72:1;
function battleFormation(){
  const U=U22(), W=innerWidth/U, tall=Math.min(ground22()-(innerHeight<520?165:330),W*.2), px=2*11.2*Math.tan(20*Math.PI/180)/innerHeight*U, specs=[];
  const pack=enemies.length===4&&enemies[0].endless, ours=shiftOn()?[...allies].sort((a,b)=>lineIdx(b)-lineIdx(a)):allies;
  [ours,enemies].forEach(list=>{ if(!list.length) return;
    const width=u=>{ const a=actorOf(u), r=a&&a.rig?a.rig.aspect:.667; return Math.max(tall*share22(u)*(pack&&u!==enemies[0]?.62:1)*r,150); };
    const room=W*.44-30*(list.length-1), sum=list.reduce((n,u)=>n+width(u),0), k=Math.min(1,room/sum); let x=W*.03+(room-sum*k)/2+(list[0].isAlly?0:W*.5);
    list.forEach(u=>{ const w=width(u)*k, h=tall*share22(u)*(pack&&u!==enemies[0]?.62:1)*k; u.pw22=Math.max(140,Math.min(240,w));
      specs.push({uid:uidOf(u),key:u.isAlly?u.id:u.key,unit:u,face:u.isAlly?1:-1,x:(x+w/2-W/2)*px,z:0,scale:h*px}); x+=w+30; }); });
  return specs;
}

// ---------- 浮動 HUD ----------
// 狀態列：角色自己的層數在前，再來是增益（綠）與減益（橘紅）
function rowsOf(u){
  const d=u.isAlly&&CHARS[u.id], own=d&&d.res?strip(d.res(u)).split(/[・　]/).map(t=>t.trim()).filter(t=>t&&!/ 0(\/\d+)?$/.test(t)&&!/^力場|^—|^薪火/.test(t)).map(t=>({t})):[];
  return own.concat([...buffHtml(u).matchAll(/class="bf ?(\w*)">(.*?)<\/span>/g)].map(m=>({t:strip(m[2].replace('<i>',' ')),bad:m[1]==='bad'})));
}
const chipW=t=>[...t].reduce((n,c)=>n+(c>'\u2e00'?17:9.5),10);
function chipsHtml(u,room){ const L=rowsOf(u); let w=0,h=''; for(let i=0;i<L.length;i++){ const c=chipW(L[i].t); if(i&&w+c>room-(i===L.length-1?0:30)) return h+`<span class="more">+${L.length-i}</span>`; h+=`<span class="${L[i].bad?'bad':''}">${L[i].t}</span>`; w+=c+3; } return h; }
function hudSync(){
  const host=$('huds'), units=[...allies,...enemies], keep=new Set();
  units.forEach(u=>{
    const uid=uidOf(u); keep.add(uid); let el=host.querySelector(`[data-uid="${uid}"]`);
    if(!el){ el=document.createElement('div'); el.dataset.uid=uid; el.innerHTML='<div class="hit"></div><div class="pl22"><div class="nm"><b></b><span></span></div><div class="hb"><i class="tr"></i><i class="lf"></i><i class="sd"></i></div><div class="rw"><span class="ul"></span><span class="ch"></span></div></div>'; host.appendChild(el); }
    el.className=`hud ${u.isAlly?'ally':'enemy'} ${u.alive?'':'dead'} ${u.boss?'boss':''} ${state.acting===u?'acting':''}`;
    const q=s=>el.querySelector(s), hp=Math.max(0,u.hp/u.maxHp*100), pw=u.pw22||190; el.dataset.pw=pw*U22(); el.style.setProperty('--pw',pw);
    q('.nm b').textContent=u.name+(u.endless?` Lv.${u.level}`:''); q('.nm span').textContent=u.hp.toLocaleString(); q('.nm').classList.toggle('tight',(u.name.length*20+String(u.hp).length*12.5+16)>pw);
    q('.lf').style.width=q('.tr').style.width=hp+'%'; q('.hb').classList.toggle('low',u.isAlly&&hp<30); q('.sd').style.width=u.shield>0?Math.max(3,Math.min(100,u.shield/u.maxHp*100))+'%':0;
    const need=u.isAlly?ultCost(u):u.emax||0, have=u.isAlly?u.ult:u.energy||0, short=need>6;
    q('.ul').innerHTML=need?Array.from({length:short?1:need},(_,i)=>`<i class="${short?(have>=need?'on':''):i<have?'on':''}"></i>`).join('')+(short?`<b>${have}／${need}</b>`:have>need?`<b>+${have-need}</b>`:''):'';
    q('.ch').innerHTML=chipsHtml(u,pw-(need?8+(short?70:need*18):0));
    if(u.isAlly){ const full=u.alive&&need>0&&have>=need; if(full&&!u.full22&&state.turn>1){ const s=stageScreen(stagePoint(u,.35)); if(s){ pop22(s.x,s.y,'大招就緒',32,'#f0cf74'); Juice.burst(s,'#f0cf74',12,120); } } u.full22=full;
      if(!hasArt(u.id)) q('.hit').innerHTML=artBadge(u.id); }
    stageDead(u,!u.alive);
  });
  host.querySelectorAll('.hud').forEach(el=>{ if(!keep.has(el.dataset.uid)) el.remove(); });
  hudLayout();
}
// 每幀：框住角色身體，名字和血條貼在腳下
function hudLayout(){
  if(T3.mode!=='battle') return;
  document.querySelectorAll('#huds .hud').forEach(el=>{
    const a=T3.actors.get(el.dataset.uid); if(!a){ el.style.display='none'; return; }
    const top=stageScreen(stagePoint(el.dataset.uid,1.0)), foot=stageScreen(new THREE.Vector3(a.home.x,0,a.home.z)); if(!top||!foot){ el.style.display='none'; return; }
    if(el.style.display) el.style.display='';
    const h=Math.max(40,foot.y-top.y), w=h*(a.rig?a.rig.aspect:.5)*.7, x=Math.round((foot.x-w/2)*2)/2, y=Math.round(top.y*2)/2, tf=`translate(${x}px,${y}px)`;
    if(el._tf!==tf){ el._tf=tf; el.style.transform=tf; }
    if(!(Math.abs((el._w||0)-w)<2&&Math.abs((el._h||0)-h)<2)){ el._w=w; el._h=h; el.style.width=w+'px'; el.style.height=h+'px'; }
  });
}
T3.hooks.push(hudLayout);
// 腳底固定在畫面同一個高度，不管螢幕比例
const eye22=typeof THREE!=='undefined'?new THREE.PerspectiveCamera(CAMS.battle.fov,1,.1,100):null;
T3.hooks.push(()=>{ if(T3.mode!=='battle'){ T3.view=null; return; }
  eye22.position.set(...CAMS.battle.pos); eye22.lookAt(...CAMS.battle.look); eye22.updateMatrixWorld(); const y=(1-new THREE.Vector3(0,0,0).project(eye22).y)/2*innerHeight-ground22()*U22();
  if(!T3.view) T3.view={zoom:1,y,tz:1,ty:y}; T3.view.ty=y; });

;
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

;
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
