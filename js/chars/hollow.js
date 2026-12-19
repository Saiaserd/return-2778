'use strict';
// 鏤空心（2.8嘉年華限定）
// 力場「階數」用 fieldStage()（曼蒂在場時保底一階）；「點數」用 state.field.pts，兩個是分開的乘區
const hollowInvade=c=>hasBuff(c,'invade');
// 腦細胞 II 階：自身爆率、爆傷各 +35%，並自帶爆率溢出轉換（超過 100% 的爆率轉成爆傷）
const hollowCrit=u=>u.id==='hollow'&&fieldStage()>=2?.35:0;
CHARS.hollow={ name:'鏤空心', ver:'2.8嘉年華限定', star:5, elem:'木', gender:'男性', tags:'力場/主C/魔法', color:'#4ade80',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['腦細胞分裂','入場我方全體處在「氣場」領域（不與其他領域衝突）：技能傷害 +15%。<br>力場 12 點・腦細胞 I 階：技能1 多打一次並無視防禦；技能2 額外獲得 7 點力場。<br>力場 24 點・腦細胞 II 階：技能無視敵人的增益（例如防禦提高）；自身爆率、爆傷各 +35%，並自帶爆率溢出轉換（超過 100% 的爆率轉為爆傷）。<br>力場 36 點・腦細胞 III 階：自身技能傷害 +25%、大招傷害 +25%。'],
    ['超現實主義','每 1 點力場提供自身 1% 技能威力。力場疊到 36 點時進入三回合倒數並鎖定點數，結束後力場重新啟動。<br>敵人生命首次低於 80%／50%／20%／倒下時，各自動施放一次技能1（每名敵人每段一次，不算行動、不給大招點）。'] ],
  res:c=>`力場 ${state.field.pts}/${fieldCap()}・腦細胞 ${['—','I','II','III'][fieldStage()]} 階${state.field.lock?`・鎖定 ${state.field.lock}`:''}${hollowInvade(c)?'・入侵':''}`,
  dmgMod(c,t,opt){
    const skill=c.casting==='skill'&&!opt.chase&&!opt.extra&&!opt.counter&&!opt.dot;
    let b=0;
    if(skill){ b+=state.field.pts*.01; if(fieldStage()>=3) b+=.25; if(hollowInvade(c)) b+=mod(c,'ultDmg')+teamUltDmg(); }
    if(opt.ult&&fieldStage()>=3) b+=.25;
    if(hollowInvade(c)) b+=.2;                       // 全屬性克制
    return b;
  },
  // 超現實主義：敵人生命跌破 80／50／20／0% 時自動施放技能1（每名敵人每段一次）
  onDamage(self,src,tgt){
    if(tgt.isAlly) return;
    const r=tgt.alive?tgt.hp/tgt.maxHp:-1, n=[.8,.5,.2,0].filter(t=>r<t||(t===0&&!tgt.alive)).length;
    const k=n-(tgt.hoTh||0); if(k<=0) return; tgt.hoTh=n;
    for(let i=0;i<k;i++) hollowAuto(self,`${tgt.name} 生命跌破 ${['80%','50%','20%','0%'][n-k+i]}`);
  },
  skills:['hoS1','hoS2'], ult:'hoUlt',
  look:{hair:['#bbf7d0','#14532d'],eye:'#16a34a',outfit:'#052e16',trim:'#4ade80',accent:'#a3e635',short:true,
    front:`<circle cx="84" cy="74" r="12" fill="none" stroke="#4ade80" stroke-width="1.5"/><path d="M76 74 q4 -8 8 0 q4 8 8 0" fill="none" stroke="#a3e635" stroke-width="1.5"/>
    <circle cx="84" cy="74" r="4" fill="none" stroke="#bbf7d0" stroke-dasharray="2 2"/>`} };

// 自動施放技能1（不算行動、不給大招點）
function hollowAuto(c,why){
  react(()=>{ if(!c.alive||!E().length) return; log(`🧠 ${c.name} ${why}，自動施放【記憶的堅持】`); vfxCast(c,'hoS1'); banner('鏤空心・自動 記憶的堅持',CHARS.hollow.color);
    const prev=c.casting; c.casting='skill'; SKILLS.hoS1.use(c,true); c.casting=prev; hook('onCast',c,SKILLS.hoS1,false,true); });
}
// 技能共用：腦細胞 I 階無視防禦、II 階無視增益
// 技能1：目標生命低於 80%／50%／20% 時技能傷害 +10／25／50%（取最高一段）
const hollowLowHp=e=>{ const r=e.hp/e.maxHp; return r<.2?.5:r<.5?.25:r<.8?.1:0; };
function hollowHit(c,e,mult,label,lowHp){
  const st=fieldStage();
  return dealDamage(c,e,mult,{type:'magic',ignoreDef:st>=1,ignoreBuffs:st>=2,dmgBonus:lowHp?hollowLowHp(e):0,label});
}

Object.assign(SKILLS,{
  hoS1:{ name:'記憶的堅持', attack:true,
    desc:()=>`全體 攻擊×155% 魔法傷害，消耗 3 點力場（鎖定中或自動施放時不消耗）；敵人生命低於 80%／50%／20% 時技能傷害 +10／25／50%。腦細胞 I 階起每名敵人打兩次且無視防禦。`,
    use(c,auto){ const n=fieldStage()>=1?2:1;
      E().forEach(e=>{ for(let i=0;i<n&&e.alive;i++) hollowHit(c,e,1.55,n>1?`第 ${i+1} 擊`:'',true); });
      const f=state.field; if(!auto&&f.lock<=0&&f.pts>0){ const k=Math.min(3,f.pts); f.pts-=k; floatText(c,`力場 -${k}`,'info'); } } },
  hoS2:{ name:'形象的叛逆', attack:true, oncePerTurn:true,
    desc:()=>`全體 攻擊×165% 魔法傷害。只打到一名敵人時獲得 7 點力場；兩名以上時每名敵人 4 點（最多 10 點）。腦細胞 I 階起再額外 +7 點。每回合限一次。`,
    use(c){ const es=E(), n=es.length; es.forEach(e=>hollowHit(c,e,1.65));
      let g=n===1?7:Math.min(10,n*4); if(fieldStage()>=1) g+=7;
      addField(g); floatText(c,`力場 +${g}`,'info'); } },
  hoUlt:{ name:'入侵腦細胞', attack:true,
    desc:()=>`獲得 12 點力場，並進入三回合「入侵」：自身攻擊視為全屬性克制（傷害 +20%），技能傷害也吃得到大招增傷。放完大招後自動施放一次技能1（不耗行動點、不給大招點）。`,
    use(c){ addField(12); addBuff(c,{key:'invade',name:'入侵',turns:3,good:true}); log(`🧠 ${c.name}【入侵腦細胞】力場 +12，進入入侵狀態`);
      hollowAuto(c,'大招後'); } },
});
