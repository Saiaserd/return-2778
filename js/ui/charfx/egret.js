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
