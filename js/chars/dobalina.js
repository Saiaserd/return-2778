'use strict';
// 多巴琳娜（1.7下半）＋ 2.7 晶化「月黑風高」
// 死血：設計稿以萬為單位，本作血量約 1000，門檻都乘上 HPK（1000→100、500→50、200→20）
const DB_CHUNK=1000*HPK, DB_INJECT=500*HPK, DB_ALLY=200*HPK;
const dbCrys=()=>allies.find(a=>a.id==='dobalina'&&a.crystal);
function dbConsume(n){ const k=Math.min(n,Math.floor(state.deadBlood||0)); if(k<=0) return 0;
  state.deadBlood-=k; state.dbUlt=Math.min(.45,(state.dbUlt||0)+k*.000005/HPK); return k; }   // 每點死血 0.0005%（依 HPK 換算），最多 45%
// 晶化三：失去全隊當前 15% 生命，再消耗 1000 死血、回復「消耗量×5」的生命（平均分給存活隊友）
function dbSkillCost(c){
  aliveAllies().forEach(a=>burnHp(a,.15));
  if((state.deadBlood||0)<DB_CHUNK){ log(`🩸 ${c.name} 死血不足 ${DB_CHUNK}，這次沒有回復`); return; }
  const k=dbConsume(DB_CHUNK), live=aliveAllies(), each=Math.round(k*5/live.length);
  live.forEach(a=>heal(c,a,each*(a.hpGrow||1)));   // 死血是換算過的量，回復時乘回等級增幅
  log(`🩸 ${c.name} 消耗 ${k} 死血，我方共回復 ${k*5}`);
}

CHARS.dobalina={ name:'多巴琳娜', ver:'1.7下半', star:5, elem:'光', gender:'女性', tags:'燒血/輸出', color:'#fde047',
  hp:1050, atk:120, def:55, cr:.15, cd:.6,
  passives:[
    ['真實性','入場生命上限 +15%，並獲得兩點大招點數。'],
    ['咬牙','處在大招增幅狀態時，我方任何人主動失去生命值都計算一次，自身傷害 +20%（單回合最多 15 次）。'] ],
  init:c=>{ c.bite=0; c.dbCd=0;
    if(c.crystal){ c.ult=4; }                                       // 晶化一：入場獲得四點大招點數
    else { c.maxHp=Math.round(c.maxHp*1.15); c.hp=c.maxHp; c.ult=2; } },
  battleStart(c){ if(!c.crystal) return; state.deadBlood=0; state.dbUlt=0;
    state.dbHpPct=.15; recalcAllHp(); allies.forEach(a=>a.hp=a.maxHp); log(`🩸 ${c.name}【月黑風高】我方生命 +15%，開啟死血容器`); },
  res:c=>c.crystal?`死血 ${Math.floor(state.deadBlood||0)}・大招增傷 +${pct(state.dbUlt||0)}・爆傷 +${pct(c.dbCd)}${hasBuff(c,'dbAmpSelf')?'・🌙增幅':''}`
    :`咬牙 ${c.bite}/15${hasBuff(c,'dbAmpSelf')?'・🌙增幅':''}`,
  // 隊伍左方的死血容器
  gauge:c=>c.crystal?`<div class="dbGauge" title="死血：我方每失去 1 點生命 +1。回合結束時每滿 ${DB_CHUNK} 點消耗一次，換成我方大招傷害（目前 +${pct(state.dbUlt||0)}，最多 45%）">
      <b>死血</b><i style="height:${Math.min(100,(state.deadBlood||0)/(DB_CHUNK*5)*100)}%"></i><span>${Math.floor(state.deadBlood||0)}</span><small>大招 +${pct(state.dbUlt||0)}</small></div>`:'',
  onTeamHpLoss(self,who,n){ if(self.crystal) state.deadBlood=(state.deadBlood||0)+n; },
  turnStart(c){ c.bite=0;
    if(c.crystal&&hasBuff(c,'dbAmpSelf')){ state.deadBlood=(state.deadBlood||0)+DB_INJECT; addUlt(c,1); log(`🌙 ${c.name} 增幅期間：注入 ${DB_INJECT} 死血、大招點 +1`); } },
  onAnyHpLoss(self){ if(!self.crystal&&hasBuff(self,'dbAmpSelf')&&self.bite<15) self.bite++; },
  // 晶化四：增幅期間隊友行動，消耗 200 死血讓自己爆傷 +1%（最多 15%）
  onCast(self,user,sk,isUlt,passive){
    if(!self.crystal||passive||user===self||!hasBuff(self,'dbAmpSelf')||self.dbCd>=.15) return;
    if(dbConsume(DB_ALLY)>=DB_ALLY){ self.dbCd=Math.min(.15,self.dbCd+.01); self.permCritDmg=self.dbCd; }
  },
  dmgMod:c=>c.crystal?0:c.bite*.2,
  endTurn(c){
    // 晶化二：每回合依死血每滿 1000 點提高一次大招傷害
    if(c.crystal){ const n=Math.floor((state.deadBlood||0)/DB_CHUNK); if(n>0&&(state.dbUlt||0)<.45){ const k=dbConsume(n*DB_CHUNK); log(`🩸 ${c.name}【死血】消耗 ${k}，我方大招傷害 +${pct(state.dbUlt)}`); } }
    if(!hasBuff(c,'dbAmpSelf')||!E().length) return;
    log(`🌙 ${c.name}【破碎的月亮】回合結束追擊`); anim(c,'lunge'); banner('多巴琳娜・追擊 破碎的月亮',CHARS.dobalina.color);
    E().forEach(e=>dealDamage(c,e,2.95,{chase:true,label:'破碎的月亮'})); chaseEvent(c);
  },
  skills:['dbS1','dbS2'], ult:'dbUlt',
  look:{hair:['#fef3c7','#ca8a04'],eye:'#7c2d12',outfit:'#1c1917',trim:'#facc15',accent:'#ef4444',
    front:`<path d="M84 30 A12 12 0 1 0 92 52 A9 9 0 1 1 84 30Z" fill="#fde047"/><path d="M86 36 L82 44 L88 46" stroke="#1c1917" stroke-width="1.2" fill="none"/>`} };

Object.assign(SKILLS,{
  dbS1:{ name:'好手段', attack:true, desc:c=>c&&c.crystal?`【晶化】我方全體失去當前 15% 生命，消耗 ${DB_CHUNK} 死血回復我方「消耗量×5」的生命；單體 攻擊×195% 物理傷害。`:`失去當前 10% 生命，單體 攻擊×195% 物理傷害。`,
    use(c){ if(c.crystal) dbSkillCost(c); else burnHp(c,.1); dealDamage(c,T(),1.95); } },
  dbS2:{ name:'每個夜晚', desc:c=>c&&c.crystal?`【晶化】我方全體失去當前 15% 生命，消耗 ${DB_CHUNK} 死血回復我方「消耗量×5」的生命；指定一名隊友物理傷害 +25%、爆傷 +25%，持續兩回合。`:`失去當前 10% 生命，指定一名隊友（自動選攻擊最高者）物理傷害 +25%、爆傷 +25%，持續兩回合。`,
    use(c){ if(c.crystal) dbSkillCost(c); else burnHp(c,.1); const o=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
      addBuff(o,{key:'dbNight',name:'夜晚',turns:2,good:true,mods:{physDmg:.25,critDmg:.25}}); floatText(o,'夜晚','info'); log(`${c.name} 強化 ${o.name}`); } },
  dbUlt:{ name:'破碎的月亮', desc:c=>c&&c.crystal?`【晶化】我方全體失去當前 35% 生命並進入三回合增幅：防禦 +70%、攻擊 +40%；期間每回合注入 ${DB_INJECT} 死血、自身大招點 +1，隊友行動時消耗 ${DB_ALLY} 死血讓自身爆傷 +1%（最多 15%）；回合結束追擊一次 全體 攻擊×295%。`
      :`我方全體失去當前 15% 生命並進入三回合增幅：防禦 +40%、攻擊 +25%；增幅期間回合結束追擊一次，全體 攻擊×295% 物理傷害。`,
    use(c){ aliveAllies().forEach(a=>burnHp(a,c.crystal?.35:.15));
      teamBuff({key:'dbAmp',name:'碎月',turns:3,good:true,mods:c.crystal?{defPct:.7,atkPct:.4}:{defPct:.4,atkPct:.25}});
      addBuff(c,{key:'dbAmpSelf',name:'增幅',turns:3,good:true,dispellable:false}); } },
});
