'use strict';
// 蜜塔蘭（1.4冬季限定）
// 流變【巴黎夢遊】（只有流變、沒有塑造，要開晶化；c.shape 0～5）：一 隊友追擊時花 1 層築夢跟一次夢擊（c.miN，每次行動最多 4 次，強化中流變四 6 次）；
// 二 清醒時隊友每追擊兩次（c.miBeat）築夢 +1；三 夢痕（c.miMark）：每次夢擊讓之後的夢擊傷害 +3%，最多 20 層；四 大招強化三回合；五 夢痕上限 40 層、夢擊爆傷 +30%
const miF=(c,n)=>!!c.crystal&&(c.shape||0)>=n, miMax=c=>miF(c,5)?40:20, miLimit=c=>miF(c,4)&&hasBuff(c,'mitaEmp')?6:4;
CHARS.mitalan={ name:'蜜塔蘭', ver:'1.4冬季限定', star:5, elem:'火', gender:'女性', tags:'技能/輸出/追擊', color:'#fb7185',
  hp:1000, atk:120, def:50, cr:.2, cd:.6,
  passives:[
    ['巴黎之夢','開局獲得一層築夢。每當回合結束時消耗築夢追擊一次 攻擊×195%；有額外築夢則多消耗 1 層，倍率提高到 225%。'],
    ['晚安','每消耗一層築夢轉換成一層寫實夢境，每層使技能1雲中之物倍率 +10%（最多 30%）。'] ],
  init:c=>{ c.dream=1; c.real=0; c.sleep=false; c.miN=0; c.miKey=''; c.miBeat=0; c.miMark=0; },
  res:c=>`築夢 ${c.dream}・寫實 ${c.real}/3${c.sleep?'・💤睡夢':''}${hasBuff(c,'mitaEmp')?'・✨強化':''}${miF(c,3)?`・夢痕 ${c.miMark}/${miMax(c)}`:''}`,
  turnStart(c){ if(c.sleep){ c.sleep=false; log(`${c.name} 從睡夢中醒來`); } },
  endTurn(c){
    if(c.sleep){ c.dream+=2; floatText(c,'築夢 +2','info'); }
    mitaParis(c);
    if(hasBuff(c,'mitaEmp')&&c.dream>=1){ mitaConsume(c,1); mitaHit(c,1.55,'共享'); }
  },
  onChase(self,src){ if(src===self) return;
    if(self.sleep){ self.dream+=2; floatText(self,'築夢 +2','info'); }
    else if(miF(self,2)&&++self.miBeat>=2){ self.miBeat=0; self.dream++; floatText(self,'築夢 +1','info'); }
    if(!miF(self,1)||self.dream<1||!E().length) return;
    const k=state.turn+':'+(state.actSeq||0); if(self.miKey!==k){ self.miKey=k; self.miN=0; } if(self.miN>=miLimit(self)) return; self.miN++;
    mitaConsume(self,1); mitaHit(self,2.2,'夢遊'); return wait(80); },
  skills:['miS1','miS2'], ult:'miUlt',
  look:{hair:['#fecdd3','#be123c'],eye:'#be123c',outfit:'#fff1f2',trim:'#e11d48',accent:'#fda4af',
    front:`<path d="M34 35 Q35 18 50 18 Q65 18 66 35Z" fill="#e11d48"/><rect x="33" y="32" width="34" height="5" rx="2.5" fill="#fff"/><circle cx="50" cy="15" r="4.5" fill="#fff"/>
    <circle cx="84" cy="40" r="5" fill="#e0e7ff" opacity=".85"/><circle cx="90" cy="29" r="3" fill="#e0e7ff" opacity=".7"/><circle cx="93" cy="21" r="1.8" fill="#e0e7ff" opacity=".6"/>
    <path d="M76 100 L94 56" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/><path d="M73 92 L83 96" stroke="#e11d48" stroke-width="3"/>`} };

Object.assign(SKILLS,{
  miS1:{ name:'雲中之物', attack:true, desc:c=>`單體 攻擊×175% 物理傷害（消耗所有寫實夢境，每層倍率 +10%），接著消耗一層築夢打出追擊 攻擊×195%；追擊爆擊時築夢 +1。${c?`（築夢 ${c.dream}・寫實 ${c.real}）`:''}`,
    use(c){ const r=c.real; c.real=0; dealDamage(c,T(),(c.crystal?2.2:1.75)*(1+r*(c.crystal?.2:.1)),{label:r?`寫實×${r}`:''});
      const hits=hasBuff(c,'mitaEmp')?2:1;
      for(let i=0;i<hits;i++){ if(c.dream<1||!E().length) break; mitaConsume(c,1); const x=mitaHit(c,c.crystal?2.2:1.95,'雲中之物'); if(x&&x.crit){ c.dream++; floatText(c,'築夢 +1','info'); } } } },
  miS2:{ name:'創意構建溫暖', desc:c=>c&&hasBuff(c,'mitaEmp')?`（強化中）不進入睡夢，立刻獲得${c.crystal?'九':'五'}層築夢。`:`進入睡夢（本回合無法再行動，下回合解除），立刻獲得兩層築夢；睡夢中回合結束、隊友追擊時都會獲得兩層築夢。`,
    use(c){ if(hasBuff(c,'mitaEmp')){ const n=c.crystal?9:5; c.dream+=n; floatText(c,'築夢 +'+n,'info'); }
      else { c.sleep=true; c.dream+=2; floatText(c,'💤 築夢 +2','info'); } } },
  miUlt:{ name:'讓世界與我共享', desc:()=>`進入兩回合強化：技能2 不睡覺直接拿五層築夢；技能1 與回合結束都會多消耗一層築夢再追擊一次。`,
    use(c){ addBuff(c,{key:'mitaEmp',name:'共享',turns:miF(c,4)?3:2,good:true,mods:c.crystal?{critRate:.25,critDmg:.25}:undefined}); } },
});
