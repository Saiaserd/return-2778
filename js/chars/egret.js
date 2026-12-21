'use strict';
// 照鷺鷥（3.5 冬季限定）暗系 女性・餘暉／主C／群體
// 聚光成羽：在場時餘暉上限變為 40；打出餘暉時每 10 點聚成一道「光羽」（群體 攻擊×850% 物理，最多 4 道），剩下的照原本單發。一道光羽對其他角色的「每發餘暉」效果視為 10 發
// 染色：我方每次攻擊把 1 點餘暉染成攻擊者的屬性（state.glowDye）；一道光羽中同屬性 ≥5 點 → 共鳴（傷害 +30%、視為該屬性）。每打出一道光羽，自身物傷 +5%（最多 +75%，整場）。入場自身攻擊 +45%（永久）
// 光羽算照鷺鷥自己的傷害：吃她的爆擊、增傷、武器；攻擊力跟餘暉一樣用全隊平均，照影那回合改用她自己的
// 連射流程在 js/systems/v23.js 的 glowFire
const EG_SHOTS=10;   // 一道光羽視為幾發
const egOn=()=>findAlly('egret');
const egWinter=c=>hasBuff(c,'egWinter');
const egNeed=c=>egWinter(c)?8:10, egMax=c=>egWinter(c)?5:4;
const egDyed=()=>Object.values(state.glowDye||{}).reduce((s,n)=>s+n,0);
function egDye(elem,n){
  if(!elem||elem==='—') return 0;
  const k=Math.min(n,(state.glow||0)-egDyed()); if(k<=0) return 0;
  state.glowDye=state.glowDye||{}; state.glowDye[elem]=(state.glowDye[elem]||0)+k; return k;
}
// 把染色的餘暉分給各道光羽：先湊滿 5 點同屬性（共鳴），再盡量讓每道的屬性種類多
function egSplit(count,need){
  const left={...(state.glowDye||{})}, out=Array.from({length:count},()=>({})), size=f=>Object.values(f).reduce((s,n)=>s+n,0);
  const top=()=>Object.keys(left).filter(k=>left[k]>0).sort((a,b)=>left[b]-left[a]);
  out.forEach(f=>{ const k=top()[0]; if(k&&left[k]>=5){ f[k]=5; left[k]-=5; } });
  for(let moved=true;moved;){ moved=false;
    out.forEach(f=>{ if(size(f)>=need) return; const ks=top(), k=ks.find(x=>!f[x])||ks[0]; if(!k) return; f[k]=(f[k]||0)+1; left[k]--; moved=true; }); }
  return out;
}
// 隊友攻擊 → 染色。同一次出手打到多個敵人只染 1 點；持續傷害、附加傷害與光羽本身不算
(function(){ const base=dealDamage;
  dealDamage=function(src,tgt,mult,opt={}){
    const r=base(src,tgt,mult,opt);
    if(src&&src.isAlly&&tgt&&!tgt.isAlly&&r.dmg&&!opt.dot&&!opt.extra&&!opt.glow&&!src.egMark&&egOn()){
      src.egMark=true; queueMicrotask(()=>{ src.egMark=false; });
      egDye(src.elem,1);
    }
    return r;
  }; })();

CHARS.egret={ name:'照鷺鷥', ver:'3.5冬季限定', star:5, elem:'暗', gender:'女性', tags:'餘暉/主C/群體', color:'#a78bfa',
  hp:980, atk:135, def:48, cr:.12, cd:.6,
  passives:[
    ['聚光成羽','照鷺鷥在場時，我方餘暉上限變為 40。回合結束打出餘暉時，每 10 點聚成一道「光羽」：群體 攻擊×850% 物理傷害，最多 4 道；不滿 10 點的部分照原本方式單發打出。一道光羽對其他角色的「每發餘暉」效果視為 10 發。'],
    ['染色','我方任一隊友攻擊時，將 1 點餘暉染成該隊友的屬性。一道光羽中，同一屬性 ≥5 點時觸發「共鳴」：該光羽傷害 +30%，並視為該屬性攻擊。<br>每打出一道光羽，自身物理傷害 +5%，最多 +75%（整場保留）。<br>入場時，自身攻擊力 +45%（永久）。'] ],
  battleStart(c){ addBuff(c,{key:'egEnter',name:'染色・入場',turns:9999,good:true,dispellable:false,mods:{atkPct:.45}}); log(`🪶 ${c.name}【染色】入場，自身攻擊力 +45%`); },
  init:c=>{ Object.assign(c,{feathers:0,egAim:-1,egMark:false}); },
  res:c=>{ const g=state.glow||0, n=Math.min(egMax(c),Math.floor(g/egNeed(c))), d=Object.entries(state.glowDye||{}).filter(([,v])=>v>0).map(([k,v])=>k+v).join(' ');
    return `餘暉 ${g}/${glowCap()}・光羽 ${n}/${egMax(c)} 道${d?`・染色 ${d}`:''}・物傷 +${Math.min(15,c.feathers)*5}%${c.egAim===state.turn?'・照影':''}`; },
  dmgMod:(c,t,opt)=>(opt.type||'phys')==='phys'?.05*Math.min(15,c.feathers||0):0,
  skills:['egS1','egS2'], ult:'egUlt' };

Object.assign(SKILLS,{
  egS1:{ name:'照影', attack:true, desc:()=>'注入 7 點餘暉（染成照鷺鷥的屬性），自身爆擊率 +25%、爆擊傷害 +50%（永久，不疊加），單體 攻擊×220% 物理傷害。本回合餘暉與光羽以照鷺鷥的攻擊力計算。',
    use(c){ const g=state.glow; addGlow(7,c); egDye(c.elem,state.glow-g); c.egAim=state.turn; addBuff(c,{key:'egS1',name:'照影',turns:9999,good:true,mods:{critRate:.25,critDmg:.5}}); dealDamage(c,T(),2.2); } },
  egS2:{ name:'鷺羽', attack:true, desc:()=>'注入 5 點餘暉，群體 攻擊×180% 物理傷害，敵人物理防禦 -35%，持續兩回合。',
    use(c){ addGlow(5,c); E().forEach(e=>{ dealDamage(c,e,1.8); if(e.alive) addBuff(e,{key:'egBreak',name:'鷺羽',turns:2,good:false,mods:{physDefDown:.35}}); }); } },
  egUlt:{ name:'冬至照鷺', desc:()=>'立刻提前打出一次目前的餘暉與光羽（打完清空）。之後兩回合：聚成光羽的門檻 10 → 8（最多 5 道），每道光羽依其中屬性種類數，每種 +10% 傷害。',
    use(c){ react(async()=>{ if(c.alive&&state.glow>0&&E().length) await glowFire();
      // 本回合剩下的時間＋之後兩個完整回合
      if(c.alive) addBuff(c,{key:'egWinter',name:'冬至照鷺',turns:3,good:true,dispellable:false}); }); } },
});
