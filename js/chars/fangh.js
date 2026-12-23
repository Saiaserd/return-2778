'use strict';
// 方赫（2.0下半）
CHARS.fangh={ name:'方赫', ver:'2.0下半', star:5, elem:'水', gender:'男性', tags:'中毒/輔助', color:'#2dd4bf',
  hp:1000, atk:115, def:55, cr:.15, cd:.55,
  passives:[
    ['化學溶劑','我方中毒可以爆擊；我方任何攻擊命中敵人時，給敵人 2 層中毒（持續兩回合），同一人同一次行動對同一個敵人只疊一次。中毒：每層於回合結束造成 基礎攻擊×20% 真實傷害。'],
    ['平衡轉化','我方全體大招點數儲存槽 +4（可存到 8 點，一次大招仍消耗 4 點）；入場獲得一點大招點數。'] ],
  init:c=>{ c.ult=1; },
  res:c=>`敵方中毒 ${E().reduce((s,e)=>s+poisonN(e),0)}${state.fangDomain?`・領域 ${state.fangDomain}`:''}`,
  onDamage(self,src,tgt,info){ if(info.dot||!tgt.alive) return;
    const act=[state.turn,state.phase,state.actSeq,atkSeq,state.acting&&state.acting.name].join('|'), got=tgt.fhGot=tgt.fhGot||{};   // 這一次行動（多段攻擊只算一次）
    if(got[src.id]===act) return; got[src.id]=act; addPoison(tgt,2,2,self,true); },
  turnStart(c){ if(state.fangDomain>0) E().forEach(e=>addPoison(e,2,2,c)); },
  skills:['fhS1','fhS2'], ult:'fhUlt',
  look:{hair:['#99f6e4','#115e59'],eye:'#0f766e',outfit:'#f0fdfa',trim:'#14b8a6',accent:'#a3e635',short:true,
    front:`<path d="M80 66 h8 v8 l7 16 q1 4 -3 4 h-16 q-4 0 -3 -4 l7 -16z" fill="#ccfbf1" stroke="#0f766e"/><path d="M76 86 h22 l-2 6 h-18z" fill="#a3e635" opacity=".8"/>`} };

Object.assign(SKILLS,{
  fhS1:{ name:'迷幻藥劑', attack:true, desc:()=>`彈射三次 攻擊×75% 魔法傷害，被打中的敵人獲得 3 層中毒（持續兩回合），重複打中同一個敵人時每次只加 1 層。`,
    use(c){ const seen=new Set(); for(let i=0;i<3&&E().length;i++){ const t=i===0?T():pick(E()); dealDamage(c,t,.75,{type:'magic',bounce:i,label:`彈射 ${i+1}`}); addPoison(t,seen.has(t)?1:3,2,c); seen.add(t); } } },
  fhS2:{ name:'催化劑', desc:()=>`我方爆率 +25%、爆傷 +25%，持續兩回合；給敵方全體 3 層中毒（持續兩回合）。`,
    use(c){ teamBuff({key:'catalyst',name:'催化',turns:2,good:true,mods:{critRate:.25,critDmg:.25}}); E().forEach(e=>addPoison(e,3,2,c)); } },
  fhUlt:{ name:'化學得奧妙', attack:true, desc:()=>`製造三回合領域，全體 攻擊×300% 魔法傷害。領域內：中毒持續回合被鎖定（領域結束時被消耗）、中毒傷害 +15%、每回合給敵人 2 層中毒（持續兩回合）。`,
    use(c){ state.fangDomain=3; E().forEach(e=>dealDamage(c,e,3.0,{type:'magic',ult:true,label:'大招'})); log('⚗ 方赫展開化學領域（三回合）'); } },
});
