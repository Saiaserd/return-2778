'use strict';
// ====================== 每日任務與成就 ======================
// track(事件,次數) 累計；存在 localStorage『apwar.quest』。事件：win 勝場、ult 大招、kill 擊倒、floor 迷宮層數、clear 迷宮通關、login 登入天數
const DAILY=[['login',1,1500,'今天來報到'],['win',2,2500,'贏得 2 場戰鬥'],['ult',10,2000,'施放 10 次大招'],['kill',20,2000,'擊倒 20 個敵人'],['floor',3,3000,'攻略迷宮 3 層']];
const FEATS=[['login',7,10000,'累積登入 7 天'],['win',10,5000,'累積 10 勝'],['win',50,20000,'累積 50 勝'],['win',200,60000,'累積 200 勝'],['ult',100,8000,'施放 100 次大招'],['ult',1000,50000,'施放 1,000 次大招'],
  ['kill',100,6000,'擊倒 100 個敵人'],['kill',1000,40000,'擊倒 1,000 個敵人'],['floor',30,15000,'攻略迷宮 30 層'],['clear',1,20000,'星軌迷宮通關'],['star',18,10000,'征途 18 顆星'],['star',45,30000,'征途 45 顆星'],['star',72,80000,'征途 72 顆星（全滿）']];
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };
let quest=(()=>{ let q=null; try{ q=JSON.parse(localStorage.getItem('apwar.quest')); }catch(e){} q=q&&typeof q==='object'?q:{}; return {day:q.day||'',now:{...q.now},all:{...q.all},got:{...q.got},feat:{...q.feat}}; })();
function questSave(){ try{ localStorage.setItem('apwar.quest',JSON.stringify(quest)); }catch(e){} }
function questDay(){ if(quest.day===today()) return; quest.day=today(); quest.now={}; quest.got={}; track('login',1); }
function track(k,n){ if(quest.day!==today()&&k!=='login') questDay(); quest.now[k]=(quest.now[k]||0)+n; quest.all[k]=(quest.all[k]||0)+n; questSave(); }
const questVal=(feat,k)=>k==='star'?campTotal():(feat?quest.all:quest.now)[k]||0;
const questReady=feat=>(feat?FEATS:DAILY).filter(([k,n],i)=>questVal(feat,k)>=n&&!(feat?quest.feat:quest.got)[k+n]).length;
function questClaim(feat,i){ const q=(feat?FEATS:DAILY)[i], box=feat?quest.feat:quest.got; if(!q||box[q[0]+q[1]]||questVal(feat,q[0])<q[1]) return 0;
  box[q[0]+q[1]]=1; grow.dust+=q[2]; growSave(); questSave(); return q[2]; }
questDay();
