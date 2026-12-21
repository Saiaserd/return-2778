'use strict';
// 亞瑟王（3.3上半）火系 男性・大招／輸出
// 遇見：回合開始 +2 遇見，遇見滿 2 層立刻消耗並免費釋放大招（每回合開始檢查）
// 戰術：每釋放一次大招 +1 層，每層大招傷害 +3%（最多 30 層）
// 騎士技巧：敵人血量跌破 70／50／30% 時各免費釋放一次大招；擊殺敵人 +1 榮耀（物理傷害 +10%，最多 5 層）
// 劍術：技能各給 5 層（可疊加）；只有主動放大招時每層 +100% 倍率，放完清空
// 免費大招不算行動、不給大招點，也吃不到劍術
const AR_TH=[.7,.5,.3];
function arFree(c,why){
  react(async()=>{
    if(!c.alive||!E().length||!allies.includes(c)) return;
    log(`⚔ ${c.name}【${why}】免費釋放大招`); banner(`亞瑟王・${why} 響徹天國之歌`,CHARS.arthur.color,true);
    const show=typeof vfxOn==='function'&&vfxOn();
    if(show){
      c.arAutoCast=true;
      try{ await playUltCast(c,SKILLS.arUlt); }finally{ c.arAutoCast=false; }
    }
    if(!c.alive||!E().length||!allies.includes(c)) return;
    c.arFree=true; c.casting='ult'; SKILLS.arUlt.use(c); c.casting=null; c.arFree=false; hook('onCast',c,SKILLS.arUlt,true,true);
    render(); await wait(show?CHARFX.arthur.ultRecovery:200);
  });
}
// 騎士技巧：敵人第一次跌破某個血量門檻
function arCheck(c,e){
  if(!e||e.isAlly||!e.alive) return;
  e.arTh=e.arTh||[]; const r=e.hp/e.maxHp;
  AR_TH.forEach(t=>{ if(r<t&&!e.arTh.includes(t)){ e.arTh.push(t); arFree(c,`騎士技巧・${e.name} 血量低於 ${t*100}%`); } });
}

CHARS.arthur={ name:'亞瑟王', ver:'3.3上半', star:5, elem:'火', gender:'男性', tags:'大招/輸出', color:'#f59e0b',
  hp:1100, atk:130, def:55, cr:.12, cd:.6,
  passives:[
    ['遇見','回合開始立即獲得兩層遇見，並立刻消耗兩層遇見釋放大招（免費）。每回合開始，遇見只要有兩層就立刻釋放一次大招。<br>每釋放一次大招，自身獲得一層戰術：大招傷害 +3%，最多 30 層。'],
    ['騎士技巧','敵人血量低於 70／50／30% 時，立刻釋放一次大招（每名敵人每個門檻一次）。成功擊殺敵人時，自身獲得一層榮耀：物理傷害 +10%，最多 5 層。'] ],
  init:c=>{ Object.assign(c,{meet:0,tactic:0,glory:0,sword:0,arLast:null,arFree:false}); },
  res:c=>`遇見 ${c.meet}・劍術 ${c.sword}・戰術 ${c.tactic}/30・榮耀 ${c.glory}/5`,
  dmgMod:(c,t,opt)=>((opt.ult||opt.ultLike)?c.tactic*.03:0)+(((opt.type||'phys')==='phys')?c.glory*.1:0),
  battleStart(c){ E().forEach(e=>{ e.arTh=AR_TH.filter(t=>e.hp/e.maxHp<t); }); },
  turnStart(c){
    c.meet+=2; floatText(c,'遇見 +2','info');
    while(c.meet>=2){ c.meet-=2; arFree(c,'遇見'); }
  },
  onDamage(self,src,tgt,info){
    if(!tgt||tgt.isAlly) return;
    if(!tgt.alive){ if(src===self&&!tgt.arDead){ tgt.arDead=true;
        if(self.glory<5){ self.glory++; floatText(self,`榮耀 ${self.glory}`,'info'); log(`⚔ ${self.name}【騎士技巧】擊殺 ${tgt.name}，榮耀 ${self.glory}/5`); }
        if(self.casting==='ult'){ self.meet++; log(`⚔ ${self.name}【響徹天國之歌】大招擊殺，遇見 +1（${self.meet}）`); } }
      return; }
    arCheck(self,tgt);
  },
  skills:['arS1','arS2'], ult:'arUlt' };

const arSkill=(c,key)=>{ c.arLast=key; c.sword+=5; floatText(c,`劍術 ${c.sword}`,'info'); };   // 劍術可疊加，主動大招才清空
Object.assign(SKILLS,{
  arS1:{ name:'戰術', attack:true, desc:()=>'單體 攻擊×235% 物理傷害，本傷害享有大招增益加成。自身獲得一點大招點、五層劍術（可疊加）。',
    use(c){ dealDamage(c,T(),2.35,{type:'phys',ultLike:true}); arSkill(c,'arS1'); } },
  arS2:{ name:'前線', attack:true, desc:()=>'群體 攻擊×195% 物理傷害，本傷害享有大招增益加成。自身獲得一層遇見、五層劍術（可疊加）。',
    use(c){ E().forEach(e=>dealDamage(c,e,1.95,{type:'phys',ultLike:true})); c.meet++; arSkill(c,'arS2'); } },
  arUlt:{ name:'響徹天國之歌', desc:c=>`群體 基礎攻擊×600% 物理傷害。主動釋放時每層劍術倍率 +100%，放完清空劍術（免費大招不吃劍術）。只有一名敵人時倍率 +120%；兩名以上時倍率 +敵人數×80%。大招擊殺敵人時獲得一層遇見。${c?`（目前劍術 ${c.sword}）`:''}`,
    use(c){
      const act=!c.arFree, n=E().length;
      const m=6+(act?1*c.sword:0)+(n===1?1.2:n*.8);
      log(`⚔ ${c.name}【響徹天國之歌】倍率 ${Math.round(m*100)}%${act&&c.sword?`（劍術 ${c.sword} 層）`:''}`);
      E().forEach(e=>dealDamage(c,e,m,{type:'phys',ult:true,base:c.atk,label:'大招'}));
      if(act) c.sword=0;
      if(c.tactic<30){ c.tactic++; }
    } },
});
