'use strict';
// 可可妮特（3.5下半）火系 女性・薪火／輔助／增益
// 使用者的設計：薪火輔助，大招可以複製技能三次。其餘技能與數值是 Claude 擬的草案。
// 複製：放完大招後，隊友接下來三次「自己排的技能」各自動再放一次；
//       複製的技能傷害 60%，不耗行動點、不給大招點、不會再被複製，也不觸發「施放後」的連鎖
const COCO_COPY=3, COCO_MULT=.6;
const cocoOn=()=>allies.find(a=>a.id==='coconette'&&a.alive);
const cocoHeat=()=>cocoOn()?Math.min(.2,Math.floor((state.fire||0)/10)*.02):0;
// 固定量的薪火：貝利爾在場時走他的累積（會推進水晶掌控），否則直接加進共用薪火
function cocoFire(c,n,why){
  const b=findAlly('beryl'); if(b){ byGain(b,n,why,true); return; }
  const add=Math.min(n,Math.max(0,fireCap()-(state.fire||0))); state.fire=(state.fire||0)+add;
  const tp=findAlly('tephe'); if(tp&&tp.crystal){ tp.fireOver=Math.min(40,tp.fireOver+n-add); tpSync(tp); }
  floatText(c,`薪火 +${add}`,'info'); log(`🔥 ${c.name}【${why}】薪火 +${add}（${state.fire}/${fireCap()}）`);
}
// 餘溫：全隊技能傷害隨薪火提高，傷害當下計算
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    if(src&&tgt&&src.isAlly&&!tgt.isAlly&&src.casting==='skill'&&!opt.chase&&!opt.extra&&!opt.counter&&!opt.dot){ const k=cocoHeat(); if(k) opt={...opt,dmgBonus:(opt.dmgBonus||0)+k}; }
    return base(src,tgt,mult,opt);
  };
})();
const cocoPick=c=>state.allyPick||aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;

CHARS.coconette={ name:'可可妮特', ver:'3.5下半', star:5, elem:'火', gender:'女性', tags:'薪火/輔助/增益', color:'#c2703d',
  hp:1080, atk:105, def:62, cr:.1, cd:.5,
  passives:[
    ['可可火種','解鎖薪火（全隊共用，隊上每多一名薪火角色上限 +20）。每回合開始獲得 8 層薪火。'],
    ['餘溫','全隊共用薪火每 10 層，我方全體技能傷害 +2%（最多 +20%）。'] ],
  init:c=>{ c.copy=0; },
  res:c=>`薪火 ${state.fire||0}/${fireCap()}・全隊技能傷害 +${pct(cocoHeat())}${c.copy?`・複製剩 ${c.copy} 次`:''}`,
  turnStart(c){ cocoFire(c,8,'可可火種'); },
  onCast(self,c,sk,isUlt,free){
    if(!self.copy||isUlt||free||!c.alive||!E().length||sk.energy||sk.noAct) return;
    if(c===self&&aliveAllies().length>1) return;             // 她自己的技能不占次數；只剩她一人時才複製自己
    self.copy--;
    log(`🍫 ${self.name}【複製】${c.name} 的【${sk.name}】再放一次（剩 ${self.copy} 次）`); banner(`可可妮特・複製 ${sk.name}`,CHARS.coconette.color);
    anim(c,sk.attack?'lunge':'cast');
    const prev=[c.casting,c.tempMult,state.allyPick];
    c.casting='skill'; c.tempMult=COCO_MULT*adjMult(c.curAdj||1); state.allyPick=state.allyLast&&state.allyLast.alive?state.allyLast:null;
    try{ sk.use(c); } finally { [c.casting,c.tempMult,state.allyPick]=prev; }
  },
  skills:['ccS1','ccS2'], ult:'ccUlt',
  look:{hair:['#8b5a3c','#3b1d12'],eye:'#f59e0b',outfit:'#4a2618',trim:'#e8b88a',accent:'#f97316',
    front:`<path d="M76 66 h16 v9 q0 6 -8 6 q-8 0 -8 -6z" fill="#fff7ed" stroke="#8b5a3c" stroke-width=".8"/><path d="M92 68 q6 0 5 5 q-1 4 -6 3" fill="none" stroke="#fff7ed" stroke-width="1.6"/><ellipse cx="84" cy="66.5" rx="8" ry="2" fill="#5b2e1a"/><path d="M81 62 q-3 -4 0 -7 M87 62 q3 -4 0 -7" fill="none" stroke="#fb923c" stroke-width="1.2"/>`} };

Object.assign(SKILLS,{
  ccS1:{ name:'燙口可可', attack:true, desc:()=>`單體 攻擊×170% 魔法傷害，給敵人 4 層燃燒，並獲得 6 層薪火。`,
    use(c){ const t=T(); dealDamage(c,t,1.7,{type:'magic'}); addBurn(t,4,c); cocoFire(c,6,'燙口可可'); } },
  ccS2:{ name:'分你一口', desc:()=>`指定一名隊友（點隊友頭像選擇；沒選就給攻擊力最高者）技能傷害 +25%、爆傷 +20%，持續兩回合，並獲得 10 層薪火。`,
    use(c){ const a=cocoPick(c); addBuff(a,{key:'ccSip',name:'一口可可',turns:2,good:true,mods:{skillDmg:.25,critDmg:.2}}); cocoFire(c,10,'分你一口'); } },
  ccUlt:{ name:'三份甜點', desc:()=>`獲得 20 層薪火。隊友接下來三次排程施放的技能，各自動再放一次：複製的技能傷害為原本的 60%，不耗行動點、不給大招點，也不會再被複製。次數不會過期，重複施放時補回三次。能量技能不能複製。`,
    use(c){ cocoFire(c,20,'三份甜點'); c.copy=COCO_COPY; floatText(c,'複製 ×3','info'); } },
});
