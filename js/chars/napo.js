'use strict';
// 納波波（1.9下半）
CHARS.napo={ name:'納波波', ver:'1.9下半', star:5, elem:'土', gender:'女性', tags:'反傷/生存/輔助', color:'#d6a77a',
  hp:1250, atk:100, def:85, cr:.1, cd:.5,
  passives:[
    ['選擇性','隊伍中有土／水隊友時，入場獲得一點大招能量。'],
    ['振奮','我方防禦 +30%；處在反傷狀態下再獲得 20% 免傷。納波波被攻擊時自動施放一次波波鴿。'] ],
  battleStart(c){ if(allies.some(a=>a!==c&&isEW(a))){ addUlt(c,1); log(`${c.name}【選擇性】有土／水隊友，大招點 +1`); } },
  onAttacked(self,victim){ if(victim===self&&self.alive) napoReflect(self,true); },
  res:c=>`反傷 45%${hasBuff(c,'napoReflect')?'・啟動中':''}`,
  skills:['nbS1','nbS2'], ult:'nbUlt',
  look:{hair:['#e7e5e4','#57534e'],eye:'#78350f',outfit:'#d6d3d1',trim:'#78716c',accent:'#fbbf24',
    front:`<ellipse cx="84" cy="80" rx="8" ry="6" fill="#e5e7eb" stroke="#6b7280"/><circle cx="90" cy="74" r="4" fill="#e5e7eb" stroke="#6b7280"/><path d="M93 74 l3 1 l-3 1z" fill="#f59e0b"/><circle cx="91" cy="73" r=".8"/>`} };

Object.assign(SKILLS,{
  nbS1:{ name:'波波“鴿”', ultGain:1, desc:()=>`我方全體獲得兩回合反傷：反彈 45% 受到的傷害；土／水隊友防禦再 +25%。主動施放額外獲得一點大招能量。`,
    use(c){ napoReflect(c,false); addUlt(c,1); } },
  nbS2:{ name:'轟炸“雞”', attack:true, desc:()=>`群體 攻擊×200% 物理傷害，敵方造成的傷害 -25%，持續兩回合。`,
    use(c){ E().forEach(e=>{ dealDamage(c,e,2.0); addBuff(e,{key:'napoWeak',name:'轟炸',turns:2,good:false,mods:{dmgPct:-.25}}); }); } },
  nbUlt:{ name:'秘笈遊戲技巧', desc:()=>`全體恢復 攻擊×350% 生命，獲得兩層「秘笈」：傷害 +35%，攻擊後 -1 層；土／水隊友使用時再 +20% 穿透。`,
    use(c){ aliveAllies().forEach(a=>{ heal(c,a,stat(c,'atk')*3.5); a.secret=2; }); } },
});
