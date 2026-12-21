'use strict';
// 莎拉諾娃（2.7上半）
CHARS.sarah={ name:'莎拉諾娃', ver:'2.7上半', star:5, elem:'火', gender:'女性', tags:'燃燒/薪火/輔助/生存', color:'#fb923c',
  hp:1150, atk:105, def:70, cr:.1, cd:.5,
  passives:[
    ['紅刀','解鎖薪火。每回合開始自身獲得兩層薪火。我方任一隊友被敵人攻擊時，消耗兩層薪火自動施放技能 1 戰地天使（每回合最多兩次）。薪火沒有上限，並隨敵方身上的燃燒總層數變化。<br>每次自動施放護盾 +1 大招點；大招點已滿時溢出的 1 點轉成一層「蓄勢待發」，達到兩層自動施放大招。'],
    ['救援精神','每回合獲得一層救護之心。自身攻擊時消耗所有救護之心（N 層），轉成 N 層「曙光」：每層使我方全體爆擊率 +7%（上限 49%，永久）。<br>我方處在護盾下時獲得 20% 免傷。'] ],
  init:c=>{ c.kindle=0; c.heart=0; c.angel=0; c.ready=0; },
  res:c=>`薪火 ${kindle(c)}（共用 ${c.kindle}＋敵方燃燒）・救護之心 ${c.heart}・曙光 +${pct(state.sarahCr||0)}・蓄勢待發 ${c.ready}/2`,
  turnStart(c){ c.kindle+=2; c.heart++; c.angel=0; },
  // 紅刀：任一隊友被攻擊 → 消耗自身兩層薪火，自動施放戰地天使
  onAttacked(self,victim){
    if(!victim||!victim.isAlly||!self.alive||self.kindle<2||self.angel>=2||!E().length) return;
    self.kindle-=2; self.angel++;
    log(`🔥 ${self.name}【紅刀】${victim.name} 被攻擊，消耗兩層薪火自動施放 戰地天使（本回合 ${self.angel}/2）`); vfxCast(self,'saS1'); SKILLS.saS1.use(self);
    if(self.ult>=ultCap(self)){ self.ready++; floatText(self,`蓄勢待發 ${self.ready}/2`,'info'); log(`🔥 ${self.name}【紅刀】大招點溢出，蓄勢待發 ${self.ready}/2`);
      if(self.ready>=2){ self.ready=0; react(async()=>{
        if(!self.alive||!E().length) return;
        log(`🔥 ${self.name}【蓄勢待發】自動施放大招`); banner('莎拉諾娃・自動大招 廢墟之中的光明',CHARS.sarah.color,true);
        const show=typeof vfxOn==='function'&&vfxOn();
        if(show) await playUltCast(self,SKILLS.saUlt);
        if(!self.alive||!E().length||!allies.includes(self)) return;
        self.casting='ult'; SKILLS.saUlt.use(self); self.casting=null; hook('onCast',self,SKILLS.saUlt,true,true);
        render(); await wait(show?CHARFX.sarah.ultRecovery:400);
      }); } }
    else addUlt(self,1);
  },
  skills:['saS1','saS2'], ult:'saUlt',
  look:{hair:['#fed7aa','#9a3412'],eye:'#c2410c',outfit:'#fff7ed',trim:'#ea580c',accent:'#ef4444',
    front:`<path d="M80 66 h10 v-6 h6 v6 h10 v6 h-10 v6 h-6 v-6 h-10z" transform="translate(-8 4) scale(.9)" fill="#ef4444"/><path d="M16 30 q4 8 -1 14 q8 -6 1 -14z" fill="#fb923c"/>`} };

Object.assign(SKILLS,{
  saS1:{ name:'戰地天使', desc:()=>`我方全體獲得 攻擊×175% 的護盾（可疊加），淨化各一層減益；之後我方處在護盾下時傷害 +15%。薪火超過 45 時再多清一層。`,
    use(c){ aliveAllies().forEach(a=>{ giveShield(a,stat(c,'atk')*1.75);
        for(let k=0;k<(kindle(c)>45?2:1);k++){ const i=a.buffs.map(b=>!b.good).lastIndexOf(true); if(i>=0) a.buffs.splice(i,1); } });
      state.sarahShield=true; } },
  saS2:{ name:'道德標準', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害並賦予 5 層燃燒；我方薪火超過 50 時本次倍率額外 +125%。`,
    use(c){ const t=T(); sarahHeart(c); dealDamage(c,t,1.75+(kindle(c)>50?1.25:0),{type:'magic'}); addBurn(t,5,c); } },
  saUlt:{ name:'廢墟之中的光明', attack:true, desc:()=>`全體 攻擊×350% 魔法傷害並賦予 3 層燃燒，這次大招爆擊傷害 +35%；薪火超過 30 時，我方攻擊 +25%（三回合），並獲得五層光暈：攻擊敵人時一層光暈轉成一層燃燒。`,
    use(c){ const big=kindle(c)>30; sarahHeart(c); E().forEach(e=>{ dealDamage(c,e,3.5,{type:'magic',ult:true,critDmgBonus:.35,label:'大招'}); addBurn(e,3,c); });
      if(big){ teamBuff({key:'ruinLight',name:'光明',turns:3,good:true,mods:{atkPct:.25}}); aliveAllies().forEach(a=>a.halo=5); log('全隊獲得五層光暈'); } } },
});
