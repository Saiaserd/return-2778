'use strict';
// ====================== 敵人 / 波次 ======================
const ENEMY_DEFS = {
  slime:  { name:'潮汐史萊姆', maxHp:1000, atk:200, def:30, ai:'basic', emax:0 },
  knight: { name:'鏽蝕騎士',   maxHp:1600, atk:240, def:70, ai:'guard', emax:3 },
  priest: { name:'深淵祭司',   maxHp:1200, atk:180, def:40, ai:'buffer', emax:0 },
  boss:   { name:'月蝕魔像',   maxHp:9000, atk:330, def:80, ai:'boss', boss:true, emax:4 },
  abyss:  { name:'深淵吞月者', maxHp:60000, atk:300, def:90, ai:'abyss', boss:true, emax:3, noScale:true },
  // 征途／迷宮的敵人。fallback＝還沒有立繪時借用的外型，size＝場上大小
  emberwolf: { name:'燼火狼',   maxHp:1100, atk:190, def:35, ai:'pack', emax:0, fallback:'slime', size:1.8 },
  coral:     { name:'珊瑚守衛', maxHp:2000, atk:170, def:100, ai:'warden', emax:3, fallback:'knight', size:2.1 },
  lantern:   { name:'幽燈幻影', maxHp:1000, atk:200, def:30, ai:'wisp', emax:2, fallback:'priest', size:2.1 },
  forgelord: { name:'熔爐巨像', maxHp:10000, atk:300, def:100, ai:'forge', boss:true, emax:3, fallback:'boss', size:3.1 },
  leviathan: { name:'深海祭龍', maxHp:11000, atk:280, def:80, ai:'tide', boss:true, emax:3, fallback:'abyss', size:3.2 },
  eclipseking:{ name:'月蝕君王', maxHp:16000, atk:320, def:90, ai:'king', boss:true, emax:3, fallback:'boss', size:3.3 },
  eternal:{ name:'不滅吞月者', maxHp:3000, atk:260, def:90, ai:'endless', boss:true, emax:3, noScale:true, endless:true, art:'abyss' },   // 數值由 js/systems/endless.js 依威脅等級決定
};
// 關卡：一般／高難。高難前兩波敵人生命 ×1.6、攻擊 ×1.3，第三波是單體大魔王
const STAGES={
  normal:{ name:'一般', waves:[ ['slime','slime','slime'], ['knight','priest','slime'], ['priest','boss','knight'] ], hp:1, atk:1 },
  hard:  { name:'高難・深淵', waves:[ ['knight','priest','knight'], ['priest','boss','priest'], ['abyss'] ], hp:1.6, atk:1.3 },
  endless:{ name:'怪異調查・積分', waves:[ ['eternal'] ], hp:1, atk:1 },
};
let stageKey='normal';
try{ const k=STAGES[localStorage.getItem('w3022.stage')]; if(k&&!k.hidden) stageKey=localStorage.getItem('w3022.stage'); }catch(e){}
const WAVES=[];
function setStage(k){ stageKey=k; WAVES.length=0; STAGES[k].waves.forEach(w=>WAVES.push(w)); if(!STAGES[k].hidden) try{ localStorage.setItem('w3022.stage',k); }catch(e){} }
edBoot(); setStage(stageKey);
Object.values(ENEMY_DEFS).forEach(d=>{ d.maxHp*=NUMK; d.atk*=NUMK; d.def*=NUMK; });   // 上表寫 ×1 的數字
function makeFoe(k,n,wave){
  const st=STAGES[stageKey], d=ENEMY_DEFS[k], t=tierOf(stageKey), hk=(d.noScale?1:st.hp)*GROWTH.foeHp(t), ak=(d.noScale?1:st.atk)*GROWTH.foeAtk(t);   // t＝難度
    return {...d, maxHp:Math.round(d.maxHp*hk), atk:Math.round(d.atk*ak), key:d.art||(d.fallback&&!hasArt(k)?d.fallback:k), uid:k+n+'w'+wave, hp:Math.round(d.maxHp*hk),
    critRate:.05, critDmg:.5, buffs:[], shield:0, alive:true, isAlly:false, energy:0, load:0,
    burn:0, poison:[], charm:0, stun:false, tree:teamHas('karl')?0:null};
}
function spawnWave(i){
  const st=STAGES[stageKey];
  enemies=WAVES[i].map((k,n)=>makeFoe(k,n,i));
  if(enemies[0].endless) endlessInit(enemies[0]);
  if(st.onWave) st.onWave(i);
  rollIntent(); state.target=0;
}

// ====================== 敵人意圖：我方排程時就看得到下一步 ======================
// 騎士的隨機架盾在我方回合開始前先擲好（e.roll），顯示的和實際會做的一致
function rollIntent(){ enemies.forEach(e=>e.roll=Math.random()); }
const FOE_ULT={guard:['鏽蝕重斬','單體'],boss:['月蝕崩落','全體'],abyss:['永夜潮汐','全體'],endless:['永夜潮汐','全體'],warden:['珊瑚壁壘','護盾'],wisp:['奪燈','全體'],forge:['熔爐爆發','全體'],tide:['深海祭禮','全體'],king:['日蝕斬','重擊']};
function intentOf(e){
  if(!e.alive) return null;
  if(e.stun&&!endlessHas(e,'edFree')) return {k:'stun',t:'無法行動'};
  if(e.emax&&e.energy+1>=e.emax&&!hasBuff(e,'seal')){ const u=e.endless?[edCur().ult,edCur().s]:FOE_ULT[e.ai]||['大招','']; return {k:'ult',t:u[0],s:u[1]}; }
  if(e.ai==='guard'&&e.roll<.4) return {k:'def',t:'架盾'};
  return {k:'atk',t:'攻擊',s:{buffer:'＋增益',abyss:'2 人',tide:'2 人',king:'全體',pack:'2 連擊',endless:`${edCur().hit+(endlessHas(e,'edTri')?1:0)} 人`}[e.ai]||''};
}
