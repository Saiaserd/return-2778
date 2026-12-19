'use strict';
// 梅蘭妮（2.6下半）
CHARS.melanie={ name:'梅蘭妮', ver:'2.6下半', star:5, elem:'光', gender:'女性', tags:'餘暉/輸出', color:'#fde68a',
  hp:1000, atk:125, def:55, cr:.15, cd:.6,
  passives:[
    ['新光燦爛','每回合開始注入一點餘暉。餘暉累計打出 5／10／15 下後，下一回合自身攻擊 +10／15／25%。<br>餘暉：我方共用的獨立輸出，上限 10 點；我方回合結束時每一點打一次 全隊平均攻擊×95%（隨機目標，不觸發任何追擊）。'],
    ['正反兩面','每回合開始為我方注入 10 點「餘光」，隨機分給隊友；隊友該回合行動時，把自己的餘光轉成餘暉。餘光只持續一回合。'] ],
  init:c=>{ c.glowShots=0; },
  res:c=>`餘暉 ${state.glow}/${glowCap()}・累計 ${c.glowShots} 下${hasBuff(c,'redeem')?'・救贖':''}${hasBuff(c,'shine')?'・照耀':''}`,
  turnStart(c){
    addGlow(1,c);
    const s=c.glowShots, b=s>=15?.25:s>=10?.15:s>=5?.1:0;
    if(b) addBuff(c,{key:'newLight',name:'新光',turns:1,good:true,mods:{atkPct:b}});
    const total=10+(hasBuff(c,'redeem')?2:0), live=aliveAllies();
    if(hasBuff(c,'shine')) c.afterlight=total; else for(let i=0;i<total;i++) pick(live).afterlight++;
    log(`🌗 ${c.name}【正反兩面】注入 ${total} 點餘光：${live.map(a=>a.name+a.afterlight).join('、')}`);
  },
  skills:['meS1','meS2'], ult:'meUlt',
  look:{hair:['#fffbeb','#d97706'],eye:'#b45309',outfit:'#fefce8',trim:'#f59e0b',accent:'#fde68a',
    front:`<circle cx="84" cy="34" r="8" fill="#fde68a" opacity=".85"/><path d="M84 20 v-6 M84 48 v6 M70 34 h-6 M98 34 h6 M74 24 l-4 -4 M94 44 l4 4 M94 24 l4 -4 M74 44 l-4 4" stroke="#fbbf24" stroke-width="1.3"/>`} };

Object.assign(SKILLS,{
  meS1:{ name:'審裁', desc:()=>`自身攻擊 +15%、爆傷 +25%（不疊加），獲得一回合「目標」：本回合餘暉改以梅蘭妮的攻擊力計算；立即注入兩點餘暉。`,
    use(c){ addBuff(c,{key:'judge',name:'審裁',turns:999,good:true,mods:{atkPct:.15,critDmg:.25}}); addBuff(c,{key:'aim',name:'目標',turns:1,good:true}); addGlow(2,c); } },
  meS2:{ name:'救贖', desc:()=>`持續兩回合：餘暉鎖定目前的目標、餘暉上限翻倍（10→20）、每發射一次倍率 +2%，天賦2 的餘光每回合 +2。`,
    use(c){ addBuff(c,{key:'redeem',name:'救贖',turns:2,good:true}); state.glowLock=T(); floatText(T(),'餘暉鎖定','info'); } },
  meUlt:{ name:'照耀大地', desc:()=>`持續兩回合：天賦2 的餘光全部分給自己；每次發射完餘暉，保留 15% 的數量到下一次。`,
    use(c){ addBuff(c,{key:'shine',name:'照耀',turns:2,good:true}); aliveAllies().forEach(a=>{ if(a!==c&&a.afterlight){ c.afterlight=(c.afterlight||0)+a.afterlight; a.afterlight=0; } }); } },
});
