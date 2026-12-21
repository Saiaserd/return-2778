'use strict';
// 米克（2.6上半）
CHARS.mick={ name:'米克', ver:'2.6上半', star:5, elem:'火', gender:'—', tags:'燒血/副C', color:'#ef4444',
  hp:1100, atk:110, def:60, cr:.15, cd:.55,
  passives:[
    ['暗色',`入場生命上限 +20%。我方全體累積損失血量達 ${10000*HPK}／${30000*HPK}／${50000*HPK} 時，我方爆率 +35／45／55%，溢出的爆率轉爆傷。（設計稿為 10000／30000／50000，依本作血量換算）`],
    ['償還',`每回合我方失去血量累積到 ${5000*HPK} 時，全隊各獲得一顆償還子彈：該角色攻擊時消耗，額外造成 米克生命值×18% 物理傷害，並使我方全體失去 10% 生命、爆率 +30%（兩回合）。`] ],
  init:c=>{ c.maxHp=Math.round(c.maxHp*1.2); c.hp=c.maxHp; c.repayGiven=false; c.afStack=0; },
  res:c=>`全隊累積失血 ${Math.round(state.lostTotal||0)}・本回合 ${Math.round(state.lostTurn||0)}/${5000*HPK}${mickLv()?`・暗色 ${mickLv()}階`:''}`,
  turnStart(c){
    c.repayGiven=false;
    if(hasBuff(c,'antiF')){ c.afStack++; c.hpPct=.1*c.afStack; recalcHp(c); heal(c,c,c.maxHp*.1); }
    else if(c.afStack){ c.afStack=0; c.hpPct=0; recalcHp(c); }
  },
  onTeamHpLoss(self){
    if(self.repayGiven||(state.lostTurn||0)<5000*HPK) return;
    self.repayGiven=true; aliveAllies().forEach(a=>a.repay=1); log(`💸 ${self.name}【償還】全隊獲得償還子彈`);
  },
  endTurn(c){
    if(!hasBuff(c,'antiF')||!E().length) return;
    log(`🩸 ${c.name}【反脆弱】回合結束追擊`); anim(c,'lunge'); banner('米克・追擊 反脆弱',CHARS.mick.color);
    burnHp(c,.1); dealDamage(c,T(),.22,{base:c.maxHp,chase:true,label:'反脆弱'}); chaseEvent(c);
  },
  skills:['mkS1','mkS2'], ult:'mkUlt',
  look:{hair:['#fca5a5','#450a0a'],eye:'#fbbf24',outfit:'#1c1917',trim:'#ef4444',accent:'#fbbf24',short:true,
    front:`<path d="M78 70 h16 l-2 6 h-12z" fill="#57534e"/><path d="M80 76 v14 M92 76 v14" stroke="#57534e" stroke-width="2"/><path d="M84 62 q2 -6 4 0 q-2 4 -4 0z" fill="#dc2626"/>`} };

Object.assign(SKILLS,{
  mkS1:{ name:'反脆弱', desc:()=>`進入三回合預備：每回合結束扣除米克 10% 生命並追擊 米克生命值×22% 物理傷害；期間每回合開始恢復米克 10% 最大生命，最大生命 +10%（可疊加）。`,
    use(c){ addBuff(c,{key:'antiF',name:'反脆弱',turns:3,good:true}); } },
  mkS2:{ name:'注入', attack:true, desc:()=>`單體 米克生命值×18% 物理傷害，我方全體各獲得兩顆穿甲子彈：攻擊時消耗一顆，穿透 +32%。`,
    use(c){ dealDamage(c,T(),.18,{base:c.maxHp}); aliveAllies().forEach(a=>a.apb=2); log('全隊獲得兩顆穿甲子彈'); } },
  mkUlt:{ name:'致命者', attack:true, desc:()=>`單體 米克最大生命值×30% 物理傷害；我方累積損失血量超過 ${10000*HPK}／${30000*HPK}／${50000*HPK} 時倍率額外 +2／5／10%。`,
    use(c){ dealDamage(c,T(),.30+[0,.02,.05,.10][mickLv()],{base:c.maxHp,ult:true,label:'大招'}); } },
});
