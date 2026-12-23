'use strict';
// 曼蒂（2.3下半）
CHARS.mandy={ name:'曼蒂', ver:'2.3下半', star:5, elem:'木', gender:'女性', tags:'力場/輔助', color:'#34d399',
  hp:1000, atk:110, def:60, cr:.15, cd:.55,
  passives:[
    ['賦能','入場時力場直接擁有 30 點並進入一階，且在場時至少維持一階。入場獲得兩點大招點數。<br>力場：我方共用，30／65／100 點進入一／二／三階。進入二階後倒數三回合，期間沒升到三階就退回一階；三階持續兩回合，結束後退回一階。退回一階時保留 30 點。'],
    ['影域','敵人生命低於 70／40／10% 時，自動施放一次技能1撫摸感知（每個門檻各一次）。'] ],
  init:c=>{ c.ult=2; },
  battleStart(){ state.field.pts=Math.max(state.field.pts,FIELD_BASE); },
  res:c=>`${fieldTxt()}・全隊爆傷 +${pct(state.teamCd||0)}`,
  onDamage(self,src,tgt,info){
    if(!tgt.alive||!self.alive) return;
    const r=tgt.hp/tgt.maxHp; tgt.shadow=tgt.shadow||0;
    const th=[.7,.4,.1]; if(tgt.shadow<3&&r<th[tgt.shadow]){ while(tgt.shadow<3&&r<th[tgt.shadow]) tgt.shadow++;
      log(`🌑 ${self.name}【影域】${tgt.name} 生命跌破門檻，自動施放 撫摸感知`); anim(self,'lunge'); mandyHit(self,tgt,'影域・撫摸感知'); }
  },
  roundEnd(c){ if(hasBuff(c,'thousand')){ addField(10); state.teamCd=Math.min(.25,(state.teamCd||0)+.05); log('千兆：力場 +10，全隊爆傷永久 +5%'); } },
  skills:['mdS1','mdS2'], ult:'mdUlt',
  look:{hair:['#a7f3d0','#065f46'],eye:'#047857',outfit:'#ecfdf5',trim:'#10b981',accent:'#f87171',
    front:`<circle cx="84" cy="70" r="13" fill="none" stroke="#34d399" stroke-dasharray="3 2"/><circle cx="84" cy="70" r="7" fill="none" stroke="#6ee7b7"/><circle cx="84" cy="70" r="2" fill="#f87171"/>`} };

Object.assign(SKILLS,{
  mdS1:{ name:'撫摸感知', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，力場一／二／三階時傷害 +20／40／60%，並注入 10 點力場。`,
    use(c){ mandyHit(c,T()); } },
  mdS2:{ name:'千兆', desc:()=>`進入三回合狀態：每回合結束為我方注入 10 點力場，並永久提高我方爆傷 5%（最多 25%）；期間我方溢出的爆率轉為爆傷。`,
    use(c){ addBuff(c,{key:'thousand',name:'千兆',turns:3,good:true}); teamBuff({key:'overflow',name:'溢出',turns:3,good:true}); } },
  mdUlt:{ name:'紅花', freeUlt:true, desc:()=>`不消耗行動點。三階倒數中則延長一回合；把目前的力場點數轉成我方全體爆率（1 點＝0.36%），溢出的爆率轉爆傷。`,
    use(c){ const f=state.field; if(f.lock>0){ f.lock++; log('紅花：力場三階倒數延長一回合'); }
      teamBuff({key:'redFlower',name:'紅花',turns:999,good:true,mods:{critRate:f.pts*.0036}}); allies.forEach(a=>{ const b=a.buffs.find(x=>x.key==='redFlower'); if(b) b.mods={critRate:f.pts*.0036}; });
      teamBuff({key:'overflow',name:'溢出',turns:999,good:true}); log(`紅花：我方爆率 +${pct(f.pts*.0036)}`); } },
});
