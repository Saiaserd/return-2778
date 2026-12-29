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
