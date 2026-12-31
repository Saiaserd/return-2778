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
