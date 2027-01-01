'use strict';
// 標題畫面（3022）：年份往上跑，另一顆星球越靠越近，數到 2778 那一刻撞上黑太陽。
// 畫法和 Godot 版一樣；碎塊形狀在 assets/title/shapes.js（從 Godot 匯出）。
// 三層：gl＝天空與海面（著色器）、layer＝殘骸＋星球＋數字（畫好後交給 gl，海面才照得到）、front＝人影、浮石、前景岩塊
const Title22=(()=>{
  const NAME='基本世界', FROM=2026, TO=2778;
  let INK=[16,32,28]; const HIGH=[207,138,28], LOW=[240,207,116], PALE=[255,244,207];
  const EMBER=[216,112,28], CRUST=[122,69,23], DARK2=[90,49,16], LIGHT2=[168,101,28];
  const AT=[.66,-.54], R2=.6, HIT=T22.hit, TAU=Math.PI*2;
  const {sin,cos,abs,min,max,hypot,PI}=Math;
  const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k], lerp=(a,b,k)=>a+(b-a)*k;
  const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, mod=(a,b)=>((a%b)+b)%b;
  const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${clamp(a)})`;
  const root=document.getElementById('title'), $c=k=>root.querySelector('.t22-'+k);
  const glc=$c('gl'), fc=$c('front'), lc=document.createElement('canvas');
  const f=fc.getContext('2d'), l=lc.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const raw=new Image(), man=document.createElement('canvas'); man.width=0; raw.src='assets/title/figure.png';
  let W=0,H=0,clock=0,hz=0,sun=[0,0],R=0,g=l,tidy=false,veil=0,busy=false,seen=false,intro=-1,enter=-1,last=0,raf=0,wait=0;
  let at22='title', was22='', rocks=[], look=[0,0], aim=[0,0], open22=9;   // at22＝現在畫哪一頁（title／lobby／page）
  let fall=0,burst=1,flash=0,shake=0,tilt=1,year=TO,soft=1,zoomIn=1;   // soft＝殘骸與前景的濃淡

  // ---------- 畫圖小工具 ----------
  const poly=(p,c)=>{ g.beginPath(); g.moveTo(p[0][0],p[0][1]); for(let i=1;i<p.length;i++) g.lineTo(p[i][0],p[i][1]); g.closePath(); g.fillStyle=c; g.fill(); };
  const line=(a,b,c,w)=>{ g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.strokeStyle=c; g.lineWidth=w; g.stroke(); };
  const dot=(p,r,c)=>{ if(r<=0) return; g.beginPath(); g.arc(p[0],p[1],r,0,TAU); g.fillStyle=c; g.fill(); };
  const at=p=>[sun[0]+p[0]*R,sun[1]+p[1]*R], disc=(p,r,c)=>dot(at(p),r*R,c);
  const spun=(shape,a,o,s)=>{ const x=cos(a),y=sin(a); return shape.map(q=>[o[0]+(q[0]*x-q[1]*y)*s,o[1]+(q[0]*y+q[1]*x)*s]); };

  // ---------- 星球 ----------
  function planets(){
    const drop=[fall,-.36*fall], zoom=lerp(1,.1,fall);
    if(!tidy){ rays(); belt(false); }
    ball(T22.big,[0,0],1,[0,0],1,INK,mix(INK,HIGH,.13));
    if(burst>0&&!tidy) for(let i=0;i<9;i++) disc([AT[0]+drop[0],AT[1]+drop[1]],R2*(1+.016*(i+1)),css(mix(HIGH,PALE,.6),.13*burst));
    ball(T22.small,AT,R2,drop,zoom,DARK2,LIGHT2);
    if(!tidy) for(const b of T22.spray){
      const far=b.far*burst+sin(clock*.4+b.a*9)*.012, s=b.s*R, p=spun(b.shape,b.a*5+clock*b.spin,at([HIT[0]+cos(b.a)*far,HIT[1]+sin(b.a)*far]),s);
      poly(p,css(mix(INK,EMBER,b.tone*.9),burst));
      if(s>R*.025) line(p[0],p[1],css(PALE,.9*min(1,burst)),max(1,s*.12));
    }
    if(flash>0) for(let i=0;i<30;i++) disc(HIT,(.12+i*.075)*(1+(1-flash)*1.5),css(PALE,.1*flash));
    if(!tidy) belt(true);
  }
  function rays(){
    for(const r of T22.rifts){ const p=r.map(at), n=p.length;
      for(let i=0;i<n-1;i++){ const k=1-i/n; line(p[i],p[i+1],css(PALE,.16*k*burst),R*.05*k); line(p[i],p[i+1],css(PALE,.85*k*burst),max(1,R*.013*k)); } }
    for(let i=0;i<11;i++){
      const a=i*2.399+.4, w=.05+.05*sin(i*5.1)**2, reach=(1.5+.9*abs(sin(i*3.7)))*(.94+.06*sin(clock*.7+i));
      for(let k=0;k<5;k++){ const d=reach*(1-k*.17); poly([at(HIT),at([HIT[0]+cos(a-w)*d,HIT[1]+sin(a-w)*d]),at([HIT[0]+cos(a+w)*d,HIT[1]+sin(a+w)*d])],css(PALE,.075*burst)); }
    }
  }
  function ball(chunks,c,r,drop,zoom,dark,light){
    const glow=.86+.14*sin(clock*.9+r*5), o=[c[0]+drop[0],c[1]+drop[1]], isBig=dark!==DARK2;
    for(let i=0;i<3;i++) disc(o,r*zoom*(1.012+i*.014),css(PALE,.2));
    disc(o,r*zoom*.985,css(mix(dark,mix(INK,EMBER,isBig?.75:.4),clamp(burst*1.5))));
    if(burst>0) for(let i=0;i<10;i++){
      const hot=.74*(1-i/10), k=hot*.35/r*.5, q=[lerp(HIT[0],c[0],k)+drop[0],lerp(HIT[1],c[1],k)+drop[1]];
      disc(q,min(hot,r*.93-hypot(q[0]-o[0],q[1]-o[1])),css(mix(HIGH,PALE,(.1+i*.1)*glow)));
    }
    for(const b of chunks){
      const k=burst, bx=sin(clock*.5+b.phase)*b.loose*.05*k, by=cos(clock*.43+b.phase)*b.loose*.05*k;
      const org=at([c[0]+(b.mid[0]-c[0])*zoom+drop[0]+b.go[0]*k+bx,c[1]+(b.mid[1]-c[1])*zoom+drop[1]+b.go[1]*k+by]);
      const fit=lerp(1,b.gap,min(1,burst))*R*zoom, turn=b.turn*k, p=spun(b.pts,turn,org,fit), n=p.length;
      let tx=HIT[0]-b.mid[0], ty=HIT[1]-b.mid[1]; const tl=hypot(tx,ty)||1; tx/=tl; ty/=tl;
      const th=min(.05,b.loose*.3)*k*R;
      if(th>1) for(let i=0;i<n;i++){ const u=p[i],v=p[(i+1)%n], dx=v[0]-u[0],dy=v[1]-u[1];
        if((dy*tx-dx*ty)*th<-6&&hypot(dx,dy)>2) poly([u,v,[v[0]+tx*th,v[1]+ty*th],[u[0]+tx*th,u[1]+ty*th]],css(mix(INK,EMBER,.62))); }
      const face=css(mix(dark,light,b.tone*.6+.4*clamp(.5-(b.mid[1]-c[1])/r*.5)));
      poly(p,face); if(burst<.02){ g.strokeStyle=face; g.lineWidth=1; g.stroke(); }
      if(!tidy) for(const m of b.marks){ const u=spun([m[1]],turn,org,fit)[0];
        if(m[0]==='road') line(u,spun([m[2]],turn,org,fit)[0],css(HIGH,.2+.2*m[3]),max(1,R*.005));
        else if(m[0]==='lamp') dot(u,R*(.004+.005*m[3]),css(mix(HIGH,PALE,m[3]),.6+.4*sin(clock*(.6+m[3])+m[3]*40)));
        else { const s=m[3]*R*zoom; dot(u,s,css(mix(dark,INK,.25))); dot([u[0]+s*.22,u[1]+s*.22],s*.78,css(mix(dark,light,.45))); } }
      if(burst>.02) for(let i=0;i<n;i++){ const u=p[i],v=p[(i+1)%n], dx=v[0]-u[0],dy=v[1]-u[1], d=hypot(dx,dy), lit=d?(dx*ty-dy*tx)/d:0;
        if(lit>.25&&d>R*.02) line(u,v,css(PALE,.85*lit*(.18+.82*min(1,b.near*1.8))),max(1,R*.009)); }
    }
  }
  function belt(front){
    for(const b of T22.belt){
      const a=b.a+clock*.05/b.r, y=sin(a); if((y>0)!==front) continue;
      const r=b.r*(.75+.25*burst), px=cos(a)*r, py=y*r*.3+b.y, c=cos(-.32), s0=sin(-.32), s=b.s*(front?1.15:.8)*R;
      const p=spun(b.shape,b.a*7+clock*b.spin,at([px*c-py*s0,px*s0+py*c]),s);
      poly(p,css(front?mix(INK,LIGHT2,b.tone*.8):mix(INK,HIGH,.35+b.tone*.3),burst));
      if(s>R*.018) line(p[0],p[1],css(PALE,.8*burst),max(1,s*.14));
    }
  }

  // ---------- 遠景殘骸、鳥、流星 ----------
  function ruins(){
    const u=H;
    for(let i=0;i<5;i++){ const t=mod(clock*(.05+.011*i)+i*.37+.2,1)*1.8; if(t>1) continue;
      const a=[W*(.18+.19*i),-u*.03], b=[a[0]-u*(.32+.05*i),hz], p=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)], d=hypot(a[0]-b[0],a[1]-b[1]), bx=(a[0]-b[0])/d, by=(a[1]-b[1])/d, k0=sin(t*PI);
      for(let k=0;k<4;k++){ const s=u*(.03+.035*k); line(p,[p[0]+bx*s,p[1]+by*s],css(PALE,.32*k0),u*(.0055-.0011*k)); }
      dot(p,u*.0045,css(mix(EMBER,PALE,.4),k0)); }
    for(const s of T22.shards){ const x=s.x*W, h=s.w*u, tip=[x+s.lean*s.h*u,hz-s.h*u], ridge=[x+h*.2,hz+2], chip=[lerp(tip[0],x+h,.42)+h*.35,lerp(tip[1],hz,.42)], c=mix(CRUST,LOW,.25+.3*s.tone);
      poly([[x-h,hz+2],tip,ridge],css(mix(c,PALE,.22))); poly([ridge,tip,chip,[x+h,hz+2]],css(mix(c,INK,.45))); }
    for(const t of T22.towers){ const bx=t.x*W, by=hz+3, ux=sin(t.lean), uy=-cos(t.lean), sx=-uy, sy=ux, h=t.w*u*.5, tall=t.h*u, on=(a,b)=>[bx+ux*a+sx*b,by+uy*a+sy*b];
      const top=on(tall-t.cut*h,h); poly([on(-u*.02,-h),on(tall+t.cut*h,-h),top,on(-u*.02,h)],css(mix(INK,LOW,.22+.38*t.far))); line(top,on(0,h),css(PALE,.35),max(1,u*.0014));
      for(let k=0;k<7;k++) if(((t.lit>>>k)&3)===0) dot(on(tall*(.15+.11*k),h*((t.lit>>>(k+9))&1?.4:-.35)),u*.0019,css(PALE,.9)); }
    for(let i=0;i<9;i++){ const row=(i+1)>>1, x=mod(.06+clock*.006-row*.017,1.15)-.05, p=[x*W,u*(.3+.012*row*(i%2?1:-1)-.02*x+.004*sin(clock+i))], s=u*(.0085-.0006*row), fl=sin(clock*5+i*1.3)*.5;
      line(p,[p[0]-s,p[1]-s*(.35+fl)],css(INK),u*.0022); line(p,[p[0]+s,p[1]-s*(.35+fl)],css(INK),u*.0022); }
  }

  // ---------- 年份：天空前是墨色，壓在黑太陽上的部分反白 ----------
  const LEAN=[-3.2,1.6,-1.2,5].map(d=>d*PI/180);
  function digits(dx,dy){
    if(calm()) return; const lob=at22==='lobby';
    const s=String(Math.round(year)).padStart(4,'0'), pad=max(96*H/1080,W*.055), fs=lob?R*.8:H*.5, cell=lob?fs*.66:(W-pad*.7-W*.365)/4, x0=lob?W/2-cell*2:W*.365;
    const put=()=>{ g.font=`900 ${fs}px "Noto Serif TC",serif`; g.textAlign='center'; g.textBaseline='alphabetic';
      for(let i=0;i<4;i++){ const w=min(cell/g.measureText('0').width,1.12); g.save(); g.translate(x0+cell*(i+.5)+dx,hz+H*(lob?.006:.012)+dy); g.rotate(LEAN[i]*tilt); g.scale(w,1.22); g.fillText(s[i],0,0); g.restore(); } };
    const fog=g.createLinearGradient(0,hz-H*.176,0,hz+H*.01); fog.addColorStop(0,css(INK)); fog.addColorStop(1,css(mix(INK,LOW,.5)));
    g.fillStyle=fog; put();
    g.save(); g.beginPath(); g.arc(sun[0],sun[1],R,0,TAU); g.clip(); g.fillStyle=css(PALE); put(); g.restore();
  }

  // ---------- 近景：人影、浮石、岩塊 ----------
  // 剪影染成墨色，朝太陽的右側留一道亮邊
  function dye(){
    const w=man.width=raw.naturalWidth, h=man.height=raw.naturalHeight, c=man.getContext('2d'), tone=(col)=>{ const k=document.createElement('canvas'); k.width=w; k.height=h; const x=k.getContext('2d'); x.drawImage(raw,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=css(col); x.fillRect(0,0,w,h); return k; };
    c.drawImage(tone(PALE),0,0); c.globalCompositeOperation='source-atop'; c.drawImage(tone(INK),-w*.012,h*.004);
  }
  function figure(){
    if(!man.width) return;
    const h=H*.3, w=h*man.width/man.height, x=W*.285-w/2, foot=H*.79, sw=man.width, sh=man.height, n=26, mh=h*.42;
    for(let i=0;i<n;i++){ const k=i/n; g.globalAlpha=.6*(1-k)**2; g.drawImage(man,0,sh*(1-(i+1)/n),sw,sh/n,x+sin(k*60+clock*2.2)*w*(.012+.03*k),foot-h*.02+mh*k,w,mh/n+1); }
    g.globalAlpha=1; g.drawImage(man,x,foot-h,w,h);
  }
  function near(){
    const u=H, deep=u-hz;
    for(const q of T22.floats){ if(q.x<=.5) continue;
      const c=[q.x*W,hz+deep*(.1+.8*q.y)+sin(clock*.9+q.p)*u*.0025], s=q.s*u*1.6;
      for(let i=0;i<2;i++){ const r=s*(1.5+1.5*mod(clock*.14+q.p+i*.5,1)); g.beginPath(); g.ellipse(c[0],c[1],r,r*.22,0,0,TAU); g.strokeStyle=css(PALE,.42*(1-(r/s-1.5)/1.5)); g.lineWidth=max(1,u*.0014); g.stroke(); }
      const w=q.tone>.5?1:-1, on=(a,b)=>[c[0]+a*s,c[1]+b*s], L=on(-1.15*w,.05), T=on(-.35*w,-.3-.45*q.a), K=on((.25+.4*q.a)*w,-.45-.5*q.a), E=on(w,.02), M=on(.15*w,.2), b=mix(INK,CRUST,.25+.6*q.tone);
      poly([L,T,M],css(mix(b,EMBER,.3))); poly([T,K,M],css(b)); poly([M,K,E],css(mix(b,INK,.6))); line(L,T,css(PALE,.6),max(1,u*.0014)); line(T,K,css(PALE,.8),max(1,u*.0016)); }
    frame(1,1); if(at22==='lobby') frame(-1,.62);
  }
  function frame(side,k){
    const u=H*k, W0=side>0?W:0;
    const edge=[[-.03,.3],[.035,.215],[.075,.235],[.125,.135],[.19,.165],[.26,.075],[.33,.088],[.43,.022],[.52,-.03]], p=edge.map(e=>[W0-side*e[0]*u,H-e[1]*u]);
    poly([...p,[W0+side*.03*u,H+40]],css(mix(INK,[0,0,0],.35)));
    for(let i=0;i<p.length-1;i++){ const a=p[i],b=p[i+1], lit=abs(b[0]-a[0])/hypot(b[0]-a[0],b[1]-a[1]);
      poly([a,b,[lerp(a[0],b[0],.35),min(H+30,lerp(a[1],b[1],.5)+u*.1)]],css(mix(INK,CRUST,.12+.3*lit*(i%2)))); line(a,b,css(mix(EMBER,PALE,.55),.35+.6*lit),u*.0028); }
  }

  // ---------- 著色器：天空＋海面 ----------
  const gl=glc.getContext('webgl',{alpha:false,antialias:false}); let U={},ok=false;
  const FS=`precision highp float;uniform vec2 view,sun;uniform float R,hz,clock,S,veil;uniform sampler2D art;
  uniform vec3 ink;const vec3 high=vec3(.812,.541,.11),low=vec3(.941,.812,.455),pale=vec3(1.,.957,.812);
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+19.)*.15;}
  vec3 scene(vec2 p){
    float h=clamp(p.y/hz,0.,1.);vec3 c=mix(high,low,smoothstep(0.,1.,h));
    vec2 d=p-sun;float r=length(d);vec2 n=d/max(r,1.);
    float ray=fbm(n*3.2+vec2(clock*.05,3.))*.75+noise(n*15.-clock*.09)*.35,reach=R*(.1+.62*ray*ray);
    c=mix(c,pale,.95*exp(-max(r-R,0.)/reach));
    float cl=fbm(vec2(p.x*S*.0016+clock*.012,p.y*S*.017)),band=smoothstep(.35,.62,h)*(1.-smoothstep(.9,1.,h));
    c=mix(c,mix(high,ink,.12),smoothstep(.56,.6,cl)*band*.6);
    c=mix(c,ink,1.-smoothstep(R-1.5,R+1.5,r));
    vec4 a=texture2D(art,clamp(p/view,.001,.999));return c*(1.-a.a)+a.rgb;
  }
  void main(){
    vec2 p=vec2(gl_FragCoord.x,view.y-gl_FragCoord.y);vec3 c;
    if(p.y<hz)c=scene(p);
    else{
      float y=(p.y-hz),k=y/(view.y-hz),X=p.x*S,Y=y*S,depth=1./(.06+k);
      float w=sin(X*.004*depth+clock*.7)*.4+sin(Y*(.16+.054*depth)-clock*1.6+sin(X*.006)*2.);
      c=scene(vec2(p.x+w*(1.5+15.*k)/S,max(0.,hz-y+w*(1.+6.*k)/S)));
      c=mix(c*.93,ink,smoothstep(0.,1.,k)*.88);
      float gt=smoothstep(.93,1.,sin(Y*.55-clock*1.1+sin(X*.013+clock*.3)*3.))*smoothstep(.55,1.,sin(X*.021+Y*.4));
      c=mix(c,pale,gt*.25*(1.-k));c=mix(pale,c,smoothstep(0.,3.,Y));
    }
    c=mix(c,mix(high,low,.6),veil);
    gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(clock))-.5)*.025,1.);
  }`;
  function setup(){
    if(!gl) return;
    const pr=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FS]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(pr,h); }
    gl.bindAttribLocation(pr,0,'a'); gl.linkProgram(pr); ok=gl.getProgramParameter(pr,gl.LINK_STATUS); if(!ok) return; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture()); for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    for(const k of ['view','sun','R','hz','clock','S','veil','ink']) U[k]=gl.getUniformLocation(pr,k);
  }
  glc.addEventListener('webglcontextlost',e=>{ e.preventDefault(); ok=false; }); glc.addEventListener('webglcontextrestored',setup);

  function resize(){
    const phone=min(innerWidth,innerHeight)<600, k=min(devicePixelRatio||1,phone?2:1.5,(phone?720:1080)/innerHeight*1.0001||1), w=max(2,Math.round(innerWidth*k)), h=max(2,Math.round(innerHeight*k));
    if(w===W&&h===H&&was22===at22) return; was22=at22; W=w; H=h; for(const c of [glc,fc,lc]){ c.width=W; c.height=H; }
    hz=H*.715; R=H*.285; const pad=max(96*H/1080,W*.055); sun=[pad+(W-pad)*.66,H*.375];
    if(at22==='lobby'){ hz=H*.6; R=min(H*.285,W*.168); sun=[W/2,hz-R*.88]; rocks.forEach(seat); }
    if(at22==='sea'){ hz=H*.66; R=min(H*.4,W*.24); sun=[W*.35,hz-R*.86]; }
    if(at22==='page'){ hz=H*.667; R=H*.47; sun=[W*.455,H*.44]; }
  }
  function draw(){
    resize(); still22='';
    const jx=sin(clock*71)*shake*H*.012, jy=sin(clock*83+1)*shake*H*.012;
    g=l; l.setTransform(1,0,0,1,0,0); l.clearRect(0,0,W,H); l.lineCap='butt';
    l.globalAlpha=soft; l.save(); l.translate(jx*.5,jy*.5); ruins(); l.restore(); l.globalAlpha=1;
    const core=at(HIT); l.save(); l.translate(jx+core[0]-look[0]*H*.006,jy+core[1]); l.scale(zoomIn,zoomIn); l.translate(-core[0],-core[1]); planets(); l.restore();
    digits(-jx,-jy); if(at22==='lobby') rocks.forEach(rock);
    if(ok){ gl.viewport(0,0,W,H); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lc); gl.uniform2f(U.view,W,H); gl.uniform2f(U.sun,...sun); gl.uniform1f(U.R,R); gl.uniform1f(U.hz,hz); gl.uniform1f(U.clock,clock); gl.uniform1f(U.S,1080/H); gl.uniform1f(U.veil,at22==='page'?.5:at22==='sea'?.12:0); gl.uniform3f(U.ink,...INK.map(v=>v/255)); gl.drawArrays(gl.TRIANGLES,0,3); }
    g=f; f.clearRect(0,0,W,H); if(!ok) f.drawImage(lc,0,0);
    if(calm()) return; if(at22==='title') figure(); f.globalAlpha=soft; near(); f.globalAlpha=1;
    if(enter>=0){ const r=hypot(max(core[0],W-core[0]),max(core[1],H-core[1]))*min(1,enter)**3; if(r>0){ const e=f.createRadialGradient(...core,r,...core,r+H*.09); e.addColorStop(0,css(PALE)); e.addColorStop(1,css(PALE,0)); f.fillStyle=e; f.fillRect(0,0,W,H); } }
  }

  // 戰鬥的背景：同一片天空和黑太陽，安靜一點、退到後面。星球只畫一次，天空和海面會動
  let still22='', t22=0;
  function backdrop(){
    if(!ok) return null; const k=min(1,960/innerWidth), w=Math.round(innerWidth*k), h=Math.round(innerHeight*k), old=[W,H,hz,sun,R,burst,fall], now=performance.now(); clock+=min(.1,(now-t22)/1000); t22=now;
    W=w; H=h; hz=h*.52; R=min(h*.33,w*.2); sun=[w/2,hz-R*.8]; burst=.8; fall=0; const ink0=INK; INK=[94,58,16];
    if(glc.width!==w||glc.height!==h){ glc.width=w; glc.height=h; still22=''; }
    gl.viewport(0,0,w,h);
    if(still22!==w+'x'+h){ still22=w+'x'+h; lc.width=w; lc.height=h; g=l; const t0=tidy; tidy=true; planets(); tidy=t0; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lc); }
    gl.uniform2f(U.view,w,h); gl.uniform2f(U.sun,...sun); gl.uniform1f(U.R,R); gl.uniform1f(U.hz,hz); gl.uniform1f(U.clock,clock); gl.uniform1f(U.S,1080/h); gl.uniform1f(U.veil,.6); gl.uniform3f(U.ink,...INK.map(v=>v/255)); gl.drawArrays(gl.TRIANGLES,0,3);
    [,,hz,sun,R,burst,fall]=old; INK=ink0; W=H=0; was22=''; return glc;      // W=H=0：回標題時重新量大小
  }

  // ---------- 進場與轉場 ----------
  const back=k=>1+2.70158*(k-1)**3+1.70158*(k-1)**2, spring=k=>k<=0?0:k>=1?1:2**(-10*k)*sin((k*10-.75)*TAU/3)+1;
  function settle(){ intro=-1; fall=0; burst=1; flash=0; shake=0; tilt=1; year=TO; soft=1; zoomIn=1; seen=true; busy=false; root.classList.remove('t22-intro'); }
  function step(dt){
    clock+=dt;
    if(at22==='lobby'){ open22+=dt; burst=.3+.7*(1-2**(-10*min(1,open22/1.5))); rocks.forEach(b=>b.heat+=((b.want||0)-b.heat)*(1-Math.exp(-dt*12)));
      const t=matchMedia('(hover:hover)').matches?aim:[sin(clock*.35)*.5,sin(clock*.27)*.2]; look[0]+=(t[0]-look[0])*(1-Math.exp(-dt*4)); look[1]+=(t[1]-look[1])*(1-Math.exp(-dt*4)); const e=document.getElementById('lbHero'); if(e) e.style.transform=`translate(${(-look[0]*1.3).toFixed(2)}vh,${(-look[1]*.4).toFixed(2)}vh)`; return; }
    if(calm()) return;
    if(intro>=0){ intro+=dt; const a=clamp(intro/3), b=intro-3;
      year=lerp(FROM,TO,a**3); fall=1-a**3; shake=.25*(a>=1?1:2**(10*a-10)); burst=0; soft=0; tilt=0;
      if(b>0){ const q=clamp(b/1.1), n=1-clamp((b-.05)/.9); burst=max(0,back(q)); flash=b<.05?b/.05:clamp(1-(b-.05))**2; shake=b<.05?1:n*n; soft=clamp(b/.9); tilt=spring(b/.9); }
      if(b>1.1) settle(); }
    if(enter>=0){ enter+=dt; const q=min(1,enter)**3; zoomIn=1+.9*q; burst=1+.6*q; if(enter>=1){ enter=-1; leave(); } }
  }
  function leave(){
    settle(); const v=document.createElement('div'); v.className='t22-veil'; document.body.appendChild(v); showLobby(); root.classList.remove('t22-go');
    requestAnimationFrame(()=>requestAnimationFrame(()=>v.classList.add('out'))); setTimeout(()=>v.remove(),900);
  }
  function loop(now){
    raf=0; if(!on22()) return; raf=requestAnimationFrame(loop);
    if(document.hidden||now-last<wait) return;
    const dt=min(.25,(now-last)/1000||0); last=now;   // 手機很慢時也照真實時間演，入口才不會晚出現
    const t=performance.now(); step(dt); draw();
    if(!on22()) return;
    wait=performance.now()-t>10||calm()?30:0;                 // 手機畫不動就改成一秒 30 張
  }
  const on22=()=>document.body.classList.contains('mode-'+({title:'title',lobby:'lobby',page:'heroes',sea:'sortie'})[at22]), calm=()=>at22==='page'||at22==='sea';   // calm＝安靜的背景頁：只有天空、星球和海
  function move(page,host){ at22=page; host.prepend(glc,fc); const p=calm(); fc.style.display=p?'none':''; still22=''; tidy=p; INK=page==='sea'?[132,78,20]:p?[94,58,16]:[16,32,28]; settle(); }
  // ---------- 大廳：被撞飛的碎塊＝入口 ----------
  // 每塊：{el 按鈕, word, seed, at 相對黑太陽, size}，單位是畫面高（或寬的 .565，取小的）
  function seat(b){ const u=min(H,W*.565), k=innerHeight/H; b.c=[sun[0]+b.at[0]*u,sun[1]+b.at[1]*u]; b.w=b.size[0]*u; b.h=b.size[1]*u;
    Object.assign(b.el.style,{left:(b.c[0]-b.w/2)*k+'px',top:(b.c[1]-b.h/2)*k+'px',width:b.w*k+'px',height:b.h*k+'px'}); }
  function chip(b){ let n=b.seed*7919; const rnd=()=>{ n=(n+0x6D2B79F5)|0; let t=Math.imul(n^n>>>15,1|n); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }, rr=(a,z)=>a+(z-a)*rnd();
    b.face=[]; b.flat=[]; b.tones=[]; b.bits=[]; b.t=b.seed*2.1; b.heat=0;
    for(let i=0;i<11;i++){ const a=TAU*(i+rr(-.3,.3))/11, far=i%2?rr(.8,1):rr(.98,1.24), q=rr(.66,.78); b.face.push([cos(a)*.5*far,sin(a)*.5*far]); b.flat.push([cos(a)*.5*far*q,sin(a)*.5*far*q]); b.tones.push(rnd()); }
    for(let i=0;i<16;i++){ const k=rnd(); b.bits.push({k:.52+k*.75,side:rr(-.42,.42)*(1.1-k*.7),s:rr(.02,.075)*(1.15-k),a:rnd()*TAU,tone:rnd()}); } }
  function rock(b,i){
    const k=clamp((open22-.35-i*.14)/.95), out=k>=1?1:k<=0?0:back(k), hit=at(HIT), h=b.h, w=b.w, heat=b.heat, c=[lerp(hit[0],b.c[0],out)-look[0]*H*.013,lerp(hit[1],b.c[1],out)+sin((clock+b.t)*.8)*h*.035];
    let fx=hit[0]-b.c[0], fy=hit[1]-b.c[1]; const fl=hypot(fx,fy)||1; fx/=fl; fy/=fl; const a=((b.tilt+sin((clock+b.t)*.55)*1.2)*(1-heat)+(1-out)*150)*PI/180, z=(1+.07*heat)*lerp(.15,1,clamp(out));
    if(k<=0) return; g.save(); g.translate(...c); g.rotate(a); g.scale(z,z);
    for(const q of b.bits){ const x=fx*w*q.k-fy*h*q.side, y=fy*w*q.k+fx*h*q.side, r=q.s*w; poly([0,1,2].map(j=>{ const e=q.a+clock*.2+TAU*j/3+j*.3; return [x+cos(e)*r,y+sin(e)*r]; }),css(mix(INK,EMBER,q.tone))); }
    const top=b.face.map(p=>[p[0]*w,p[1]*h]), flat=b.flat.map(p=>[p[0]*w,p[1]*h]), n=top.length;
    const lit=j=>{ const m=(j+1)%n, x=(b.face[j][0]+b.face[m][0])/2, y=(b.face[j][1]+b.face[m][1])/2, d=hypot(x,y)||1; return (x*fx+y*fy)/d; };
    for(let j=0;j<n;j++){ const m=(j+1)%n, v=clamp(lit(j)*.75+.2+(b.tones[j]-.5)*.5), cold=mix(mix(INK,EMBER,v*.95),PALE,max(0,v-.75)*1.6); poly([top[j],top[m],flat[m],flat[j]],css(mix(cold,mix(EMBER,PALE,.25+v*.6),heat))); line(top[j],flat[j],css(INK,.55),h*.012); }
    poly(flat,css(mix(INK,PALE,heat)));
    for(let j=0;j<n;j++){ const m=(j+1)%n, v=lit(j); line(flat[j],flat[m],css(PALE,clamp(.18+v*.5,.1,.7)),h*.012); line(top[j],top[m],css(PALE,clamp(.25+v*.9,.2,1)),h*(.012+.016*max(v,0))); }
    for(let i=0;i<3;i++){ let p=[clamp(fx*w*.42-fy*h*.26*(i-1),-w*.4,w*.4),clamp(fy*w*.42+fx*h*.26*(i-1),-h*.3,h*.3)]; for(let j=0;j<3;j++){ const e=.6*((j+i)%2?1:-1), q=[p[0]-(fx*cos(e)-fy*sin(e))*h*.09,p[1]-(fx*sin(e)+fy*cos(e))*h*.09]; line(p,q,css(EMBER),h*.022*(1-j*.28)); p=q; } }
    g.font=`900 ${h*.4}px "Noto Serif TC",serif`; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=css(mix(PALE,INK,clamp((heat-.4)*5))); g.fillText(b.word,0,h*.02);
    if(b.dot){ dot([w*.3,-h*.3],h*.07,css(EMBER)); dot([w*.3,-h*.3],h*.035,css(PALE)); }
    g.restore();
  }
  function lobby(host,list){ if(!rocks.length){ rocks=list; rocks.forEach(b=>{ chip(b); const h=v=>()=>{ b.want=v; if(still) draw(); }; b.el.addEventListener('pointerenter',h(1)); b.el.addEventListener('pointerleave',h(0)); b.el.addEventListener('focus',()=>{ if(b.el.matches(':focus-visible')) b.want=1; }); b.el.addEventListener('blur',h(0)); });
      host.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse') aim=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1]; }); }
    move('lobby',host); if(still){ open22=9; draw(); return; } open22=0; burst=.3; run(); }
  function page(host){ move('page',host); burst=.9; soft=0; if(still) draw(); else run(); }
  function sea(host){ if(at22==='sea'&&on22()&&raf) return; move('sea',host); burst=.9; soft=0; if(still) draw(); else run(); }
  function run(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(loop); } }
  function open(){
    if(at22!=='title'){ move('title',root); }
    root.classList.remove('t22-go');
    if(still){ settle(); draw(); return; }
    if(!seen){ busy=true; intro=0; root.classList.add('t22-intro'); }
    run();
  }
  function go(){ if(busy) return; if(still){ showLobby(); return; } busy=true; enter=0; root.classList.add('t22-go'); }
  addEventListener('resize',()=>{ if(still&&on22()) draw(); });
  const skip=e=>{ if(intro>=0&&document.body.classList.contains('mode-title')){ e.preventDefault(); e.stopPropagation(); settle(); } };
  addEventListener('click',skip,true); addEventListener('keydown',skip,true);
  setup(); raw.onload=()=>{ dye(); if(still) draw(); }; document.fonts?.load('900 100px "Noto Serif TC"','0123456789基本世界').then(()=>still&&draw());
  return {open,go,backdrop,lobby,page,sea};
})();

;
'use strict';
// ====================== 畫面切換：標題／戰鬥／結算 ======================
let picked=[];
try{ const s=JSON.parse(localStorage.getItem('w3022.team')||'[]'); if(Array.isArray(s)) picked=s.filter(id=>CHARS[id]).slice(0,TEAM_SIZE); }catch(e){}
try{ JSON.parse(localStorage.getItem('w3022.crystal')||'[]').forEach(id=>CRYSTALS[id]&&crystalOn.add(id)); }catch(e){}
try{ JSON.parse(localStorage.getItem('w3022.crystalAlt')||'[]').forEach(id=>CRYSTALS[id]&&CRYSTALS[id].alt&&crystalAlt.add(id)); }catch(e){}

function showScreen(name){
  document.body.className=document.body.className.replace(/\bmode-\w+/g,'').trim()+' mode-'+name;
  stageCam(name==='game'?'battle':name);
  if(name!=='game') $('huds').innerHTML='';
}

// ---------- 標題 ----------
function showTitle(){
  showScreen('title');
  stageSetActors([]);
  Title22.open();
}
$('tStart').onclick=()=>Title22.go();
$('tRules').onclick=()=>$('rules').classList.add('show');

// ---------- 戰鬥 ----------
function startBattle(){
  if(!picked.length) return;
  try{ localStorage.setItem('w3022.team',JSON.stringify(picked)); }catch(e){}
  showScreen('game');
  T3.actors.forEach((a,uid)=>stageDrop(uid));
  $('log').innerHTML='';
  allies=picked.map(makeAlly);
  battleStart();
  $('overlay').classList.remove('show');
  state.turn=1; state.wave=0; state.phase='wave';
  spawnWave(0); if(STAGES[stageKey].onStart) STAGES[stageKey].onStart();
  B22.cards.forEach(el=>el.remove()); B22.cards.clear(); Object.assign(B22,{list:[],held:null,chosen:null,peek:null,over:null,turnKey:'',pts:null,drag:false}); stageSky22();
  log(`隊伍：${allies.map(a=>a.name).join('、')}`);
  log(isEndless()?`—— 怪異調查・${edCur().no} ${edCur().title} ——`:'—— 第 1 波 ——','turn');
  say(isEndless()?'「這隻打不死！每點傷害就是一分，分數越高牠越兇，看你能撐到哪。」':`「好，觀眾帶了 ${allies.map(a=>a.name).join('、')} 上場。」`);
  startPlayerTurn(false);
}
$('endTurn').onclick=()=>{ B22.chosen=null; skipSlot(); };
// 怪異調查：自己收手結算（按兩下確認）
let settleT=0;
const settleReset=()=>{ clearTimeout(settleT); settleT=0; $('settleBtn').textContent='結算'; };
$('settleBtn').onclick=()=>{ if(state.phase!=='plan'||!isEndless()) return;
  if(!settleT){ $('settleBtn').textContent='再按一次結算'; settleT=setTimeout(settleReset,2500); return; }
  settleReset(); state.plan=[]; gameOver(false); };
$('speedBtn').onclick=()=>{ state.speed=state.speed===1?.5:state.speed===.5?.25:1; $('speedBtn').textContent=`速度 ×${1/state.speed}`; };
$('logBtn').onclick=()=>$('logPanel').classList.toggle('open');
$('rulesBtn').onclick=()=>$('rules').classList.add('show');
document.addEventListener('keydown',e=>{
  if(!document.body.classList.contains('mode-game')){ if(e.key==='Escape') ['rules','quest'].forEach(k=>$(k).classList.remove('show')); return; }
  if(document.querySelector('.modal.show')){ if(e.key==='Escape') $('rules').classList.remove('show'); return; }
  if(e.key==='Escape') $('logPanel').classList.remove('open');
  key22(e); if(e.key==='Escape') $('rules').classList.remove('show'); });

// ---------- 結算 ----------
const _gameOver=gameOver;
gameOver=function(win){
  _gameOver(win);
  if(win) allies.filter(a=>a.alive).forEach((a,i)=>setTimeout(()=>stagePlay(a,'victory'),i*120));
  const max=Math.max(1,...allies.map(a=>a.stats.dealt));
  const team=allies.map(a=>a.name).join('、');
  $('ovTitle').innerHTML=`<small>${STAGES[stageKey].name}${STAGES[stageKey].hidden?'':`・難度 ${state.reward?state.reward.tier:1}`}</small>${win?'勝利':'全滅'}`;
  $('overlay').querySelector('.box').className='box result '+(win?'win':'lose');
  if(isEndless()){ $('ovTitle').innerHTML=`<small>${STAGES[stageKey].name}</small>挑戰結束`; $('overlay').querySelector('.box').className='box result win'; }
  $('ovText').innerHTML=`${isEndless()?endlessResultHtml():`<p class="cast">${win?`「${team}，${state.turn} 回合打穿 ${WAVES.length} 波，這行動格分配我給過！」`:`「撐到第 ${state.wave+1} 波、第 ${state.turn} 回合。配隊跟行動格都再想想。」`}</p>`}${growRewardHtml()}
    <div class="rows">${allies.map(a=>{ const s=a.stats, d=CHARS[a.id];
      return `<div class="row" style="--c:${d.color}"><div class="face">${artFace(a.id)}</div><div class="who"><b>${a.name}</b>
        <div class="dbar"><i style="width:${s.dealt/max*100}%"></i></div></div>
        <div class="nums"><span><small>傷害</small>${Math.round(s.dealt).toLocaleString()}</span><span><small>承傷</small>${Math.round(s.taken).toLocaleString()}</span>
        <span><small>治療</small>${Math.round(s.healed).toLocaleString()}</span><span><small>護盾</small>${Math.round(s.shielded).toLocaleString()}</span></div></div>`; }).join('')}
      ${glowOn()?`<div class="row glow"><div class="who"><b>餘暉（全隊共用）</b></div><div class="nums"><span><small>傷害</small>${Math.round(state.glowDealt||0).toLocaleString()}</span></div></div>`:''}</div>`;
};
$('ovRetry').onclick=()=>{ $('overlay').classList.remove('show'); startBattle(); };
$('ovBack').onclick=()=>{ $('overlay').classList.remove('show'); showSortie('team'); };

// threeInit() 與 showTitle() 在 index.html 最後呼叫（要等 modes.js、audio.js 載入）

;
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

;
'use strict';
// ====================== 出擊（3022）：先選關卡，再選隊伍。一般／征途／怪異調查／迷宮 ======================
const FOE_TONE={eternal:'#734d99',edPuppet:'#734d99',edRain:'#734d99',edClock:'#734d99',edMirror:'#734d99',edPack:'#734d99',coral:'#d97366',abyss:'#7a5cab',eclipseking:'#734db3',emberwolf:'#e66626',forgelord:'#e6731a',boss:'#d8701c',knight:'#a87b42',lantern:'#4d80d9',leviathan:'#5999e6',priest:'#7a5cab',slime:'#3f8fc4'};
const RANK22=['','#3f8fc4','#7a5cab','#dcae3e'];
const foeKey=k=>{ const d=ENEMY_DEFS[k]; return d.art||(d.fallback&&!hasArt(k)?d.fallback:k); }, foeTone=k=>FOE_TONE[k]||'#7a5cab', foeImg=k=>`<img src="${artUrl(foeKey(k))}" alt="" draggable="false">`;
const foes22=w=>[...new Set(w.flat())].sort((a,b)=>ENEMY_DEFS[a].maxHp-ENEMY_DEFS[b].maxHp);
const names22=l=>{ const n={}; l.forEach(k=>n[k]=(n[k]||0)+1); return Object.keys(n).map(k=>ENEMY_DEFS[k].name+(n[k]>1?` ×${n[k]}`:'')).join('、'); };
const waves22=w=>w.map((l,i)=>`第 ${i+1} 波　${names22(l)}`);
const MODES22={stage:'關卡',camp:'征途',case:'怪異調查',maze:'迷宮'};
let mode22='stage', step22s='pick', chap22=0, node22=0, maze22='star', only22s='';
try{ const m=localStorage.getItem('w3022.mode'); if(MODES22[m]) mode22=m; }catch(e){}
let stage22=stageKey==='hard'?'hard':'normal';
const mzBestOf=m=>m==='star'?mazeBest:(mazeBests[m]||0), run22=()=>mode22==='maze'&&!!maze;
function showSortie(step='pick',mode){ if(mode) mode22=mode; step22s=run22()?'pick':step; showScreen('sortie'); stageSetActors([]); cast22=''; Title22.sea($('sortie')); renderSortie(); }
let cast22='';   // 現在站在場上的敵人；換人才重播進場
// 每種玩法：左邊的卡片、第二排、右邊的情報
const PICK22={
  stage(){ const S=STAGES[stage22], t=tierOf(stage22), most=tierOpen(stage22), f=foes22(S.waves), pay=GROWTH.win[stage22]*(1+GROWTH.tierGain*(t-1));
    return {cast:f, dusk:stage22==='hard', head:`難度 ${t}`, tag:t>=GROWTH.maxTier&&t<most?'最高難度':t===most&&t<GROWTH.maxTier?`打贏開放難度 ${t+1}`:'已通過',
      names:['normal','hard'].map(k=>{ const n=tierOpen(k); return `<button data-k="${k}" aria-pressed="${k===stage22}"><b>${STAGES[k].name}</b><small>${n>1?`已通過難度 ${n-1}`:'尚未通過'}</small></button>`; }).join(''),
      stars:Array.from({length:GROWTH.maxTier},(_,i)=>({v:i+1,label:`難度 ${i+1}`,on:i+1===t,won:i+1<most,shut:i+1>most,size:74+i*4,html:`<b>${i+1}</b>`})),
      title:`${S.name}・難度 ${t}`, sub:`星塵 ${Math.round(pay).toLocaleString()}`, foe:f[f.length-1], waves:S.waves, text:[t>1&&`敵人生命 +${Math.round((GROWTH.foeHp(t)-1)*100)}%、攻擊 +${Math.round((GROWTH.foeAtk(t)-1)*100)}%`]}; },
  camp(){ const C=CAMP[chap22]; if(!campOpen(chap22,node22)) node22=0; const N=C.nodes[node22], s=starOf(chap22,node22), ok=campOpen(chap22,node22);
    const X=[9.500,26,42.500,59,75.500,91], Y=[61,31,61,31,61,35], got=C.nodes.reduce((n,_,i)=>n+starOf(chap22,i),0);
    const road=C.nodes.slice(1).map((_,i)=>`<line x1="${X[i]}%" y1="${Y[i]}%" x2="${X[i+1]}%" y2="${Y[i+1]}%" class="${campOpen(chap22,i+1)?'ok':''}"/>`).join('');
    const seen={}, face=C.nodes.map((n,i)=>{ const l=foes22(n[1]), f=i===5?l[l.length-1]:l.reduce((a,k)=>(seen[k]||0)<=(seen[a]||0)?k:a); seen[f]=(seen[f]||0)+1; return f; });   // 每站盡量放不同的敵人
    const stop=(n,i)=>{ const f=face[i], can=campOpen(chap22,i), k=starOf(chap22,i); return `<button class="nd ${i===5?'last':''}" data-v="${i}" aria-pressed="${i===node22&&can}" style="left:${X[i]}%;top:${Y[i]}%;--e:${foeTone(f)}" ${can?'':'disabled'}><span class="nf"><span>${foeImg(f)}</span></span><b>${campId(chap22,i)} ${n[0]}</b><small>${can?'★'.repeat(k)+'☆'.repeat(3-k):'未開放'}</small></button>`; };
    return {row:CAMP.map((c,i)=>[i,c.n,i===chap22]), left:`<div class="rd"><svg class="ln">${road}</svg>${C.nodes.map(stop).join('')}<p>${C.n}　★ ${got} / ${C.nodes.length*3}</p></div>`,
      title:`${campId(chap22,node22)} ${N[0]}`, sub:`建議 Lv.${campLv(chap22,node22)}　星塵 ${campPay(chap22,node22).toLocaleString()}${s?'':'（首通 ×3）'}`, foe:foes22(N[1]).pop(), waves:N[1], shut:!ok, text:[`三星：通關、無人倒下、${campTurns(chap22,node22)} 回合內`,C.rule&&`${C.rule.n}：${C.rule.t}`,ok?`總星數 ${campTotal()} / 72`:'先通關前一章最後一關']}; },
  case(){ const C=edCur(), b=edBest(edCase); return {cast:[C.id], dusk:true, stars:ED_CASES.map((x,i)=>face(i,x.title,edBest(i)?edRank(edBest(i),i):'未調查',x.id,i===edCase)),
      title:C.title, sub:`${C.no}　${C.name}`, foe:C.id, text:[C.intro,`大招【${C.ult}】${C.s}`,`${ENDLESS.turns} 回合內累積傷害當積分，血條每打空一次威脅升一級。`], more:`<p>${b?`最高紀錄 ${b.toLocaleString()} 分`:'還沒有紀錄'}</p><span class="rks">${ED_RANKS.map(([n,v])=>{ const need=v*(C.rank||1); return `<span class="${b&&edRank(b)===n?'me':''}"><b>${n}</b><i>${need?need.toLocaleString():'參加就有'}</i></span>`; }).join('')}</span>`}; },
  maze(){ const C=MAZES[maze22], lord=m=>{ const B=m==='star'?MZ_BOSS:MAZES[m].boss, k=Object.keys(B); return B[k[k.length-1]][0]; }, first={star:'slime',forge:'forgelord',mirror:'leviathan',void:'abyss',sand:'knight',throne:'eclipseking'};
    return {cast:[...new Set([first[maze22],lord(maze22)])], stars:MAZE_ORDER.map(m=>face(m,MAZES[m].n,mzBestOf(m)>=MAZES[m].top?'通關':`${mzBestOf(m)}／${MAZES[m].top} 層`,first[m],m===maze22)),
      title:C.n, sub:`${'★'.repeat(C.stars)}　${C.top} 層`, foe:lord(maze22), text:[C.desc,C.ruleT||'沒有特殊規則','每層選一扇門，打贏選一張卡牌，生命帶到下一層。進去後不能換人。']}; },
};
// 每一波有誰：頭像＋數量
const line22=w=>`<span class="wvs">${w.map((l,i)=>{ const n={}; l.forEach(k=>n[k]=(n[k]||0)+1); return `<span class="wv"><i>${w.length>1?`第 ${i+1} 波`:'敵人'}</i>${Object.keys(n).map(k=>`<span class="wf" style="--e:${foeTone(k)}"><span>${foeImg(k)}${n[k]>1?`<em>×${n[k]}</em>`:''}</span><small>${ENEMY_DEFS[k].name}</small></span>`).join('')}</span>`; }).join('')}</span>`;
const face=(v,name,sub,foe,on)=>({v,label:name,on,won:true,size:132,tone:foeTone(foe),html:foeImg(foe),cap:`<span class="cap"><b>${name}</b><small>${sub}</small></span>`});
// 星軌：一排星球＝可以選的難度／案件／迷宮。中間最低、兩端翹起
const orbit22=l=>{ const n=l.length, x=i=>(i+.5)/n*100, dip=i=>30*((x(i)-50)/50)**2;
  return `<div class="orbit ${l[0].cap?'big':''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0Q50 100 100 0"/></svg>${l.map((c,i)=>`<button data-v="${c.v}" class="pl ${c.won?'won':''}" aria-pressed="${!!c.on}" aria-label="${c.label}" ${c.shut?'disabled':''} style="left:${x(i)}%;--d:${dip(i).toFixed(1)};--z:${c.size};${c.tone?`--e:${c.tone}`:''}"><span class="gl">${c.html}</span>${c.cap||''}</button>`).join('')}</div>`; };
// 站在海面上的敵人：最強的在中間，其他人站兩側；海面有倒影
const SPOT22=[[50,90,0],[82,64,-3.5],[17,62,-3],[34,46,-7],[67,46,-7]], SIZE22={slime:.68,lantern:.9,coral:.8,emberwolf:.72};
const cast22Html=l=>l.slice(-5).reverse().map((k,i,a)=>{ const [x,h,y]=a.length===2&&i?[80,60,-4]:SPOT22[i], z=h*(i?SIZE22[k]||1:1); return `<span class="fo" style="left:${x}%;height:${z}%;bottom:${y}%;z-index:${Math.round(9-y)};--i:${i}">${foeImg(k)}${foeImg(k).replace('<img','<img class="rf2"')}</span>`; }).join('');
const mate22=(id,i,note)=>id?`<button class="mt" data-slot="${i}" style="--e:${toneId(id)}"><span class="pf2"><span class="ar">${face22(id)}</span><span class="nb"><b>${CHARS[id].name}</b><small>${note}</small></span></span></button>`:`<button class="mt none" data-slot="${i}"><span class="pf2"><b>${i+1}</b></span></button>`;
function renderSortie(){
  const B=$('soBody'), run=run22(), squad=step22s==='team';
  $('soBack').textContent=squad?'‹ 選關卡':'‹ 大廳'; $('soTitle').textContent=squad?'編隊':'出擊'; $('soModes').hidden=squad;
  $('soModes').innerHTML=Object.entries(MODES22).map(([k,n])=>`<button data-m="${k}" aria-pressed="${k===mode22}">${n}</button>`).join('');
  const S=$('sortie'), scene=(k,dusk)=>{ S.dataset.scene=k; S.classList.toggle('dusk',!!dusk); };
  if(run){ scene('team'); return renderRun(B); } const P=PICK22[mode22]();
  scene(squad?'team':P.cast?'sea':'camp',P.dusk);
  if(squad){ const top=B.querySelector('.fl')?.scrollTop||0;
    B.innerHTML=`<div class="so sq"><div class="lf2"><nav class="r2n" data-r="kind">${kinds22(only22s)}</nav><div class="fl">${CHAR_ORDER.filter(id=>!only22s||CHARS[id].elem===only22s).map(id=>{ const n=picked.indexOf(id); return cell22(id,n>=0?'on':'',(n>=0?`<i class="no">${n+1}</i>`:'')+(crystalOn.has(id)||shapeLv(id)?`<i class="cz">${crystalOn.has(id)?'晶':''}${shapeLv(id)?'塑'+shapeLv(id):''}</i>`:'')); }).join('')}</div></div>
      <aside class="rt"><div class="sc" style="--e:${foeTone(P.foe)}"><span class="pf2"><span class="ar">${ORB22}${foeImg(P.foe)}</span><span class="nb"><b>${P.title}</b><small>${P.sub}</small></span></span></div>
        <h3>隊伍 ${picked.length}／${TEAM_SIZE}<button id="soInfo">${picked.length?'點隊員移出':''}</button></h3><div class="ms">${Array.from({length:TEAM_SIZE},(_,i)=>mate22(picked[i],i,'Lv.'+(picked[i]?lvOf(picked[i]):''))).join('')}</div>
        <button class="go22" id="soGo" ${picked.length?'':'disabled'}>${mode22==='maze'?'進入迷宮':'開戰'}</button></aside></div>`;
    B.querySelector('.fl').scrollTop=top; return; }
  const brief=`<aside class="brief"><h3>${P.head||P.title}${P.tag?`<small>${P.tag}</small>`:''}</h3><p class="pay">${P.sub}</p>${P.waves?line22(P.waves):''}<div class="ls">${P.text.filter(Boolean).map(t=>`<p>${t}</p>`).join('')}${P.more||''}</div><button class="rockgo" id="soNext" ${P.shut?'disabled':''}><span>選擇隊伍</span></button></aside>`;
  if(P.cast){ const now=P.cast.join(), fresh=now!==cast22; cast22=now;
    B.innerHTML=`<div class="sea"><div class="cast ${fresh?'fresh':''}">${cast22Html(P.cast)}</div>${P.names?`<nav class="nm2" data-r="row">${P.names}</nav>`:''}${orbit22(P.stars)}${brief}</div>`; return; }
  cast22=''; B.innerHTML=`<div class="sea"><div class="lf2"><nav class="r2n" data-r="row">${P.row.map(([v,n,on])=>`<button data-k="${v}" aria-pressed="${on}">${n}</button>`).join('')}</nav>${P.left}</div>${brief}</div>`;
}
// 正在走迷宮
function renderRun(B){
  const C=mzCfg(), ev=maze.offer&&maze.offer[0].startsWith('ev:'), tally=(o,T)=>Object.entries(o||{}).map(([k,n])=>T[k].n+(n>1?` ×${n}`:''));
  const door=(d,i)=>{ const foe=d.w&&foes22(d.w).pop(), tone=foe?foeTone(foe):d.k==='rest'?'#5f9a4c':'#dcae3e'; return `<button class="dr" data-door="${i}" style="--e:${tone}"><span class="pf2"><span class="ar">${ORB22}${foe?foeImg(foe):sym22(d.k==='rest'?'治療':'特殊')}</span><span class="tx2"><b>${MZ_DOOR[d.k][0]}</b><small>${d.w?d.w.length+' 波':'不戰鬥'}</small><span class="ls"><p>${d.k==='rest'?`不戰鬥，全隊回復 ${(C.spring||.4)*100}% 生命`:MZ_DOOR[d.k][1].replace('祝福','卡牌')}</p>${d.w?waves22(d.w).map(t=>`<p>${t}</p>`).join(''):''}</span></span></span></button>`; };
  const gift=k=>{ const e=k.startsWith('ev:')&&MZ_EVENT[k.slice(3)], b=e||BLESS[k], n=e?0:maze.bless[k]||0; return `<button class="dr" data-gift="${k}" style="--e:${RANK22[b.r]}"><span class="pf2"><span class="ar">${ORB22}${sym22(e?'特殊':b.x?'群體':'增益')}</span><span class="tx2"><b>${b.n}</b><small>${e?'命運':['','星輝','月華','日耀'][b.r]+(b.x?'・機制':'')+(n?`・Lv.${n+1}`:'')}</small><span class="ls"><p>${b.t}</p></span></span></span></button>`; };
  B.innerHTML=`<div class="so"><div class="lf2"><h3>${C.n}　第 ${maze.floor}／${C.top} 層</h3><p class="hint">${ev?'命運之門，選一項':maze.offer?'選一張卡牌':'選一扇門'}</p><div class="ds">${maze.offer?maze.offer.map(gift).join(''):maze.doors.map(door).join('')}</div></div>
    <aside class="rt"><div class="trip"><b>這趟冒險</b><small>拿到星塵 ${maze.dust.toLocaleString()}</small><span class="ls"><p>${Object.keys(maze.bless).length?'卡牌　'+Object.entries(maze.bless).map(([k,n])=>`<span title="${BLESS[k].t}">${BLESS[k].n}${n>1?` ×${n}`:''}</span>`).join('、'):'還沒有卡牌'}</p>${Object.keys(maze.curse||{}).length?`<p>詛咒　${Object.entries(maze.curse).map(([k,n])=>`${CURSE[k].n}（${CURSE[k].t}）×${n}`).join('、')}</p>`:''}${C.ruleT?`<p>${C.ruleT}</p>`:''}</span><button id="soQuit">放棄這趟冒險</button></div>
      <h3>隊伍 ${maze.team.length}／${TEAM_SIZE}</h3><div class="ms">${maze.team.map((id,i)=>mate22(id,i,`生命 ${Math.round(maze.hp[id]*100)}%`)).join('')}</div></aside></div>`;
}
$('soModes').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; mode22=b.dataset.m; try{ localStorage.setItem('w3022.mode',mode22); }catch(err){} if(mode22==='camp') campLast(); renderSortie(); };
function campLast(){ CAMP.forEach((ch,c)=>ch.nodes.forEach((_,i)=>{ if(campOpen(c,i)) [chap22,node22]=[c,i]; })); }
campLast();
$('soBack').onclick=()=>{ if(step22s==='team'){ step22s='pick'; renderSortie(); } else showLobby(); };
let sureQuit=0;
$('soBody').onclick=e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.k!=null){ const r=b.parentNode.dataset.r; if(r==='kind') only22s=b.dataset.k; else if(mode22==='stage') stage22=b.dataset.k; else{ chap22=+b.dataset.k; node22=0; CAMP[chap22].nodes.forEach((_,i)=>{ if(campOpen(chap22,i)) node22=i; }); } if(r==='kind') $('soBody').querySelector('.fl').scrollTop=0; return renderSortie(); }
  if(b.dataset.v!=null){ const v=b.dataset.v; if(mode22==='stage'){ grow.tier[stage22]=+v; growSave(); } else if(mode22==='camp') node22=+v; else if(mode22==='case') edSetCase(+v); else maze22=v; return renderSortie(); }
  if(b.id==='soNext'){ step22s='team'; return renderSortie(); }
  if(b.classList.contains('rc')){ const n=picked.indexOf(b.dataset.id); if(n>=0) picked.splice(n,1); else if(picked.length<TEAM_SIZE){ picked.push(b.dataset.id); preload22([b.dataset.id]); } else return toast(`最多 ${TEAM_SIZE} 位，先點隊員移出一位`); return renderSortie(); }
  if(b.dataset.slot!=null){ if(!run22()){ picked.splice(+b.dataset.slot,1); renderSortie(); } return; }
  if(b.dataset.door!=null){ const k=maze.doors[+b.dataset.door].k; if(mazeEnter(+b.dataset.door)) startBattle(); else{ if(k==='rest') toast(`全隊回復 ${(mzCfg().spring||.4)*100}% 生命`); renderSortie(); } return; }
  if(b.dataset.gift){ mazeTake(b.dataset.gift); return renderSortie(); }
  if(b.id==='soQuit'){ if(!sureQuit){ sureQuit=setTimeout(()=>{ sureQuit=0; if(b.isConnected) b.textContent='放棄這趟冒險'; },3000); b.textContent='確定放棄？再按一次'; return; } clearTimeout(sureQuit); sureQuit=0; maze=null; mazeSave(); return renderSortie(); }
  if(b.id==='soGo'){ if(mode22==='maze'){ try{ localStorage.setItem('w3022.team',JSON.stringify(picked)); }catch(err){} mazeNew(maze22); step22s='pick'; return renderSortie(); }
    if(mode22==='stage') setStage(stage22); else if(mode22==='camp') campSelect(chap22,node22); else{ edSetCase(edCase); setStage('endless'); } startBattle(); }
};
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&document.body.classList.contains('mode-sortie')&&!document.querySelector('.modal.show')) $('soBack').click(); });

;
'use strict';
// ====================== 任務、撤退、結算按鈕 ======================
function toast(t){ const d=document.createElement('div'); d.className='toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2200); }
// ---------- 任務 ----------
let questTab=0;
function renderQuest(){
  questDay();
  document.querySelectorAll('#quest [data-q]').forEach(b=>{ b.setAttribute('aria-pressed',String(+b.dataset.q===questTab)); b.classList.toggle('dot',questReady(+b.dataset.q)>0); });
  const list=questTab?FEATS:DAILY, box=questTab?quest.feat:quest.got;
  $('questList').innerHTML=list.map(([k,n,pay,t],i)=>{ const v=Math.min(n,questVal(questTab,k)), got=box[k+n], ok=v>=n&&!got;
    return {o:got?2:ok?0:1,h:`<div class="q ${got?'got':''}"><div><b>${t}</b><div class="qb"><i style="width:${v/n*100}%"></i></div></div><span>${v.toLocaleString()} / ${n.toLocaleString()}</span><button data-i="${i}" ${ok?'':'disabled'}>${got?'已領取':`✦ ${pay.toLocaleString()}`}</button></div>`}; }).sort((a,b)=>a.o-b.o).map(x=>x.h).join('');
  lobbyDots();
}
$('questList').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const n=questClaim(questTab,+b.dataset.i); if(n){ toast(`獲得星塵 +${n.toLocaleString()}`); sfx('reward'); renderQuest(); } };
document.querySelectorAll('#quest [data-q]').forEach(b=>b.onclick=()=>{ questTab=+b.dataset.q; renderQuest(); });
$('lbQuest').onclick=()=>{ renderQuest(); $('quest').classList.add('show'); };
$('questClose').onclick=()=>$('quest').classList.remove('show');
// ---------- 撤退（按兩下） ----------
let fleeT=0;
$('fleeBtn').onclick=()=>{ if(state.phase!=='plan') return; const b=$('fleeBtn');
  if(!fleeT){ b.textContent='再按一次'; fleeT=setTimeout(()=>{ fleeT=0; b.textContent='‹ 撤退'; },2500); return; }
  clearTimeout(fleeT); fleeT=0; b.textContent='‹ 撤退'; state.plan=[]; gameOver(false); };

// ---------- 結算按鈕依模式改變 ----------
const _modeOver=gameOver;
gameOver=function(win){
  _modeOver(win);
  const R=$('ovRetry'), B=$('ovBack'), hide=()=>$('overlay').classList.remove('show');
  B.hidden=false; R.textContent='再戰一次'; R.onclick=()=>{ hide(); startBattle(); }; B.textContent='回到編隊'; B.onclick=()=>{ hide(); showSortie('team'); };
  if(stageKey==='camp'){ const [c,i]=campAt, next=i<5?[c,i+1]:c<3?[c+1,0]:null;
    if(win&&next){ R.textContent='下一關'; R.onclick=()=>{ hide(); campSelect(...next); [chap22,node22]=next; startBattle(); }; }
    B.textContent='選關卡'; B.onclick=()=>{ hide(); [chap22,node22]=win&&next?next:[c,i]; showSortie('pick','camp'); }; }
  if(stageKey==='maze'){ R.textContent=maze?'選擇卡牌':'回到迷宮'; R.onclick=()=>{ hide(); showSortie('pick','maze'); }; B.hidden=true; }
};

;
'use strict';
// ====================== 音樂與音效（WebAudio 即時合成，沒有音檔） ======================
// bgm(name) 切換配樂、sfx(name) 播音效。瀏覽器規定要先點一下畫面才能出聲
const AU={ctx:null,on:true,name:'',step:0,next:0,last:{}};
try{ AU.on=localStorage.getItem('w3022.sound')!=='off'; }catch(e){}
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
function auToggle(){ AU.on=!AU.on; try{ localStorage.setItem('w3022.sound',AU.on?'on':'off'); }catch(e){}
  if(AU.on){ auInit(); if(AU.ctx) AU.ctx.resume(); } if(AU.master) AU.master.gain.value=AU.on?.55:0; auLabel(); }
document.querySelectorAll('.sndBtn').forEach(b=>b.onclick=auToggle); auLabel();
document.addEventListener('pointerdown',()=>{ auInit(); if(AU.ctx&&AU.ctx.state==='suspended') AU.ctx.resume(); });
document.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) sfx(b.closest('#hand')?'card':'click'); },true);

// ---------- 接到畫面與戰鬥 ----------
const _auScreen=showScreen; showScreen=function(n){ _auScreen(n); bgm({heroes:'lobby',sortie:'camp',game:'battle'}[n]||'lobby'); };
const _auSpawn=spawnWave; spawnWave=function(i){ _auSpawn(i); bgm(enemies.some(e=>e.boss)?'boss':'battle'); };
const _auFloat=floatText; floatText=function(u,txt,cls){ _auFloat(u,txt,cls); if(cls==='info') return; sfx(cls==='heal'?'heal':u.isAlly?'hurt':/crit/.test(cls||'')?'crit':'hit'); };
const _auCut=vfxCutin; vfxCutin=function(...a){ _auCut(...a); sfx('ult'); };
const _auOver=gameOver; gameOver=function(win){ _auOver(win); sfx(win||isEndless()?'win':'lose'); bgm('lobby'); };

;
'use strict';
// ====================== 手機版：戰鬥選單、加入主畫面（全螢幕 App）引導 ======================
(function(){
  // ---------- 戰鬥右上角 ☰：結算／撤退／音效／日誌／規則 ----------
  const tools=document.querySelector('#game .tools'), menu=document.createElement('button'), shade=document.createElement('div');
  menu.id='menuBtn'; menu.className='btn sm'; menu.textContent='☰'; menu.setAttribute('aria-label','選單'); menu.setAttribute('aria-expanded','false');
  shade.className='toolShade'; tools.after(shade); tools.appendChild(menu);
  const toggle=on=>{ let i=0; [...tools.children].forEach(b=>{ if(b!==menu&&b.id!=='speedBtn'&&!b.hidden) b.style.setProperty('--i',i++); });
    tools.classList.toggle('open',on); shade.classList.toggle('on',on); menu.setAttribute('aria-expanded',String(on)); };
  menu.onclick=e=>{ e.stopPropagation(); toggle(!tools.classList.contains('open')); };
  shade.onclick=()=>toggle(false);
  // 結算、撤退要再按一次確認，所以不關選單；其他按完就收起來
  tools.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b&&!['menuBtn','speedBtn','settleBtn','fleeBtn'].includes(b.id)) toggle(false); });
  new MutationObserver(()=>{ if(!document.body.classList.contains('mode-game')) toggle(false); }).observe(document.body,{attributes:true,attributeFilter:['class']});

  // 敵人很高時，名牌會被上排（直拿還有能量列）遮住：往下推到看得見
  let tick=0;
  if(typeof T3!=='undefined') T3.hooks.push(()=>{ if(T3.mode!=='battle'||!document.body.classList.contains('tb')) return;
    if(tick++%6) return;   // 讀版面高度很貴：一秒量 10 次就夠
    const top=document.querySelector('#game .top').offsetHeight+4;
    [...document.querySelectorAll('#huds .hud.enemy')].map(el=>{ const tag=el.querySelector('.tag'); return el._y==null||!tag?null:[el,Math.round(Math.max(0,top-(el._y-4-tag.offsetHeight)))]; })
      .forEach(q=>{ if(q&&q[0]._drop!==q[1]){ q[0]._drop=q[1]; q[0].style.setProperty('--drop',q[1]+'px'); } }); });

  // ---------- 版本號與更新提醒 ----------
  const ver=document.querySelector('meta[name=build]')?.content||'dev', tag=document.createElement('small');
  tag.id='verTag'; tag.textContent='版本 '+(ver==='dev'?'開發中':ver); document.getElementById('title').appendChild(tag);
  // 從背景切回來時看看有沒有新版；戰鬥中不打擾
  let seen=0;
  const check=async()=>{ if(ver==='dev'||document.hidden||Date.now()-seen<60000||document.getElementById('newVer')) return; seen=Date.now();
    try{ const t=await (await fetch(location.pathname,{cache:'no-cache'})).text(), m=/name="build" content="([^"]+)"/.exec(t); if(!m||m[1]===ver) return;
      const b=document.createElement('button'); b.id='newVer'; b.className='btn main'; b.textContent='有新版本，點這裡更新'; b.onclick=()=>location.reload(); document.body.appendChild(b); }catch(e){} };
  document.addEventListener('visibilitychange',check); setTimeout(check,3000);

  // ---------- 畫面測試：點標題右下角的版本號打開，用來找安卓上方白條的原因（找到後就刪） ----------
  tag.onclick=()=>{ if(window.barTest) return; window.barTest=1;
    const root=document.documentElement, vp=document.querySelector('meta[name=viewport]'), th=document.querySelector('meta[name=theme-color]'), vp0=vp.content, th0=th.content, box=document.createElement('div'); let last='';
    const full=()=>root.requestFullscreen({navigationUI:'hide'}), T={
      '1 取消鏡頭區延伸':()=>{ vp.content=vp0.replace(',viewport-fit=cover',''); },
      '2 離開全螢幕':()=>document.fullscreenElement&&document.exitFullscreen(),
      '3 進全螢幕':full,
      '4 取消延伸＋重進':async()=>{ vp.content=vp0.replace(',viewport-fit=cover',''); if(document.fullscreenElement) await document.exitFullscreen(); await new Promise(r=>setTimeout(r,400)); await full(); },
      '5 解除橫向鎖定':()=>screen.orientation.unlock(),
      '6 狀態列改橘色':()=>{ th.content='#e27a26'; },
      '關閉':()=>{ vp.content=vp0; th.content=th0; clearInterval(tm); box.remove(); window.barTest=0; } };
    box.id='barTest'; box.innerHTML='<pre></pre>'+Object.keys(T).map(k=>`<button>${k}</button>`).join('');
    box.onclick=async e=>{ e.stopPropagation(); const b=e.target.closest('button'); if(!b) return; last=b.textContent; try{ await T[last](); last+=' ✓'; }catch(x){ last+=' ✗ '+x.name; } show(); };
    const show=()=>{ const cs=getComputedStyle(root), v=window.visualViewport, mode=['fullscreen','standalone','minimal-ui','browser'].find(m=>matchMedia(`(display-mode:${m})`).matches);
      box.firstChild.textContent=`${ver}　${mode}　全螢幕:${document.fullscreenElement?'是':'否'}　${last}\n視窗 ${innerWidth}×${innerHeight}　外框 ${outerWidth}×${outerHeight}　螢幕 ${screen.width}×${screen.height}　可見 ${v?Math.round(v.width)+'×'+Math.round(v.height)+' y'+Math.round(v.offsetTop):'-'}\n安全區 上${cs.getPropertyValue('--st')} 右${cs.getPropertyValue('--sr')} 下${cs.getPropertyValue('--sb')} 左${cs.getPropertyValue('--sl')}　倍率 ${devicePixelRatio}　${(ua.match(/(Chrome|SamsungBrowser)\/[\d.]+/g)||[]).join(' ')}`; };
    document.body.appendChild(box); show(); const tm=setInterval(show,700); };

  // ---------- 加入主畫面 ----------
  const ua=navigator.userAgent, ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1), android=/Android/.test(ua);
  const app=navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||/; wv\)/.test(ua);
  const inApp=/\bLine\/|FBAN|FBAV|Instagram|MicroMessenger|Threads/i.test(ua), URL0='https://saiaserd.github.io/return-2778/';
  // LINE 內建瀏覽器：加這個參數會直接改用手機本來的瀏覽器開
  if(/\bLine\//i.test(ua)&&location.protocol==='https:'&&!/openExternalBrowser/.test(location.search)){ location.replace(location.pathname+'?openExternalBrowser=1'); return; }

  // ---------- 手機只玩橫向：直拿時蓋一張「請轉橫」；安卓可以直接全螢幕並鎖成橫的（iPhone 不開放網頁鎖方向） ----------
  if((ios||android)&&Math.min(screen.width,screen.height)<600){
    document.body.classList.add('phone');
    const lock=async()=>{ try{ if(!app&&!document.fullscreenElement) await document.documentElement.requestFullscreen({navigationUI:'hide'}); }catch(e){} try{ await screen.orientation.lock('landscape'); }catch(e){} };
    const turn=document.createElement('div'); turn.id='turn';
    turn.innerHTML=`<svg viewBox="0 0 120 120"><rect x="42" y="18" width="36" height="66" rx="6"/><path d="M52 76h16"/></svg><b>請把手機轉成橫的</b><p>${android?'點一下畫面可以直接切成橫向全螢幕':'轉了沒反應？從螢幕右上角往下滑，關掉「直向鎖定」'}</p>`;
    document.body.appendChild(turn);
    if(android){ turn.onclick=lock; if(!app) document.getElementById('tStart').addEventListener('click',lock);
      else{ lock();
        // manifest 不用 display:fullscreen：安卓 Chrome 會藏起狀態列卻留一條白的。改成 standalone，由這裡進全螢幕。
        // 點畫面時若畫面沒佔滿螢幕，就改成真正的全螢幕
        if(!/; wv\)/.test(ua)) addEventListener('click',()=>{ if(!window.barTest&&!document.fullscreenElement&&(screen.height-innerHeight>2||screen.width-innerWidth>2)) document.documentElement.requestFullscreen({navigationUI:'hide'}).then(lock).catch(()=>{}); },true); } }
  }
  if(app||!(ios||android)) return;
  let ask=null;
  const btn=document.createElement('button'); btn.id='installBtn'; btn.className='btn on'; btn.textContent=ios?'加到主畫面':'安裝成 App';
  document.querySelector('#title .menu').appendChild(btn);
  addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); ask=e; });
  const share='<svg viewBox="0 0 24 24"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/></svg>', plus='<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8m-4-4h8"/></svg>';
  const steps=inApp?['點畫面角落的「⋯」或分享圖示，選「用瀏覽器開啟」'+(ios?'（Safari）':''),'開好以後，再按一次這個「'+btn.textContent+'」按鈕']
    :ios?[`點 Safari 的分享圖示 ${share}（沒看到就先點網址列旁的「⋯」）`,`往下滑，選「加入主畫面」 ${plus}`,'按右上角「加入」，回到桌面點「基本世界」圖示開始玩']
    :['點瀏覽器右上角的「⋮」','選「加到主畫面」或「安裝應用程式」','回到桌面點「基本世界」圖示開始玩'];
  const box=document.createElement('div'); box.className='modal'; box.id='install';
  box.innerHTML=`<div class="box"><h2>全螢幕玩</h2>加到主畫面後，就會像一般 App 一樣開啟，沒有網址列，畫面比較大。
    <ol>${steps.map(s=>`<li>${s}</li>`).join('')}</ol>${window.top!==window?`<p class="note">先用手機瀏覽器開這個網址：<br><a href="${URL0}" target="_blank" rel="noopener" style="color:#7dd3fc">${URL0}</a></p>`:''}
    <p class="note">${ios?'主畫面版和 Safari 的存檔是分開的，建議先加好再開始玩。':'裝好之後，從桌面圖示開啟。'}</p>
    <div class="mbtns"><button class="btn main" id="installOk">知道了</button></div></div>`;
  document.body.appendChild(box);
  box.querySelector('#installOk').onclick=()=>box.classList.remove('show');
  btn.onclick=async()=>{ if(ask){ const p=ask; ask=null; try{ await p.prompt(); return; }catch(e){} } box.classList.add('show'); };
  addEventListener('appinstalled',()=>btn.remove());
})();

;
'use strict';
// ====================== 進場載入：角色和特效都準備好才開場 ======================
(function(){
  // ---------- 進場載入：角色都到齊才開場；選角時就先偷跑下載 ----------
  let box=null, t0=0, fx0=0, done=true;
  T3.hooks.push(()=>{
    if(T3.mode!=='battle'){ done=false; if(box){ box.remove(); box=null; } return; }
    if(done||!T3.actors.size) return;
    const all=[...T3.actors.values()], ok=all.filter(a=>a.rig||a.failed).length, fx=T3.warming();   // fx：還沒準備好的特效圖
    if((ok<all.length||fx)&&!box){ t0=performance.now(); fx0=0; box=document.createElement('div'); box.id='bload'; box.innerHTML=`<div class="fs">${allies.map(a=>`<div>${artFace(a.id)}</div>`).join('')}</div><div class="ln"><i></i></div><span>角色準備中…</span>`; document.body.append(box); }
    if(box) box.querySelector('i').style.width=Math.round(ok/all.length*(fx?85:100))+'%';
    if(ok===all.length&&!fx0) fx0=performance.now();
    if((ok===all.length&&(!fx||performance.now()-fx0>6000))||(box&&performance.now()-t0>15000)){ done=true; const b=box; box=null; if(b){ b.classList.add('out'); setTimeout(()=>b.remove(),400); }
      setTimeout(()=>preload(WAVES.flat()),1500); }   // 接著先載後面幾波的敵人
  });
  const got=new Set(), preload=ids=>ids.forEach(id=>{ const k=typeof artKey==='function'?artKey(id):id; if(got.has(k)) return; got.add(k); rigLoad(id).catch(()=>{}); });
  window.preload22=preload;   // 編隊頁每加一位就先下載
})();
