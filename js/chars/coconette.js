'use strict';
// 可可妮特（3.5下半）火系 女性・薪火／輔助／增益
// 使用者的設計：薪火輔助，大招可以複製技能三次；其餘參考《重返未來：1999》洛倫茲蝴蝶改寫，數值由 Claude 依本作換算。
// 大招 → 下回合開始選一名角色的一個技能，得到三張複製品（排進行動序列，不佔行動格與行動次數、不給大招點，沒用完回合結束消失）
const COCO_COPY=3;
const cocoOn=()=>allies.find(a=>a.id==='coconette'&&a.alive);
const cocoMates=()=>fireChars().filter(a=>a.alive);
// 餘溫：每 10 層薪火（最多算 100 層）全隊傷害 +0.5／1／5%（場上 1／2／3 名以上薪火角色）
const cocoRate=()=>[0,.005,.01,.05][Math.min(3,cocoMates().length)];
const cocoHeat=()=>cocoOn()?Math.floor(Math.min(100,state.fire||0)/10)*cocoRate():0;
// 固定量的薪火：貝利爾在場時走他的累積（會推進水晶掌控），否則直接加進共用薪火
function cocoFire(c,n,why){
  const b=findAlly('beryl'); if(b){ byGain(b,n,why,true); return; }
  const add=Math.min(n,Math.max(0,fireCap()-(state.fire||0))); state.fire=(state.fire||0)+add;
  const tp=findAlly('tephe'); if(tp&&tp.crystal){ tp.fireOver=Math.min(40,tp.fireOver+n-add); tpSync(tp); }
  if(add) floatText(c,`薪火 +${add}`,'info'); if(why) log(`🔥 ${c.name}【${why}】薪火 +${add}（${state.fire}/${fireCap()}）`);
}
// 餘溫增傷、始動之焰附加燃燒、記錄每名敵人本回合受到的技能傷害
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const c=cocoOn(); if(!c||!src||!tgt||!src.isAlly||tgt.isAlly) return base(src,tgt,mult,opt);
    const k=cocoHeat(); if(k) opt={...opt,dmgBonus:(opt.dmgBonus||0)+k};
    const r=base(src,tgt,mult,opt);
    if(src.casting==='skill'&&!opt.chase&&!opt.extra&&!opt.counter&&!opt.dot){ if(tgt.ccTurn!==state.turn){ tgt.ccTurn=state.turn; tgt.ccTook=0; } tgt.ccTook+=r.dmg; }
    if(r.dmg&&tgt.alive&&!opt.dot&&!opt.extra&&hasBuff(src,'ccWing')) addBurn(tgt,1,src);
    return r;
  };
})();

CHARS.coconette={ name:'可可妮特', ver:'3.5下半', star:5, elem:'火', gender:'女性', tags:'薪火/輔助/增益', color:'#c2703d',
  hp:1000, atk:115, def:55, cr:.15, cd:.5,
  passives:[
    ['餘溫','解鎖薪火（全隊共用，隊上每多一名薪火角色上限 +20）。每回合開始獲得 5 層薪火；給敵人疊燃燒也會獲得薪火。<br>每 10 層薪火（最多算 100 層）使我方全體傷害提高：場上有 1／2／3 名以上薪火角色時，每 10 層 +0.5／1／5%（最多 +5／10／50%）。'],
    ['續杯','敵人燃燒上限 +5；場上有三名以上薪火角色時改為 +10。<br>我方行動結束時，本回合沒有放大招的薪火角色（包含自己）大招點 +1。<br>入場時自身大招點 +2；隊友每打出一張複製品，自身大招點 +1（三張都用完就能再接下一次大招）。'] ],
  init:c=>{ c.ult=2; c.ccNext=false; c.ccReady=false; c.print=null; },
  res:c=>`薪火 ${state.fire||0}/${fireCap()}・全隊傷害 +${(cocoHeat()*100).toFixed(1).replace('.0','')}%${c.print?`・複製品【${SKILLS[c.print.key].name}】剩 ${c.print.n}`:c.ccReady?'・可選擇複製技能':''}`,
  turnStart(c){ cocoFire(c,5,'餘溫'); if(c.ccNext){ c.ccNext=false; c.ccReady=true; } },
  onCast(self,c,sk,isUlt){ if(isUlt) c.ccUltTurn=state.turn; },
  endTurn(c){
    if(c.print){ if(c.print.n>0) log(`🍫 ${c.name} 沒用完的複製品消失了`); c.print=null; }
    cocoMates().forEach(a=>{ if(a.ccUltTurn!==state.turn){ addUlt(a,1); floatText(a,'大招點 +1','info'); } });
    log(`☕ ${c.name}【續杯】沒放大招的薪火角色大招點 +1`);
  },
  skills:['ccS1','ccS2'], ult:'ccUlt',
  look:{hair:['#8b5a3c','#3b1d12'],eye:'#f59e0b',outfit:'#4a2618',trim:'#e8b88a',accent:'#f97316',
    front:`<path d="M76 66 h16 v9 q0 6 -8 6 q-8 0 -8 -6z" fill="#fff7ed" stroke="#8b5a3c" stroke-width=".8"/><path d="M92 68 q6 0 5 5 q-1 4 -6 3" fill="none" stroke="#fff7ed" stroke-width="1.6"/><ellipse cx="84" cy="66.5" rx="8" ry="2" fill="#5b2e1a"/><path d="M81 62 q-3 -4 0 -7 M87 62 q3 -4 0 -7" fill="none" stroke="#fb923c" stroke-width="1.2"/>`} };

const cocoEcho=()=>.1+Math.floor(Math.min(100,state.fire||0)/20)*.01;
Object.assign(SKILLS,{
  ccS1:{ name:'燙口可可', attack:true, desc:()=>`先給敵人 4 層燃燒，再造成單體 攻擊×170% 魔法傷害。之後追加一次固定傷害：該敵人本回合受到的我方技能傷害 ×10%，每 20 層薪火再 +1%（最多 15%）。隊友先打、她後打，傷害更高。`,
    use(c){ const t=T(); if(!t) return; addBurn(t,4,c); dealDamage(c,t,1.7,{type:'magic'});
      const n=t.ccTurn===state.turn?t.ccTook*cocoEcho():0; if(t.alive&&n>=1) dealDamage(c,t,1,{base:n,flat:true,trueDmg:true,noCrit:true,extra:true,label:'回甘'}); } },
  ccS2:{ name:'分你一口', desc:()=>`自己與全體薪火隊友獲得三回合「始動之焰」：每次攻擊命中敵人時，多附加 1 層燃燒，且爆擊傷害 +35%。並獲得 10 層薪火。`,
    use(c){ cocoMates().forEach(a=>addBuff(a,{key:'ccWing',name:'始動之焰',turns:3,good:true,mods:{critDmg:.35}})); cocoFire(c,10,'分你一口'); } },
  ccUlt:{ name:'三份甜點', freeUlt:true, desc:()=>`不佔行動格。下回合開始時，選擇我方任一角色的一個技能，獲得三張複製品：施放時不佔行動格、不占技能次數，也不給大招點。每打出一張，可可妮特大招點 +1。沒用完的在回合結束消失。每回合限一次的技能和能量技能不能複製。`,
    use(c){ c.ccNext=true; floatText(c,'下回合複製 ×3','info'); } },
});

// ---------- 複製品：選擇與排程 ----------
const cocoCan=k=>{ const s=SKILLS[k]; return s&&!s.energy&&!s.noAct&&!s.oncePerTurn&&!s.planOk&&s.cardIdx==null; };
const cocoLeft=c=>c&&c.print&&c.print.a.alive?c.print.n:0;
function cocoUse(a){   // battle.js doAction 施放複製品時呼叫
  const c=allies.find(x=>x.id==='coconette'); if(!c||!c.print) return; c.print.n--;
  if(c.alive){ addUlt(c,1); floatText(c,'大招點 +1','info'); }   // 大招自循環
  if(c.alive&&typeof vfxOn==='function'&&vfxOn()) CHARFX.coconette?.copy?.(c,a,{left:c.print.n});
}
function cocoChoose(c,a,key){ if(!c.ccReady||!a.alive||!cocoCan(key)) return;
  c.ccReady=false; c.print={a,key,n:COCO_COPY}; log(`🍫 ${c.name}【三份甜點】複製 ${a.name} 的【${SKILLS[key].name}】×${COCO_COPY}`); render(); }
function cocoPicker(c){
  let m=$('ccModal'); if(!m){ m=document.createElement('div'); m.className='modal'; m.id='ccModal'; document.body.appendChild(m); }
  const list=aliveAllies().flatMap(a=>a.skills.filter(cocoCan).map(k=>({a,k})));
  m.innerHTML=`<div class="box ccbox" role="dialog" aria-modal="true" aria-label="選擇要複製的技能"><h2>三份甜點</h2><p>選一個技能，這回合獲得三張免費的複製品</p>
    <div class="cclist">${list.map((x,i)=>`<button data-i="${i}" style="--c:${CHARS[x.a.id].color}"><b>${SKILLS[x.k].name}</b><small>${x.a.name}</small></button>`).join('')}</div>
    <button class="ccno">先不選</button></div>`;
  const close=()=>m.classList.remove('show');
  m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ const x=list[+b.dataset.i]; close(); cocoChoose(c,x.a,x.k); });
  m.querySelector('.ccno').onclick=close; m.classList.add('show');
}
if(typeof SPECIAL_CARDS!=='undefined') SPECIAL_CARDS.push({
  who:'coconette', ok:()=>{ const c=findAlly('coconette'); return c&&c.ccReady&&state.phase==='plan'; },
  html:()=>`<button class="card spcard cc-card" title="選一個技能，獲得三張複製品"><span class="spgem"></span><b>三份甜點</b><small>選擇要複製的技能</small><em>特殊</em></button>`,
  use:()=>{ const c=findAlly('coconette'); if(c&&c.ccReady&&state.phase==='plan') cocoPicker(c); } },{
  who:'coconette', card:()=>{ const p=findAlly('coconette').print; return {c:p.a,key:p.key}; }, ok:()=>state.phase==='plan'&&cocoLeft(findAlly('coconette'))>0&&!projection().pj.get(findAlly('coconette').print.a).sleep,
  html:()=>{ const c=findAlly('coconette'), p=c.print; return `<button class="card spcard cc-card" title="複製品：排進行動，不佔行動格"><span class="spgem"></span><b>${SKILLS[p.key].name}</b><small>${p.a.name}・剩 ${cocoLeft(c)}</small><em>複製</em></button>`; },
  use:()=>{ const c=findAlly('coconette'); if(state.phase!=='plan'||cocoLeft(c)<=0) return; const at=state.allyTarget;
    playCard(c.print.a,'skill',c.print.key,T(),at&&at.alive&&allies.includes(at)?at:null,true); } });
