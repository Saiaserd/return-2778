'use strict';
// 基礎石（4.2限定）岩系（遊戲內歸為土）男性・160 公分・主C／反擊
// 沙盤推演：記錄本回合敵方攻擊次數為預估值；下回合開始剩餘次數 = 10 − 預估值，≥0 時反擊傷害 +剩餘×20%，持續一回合
// 　剩餘次數每點同時轉換成一層超出預估，每層自身爆擊傷害 +10%，同樣持續一回合
// 　土木保護：進場時我方全體永久免傷 35%（dr，和替代工程的免傷相乘）
// 地脈：敵方每攻擊一次 +4、我方每次攻擊（攻擊技能／大招／追擊，多段算一次；反擊不算）+2、敵方行動階段沒攻擊的敵人每名 +10；上限 40，每層自身物理傷害 +3%
// 賦予內涵：三回合預備反擊；期間我方攻擊／我方反擊（一次範圍反擊算一次，含自己）／敵方攻擊都疊一層變質（最多五層，每層倍率 +25%），保留到預備反擊結束；回合結束時全體 攻擊×220% 物理反擊
// 替代工程：施放時對單體 攻擊×250% 物理反擊（算反擊：吃反擊加成、疊變質，不算攻擊技能）；本回合六層，敵方每攻擊一次 −1 層；有剩 → 下回合自身反擊爆傷 +45%；打完 → 下回合我方全體免傷 35%，並獲得超出交付（攻擊 +30%）
// 石之基礎：大招只需三點（格數也只有三）；兩回合內賦予內涵額外多反擊 1 次（地脈 10/20/30/40 → 2/3/4/5 次），並附加本回合反擊傷害 ×25%；期間自身大招傷害 +12%，反擊視作大招、享用大招增益；土木保護的免傷翻倍（35% → 70%）
// 地基塑造（設計在 js/systems/crystal.js 的 SHAPES.stone；c.shape 由 battle.js 帶入 0～5）
// 一：地脈上限 50，50 層時大招額外反擊 8 次；地脈達 30 層獲得「趕工」（每回合可行動三次，見 v23.js maxActs）
// 二：工序每層 +35%、交付程序 250%　三：替代工程 300%、大地工程期間替代工程的反擊倍率加成 +30% → +50%
// 四：沙盤推演 交付×30%、至少 60%；我方在土木保護下反擊穿透 +10%　五：大地工程持續三回合，自身大招傷害增益 +24%（共 36%）
const stoneShape=c=>(c&&c.shape)||0;
const stoneVeinMax=c=>stoneShape(c)>=1?50:40;
const stoneStance=c=>hasBuff(c,'stStance');
const stoneExtra=c=>stoneShape(c)>=1&&c.vein>=50?8:Math.max(1,Math.min(5,1+Math.floor(c.vein/10)));
const stoneMult=c=>(stoneShape(c)>=2?2.5:2.2)+(stoneShape(c)>=2?.35:.25)*c.alter+(c.ctrUp||0);   // ctrUp：石之基礎期間施放替代工程，本回合反擊倍率 +30%／次

CHARS.stone={ name:'基礎石', ver:'4.2限定', star:5, elem:'土', gender:'男性', tags:'主C/反擊', color:'#a8a29e',
  hp:1150, atk:118, def:65, cr:.12, cd:.6,
  ultCost:3, ultMax:3,
  passives:[
    ['沙盤推演','每回合記錄敵方攻擊我方的次數作為預估值。<br>下回合開始時，交付日 = 十層工期 − 預估值；反擊傷害 +交付日×20%，至少 +40%，被打超過 10 次也有，持續一回合。<br>超出交付日的點數每點另外轉換成一層延期：每層自身爆擊傷害 +10%、爆擊率 +5%，同樣持續一回合。<br>進場時我方全體獲得土木保護：永久免傷 35%。'],
    ['地脈','敵方每攻擊一次 +4、我方每攻擊一次 +2、敵方沒有攻擊時 +10，最多 40 層。<br>每層使自身反擊傷害 ×(1＋3%)，獨立相乘，不和其他增傷加總（40 層 ×2.2）。<br>地脈達到 10／20／30／40 時，大招的額外反擊次數變成 2／3／4／5 次。<br>沉陷：自身每次反擊命中，使敵人物理防禦 −1%，永久，最多 −40%。'] ],
  init:c=>{ c.vein=0; c.hitsNow=0; c.foes=new Set(); c.estimate=null; c.sandBonus=0; c.alter=0; c.over=0; c.ctrDealt=new Map(); c.subLayers=0; c.subOn=false;
    c.subCrit=false; c.subGuard=false; c.ultBonus=0; c.ctrUp=0; c.rushOn=false; },
  res:c=>[`地脈 ${c.vein}/${stoneVeinMax(c)}`,stoneShape(c)?`塑造 ${stoneShape(c)}`:'',c.rushOn?'趕工（三次行動）':'',
    stoneStance(c)?`🪨開工日・工序 ${c.alter}/5`:'',
    c.over&&hasBuff(c,'stSand')?`延期 ${c.over}（爆傷 +${c.over*10}%）`:'',
    c.subOn?`替代工程 ${c.subLayers} 層`:'',
    `本回合被攻擊 ${c.hitsNow}`,
    hasBuff(c,'stUlt')?`大地工程・額外反擊 ${stoneExtra(c)} 次・全隊免傷 70%`:''].filter(Boolean).join('・'),
  dmgMod(c,t,opt){ return opt.counter&&hasBuff(c,'stSand')?c.sandBonus:0; },   // 地脈改成在 stoneHit 另外相乘
  battleStart(c){ stoneShelter(); log(`🧱 ${c.name}【土木保護】我方全體永久免傷 35%`); },
  turnStart(c){
    stoneShelter();   // 復活的隊友補回來（同 key 不會重複疊）
    if(c.alter&&!stoneStance(c)){ c.alter=0; log(`🪨 ${c.name} 開工日結束，工序清空`); }
    if(c.estimate!=null){
      const rest=10-c.estimate, over=Math.max(0,rest);
      c.sandBonus=stoneShape(c)>=4?Math.max(.6,rest*.3):Math.max(.4,rest*.2); c.over=over;   // 保底 +40%（被打超過 10 次也不歸零）
      c.buffs=c.buffs.filter(b=>b.key!=='stSand');   // 同名增益不會更新數值，先移除舊的
      addBuff(c,{key:'stSand',name:'沙盤推演',turns:1,good:true,mods:{critDmg:over*.1,critRate:over*.05}});
      floatText(c,`反擊 +${Math.round(c.sandBonus*100)}%`,'info'); log(`🗺 ${c.name}【沙盤推演】預估 ${c.estimate} 次，交付日 ${rest}：反擊傷害 +${Math.round(c.sandBonus*100)}%${over?`，延期 ${over} 層：爆傷 +${over*10}%、爆率 +${over*5}%`:''}`);
      c.estimate=null;
    }
    if(c.subCrit){ c.subCrit=false; addBuff(c,{key:'stCrit',name:'替代工程・爆傷',turns:1,good:true}); log(`🧱 ${c.name}【替代工程】敵方沒打完：本回合反擊爆傷 +45%`); }
    if(c.subGuard){ c.subGuard=false; teamBuff({key:'stGuard',name:'替代工程・免傷',turns:1,good:true,mods:{dmgTaken:-.35}});
      teamBuff({key:'stOver',name:'超出交付',turns:1,good:true,mods:{atkPct:.3}}); log(`🧱 ${c.name}【替代工程】敵方打完六次：本回合我方全體免傷 35%，超出交付：攻擊 +30%`); }
  },
  onCast(self,c,sk){ if(sk.attack) stoneAllyHit(self); },
  onChase(self){ stoneAllyHit(self); },
  onCounter(self){ stoneAlter(self); },   // 隊友反擊（洛第【第二刀鋒】）；瑪琳的反擊大招走 onCast
  onAttacked(self,victim,enemy){
    self.hitsNow++; self.foes.add(enemy); addVein(self,4); stoneAlter(self);
    if(self.subOn&&self.subLayers>0) self.subLayers--;
  },
  roundEnd(c){
    // 這回合沒有攻擊的敵人，每名 +10 地脈（先加再反擊）
    const idle=E().filter(e=>!c.foes.has(e)).length; c.foes.clear();
    if(idle){ log(`⛰ ${c.name}【地脈】${idle} 名敵人沒有攻擊`); addVein(c,idle*10); }
    if(stoneStance(c)){
      const ult=hasBuff(c,'stUlt'), times=ult?1+stoneExtra(c)+(c.ultBonus||0):1;
      if(c.ultBonus) log(`🪨 ${c.name}【大地工程】替代工程轉成 ${c.ultBonus} 次額外反擊，反擊倍率 +${Math.round(c.ctrUp*100)}%`);
      // 排進反應佇列，一輪一輪打出來（同一回合結束內結算完）
      for(let i=0;i<times;i++) react(()=>{ if(c.alive&&E().length) stoneCounter(c); });
      react(()=>{ if(!ult||!c.alive) return; let tot=0;
        c.ctrDealt.forEach((d,e)=>{ tot+=d; if(d>0&&e.alive){ const add=Math.round(d*.25); rawDamage(c,e,add,'大地工程・附加'); tot+=add; } });
        // 這回合大招反擊（含附加）的總傷害：大字顯示＋日誌
        if(tot>0){ banner(`以石點綴成明日 總傷害 ${tot.toLocaleString()}`,CHARS.stone.color,true); floatText(c,`總傷 ${tot.toLocaleString()}`,'crit'); log(`🪨 ${c.name}【以石點綴成明日】本回合反擊總傷害 ${tot.toLocaleString()}（${times} 次反擊＋附加）`); } });
    }
    react(()=>{ c.ctrDealt.clear(); c.ultBonus=0; c.ctrUp=0; });
    if(c.subOn){ if(c.subLayers>0) c.subCrit=true; else c.subGuard=true; c.subOn=false; c.subLayers=0; }
    c.estimate=c.hitsNow; c.hitsNow=0;
  },
  skills:['stS1','stS2'], ult:'stUlt' };

function addVein(c,n){ const b=c.vein; c.vein=Math.min(stoneVeinMax(c),b+n); if(c.vein>b) floatText(c,`地脈 +${c.vein-b}`,'info');
  if(stoneShape(c)>=1&&!c.rushOn&&c.vein>=30){ c.rushOn=true; addBuff(c,{key:'stRush',name:'趕工',turns:9999,good:true,dispellable:false}); floatText(c,'趕工','info'); log(`🪨 ${c.name}【趕工】地脈達到 30 層，之後每回合可以行動三次`); } }
function stoneAlter(c){ if(stoneStance(c)&&c.alter<5) c.alter++; }
function stoneAllyHit(c){ addVein(c,2); stoneAlter(c); }
const stoneGuardUp=t=>{ const s=findAlly('stone'); return s&&hasBuff(s,'stUlt')&&hasBuff(t,'stShelter')?.35:0; };   // 石之基礎期間土木保護翻倍（v16.js allyDR）
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    if(opt.counter&&src&&src.isAlly&&hasBuff(src,'stShelter')){ const s=findAlly('stone'); if(s&&stoneShape(s)>=4) opt={...opt,pen:(opt.pen||0)+.1}; }
    return base(src,tgt,mult,opt);
  }; })();
const stoneShelter=()=>teamBuff({key:'stShelter',name:'土木保護',turns:9999,good:true,dispellable:false,mods:{dr:.35}});
// 基礎石的反擊：替代工程的爆傷、石之基礎期間視作大招（ultLike：吃大招傷害與大招穿透）
function stoneHit(c,e,mult,label){
  const r=dealDamage(c,e,mult*(1+c.vein*.03),{type:'phys',counter:true,quake:true,ultLike:hasBuff(c,'stUlt'),critDmgBonus:hasBuff(c,'stCrit')?.45:0,label});
  c.ctrDealt.set(e,(c.ctrDealt.get(e)||0)+r.dmg); stoneSink(e); return r;
}
// 沉陷：基礎石每次反擊命中，敵人物理防禦 -1%，永久，最多 40 層（下一次反擊才吃得到）
const SINK_MAX=40;
function stoneSink(e){
  if(!e.alive) return; let b=e.buffs.find(x=>x.key==='stSink');
  if(!b){ addBuff(e,{key:'stSink',name:'沉陷',turns:9999,good:false,dispellable:false,n:0,mods:{physDefDown:0}}); b=e.buffs.find(x=>x.key==='stSink'); if(!b) return; }
  if(b.n<SINK_MAX){ b.n++; b.mods={physDefDown:.01*b.n}; }
}
function stoneCounter(c){
  const mult=stoneMult(c);
  log(`🪨 ${c.name}【交付程序】回合結束反擊（工序 ${c.alter} 層，倍率 ${Math.round(mult*100)}%，地脈 ${c.vein}）`);
  E().forEach(e=>stoneHit(c,e,mult,'交付程序'));
  stoneAlter(c);   // 自己的反擊也疊一層，下一輪就吃得到
}

Object.assign(SKILLS,{
  stS1:{ name:'工程建構', desc:c=>`進入三回合的開工日。<br>期間每當我方攻擊、我方反擊或敵方攻擊時，自身疊加一層工序，最多五層，每層倍率 +25%，持續到開工日結束。<br>每回合結束，釋放交付程序對敵方全體打出 攻擊×220% 物理反擊傷害。${c?`（目前 ${Math.round(stoneMult(c)*100)}%）`:''}`,
    use(c){ addBuff(c,{key:'stStance',name:'開工日',turns:3,good:true,dispellable:false}); floatText(c,'開工日','info'); } },
  stS2:{ name:'替代工程', desc:()=>`對單體敵人打出 攻擊×250% 物理反擊傷害（視為反擊）。<br>本回合自身獲得六層，敵方每攻擊一次減少一層。回合結束時：<br>若還有剩：下回合自身反擊爆傷 +45%。<br>若被打完：下回合我方全體免傷 35%，並獲得超出交付：我方攻擊力 +30%。<br>大地工程期間改為不打出，本回合大招額外反擊 +1 次、反擊倍率 +30%。`,
    use(c){ if(hasBuff(c,'stUlt')){ c.ultBonus=(c.ultBonus||0)+1; c.ctrUp=(c.ctrUp||0)+(stoneShape(c)>=3?.5:.3); floatText(c,'大招反擊 +1','info');
        log(`🪨 ${c.name}【大地工程】替代工程不打出，改為本回合大招額外反擊 +1 次、反擊倍率 +${stoneShape(c)>=3?50:30}%（本回合 ${c.ultBonus} 次・+${Math.round(c.ctrUp*100)}%）`); return; }
      c.subOn=true; c.subLayers=6; floatText(c,'替代工程 6 層','info');
      const t=T(); if(t){ stoneHit(c,t,stoneShape(c)>=3?3:2.5,'替代工程'); stoneAlter(c); } } },
  stUlt:{ name:'以石點綴成明日', desc:c=>`只需三點大招點數，自身大招格也只有三格。<br>進入兩回合大地工程：<br>賦予加速工程，每回合的交付程序額外多反擊一次（地脈 10／20／30／40 時為 2／3／4／5 次），並附加本回合反擊傷害 ×25% 的傷害。<br>增益期間自身大招傷害 +12%，且反擊可以享用大招增益。<br>土木保護的全體免傷翻倍（35% → 70%）。<br>期間施放替代工程不會打出，改為本回合額外反擊 +1 次、反擊倍率 +30%。${c?`（目前額外 ${stoneExtra(c)} 次）`:''}`,
    use(c){ addBuff(c,{key:'stUlt',name:'大地工程',turns:stoneShape(c)>=5?3:2,good:true,dispellable:false,mods:{ultDmg:stoneShape(c)>=5?.36:.12}}); banner('基礎石・以石點綴成明日',CHARS.stone.color,true); } },
});
