'use strict';
// 水晶迪斯可（2.0上半）
const DS_MAX=100, dsUltTune=(c,lv)=>1+(adjMult(lv,c)-1)*.5, ADJ_NAME=['','一','二','三','四'];
CHARS.disco={ name:'水晶迪斯可', ver:'2.0上半', star:5, elem:'光', gender:'女性', tags:'輔助/調節/增益', color:'#e879f9',
  hp:1000, atk:110, def:55, cr:.15, cd:.55,
  passives:[
    ['能量獲取','我方所有技能被賦予「調節」：調節一＝原倍率、調節二＝倍率 ×1.15、調節三＝倍率 ×1.3（調節只持續一回合）。我方以調節二／三施放技能時，迪斯可獲得 1／2 點大招點。'],
    ['夜光迪斯可','黑夜能量超過 10／20／30 時，我方技能與追擊傷害 +15／25／35%。'] ],
  init:c=>{ c.night=0; c.nightT=0; c.dance=0; c.torn=0; c.slip=false; },
  res:c=>{ const lv=adjLevel(c,'dsUlt'); return `黑夜能量 ${c.night}/${DS_MAX}・技能與追擊 +${pct(discoNight(c))}`+(c.crystal?`・舞蹈 ${c.dance}・大招倍率 ${500+c.torn*25}%・大招調節 ×${dsUltTune(c,lv).toFixed(2)}`:''); },
  turnStart(c){ c.slip=true; },
  // 晶化：舞蹈每層 +0.2% 魔法穿透、+0.2% 魔法獨立創傷；自己的調節也作用在大招（效果一半）
  penMod:(c,type)=>c.crystal&&type==='magic'?Math.min(.9,c.dance*.002):0,
  dmgMul(c,opt,type){ if(!c.crystal||type!=='magic') return 1; let m=1+c.dance*.002; if(opt.ult){ const lv=adjLevel(c,'dsUlt'); m*=(1+.05*lv)*dsUltTune(c,lv); } return m; },
  dmgMod:(c,t,opt)=>c.crystal&&opt.ult&&adjLevel(c,'dsUlt')>=2?.25:0,
  skills:['dsS1','dsS2'], ult:'dsUlt',
  look:{hair:['#f5d0fe','#a21caf'],eye:'#c026d3',outfit:'#1e1b4b',trim:'#e879f9',accent:'#fde047',
    front:`<circle cx="84" cy="30" r="9" fill="#cbd5e1" stroke="#64748b"/><path d="M75 30 h18 M84 21 v18 M78 24 l12 12 M90 24 l-12 12" stroke="#f0abfc" stroke-width=".7"/>
    <path d="M84 21 V8" stroke="#94a3b8"/>`} };

Object.assign(SKILLS,{
  dsS1:{ name:'與我同行', desc:()=>'',
    use(c){ const was=c.night; c.night=Math.min(DS_MAX,was+(c.crystal?10:7)); c.nightT=3; floatText(c,`黑夜能量 +${c.night-was}`,'info');
      if(!c.crystal) return teamBuff({key:'discoCr',name:'同行',turns:999,good:true,mods:{critRate:.25}});
      c.dance+=c.night-was; const k=c.night>30?2:1;
      aliveAllies().forEach(a=>{ a.buffs=a.buffs.filter(b=>b.key!=='dsJoy'); addBuff(a,{key:'dsJoy',name:'告白之舞',turns:3,good:true,mods:{critRate:.4*k,critDmg:.2*k}}); });
      addBuff(c,{key:'dsVow',name:'告解',turns:3,good:true}); } },
  dsS2:{ name:'不醉不歸', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),1.95,{type:'magic'});
      if(c.crystal) return aliveAllies().forEach(a=>{ a.dsLong=Math.min(3,(a.dsLong||0)+2); a.dsLongT=2; floatText(a,`調節${ADJ_NAME[adjLevel(a,a.skills[0])]}`,'info'); });
      const f=allies[0]; if(f&&f.alive){ f.adj=Math.min(2,(f.adj||0)+1); floatText(f,'調節 +1','info'); } } },
  dsUlt:{ name:'環狀光線下的狂歡', attack:true, desc:()=>'',
    use(c){
      if(c.crystal){ const n=E().reduce((s,e)=>s+dispel(e,99),0); c.torn=Math.min(4,c.torn+n);   // 每驅散一個增益，倍率永久 +25%（最多 +100%）
        E().forEach(e=>dealDamage(c,e,5+.25*c.torn,{type:'magic',ult:true,critDmgBonus:.25,label:'大招'}));
        aliveAllies().forEach(a=>{ a.dsAdj=2; floatText(a,`調節${ADJ_NAME[adjLevel(a,a.skills[0])]}`,'info'); }); return; }
      E().forEach(e=>dealDamage(c,e,4.0,{type:'magic',ult:true,label:'大招'})); aliveAllies().forEach(a=>{ a.adj=2; floatText(a,'調節三','info'); }); E().forEach(e=>dispel(e,99)); } },
});
