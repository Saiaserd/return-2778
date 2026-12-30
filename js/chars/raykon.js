'use strict';
// 雷可恩（3.9下半）木系 男性・力場／追擊／物理
// 電荷 c.rkCharge（上限 80，塑造一 100）：每回合開始 +5；我方每注入 20 點力場再 +5
// 蓄電 c.rkJar（最多 3，塑造五 4）：雙方行動結束後全部放掉——每層一輪碎鐵（2＋力場階數 下），全部打完後每層一發磁爆，共用同一份電荷
// 磁充力 state.rkForce（最多 25）：首次放磁瓶充能後，每注入 10 點力場 +1，全隊物傷 +4%／層
// 超時代發電 c.rkVolt（最多 60）：每次追擊 +1，全隊技能與大招傷害 +1%／層
const RK_FORCE=25, RK_VOLT=60;
const rkS=(c,n)=>(c.shape||0)>=n, rkMax=c=>rkS(c,1)?100:80, rkJars=c=>rkS(c,5)?4:3, rkFlow=c=>hasBuff(c,'rkCond')?(rkS(c,3)?.5:.3):0;
const rkStore=(c,n)=>{ c.rkCharge=Math.min(rkMax(c),c.rkCharge+n); };
function rkJar(c){ if(c.rkJar>=rkJars(c)){ rkStore(c,10); floatText(c,'電荷 +10','info'); } else { c.rkJar++; floatText(c,`蓄電 ${c.rkJar} 層`,'info'); } }
const rkStack=(key,name,mods)=>aliveAllies().forEach(a=>{ const b=a.buffs.find(x=>x.key===key); if(b) b.mods=mods; else addBuff(a,{key,name,turns:9999,good:true,dispellable:false,mods}); });
// 磁爆通換術：大招、追擊、技能互相享有另外兩類的增益，衰減 50%（塑造五 25%）；本來就吃得到的不重複算
const rkKeep=c=>hasBuff(c,'rkSwap')?(rkS(c,5)?.75:.5):0;
function rkBorrow(c,sort){
  const own={skill:mod(c,'skillDmg'),ult:mod(c,'ultDmg')+teamUltDmg()+dmUltOver(c),chase:mod(c,'chaseDmg')+rkFlow(c)}, d=findAlly('disco');
  let v=0; for(const k in own) if(k!==sort) v+=own[k];
  if(d&&sort==='ult') v+=discoNight(d); if(findAlly('hollow')&&sort!=='skill') v+=.15; return v;
}
CHARS.raykon={ name:'雷可恩', ver:'3.9下半', star:5, elem:'木', gender:'男性', tags:'力場/追擊/物理', color:'#f1be2d',
  hp:1000, atk:122, def:55, cr:.15, cd:.6, passives:[['磁電體質',''],['轉換場','']],
  init:c=>Object.assign(c,{rkCharge:0,rkJar:0,rkFed:0,rkPour:0,rkOpen:false,rkForce:0,rkVolt:0,rkFired:0}),
  res:c=>`${fieldTxt()}・電荷 ${c.rkCharge}/${rkMax(c)}・蓄電 ${c.rkJar}/${rkJars(c)}${c.rkOpen?`・磁充力 ${c.rkForce}/${RK_FORCE}`:''}・超時代發電 ${c.rkVolt}/${RK_VOLT}`,
  battleStart:c=>addField(rkS(c,4)?20:10),
  turnStart:c=>rkStore(c,5),
  onField(c,n){
    c.rkFed+=n; rkStore(c,Math.floor(c.rkFed/20)*5); c.rkFed%=20;
    if(!c.rkOpen) return;
    c.rkPour+=n; c.rkForce=Math.min(RK_FORCE,c.rkForce+Math.floor(c.rkPour/10)); c.rkPour%=10;
    if(c.rkForce) rkStack('rkForce','磁充力',{physDmg:(rkS(c,4)?.05:.04)*c.rkForce});
  },
  onChase(c,src){ if(src!==c||c.rkVolt>=RK_VOLT) return; c.rkVolt++; rkStack('rkVolt','超時代發電',{skillDmg:.01*c.rkVolt,ultDmg:.01*c.rkVolt}); },
  dmgMod(c,t,opt){ const sort=opt.chase?'chase':opt.ult?'ult':c.casting==='skill'&&!opt.extra?'skill':''; if(!sort) return 0; const k=rkKeep(c); return (sort==='chase'?rkFlow(c):0)+(k?k*rkBorrow(c,sort):0); },
  async endTurn(c){
    const jars=c.rkJar; if(!jars||!E().length) return; c.rkJar=0;
    const st=fieldStage(), k=Math.floor(c.rkCharge/10), up=rkS(c,2); c.rkCharge=0; c.rkFired=state.turn;
    if(rkS(c,1)){ c.rkCharge=k*3; c.rkJar=1; floatText(c,'剩磁','info'); }
    const o={chase:true,critRateBonus:st>=2?.2:0,pen:st>=3?.3:0}, cd=()=>rkKeep(c)*mod(c,'ultCd'), step=ms=>new Promise(r=>setTimeout(r,ms*(state.speed||1)));
    const rounds=jars*(2+st), acts=['rk:pluck','rk:sweep','rk:drop']; let shots=0;
    log(`🧲 ${c.name} 釋放 ${jars} 層蓄電：碎鐵 ×${rounds}、磁爆 ×${jars}（電荷 ${k*10}）`); banner(`${c.name}・碎鐵`,CHARS.raykon.color,false);
    for(let j=0;j<rounds&&E().length&&c.alive;j++){
      stagePlay(c,acts[j%3]); await step(110);
      dealDamage(c,T(),up?2+.4*k:1.5+.3*k,{...o,critDmgBonus:cd(),label:'碎鐵'}); shots++; chaseEvent(c); render(); await step(190); await flush();
    }
    const jam=st>=3?.3*Math.min(15,shots):0, m=jam+(up?4.5+1.1*k:3+.8*k);   // 磁場干擾
    for(let j=0;j<jars&&E().length&&c.alive;j++){
      if(!j) banner(`${c.name}・磁爆`,CHARS.raykon.color,false);
      stagePlay(c,'rk:grip'); await step(300);
      (st>=3?E():[T()]).forEach(t=>dealDamage(c,t,m,{...o,critDmgBonus:cd(),label:'磁爆'})); chaseEvent(c); render(); await step(500); await flush();
    }
  },
  roundEnd:c=>addField(rkS(c,4)?10:5),
  skills:['rkS1','rkS2'], ult:'rkUlt',
  look:{hair:['#f1be2d','#414d58'],eye:'#4cdef5',outfit:'#414d58',trim:'#4cdef5',accent:'#ffc86a',short:true,front:''} };

Object.assign(SKILLS,{
  rkS1:{ name:'懸針', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),rkS(c,3)?3.5:2.5,{critDmgBonus:rkKeep(c)*mod(c,'ultCd')}); addBuff(c,{key:'rkCond',name:'導電',turns:3,good:true}); addField(10); } },
  rkS2:{ name:'磁瓶充能', desc:()=>'',
    use(c){ c.rkOpen=true; teamBuff({key:'rkMag',name:'萬磁',turns:3,good:true,mods:{ultDmg:.15,atkPct:.2}}); rkStore(c,rkS(c,3)?25:15); rkJar(c); addField(10); } },
  rkUlt:{ name:'萬鐵歸位', attack:true, desc:()=>'',
    use(c){ dealDamage(c,T(),rkS(c,5)?30:20,{ult:true,label:'大招'}); addBuff(c,{key:'rkSwap',name:'磁爆通換術',turns:3,good:true}); rkStore(c,10); rkJar(c); if(rkS(c,5)) rkJar(c); addField(20); } },
});
