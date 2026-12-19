'use strict';
// 巴德（1.2下半）
// 半人鳥外型：背後一對大翅膀、肩上羽毛、耳羽、插著羽毛筆的學者帽
function bardFeather(rx,ry,tx,ty,w,fill,edge){
  const mx=(rx+tx)/2, my=(ry+ty)/2, dx=tx-rx, dy=ty-ry, L=Math.hypot(dx,dy)||1, nx=-dy/L*w, ny=dx/L*w, f=n=>+n.toFixed(1);
  return `<path d="M${f(rx)} ${f(ry)} Q${f(mx+nx)} ${f(my+ny)} ${f(tx)} ${f(ty)} Q${f(mx-nx)} ${f(my-ny)} ${f(rx)} ${f(ry)}Z" fill="${fill}" stroke="${edge}" stroke-width=".6"/>`
    +`<path d="M${f(rx)} ${f(ry)} L${f(rx+dx*.85)} ${f(ry+dy*.85)}" stroke="${edge}" stroke-width=".45" opacity=".6"/>`;
}
function bardWings(){
  // 翼骨沿曲線從肩膀伸到翼尖，羽毛掛在翼骨上往下外側垂；由長到短三層：飛羽、次級飛羽、覆羽
  const side=s=>{ const X=x=>50+s*(x-50), arm=t=>[(1-t)**2*33+2*t*(1-t)*15+t*t*10,(1-t)**2*74+2*t*(1-t)*46+t*t*13];
    const row=(n,lenK,w,cols,edge)=>{ let o='';
      for(let k=n-1;k>=0;k--){ const t=.04+k/(n-1)*.94, [rx,ry]=arm(t), a=(12+t*26)*Math.PI/180, len=(20+t*8)*lenK;
        o+=bardFeather(X(rx),ry,X(rx-Math.sin(a)*len),ry+Math.cos(a)*len,w,cols[k%cols.length],edge); }
      return o; };
    return row(9,1.25,5.2,['#7a4a20','#8f5c2c'],'#3b2410')
      +row(8,.8,5,['#b07a3c','#c48a48'],'#5c3a17')
      +row(7,.42,4.4,['#e0b56a','#f3d08a'],'#8a5a2b')
      +`<path d="M${X(33)} 74 Q${X(15)} 46 ${X(10)} 13" stroke="#f3d08a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`; };
  return side(1)+side(-1);
}
function bardFront(){
  const tuft=s=>{ const X=x=>50+s*(x-50);
    return `<path d="M${X(36)} 40 Q${X(27)} 33 ${X(22)} 22 Q${X(31)} 29 ${X(37.5)} 35Z" fill="#d6a85c" stroke="#5c3a17" stroke-width=".6"/>`
      +`<path d="M${X(36)} 43 Q${X(29)} 39 ${X(25)} 31 Q${X(32)} 36 ${X(37)} 39.5Z" fill="#f3d08a" stroke="#8a5a2b" stroke-width=".5"/>`
      +`<path d="M${X(38.2)} 51 L${X(40.4)} 52.2 L${X(38.4)} 53.2" stroke="#c9944f" stroke-width=".7" fill="none" stroke-linecap="round"/>`
      ; };
  const hat=`<g transform="rotate(-9 52 22)"><rect x="43" y="9.5" width="17" height="13" rx="1.5" fill="#1c1917" stroke="#000" stroke-width=".5"/>
    <rect x="43" y="18" width="17" height="2.6" fill="#d6a85c"/><ellipse cx="51.5" cy="22.8" rx="13.5" ry="2.6" fill="#1c1917" stroke="#000" stroke-width=".5"/>
    ${bardFeather(58,19,70,2,2.4,'#fde68a','#8a5a2b')}</g>`;
  return tuft(1)+tuft(-1)+hat;
}
CHARS.bard={ name:'巴德', ver:'1.2下半', star:5, elem:'土', gender:'半人男性', tags:'輔助/追擊/驅散/淨化', color:'#d6a85c',
  hp:1050, atk:100, def:60, cr:.1, cd:.5,
  passives:[
    ['致中的想法','我方隊伍每造成一次傷害，能追擊釋放一次技能2檢定測驗並獲得一點大招能量（一回合觸發一次）。'],
    ['反饋結果','只要以任何方式釋放檢定測驗，我方穿透 +20%、爆擊傷害 +20%，持續兩回合。'] ],
  init:c=>{ c.chased=false; c.results=0; },
  res:c=>`成果 ${c.results}/3 | ${c.chased?'已追擊':'追擊待命'}`,
  turnStart(c){ c.chased=false; },
  onDamage(self,src,tgt){
    if(tgt&&!tgt.isAlly&&tgt.trials>0){ self.results=Math.min(3,self.results+1); tgt.trials--; }
    if(self.chased||!E().length||!self.alive) return;
    self.chased=true; addUlt(self,1); log(`📝 ${self.name}【致中的想法】追擊 檢定測驗`); anim(self,'lunge'); banner('巴德・追擊 檢定測驗',CHARS.bard.color);
    bardTest(self,true);
  },
  dmgMod(c){ return c.results*.1; },
  skills:['bdS1','bdS2'], ult:'bdUlt',
  look:{hair:['#f3d08a','#8a5a2b'],eye:'#d97706',outfit:'#4a3018',trim:'#d6a85c',accent:'#fde68a',back:bardWings(),front:bardFront()} };

Object.assign(SKILLS,{
  bdS1:{ name:'命題者', attack:true, desc:()=>`單體 攻擊×180% 魔法傷害，獲得兩點大招能量，並使敵方獲得三層「考驗」。我方攻擊帶考驗的敵人時巴德獲得一層「成果」（每層 +10% 傷害，最多三層）。`,
    use(c){ const t=T(); dealDamage(c,t,1.8,{type:'magic'}); addUlt(c,2); if(t.alive) t.trials=(t.trials||0)+3; } },
  bdS2:{ name:'檢定測驗', attack:true, desc:()=>`對兩名敵人 攻擊×165% 魔法傷害，並驅散其所有增益。（天賦：我方穿透 +20%、爆擊傷害 +20%，持續兩回合）`,
    use(c){ bardTest(c,false); } },
  bdUlt:{ name:'靈感如潮水襲來', attack:true, desc:()=>`單體 攻擊×500% 魔法傷害，淨化我方全體減益，我方技能傷害穿透 +10%，持續三回合。`,
    use(c){ dealDamage(c,T(),5,{type:'magic',ult:true,label:'大招'}); purify(); teamBuff({key:'bardUltPen',name:'灵感穿透',turns:3,good:true,mods:{pen:.1}}); } },
});
