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
function freeFor(c,kind,key,s){ if(kind==='ult') return ultFree(c)?'ult':dsSlip(c); if(SKILLS[key].energy) return 'energy';   // 芬妮：用能量施放，不佔行動格
  if(c.id==='marugu'&&c.lucky>0) return 'lucky'; if(s.freeNext) return 'next'; if(isFreeSk(c,key,s)&&!s.free) return 'first'; return dsSlip(c); }
// 晶化水晶迪斯可【告解】：大招與卡牌點數各 -1，每回合第一張不佔格（點數照付）
const dsVow=c=>c.id==='disco'&&hasBuff(c,'dsVow'), dsSlip=c=>dsVow(c)&&c.slip?'slip':null;

// ---------- 插卡：行動軸＋全隊共用點數，出一張就生效一張（3022） ----------
// state.axis：這回合的行動軸 [{mine, foe, by}]；state.at：輪到第幾格；state.pts／rolled：還剩／擲到幾點
// state.ap：行動軸上還剩幾格「我」。角色機制直接改 state.ap（行動格 ±1）就好，syncAxis 會補上或拿掉格子與點數
const ROLL=[10,16], ROLL_EXTRA=3, ULT_PTS=3;
const AXIS={1:['我我我敵我我我','我我敵我我我我'],2:['我我敵我敵我我我','我我敵我我敵我我'],3:['我敵我我敵我敵我我','我我敵我敵我我敵我'],4:['我敵我敵我我敵我敵我','我我敵我敵我敵我敵我']};
function buildAxis(){
  const acts=[]; for(let k=0;k<2;k++) E().forEach(e=>{ if(endlessActs(e)>k) acts.push(e); });
  const n=acts.length, foe={mine:false}; let line=AXIS[n]&&AXIS[n][(state.turn-1)%2];
  if(!line){ line=''; for(let i=0,k=0;i<TEAM_AP;i++){ line+='我'; while(k<n&&(k+1)*TEAM_AP/(n+1)<=i+1){ line+='敵'; k++; } } }
  let k=0; state.axis=[...line].map(c=>c==='我'?{mine:true}:{...foe,foe:acts[k++]}); state.at=0;
  state.rolled=state.pts=ROLL[0]+Math.floor(Math.random()*(ROLL[1]-ROLL[0]+1));
}
const slotsLeft=()=>state.axis.slice(state.at).filter(s=>s.mine).length;
function syncAxis(){
  for(let d=Math.max(0,state.ap)-slotsLeft();d;d+=d>0?-1:1){
    if(d>0){ state.axis.push({mine:true,more:true}); state.pts+=ROLL_EXTRA; state.rolled+=ROLL_EXTRA; }
    else { let i=state.axis.length-1; while(!state.axis[i].mine) i--; state.axis.splice(i,1); state.pts=Math.max(1,state.pts-ROLL_EXTRA); state.rolled=Math.max(1,state.rolled-ROLL_EXTRA); }
  }
}
const myTurn=()=>state.phase==='plan';
const fixPlan=()=>{};                       // 舊版排程用的，角色檔案還會呼叫
function projection(){                      // 目前狀態（每個角色的次數、大招點、是否睡著、免費行動是否用掉）與能量序列的推算
  const pj=new Map(), en=enProj(); let hits={};
  allies.forEach(a=>{ const s={acts:a.actions,ult:a.ult,sleep:!!a.sleep,emp:hasBuff(a,'mitaEmp'),free:!!a.freeUsed,freeNext:!!a.freeNext};
    if(CHARS[a.id].projInit) CHARS[a.id].projInit(a,s,en); pj.set(a,s); });
  if(myTurn()) hits=enSim(en,new Map([...pj].map(([a,s])=>[a,{...s}])));
  return {pj,hits,en:state.en||0};
}
// 這張牌要花幾點。大招就算「免費」也照付點數，只是不占行動格；渡冥歌【暗助】、晶化烏斯西在場都讓全隊大招 −2（可疊，最低 0）
function cardPts(c,kind,key,free){
  if(free&&free!=='ult'&&free!=='slip') return 0; const off=dsVow(c)?1:0;
  if(kind==='ult') return Math.max(0,ULT_PTS-(allies.some(u=>u.id==='duming'&&u.alive&&hasBuff(u,'dmDark'))?2:0)-(allies.some(u=>u.id==='ussi'&&u.crystal&&u.alive)?2:0)-off);
  return SKILLS[key].cardIdx!=null?1:Math.max(0,(CARD22[key]?.p??2)-off);
}
const cardAim=(c,kind,key)=>{ const k=kind==='ult'?c.ultKey:key, sk=SKILLS[k]; return sk.cardIdx!=null?'self':CARD22[k]?.aim||(sk.attack?'foe':'self'); };
// 現在為什麼不能出這張；空字串＝可以
function whyNot(c,kind,key){
  if(!myTurn()) return '還沒輪到我方'; if(!c.alive) return `${c.name} 倒下了`; if(kind!=='ult'&&SKILLS[key].energy) return '能量技能會自動施放';
  const s=projection().pj.get(c), usk=SKILLS[c.ultKey], ksk=SKILLS[kind==='ult'?c.ultKey:key], free=freeFor(c,kind,key,s);
  if(s.sleep) return `${c.name} 睡著了`;
  if(ksk.planOk&&!ksk.planOk(c,s)) return '這張現在不能用';
  if(kind==='ult'){ if(usk.auto) return '這個大招會自動施放'; if(usk.noRecast&&usk.noRecast(c)) return '效果還在，不能重放'; if(s.ult<ultCost(c)) return '大招點還沒滿'; }
  else { if(!ksk.energy&&!ksk.noAct&&free!=='lucky'&&s.acts>=maxActs(c)) return `${c.name} 這回合出手 ${maxActs(c)} 次了`; if(ksk.oncePerTurn&&c.onceUsed===state.turn+':'+key) return '這張每回合只能用一次'; }
  if(ksk.canUse&&!ksk.canUse(c)) return '這張現在不能用';
  if(!free&&state.ap<1) return '行動格用完了';
  if(cardPts(c,kind,key,free)>state.pts) return '點數不夠';
  return '';
}
const canPlan=(c,kind,key)=>!whyNot(c,kind,key);
const canAddAny=()=>aliveAllies().some(c=>c.skills.some(k=>canPlan(c,'skill',k))||canPlan(c,'ult'))||SPECIAL_CARDS.some(s=>s.ok());

// 出一張牌：立刻生效，再往下走行動軸
async function playCard(c,kind,key,target,ally,copy){
  const no=copy?(myTurn()?'':'還沒輪到我方'):whyNot(c,kind,key); if(no){ toast(no); return false; }
  const free=copy?'copy':freeFor(c,kind,key,projection().pj.get(c)), p={c,kind,key,target:target||T(),ally:ally||null,free,pts:cardPts(c,kind,key,free)};
  state.phase='exec'; state.execQueue=[p]; state.execIdx=0;
  await doAction(p);
  state.execQueue=null; syncAxis();
  if(kind!=='ult'&&SKILLS[key].cardIdx!=null) await enRun();
  await walkAxis(); return true;
}
async function skipSlot(){                  // 跳過這一格；行動軸已經走完就是結束回合
  if(!myTurn()) return; state.phase='exec';
  if(!state.axis[state.at]) return endRound();   // 還有免費的牌也照樣結束
  state.axis[state.at].by='skip'; state.at++; state.ap--;
  await walkAxis();
}
// 往下走：敵人的格子自己跑，輪到我方就停下來等出牌
async function walkAxis(){
  for(;;){
    if(state.phase==='over') return;
    if(!aliveAllies().length) return gameOver(false);
    if(!E().length) return waveCleared();
    const s=state.axis[state.at];
    if(s&&!s.mine){ await foeSlot(s); continue; }
    state.phase='plan'; state.acting=null;
    if(canAddAny()){ render(); return; }     // 走到底了但還有免費的牌：停一下，按「結束回合」才收尾
    state.phase='exec';
    if(s){ s.by='skip'; state.at++; state.ap--; continue; }
    return endRound();
  }
}
async function foeSlot(s){
  const e=s.foe; state.at++; if(!e||!e.alive) return;
  state.phase='enemy'; state.acting=e; render(); await wait(320);
  if(e.stun&&endlessHas(e,'edFree')){ e.stun=false; floatText(e,'免疫控制','info'); }
  if(e.stun||e.stunTurn===state.turn){ e.stun=false; e.stunTurn=state.turn; floatText(e,'💫無法行動','info'); log(`${e.name} 被控制，無法行動`,'en'); render(); await wait(380); }
  else { enemyAct(e); render(); await wait(480); await flush(); }
  state.acting=null; syncAxis();
}

// ---------- 依序施放 ----------
async function doAction(p){
  const c=p.c;
  if(!c.alive||!E().length) return;
  const isUlt=p.kind==='ult', key=isUlt?c.ultKey:p.key, sk=SKILLS[key];
  const free=(p.free==='first'&&!c.freeUsed)||(p.free==='next'&&c.freeNext)||(p.free==='ult')||(p.free==='energy')||(p.free==='copy')||(p.free==='lucky'&&c.lucky>0)||(p.free==='slip'&&!!c.slip);
  const ok=c.alive&&!c.sleep&&(free||state.ap>=1)&&(isUlt?c.ult>=ultCost(c):(sk.energy||sk.noAct||p.free==='copy'||p.free==='lucky'||c.actions<maxActs(c)))&&(!sk.canUse||sk.canUse(c));
  if(!ok){ p.off=true; log(`（${c.name}【${sk.name}】無法施放）`); return; }
  if(p.target&&p.target.alive) state.target=enemies.indexOf(p.target);
  if(isUlt) for(const a of aliveAllies()){ await CHARS[a.id].beforeUlt?.(a,c); if(!E().length) return; }   // 高斯諾娃晶化：搶在綁定隊友前放大招
  state.acting=c; c.castKey=key; state.actSeq=(state.actSeq||0)+1; render();
  if(isUlt) await playUltCast(c,sk);
  else {
    banner(`${sk.noAct?'全隊':c.name}・${sk.name}`,CHARS[c.id].color,false);
    requestAnimationFrame(()=>vfxCast(c));
    anim(c,sk.attack?'lunge':'cast');
    await wait(300);
  }
  if(p.free==='copy') cocoUse(c);
  state.pts=Math.max(0,state.pts-(p.pts||0));
  if(!free){ state.ap--; if(state.axis[state.at]?.mine) state.axis[state.at++].by=c.id; } else if(p.free==='first') c.freeUsed=true; else if(p.free==='next') c.freeNext=false; else if(p.free==='lucky') mgLucky(c); if(c.slip) c.slip=false;
  if(c.afterlight>0){ addGlow(c.afterlight,c); log(`${c.name} 的 ${c.afterlight} 點餘光轉為餘暉`); c.afterlight=0; }
  const d0=state.debuffSeq||0;
  if(sk.attack&&c.apb>0){ c.apb--; c.castPen=.32; }
  let lv=1;
  if(isUlt){ track('ult',1); if(!sk.keepUlt) c.ult-=ultCost(c); c.casting='ult'; log(`★ ${c.name} 施放大招【${sk.name}】`); }
  else {
    if(!sk.energy&&!sk.noAct&&p.free!=='copy'&&p.free!=='lucky') c.actions++; if(!sk.noUlt&&p.free!=='copy') addUlt(c,1); lv=adjLevel(c,key); c.curAdj=lv; c.casting='skill';
    let tmul=adjMult(lv,c);
    log(`▶ ${sk.noAct?'全隊':c.name} 施放【${sk.name}】${sk.energy?`（能量 ${sk.energy}）`:p.free==='copy'?'（複製品）':free?'（免費）':''}${lv>1?`（調節${ADJ_NAME[lv]}：倍率 ×${tmul.toFixed(2)}）`:''}`);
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
// 行動軸走完：能量序列、我方收尾、餘暉、燃燒、狀態倒數
async function endRound(){
  state.phase='exec'; render();
  await enRun();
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
  state.phase='enemy'; burnDecay(); render();
  await roundEnd();
  if(!aliveAllies().length) return gameOver(false);
  tickBuffs(allies); tickBuffs(enemies);
  if(!E().length) return waveCleared();
  await startPlayerTurn();
}
async function waveCleared(){ state.phase='wave'; track('kill',enemies.length); state.acting=null; render(); await wait(700); return nextWave(); }
async function nextWave(){
  if(state.phase==='over') return;
  state.wave++;
  if(state.wave>=WAVES.length) return gameOver(true);
  log(`—— 第 ${state.wave+1} 波 ——`,'turn');
  spawnWave(state.wave);
  banner(`第 ${state.wave+1} 波`,'#f5d99a',true);
  if(WAVES[state.wave].includes('abyss')) say('「深淵吞月者登場！單體三十萬血、會越打越痛，血掉一半還會暴怒。爆發隊的時間到了。」'); else
  say(WAVES[state.wave].some(k=>ENEMY_DEFS[k].boss&&k!=='boss')?`「${enemies.find(e=>e.boss).name}登場！注意看牠頭上的意圖，大招那回合要先準備。」`:WAVES[state.wave].includes('boss')?'「王出來了，月蝕魔像會疊增益、存大招能量。驅散跟偷大招點的角色該上工了。」':'「下一波！行動格規劃要開始吃腦了。」');
  await startPlayerTurn(true);
}

// ====================== 回合流程 ======================
async function startPlayerTurn(advance=true){
  if(state.phase==='over') return;
  if(advance&&isEndless()&&state.turn>=ENDLESS.turns){ log(`⏱ 打滿 ${ENDLESS.turns} 回合，調查結束`,'turn'); return gameOver(false); }
  if(advance) state.turn++;
  if(state.turn>1) edRespawn();
  const mb=findAlly('mibai');
  state.phase='start'; state.ap=TEAM_AP+(mb&&mb.atmo>=30?1:0)+(yxDetox()?1:0)+shiftAP()+mazeAP(); rollIntent(); state.turnAP=state.ap; state.plan=[]; buildAxis(); syncAxis();
  state.lostTurn=0; state.glowCapBonus=0;
  if(mb&&mb.atmo>=30) log('🎨 米白油畫【藝術氣氛】本回合多一格行動');
  state.lastActor=null;
  allies.forEach(a=>{ a.wt={}; a.actions=0; a.freeUsed=false; a.lostThisTurn=0; a.afterlight=0; a.flameUsed=false; a.adjUltGot=false;
    a.adj=a.adjNext||0; a.adjNext=0; a.dsAdj=0; if(a.dsLong&&!--a.dsLongT) a.dsLong=0; a.evoI=!!a.evoINext; a.evoII=!!a.evoIINext; a.evoINext=a.evoIINext=false; });
  log(`═══ 第 ${state.turn} 回合 ═══`,'turn');
  mazeTurn(); render(); await wait(300);
  // 美妙子彈
  aliveAllies().forEach(a=>{ if(a.fancy>0){ a.fancy--; addBuff(a,{key:'fancy',name:'美妙',turns:1,good:true,mods:{dmgPct:.15}}); floatText(a,'美妙子彈','info'); bulletUsed(a); } });
  await flush();
  // 武器的回合開始機制（先於角色被動，加成才吃得到）
  for(const a of aliveAllies()) if(wpHas(a,'turn')&&E().length){ const f=fxCount; wpRun(a,'turn'); render(); if(fxCount!==f) await wait(260); await flush(); }
  // 回合開始的被動（子彈、花槍術……）
  for(const a of aliveAllies()){
    const h=CHARS[a.id].turnStart;
    if(h&&a.alive&&E().length){ const f=fxCount; state.acting=a; render(); h(a); render(); if(fxCount!==f) await wait(480); await flush(); }
  }
  state.acting=null;
  if(!aliveAllies().length) return gameOver(false);
  if(!E().length) return waveCleared();
  edRespawn(); syncAxis();
  await walkAxis();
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
    ?`隊伍【${team}】用了 ${state.turn} 回合打穿【${STAGES[stageKey].name}】三波。主播：「這行動格分配我給過！」${stats}`
    :`隊伍【${team}】撐到第 ${state.wave+1} 波、第 ${state.turn} 回合。主播：「配隊跟行動格都再想想，下一把重來。」${stats}`;
  $('overlay').classList.add('show');
}
