'use strict';
// 瑪麗（1.3下半）
CHARS.mary={ name:'瑪麗', ver:'1.3下半', star:5, elem:'光', gender:'女性', tags:'輔助/追擊/輸出', color:'#fde047',
  hp:980, atk:105, def:55, cr:.1, cd:.5,
  passives:[
    ['解密技巧','擁有 5 格靈光。隊友主動攻擊時 +1 格，滿 5 格自動釋放解密技巧：全體 攻擊×215% 魔法追擊傷害，之後我方追擊傷害 +25% 一回合。'],
    ['答案！','我方每追擊一次為瑪麗充能一格靈光，並且當回合我方攻擊 +20%（持續一回合）。'] ],
  init:c=>{ c.light=0; },
  res:c=>`靈光 ${'◆'.repeat(c.light)}${'◇'.repeat(5-c.light)}`,
  onCast(self,user,sk,isUlt,passive){ if(user!==self&&sk.attack&&!passive) maryLight(self,false); },
  onChase(self){ maryLight(self,true); },
  skills:['mrS1','mrS2'], ult:'mrUlt',
  look:{hair:['#fef9c3','#ca8a04'],eye:'#1d4ed8',outfit:'#eff6ff',trim:'#2563eb',accent:'#facc15',
    front:`<circle cx="44" cy="48.5" r="4.2" fill="none" stroke="#1e3a8a" stroke-width=".9"/><circle cx="56" cy="48.5" r="4.2" fill="none" stroke="#1e3a8a" stroke-width=".9"/><path d="M48.2 48.5 L51.8 48.5" stroke="#1e3a8a" stroke-width=".9"/>
    <text x="76" y="82" font-size="18" fill="#facc15" font-family="serif">∑</text><text x="10" y="66" font-size="13" fill="#93c5fd" font-family="serif">π</text>`} };

Object.assign(SKILLS,{
  mrS1:{ name:'公式推導', desc:()=>`我方全體爆率 +20%、爆傷 +20%，持續兩回合。`,
    use(c){ teamBuff({key:'formula',name:'公式',turns:2,good:true,mods:{critRate:.2,critDmg:.2}}); } },
  mrS2:{ name:'強硬數學派', attack:true, desc:()=>`對兩名敵人 攻擊×130% 魔法傷害，我方全體追擊傷害 +15%，持續三回合。`,
    use(c){ twoTargets().forEach(t=>dealDamage(c,t,1.3,{type:'magic'})); teamBuff({key:'mathPush',name:'數學',turns:3,good:true,mods:{chaseDmg:.15}}); } },
  mrUlt:{ name:'當解答飛往宇宙之難題', desc:()=>`全隊爆傷 +35%、防禦 +50%，持續兩回合。`,
    use(c){ teamBuff({key:'cosmos',name:'解答',turns:2,good:true,mods:{critDmg:.35,defPct:.5}}); } },
});
