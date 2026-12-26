'use strict';
// 露西絲（3.3下半）光系 女性・能量卡輔助
// 女武神：我方每消耗 1 點能量 +1 層武神之怒（最多 140 層）；每層我方能量技能傷害 +0.5%（最多 +70%）
//         10／30／50／70 層時，能量角色的大招傷害 +10／15／20／30%
// 光火之神力：全隊共用的光力／火力等級，每回合開始重整為 1；每消耗 1 點能量 光力 +1，每釋放一次能量技能 火力 +1
//         光力每級：能量技能穿透 +5%；火力每級：能量技能傷害 +5%
// 能量技能＝能量序列裡施放的技能（state.enNow）
const LC_MAX=140;
const lcOn=()=>allies.find(a=>a.id==='lucis'&&a.alive);
const lcTier=n=>n>=70?.3:n>=50?.2:n>=30?.15:n>=10?.1:0;
const lcLv=(c,k)=>(c[k]||1)+(hasBuff(c,'lcPunish')?2:0);
// 對所有傷害掛上露西絲的加成（只作用在能量技能／能量角色的大招）
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const c=lcOn();
    if(c&&src&&src.isAlly&&tgt&&!tgt.isAlly&&!opt.dot){
      const enSk=state.enNow&&SKILLS[state.enNow]&&SKILLS[state.enNow].energy&&!opt.ult;
      const enUlt=opt.ult&&(CHARS[src.id].energyCard||src.energyCard);
      if(enSk||enUlt){ opt={...opt};
        if(enSk){ opt.dmgBonus=(opt.dmgBonus||0)+c.wrath*.005+lcLv(c,'fire')*.05; opt.pen=(opt.pen||0)+lcLv(c,'light')*.05; }
        if(enUlt) opt.dmgBonus=(opt.dmgBonus||0)+lcTier(c.wrath);
        if(enSk&&hasBuff(c,'lcHope')){ opt.critRateBonus=(opt.critRateBonus||0)+.35; opt.critDmgBonus=(opt.critDmgBonus||0)+.6; } } }
    return base(src,tgt,mult,opt);
  }; })();

CHARS.lucis={ name:'露西絲', ver:'3.3下半', star:5, elem:'光', gender:'女性', tags:'能量卡/輔助', color:'#fde68a',
  hp:1050, atk:115, def:52, cr:.12, cd:.6,
  energyCard:true, ultCost:10, ultMax:30,
  passives:[
    ['女武神','我方每消耗 1 點能量，累積一層武神之怒：每層我方能量技能傷害 +0.5%（最多 +70%）。武神之怒達 10／30／50／70 層時，我方能量角色的大招傷害 +10／15／20／30%。'],
    ['光火之神力','我方獲得光力與火力兩種等級：每消耗 1 點能量光力 +1 級，每釋放一次能量技能火力 +1 級。光力每級能量技能穿透 +5%，火力每級能量技能傷害 +5%。每回合開始重整為 1 級。'] ],
  init:c=>{ c.cards=[0,0]; c.cardUsed=[true,true]; Object.assign(c,{wrath:0,light:1,fire:0+1,eternal:0}); },
  res:c=>`${enRes()}・武神之怒 ${c.wrath/2|0}%（${c.wrath} 層）・光力 ${lcLv(c,'light')}・火力 ${lcLv(c,'fire')}${c.eternal?`・能量永續 ${c.eternal}`:''}`,
  turnStart(c){
    enDeal(); c.light=1; c.fire=1; c.skills=CHARS.lucis.skills;
    if(c.eternal>0){ c.eternal--;   // 懲罰執行【能量永續】：手牌多兩張能量卡（只在這回合）＋1 行動點
      const v=[fnCardVal(c),fnCardVal(c)]; c.cards.push(...v); c.cardUsed.push(false,false); c.skills=['lcC0','lcC1','lcC2','lcC3','lcS1','lcS2'];
      state.ap++; state.turnAP++; floatText(c,'能量卡 +2・行動點 +1','info');
      log(`⚡ ${c.name}【能量永續】額外能量卡 ${v.join('、')} 點，行動點 +1（剩 ${c.eternal} 回合）`); }
  },
  onEnergySpend(c,who,n){ c.wrath=Math.min(LC_MAX,c.wrath+n); c.light+=n; },
  onCast(c,who,sk){ if(sk&&sk.energy) c.fire++; },
  projInit:enProjInit,
  skills:['lcC0','lcC1','lcS1','lcS2'], ult:'lcUlt' };

Object.assign(SKILLS,{
  lcC0:fnCardSkill(0), lcC1:fnCardSkill(1), lcC2:fnCardSkill(2), lcC3:fnCardSkill(3),   // 後兩張是【能量永續】額外生成的
  lcS1:{ name:'以血為榮光', ...enCost(1), enOnce:true, proj:s=>{ s.en.e+=1; s.en.all.forEach(x=>x.ult+=1); },   // 推算：花 1 點、至少拿回 2 點
    desc:()=>'消耗 1 點全隊能量。一卡：每回合只放一次。自身損失 10% 生命，立刻生成並打出一張 2～5 點的能量卡；序列中右邊那張能量技能的施放者攻擊力 +18%（一回合）。',
    use(c){ fnSpend(c,1);
      const loss=Math.min(c.hp-1,Math.round(c.maxHp*.1)); c.hp-=loss; floatText(c,`-${loss}`,'dmg');
      const v=2+Math.floor(Math.random()*4); state.en+=v; state.enPlayed+=v; floatText(c,`能量 +${v}`,'info');
      log(`⚡ ${c.name}【以血為榮光】損失 ${loss} 生命，生成並打出 ${v} 點能量卡（全隊能量 ${state.en}）`); hook('onEnergyGain',c,v);
      const seq=enSeq(), i=seq.findIndex(q=>q.key==='lcS1'), nx=seq[(i+1)%seq.length];
      if(nx&&nx.key!=='lcS1'){ addBuff(nx.c,{key:'lcGlory',name:'血之榮光',turns:1,good:true,mods:{atkPct:.18}}); log(`　右邊的【${SKILLS[nx.key].name}】：${nx.c.name} 攻擊 +18%（一回合）`); } } },
  lcS2:{ name:'懲罰執行', ...enCost(2), enOnce:true,
    desc:()=>'消耗 2 點全隊能量。一卡：每回合只放一次。光力、火力 +2 級（兩回合）；我方獲得兩回合「能量永續」：每回合開始手牌額外生成兩張能量卡，並 +1 行動點。',
    use(c){ fnSpend(c,2); addBuff(c,{key:'lcPunish',name:'懲罰執行',turns:2,good:true,dispellable:false}); c.eternal=2;
      log(`⚡ ${c.name}【懲罰執行】光力、火力 +2 級（兩回合），能量永續兩回合`); } },
  lcUlt:{ name:'荷普多的憤怒', attack:true, freeUlt:true,
    desc:c=>`（累積消耗能量 10 點可釋放，不耗行動點）群體 攻擊×(600%＋武神之怒層數×3%) 魔法傷害；敵人獲得三回合「瓦解心智」：物理、魔法防禦 -20%。我方能量技能爆率 +35%、爆傷 +60%，持續三回合。${c?`（目前倍率 ${600+c.wrath*3}%）`:''}`,
    use(c){ const m=6+c.wrath*.03;
      E().forEach(e=>{ dealDamage(c,e,m,{type:'magic',ult:true,label:'大招'}); if(e.alive) addBuff(e,{key:'lcBreak',name:'瓦解心智',turns:3,good:false,mods:{physDefDown:.2,magDefDown:.2}}); });
      addBuff(c,{key:'lcHope',name:'荷普多的憤怒',turns:3,good:true,dispellable:false});
      log(`⚡ ${c.name}【荷普多的憤怒】倍率 ${Math.round(m*100)}%；敵人瓦解心智、我方能量技能爆率 +35%、爆傷 +60%（三回合）`); } },
});
fnCardNames('lcC','lucis',4);
