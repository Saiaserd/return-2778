'use strict';
// 巴德翻開手稿，將書頁收束成一枚批閱印章。
Object.assign(ANIM,{
 'bard:ask':{dur:.76,keys:[[0,{}],[.22,{head:.14,sy:.96}],[.43,{x:.09,y:.1,armLL:.12,glow:.6}],[.75,{head:-.09,skirt:.08}],[1,{}]]},
 'bard:toss':{dur:.63,keys:[[0,{}],[.24,{spine:.07,armLL:.13}],[.52,{spine:-.09,x:.095,armLL:-.17,sy:.96,glow:.7}],[1,{}]]},
 'bard:ult':{dur:2.72,keys:[[0,{}],[.15,{sy:.94,head:-.13}],[.31,{y:.18,armLL:.13,head:.08,skirt:.08}],[.48,{y:.1,head:.15,spine:.045}],[.63,{y:.23,armUL:.1,glow:.65}],[.78,{x:.15,sy:.93,head:-.09,spine:-.13,armLL:-.18,glow:1}],[.92,{x:.055,skirt:-.08}],[1,{}]]}
});
const bardPage=()=>cfTex('page',96,128,g=>{ g.fillStyle='#fff6dc'; g.fillRect(6,4,84,120); g.strokeStyle='#b98a3c'; g.lineWidth=3; g.strokeRect(6,4,84,120); g.fillStyle='#7a5a2a'; g.font='bold 22px serif'; g.fillText('考題',24,30); g.lineWidth=2; g.strokeStyle='#8d7a56'; for(let i=0;i<6;i++){ g.beginPath(); g.moveTo(16,46+i*13); g.lineTo(i%3===2?56:80,46+i*13); g.stroke(); } });
const bardPlume=()=>cfTex('plume',64,128,g=>{ const r=g.createLinearGradient(0,0,0,128); r.addColorStop(0,'#f3d08a'); r.addColorStop(1,'#7a4a20'); g.fillStyle=r; g.beginPath(); g.moveTo(32,4); g.quadraticCurveTo(62,50,34,112); g.quadraticCurveTo(4,60,32,4); g.fill(); g.strokeStyle='#4a2c12'; g.lineWidth=2.5; g.beginPath(); g.moveTo(32,10); g.lineTo(34,126); g.stroke(); });
// 書頁打轉飛向目標
function bardThrow(a,tgt,delay,life,off,onHit){ vfxLater(delay,()=>{ const b=stagePoint(tgt,.55); if(!b) return; const s=rnd2(-.5,1), w=rnd2(8,14);
  cfSprite(bardPage(),.62,life,(k,sp)=>{ sp.position.set(a.x+(b.x+off-a.x)*k,a.y+(b.y-a.y)*k+Math.sin(k*3.14)*s,a.z+(b.z-a.z)*k+.4); sp.material.rotation=k*w; sp.scale.set(.47*Math.max(.2,Math.abs(Math.cos(k*9))),.62,1); },{fade:false}); onHit&&vfxLater(life*1000,onHit); }); }
// 蓋章：大字由大縮小壓在目標身上
function bardStamp(tgt,ch,col,size=1.3){ const p=stagePoint(tgt,.6); if(p) cfSprite(cfGlyphTex(ch,col),size,.75,(k,s)=>{ s.position.set(p.x,p.y,p.z+.6); s.scale.setScalar(size*(k<.18?2.2-k/.18*1.2:1)); s.material.rotation=-.2; s.material.opacity=k<.1?k*10:k>.7?(1-k)/.3:1; },{fade:false}); }

// 書頁雙面可見，使用翻面後也能閱讀的圖紋。
const bardManuscript=()=>cfTex('bardManuscript',256,352,g=>{
  const paper=g.createLinearGradient(0,0,256,0);
  paper.addColorStop(0,'#97562a');paper.addColorStop(.23,'#ffdc91');paper.addColorStop(1,'#fff1cd');
  g.fillStyle=paper;g.fillRect(0,0,256,352);
  g.lineWidth=5;g.strokeStyle='#a36128';g.strokeRect(9,9,238,334);
  g.lineWidth=2;g.strokeRect(17,17,222,318);
  g.save();g.translate(128,96);
  for(let i=0;i<8;i++){
    g.rotate(Math.PI/4);g.beginPath();g.moveTo(0,-61);
    g.quadraticCurveTo(33,-28,0,0);g.quadraticCurveTo(-33,-28,0,-61);g.stroke();
  }
  g.restore();g.fillStyle='#a56636';
  for(let j=0;j<8;j++)for(let i=0;i<6;i++)g.fillRect(38+31*i,178+16*j,14+(i*j)%15,3);
  g.fillStyle='#be332d';g.beginPath();g.arc(186,290,24,0,7);g.fill();
  g.strokeStyle='#ffcb6e';g.beginPath();g.arc(186,290,18,0,7);g.stroke();
});
function bardBook(c){
  const a=stagePoint(c,.57),b=stagePoint(T(),.54);if(!a||!b)return;
  stagePlay(c,'bard:ult');cfSky('#361425',2.78,.8);cfFocus(a.x*.64,.18,-1.87,1.24);
  // 以書脊為軸逐頁翻開
  for(let i=0;i<12;i++){
    const page=new THREE.Mesh(new THREE.PlaneGeometry(1.23,1.68).translate(.615,0,0),
      new THREE.MeshBasicMaterial({map:bardManuscript(),side:THREE.DoubleSide,transparent:true,depthWrite:false}));
    cfFx(page,1.64,k=>{
      const t=Math.max(0,Math.min(1,k*3.2-i*.15));
      page.position.set(a.x,a.y+.36,a.z-.44+i*.012);
      page.rotation.y=-.25-2.64*t;page.rotation.x=-.2;
      page.scale.setScalar(1.34*cfFade(k));
    },90+i);
    cfSprite(bardManuscript(),.43,2.1,(k,s)=>{
      const t=Math.min(1,Math.max(0,k*2.8-1.05-i*.055)),r=Math.sin(Math.PI*k);
      s.position.lerpVectors(a,b,t);s.position.x+=Math.cos(8*k+i)*r*1.44;
      s.position.y+=Math.sin(8*k+i)*r*.6+Math.sin(t*Math.PI)*.83-.38*(1-t);
      s.material.rotation=i+k*7;
    },{aspect:.74});
  }
  vfxLater(1280,()=>{
    cfFocus(b.x*.66,.12,-1.72,1);
    cfSprite(bardPlume(),2.24,1,(k,s)=>{
      s.position.set(b.x+.7+Math.sin(k*13)*.48,b.y+2.3-1.5*k,b.z+.46);
      s.material.rotation=-.64-.2*Math.sin(k*14);
    },{aspect:.5});
  });
}
CHARFX.bard={
  stageOnly:true,get ultWait(){return vfxOn()?2120:1000;},get ultRecovery(){return vfxOn()?770:480;},
  cast:{
    bdS1(c){stagePlay(c,'bard:ask');cfFlash(cfHand(c),'#ffe996',1.1);},
    bdS2(c){stagePlay(c,'bard:toss');bardStamp(c,'✓','#fbe699',.78);},
    bdUlt:bardBook
  },
  hit(src,tgt,opt,hurt){
    const a=cfHand(src,'L'), b=stagePoint(tgt,.5); if(!a||!b) return false;
    if(opt.ult){
      bardStamp(tgt,'✗','#ff4834',2.6);
      cfPoly(b,8,'#ffbc42',{from:1.32,to:.78,life:.48});cfBurst(b,'#fbd176',28,4);
      threeShake(.48);hurt();
      aliveAllies().forEach(u=>{const p=stagePoint(u,.6);if(p)cfFlow(b,p,'#ffe6ad',8,.48);});
      return true;
    }
    if(opt.skey==='bdS1'){ cfSprite(cfGlyphTex('？','#fcd34d'),1.1,.34,(k,s)=>{ s.position.lerpVectors(a,b,k); s.position.y+=Math.sin(k*3.14)*.5; s.position.z+=.4; s.scale.setScalar(.8+k*.7); },{fade:false});
      vfxLater(340,()=>{ cfFlash(b,'#fcd34d',1.8); cfBurst(b,'#fde68a',22,3); threeShake(.22); hurt(); for(let i=0;i<3;i++) cfSprite(bardPage(),.55,1.1,(k,s)=>{ const t=i/3*6.28+k*4; s.position.set(b.x+Math.cos(t)*.95,b.y+.1,b.z+Math.sin(t)*.5+.3); },{aspect:.75}); }); return true; }   // 三張考題＝三層考驗
    if(opt.skey==='bdS2'||opt.chase){ if(opt.chase&&cfOnce('bardChase')) stagePlay(src,'bard:toss');
      for(let i=0;i<5;i++) bardThrow(a,tgt,40+i*55,.28,rnd2(-.35,.35),i===2?()=>{ hurt(); cfBurst(stagePoint(tgt,.5),'#fde68a',16,2.6); }:null); vfxLater(560,()=>{ bardStamp(tgt,'✗','#ff4b3a'); threeShake(.2); }); return true; }
    return false;
  },
};
