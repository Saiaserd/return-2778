'use strict';
// 洛第（1.5下半）
CHARS.lody={ name:'洛第', ver:'1.5下半', star:5, elem:'土', gender:'男性', tags:'輸出/反擊/護盾', color:'#a3a35c',
  hp:1300, atk:100, def:90, cr:.1, cd:.5,
  passives:[
    ['蓄勢待發','每被攻擊一次，自身 +1% 反擊傷害、+1% 防禦（上限 50 層）。'],
    ['復仇主義','每觸發一次反擊疊加一層復仇（上限 20），復仇作用在洛第的技能與大招效果。'] ],
  init:c=>{ c.hits=0; c.foeHit=false; c.rev=0; c.anger=0; c.reprise=0; },
  res:c=>`復仇 ${c.rev}/20${c.crystal?`（全隊免傷 ${c.rev}%・反擊 +${c.rev*3}%）`:''}・蓄勢 ${c.hits}${c.reprise?`・再現 ${c.reprise}`:''}${hasBuff(c,'lodyStance')?'・⚔反制':''}`,
  onAttacked(self,victim){
    self.foeHit=true;
    if(victim===self||self.crystal){ self.hits=Math.min(50,self.hits+1); self.permDef=self.hits*.01; }   // 晶化一：任何隊友被攻擊都算
    if(!hasBuff(self,'lodyStance')||!E().length) return;
    lodyCounter(self);
    if(self.reprise>0&&E().length){ self.reprise--; lodyCounter(self,'再現'); }
  },
  onCounterDone(self,src){   // 每次反擊結算後（js/systems/char-helpers.js 的 counterDone）
    if(!self.crystal||src===self) return;
    self.rev=Math.min(20,self.rev+1);   // 晶化二：隊友反擊也疊復仇
    if(self.reprise>0&&E().length){ self.reprise--; react(()=>{ if(self.alive&&E().length) lodyCounter(self,'再現'); }); }   // 晶化四：跟著反擊
  },
  roundEnd(c){
    if(c.crystal&&!c.foeHit&&E().length) react(()=>{ if(c.alive&&E().length){ log(`⚔ ${c.name}【寸土不讓】敵人沒有攻擊，主動反擊`); lodyCounter(c); } });   // 晶化三
    c.foeHit=false;
  },
  skills:['loS1','loS2'], ult:'loUlt',
  look:{hair:['#d6b48a','#57391c'],eye:'#365314',outfit:'#57534e',trim:'#a16207',accent:'#facc15',short:true,bulky:true,mouth:'M46.5 56 L53.5 56',
    front:`<path d="M80 28 L86 100" stroke="#e5e7eb" stroke-width="3.2"/><path d="M14 38 L20 100" stroke="#e5e7eb" stroke-width="3.2"/>
    <rect x="77" y="96" width="14" height="3.5" fill="#a16207"/><rect x="11" y="96" width="14" height="3.5" fill="#a16207"/>`} };

Object.assign(SKILLS,{
  loS1:{ name:'第二刀鋒', free:c=>!!(c&&c.crystal), desc:c=>`${c&&c.crystal?'（每回合第一次施放不耗行動點）':''}進入三回合反制狀態：我方被攻擊時，群體反擊 攻擊×(${c&&c.crystal?140:95}% + 復仇×2%) 魔法傷害；每次反擊 +1 層憤怒（攻擊 +3%，上限 5 層）。${c&&c.crystal?'每次反擊為血量最低的隊友回復 攻擊×40%。':''}`,
    use(c){ addBuff(c,{key:'lodyStance',name:'反制',turns:3,good:true,dispellable:false}); } },
  loS2:{ name:'一斬', attack:true, desc:c=>`全隊獲得 攻擊×(復仇×8%) 護盾，並群體 攻擊×135% 魔法傷害（視為反擊）。${c?`（目前護盾 ${Math.round(stat(c,'atk')*c.rev*.08)}）`:''}`,
    use(c){ const s=stat(c,'atk')*c.rev*.08; aliveAllies().forEach(a=>giveShield(a,s));
      c.rev=Math.min(20,c.rev+1); E().forEach(e=>dealDamage(c,e,1.35,{type:'magic',counter:true,dmgBonus:lodyHitUp(c)})); } },
  loUlt:{ name:'衝擊', attack:true, desc:c=>`群體 攻擊×${c&&c.crystal?500:350}% 魔法傷害（視為反擊）。獲得${c&&c.crystal?'五':'三'}次再現：反擊時再反擊一次${c&&c.crystal?'，隊友反擊時也會跟著反擊':''}；爆傷 +15% 持續兩回合。`,
    use(c){ c.rev=Math.min(20,c.rev+1); E().forEach(e=>dealDamage(c,e,c.crystal?5:3.5,{type:'magic',counter:true,ult:true,dmgBonus:lodyHitUp(c),label:'大招'}));
      c.reprise+=c.crystal?5:3; addBuff(c,{key:'impact',name:'衝擊',turns:2,good:true,mods:{critDmg:.15}}); } },
});
