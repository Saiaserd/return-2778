'use strict';
// ====================== 怪異調查：打不死的 BOSS（六個案件，第六個是群怪），累積積分，積分越高越難 ======================
// BOSS 的血條＝「到下一級威脅」的進度：打空就升一級並補滿，溢出的傷害會算進下一條。
// 積分＝對 BOSS 造成的傷害；威脅等級只由積分決定。打滿 ENDLESS.turns 回合、全隊倒下或按「結算」時結束。
const ENDLESS={
  turns:25,                                                    // 回合上限：第 25 回合敵方行動後自動結算
  atkUp:1.03,
  bar:lv=>Math.round((3000+1200*(lv-1))*NUMK*edCur().bar),          // 第 lv 級的血條長度
  atk:lv=>Math.round(210*NUMK*Math.pow(ENDLESS.atkUp,lv-1)*edCur().atk),     // 攻擊每級 ×atkUp（複利）
  def:lv=>Math.round((90+6*(lv-1))*NUMK*edCur().def),
  traits:[                                   // 到達該等級時獲得，永久、不可驅散（Lv.15 的名字依案件不同）
    {lv:3, key:'edTri',  name:'三連噬', desc:'普通攻擊多打 1 人'},
    {lv:6, key:'edFree', name:'不受控', desc:'免疫控制'},
    {lv:12,key:'edTwice',name:'雙重行動', desc:'每回合行動 2 次'},
    {lv:15,key:'edTide', name:'狂化',   desc:'大招傷害 +50%'},
  ],
};
// ---------- 怪異調查：六個案件，各一隻打不死的 BOSS ----------
// mobs：群怪案件的隨從。會被打倒，下回合開始補滿；打牠們的傷害也算積分並推進威脅（edMobHit）
// hit：普攻打幾人；act(e,ult,k)：k＝大招倍率（有 Lv.15 狂化時 ×1.5）
const ED_HIT=(e,n,k,deb)=>aliveAllies().sort(()=>Math.random()-.5).slice(0,n+(endlessHas(e,'edTri')?1:0)).forEach(a=>enemyHit(e,a,k,deb));
const ED_CASES=[
  { id:'eternal', no:'檔案 01', name:'不滅吞月者', title:'吞月之夜', ult:'永夜潮汐', s:'全體', bar:1, atk:1, def:1, tide:'深潮', hit:2,
    intro:'會吞掉月亮的深淵巨獸。大招讓全隊之後兩回合受到的傷害 +20%。',
    act(e,ult,k){ if(ult){ say('「永夜潮汐！全體挨打，接下來兩回合受到的傷害還會變高。」'); aliveAllies().forEach(a=>enemyHit(e,a,1.1*k,{key:'abyssMark',name:'永夜',turns:2,good:false,mods:{dmgTaken:.2}})); } else ED_HIT(e,2,1); } },
  { id:'edPuppet', no:'檔案 02', name:'無面人偶師', title:'午夜人偶劇場', ult:'斷線', s:'全體・驅散', bar:1.1, atk:.95, def:1, tide:'傀儡劇場', hit:1,
    intro:'沒有臉的操偶師。普攻用絲線專挑攻擊力最高的人重擊；大招打全體並驅散每人兩個增益。',
    act(e,ult,k){ if(ult){ say('「斷線！全體挨打，身上的增益被扯掉兩個。」'); aliveAllies().forEach(a=>{ enemyHit(e,a,.95*k); if(a.alive) dispel(a,2); }); }
      else { const ts=aliveAllies().sort((a,b)=>stat(b,'atk')-stat(a,'atk')).slice(0,endlessHas(e,'edTri')?2:1); ts.forEach(a=>enemyHit(e,a,1.6)); } } },
  { id:'edRain', no:'檔案 03', name:'紅傘的雨女', title:'雨夜的紅傘', ult:'豪雨', s:'全體・護盾', bar:.9, atk:.9, def:.9, tide:'百年梅雨', hit:2,
    intro:'雨夜站在路口的紅傘女人。普攻讓目標「濕冷」（受到傷害 +10%，三回合）；大招打全體並替自己撐起血條 15% 的雨幕護盾（護盾吸收的傷害不算積分）。',
    act(e,ult,k){ if(ult){ say('「豪雨！全體挨打，牠撐起了雨幕護盾。」'); aliveAllies().forEach(a=>enemyHit(e,a,1*k)); { const s=Math.round(e.maxHp*.15); e.shield=(e.shield||0)+s; floatText(e,'🛡'+s,'info'); } }
      else ED_HIT(e,2,.85,{key:'edWet',name:'濕冷',turns:3,good:false,mods:{dmgTaken:.1}}); } },
  { id:'edClock', no:'檔案 04', name:'鐘樓的倒數者', title:'停不下的鐘', ult:'零時', s:'全體・越來越痛', bar:1, atk:.9, def:1.1, tide:'永劫回歸', hit:2, emax:4,
    intro:'住在廢棄鐘樓裡的指針怪物。大招比較慢（4 格能量），但每放一次「零時」，之後的零時傷害就 +25%。',
    act(e,ult,k){ if(ult){ e.edZero=(e.edZero||0)+1; say(`「零時！第 ${e.edZero} 次報時，傷害一次比一次高。」`); aliveAllies().forEach(a=>enemyHit(e,a,(1.1+.25*(e.edZero-1))*k)); }
      else ED_HIT(e,2,.95); } },
  { id:'edMirror', no:'檔案 05', name:'鏡中的另一個你', title:'不要看鏡子', ult:'鏡像反轉', s:'全體・減傷', bar:1.2, atk:1, def:.9, tide:'鏡界侵蝕', hit:2,
    intro:'從鏡子裡爬出來、長得跟你一樣的東西。普攻專打攻擊力最高的兩人；大招打全體，並讓自己下一回合受到的傷害 -40%。',
    act(e,ult,k){ if(ult){ say('「鏡像反轉！全體挨打，牠下一回合受到的傷害大減。」'); aliveAllies().forEach(a=>enemyHit(e,a,1.05*k)); addBuff(e,{key:'edMirror',name:'鏡像反轉',turns:2,good:true,mods:{dmgTaken:-.4}}); }
      else aliveAllies().sort((a,b)=>stat(b,'atk')-stat(a,'atk')).slice(0,endlessHas(e,'edTri')?3:2).forEach(a=>enemyHit(e,a,1)); } },
  { id:'edPack', no:'檔案 06', name:'夜行之主', title:'百鬼夜行', ult:'夜行令', s:'全體・隨從越多越痛', bar:2.2, atk:.8, def:.9, tide:'永夜行軍', hit:1, art:'eclipseking', size:3.1, rank:3,
    mobs:['emberwolf','lantern','coral'],
    intro:'群怪環境。打不死的首領帶著三隻隨從：隨從打得倒，但每次輪到你行動前都會補滿；打隨從的傷害也算積分。同一回合清光三隻會「破陣」，首領受到的傷害 +25%，持續到下回合結束。大招「夜行令」打全體，場上每多一隻隨從傷害 +15%。評級門檻是其他案件的三倍。',
    act(e,ult,k){ if(ult){ const n=E().filter(x=>x.edMob).length; say(`「夜行令！場上還有 ${n} 隻隨從，每一隻都讓這招更痛。」`); aliveAllies().forEach(a=>enemyHit(e,a,(.8+.15*n)*k)); } else ED_HIT(e,1,1); } },
];
// 隨從的數值跟著威脅等級走
const edMobKeys=()=>edCur().mobs||[];
function edMobStats(m,lv){ m.edMob=true; m.maxHp=m.hp=Math.round(ENDLESS.bar(lv)*.25); m.atk=Math.round(ENDLESS.atk(lv)*.45); m.def=Math.round(ENDLESS.def(lv)*.7); return m; }
function edRespawn(){   // 我方回合開始、以及輪到玩家排行動時：補滿倒下的隨從（開場被動清光也還有怪可打）
  if(!isEndless()||!edMobKeys().length) return; const b=enemies[0]; let n=0; state.edBroke=false;
  enemies.forEach((m,i)=>{ if(m.edMob&&!m.alive){ enemies[i]=edMobStats(makeFoe(edMobKeys()[i-1],i,'t'+state.turn+state.phase),b.level); n++; } });
  if(n) log(`🌘 ${b.name}：${n} 隻隨從重新加入夜行（威脅 Lv.${b.level}）`,'en');
}
function edMobHit(m,n){   // 隨從受到的傷害：扣牠的血，同時計入積分
  m.hp=Math.max(0,m.hp-n); const b=enemies[0]; endlessHit(b,n);
  if(!state.edBroke&&enemies.every(x=>!x.edMob||x.hp<=0)){ state.edBroke=true;
    addBuff(b,{key:'edBroke',name:'破陣',turns:2,good:false,dispellable:false,mods:{dmgTaken:.25}}); floatText(b,'破陣','info'); log(`⚔ 三隻隨從全滅【破陣】：${b.name} 受到的傷害 +25%，持續到下回合結束`); }
}
let edCase=0; try{ edCase=Math.max(0,Math.min(ED_CASES.length-1,+localStorage.getItem('w3022.edCase')||0)); }catch(err){}
const edCur=()=>ED_CASES[edCase]||ED_CASES[0];
function edSetCase(i){ edCase=(i+ED_CASES.length)%ED_CASES.length; try{ localStorage.setItem('w3022.edCase',edCase); }catch(err){}
  STAGES.endless.waves=[[edCur().id,...edMobKeys()]]; STAGES.endless.name='怪異調查・'+edCur().name; if(stageKey==='endless') setStage('endless'); }
// 評級：依積分（群怪案件一次打四個，門檻 ×3）
const ED_RANKS=[['SSS+',12500000],['SSS',8000000],['SS',5000000],['S',3000000],['A',1500000],['B',500000],['C',0]];
const edRank=(s,i=edCase)=>(ED_RANKS.find(r=>s>=r[1]*(ED_CASES[i].rank||1))||ED_RANKS[ED_RANKS.length-1])[0];
const edBadge=(s,i)=>{ const r=edRank(s,i); return `<span class="edbadge r${r.replace('+','p')}">${r}</span>`; };

const isEndless=()=>stageKey==='endless';
const endlessHas=(e,key)=>!!e.endless&&hasBuff(e,key);
const endlessActs=e=>endlessHas(e,'edTwice')?2:1;
function endlessInit(e){ state.score=0; state.newRecord=false; e.level=1; e.edZero=0; if(edCur().emax) e.emax=edCur().emax; endlessStats(e); e.hp=e.maxHp; state.edBroke=false; enemies.forEach(m=>{ if(m!==e) edMobStats(m,1); }); }
function endlessStats(e){ e.maxHp=ENDLESS.bar(e.level); e.atk=ENDLESS.atk(e.level); e.def=ENDLESS.def(e.level); }
// 取代一般的扣血：加積分、血條打空就升級
function endlessHit(e,n){
  n=Math.round(n); if(!(n>0)) return;
  state.score+=n;
  const from=e.level; let hp=e.hp-n;
  while(hp<=0){ e.level++; hp+=ENDLESS.bar(e.level); }
  e.hp=hp;
  if(e.level===from) return;
  endlessStats(e);
  banner(`威脅 Lv.${e.level}`,'#f87171',true);
  log(`▲ 威脅升到 Lv.${e.level}：${e.name} 攻擊 ${e.atk}、防禦 ${e.def}`,'en');
  ENDLESS.traits.filter(t=>t.lv>from&&t.lv<=e.level).forEach(t0=>{
    const t=t0.key==='edTide'?{...t0,name:edCur().tide}:t0;
    addBuff(e,{key:t.key,name:t.name,turns:9999,good:true,dispellable:false,mods:{}});
    floatText(e,t.name,'info'); log(`${e.name} 獲得【${t.name}】：${t.desc}`,'en'); say(`「威脅 ${e.level} 級！牠學會【${t.name}】了：${t.desc}。」`); });
}
function endlessAct(e){
  const ult=e.energy>=e.emax&&!hasBuff(e,'seal'), C=edCur();
  if(ult){ e.energy=0; log(`${e.name} 釋放大招【${C.ult}】！`,'en'); }
  C.act(e,ult,endlessHas(e,'edTide')?1.5:1);
}

// ---------- 最高紀錄（前 5 名，存在這台裝置） ----------
// 數值 ×5 之前的紀錄換算成新分數，只做一次
try{ if(!localStorage.getItem('w3022.x5')){ ED_CASES.forEach((C,i)=>{ const k=i?'w3022.endless.'+C.id:'w3022.endless', r=JSON.parse(localStorage.getItem(k)||'null'); if(Array.isArray(r)) localStorage.setItem(k,JSON.stringify(r.map(x=>x&&x.score>0?{...x,score:x.score*NUMK}:x))); }); localStorage.setItem('w3022.x5','1'); } }catch(e){}
const edKey=()=>edCase?'w3022.endless.'+edCur().id:'w3022.endless';
function endlessRecords(){ try{ const r=JSON.parse(localStorage.getItem(edKey())||'[]'); return Array.isArray(r)?r.filter(x=>x&&x.score>0):[]; }catch(e){ return []; } }
const endlessBest=()=>(endlessRecords()[0]||{score:0}).score;
function edBest(i){ const o=edCase; edCase=i; const b=endlessBest(); edCase=o; return b; }
function endlessSave(){
  const e=enemies[0], rec={score:state.score,level:e.level,turn:state.turn,team:allies.map(a=>a.id)};
  state.newRecord=rec.score>endlessBest(); state.lastRec=rec;
  if(!rec.score) return;
  try{ localStorage.setItem(edKey(),JSON.stringify([...endlessRecords(),rec].sort((a,b)=>b.score-a.score).slice(0,5))); }catch(err){}
}
function endlessResultHtml(){
  const r=state.lastRec, same=x=>x.score===r.score&&x.turn===r.turn&&x.team.join()===r.team.join();
  return `<div class="edscore"><small>${edCur().no}・${edCur().name}　積分</small>${edBadge(r.score)}<b>${r.score.toLocaleString()}</b>${state.newRecord?'<em>新紀錄！</em>':''}
      <span>威脅 Lv.${r.level}・第 ${r.turn} 回合</span></div>
    <div class="edrank">${endlessRecords().map((x,i)=>`<div class="${same(x)?'me':''}"><i>${i+1}</i>${edBadge(x.score)}<b>${x.score.toLocaleString()}</b><span>Lv.${x.level}・${x.turn} 回合</span>
      <span class="t">${x.team.filter(id=>CHARS[id]).map(id=>CHARS[id].name).join('、')}</span></div>`).join('')}</div>`;
}

// 敵人定義：其餘案件的 BOSS（數值由上面依威脅等級決定）
function edBoot(){ ED_CASES.slice(1).forEach(C=>{ ENEMY_DEFS[C.id]={ name:C.name, maxHp:3000, atk:260, def:90, ai:'endless', boss:true, emax:C.emax||3, noScale:true, endless:true, art:C.art||C.id, ...(C.size?{size:C.size}:{}) }; });
edSetCase(edCase); }   // enemies.js 載入後呼叫
