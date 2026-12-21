'use strict';
// 烏鴉（1.4常駐）＋ 2.8 晶化「如雷轟鳴」
const crowMax=c=>c.crystal?16:10;
const crowLight=(c,n)=>{ c.light=Math.min(crowMax(c),c.light+n); };
// 晶化三：我方攻擊力加成，力場一／二／三階時 10／15／20%
const crowAtkAura=()=>{ const c=allies.find(a=>a.id==='crow'&&a.crystal&&a.alive); return c?[.05,.10,.15,.20][fieldStage()]:0; };

function crowBolt(c){
  if(c.light<1||!E().length) return false;
  c.light--;
  const marked=E().filter(e=>hasBuff(e,'crowMark')); const t=marked.length?marked[0]:pick(E());
  const opt={extra:true,label:'閃電'};
  if(c.crystal){
    opt.pen=[0,.12,.24,.36][fieldStage()];                       // 晶化四：力場 1／2／3 階穿透
    opt.dmgBonus=(c.boltDmg||0);                                   // 晶化四：雷電傷害（最多 50%）
    if(c.thunderOn){ opt.dmgBonus+=mod(c,'ultDmg')+teamUltDmg()+(findAlly('hollow')?.15:0); }  // 雷電吃技能／大招威力
  }
  const r=dealDamage(c,t,.6,opt);
  if(t.alive&&(t.load||0)<40){ t.load=(t.load||0)+1; if(c.crystal) crowLoad(c); }
  if(c.crystal&&hasBuff(t,'crowMark')) addField(1);                // 晶化三：閃電打中標記敵人注入一點力場
  if(c.crystal&&c.thunderOn&&r.dmg){ c.boltDmg=Math.min(.5,(c.boltDmg||0)+.05); }
  return true;
}
// 晶化二：每次成功降低敵人防禦，我方力場上限 +1（最多 +12）、我方大招傷害 +3%（最多 36%）
function crowLoad(c){
  if((state.fieldCapBonus||0)<12){ state.fieldCapBonus=(state.fieldCapBonus||0)+1; }
  state.crowUlt=Math.min(.36,(state.crowUlt||0)+.03);
}
// 晶化：每回合結束消耗的靈光（=閃電數），力場二／三階時變成 2／3 格
const crowTick=c=>c.crystal?Math.max(1,fieldStage()>=2?fieldStage():1):1;

CHARS.crow={ name:'烏鴉', ver:'1.4常駐', star:4, elem:'暗', gender:'男性', tags:'副輸出/輔助/削弱', color:'#818cf8',
  hp:1000, atk:100, def:55, cr:.1, cd:.5,
  passives:[
    ['驚動聲','擁有 10 格靈光，我方每造成一次物理傷害 +1 格。每回合結束消耗 1 格打出一道閃電：單體 攻擊×60% 物理附加傷害（優先打標記目標）。'],
    ['轉換敏感','烏鴉每造成一次附加傷害，敵人疊加一層負荷：物理防禦 -0.75%，最多 40 層，永久且不可驅散。'] ],
  init:c=>{ c.light=0; c.ultTurns=0; c.boltDmg=0; c.thunderOn=false; },
  res:c=>`靈光 ${c.light}/${crowMax(c)}${c.ultTurns?`・${c.crystal?'預備雷電':'鳴閃'} ${c.ultTurns}`:''}${c.crystal?`・力場上限 ${fieldCap()}・雷電 +${pct(c.boltDmg||0)}`:''}`,
  onDamage(self,src,tgt,info){ if(info.type==='phys'&&!info.extra) crowLight(self,1); },
  onField(self){ if(hasBuff(self,'crowCharge')) crowLight(self,1); },   // 晶化 技能2：我方注入一次力場 +1 格靈光
  endTurn(c){ const n=crowTick(c); for(let i=0;i<n;i++) if(!crowBolt(c)) break; },
  turnStart(c){
    if(c.ultTurns<=0) return;
    c.ultTurns--;
    if(c.crystal){                                                  // 晶化四：不再獲得靈光，改為預備雷電並消耗靈光
      const n=Math.min(4,c.light);
      if(n){ log(`⚡ ${c.name}【預備雷電】消耗 ${n} 格靈光放出閃電`); c.thunderOn=true; for(let i=0;i<n;i++) crowBolt(c); c.thunderOn=false; }
      return;
    }
    crowLight(c,1);
    if(c.ultTurns===0){ const n=Math.min(4,c.light); log(`⚡ ${c.name}【一聲鳴閃】結束，釋放 ${n} 道閃電`); for(let i=0;i<n;i++) crowBolt(c); }
  },
  skills:['crS1','crS2'], ult:'crUlt',
  look:{hair:['#4b5563','#030712'],eye:'#facc15',outfit:'#0f172a',trim:'#6366f1',accent:'#facc15',short:true,
    front:`<path d="M60 70 Q70 58 79 63 L86 61 L80 67 Q77 75 65 75Z" fill="#111827" stroke="#4b5563" stroke-width=".5"/><circle cx="76" cy="64.5" r="1.1" fill="#facc15"/>
    <path d="M12 50 L20 64 L15 64 L23 80" stroke="#facc15" stroke-width="1.8" fill="none"/>`} };

Object.assign(SKILLS,{
  crS1:{ name:'轟鳴', attack:true, desc:c=>`單體 攻擊×175% 物理傷害，獲得一格靈光，並給敵人添加優先標記（閃電優先攻擊）。${c&&c.crystal?'【晶化】再獲得兩格靈光；閃電打中標記敵人時為我方注入一點力場。':''}`,
    use(c){ const t=T(); dealDamage(c,t,1.75); crowLight(c,c.crystal?3:1);
      E().forEach(e=>e.buffs=e.buffs.filter(b=>b.key!=='crowMark')); addBuff(t,{key:'crowMark',name:'鴉標',turns:99,good:false,dispellable:false}); } },
  crS2:{ name:'超載', desc:c=>c&&c.crystal?'【晶化改寫】自身注入六格靈光，並在兩回合內：我方每注入一次力場點數，獲得一格靈光。'
      :`自身獲得兩格靈光，我方全體物理傷害 +15%（未寫回合數＝整場永久，不疊加）。`,
    use(c){
      if(c.crystal){ crowLight(c,6); addBuff(c,{key:'crowCharge',name:'蓄雷',turns:2,good:true}); return; }
      crowLight(c,2); if(!state.teamPhys){ state.teamPhys=.15; log('全隊物理傷害 +15%（永久）'); } } },
  crUlt:{ name:'一聲鳴閃', desc:c=>c&&c.crystal?'【晶化】進入三回合預備雷電：每回合開始不獲得靈光，改為消耗最多 4 格靈光放出閃電；期間每道閃電讓自身雷電傷害永久 +5%（最多 50%），且閃電吃得到技能／大招威力。'
      :`進入三回合強化：每回合獲得一格靈光，結束時消耗 1～4 格靈光打出對應次數的閃電。`,
    use(c){ c.ultTurns=3; floatText(c,c.crystal?'預備雷電':'鳴閃','info'); } },
});
