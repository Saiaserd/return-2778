'use strict';
// ====================== 更多迷宮：五座更難的肉鴿迷宮＋機制卡牌、詛咒、命運之門 ======================
// 星軌迷宮（star）維持原樣；其他迷宮的設定在 MAZES。maze.m＝目前這趟走的迷宮
// 規則 rule：heat 灼熱／mirror 鏡像／erode 侵蝕／rage 狂怒／chaos 混沌（每層隨機一個詛咒）
const MAZES={
  star:{n:'星軌迷宮',top:10,stars:1,pay:1,hp:1,atk:1,desc:'十層隨機戰鬥，入門用。',rule:null},
  forge:{n:'熔爐深淵',top:12,stars:2,pay:1.4,hp:1.25,atk:1.15,rule:'heat',ruleT:'灼熱：每回合開始，全隊失去 4% 生命',desc:'火焰與熔岩的十二層，越打越燙。',
    foes:[['emberwolf','emberwolf','slime'],['forgelord','emberwolf'],['emberwolf','lantern','emberwolf'],['knight','emberwolf','priest']],boss:{6:['forgelord'],12:['forgelord','boss']},bg:f=>f<=6?'ember':'abyss'},
  mirror:{n:'鏡之迴廊',top:12,stars:3,pay:1.7,hp:1.35,atk:1.2,rule:'mirror',ruleT:'鏡像：我方每次攻擊，敵人反彈 12% 傷害給出手者',desc:'每一刀都會割回自己身上，要會控血。',
    foes:[['knight','knight','priest'],['lantern','coral','lantern'],['priest','priest','knight'],['coral','knight','lantern']],boss:{6:['leviathan'],12:['leviathan','eclipseking']},bg:f=>f<=6?'ruins':'eclipse'},
  void:{n:'虛空之井',top:15,stars:3,pay:2,hp:1.3,atk:1.2,rule:'erode',ruleT:'侵蝕：每往下一層，敵人生命與攻擊再 +6%',desc:'十五層的長途，祝福要疊得夠快。',
    foes:[['abyss','slime','slime'],['coral','abyss'],['priest','abyss','lantern'],['abyss','knight','abyss']],boss:{5:['boss'],10:['abyss','leviathan'],15:['eclipseking','abyss']},bg:f=>f<=5?'abyss':f<=10?'ember':'eclipse'},
  sand:{n:'時之沙漏',top:12,stars:4,pay:2.3,hp:1.45,atk:1.25,rule:'rage',ruleT:'狂怒：敵人每回合攻擊 +10%（可疊），拖越久越危險',desc:'速戰速決，否則會被越來越兇的敵人淹沒。',
    foes:[['knight','emberwolf','knight'],['priest','lantern','emberwolf'],['coral','coral','priest'],['emberwolf','knight','lantern']],boss:{6:['boss','forgelord'],12:['eclipseking']},bg:f=>f<=6?'ruins':'eclipse'},
  throne:{n:'深淵王座',top:20,stars:5,pay:3,hp:1.6,atk:1.35,rule:'chaos',ruleT:'混沌：每一層隨機附加一個詛咒；星光泉只回 20%；祝福四選一',desc:'最終試煉。二十層、隨機詛咒，敵人全面強化。',spring:.2,offer:4,
    foes:[['abyss','knight','priest'],['emberwolf','abyss','lantern'],['coral','priest','abyss'],['forgelord','priest'],['leviathan','slime']],boss:{5:['forgelord','boss'],10:['leviathan','abyss'],15:['eclipseking','forgelord'],20:['eclipseking','leviathan','abyss']},bg:f=>['ruins','ember','abyss','eclipse'][Math.min(3,Math.floor((f-1)/5))]},
};
const MAZE_ORDER=Object.keys(MAZES);
const mzCfg=()=>MAZES[maze&&maze.m]||MAZES.star;
// 詛咒：n 層疊加
const CURSE={
  frail:{n:'脆弱',t:'受到的傷害 +15%'}, slow:{n:'遲緩',t:'每場戰鬥第一回合行動點 -1'}, bleed:{n:'失血',t:'每回合開始失去 3% 生命'},
  fury:{n:'敵人狂暴',t:'敵人傷害 +15%'}, thick:{n:'厚皮',t:'敵人生命 +20%'}, dull:{n:'鈍化',t:'爆擊率 -10%'},
};
const mzCurse=k=>maze&&maze.curse&&maze.curse[k]||0;
// 機制卡牌（x:true＝只在新迷宮出現）；數值型的跟星軌迷宮共用
Object.assign(BLESS,{
  chain:{n:'連鎖星爆',r:2,x:1,t:'擊殺敵人時，對其他敵人造成擊殺者 攻擊×80% 傷害',max:2},
  vamp:{n:'血月契約',r:2,x:1,t:'我方造成傷害的 6% 回復給出手者',max:2},
  exec:{n:'處刑星',r:2,x:1,t:'對生命低於 35% 的敵人傷害 +40%'},
  opener:{n:'先發制人',r:1,x:1,t:'每場戰鬥第 1 回合，所有傷害 +50%'},
  thorns:{n:'荊棘星冠',r:1,x:1,t:'受到攻擊時，反彈 25% 傷害'},
  dice:{n:'命運骰子',r:2,x:1,t:'每回合擲骰：1＝攻擊 -20%；2~5＝攻擊 +20%；6＝攻擊 +70%（一回合）',max:1},
  snow:{n:'雪崩',r:2,x:1,t:'這趟每贏一場，所有傷害再 +3%',max:1},
  crush:{n:'重力井',r:1,x:1,t:'戰鬥開始時，敵人防禦 -30%'},
  phoenix:{n:'鳳凰羽',r:3,x:1,t:'每場戰鬥第一位倒下的隊友，以 40% 生命復活',max:1},
  greed:{n:'貪婪金幣',r:1,x:1,t:'星塵獎勵 +60%，但受到的傷害 +8%',greed:.6},
  sacrifice:{n:'血之獻祭',r:2,x:1,t:'立刻全隊失去 30% 生命，再選一張金色卡牌',max:9,take(){ maze.team.forEach(id=>maze.hp[id]=Math.max(.05,maze.hp[id]-.3)); mzOffer2(true,3); return true; }},
  echo:{n:'回響之星',r:3,x:1,t:'我方每施放一次大招，全隊大招點 +1',max:1},
  combo:{n:'連擊印記',r:2,x:1,t:'每回合每施放一個技能，該回合所有傷害 +6%（疊加）'},
  overkill:{n:'溢傷轉移',r:2,x:1,t:'擊殺時，溢出的傷害轉給隨機一名敵人',max:1},
  coin:{n:'雙面硬幣',r:3,x:1,t:'每次攻擊 50% 傷害 ×2、50% 傷害 ×0.6',max:1},
  seventh:{n:'第七顆星',r:3,x:1,t:'每回合行動點 +1，但受到的傷害 +20%',ap:1,max:1},
  purify:{n:'淨化之光',r:1,x:1,t:'移除一個詛咒，全隊回復 20% 生命',max:9,take(){ mzCleanse(); mazeHeal(.2); return false; }},
});
const mzB=k=>maze&&maze.bless&&maze.bless[k]||0;
function mzCleanse(){ const k=Object.keys(maze.curse||{}).find(k=>maze.curse[k]>0); if(k){ if(--maze.curse[k]<=0) delete maze.curse[k]; toast&&toast(`移除詛咒：${CURSE[k].n}`); } }
function mzAddCurse(k){ k=k||pick(Object.keys(CURSE)); maze.curse=maze.curse||{}; maze.curse[k]=(maze.curse[k]||0)+1; return k; }
// 敵人強化倍率（迷宮基礎×侵蝕×厚皮）
function mzGrow(){ const C=mzCfg(), f=maze.floor, er=C.rule==='erode'?1+.06*(f-1):1;
  return {hp:C.hp*er*(1+.2*mzCurse('thick')),atk:C.atk*er}; }
function mzDoors2(){ const C=mzCfg(), f=maze.floor, P=C.foes||MZ_FOES, late=f>C.top/2;
  if(C.rule==='chaos'&&f>1) toast&&toast(`混沌詛咒：${CURSE[mzAddCurse()].n}`);
  const fight=()=>late?[pick(P),pick(P)]:[pick(P)];
  if(C.boss[f]){ maze.doors=[{k:'boss',w:[...(late?[pick(P)]:[]),C.boss[f]]}]; return; }
  const d=[{k:'fight',w:fight()}, f>1?{k:'elite',w:[pick(P),pick(P),...(late?[pick(P)]:[])]}:{k:'fight',w:fight()}];
  if(f%3===0) d.push({k:'rest'}); else if(Math.random()<.45) d.push({k:'event'});
  maze.doors=d; }
function mzOffer2(elite,force){ const C=mzCfg(), N=C.offer||3, pool=Object.keys(BLESS).filter(k=>(maze.bless[k]||0)<(BLESS[k].max||3)), out=[];
  while(out.length<N){ const left=pool.filter(k=>!out.includes(k)); if(!left.length) break; const x=Math.random();
    const want=force||(elite?(x<.4?3:2):x<.12?3:x<.45?2:1), c=left.filter(k=>BLESS[k].r===want); out.push(pick(c.length?c:left)); }
  maze.offer=out; }
// ---------- 命運之門 ----------
const MZ_EVENT={
  chest:{n:'詛咒寶箱',r:3,t:'獲得一張金色卡牌，但附上一個隨機詛咒',go(){ const k=mzAddCurse(); toast(`詛咒：${CURSE[k].n}`); mzOffer2(true,3); return true; }},
  altar:{n:'鮮血祭壇',r:2,t:'全隊失去 25% 生命，獲得一張紫色以上卡牌',go(){ maze.team.forEach(id=>maze.hp[id]=Math.max(.05,maze.hp[id]-.25)); mzOffer2(true); return true; }},
  spring:{n:'淨化泉',r:1,t:'移除一個詛咒，全隊回復 25% 生命',go(){ mzCleanse(); mazeHeal(.25); }},
  gamble:{n:'賭徒的骰子',r:2,t:'50%：獲得兩張卡牌；50%：附上兩個詛咒',go(){ if(Math.random()<.5){ maze.extra=1; mzOffer2(false); toast('好運！可以連選兩次'); return true; } mzAddCurse(); mzAddCurse(); toast('運氣不好：附上兩個詛咒'); }},
  merchant:{n:'星塵商人',r:1,t:'交出這趟一半的星塵，換一張紫色卡牌',go(){ maze.dust=Math.floor(maze.dust/2); mzOffer2(false,2); return true; }},
  rest:{n:'離開',r:1,t:'什麼都不做，繼續往前',go(){}},
};
function mzEventOffer(){ const ks=Object.keys(MZ_EVENT).filter(k=>k!=='rest').sort(()=>Math.random()-.5).slice(0,2); maze.offer=[...ks,'rest'].map(k=>'ev:'+k); }
function mzEvent(k){ maze.offer=null; const more=MZ_EVENT[k].go(); if(more) return mazeSave(); mazeNext(); }
// 連選兩次（賭徒）
const _mzTake=mazeTake; mazeTake=function(k){ const ex=maze&&maze.extra&&maze.offer&&!k.startsWith('ev:'); _mzTake(k); if(ex&&maze){ maze.extra=0; if(!maze.offer){ maze.floor--; mzOffer2(false); mazeSave(); } } };
// ---------- 戰鬥中的效果 ----------
function mzStart2(){ if(!maze||maze.m==='star') return; state.mzFall=false;
  if(mzB('crush')) E().forEach(e=>addBuff(e,{key:'mzCrush',name:'重力井',turns:9999,good:false,dispellable:false,mods:{defPct:-.3*mzB('crush')}}));
  if(mzCurse('dull')) allies.forEach(a=>addBuff(a,{key:'mzDull',name:'鈍化',turns:9999,good:false,dispellable:false,mods:{critRate:-.1*mzCurse('dull')}})); }
function mzTurn2(){ if(maze.m==='star') return; const C=mzCfg(); state.mzCombo=0;
  const lose=p=>aliveAllies().forEach(a=>{ const n=Math.min(a.hp-1,Math.round(a.maxHp*p)); if(n>0){ a.hp-=n; floatText(a,'-'+n,''); } });
  if(C.rule==='heat'){ lose(.04); log('🔥【灼熱】全隊失去 4% 生命'); }
  if(mzCurse('bleed')) lose(.03*mzCurse('bleed'));
  if(C.rule==='rage'&&state.turn>1) E().forEach(e=>{ e.mzRage=(e.mzRage||0)+1; floatText(e,'狂怒','info'); });
  if(mzB('dice')){ const r=1+Math.floor(Math.random()*6), v=r===1?-.2:r===6?.7:.2; aliveAllies().forEach(a=>addBuff(a,{key:'mzDice',name:`骰子 ${r}`,turns:1,good:v>0,mods:{atkPct:v}})); log(`🎲【命運骰子】擲出 ${r}：攻擊 ${v>0?'+':''}${Math.round(v*100)}%`); } }
function mazeDmg(src,tgt,opt){ if(!mazeOn()||maze.m==='star') return 0; let b=0;
  if(src.isAlly&&!tgt.isAlly){
    if(mzB('exec')&&tgt.hp<tgt.maxHp*.35) b+=.4*mzB('exec');
    if(mzB('opener')&&state.turn===1) b+=.5*mzB('opener');
    if(mzB('snow')) b+=.03*(maze.wins||0);
    if(mzB('combo')) b+=.06*mzB('combo')*(state.mzCombo||0);
    if(mzB('coin')&&!opt.dot) b+=Math.random()<.5?1:-.4;
  }
  if(!src.isAlly&&tgt.isAlly){
    b+=.15*mzCurse('frail')+.15*mzCurse('fury')+(mzB('greed')?.08:0)+(mzB('seventh')?.2:0);
    if(src.mzRage) b+=.1*src.mzRage;
  }
  return b; }
function mazeHit(src,tgt,dmg,opt,killed,hpBefore){ if(!mazeOn()||maze.m==='star'||dmg<=0||opt.mz) return;
  if(src.isAlly&&!tgt.isAlly){
    if(mzB('vamp')&&!opt.dot&&src.alive){ const n=Math.round(dmg*.06*mzB('vamp')); if(n>0){ src.hp=Math.min(src.maxHp,src.hp+n); } }
    if(mzCfg().rule==='mirror'&&!opt.dot&&src.alive){ const n=Math.min(src.hp-1,Math.round(dmg*.12)); if(n>0){ src.hp-=n; floatText(src,'🪞-'+n,''); } }
    if(killed){
      if(mzB('chain')) react(()=>E().forEach(e=>dealDamage(src.alive?src:aliveAllies()[0],e,.8*mzB('chain'),{extra:true,mz:true,label:'連鎖星爆'})));
      if(mzB('overkill')){ const over=dmg-hpBefore; if(over>0) react(()=>{ const t=E().length&&pick(E()); if(t) rawDamage(src,t,over,'溢傷轉移'); }); }
    }
  }
  if(!src.isAlly&&tgt.isAlly&&mzB('thorns')&&src.alive&&!opt.dot) rawDamage(tgt,src,dmg*.25*mzB('thorns'),'荊棘星冠');
}
function mazeRevive(t){ if(!mazeOn()||!mzB('phoenix')||state.mzFall) return false; state.mzFall=true;
  t.alive=true; t.hp=Math.round(t.maxHp*.4); floatText(t,'鳳凰復活','heal'); log(`🔥【鳳凰羽】${t.name} 以 40% 生命復活`); return true; }
// 施放技能／大招（回響、連擊）
const _mzHook=hook; hook=function(name,...a){ _mzHook(name,...a);
  if(name==='onCast'&&mazeOn()&&maze.m!=='star'){ const isUlt=a[2]; state.mzCombo=(state.mzCombo||0)+1;
    if(isUlt&&mzB('echo')) aliveAllies().forEach(x=>addUlt(x,1)); } };
