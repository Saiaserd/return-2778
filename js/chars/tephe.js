'use strict';
// 泰普荷（1.7上半）
CHARS.tephe={ name:'泰普荷', ver:'1.7上半', star:5, elem:'火', gender:'女性', tags:'燃燒/副C/輔助', color:'#f97316',
  hp:1000, atk:115, def:55, cr:.15, cd:.55,
  passives:[
    ['火花','敵人燃燒達到 30 層時，泰普荷進入「火熱」：物理傷害 +25%、焰刀燃燒層數翻倍（永久）。<br>燃燒：每層於回合結束造成 基礎攻擊×30% 物理傷害；敵人回合開始消耗 3 層（超過 20 層消耗翻倍）；上限 30 層。'],
    ['魅力於此','任一敵人燃燒達到 10／20／30 層時，泰普荷攻擊力 +500／2000／3500（達成一次即永久）。'] ],
  init:c=>{ c.tepLvl=0; c.flatAtk=0; c.hot=false; if(c.crystal) Object.assign(c,{fireChar:true,fireOver:0,effUp:0}); /* 入場 50 層薪火在 fireLink（全隊共用） */ },
  res:c=>c.crystal?`薪火 ${c.fire}/${tpCap(c)}${c.fireOver?`（溢出儲存 ${c.fireOver}/40）`:''}・效率 ×${tpEff(c).toFixed(2)}・全隊攻擊 +${pct(tpAtk(c))}・自身攻擊 +${tpFlat(c)}${c.hot?'・🔥火熱':''}`:`攻擊 +${c.flatAtk}${c.hot?'・🔥火熱':''}`,
  dmgMod:(c,t,opt)=>c.hot&&(opt.type||'phys')==='phys'?(c.crystal?.35:.25):0,
  turnStart(c){ if(c.crystal) tpSync(c); },   // 薪火是全隊共用，被貝利爾、莎拉諾娃改動後在回合開始重算攻擊加成   // 新上場的隊友也拿到全隊攻擊加成
  onDamage(self,src,tgt,info){ if(info.dot||!tgt.alive||!hasBuff(src,'superFlame')||src.flameUsed) return; src.flameUsed=true; addBurn(tgt,3,self); },
  skills:['tpS1','tpS2'], ult:'tpUlt',
  look:{hair:['#fdba74','#9a3412'],eye:'#dc2626',outfit:'#431407',trim:'#f97316',accent:'#fbbf24',
    front:`<path d="M80 100 L88 40" stroke="#fef3c7" stroke-width="2.5"/><path d="M88 40 q6 8 0 16 q8 -10 0 -16z M86 52 q7 6 2 14 q7 -9 -2 -14z" fill="#f97316"/>
    <path d="M16 30 q4 8 -1 14 q8 -6 1 -14z" fill="#fb923c"/>`} };

// ---- 晶化：戲劇性燃燒（泰普荷自己的薪火） ----
const tpCap=c=>fireCap();   // 全隊共用薪火上限
const tpEff=c=>1+(c.hot?.25:0)+(c.effUp||0);
const tpAtk=c=>c.fire>70?.35:c.fire>50?.25:c.fire>30?.15:0;   // 晶化二：我方薪火 >30／50／70 → 全隊攻擊 +15／25／35%
const tpFlat=c=>(c.fire>70?400:c.fire>50?200:c.fire>30?100:0)*NUMK;   // 晶化二：同門檻，泰普荷自身再 +500／1000／2000 攻擊力
function tpSync(c){ const v=tpAtk(c); c.flatAtk=tpFlat(c); aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key==='tpDrama'); if(b) b.mods={atkPct:v}; else addBuff(a,{key:'tpDrama',name:'戲劇性燃燒',turns:9999,good:true,dispellable:false,mods:{atkPct:v}}); }); }
function tpGain(c,n){   // 疊一層燃燒 → 一層薪火（乘效率），滿了存進溢出（最多 40）
  if(!c||!c.alive||!c.crystal||n<=0) return;
  const g=Math.max(1,Math.round(n*tpEff(c))), add=Math.min(g,Math.max(0,tpCap(c)-c.fire)), over=Math.min(g-add,40-c.fireOver);
  c.fire+=add; c.fireOver+=Math.max(0,over); if(add) floatText(c,`薪火 +${add}`,'info'); tpSync(c);
}
function tpRelease(c){ if(!c.fireOver) return; const n=c.fireOver; c.fireOver=0; c.fire=Math.min(tpCap(c),c.fire+n); log(`🔥 ${c.name}【晶化二】溢出儲存的 ${n} 層薪火一口氣返回（薪火 ${c.fire}）`); tpSync(c); }
Object.assign(SKILLS,{
  tpS1:{ name:'焰刀', attack:true, desc:c=>c&&c.crystal?`群體 攻擊×175% 物理傷害，給敵人 5 層燃燒（火熱時翻倍為 10 層），並降低物理防禦 25%（兩回合）。`:`單體 攻擊×175% 物理傷害，給敵人 3 層燃燒（火熱時翻倍為 6 層）。`,
    use(c){ if(c.crystal){ E().forEach(e=>{ dealDamage(c,e,1.75); addBuff(e,{key:'tpCut',name:'焰刀',turns:2,good:false,mods:{physDefDown:.25}}); addBurn(e,c.hot?10:5,c); }); return; }
      const t=T(); dealDamage(c,t,1.75); addBurn(t,c.hot?6:3,c); } },
  tpS2:{ name:'一杯之舞', desc:()=>`全隊獲得三回合「超火焰」：攻擊敵人時賦予 3 層燃燒（每人每回合只能觸發一次）。`,
    use(c){ teamBuff({key:'superFlame',name:'超火焰',turns:3,good:true,mods:c.crystal?{critRate:.2,critDmg:.35}:undefined});
      if(c.crystal){ if(!c.effUp){ c.effUp=.1; log(`　${c.name} 薪火效率 +10%`); } log('　超火焰期間我方爆率 +20%、爆傷 +35%（晶化三）'); } } },
  tpUlt:{ name:'黑夜的光明', attack:true, desc:c=>c&&c.crystal?`（不佔行動格）立刻消耗一半薪火，對敵方全體造成 消耗薪火（最多 70）×35% 攻擊力物理傷害，之後全體敵人 +10 層燃燒；溢出儲存的薪火一口氣返回。`:`對敵方全體造成 燃燒層數×15% 攻擊力物理傷害；之後全體敵人 +5 層燃燒，主目標再 +5 層；接下來三回合敵人每回合開始 +2 層燃燒。`,
    use(c){ const t=T();
      if(c.crystal){ const n=Math.floor(c.fire/2), k=Math.min(70,n), atk=stat(c,'atk'); c.fire-=n;   // 傷害用消耗薪火前的攻擊力
        tpSync(c); log(`🔥 ${c.name} 消耗 ${n} 層薪火（倍率 ${k*35}%）`);
        if(k) E().forEach(e=>dealDamage(c,e,k*.35,{ult:true,base:atk,label:`大招・薪火×${k}`})); E().forEach(e=>addBurn(e,10,c)); tpRelease(c); return; }
      E().forEach(e=>{ if(e.burn>0) dealDamage(c,e,e.burn*.15,{ult:true,label:`大招・燃燒×${e.burn}`}); });
      E().forEach(e=>addBurn(e,5,c)); if(t&&t.alive) addBurn(t,5,c);
      E().forEach(e=>addBuff(e,{key:'tepNight',name:'黑夜',turns:3,good:false,dispellable:false})); } },
});
