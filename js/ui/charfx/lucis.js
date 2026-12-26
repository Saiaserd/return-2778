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
