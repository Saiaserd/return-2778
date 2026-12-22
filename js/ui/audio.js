'use strict';
// ====================== 音樂與音效（WebAudio 即時合成，沒有音檔） ======================
// bgm(name) 切換配樂、sfx(name) 播音效。瀏覽器規定要先點一下畫面才能出聲
const AU={ctx:null,on:true,name:'',step:0,next:0,last:{}};
try{ AU.on=localStorage.getItem('apwar.sound')!=='off'; }catch(e){}
const hz=n=>440*Math.pow(2,(n-69)/12);
// 每首：速度、四個和弦（MIDI 音）、琶音順序、鼓（0 無～3 最滿）
const SONGS={
  lobby:{bpm:78,ch:[[57,60,64,71],[53,57,60,67],[48,55,64,67],[55,59,62,69]],arp:[0,2,1,3,2,1,3,2],wave:'triangle',drum:0,bass:'sine',vol:.8},
  camp:{bpm:92,ch:[[50,57,62,65],[46,53,58,65],[53,57,60,67],[48,55,60,64]],arp:[0,1,2,3,2,1,2,3],wave:'triangle',drum:1,bass:'triangle',vol:.8},
  battle:{bpm:134,ch:[[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,61]],arp:[0,2,3,2,1,3,2,3],wave:'square',drum:2,bass:'sawtooth',vol:.62},
  boss:{bpm:150,ch:[[48,55,60,63],[44,51,56,60],[46,53,58,62],[43,50,55,59]],arp:[3,2,0,2,3,1,0,1],wave:'sawtooth',drum:3,bass:'sawtooth',vol:.62},
};
function auInit(){
  if(AU.ctx||!AU.on) return; const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
  const c=AU.ctx=new C(), gain=(v,to)=>{ const g=c.createGain(); g.gain.value=v; g.connect(to); return g; };
  const lim=c.createDynamicsCompressor(); lim.connect(c.destination);
  AU.master=gain(.55,lim); AU.music=gain(.3,AU.master); AU.fx=gain(.5,AU.master);
  const d=c.createDelay(1), fb=gain(.36,d), wet=gain(.4,AU.music); d.delayTime.value=.33; d.connect(fb); d.connect(wet); AU.echo=d;
  AU.noise=c.createBuffer(1,c.sampleRate,c.sampleRate); const x=AU.noise.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1;
  AU.next=c.currentTime+.1; setInterval(auTick,60);
}
function tone(t,f,len,vol,type,out,to){
  const c=AU.ctx, o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.02,len*.2)); g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g); g.connect(out); o.start(t); o.stop(t+len+.02); return g;
}
function hiss(t,len,vol,freq,out,type='bandpass'){
  const c=AU.ctx, s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(); s.buffer=AU.noise; f.type=type; f.frequency.value=freq;
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+len); s.connect(f); f.connect(g); g.connect(out); s.start(t,Math.random()*.5); s.stop(t+len);
}
function auTick(){
  const c=AU.ctx, S=SONGS[AU.name]; if(!AU.on||document.hidden||!S||c.state!=='running'){ AU.next=Math.max(AU.next,c.currentTime+.05); return; }
  AU.next=Math.max(AU.next,c.currentTime);
  const dt=60/S.bpm/4, M=AU.music, v=S.vol, hard=S.drum>1;
  while(AU.next<c.currentTime+.18){
    const n=AU.step++, t=AU.next, bar=Math.floor(n/16), ch=S.ch[bar%4], k=n%16; AU.next+=dt;
    if(k===0) ch.forEach(x=>tone(t,hz(x),dt*16,.05*v,'sine',M));                                                        // 襯底和弦
    if(k%2===0) tone(t,hz(ch[S.arp[k/2]]+12),dt*(hard?2.2:5),(hard?.035:.075)*v,S.wave,M).connect(AU.echo);             // 琶音
    if(bar%8>=4&&k%4===0&&!(k===12&&bar%2)) tone(t,hz(ch[(bar+k/4)%4]+24),dt*5,.04*v,'triangle',M).connect(AU.echo);    // 後半段加主旋律
    if(hard?k%2===0:k%8===0) tone(t,hz(ch[0]-12),dt*(hard?1.8:7),.11*v,S.bass,M);
    if(S.drum===1&&k===0||hard&&(k%(S.drum===3?4:8)===0||k===10)) tone(t,130,.16,.5*v,'sine',M,42);                      // 大鼓
    if(hard&&k%8===4) hiss(t,.14,.22*v,1900,M);
    if(hard&&k%2===1||S.drum===1&&k%4===2) hiss(t,.035,.06*v,8500,M,'highpass');
  }
}
function bgm(name){ if(AU.name===name) return; AU.name=name; AU.step=0; if(AU.ctx) AU.next=AU.ctx.currentTime+.25; }
const SOUNDS={
  camelotBell:(t,o)=>{
    tone(t,158,1.45,.2,'sine',o);
    tone(t,316,1.02,.09,'sine',o);
    tone(t,421,.77,.06,'triangle',o);
  },
  camelotClash:(t,o)=>{
    hiss(t,.17,.22,3300,o,'highpass');
    tone(t,126,.24,.22,'triangle',o,55);
    tone(t,902,.18,.11,'sine',o,610);
  },
  boilerLatch:(t,o)=>{
    tone(t,520,.087,.14,'triangle',o,271);
    hiss(t,.09,.14,2100,o,'highpass');
  },
  boilerVent:(t,o)=>{
    hiss(t,.52,.29,3000,o,'highpass');
    tone(t,155,.42,.12,'triangle',o,330);
  },
  boilerHammer:(t,o)=>{
    tone(t,96,.27,.31,'sine',o,32);
    tone(t,463,.18,.11,'triangle',o,156);
    hiss(t,.26,.24,1060,o);
  },
  click:(t,o)=>tone(t,880,.07,.12,'sine',o,1320),
  card:(t,o)=>{ hiss(t,.09,.18,3200,o); tone(t,520,.08,.1,'triangle',o,780); },
  hit:(t,o)=>{ hiss(t,.12,.4,900,o); tone(t,190,.13,.35,'square',o,60); },
  crit:(t,o)=>{ hiss(t,.2,.6,1500,o); tone(t,320,.2,.4,'sawtooth',o,50); tone(t,1500,.16,.12,'triangle',o,2400); },
  hurt:(t,o)=>{ hiss(t,.14,.35,420,o); tone(t,120,.18,.4,'sine',o,45); },
  heal:(t,o)=>[0,4,7,12].forEach((n,i)=>tone(t+i*.05,hz(76+n),.28,.1,'sine',o)),
  ult:(t,o)=>{ tone(t,90,.9,.4,'sawtooth',o,700); hiss(t,.9,.22,2600,o); [0,7,12,16].forEach((n,i)=>tone(t+.55+i*.04,hz(62+n),.8,.12,'triangle',o)); },
  win:(t,o)=>[[60,0],[64,.14],[67,.28],[72,.42],[76,.42],[79,.42]].forEach(([n,d])=>tone(t+d,hz(n),.9,.18,'triangle',o)),
  lose:(t,o)=>[[57,0],[53,.3],[50,.6],[45,.9]].forEach(([n,d])=>tone(t+d,hz(n),.9,.2,'triangle',o)),
  reward:(t,o)=>[0,4,7,11,14].forEach((n,i)=>tone(t+i*.06,hz(79+n),.35,.1,'sine',o)),
};
// 同一種音效 70 毫秒內只響一次，多段攻擊才不會爆音
function sfx(k){ if(!AU.on||!AU.ctx||AU.ctx.state!=='running'||!SOUNDS[k]) return; const t=AU.ctx.currentTime; if(t-(AU.last[k]||-1)<.07) return; AU.last[k]=t; SOUNDS[k](t,AU.fx); }
const auLabel=()=>document.querySelectorAll('.sndBtn').forEach(b=>{ b.textContent=AU.on?'♪ 開':'♪ 關'; b.setAttribute('aria-pressed',String(AU.on)); });
function auToggle(){ AU.on=!AU.on; try{ localStorage.setItem('apwar.sound',AU.on?'on':'off'); }catch(e){}
  if(AU.on){ auInit(); if(AU.ctx) AU.ctx.resume(); } if(AU.master) AU.master.gain.value=AU.on?.55:0; auLabel(); }
document.querySelectorAll('.sndBtn').forEach(b=>b.onclick=auToggle); auLabel();
document.addEventListener('pointerdown',()=>{ auInit(); if(AU.ctx&&AU.ctx.state==='suspended') AU.ctx.resume(); });
document.addEventListener('click',e=>{ const b=e.target.closest('button,.card'); if(b) sfx(b.closest('#hand')?'card':'click'); },true);

// ---------- 接到畫面與戰鬥 ----------
const _auScreen=showScreen; showScreen=function(n){ _auScreen(n); bgm({camp:'camp',maze:'camp',game:'battle'}[n]||'lobby'); };
const _auSpawn=spawnWave; spawnWave=function(i){ _auSpawn(i); bgm(enemies.some(e=>e.boss)?'boss':'battle'); };
const _auFloat=floatText; floatText=function(u,txt,cls){ _auFloat(u,txt,cls); if(cls==='info') return; sfx(cls==='heal'?'heal':u.isAlly?'hurt':/crit/.test(cls||'')?'crit':'hit'); };
const _auCut=vfxCutin; vfxCutin=function(...a){ _auCut(...a); sfx('ult'); };
const _auOver=gameOver; gameOver=function(win){ _auOver(win); sfx(win||isEndless()?'win':'lose'); bgm('lobby'); };
