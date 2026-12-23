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
