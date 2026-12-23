'use strict';
// 伊格妮絲（3.7下半）火系 女性・餘暉／輔助，照鷺鷥的專屬搭檔（Claude 設計）
// 燈油 c.agOil（最多 30）：溢出的餘暉（v23.js addGlow）＋每次打出餘暉的 20%（glowFire）；回合開始倒回最多 10 點並染色
// 殘羽、照路、萬羽歸燈對光羽的影響在 js/systems/v23.js glowFire 與 js/chars/egret.js
const AG_OIL=30, AG_STEPS=[[40,.45],[30,.3],[20,.2]];
const agOn=()=>findAlly('agnes');
const agFeast=()=>{ const c=agOn(); return !!c&&hasBuff(c,'agUlt'); };
function agStore(n,why){ const c=agOn(); if(!c||n<=0) return; const b=c.agOil; c.agOil=Math.min(AG_OIL,b+n); if(c.agOil>b) log(`🏮 ${c.name}【長明燈】${why}，燈油 +${c.agOil-b}（${c.agOil}/${AG_OIL}）`); }
const agTop=()=>Object.entries(state.glowDye||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])[0]?.[0];
function agLight(){
  const c=agOn(); if(!c) return; const hit=AG_STEPS.find(([n])=>state.glow>=n); if(!hit) return;
  const cur=c.buffs.find(b=>b.key==='agLight'); if(cur&&cur.mods.atkPct>=hit[1]) return;
  allies.forEach(a=>{ a.buffs=a.buffs.filter(b=>b.key!=='agLight'); });
  teamBuff({key:'agLight',name:'引羽',turns:1,good:true,mods:{atkPct:hit[1]}});
  log(`🏮 ${c.name}【引羽】餘暉達 ${hit[0]} 點：全隊攻擊 +${Math.round(hit[1]*100)}%`);
}

CHARS.agnes={ name:'伊格妮絲', ver:'3.7下半', star:5, elem:'火', gender:'女性', tags:'餘暉/輔助/增益', color:'#f2a65a',
  hp:1040, atk:115, def:56, cr:.1, cd:.5,
  passives:[
    ['長明燈','溢出上限的餘暉，以及每次打出餘暉的 20%，存成「燈油」（最多 30 點）。每回合開始倒回最多 10 點餘暉，並染成上回合最多的屬性。<br>伊格妮絲在場時也會開啟餘暉：我方回合結束時每一點打一次 全隊平均攻擊×95%。'],
    ['引羽','我方餘暉疊到 20／30／40 點時，我方全體攻擊 +20／30／45%（當回合）。照鷺鷥每打出四道光羽，追加一道「殘羽」：群體 攻擊×425% 物理傷害，算照鷺鷥的傷害。'] ],
  init:c=>{ Object.assign(c,{agOil:0,agFe:0,agElem:null}); },
  res:c=>`餘暉 ${state.glow||0}/${glowCap()}・燈油 ${c.agOil}/${AG_OIL}・殘羽 ${c.agFe%4}/4${hasBuff(c,'agUlt')?'・萬羽歸燈':''}`,
  turnStart(c){ const n=Math.min(10,c.agOil,Math.max(0,glowCap()-(state.glow||0))); if(!n) return;
    c.agOil-=n; addGlow(n,c); const el=c.agElem||c.elem; if(egOn()) egDye(el,n); log(`🏮 ${c.name}【長明燈】倒回 ${n} 點餘暉${egOn()?`，染成${el}屬性`:''}`); },
  onCast(self,user,sk,isUlt){ if(!isUlt&&hasBuff(user,'agLamp')) addGlow(2,user); },
  skills:['agS1','agS2'], ult:'agUlt',
  look:{hair:['#fbe3c0','#b06a2c'],eye:'#ea8a2f',outfit:'#24344d',trim:'#f2a65a',accent:'#ffd9a0',
    front:`<rect x="78" y="66" width="14" height="18" rx="4" fill="#ffd9a0" stroke="#8a4b16"/><path d="M85 70 q5 6 0 11 q-5 -5 0 -11z" fill="#f97316"/><path d="M80 66 q5 -7 10 0" stroke="#8a4b16" fill="none"/>`} };

Object.assign(SKILLS,{
  agS1:{ name:'點燈', free:()=>!!egOn(), desc:()=>'注入 6 點餘暉。指定一名隊友（沒指定時給照鷺鷥）持燈兩回合：攻擊時染色 1 → 3 點，每放一次技能再注入 2 點餘暉。照鷺鷥在場時，每回合第一次施放不耗行動點。',
    use(c){ addGlow(6,c); const u=state.allyPick||egOn()||aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]||c;
      addBuff(u,{key:'agLamp',name:'持燈',turns:2,good:true}); floatText(u,'持燈','info'); } },
  agS2:{ name:'照路', attack:true, desc:()=>'群體 攻擊×150% 魔法傷害。兩回合內，餘暉與光羽對牠們穿透 +30%、爆擊傷害 +40%。',
    use(c){ E().forEach(e=>{ dealDamage(c,e,1.5,{type:'magic'}); if(e.alive) addBuff(e,{key:'agPath',name:'照路',turns:2,good:false}); }); } },
  agUlt:{ name:'萬羽歸燈', desc:()=>'持續兩回合：餘暉上限 +10，光羽上限多一道，共鳴只需 3 點同屬性，加成 +30% → +50%。施放時注入 8 點餘暉。',
    use(c){ addBuff(c,{key:'agUlt',name:'萬羽歸燈',turns:2,good:true,dispellable:false}); addGlow(8,c); } },
});
