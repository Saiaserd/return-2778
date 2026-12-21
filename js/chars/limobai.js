'use strict';
// 李末白（2.4冬季限定）
CHARS.limobai={ name:'李末白', ver:'2.4冬季限定', star:5, elem:'土', gender:'女性', tags:'負面狀態/追擊', color:'#b45309',
  hp:1050, atk:125, def:60, cr:.15, cd:.6,
  passives:[
    ['東河西山','我方每賦予敵人一層負面狀態 +1 點，滿 4 點觸發特殊追擊「古來武術」：單體 攻擊×185% 物理傷害，並讓敵人再陷入一種負面狀態。我方每追擊一次獲得一層「天時」（兩回合），每層穿透 +3%。'],
    ['兩土分界之義','技能1為攻擊類、技能2為負面狀態類。我方施放攻擊類技能：古來武術傷害 +10%（最多 30%），自身一層舞龍（爆率 +5%，最多 7 層）。我方施放負面狀態類技能（每回合一次）：敵方負面狀態延長一回合（每個最多兩次），並視為賦予一次負面狀態。'] ],
  init:c=>{ c.river=0; c.tian=0; c.tianT=0; c.wuBonus=0; c.dragon=0; c.extUsed=false; c.realm=null; },
  res:c=>`東河西山 ${c.river}/${limoNeed(c)}・天時 ${c.tian}・舞龍 ${c.dragon}/7${hasBuff(c,'limoRealm')?'・'+{red:'紅土之界',green:'綠土之界',yy:'陰陽調和'}[c.realm]:''}`,
  turnStart(c){ c.extUsed=false;
    if(hasBuff(c,'limoRealm')&&c.realm==='red') c.evoI=true;
    if(hasBuff(c,'limoRealm')&&c.realm==='green') E().forEach(e=>chaosApply(c,e,1)); },
  roundEnd(c){ if(c.tianT>0&&--c.tianT===0) c.tian=0; },
  onDebuff(self,e){ self.river++; if(self.river>=limoNeed(self)){ self.river-=limoNeed(self); limoChase(self,e); } },
  onChase(self){ self.tian++; self.tianT=2; },
  onCast(self,user,sk,isUlt,passive){
    if(isUlt||passive) return;
    if(user.castType==='atk'){ self.wuBonus=Math.min(.3,self.wuBonus+.1); self.dragon=Math.min(7,self.dragon+1); self.permCritRate=self.dragon*.05; }
    else if(user.castType==='deb'&&!self.extUsed){ self.extUsed=true; let n=0;
      E().forEach(e=>e.buffs.forEach(b=>{ if(!b.good&&b.turns<90&&(b.ext||0)<2){ b.ext=(b.ext||0)+1; b.turns++; n++; } }));
      log(`⛰ ${self.name}【兩土分界之義】敵方負面狀態延長一回合（${n} 個）`); if(T()) noteDebuff(T()); }
  },
  skills:['lmS1','lmS2'], ult:'lmUlt',
  look:{hair:['#292524','#0c0a09'],eye:'#b91c1c',outfit:'#f5f5f4',trim:'#b45309',accent:'#16a34a',
    front:`<path d="M80 104 L90 28" stroke="#78350f" stroke-width="2.5"/><path d="M90 28 l3 -8 l-1 9z" fill="#e5e7eb"/><path d="M86 52 h10 M85 60 h10" stroke="#dc2626" stroke-width="1.5"/>
    <circle cx="14" cy="44" r="4" fill="#dc2626"/><circle cx="22" cy="44" r="4" fill="#16a34a"/>`} };

Object.assign(SKILLS,{
  lmS1:{ name:'紅來眼界', attack:true, desc:()=>`單體 攻擊×205% 物理傷害，自身攻擊 +25%（一回合）。紅土之界中會重複再施放一次。（攻擊類型）`,
    use(c){ const pen=limoPen(c); addBuff(c,{key:'redEye',name:'眼界',turns:1,good:true,mods:{atkPct:.25}}); dealDamage(c,T(),2.05,{pen});
      if(hasBuff(c,'limoRealm')&&c.realm==='red'&&E().length){ log('紅土之界：紅來眼界再施放一次'); dealDamage(c,T(),2.05,{pen,label:'紅土・重複'}); } } },
  lmS2:{ name:'綠來聽從', attack:true, desc:()=>`單體 攻擊×185% 物理傷害，隨機賦予兩種負面狀態（一回合）；綠土之界中再多一種。（負面狀態類型）`,
    use(c){ const t=T(); dealDamage(c,t,1.85,{pen:limoPen(c)}); chaosApply(c,t,2+(hasBuff(c,'limoRealm')&&c.realm==='green'?1:0)); } },
  lmUlt:{ name:'聽命-轟擊-分隔紅綠', desc:()=>`進入三回合增幅：依我方至今施放的技能類型，攻擊類多→紅土之界（追擊傷害 +20%、穿透 +10%、每回合技能1獲得調節 ×1.15）；負面類多→綠土之界（古來武術只需 3 層、每回合開始賦予敵人一種負面狀態）；一樣多→陰陽調和（攻擊與爆傷 +15%）。`,
    use(c){ const a=state.castCount.atk, d=state.castCount.deb; c.realm=a>d?'red':d>a?'green':'yy';
      addBuff(c,{key:'limoRealm',name:{red:'紅土',green:'綠土',yy:'陰陽'}[c.realm],turns:3,good:true,dispellable:false,
        mods:c.realm==='red'?{chaseDmg:.2,pen:.1}:c.realm==='yy'?{atkPct:.15,critDmg:.15}:{}});
      if(c.realm==='red') c.evoI=true;
      log(`⛰ ${c.name} 進入${{red:'紅土之界',green:'綠土之界',yy:'陰陽調和'}[c.realm]}（攻擊類 ${a}／負面類 ${d}）`); } },
});
