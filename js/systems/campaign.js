'use strict';
// ====================== 征途：4 章 24 關，三星評價 ======================
// 關卡用 STAGES.camp 這個隱藏關卡跑，選關時把波次與倍率換成那一關的；星數存在 localStorage『apwar.camp』
const CAMP=[
  { n:'星海遺跡', bg:'ruins', rule:null, nodes:[
    ['墜星碼頭',[['slime','slime']]], ['碎月長廊',[['slime','slime','slime'],['knight','slime']]], ['無聲拱門',[['lantern','slime'],['knight','lantern']]],
    ['守夜人',[['knight','knight'],['lantern','knight','lantern']]], ['祭司的低語',[['priest','slime','slime'],['priest','knight','lantern']]], ['月蝕魔像',[['knight','priest'],['lantern','boss','lantern']]] ] },
  { n:'熔岩礦脈', bg:'ember', rule:{n:'灼熱',t:'我方爆傷 +25%，敵方攻擊 +15%',ally:{critDmg:.25},foe:{atkPct:.15}}, nodes:[
    ['礦脈入口',[['emberwolf','emberwolf']]], ['狼群',[['emberwolf','emberwolf','emberwolf'],['emberwolf','knight','emberwolf']]], ['廢棄熔爐',[['knight','emberwolf'],['priest','emberwolf','knight']]],
    ['黑曜橋',[['lantern','emberwolf','lantern'],['knight','knight','emberwolf']]], ['餘燼祭壇',[['priest','emberwolf','priest'],['emberwolf','emberwolf','emberwolf','emberwolf']]], ['熔爐巨像',[['emberwolf','knight','emberwolf'],['priest','forgelord','emberwolf']]] ] },
  { n:'深海神殿', bg:'abyss', rule:{n:'深壓',t:'我方大招傷害 +30%，敵方防禦 +30%',ally:{ultDmg:.3},foe:{defPct:.3}}, nodes:[
    ['沉沒階梯',[['coral','slime']]], ['珊瑚林',[['coral','slime','slime'],['coral','lantern']]], ['幽燈迴廊',[['lantern','lantern','lantern'],['coral','priest','lantern']]],
    ['潮汐之門',[['coral','coral'],['coral','knight','priest']]], ['祭龍巢穴',[['coral','priest','coral'],['lantern','coral','lantern','slime']]], ['深海祭龍',[['coral','lantern','coral'],['coral','leviathan','priest']]] ] },
  { n:'月蝕王庭', bg:'eclipse', rule:{n:'蝕日',t:'我方攻擊 +20%，敵方每波開始帶 20% 生命的護盾',ally:{atkPct:.2},foeShield:.2}, nodes:[
    ['黑旗大道',[['knight','knight','emberwolf']]], ['處刑台',[['knight','lantern','knight'],['emberwolf','coral','priest']]], ['雙生巨像',[['priest','knight'],['boss','forgelord']]],
    ['沉沒王座',[['coral','lantern','coral'],['coral','leviathan','lantern']]], ['吞月之夜',[['priest','boss','priest'],['abyss']]], ['月蝕君王',[['knight','priest','knight'],['forgelord','leviathan'],['eclipseking']]] ] },
];
const campIdx=(c,i)=>c*6+i, campId=(c,i)=>`${c+1}-${i+1}`;
let campStars={}; try{ const s=JSON.parse(localStorage.getItem('apwar.camp')||'{}'); if(s&&typeof s==='object') campStars=s; }catch(e){}
const starOf=(c,i)=>growInt(campStars[campId(c,i)],0,3);
const campOpen=(c,i)=>campIdx(c,i)===0||(i?starOf(c,i-1):starOf(c-1,5))>0;       // 前一關過了就開
const campTotal=()=>CAMP.reduce((s,_,c)=>s+[0,1,2,3,4,5].reduce((t,i)=>t+starOf(c,i),0),0);
const campTurns=(c,i)=>CAMP[c].nodes[i][1].length*3+(i===5?3:1);               // 第三顆星的回合上限
const campScale=(c,i)=>{ const k=campIdx(c,i); return {hp:+(.8+k*.14).toFixed(2),atk:+(.75+k*.065).toFixed(3)}; };
const campLv=(c,i)=>Math.min(60,1+Math.round(campIdx(c,i)*2.6));               // 建議等級
const campPay=(c,i)=>800+campIdx(c,i)*220;
let campAt=[0,0];

function campSelect(c,i){
  const N=CAMP[c].nodes[i], s=campScale(c,i); campAt=[c,i];
  Object.assign(STAGES.camp,{name:`${campId(c,i)} ${N[0]}`,waves:N[1],hp:s.hp,atk:s.atk,bg:CAMP[c].bg});
  setStage('camp');
}
STAGES.camp={ name:'征途', hidden:true, waves:[['slime']], hp:1, atk:1,
  onStart(){ const r=CAMP[campAt[0]].rule; if(r) allies.forEach(a=>addBuff(a,{key:'rule',name:r.n,turns:9999,good:true,dispellable:false,mods:r.ally})); },
  onWave(){ const r=CAMP[campAt[0]].rule; if(!r) return;
    enemies.forEach(e=>{ if(r.foe) addBuff(e,{key:'rule',name:r.n,turns:9999,good:true,dispellable:false,mods:r.foe}); if(r.foeShield) e.shield=Math.round(e.maxHp*r.foeShield); }); },
  // 星：通關／沒人倒下／回合數內。首次通關雙倍，每顆新的星再給一份
  reward(win){ const [c,i]=campAt, pay=campPay(c,i); if(!win) return {n:pay*.25*state.wave/WAVES.length};
    const got=[true,allies.every(a=>a.alive),state.turn<=campTurns(c,i)], n=got.filter(Boolean).length, old=starOf(c,i), first=!old;
    if(n>old){ campStars[campId(c,i)]=n; try{ localStorage.setItem('apwar.camp',JSON.stringify(campStars)); }catch(e){} }
    return {n:pay+(first?pay*2:0)+Math.max(0,n-old)*500,
      extra:`<div class="starRow">${['通關','無人倒下',`${campTurns(c,i)} 回合內`].map((t,k)=>`<span class="${got[k]?'on':''}"><i>★</i>${t}</span>`).join('')}</div>${first?'<em>首次通關獎勵</em>':''}`}; },
};
