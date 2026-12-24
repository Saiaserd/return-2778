'use strict';
function makeAlly(id){
  const d=CHARS[id], g=growStats(id), w=weaponOf(id);   // 等級與武器（js/systems/growth.js、weapons.js）
  const c={ id, name:d.name, star:d.star, elem:d.elem, maxHp:g.hp, hp:g.hp, atk:g.atk, def:g.def, wmods:g.mods, hpGrow:g.hp/d.hp,
    weapon:w, wp:wpPower(w,wpLv(w),w===id), wq:{}, wt:{}, critRate:d.cr, critDmg:d.cd,
    skills:d.skills, ultKey:d.ult, ult:0, actions:0, shield:0, buffs:[], alive:true, isAlly:true, upB:0, fancy:0,
    stats:{dealt:0, taken:0, healed:0, shielded:0} };
  c.crystal=crystalOn.has(id);
  c.shape=stoneShapeOf(id);
  if(d.init) d.init(c);
  return c;
}
let allies=[], enemies=[];

// ====================== 行動 ======================
const isFreeSk=(c,key,s)=>{ const f=SKILLS[key]&&SKILLS[key].free; return typeof f==='function'?!!f(c,s):!!f; };
function ultFree(c){ return !!SKILLS[c.ultKey].freeUlt||(c.id==='tephe'&&c.crystal)||allies.some(u=>u.id==='duming'&&u.alive&&hasBuff(u,'dmDark'))||(c.id==='ussi'&&c.crystal)||allies.some(u=>u.id==='ussi'&&u.crystal&&u.alive&&u.critLayers>=5); }
function freeFor(c,kind,key,s){ if(kind==='ult') return ultFree(c)?'ult':null; if(SKILLS[key].energy) return 'energy';   // 芬妮：用能量施放，不耗行動點
  if(s.freeNext) return 'next'; if(isFreeSk(c,key,s)&&!s.free) return 'first'; return null; }

// ---------- 排程：先把行動排好，再一起施放 ----------
// 依目前排程推算每個角色的狀態（技能次數、大招點、是否睡著、免費行動是否用掉）
const lastCard=plan=>plan.reduce((r,p,i)=>p.kind==='skill'&&SKILLS[p.key].cardIdx!=null?i:r,-1);
function fixPlan(){   // 移掉已經付不起的大招
  for(let b;(b=projection().bad)>=0;){ const [p]=state.plan.splice(b,1); toast(`${p.c.name} 的大招點不夠了，已移出排程`); }
}
function projection(){
  const pj=new Map(), ma=maxActs(), en=enProj();
  allies.forEach(a=>{ const s={acts:a.actions,ult:a.ult,sleep:!!a.sleep,emp:hasBuff(a,'mitaEmp'),free:!!a.freeUsed,freeNext:!!a.freeNext};
    if(CHARS[a.id].projInit) CHARS[a.id].projInit(a,s,en); pj.set(a,s); });
  // 能量序列在最後一張能量卡之後施放（沒排能量卡則最先施放）
  let ap=state.ap, hits={}, bad=-1; const lastE=lastCard(state.plan), seq=()=>{ if(state.phase==='plan') hits=enSim(en,pj); };
  if(lastE<0) seq();
  for(const [i,p] of state.plan.entries()){
    const s=pj.get(p.c);
    if(p.kind==='ult'&&bad<0&&s.ult<ultCost(p.c)) bad=i;   // 大招點不夠了（序列被往後推）
    if(p.free==='first') s.free=true; else if(p.free==='next') s.freeNext=false; else if(!p.free) ap--;   // copy：可可妮特的複製品，不耗行動、不給大招點
    if(p.kind==='ult'){ if(SKILLS[p.c.ultKey].drain) s.ult=0; else if(!SKILLS[p.c.ultKey].keepUlt) s.ult-=ultCost(p.c); s.ulted=true; if(p.c.ultKey==='soUlt') s.heat=true; if(p.c.ultKey==='miUlt') s.emp=true; }
    else { const sk=SKILLS[p.key]; const cp=p.free==='copy'; if(!sk.energy&&!sk.noAct&&!cp) s.acts++; if(!sk.noUlt&&!cp) s.ult=Math.min(ultCap(p.c),s.ult+1+(sk.ultGain||0)); if(sk.proj) sk.proj(s,p); if(p.key==='miS2'&&!s.emp) s.sleep=true; if(p.key==='mbS1') s.freeNext=true; }
    if(i===lastE) seq();
  }
  return {pj,ap,ma,hits,bad,en:en.e};
}
function canPlan(c,kind,key){
  if(state.phase!=='plan'||!c.alive||(kind!=='ult'&&SKILLS[key].energy)) return false;   // 能量技能只走序列（js/systems/energy.js）
  const {pj,ap,ma}=projection(), s=pj.get(c);
  if(s.sleep) return false;
  const usk=SKILLS[c.ultKey], ksk=SKILLS[kind==='ult'?c.ultKey:key];
  if(ksk.planOk&&!ksk.planOk(c,s,state.plan[state.plan.length-1])) return false;   // 角色自訂條件（芬妮的能量、能量卡不能連打）
  if(kind==='ult') return !usk.auto&&!(usk.noRecast&&(usk.noRecast(c)||s.ulted))&&s.ult>=ultCost(c)&&(ap>=1||ultFree(c));
  if(!ksk.energy&&!ksk.noAct&&s.acts>=(s.heat?Math.max(3,maxActs(c)):maxActs(c))) return false;
  if(SKILLS[key].oncePerTurn&&(c.onceUsed===state.turn+':'+key||state.plan.some(p=>p.c===c&&p.key===key))) return false;
  return ap>=1||!!freeFor(c,kind,key,s);
}
const canAddAny=()=>aliveAllies().some(c=>c.skills.some(k=>canPlan(c,'skill',k))||canPlan(c,'ult'));
const planReady=()=>state.phase==='plan'&&state.plan.length>0&&(plannedAP()>=state.ap||!canAddAny());
const plannedAP=()=>state.plan.filter(p=>!p.free).length;
function addPlan(c,kind,key){
  if(!canPlan(c,kind,key)) return;
  const s=projection().pj.get(c);
  const at=state.allyTarget; state.plan.push({c,kind,key,target:T(),ally:at&&at.alive&&allies.includes(at)?at:null,free:freeFor(c,kind,key,s)}); fixPlan(); render();
}
function removePlan(i){
  if(state.phase!=='plan') return;
  const rest=state.plan.filter((_,k)=>k!==i); state.plan=[];
  rest.forEach(p=>{ if(p.free==='copy'||canPlan(p.c,p.kind,p.key)) state.plan.push(p); });   // 移除後重新檢查後面的排程
  fixPlan();
  render();
}

// ---------- 依序施放 ----------
async function doAction(p){
  const c=p.c;
  if(!c.alive||!E().length) return;
  const isUlt=p.kind==='ult', key=isUlt?c.ultKey:p.key, sk=SKILLS[key];
  const free=(p.free==='first'&&!c.freeUsed)||(p.free==='next'&&c.freeNext)||(p.free==='ult')||(p.free==='energy')||(p.free==='copy');
  const ok=c.alive&&!c.sleep&&(free||state.ap>=1)&&(isUlt?c.ult>=ultCost(c):(sk.energy||sk.noAct||p.free==='copy'||c.actions<maxActs(c)))&&(!sk.canUse||sk.canUse(c));
  if(!ok){ log(`（${c.name}【${sk.name}】無法施放，跳過）`); return; }
  if(p.target&&p.target.alive) state.target=enemies.indexOf(p.target);
  state.acting=c; c.castKey=key; state.actSeq=(state.actSeq||0)+1; render();
  if(isUlt) await playUltCast(c,sk);
  else {
    banner(`${sk.noAct?'全隊':c.name}・${sk.name}`,CHARS[c.id].color,false);
    requestAnimationFrame(()=>vfxCast(c));
    anim(c,sk.attack?'lunge':'cast');
    await wait(300);
  }
  if(p.free==='copy') cocoUse(c);
  if(!free) state.ap--; else if(p.free==='first') c.freeUsed=true; else if(p.free==='next') c.freeNext=false;
  if(c.afterlight>0){ addGlow(c.afterlight,c); log(`${c.name} 的 ${c.afterlight} 點餘光轉為餘暉`); c.afterlight=0; }
  const d0=state.debuffSeq||0;
  if(sk.attack&&c.apb>0){ c.apb--; c.castPen=.32; }
  let lv=1;
  if(isUlt){ track('ult',1); if(!sk.keepUlt) c.ult-=ultCost(c); c.casting='ult'; log(`★ ${c.name} 施放大招【${sk.name}】`); }
  else {
    if(!sk.energy&&!sk.noAct&&p.free!=='copy') c.actions++; if(!sk.noUlt&&p.free!=='copy') addUlt(c,1); lv=adjLevel(c,key); c.curAdj=lv; c.casting='skill';
    let tmul=adjMult(lv);
    log(`▶ ${sk.noAct?'全隊':c.name} 施放【${sk.name}】${sk.energy?`（能量 ${sk.energy}）`:p.free==='copy'?'（複製品）':free?'（免費）':''}${lv>1?`（調節${lv===2?'二':'三'}：倍率 ×${tmul}）`:''}`);
    if(sk.attack&&c.upB>0){ c.upB--; tmul*=1.2; bulletUsed(c); log('（升級子彈：倍率 +20%）'); }
    c.tempMult=tmul;
  }
  if(sk.oncePerTurn) c.onceUsed=state.turn+':'+key;
  state.allyPick=p.ally&&p.ally.alive?p.ally:null;   // 玩家點選的隊友（增益對象）
  sk.use(c); state.allyPick=null; c.tempMult=0; c.casting=null; c.castPen=0;
  if(!isUlt){ adjUsed(c,lv);
    c.castType=c.id==='limobai'?(key==='lmS1'?'atk':'deb'):((state.debuffSeq||0)>d0?'deb':sk.attack?'atk':null);
    if(c.castType) state.castCount[c.castType]++; }
  if(sk.attack&&c.repay>0&&E().length){ c.repay--; const m=findAlly('mick')||c;
    log(`💸 ${c.name} 消耗償還子彈`); dealDamage(m,T(),.18,{base:m.maxHp,label:'償還子彈'});
    aliveAllies().forEach(a=>burnHp(a,.1)); teamBuff({key:'repayCr',name:'償還',turns:2,good:true,mods:{critRate:.3}}); }
  if(c.id==='wenfu') wenfuAuto(c);
  if(sk.attack){ if(c.vision>0) c.vision--; if(c.secret>0) c.secret--; }
  hook('onCast',c,sk,isUlt,false); state.lastActor=c;
  render(); await wait((isUlt&&CHARFX[c.id]?.ultRecovery)||480);
  await flush();
  state.acting=null; render();
}
function playUltCast(c,sk){
  vfxCutin(c,sk.name);
  anim(c,'ultcast');
  const fx=CHARFX[c.id];
  return wait(fx?.windup?.(c)||fx?.ultWait||1000);
}
async function runPlan(){
  if(!planReady()) return;
  state.phase='exec'; $('tip').classList.remove('show');
  const plan=state.plan.slice(); state.plan=[]; state.execQueue=plan; render();
  const lastE=lastCard(plan); state.execIdx=-1; if(lastE<0) await enRun();
  for(let i=0;i<plan.length;i++){
    if(!E().length||!aliveAllies().length) break;
    state.execIdx=i; await doAction(plan[i]);
    if(i===lastE) await enRun();
  }
  state.execQueue=null;
  if(!aliveAllies().length) return gameOver(false);
  if(!E().length) return waveCleared();
  // 我方回合結束效果（蜜塔蘭、烏鴉）
  for(const a of aliveAllies()){
    const h=CHARS[a.id].endTurn;
    if(h&&a.alive&&E().length){
      const f=fxCount; state.acting=a; render();
      const pending=h(a);
      if(pending?.then) await pending;
      render();
      if(!pending?.then&&fxCount!==f) await wait(420);
      await flush();
    }
  }
  state.acting=null;
  if(E().length) await glowFire();
  if(!E().length) return waveCleared();
  await enemyPhase();
}
async function waveCleared(){ state.phase='wave'; track('kill',enemies.length); state.acting=null; render(); await wait(700); return nextWave(); }
async function nextWave(){
  if(state.phase==='over') return;
  state.wave++;
  if(state.wave>=WAVES.length) return gameOver(true);
  log(`—— 第 ${state.wave+1} 波 ——`,'turn');
  spawnWave(state.wave);
  banner(`第 ${state.wave+1} 波`,'#f5d99a',true);
  if(WAVES[state.wave].includes('abyss')) say('「深淵吞月者登場！單體六萬血、會越打越痛，血掉一半還會暴怒。爆發隊的時間到了。」'); else
  say(WAVES[state.wave].some(k=>ENEMY_DEFS[k].boss&&k!=='boss')?`「${enemies.find(e=>e.boss).name}登場！注意看牠頭上的意圖，大招那回合要先準備。」`:WAVES[state.wave].includes('boss')?'「王出來了，月蝕魔像會疊增益、存大招能量。驅散跟偷大招點的角色該上工了。」':'「下一波！行動點規劃要開始吃腦了。」');
  await startPlayerTurn(true);
}

// ====================== 回合流程 ======================
async function startPlayerTurn(advance=true){
  if(state.phase==='over') return;
  if(advance&&isEndless()&&state.turn>=ENDLESS.turns){ log(`⏱ 打滿 ${ENDLESS.turns} 回合，調查結束`,'turn'); return gameOver(false); }
  if(advance) state.turn++;
  if(state.turn>1) edRespawn();
  const mb=findAlly('mibai');
  state.phase='start'; state.ap=TEAM_AP+(mb&&mb.atmo>=30?1:0)+(yxDetox()?1:0)+shiftAP()+mazeAP(); rollIntent(); state.turnAP=state.ap; state.plan=[];
  state.lostTurn=0; state.glowCapBonus=0;
  if(mb&&mb.atmo>=30) log('🎨 米白油畫【藝術氣氛】本回合額外 +1 行動點');
  state.lastActor=null;
  allies.forEach(a=>{ a.wt={}; a.actions=0; a.freeUsed=false; a.lostThisTurn=0; a.afterlight=0; a.flameUsed=false; a.adjUltGot=false;
    a.adj=a.adjNext||0; a.adjNext=0; a.evoI=!!a.evoINext; a.evoII=!!a.evoIINext; a.evoINext=a.evoIINext=false; });
  log(`═══ 第 ${state.turn} 回合 ═══`,'turn');
  mazeTurn(); render(); await wait(300);
  // 美妙子彈
  aliveAllies().forEach(a=>{ if(a.fancy>0){ a.fancy--; addBuff(a,{key:'fancy',name:'美妙',turns:1,good:true,mods:{dmgPct:.15}}); floatText(a,'美妙子彈','info'); bulletUsed(a); } });
  await flush();
  // 武器的回合開始機制（先於角色被動，加成才吃得到）
  for(const a of aliveAllies()) if(wpHas(a,'turn')&&E().length){ const f=fxCount; wpRun(a,'turn'); render(); if(fxCount!==f) await wait(260); await flush(); }
  // 回合開始的被動（先發制人、花槍術……）
  for(const a of aliveAllies()){
    const h=CHARS[a.id].turnStart;
    if(h&&a.alive&&E().length){ const f=fxCount; state.acting=a; render(); h(a); render(); if(fxCount!==f) await wait(480); await flush(); }
  }
  state.acting=null;
  if(!aliveAllies().length) return gameOver(false);
  if(!E().length) return waveCleared();
  edRespawn();
  state.phase='plan'; render();
}
async function enemyPhase(){
  state.phase='enemy'; render();
  burnDecay(); render();
  for(const e of enemies){
    if(!e.alive) continue;
    state.acting=e; render(); await wait(320);
    if(e.stun&&endlessHas(e,'edFree')){ e.stun=false; floatText(e,'免疫控制','info'); }
    if(e.stun){ e.stun=false; floatText(e,'💫無法行動','info'); log(`${e.name} 被控制，無法行動`,'en'); render(); await wait(380); continue; }
    for(let k=endlessActs(e);k>0&&e.alive&&aliveAllies().length;k--){ enemyAct(e); render(); await wait(480); await flush(); }
    if(!aliveAllies().length){ state.acting=null; return gameOver(false); }
    if(!E().length) break;
  }
  state.acting=null;
  await roundEnd();
  if(!aliveAllies().length) return gameOver(false);
  tickBuffs(allies); tickBuffs(enemies);
  if(!E().length) return waveCleared();
  await startPlayerTurn();
}
function enemyHit(e,a,mult,debuff){
  if(!a||!a.alive) return;
  const res=dealDamage(e,a,mult);
  if(debuff&&a.alive) addBuff(a,debuff);
  const rf=(hasBuff(a,'napoReflect')?.45:0)+(state.furDomain>0?.25:0);
  if(rf&&res.dmg&&e.alive) rawDamage(a,e,res.dmg*rf,'反傷');
  hook('onAttacked',a,e,atkSeq,res.dmg||0);
}
let atkSeq=0;
const foeUlt=e=>{ if(e.energy<e.emax||hasBuff(e,'seal')) return false; e.energy=0; return true; };
function enemyAct(e){
  atkSeq++;
  anim(e,'lunge');
  const tgt=()=>pick(aliveAllies());
  if(e.emax){ e.energy++; }
  switch(e.ai){
    case 'basic': enemyHit(e,tgt(),1.0); break;
    case 'guard':
      if(e.energy>=e.emax&&!hasBuff(e,'seal')){ e.energy=0; log(`${e.name} 釋放【鏽蝕重斬】！`,'en'); enemyHit(e,tgt(),2.0); }
      else if((e.roll??Math.random())<.4){ addBuff(e,{key:'iron',name:'鐵壁',turns:2,good:true,mods:{defPct:.5}}); floatText(e,'防禦↑','info'); log(`${e.name} 架起鐵壁（防禦 +50%）`,'en'); }
      else enemyHit(e,tgt(),1.1);
      break;
    case 'buffer': {
      const t=pick(E());
      addBuff(t,{key:'dark'+state.turn+e.uid,name:'深淵之力',turns:3,good:true,mods:{atkPct:.25},stack:true});
      floatText(t,'攻擊↑','info'); log(`${e.name} 賦予 ${t.name}「深淵之力」`,'en');
      enemyHit(e,tgt(),.7,{key:'erode',name:'侵蝕',turns:2,good:false,mods:{atkPct:-.15}}); break; }
    case 'boss': {
      addBuff(e,{key:'eclipse'+state.turn,name:'蝕月',turns:4,good:true,mods:{atkPct:.2,defPct:.15},stack:true});
      floatText(e,'蝕月 疊加','info'); log(`${e.name} 疊加「蝕月」`,'en');
      if(e.energy>=e.emax&&!hasBuff(e,'seal')){
        e.energy=0; log(`${e.name} 釋放大招【月蝕崩落】！`,'en'); say('「王大招！全體挨打還被上減益，有淨化的快準備。」');
        aliveAllies().forEach(a=>enemyHit(e,a,1.0,{key:'eclipseDown',name:'蝕',turns:2,good:false,mods:{defPct:-.2}}));
      } else enemyHit(e,tgt(),1.4);
      if(e.buffs.filter(b=>b.good).length>=4) say('「王已經疊到四層了！再不驅散真的會被打穿。」');
      break; }
    case 'abyss': {
      // 每回合疊「吞月」：攻擊 +12%（永久疊加、可驅散）
      addBuff(e,{key:'devour'+state.turn,name:'吞月',turns:99,good:true,mods:{atkPct:.12},stack:true});
      floatText(e,'吞月 疊加','info'); log(`${e.name} 疊加「吞月」`,'en');
      // 生命低於 50%：暴怒，攻擊 +40%（永久、不可驅散）
      if(!e.enraged&&e.hp<e.maxHp*.5){ e.enraged=true; addBuff(e,{key:'abyssRage',name:'暴怒',turns:99,good:true,dispellable:false,mods:{atkPct:.4}});
        log(`${e.name} 進入暴怒！`,'en'); say('「吞月者暴怒了！攻擊大漲，快點收掉它。」'); }
      if(e.energy>=e.emax&&!hasBuff(e,'seal')){
        e.energy=0; log(`${e.name} 釋放大招【永夜潮汐】！`,'en'); say('「永夜潮汐！全體挨打，而且接下來兩回合受到的傷害變高。」');
        aliveAllies().forEach(a=>enemyHit(e,a,1.1,{key:'abyssMark',name:'永夜',turns:2,good:false,mods:{dmgTaken:.2}}));
      } else { const ts=aliveAllies().sort(()=>Math.random()-.5).slice(0,2); ts.forEach(a=>enemyHit(e,a,1.0)); }
      break; }
    case 'endless': endlessAct(e); break;
    case 'pack': { const low=()=>aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; enemyHit(e,low(),.6); enemyHit(e,low(),.6); break; }   // 咬血量比例最低的人兩口
    case 'warden':
      if(foeUlt(e)){ log(`${e.name} 釋放【珊瑚壁壘】！`,'en'); E().forEach(x=>{ const n=Math.round(e.maxHp*.15); x.shield+=n; floatText(x,'🛡'+n,'info'); }); }
      else enemyHit(e,tgt(),.9);
      break;
    case 'wisp':
      if(foeUlt(e)){ log(`${e.name} 釋放【奪燈】！`,'en'); aliveAllies().forEach(a=>{ enemyHit(e,a,.45,{key:'wispMark',name:'幽燈',turns:2,good:false,mods:{dmgTaken:.15}}); }); }
      else enemyHit(e,tgt(),1);
      break;
    case 'forge':
      addBuff(e,{key:'heat'+state.turn,name:'熾熱',turns:5,good:true,mods:{atkPct:.1},stack:true});
      if(foeUlt(e)){ log(`${e.name} 釋放大招【熔爐爆發】！`,'en'); aliveAllies().forEach(a=>enemyHit(e,a,1.15,{key:'melt',name:'熔蝕',turns:2,good:false,mods:{defPct:-.25}})); }
      else enemyHit(e,tgt(),1.5);
      break;
    case 'tide':
      if(foeUlt(e)){ log(`${e.name} 釋放大招【深海祭禮】！`,'en'); aliveAllies().forEach(a=>enemyHit(e,a,.95)); const n=Math.round(e.maxHp*.08); e.shield+=n; floatText(e,'🛡'+n,'info'); }
      else aliveAllies().sort(()=>Math.random()-.5).slice(0,2).forEach(a=>enemyHit(e,a,.9));
      break;
    case 'king':
      if(!e.enraged&&e.hp<e.maxHp*.5){ e.enraged=true; addBuff(e,{key:'kingRage',name:'全蝕',turns:99,good:true,dispellable:false,mods:{atkPct:.3,critRate:.2}}); log(`${e.name} 進入【全蝕】！`,'en'); say('「日全蝕！君王攻擊跟爆擊都上升了，準備決勝負。」'); }
      if(foeUlt(e)){ log(`${e.name} 釋放大招【日蝕斬】！`,'en'); enemyHit(e,aliveAllies().sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0],2.4); }   // 斬攻擊最高的人
      else aliveAllies().forEach(a=>enemyHit(e,a,.65));
      break;
  }
}
function gameOver(win){
  if(win) track('win',1);
  if(isEndless()) endlessSave();
  growReward(win);
  state.phase='over'; render();
  $('ovTitle').textContent=win?'🏆 勝利！':'💀 全滅';
  const team=allies.map(a=>a.name).join('、');
  let stats=`<div style="margin:20px 0;padding:15px;background:rgba(255,255,255,.08);border-radius:8px;line-height:1.6;text-align:left">
    <b>角色統計</b><br>`;
  allies.forEach(a=>{
    stats+=`<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)">
      <b>${a.name}</b><br>
      ⚔️ 傷害：${Math.round(a.stats.dealt).toLocaleString()}　🛡️ 承傷：${Math.round(a.stats.taken).toLocaleString()}<br>
      💚 治療：${Math.round(a.stats.healed).toLocaleString()}　🛡️ 護盾：${Math.round(a.stats.shielded).toLocaleString()}</div>`;
  });
  if(glowOn()) stats+=`<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)">
      <b>✨ 餘暉（全隊共用）</b><br>⚔️ 傷害：${Math.round(state.glowDealt||0).toLocaleString()}</div>`;
  stats+='</div>';
  $('ovText').innerHTML=win
    ?`隊伍【${team}】用了 ${state.turn} 回合打穿【${STAGES[stageKey].name}】三波。主播：「這行動點分配我給過！」${stats}`
    :`隊伍【${team}】撐到第 ${state.wave+1} 波、第 ${state.turn} 回合。主播：「配隊跟行動點都再想想，下一把重來。」${stats}`;
  $('overlay').classList.add('show');
}
