'use strict';
// 貝兒（3.0上）——寶石：掛在敵人身上，場上最多 30 顆
const GEM_MAX=30;
const gemTotal=()=>enemies.reduce((s,e)=>s+(e.alive?(e.gem||0):0),0);
const belleGem=()=>findAlly('belle')?gemTotal()*.015:0;   // 天賦2：敵方每顆寶石 → 我方爆率、爆傷 +1.5%
function addGem(e,n){
  if(!e||!e.alive||n<=0) return 0;
  const k=Math.min(n,GEM_MAX-gemTotal()); if(k<=0) return 0;
  e.gem=(e.gem||0)+k; floatText(e,`💎+${k}`,'info');
  const b=findAlly('belle');
  if(b){ b.gemAcc=(b.gemAcc||0)+k; while(b.gemAcc>=3){ b.gemAcc-=3; react(()=>belleAuto(b)); } }
  return k;
}
function takeGems(){ let n=0; enemies.forEach(e=>{ n+=e.gem||0; e.gem=0; }); return n; }
// 技能1 的本體（手動施放與【盤算】自動施放共用）
function belleS1(c,auto){
  const t=T(); if(!t) return;
  const had=(t.gem||0)>0, g=gemTotal();
  dealDamage(c,t,1.85,{chase:auto,label:auto?'盤算':'',critDmgBonus:had?g*.02:0});
  if(auto) chaseEvent(c);
  addGem(t,1);
  if(had) aliveAllies().forEach(a=>{ const i=a.buffs.findIndex(b=>!b.good); if(i>=0){ a.buffs.splice(i,1); floatText(a,'淨化','info'); } });
}
function belleAuto(b){
  if(!b.alive||!E().length) return;
  log(`💎 ${b.name}【盤算】敵方累積三顆寶石，自動釋放奢侈攻擊`); anim(b,'lunge'); belleS1(b,true);
}

CHARS.belle={ name:'貝兒', ver:'3.0上', star:5, elem:'木', gender:'女性', tags:'追擊/治療/增益', color:'#34d399',
  hp:1000, atk:110, def:55, cr:.15, cd:.55,
  passives:[
    ['綠寶石','我方攻擊帶有寶石的敵人時，全體回復「敵方寶石數×攻擊力×15%」（每次行動一次）。場上敵方寶石最多 30 顆。'],
    ['盤算','敵方每累積三顆寶石，貝兒自動釋放技能1；隊友的追擊打到的敵人 +1 顆寶石。敵方每有一顆寶石，我方爆率與爆傷 +1.5%。敵人退場時寶石轉移到其他敵人身上。'] ],
  init:c=>{ c.gemAcc=0; c.healDone=false; },
  res:c=>`寶石 ${gemTotal()}/${GEM_MAX}・爆率爆傷 +${pct(belleGem())}${aliveAllies().some(a=>a.gemGuard>0)?`・護身 ${aliveAllies().reduce((s,a)=>s+(a.gemGuard||0),0)}`:''}`,
  turnStart(c){ c.healDone=false; },
  onCast(self){ self.healDone=false; },
  onChase(self){ self.healDone=false; },
  onDamage(self,src,tgt,info){
    if(info.dot) return;
    // 敵人退場：寶石轉移
    if(!tgt.alive&&tgt.gem>0){ const n=tgt.gem; tgt.gem=0; const o=E()[0]; if(o){ o.gem=(o.gem||0)+n; floatText(o,`💎 轉移 ${n}`,'info'); } }
    if(info.chase&&src!==self&&tgt.alive) addGem(tgt,1);
    if((tgt.gem||0)>0&&!self.healDone){ self.healDone=true; const amt=gemTotal()*stat(self,'atk')*.15;
      aliveAllies().forEach(a=>heal(self,a,amt)); }
  },
  skills:['beS1','beS2'], ult:'beUlt' };

Object.assign(SKILLS,{
  beS1:{ name:'奢侈攻擊', attack:true,
    desc:()=>`單體 攻擊×185%，並給目標一顆寶石。若目標原本就帶有寶石：本次爆傷 +（敵方寶石數×2%），並清除我方每人一層負面效果。（目前寶石 ${gemTotal()}）`,
    use(c){ belleS1(c,false); } },
  beS2:{ name:'重新換算',
    desc:()=>`收回敵方所有寶石，回復我方「收回數×基礎攻擊×50%」（平均分給全體）；收回的寶石平均分到我方身上，每被攻擊一次消耗一顆並抵擋 50% 傷害。（目前寶石 ${gemTotal()}）`,
    use(c){ const n=takeGems(), al=aliveAllies(); if(!n){ log('　敵方沒有寶石可收回'); return; }
      const each=n*c.atk*.5/al.length; al.forEach(a=>heal(c,a,each));
      for(let i=0;i<n;i++){ const a=al[i%al.length]; a.gemGuard=(a.gemGuard||0)+1; }
      log(`　收回 ${n} 顆寶石，分給我方當護身`); } },
  beUlt:{ name:'招財進寶', attack:true,
    desc:()=>`收回所有寶石並轉移到目標身上，單體 攻擊×(500%＋收回數×10%)；目標獲得三回合「重擔」：我方追擊打它傷害 +25%。（目前寶石 ${gemTotal()}）`,
    use(c){ const t=T(); if(!t) return; const n=takeGems(); t.gem=Math.min(GEM_MAX,n);
      if(n) floatText(t,`💎 ×${n}`,'info');
      dealDamage(c,t,5+n*.1,{ult:true,label:`大招・寶石 ${n}`});
      if(t.alive) addBuff(t,{key:'burden',name:'重擔',turns:3,good:false,mods:{chaseTaken:.25}}); } },
});
