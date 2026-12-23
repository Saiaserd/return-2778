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

const flower=texture('yxFlower',g=>{
  const petal=new Path2D('M0 12C-48 -14 -31 -92 0 -104C31 -92 48 -14 0 12Z');
  const fill=g.createLinearGradient(0,0,0,-104);
  fill.addColorStop(0,'#562477'); fill.addColorStop(.6,'#a34ada'); fill.addColorStop(1,'#ffd6ff');
  for(let i=0;i<5;i++){
    g.fillStyle=fill; g.fill(petal);
    g.strokeStyle='#f2bbff'; g.lineWidth=2; g.stroke(petal); g.rotate(tau/5);
  }
  g.fillStyle=mint; g.beginPath(); g.arc(0,0,13,0,tau); g.fill();
});

const parasol=texture('yxParasol',g=>{
  for(let i=0;i<12;i++){
    g.fillStyle=i%2?'#2e9f88':'#63cab0';
    g.strokeStyle='#f4daa0'; g.lineWidth=2.5;
    const panel=new Path2D('M0 0L-26 -97Q0 -112 26 -97Z');
    g.fill(panel); g.stroke(panel);
    g.strokeStyle=mint; g.stroke(new Path2D('M-9 -84Q-2 -92 9 -84Q2 -74 -9 -84Z'));
    g.rotate(tau/12);
  }
  g.fillStyle='#f4daa0'; g.beginPath(); g.arc(0,0,8,0,tau); g.fill();
});

const rain=texture('yxRain',g=>{
  for(let i=0;i<28;i++){
    const x=(i*79)%240-120, y=(i*43)%186-120, length=21+i%7*4;
    const fill=g.createLinearGradient(x,y,x-7,y+length);
    fill.addColorStop(0,'#76ffb200'); fill.addColorStop(1,i%3===0?'#edb5ff':mint);
    g.strokeStyle=fill; g.lineWidth=1.7+i%3*.7;
    g.beginPath(); g.moveTo(x,y); g.lineTo(x-7,y+length); g.stroke();
  }
});

const mist=texture('yxMist',g=>{
  for(let i=0;i<7;i++){
    const x=(i*73)%149-76, y=(i*47)%99-49;
    const fill=g.createRadialGradient(x,y,0,x,y,50);
    fill.addColorStop(0,i%3===0?'#87d67886':'#a24bddac');
    fill.addColorStop(1,'#65409900');
    g.fillStyle=fill; g.fillRect(x-50,y-50,100,100);
  }
});

const tree=texture('yxTree',g=>{
  g.fillStyle='#132d31'; g.strokeStyle='#38574b'; g.lineWidth=1.5;
  const trunk=new Path2D('M-82 128Q-22 97 -24 48Q-26 -4 -89 -55L-90 -74Q-52 -62 -23 -25Q-10 -49 -37 -100L-22 -113Q8 -74 10 -38Q28 -62 77 -88L86 -79Q31 -39 25 8Q13 95 68 128Q14 119 -7 98Q-33 125 -82 128Z');
  g.fill(trunk); g.stroke(trunk);
  g.stroke(new Path2D('M-16 100Q3 65 -4 30Q-10 6 -35 -21M15 87Q5 46 17 15M13 -50Q-1 -73 -16 -93'));
  for(let i=0;i<14;i++){
    const x=(i*71)%219-109, y=(i*41)%79-104;
    g.fillStyle=['#183a35','#214941','#2c5346'][i%3];
    g.beginPath(); g.ellipse(x,y,28+i%4*5,15+i%3*4,i%2?.36:-.36,0,tau); g.fill();
  }
});

const sign=texture('yxShop',g=>{
  g.fillStyle='#233038'; g.strokeStyle='#7e9779'; g.lineWidth=5;
  const frame=new Path2D('M-103 82V-47L0 -107L103 -47V82ZM-82 65H82V-36L0 -82L-82 -36Z');
  g.fill(frame,'evenodd'); g.stroke(frame);
  g.stroke(new Path2D('M-82 -33H82M-82 12H82M0 -81V66M-42 -33V66M42 -33V66'));
  g.fillStyle='#aab777'; g.fill(new Path2D('M-25 30Q-27 -11 27 -15Q19 26 -25 30Z'));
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

function sprout(p,height,life,delay=0){
  sprite(leaf,p,height,life,(k,m)=>{
    const grow=1-(1-sat((k-delay)*3.6))**3;
    m.scale.set(height*(.21+.29*grow),Math.max(.01,height*grow),1);
    m.position.y+=height*grow*.36;
    m.material.rotation=-.58+.19*Math.sin(k*tau);
    m.material.opacity*=grow;
  });
}

function shower(p,life,size){
  sprite(rain,at(p,.16,.9,.58),size,life,(k,m)=>{
    m.position.y-=k*size*.48;
    m.position.x-=k*.24;
  },.72);
}

motion('yx:mortar',.76,[[.21,{armUR:-.12,armLR:.12,head:.05}],[.35,{armUR:.09,armLR:-.12,sy:.98}],[.57,{armLR:.04,glow:.32}]]);
motion('yx:parasol',.88,[[.22,{armUL:.07,armLL:-.09}],[.48,{armUL:-.15,armLL:.16,head:-.045}],[.72,{armUL:.07,glow:.36}]]);
motion('yx:grove',2.52,[[.14,{sy:.96,head:.06}],[.35,{y:.1,armUL:-.12,armUR:.12}],[.62,{glow:.65,y:.13}],[.88,{glow:.15}]]);

register('yushuxin',1.76,.72,{
  yxS1(c){
    const origin=point(c,0);
    if(!origin)return;
    stagePlay(c,'yx:mortar');
    cue(c,.21,()=>{
      const bowl=at(cfHand(c,'R')||point(c),-.08,.12,.28);
      hoop(bowl,mint,.35,.25); glow(bowl,mint,1,.24);
      foes(p=>{
        for(let i=0;i<5;i++){
          const t=(i+1)/5;
          cue(c,i*.035,()=>sprout(origin.clone().lerp(p,t).add(new THREE.Vector3(0,.04,.28)),.64+t*.83,.4));
        }
        cue(c,.16,()=>sprite(mist,at(p,0,.96,.45),2.4,.67,(k,m)=>{m.position.y+=k*.71;}));
      },0);
      cue(c,.19,()=>team(p=>orbit(p,.64,6,bowl)));
    });
  },
  yxS2(c){
    stagePlay(c,'yx:parasol');
    const top=point(c,.92);
    if(!top)return;
    const canopy=mesh(new THREE.PlaneGeometry(2.3,2.3),'#ffffff',.68,(k,m)=>{
      const open=1-(1-sat(k*4))**3;
      m.position.copy(top);
      m.position.y+=.53; m.position.z+=.29;
      m.scale.setScalar(Math.max(.01,open));
      m.rotation.set(-.96,.08,tau*k*.82);
    });
    canopy.material.map=parasol;
    cue(c,.15,()=>team(p=>{
      shower(p,.61,2.65);
      sprite(mist,at(p,0,-.34,.43),1.55,.48,(k,m)=>{
        m.position.x+=k*.7; m.position.y-=k*.27; m.material.opacity*=(1-k)**2;
      });
      glow(at(p,0,-.11,.36),mint,1.23,.48);
    }));
  },
  yxUlt(c){
    stagePlay(c,'yx:grove');
    cfSky('#0d2232',2.53,.95);
    const targets=[];
    foes(p=>targets.push(p),0);
    for(const x of [-4,0,4]){
      const p=new THREE.Vector3(x,2.9,-3.6);
      sprite(sign,p,3.6,.65,null,1,-12);
      cue(c,.32+Math.abs(x)*.044,()=>{
        sprite(tree,at(p,0,-2.9),7.4,2.13,(k,m)=>{
          const h=.02+.98*(1-(1-sat(k*3.8))**3);
          m.position.y+=h*3.2; m.scale.set(5.7,7.4*h,1);
        },1,-10);
      });
    }
    cue(c,.75,()=>targets.forEach((p,i)=>{
      for(const side of [-1,1]){
        path([at(p,side*.95,0,.32),at(p,side*.38,.76,.85),at(p,side*.85,1.50,.47),at(p,side*.28,2.22,.50)],green,.045,1.18);
        sprout(at(p,side*.55,.05,.42),2.25,1.16,i*.06);
      }
      sprite(flower,at(p,0,1.58,.7),1.7,1.03,(k,m)=>{
        m.scale.setScalar(.08+1.62*sat(k*1.7)); m.material.rotation=.35+k*.84;
      });
    }));
    cue(c,1.72,()=>{
      targets.forEach(p=>{
        const burst=at(p,0,1.45,.75);
        glow(burst,violet,2.4,.35); scatter(flower,burst,6,.43,.46,1.4);
        shower(burst,.65,3.2);
      });
      team(p=>{
        shower(p,.65,2.8);
        sprite(leaf,at(p,0,-.28,.52),.68,.72,(k,m)=>{
          m.material.opacity*=.66; m.material.rotation=-.48; m.position.y+=k*.19;
        });
      });
    });
  }
},(c,t,opt,hurt)=>{
  if(opt.skey!=='yxS1'&&opt.skey!=='yxUlt')return false;
  hurt();
},{
  cure(t,{save}){
    if(T3.mode!=='battle'||!T3.on||!vfxOn())return;
    const p=point(t);
    if(!p)return;
    if(save){
      sprite(shield,at(p,0,0,.65),1.83,.27,(k,m)=>{
        m.scale.setScalar(1.83*(.55+.45*sat(k*3))); m.position.y+=.13*k;
      });
      cue(t,.21,()=>scatter(leaf,p,5,.28,.26,.92));
      return;
    }
    orbit(p,.41,5);
    glow(at(p,0,.05,.42),mint,1.15,.43);
  }
});
})();
