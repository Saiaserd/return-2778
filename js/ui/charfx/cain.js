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
