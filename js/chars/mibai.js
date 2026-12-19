'use strict';
// 米白油畫（2.4下半）
CHARS.mibai={ name:'米白油畫', ver:'2.4下半', star:5, elem:'水', gender:'女性', tags:'輔助/行動點/爆擊', color:'#fcd9b6',
  hp:1000, atk:110, def:55, cr:.15, cd:.55,
  passives:[
    ['藝術氣氛','氣氛達到 10／20／30 層時全隊獲得：10 層 全體增傷 15%；20 層 爆率 +35%；30 層 每回合開始額外一點行動點，且單一角色可以連續行動三次。'],
    ['力場','我方每回合開始獲得 4 層魅力；每當有人施放技能，消耗 2 層魅力為米白油畫提供 2 層氣氛。'] ],
  init:c=>{ c.atmo=0; c.charm=0; c.freeNext=false; },
  res:c=>`氣氛 ${c.atmo}${c.atmo>=30?'（滿）':''}・魅力 ${c.charm}${c.freeNext?'・🆓連續行動':''}`,
  turnStart(c){ c.charm=4; },
  onCast(self,user,sk,isUlt,passive){ if(isUlt||passive||self.charm<2) return; self.charm-=2; mibaiAtmo(self,2); },
  onDamage(self,src,tgt,info){ if(!info.dot&&hasBuff(tgt,'inspire')) mibaiAtmo(self,2,true); },
  skills:['mbS1','mbS2'], ult:'mbUlt',
  look:{hair:['#fff7ed','#c2410c'],eye:'#0369a1',outfit:'#fffbeb',trim:'#fb923c',accent:'#38bdf8',
    front:`<path d="M78 98 L88 40" stroke="#92400e" stroke-width="2"/><path d="M88 40 q3 -6 0 -10 q-3 4 0 10z" fill="#38bdf8"/>
    <ellipse cx="16" cy="78" rx="10" ry="7" fill="#fef3c7" stroke="#c2410c"/><circle cx="12" cy="76" r="1.8" fill="#ef4444"/><circle cx="17" cy="74" r="1.8" fill="#3b82f6"/><circle cx="20" cy="79" r="1.8" fill="#22c55e"/>`} };

Object.assign(SKILLS,{
  mbS1:{ name:'透視', desc:()=>`自身獲得五層氣氛；我方爆傷 +35%、爆率 +25%，持續三回合，期間溢出爆率轉爆傷。米白油畫下一次施放技能不消耗行動點（連續行動）。`,
    use(c){ mibaiAtmo(c,5); teamBuff({key:'perspect',name:'透視',turns:3,good:true,mods:{critDmg:.35,critRate:.25}}); teamBuff({key:'overflow',name:'溢出',turns:3,good:true}); c.freeNext=true; } },
  mbS2:{ name:'入侵思考', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，敵人獲得兩回合「靈感提取」：我方每次攻擊它，米白油畫 +2 層氣氛。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,{type:'magic'}); addBuff(t,{key:'inspire',name:'靈感提取',turns:2,good:false}); } },
  mbUlt:{ name:'顏色混合術', attack:true, desc:()=>`全體 攻擊×195% 魔法傷害，我方爆率 +25%（兩回合），自身立即獲得五層氣氛。`,
    use(c){ E().forEach(e=>dealDamage(c,e,1.95,{type:'magic',ult:true,label:'大招'})); teamBuff({key:'colorMix',name:'混色',turns:2,good:true,mods:{critRate:.25}}); mibaiAtmo(c,5); } },
});
