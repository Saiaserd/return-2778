'use strict';
// 高斯諾娃（2.2半週年）
// 晶化【黑色伊甸園】（gsX＝開了晶化）：
// 一：傷害類型跟著綁定隊友（c.gsPhys）；相遇每層 6%、兩人溢出爆率轉爆傷；每次追擊全隊該類傷害 +0.5%（c.gsEden，最多 200 次＝100%）；隊友追擊時跟一次
// 二：機緣數值翻倍；大招點跟綁定隊友共用一條 8 點（c.gsPool；隊友的 ult 直接指到她身上），任一人行動 +2，滿了兩人一起放、一起用掉
// 三：追擊倍率 300%，每追擊一次 +4%（c.gsTear，最多 +300%）　四：大招倍率 1200%、搶在綁定隊友的大招前放；綁定隊友的大招穿透 +50%
// 流變【禁果同嚐】（只有流變、沒有塑造，要開晶化；c.shape 0～5）：一 攻擊與爆傷取兩人較高的；二 禁果（c.gsFruit）：存下綁定隊友造成的傷害，追擊或大招時由她打出；
// 三 綁定隊友行動時追擊兩次；四 大招 1800%，之後再追擊三次；五 禁果 25% → 50%
const gsF=(c,n)=>!!c.crystal&&(c.shape||0)>=n;
const gsOpt=(c,o)=>{ const b=c.bond; return gsF(c,1)&&b?{...o,base:Math.max(stat(c,'atk'),stat(b,'atk')),critDmgBonus:Math.max(0,stat(b,'critDmg')-stat(c,'critDmg'))}:o; };
const gsTear=c=>c.crystal?3+Math.min(3,.04*c.gsTear):1.75;
const GS_PHYS=new Set('agnes arthur belle beryl cain clara crow dobalina egret flower haina jasmine jupiter limobai lindsay marin marugu michiko mick mitalan morse moss napo pearl raykon stone tephe wenfu yushuxin coconette fur'.split(' '));
const GS_FOLLOW=30;   // 同一次行動最多跟 30 次，免得和「被追擊就會追擊」的隊友無限連鎖
// 大招點另有算法的隊友（核石、能量、克拉拉的剩餘點數）不共用，兩邊各存各的
const gsShare=b=>!CHARS[b.id].coreUlt&&!CHARS[b.id].energyCard&&!b.energyCard&&b.id!=='clara';
function gsLink(c,b){ if(!gsShare(b)) return; c.gsPool=true; b.gsLink=c; c.ult=Math.min(8,c.ult+b.ult); Object.defineProperty(b,'ult',{configurable:true,enumerable:true,get:()=>c.ult,set:v=>{ c.ult=v; }}); }
const gsType=c=>c.gsPhys?'phys':'magic';   // 其他來源（武器）的傷害類型在 core.js dealDamage 統一轉
const gsPen=src=>{ const g=findAlly('gauss'); return g&&g.crystal&&g.bond===src?.5:0; };
CHARS.gauss={ name:'高斯諾娃', ver:'2.2半週年', star:5, elem:'暗', gender:'女性', tags:'追擊/副輸出/控制', color:'#a78bfa',
  hp:1000, atk:120, def:55, cr:.15, cd:.6,
  passives:[
    ['與你相遇','綁定一名隊友（隊伍裡排第一個不是自己的角色）。綁定隊友每主動施放技能或大招，自動追擊施放一次「愛心～撕碎～」；每次追擊使綁定隊友與自身爆率 +4%（上限 12 層），並獲得一點大招點。'],
    ['不同機緣巧合','依綁定隊友屬性：土／水 追擊變範圍、兩人穿透 +15%；火／木 回合結束額外追擊一次、兩人追擊傷害 +20%；光／暗 追擊再 +1 大招點、兩人大招傷害 +25%。'] ],
  init:c=>{ c.gsStack=0; c.oath=0; c.bond=null; c.gsPhys=false; c.gsEden=0; c.gsTear=0; c.gsFruit=0; c.gsKey=''; c.gsN=0; if(c.crystal){ c.ultCostX=8; c.ultMaxX=8; } },
  battleStart(c){
    c.bond=allies.find(a=>a!==c)||null; if(!c.bond) return;
    const el=c.bond.elem, m=(el==='土'||el==='水')?{pen:.15}:(el==='火'||el==='木')?{chaseDmg:.2}:(el==='光'||el==='暗')?{ultDmg:.25}:null;
    if(c.crystal){ if(m) for(const k in m) m[k]*=2; c.gsPhys=GS_PHYS.has(c.bond.id);
      [c,c.bond].forEach(a=>addBuff(a,{key:'overflow',name:'溢出',turns:9999,good:true,dispellable:false})); gsLink(c,c.bond); }
    if(m) [c,c.bond].forEach(a=>addBuff(a,{key:'gsBond',name:'機緣',turns:999,good:true,dispellable:false,mods:m}));
    log(`💞 ${c.name} 綁定 ${c.bond.name}（${el}系）`);
  },
  res:c=>`綁定 ${c.bond?c.bond.name:'—'}${c.gsPool?`・共用大招點 ${c.ult}/8`:''}・相遇 ${c.gsStack}/12${hasBuff(c,'gsVow')?`・誓言 ${c.oath}/6`:''}${c.crystal?`・${c.gsPhys?'物理':'魔法'}傷害 +${c.gsEden/2}%・撕碎 ${Math.round(gsTear(c)*100)}%`:''}${gsF(c,2)&&c.gsFruit>=1?`・禁果 ${Math.round(c.gsFruit).toLocaleString()}`:''}`,
  onCast(self,user,sk,isUlt,passive){ if(passive||!self.alive) return;
    if(self.crystal&&(user===self.bond||user===self)) addUlt(self,!isUlt&&(user===self||self.gsPool)?1:2);   // 放技能本來就有 1 點，補到 2 點
    if(user===self.bond){ gsChase(self); if(gsF(self,3)) react(()=>{ gsChase(self,'別靠近',true); return wait(60); }); } },
  onChase(self,src){ if(!self.crystal||src===self||!E().length) return;
    const k=state.turn+':'+(state.actSeq||0); if(self.gsKey!==k){ self.gsKey=k; self.gsN=0; } if(self.gsN>=GS_FOLLOW) return; self.gsN++;
    gsChase(self,'',true); return wait(60); },
  beforeUlt(self,user){ if(self.crystal&&user===self.bond&&self.ult>=ultCost(self)) return gsUlt(self); },
  endTurn(c){ const el=c.bond&&c.bond.elem; if((el==='火'||el==='木')&&E().length){ gsChase(c,'回合結束追擊'); if(c.crystal) react(()=>gsChase(c,'回合結束追擊')); } else gsFruitHit(c); },
  skills:['gsS1','gsS2'], ult:'gsUlt',
  look:{hair:['#ddd6fe','#4c1d95'],eye:'#7c3aed',outfit:'#0f0a1f',trim:'#a78bfa',accent:'#f0abfc',
    front:`<path d="M84 84 l-8 -8 a4.5 4.5 0 0 1 8 -5 a4.5 4.5 0 0 1 8 5z" fill="#f472b6" stroke="#831843"/><path d="M84 71 l-2 6 l3 2 l-2 6" stroke="#0f0a1f" stroke-width="1" fill="none"/>`} };

Object.assign(SKILLS,{
  gsS1:{ name:'愛心～撕碎～', attack:true, desc:()=>`單體 攻擊×175% 魔法傷害，賦予一層魅惑；累積三層時被控制一回合。`,
    use(c){ const t=T(); dealDamage(c,t,1.75,gsOpt(c,{type:gsType(c)})); gsCharm(t); } },
  gsS2:{ name:'累積誓言', desc:()=>`自身進入增幅狀態：每追擊一次 +1 層誓言，滿 6 層強化天賦2——土／水 追擊必定爆擊；火／木 追擊傷害 +15%；光／暗 大招後我方全體攻擊 +15%。`,
    use(c){ addBuff(c,{key:'gsVow',name:'誓言',turns:999,good:true,dispellable:false}); } },
  gsUlt:{ name:'黑色的眼神使你恐懼', attack:true, auto:true, desc:()=>`無法主動釋放，大招點滿 4 點自動釋放：全體 攻擊×400% 魔法傷害、必定爆擊；敵人 50% 機率被控制，並 100% 失去兩點大招能量。`,
    use(c){ E().forEach(e=>{ dealDamage(c,e,gsF(c,4)?18:c.crystal?12:4,gsOpt(c,{type:gsType(c),ult:true,forceCrit:true,label:'大招'}));
        if(e.alive){ if(Math.random()<.5){ e.stun=true; floatText(e,'💫控制','info'); } if(e.energy){ e.energy=Math.max(0,e.energy-2); floatText(e,'能量 -2','info'); } } });
      const el=c.bond&&c.bond.elem; if(c.oath>=6&&(el==='光'||el==='暗')) teamBuff({key:'gsAtk',name:'眼神',turns:999,good:true,mods:{atkPct:.15}}); } },
});
