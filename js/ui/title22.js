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
