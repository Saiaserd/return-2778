'use strict';
// ====================== 養成：角色等級、專屬武器、關卡難度 ======================
// 存在 localStorage『w3022.growth』：dust 星塵、lv 角色等級、wp 武器等級（以武器的原主人 id 記）、eq 誰裝了哪把、tier／open 各關目前與已解鎖的難度
const GROWTH={
  maxLv:60, maxWp:10, maxTier:10, gift:1000000, giftId:'g1',   // giftId 換一個新的字串，所有存檔就會再各領一次 gift
  hp:1.5, atk:1.5, def:.8,                        // 滿級時的增幅：生命、攻擊 +150%，防禦 +80%
  lvCost:lv=>20+4*lv,                             // lv → lv+1
  wpCost:w=>200*(w+1),                            // w → w+1
  wpMain:{atk:.05,hp:.05,def:.06},                // 專武主屬性，每級
  win:{normal:2000,hard:5000}, tierGain:.4,       // 通關獎勵，每級難度 +40%
  endlessRate:.04/NUMK, endlessCap:20000,
  foeHp:t=>1+.5*(t-1), foeAtk:t=>1+.2*(t-1),      // 難度：敵人生命、攻擊
};
// 武器加成：滿級數值，1 級是滿級的 40%
const WP_FX={ critRate:['爆擊率',.12], critDmg:['爆擊傷害',.3], ultDmg:['大招傷害',.3], skillDmg:['技能傷害',.25], chaseDmg:['追擊傷害',.3], counterDmg:['反擊傷害',.25],
  dotDmg:['燃燒／中毒傷害',.3], dmgPct:['所有傷害',.15], pen:['防禦穿透',.15], healPct:['治療量',.3], dr:['免傷',.1] };
const WP_MAIN={atk:'攻擊',hp:'生命',def:'防禦'};
// 41 把武器的內容在 js/systems/weapons.js

// ---------- 存檔 ----------
const growInt=(v,a,b)=>Math.max(a,Math.min(b,Math.floor(Number(v))||a));
let grow=(function(){
  let s=null; try{ s=JSON.parse(localStorage.getItem('w3022.growth')); }catch(e){}
  s=s&&typeof s==='object'?s:{};
  const g={dust:growInt(s.dust,0,1e9),lv:{...s.lv},wp:{...s.wp},eq:{...s.eq},tier:{...s.tier},open:{...s.open},gift:s.gift||''};
  if(g.gift!==GROWTH.giftId){ g.gift=GROWTH.giftId; g.dust+=GROWTH.gift; }
  // 每把武器只有一把：裝備表必須一人一把不重複，壞掉就全部還給原主人
  const held=CHAR_ORDER.map(id=>g.eq[id]||id); if(new Set(held).size!==held.length||held.some(w=>!CHAR_ORDER.includes(w))) g.eq={};
  return g;
})();
function growSave(){ try{ localStorage.setItem('w3022.growth',JSON.stringify(grow)); }catch(e){} }
const lvOf=id=>growInt(grow.lv[id],1,GROWTH.maxLv);
const weaponOf=id=>grow.eq[id]||id;                              // 這個角色裝的武器（預設自己的）
const wpHolder=w=>CHAR_ORDER.find(id=>weaponOf(id)===w);
const wpLv=w=>growInt(grow.wp[w],0,GROWTH.maxWp);              // 武器等級，0＝還沒取得
const wpOf=id=>wpLv(weaponOf(id));
const tierOpen=k=>growInt(grow.open[k],1,GROWTH.maxTier);
const tierOf=k=>GROWTH.win[k]?Math.min(growInt(grow.tier[k],1,GROWTH.maxTier),tierOpen(k)):1;   // 不滅深淵自己會越來越難，不分難度

// ---------- 數值 ----------
// 武器 w 在 lv 級時的加成；own＝原主人裝備（共鳴，多一條）
function wpMods(w,lv,own){
  const W=WEAPONS[w], m={}; if(!lv) return m; const k=.4+.6*(lv-1)/(GROWTH.maxWp-1), add=s=>m[s]=(m[s]||0)+WP_FX[s][1]*k;
  add(W.s); if(own) add(W.r); return m;
}
function growStats(id,lv=lvOf(id),w=weaponOf(id),wl=wpLv(w)){
  const d=CHARS[id], W=WEAPONS[w], t=(lv-1)/(GROWTH.maxLv-1);
  const f=k=>Math.round(d[k]*(1+GROWTH[k]*t)*(1+(W.m===k?GROWTH.wpMain[k]*wl:0)));
  return {hp:f('hp'),atk:f('atk'),def:f('def'),mods:wpMods(w,wl,w===id),grow:1+GROWTH.hp*t};
}

// ---------- 升級 ----------
// 最多升 n 級，星塵不夠就升到買得起的那級；回傳實際升了幾級與花費
function lvPlan(id,n){ let lv=lvOf(id), cost=0, k=0; while(k<n&&lv<GROWTH.maxLv){ const c=GROWTH.lvCost(lv); if(cost+c>grow.dust) break; cost+=c; lv++; k++; } return {k,cost}; }
function lvUp(id,n){ const p=lvPlan(id,n); if(!p.k) return false; grow.dust-=p.cost; grow.lv[id]=lvOf(id)+p.k; growSave(); return true; }
function wpPlan(w,n){ let lv=wpLv(w), cost=0, k=0; while(k<n&&lv<GROWTH.maxWp){ const c=GROWTH.wpCost(lv); if(cost+c>grow.dust) break; cost+=c; lv++; k++; } return {k,cost}; }
function wpUp(w,n=1){ const p=wpPlan(w,n); if(!p.k) return false; grow.dust-=p.cost; grow.wp[w]=wpLv(w)+p.k; growSave(); return true; }
// 換武器：和目前拿著它的人互換，永遠一人一把
function wpEquip(id,w){ const h=wpHolder(w), mine=weaponOf(id); if(h===id) return; grow.eq[h]=mine; grow.eq[id]=w; [h,id].forEach(x=>{ if(grow.eq[x]===x) delete grow.eq[x]; }); growSave(); }
function tierStep(){ const k=stageKey; if(!GROWTH.win[k]) return; grow.tier[k]=tierOf(k)%tierOpen(k)+1; growSave(); }

// ---------- 戰鬥獎勵（每場只發一次） ----------
function growReward(win){
  if(state.rewarded) return; state.rewarded=true;
  const k=stageKey, t=tierOf(k); let n;
  if(isEndless()) n=Math.min(GROWTH.endlessCap,state.score*GROWTH.endlessRate);
  else{ const full=GROWTH.win[k]*(1+GROWTH.tierGain*(t-1)); n=win?full:full*.5*state.wave/WAVES.length; }   // 沒打贏：依清掉的波數給一部分
  const R=STAGES[k].reward&&STAGES[k].reward(win); if(R) n=R.n;   // 征途、迷宮自己算獎勵
  n=Math.round(n)||0; grow.dust+=n; state.reward={n,tier:t,unlock:0,extra:R&&R.extra||''};
  if(win&&GROWTH.win[k]&&t===tierOpen(k)&&t<GROWTH.maxTier){ grow.open[k]=grow.tier[k]=state.reward.unlock=t+1; }
  growSave();
}
const growRewardHtml=()=>{ const r=state.reward; return r?`<div class="reward">獲得星塵 <b>+${r.n.toLocaleString()}</b><span>目前 ${grow.dust.toLocaleString()}</span>${r.unlock?`<em>解鎖難度 ${r.unlock}</em>`:''}</div>${r.extra}`:''; };
growSave();   // 把禮物記下來，重新整理不會再領
