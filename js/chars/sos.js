'use strict';
// 索斯（1.8下半，改版）
// 激昂之心：技能視作大招（吃得到大招增傷、全隊大招增傷、全隊大招穿透）；身上每有 1 點大招點，大招傷害 +30%
// 以身入局：每放完一次技能疊 1 點脈絡（最多 4 點）；下一次放完大招時，大招點上限 +脈絡數，持續三回合
// 熱烈（大招後四回合）：魔法傷害 +25%、每回合首次技能免費、可行動三次、大招點鎖定不被消耗（期間不能再放大招），結束時清空
const soHeat=c=>hasBuff(c,'soHeat');
const soAttack=(c,opt)=>Object.assign({type:'magic',ultLike:true},opt);

CHARS.sos={ name:'索斯', ver:'1.8下半', star:5, elem:'木', gender:'男性', tags:'技能/大招/輸出', color:'#22c55e',
  hp:1100, atk:115, def:60, cr:.15, cd:.55,
  passives:[
    ['激昂之心','技能視作大招，可以吃到大招類的增益。身上每有 1 點大招點數，大招傷害 +30%。'],
    ['以身入局','入場獲得兩點大招能量。每放完一次技能疊加 1 點脈絡（最多四點）；下一次放完大招時，每點脈絡讓自身大招點數格 +1，持續三回合。'] ],
  init:c=>{ c.ult=2; c.vein=0; c.capBonus=0; c.chain=0; c.soVision=0; c.heatOn=false; },
  res:c=>`脈絡 ${c.vein}${hasBuff(c,'soCap')?`・大招格 +${c.capBonus}`:''}${c.soVision?`・視野 ${c.soVision}`:''}${soHeat(c)?'・🔥熱烈（大招點鎖定）':''}`,
  // 大招（含視作大招的技能）每點大招點 +30%；熱烈時魔法 +25%；威風凜凜視野時技能 +35%
  dmgMod(c,t,opt){
    let b=0;
    if(opt.ult||opt.ultLike) b+=c.ult*.3;
    if(soHeat(c)&&opt.type==='magic') b+=.25;
    if(opt.ultLike&&!opt.ult&&c.soVision>0) b+=.35;
    return b;
  },
  onCast(self,user,sk,isUlt){ if(user===self&&sk.attack&&self.soVision>0) self.soVision--; },
  turnStart(c){
    if(c.heatOn&&!soHeat(c)){ c.heatOn=false; c.ult=0; log(`🔥 ${c.name} 熱烈結束，大招點數清空`); floatText(c,'大招點清空','info'); }
    c.ult=Math.min(c.ult,ultCap(c));   // 擴格結束時多出的點數收回
  },
  skills:['soS1','soS2'], ult:'soUlt',
  look:{hair:['#86efac','#14532d'],eye:'#15803d',outfit:'#14532d',trim:'#22c55e',accent:'#fde047',short:true,bulky:true,mouth:'M46.5 56 L53.5 56',
    front:`<circle cx="84" cy="78" r="8" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/><path d="M78 76 h12 M78 80 h12" stroke="#7f1d1d"/>`} };

// 放完技能：疊 1 點脈絡
function soVein(c){ if(c.vein<4){ c.vein++; floatText(c,'脈絡 +1','info'); } }

Object.assign(SKILLS,{
  soS1:{ name:'格鬥之路', attack:true, free:c=>soHeat(c),
    desc:c=>`單體 攻擊×200% 魔法傷害，本次爆率 +35%；連續行動時，每連續一次倍率再 +10%。${c&&c.chain?`（目前連續 ${c.chain}）`:''}`,
    use(c){ c.chain=state.lastActor===c?(c.chain||0)+1:0;
      const m=2+.1*c.chain; if(c.chain) log(`${c.name} 連續行動 ${c.chain} 次，倍率 ${Math.round(m*100)}%`);
      dealDamage(c,T(),m,soAttack(c,{critRateBonus:.35})); soVein(c); } },
  soS2:{ name:'威風凜凜', ultGain:1, free:c=>soHeat(c),
    desc:()=>`自身獲得三層視野和一點大招能量：技能傷害 +35%，每次攻擊後 -1 層。`,
    use(c){ c.soVision+=3; addUlt(c,1); floatText(c,'視野 +3・大招 +1','info'); log(`${c.name} 獲得三層視野（目前 ${c.soVision}）`); soVein(c); } },
  soUlt:{ name:'一拳定音', attack:true, keepUlt:true, noRecast:c=>soHeat(c),
    desc:c=>`單體 攻擊×500% 魔法傷害，自身進入四回合「熱烈」：魔法傷害 +25%、每回合首次技能不消耗行動點、可以行動三次；期間大招點數鎖定不被消耗（也不能再放大招），熱烈結束時清空。放完時依脈絡擴充大招點數格，持續三回合。${c?`（目前脈絡 ${c.vein}）`:''}`,
    use(c){
      dealDamage(c,T(),5,{type:'magic',ult:true,label:'大招'});
      addBuff(c,{key:'soHeat',name:'熱烈',turns:4,good:true,dispellable:false}); c.heatOn=true;
      if(c.vein>0){ c.capBonus=c.vein; c.vein=0; addBuff(c,{key:'soCap',name:'擴格',turns:3,good:true,dispellable:false});
        log(`${c.name}【以身入局】大招點數格 +${c.capBonus}（三回合）`); }
      log(`🔥 ${c.name} 進入熱烈：大招點鎖定在 ${c.ult} 點`); } },
});
