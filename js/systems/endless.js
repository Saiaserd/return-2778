'use strict';
// ====================== 不滅深淵：打不死的 BOSS，累積積分，積分越高越難 ======================
// BOSS 的血條＝「到下一級威脅」的進度：打空就升一級並補滿，溢出的傷害會算進下一條。
// 積分＝對 BOSS 造成的傷害；威脅等級只由積分決定。全隊倒下或按「結算」時結束。
const ENDLESS={
  bar:lv=>3000+1200*(lv-1),                 // 第 lv 級的血條長度（原本每級 +750，升級太快）
  atk:lv=>Math.round(260*Math.pow(1.07,lv-1)), // 攻擊每級 ×1.07（複利，仍保證總有一刻撐不住；原本 ×1.15 成長太快）
  def:lv=>90+6*(lv-1),
  traits:[                                   // 到達該等級時獲得，永久、不可驅散
    {lv:3, key:'edTri',  name:'三連噬', desc:'普通攻擊改為打 3 人'},
    {lv:6, key:'edFree', name:'不受控', desc:'免疫控制'},
    {lv:12,key:'edTwice',name:'雙重行動', desc:'每回合行動 2 次'},
    {lv:15,key:'edTide', name:'深潮',   desc:'永夜潮汐傷害 +50%'},
  ],
};
const isEndless=()=>stageKey==='endless';
const endlessHas=(e,key)=>!!e.endless&&hasBuff(e,key);
const endlessActs=e=>endlessHas(e,'edTwice')?2:1;
function endlessInit(e){ state.score=0; state.newRecord=false; e.level=1; endlessStats(e); e.hp=e.maxHp; }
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
  ENDLESS.traits.filter(t=>t.lv>from&&t.lv<=e.level).forEach(t=>{
    addBuff(e,{key:t.key,name:t.name,turns:9999,good:true,dispellable:false,mods:{}});
    floatText(e,t.name,'info'); log(`${e.name} 獲得【${t.name}】：${t.desc}`,'en'); say(`「威脅 ${e.level} 級！牠學會【${t.name}】了：${t.desc}。」`); });
}
function endlessAct(e){
  const ult=e.energy>=e.emax&&!hasBuff(e,'seal');
  if(ult){
    e.energy=0; log(`${e.name} 釋放大招【永夜潮汐】！`,'en'); say('「永夜潮汐！全體挨打，接下來兩回合受到的傷害還會變高。」');
    const k=endlessHas(e,'edTide')?1.65:1.1;
    aliveAllies().forEach(a=>enemyHit(e,a,k,{key:'abyssMark',name:'永夜',turns:2,good:false,mods:{dmgTaken:.2}}));
  } else aliveAllies().sort(()=>Math.random()-.5).slice(0,endlessHas(e,'edTri')?3:2).forEach(a=>enemyHit(e,a,1));
}

// ---------- 最高紀錄（前 5 名，存在這台裝置） ----------
function endlessRecords(){ try{ const r=JSON.parse(localStorage.getItem('apwar.endless')||'[]'); return Array.isArray(r)?r.filter(x=>x&&x.score>0):[]; }catch(e){ return []; } }
const endlessBest=()=>(endlessRecords()[0]||{score:0}).score;
function endlessSave(){
  const e=enemies[0], rec={score:state.score,level:e.level,turn:state.turn,team:allies.map(a=>a.id)};
  state.newRecord=rec.score>endlessBest(); state.lastRec=rec;
  if(!rec.score) return;
  try{ localStorage.setItem('apwar.endless',JSON.stringify([...endlessRecords(),rec].sort((a,b)=>b.score-a.score).slice(0,5))); }catch(err){}
}
function endlessResultHtml(){
  const r=state.lastRec, same=x=>x.score===r.score&&x.turn===r.turn&&x.team.join()===r.team.join();
  return `<div class="edscore"><small>積分</small><b>${r.score.toLocaleString()}</b>${state.newRecord?'<em>新紀錄！</em>':''}
      <span>威脅 Lv.${r.level}・第 ${r.turn} 回合</span></div>
    <div class="edrank">${endlessRecords().map((x,i)=>`<div class="${same(x)?'me':''}"><i>${i+1}</i><b>${x.score.toLocaleString()}</b><span>Lv.${x.level}・${x.turn} 回合</span>
      <span class="t">${x.team.filter(id=>CHARS[id]).map(id=>CHARS[id].name).join('、')}</span></div>`).join('')}</div>`;
}
