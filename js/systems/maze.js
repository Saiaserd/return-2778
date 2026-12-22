'use strict';
// ====================== 星軌迷宮：10 層隨機冒險，每戰後三選一祝福 ======================
// 一趟冒險存在 localStorage『apwar.maze』，中途關掉可以接著走；生命會帶到下一層
const MAZE_TOP=10;   // 星軌迷宮的層數；其他迷宮見 MAZES
// r：稀有度 1 藍／2 紫／3 金；mods 直接疊成增益，其餘是特殊效果（見 mazeHas 的使用處）
const BLESS={
  atk:{n:'獵戶之矢',r:1,t:'攻擊 +15%',mods:{atkPct:.15}}, def:{n:'天盾座',r:1,t:'防禦 +25%',mods:{defPct:.25}}, cr:{n:'銳角星',r:1,t:'爆擊率 +12%',mods:{critRate:.12}},
  cd:{n:'超新星',r:1,t:'爆傷 +30%',mods:{critDmg:.3}}, skill:{n:'織女之弦',r:1,t:'技能傷害 +22%',mods:{skillDmg:.22}}, ult:{n:'終章彗星',r:1,t:'大招傷害 +28%',mods:{ultDmg:.28}},
  chase:{n:'雙子追光',r:1,t:'追擊傷害 +40%',mods:{chaseDmg:.4}}, counter:{n:'鏡面星環',r:1,t:'反擊傷害 +40%',mods:{counterDmg:.4}}, dot:{n:'餘燼星雲',r:1,t:'燃燒／中毒傷害 +40%',mods:{dotDmg:.4}},
  heal:{n:'水瓶之淚',r:1,t:'每回合開始全隊回復 5% 生命',regen:.05}, shield:{n:'月暈護壁',r:2,t:'每場戰鬥開始獲得 20% 生命的護盾',shield:.2},
  pen:{n:'破曉之針',r:2,t:'防禦穿透 +18%',mods:{pen:.18}}, dr:{n:'靜默星域',r:2,t:'受到的傷害 -15%',mods:{dr:.15}}, all:{n:'銀河共振',r:2,t:'所有傷害 +20%',mods:{dmgPct:.2}},
  start:{n:'先驅者',r:2,t:'每場戰鬥開始全隊大招點 +2',ult:2}, after:{n:'星塵繃帶',r:2,t:'每次戰鬥勝利回復 15% 生命',after:.15},
  ap:{n:'第六顆星',r:3,t:'每回合行動點 +1',ap:1,max:1}, glass:{n:'燃盡之星',r:3,t:'所有傷害 +45%，受到的傷害 +15%',mods:{dmgPct:.45,dr:-.15}}, trinity:{n:'三位一體',r:3,t:'攻擊 +15%、爆擊率 +10%、爆傷 +25%',mods:{atkPct:.15,critRate:.1,critDmg:.25}},
};
const MZ_DOOR={ fight:['戰鬥','一般敵人，勝利後選一個祝福'], elite:['強敵','敵人更強，勝利後必出紫色以上的祝福'], rest:['星光泉','不戰鬥，全隊回復 40% 生命'], boss:['首領','這一層的守門人'],
  event:['命運之門','不戰鬥，遇到一件隨機事件：寶箱、祭壇、商人……'] };
const MZ_FOES=[['slime','slime','knight'],['emberwolf','emberwolf','slime'],['lantern','knight','lantern'],['coral','slime','slime'],['priest','knight','slime'],['emberwolf','priest','emberwolf'],['coral','lantern','priest'],['knight','knight','priest']];
const MZ_BOSS={5:['forgelord','leviathan','boss'],10:['eclipseking']};
let maze=null; try{ /* m：迷宮代號（舊存檔沒有＝star） */ const m=JSON.parse(localStorage.getItem('apwar.maze')||'null'); if(m&&Array.isArray(m.team)&&m.team.length&&m.team.length<=TEAM_SIZE&&m.team.every(id=>CHARS[id])) maze=m; }catch(e){}
let mazeBest=0; try{ mazeBest=growInt(localStorage.getItem('apwar.mazeBest'),0,MAZE_TOP); }catch(e){}
let mazeBests={}; try{ mazeBests=JSON.parse(localStorage.getItem('apwar.mazeBests')||'{}')||{}; }catch(e){}
function mazeSave(){ try{ maze?localStorage.setItem('apwar.maze',JSON.stringify(maze)):localStorage.removeItem('apwar.maze'); localStorage.setItem('apwar.mazeBest',mazeBest); localStorage.setItem('apwar.mazeBests',JSON.stringify(mazeBests)); }catch(e){} }
// maze：{team,floor,hp:{id:0~1},bless:{key:層數},doors,offer,dust}；offer 有值＝正在選祝福
function mazeNew(m='star'){ maze={m,team:[...picked],floor:1,hp:Object.fromEntries(picked.map(id=>[id,1])),bless:{},curse:{},wins:0,doors:null,offer:null,dust:0}; mazeDoors(); mazeSave(); }
function mazeDoors(){ if(maze.m&&maze.m!=='star') return mzDoors2(); const f=maze.floor;
  maze.doors=MZ_BOSS[f]?[{k:'boss',w:[[pick(MZ_BOSS[f])]]}]
    :[{k:'fight',w:[pick(MZ_FOES)]},...(f>1?[{k:'elite',w:[pick(MZ_FOES),pick(MZ_FOES)]}]:[{k:'fight',w:[pick(MZ_FOES)]}]),...(f%3===0?[{k:'rest'}]:[])]; }
function mazeOffer(elite){ if(maze.m&&maze.m!=='star') return mzOffer2(elite);
  const pool=Object.keys(BLESS).filter(k=>!BLESS[k].x&&(maze.bless[k]||0)<(BLESS[k].max||3)), out=[];
  while(out.length<3&&pool.length){ const x=Math.random(), want=elite?(x<.35?3:2):x<.08?3:x<.35?2:1, c=pool.filter(k=>BLESS[k].r===want&&!out.includes(k));
    const left=pool.filter(k=>!out.includes(k)); if(!left.length) break; out.push(pick(c.length?c:left)); }
  maze.offer=out; }
function mazeTake(k){ if(!maze||!maze.offer||!maze.offer.includes(k)) return; if(k.startsWith('ev:')) return mzEvent(k.slice(3)); maze.bless[k]=(maze.bless[k]||0)+1; maze.offer=null; if(BLESS[k].take&&BLESS[k].take()) return mazeSave(); mazeNext(); }
function mazeNext(){ maze.floor++; mazeDoors(); mazeSave(); }
function mazeHeal(p){ maze.team.forEach(id=>maze.hp[id]=Math.min(1,maze.hp[id]+p)); }
const mazeSum=f=>Object.entries(maze.bless).reduce((s,[k,n])=>s+(BLESS[k]&&BLESS[k][f]||0)*n,0);
const mazeOn=()=>stageKey==='maze'&&!!maze;
const mazeAP=()=>mazeOn()?mazeSum('ap')-(state.turn===1&&maze.curse&&maze.curse.slow?maze.curse.slow:0):0;      // startPlayerTurn 用
function mazeTurn(){ if(mazeOn()) mzTurn2(); const p=mazeOn()?mazeSum('regen'):0; if(p) aliveAllies().forEach(a=>{ const n=Math.min(a.maxHp-a.hp,Math.round(a.maxHp*p)); if(n>0){ a.hp+=n; floatText(a,'+'+n,'heal'); } }); }
// 走進一扇門；回傳 true＝要開戰
function mazeEnter(i){
  const d=maze&&!maze.offer&&maze.doors[i]; if(!d) return false;
  if(d.k==='rest'){ mazeHeal(mzCfg().spring||.4); mazeNext(); return false; }
  if(d.k==='event'){ mzEventOffer(); mazeSave(); return false; }
  const f=maze.floor, s=d.k==='elite'?1.3:1, lv=maze.team.reduce((t,id)=>t+lvOf(id),0)/maze.team.length/GROWTH.maxLv;   // lv：隊伍平均等級 0～1，敵人跟著變強
  const C=mzCfg(), g=mzGrow();
  Object.assign(STAGES.maze,{name:`${C.n} 第 ${f} 層`,waves:d.w,kind:d.k,hp:(.9+f*.3)*s*(.7+lv*1.9)*g.hp,atk:(.75+f*.13)*s*(.85+lv*.9)*g.atk,bg:C.bg?C.bg(f):f<=3?'ruins':f<=5?'ember':f<=8?'abyss':'eclipse'});
  picked=[...maze.team]; setStage('maze'); return true;
}
STAGES.maze={ name:'星軌迷宮', hidden:true, waves:[['slime']], hp:1, atk:1,
  onStart(){ const mods={}; Object.entries(maze.bless).forEach(([k,n])=>Object.entries(BLESS[k].mods||{}).forEach(([m,v])=>mods[m]=(mods[m]||0)+v*n));
    const sh=mazeSum('shield'), u=mazeSum('ult');
    allies.forEach(a=>{ if(Object.keys(mods).length) addBuff(a,{key:'bless',name:'祝福',turns:9999,good:true,dispellable:false,mods});
      a.hp=Math.max(1,Math.round(a.maxHp*(maze.hp[a.id]||1))); if(sh) giveShield(a,a.maxHp*sh); if(u) addUlt(a,u); }); mzStart2(); },
  reward(win){ const f=maze.floor, run=maze, C=mzCfg(), top=C.top, star=run.m==='star', best=v=>{ if(star) mazeBest=Math.max(mazeBest,v); else mazeBests[run.m]=Math.max(mazeBests[run.m]||0,v); };
    if(!win){ best(f-1); maze=null; mazeSave(); return {n:200*f*C.pay,extra:`<em>冒險結束・抵達 ${C.n} 第 ${f} 層</em>`}; }
    run.wins=(run.wins||0)+1;
    allies.forEach(a=>run.hp[a.id]=a.alive?a.hp/a.maxHp:.3); mazeHeal(mazeSum('after'));
    const kind=STAGES.maze.kind, n=Math.round((500+f*250)*(kind==='elite'?1.6:kind==='boss'?2.5:1)*C.pay*(1+mazeSum('greed'))); run.dust+=n; best(f); track('floor',1);
    if(f>=top){ maze=null; mazeSave(); track('clear',1); return {n:n+10000*C.pay,extra:`<em>${C.n} 通關！</em>`}; }
    mazeOffer(kind!=='fight'); mazeSave(); return {n,extra:'<em>選一個祝福，繼續往上</em>'}; },
};
