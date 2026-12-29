'use strict';
// ====================== 專屬武器：誰都能裝，每把有自己的觸發機制 ======================
// WEAPONS[id]（id＝原主人）：
//   n 名稱　m 主屬性　s 加成　r 共鳴加成（只有原主人裝備時才有）　fx 機制名稱　t(p) 說明
//   觸發時機（c＝裝備者，p＝機制強度，q＝本場累計，後面是事件內容）：
//   start 進場／turn 回合開始／end 回合結束／cast 自己施放(sk,isUlt)／acast 任一隊友施放(src,sk,isUlt)／hit 自己造成傷害(tgt,info)／ahit 任一隊友造成傷害(src,tgt,info)
//   chase 任一隊友追擊／hurt 自己被攻擊(foe,dmg)／ahurt 任一隊友被攻擊(victim,foe)／lost 自己失去生命／debuff 敵人獲得負面狀態(e)
//   dyn(c,p,q) 隨狀態變動的加成　vs(c,p,tgt) 對特定敵人的增傷
// 武器造成的傷害都標成「附加」，hit／ahit 不會再吃到，不會無限連鎖。
const wpPct=x=>+(x*100).toFixed(1)+'%', wpInt=x=>Math.max(1,Math.round(x));
// 每回合最多 n 次
const wpLim=(c,k,n=1)=>{ c.wt=c.wt||{}; if((c.wt[k]||0)>=n) return false; c.wt[k]=(c.wt[k]||0)+1; return true; };
const wpSay=(c,txt)=>{ const W=WEAPONS[c.weapon]; floatText(c,W.fx,'info'); log(`⚔ ${c.name}【${W.n}・${W.fx}】${txt||''}`); };
const wpHit=(c,t,m,o={})=>{ if(c.alive&&t&&t.alive) return dealDamage(c,t,m,{extra:true,label:WEAPONS[c.weapon].fx,...o}); };
const wpAll=(c,m,o)=>E().forEach(e=>wpHit(c,e,m,o));
// 疊加型的增益：數值直接改寫，不會被當成重複的 buff 忽略
const wpStack=(u,key,name,turns,mods)=>{ const b=u.buffs.find(x=>x.key===key); if(b){ b.mods=mods; b.turns=Math.max(b.turns,turns); } else addBuff(u,{key,name,turns,good:true,mods}); };
const wpDebuffs=e=>debuffKinds(e);

const WEAPONS={
  marugu:{n:'落花長槍',m:'atk',s:'skillDmg',r:'critDmg',fx:'滿膛',t:p=>`每回合第一次施放攻擊技能或大招後，補上一槍：攻擊×${wpPct(.9*p)}，並驅散目標 1 個增益。`,
    cast(c,p,q,sk){ const t=T(); if(!t||!sk.attack||!wpLim(c,'a')) return; wpSay(c,'補上一槍'); dispel(t,1); wpHit(c,t,.9*p); }},
  wenfu:{n:'血紅酒杯',m:'hp',s:'ultDmg',r:'dmgPct',fx:'飲血',t:p=>`自己每失去一次生命（被打或燒血），傷害 +${wpPct(.03*p)}，最多 10 層，整場有效。`,
    lost(c,p,q){ if((q.n||0)<10){ q.n=(q.n||0)+1; if(q.n%5===0) wpSay(c,`${q.n} 層`); } }, dyn:(c,p,q)=>({dmgPct:(q.n||0)*.03*p})},
  baimo:{n:'象牙塔模型',m:'hp',s:'healPct',r:'critRate',fx:'塔影',t:p=>`每回合第一次有隊友被攻擊時，全隊回復 裝備者生命×${wpPct(.07*p)}。`,
    ahurt(c,p){ if(!wpLim(c,'a')) return; wpSay(c,'全隊回復'); aliveAllies().forEach(a=>heal(c,a,c.maxHp*.07*p)); }},
  mors:{n:'技術記憶匣',m:'atk',s:'ultDmg',r:'critRate',fx:'活用',t:p=>`自己每放一次大招，全隊大招傷害 +${wpPct(.05*p)}，最多 5 層，整場有效。`,
    cast(c,p,q,sk,ult){ if(!ult||(q.n||0)>=5) return; q.n=(q.n||0)+1; wpSay(c,`全隊大招傷害 ${q.n} 層`); aliveAllies().forEach(a=>wpStack(a,'wpMors','活用',9999,{ultDmg:q.n*.05*p})); }},
  ussi:{n:'未完的手稿',m:'atk',s:'ultDmg',r:'critDmg',fx:'續寫',t:p=>`放完大招後返還 1 點大招點，並對目標追加 攻擊×${wpPct(p)} 魔法傷害。每回合一次。`,
    cast(c,p,q,sk,ult){ if(!ult||!wpLim(c,'a')) return; wpSay(c,'返還 1 點大招點'); addUlt(c,1); wpHit(c,T(),p,{type:'magic'}); }},
  bard:{n:'命題羽筆',m:'atk',s:'chaseDmg',r:'critRate',fx:'出題',t:p=>`自己每回合第一次造成傷害時，驅散目標 1 個增益，並讓牠防禦 -${wpPct(.18*p)}，持續兩回合。`,
    hit(c,p,q,t){ if(!t.alive||!wpLim(c,'a')) return; wpSay(c,`${t.name} 防禦下降`); dispel(t,1); addBuff(t,{key:'wpBard',name:'考倒',turns:2,good:false,mods:{defPct:-.18*p}}); }},
  morse:{n:'連發左輪',m:'atk',s:'critRate',r:'critDmg',fx:'補槍',t:p=>`任一隊友追擊後，自己跟著補一槍：攻擊×${wpPct(.4*p)}。每回合最多 3 次。`,
    chase(c,p){ if(!wpLim(c,'a',3)) return; wpSay(c); wpHit(c,T(),.4*p); }},
  mary:{n:'解密法典',m:'atk',s:'chaseDmg',r:'critDmg',fx:'破譯',t:p=>`我方每施放 4 次攻擊技能或大招，對敵方全體造成 攻擊×${wpPct(.9*p)} 魔法傷害。`,
    acast(c,p,q,src,sk){ if(!sk.attack) return; q.n=(q.n||0)+1; if(q.n<4) return; q.n=0; wpSay(c,'全體魔法傷害'); wpAll(c,.9*p,{type:'magic'}); }},
  mitalan:{n:'築夢捕網',m:'atk',s:'chaseDmg',r:'skillDmg',fx:'入夢',t:p=>`這回合自己施放過 2 次技能的話，回合結束時追擊一次：攻擊×${wpPct(1.4*p)}。`,
    end(c,p){ if(((c.wt||{}).casts||0)<2||!T()) return; wpSay(c,'追擊'); dealDamage(c,T(),1.4*p,{chase:true,label:'入夢'}); chaseEvent(c); }},
  crow:{n:'驚雷音叉',m:'atk',s:'pen',r:'dmgPct',fx:'落雷',t:p=>`我方每造成 5 次傷害，落下一道雷：攻擊×${wpPct(.65*p)}，並讓目標疊 2 層負荷（每層物理防禦 -0.75%，最多 40 層）。`,
    ahit(c,p,q){ q.n=(q.n||0)+1; if(q.n<5) return; q.n=0; const t=T(); if(!t) return; wpSay(c); t.load=Math.min(40,(t.load||0)+2); wpHit(c,t,.65*p); }},
  marin:{n:'反射雨傘',m:'atk',s:'counterDmg',r:'ultDmg',fx:'回彈',t:p=>`自己被攻擊時反擊攻擊者：攻擊×${wpPct(.8*p)}。每回合最多 2 次。`,
    hurt(c,p,q,foe){ if(!foe.alive||!wpLim(c,'a',2)) return; wpSay(c,'反擊'); wpHit(c,foe,.8*p,{extra:false,counter:true,wp:true}); }},
  lody:{n:'第二刀鋒',m:'atk',s:'counterDmg',r:'critDmg',fx:'蓄勢',t:p=>`自己每被攻擊一次，攻擊與防禦 +${wpPct(.025*p)}，最多 12 層，整場有效。`,
    hurt(c,p,q){ if((q.n||0)<12){ q.n=(q.n||0)+1; if(q.n%4===0) wpSay(c,`${q.n} 層`); } }, dyn:(c,p,q)=>({atkPct:(q.n||0)*.025*p,defPct:(q.n||0)*.025*p})},
  berlina:{n:'三稜鏡',m:'hp',s:'healPct',r:'dr',fx:'折射',t:p=>`隊友被攻擊後生命低於 50% 時，給他 裝備者生命×${wpPct(.16*p)} 的護盾。每回合最多 2 次。`,
    ahurt(c,p,q,v){ if(!v.alive||v.hp>=v.maxHp*.5||!wpLim(c,'a',2)) return; wpSay(c,`保護 ${v.name}`); giveShield(v,c.maxHp*.16*p); }},
  karl:{n:'老樹枝杖',m:'atk',s:'critRate',r:'dmgPct',fx:'紮根',t:p=>`每回合開始在目標身上種下一層根：受到的傷害 +${wpPct(.03*p)}，最多 5 層，整場有效。`,
    turn(c,p){ const t=T(); if(!t) return; t.wpRoot=Math.min(5,(t.wpRoot||0)+1); const b=t.buffs.find(x=>x.key==='wpKarl'); wpSay(c,`${t.name} ${t.wpRoot} 層`);
      if(b) b.mods={dmgTaken:Math.max(b.mods.dmgTaken,t.wpRoot*.03*p)}; else addBuff(t,{key:'wpKarl',name:'紮根',turns:9999,good:false,mods:{dmgTaken:t.wpRoot*.03*p}}); }},
  tephe:{n:'焰刀',m:'atk',s:'dotDmg',r:'skillDmg',fx:'點燃',t:p=>`自己造成傷害時給目標 ${wpInt(2*p)} 層燃燒（每回合最多 3 次）；對燃燒中的敵人傷害 +${wpPct(.1*p)}。`,
    hit(c,p,q,t){ if(t.alive&&wpLim(c,'a',3)) addBurn(t,wpInt(2*p),c); }, vs:(c,p,t)=>t.burn>0?.1*p:0},
  dobalina:{n:'破碎月輪',m:'atk',s:'ultDmg',r:'critDmg',fx:'獻月',t:p=>`放大招後獻出當前 8% 生命，對敵方全體追加 攻擊×${wpPct(1.1*p)}。每回合一次。`,
    cast(c,p,q,sk,ult){ if(!ult||!wpLim(c,'a')) return; wpSay(c,'獻出生命'); burnHp(c,.08); wpAll(c,1.1*p); }},
  semira:{n:'紀錄儀表',m:'atk',s:'critDmg',r:'pen',fx:'蓄能',t:p=>`這回合自己施放技能不到 2 次的話，下回合傷害 +${wpPct(.35*p)}。`,
    end(c,p){ if(((c.wt||{}).casts||0)<2){ wpSay(c,'下回合增傷'); addBuff(c,{key:'wpSemi',name:'蓄能',turns:2,good:true,mods:{dmgPct:.35*p}}); } }},
  sos:{n:'一拳定音',m:'atk',s:'ultDmg',r:'skillDmg',fx:'提氣',t:p=>`身上每有 1 點大招點，傷害 +${wpPct(.04*p)}（最多算 6 點）。進場時大招點 +1。`,
    start(c){ addUlt(c,1); }, dyn:(c,p)=>({dmgPct:Math.min(6,c.ult||0)*.04*p})},
  beryl:{n:'琉光帳簿',m:'atk',s:'chaseDmg',r:'critDmg',fx:'進帳',t:p=>`每回合開始，我方貝利爾額外獲得 ${wpInt(6*p)} 層薪火；隊伍裡沒有貝利爾時，改成自己追擊傷害 +${wpPct(.2*p)}（一回合）。`,
    turn(c,p){ const b=findAlly('beryl'); if(b&&b.alive){ wpSay(c,'薪火'); byGain(b,wpInt(6*p),'琉光帳簿',true); } else addBuff(c,{key:'wpBeryl',name:'進帳',turns:1,good:true,mods:{chaseDmg:.2*p}}); }},
  maxin:{n:'苦花藥匣',m:'atk',s:'ultDmg',r:'critDmg',fx:'苦花',t:p=>`馬克辛專用：每回合開始，若鱗片已達 15 層，額外獲得 1 張苦苦片。`,
    turn(c,p){ if(c.id!=='maxin'||(c.scale||0)<15) return; c.mxBonus=1; wpSay(c,'苦苦片 +1'); }},
  egret:{n:'冬至長翎',m:'atk',s:'dmgPct',r:'critDmg',fx:'拾光',t:p=>`每回合開始為我方注入 ${wpInt(2*p)} 點餘暉；隊伍裡沒有餘暉時，改成自己傷害 +${wpPct(.12*p)}（一回合）。`,
    turn(c,p){ if(glowOn()){ const n=wpInt(2*p); wpSay(c,`餘暉 +${n}`); addGlow(n,c); } else addBuff(c,{key:'wpEgret',name:'拾光',turns:1,good:true,mods:{dmgPct:.12*p}}); }},
  coconette:{n:'保溫可可壺',m:'hp',s:'skillDmg',r:'dmgPct',fx:'保溫',t:p=>`每回合開始為我方獲得 ${wpInt(4*p)} 層薪火；隊伍裡沒有薪火角色時，改成自己技能傷害 +${wpPct(.12*p)}（一回合）。`,
    turn(c,p){ const f=fireChars().find(a=>a.alive); if(f){ wpSay(c,'薪火'); cocoFire(f,wpInt(4*p),'保溫可可壺'); } else addBuff(c,{key:'wpCoco',name:'保溫',turns:1,good:true,mods:{skillDmg:.12*p}}); }},
  clara:{n:'鐘樓音叉',m:'atk',s:'ultDmg',r:'critDmg',fx:'迴響',t:p=>`我方每放一次大招，自己大招傷害 +${wpPct(.03*p)}，最多 10 層（整場）。`,
    acast(c,p,q,src,sk,ult){ if(ult) q.n=Math.min(10,(q.n||0)+1); }, dyn:(c,p,q)=>({ultDmg:(q.n||0)*.03*p})},
  cain:{n:'無月短刃',m:'atk',s:'skillDmg',r:'critDmg',fx:'夜行',t:p=>`每回合開始，自己獲得 ${wpInt(p)} 顆核石；隊伍沒有位移角色時，改成自己傷害 +${wpPct(.12*p)}（一回合）。`,
    turn(c,p){ if(shiftOn()&&!CHARS[c.id].coreUlt){ wpSay(c,'核石'); addCore(c,wpInt(p)); } else addBuff(c,{key:'wpCain',name:'夜行',turns:1,good:true,mods:{dmgPct:.12*p}}); }},
  agnes:{n:'冬湖提燈',m:'atk',s:'dr',r:'dmgPct',fx:'燈影',t:p=>`自己施放技能後，全隊爆擊傷害 +${wpPct(.12*p)}，持續兩回合。`,
    cast(c,p,q,sk,ult){ if(ult) return; teamBuff({key:'wpAgnes',name:'燈影',turns:2,good:true,mods:{critDmg:.12*p}}); }},
  yushuxin:{n:'百草藥杵',m:'hp',s:'healPct',r:'dotDmg',fx:'研磨',t:p=>`自己每回合第一次施放技能後，敵方全體獲得 ${wpInt(1.5*p)} 層中毒，持續兩回合。`,
    cast(c,p,q,sk,ult){ if(ult||!E().length||!wpLim(c,'a')) return; wpSay(c,'全體中毒'); E().forEach(e=>addPoison(e,wpInt(1.5*p),2,c)); }},
  cotton:{n:'織夢紡錘',m:'hp',s:'dmgPct',r:'critDmg',fx:'織網',t:p=>`每回合開始，我方護盾最少的隊友獲得 攻擊×${wpPct(.6*p)} 的護盾。`,
    turn(c,p){ const t=aliveAllies().sort((a,b)=>(a.shield||0)-(b.shield||0))[0]; if(!t) return; wpSay(c,t.name); giveShield(t,stat(c,'atk')*.6*p); }},
  lucis:{n:'女武神之槍',m:'atk',s:'critDmg',r:'pen',fx:'榮光',t:p=>`我方每消耗 3 點能量，自己攻擊力 +${wpPct(.02*p)}，最多 15 層（整場）。`,
    turn(c,p,q){ const n=Math.min(15,Math.floor((state.enUsedAll||0)/3)); if(n>(q.n||0)){ q.n=n; wpSay(c,`${n} 層`); } }, dyn:(c,p,q)=>({atkPct:(q.n||0)*.02*p})},
  arthur:{n:'誓約之劍',m:'atk',s:'ultDmg',r:'critDmg',fx:'王道',t:p=>`自己放大招時，攻擊力 +${wpPct(.06*p)}，最多疊 5 層（整場）；是亞瑟王時改成每層戰術額外 +${wpPct(.005*p)} 大招傷害。`,
    cast(c,p,q,sk,ult){ if(!ult) return; const b=c.buffs.find(x=>x.key==='wpArthur'); const n=Math.min(5,(b?b.n:0)+1);
      if(b){ b.n=n; b.mods={atkPct:.06*p*n}; } else addBuff(c,{key:'wpArthur',name:'王道',turns:9999,good:true,n,mods:{atkPct:.06*p*n}}); wpSay(c,`攻擊 +${Math.round(6*p*n)}%`); },
    dyn:(c,p)=>c.id==='arthur'?{ultDmg:(c.tactic||0)*.005*p}:{}},
  balloon:{n:'甜心彩帶',m:'atk',s:'dmgPct',r:'critDmg',fx:'打氣',t:p=>`每回合開始，攻擊力最高的隊友爆擊傷害 +${wpPct(.25*p)}（一回合）；是魔法傷害角色時再 ×2。`,
    turn(c,p){ const t=aliveAllies().filter(a=>a!==c).sort((a,b)=>stat(b,'atk')-stat(a,'atk'))[0]; if(!t) return; wpSay(c,'打氣'); addBuff(t,{key:'wpBalloon',name:'打氣',turns:1,good:true,mods:{critDmg:.25*p*(typeof balIsMagic==='function'&&balIsMagic(t.id)?2:1)}}); }},
  pearl:{n:'剝削者之斧',m:'atk',s:'ultDmg',r:'dotDmg',fx:'血火',t:p=>`自己放大招時，敵方全體獲得 ${wpInt(5*p)} 層燃燒；目標燃燒滿 10 層時，自己對牠傷害 +${wpPct(.15*p)}。`,
    cast(c,p,q,sk,ult){ if(!ult) return; wpSay(c,'全體燃燒'); E().forEach(e=>addBurn(e,wpInt(5*p),c)); }, vs:(c,p,t)=>(t.burn||0)>=10?.15*p:0},
  napo:{n:'波波鴿笛',m:'hp',s:'dr',r:'healPct',fx:'奉還',t:p=>`自己被攻擊時，把受到傷害的 ${wpPct(.5*p)} 反彈回去（無視防禦）。`,
    hurt(c,p,q,foe,dmg){ if(dmg>0&&foe.alive) rawDamage(c,foe,dmg*.5*p,'奉還'); }},
  disco:{n:'水晶燈球',m:'atk',s:'skillDmg',r:'critRate',fx:'聚光',t:p=>`每回合開始照亮自己和一名隨機隊友：技能傷害 +${wpPct(.22*p)}，持續一回合。`,
    turn(c,p){ const o=aliveAllies().filter(a=>a!==c), a=o.length&&pick(o); wpSay(c,a?`照亮 ${a.name}`:''); [c,a].forEach(u=>u&&addBuff(u,{key:'wpDisco',name:'聚光',turns:1,good:true,mods:{skillDmg:.22*p}})); }},
  leno:{n:'地核鑽機',m:'atk',s:'dmgPct',r:'critDmg',fx:'鑽探',t:p=>`每回合第一次施放攻擊技能或大招後，對目標補上一鑽：攻擊×${wpPct(.8*p)} 魔法傷害，並注入 ${wpInt(3*p)} 點力場。`,
    cast(c,p,q,sk){ const t=T(); if(!t||!sk.attack||!wpLim(c,'a')) return; wpSay(c,'補上一鑽'); wpHit(c,t,.8*p,{type:'magic'}); addField(wpInt(3*p)); }},
  raykon:{n:'磁電瓶',m:'atk',s:'dmgPct',r:'critDmg',fx:'餘電',t:p=>`每回合結束時，若本回合發動過磁爆，獲得 ${wpInt(4*p)} 點電荷。`,
    end(c,p){ if(c.id!=='raykon'||c.rkFired!==state.turn) return; wpSay(c,`電荷 +${wpInt(4*p)}`); rkStore(c,wpInt(4*p)); }},
  jupiter:{n:'沼心木杖',m:'atk',s:'dotDmg',r:'critRate',fx:'淤積',t:p=>`敵人身上的中毒每結算一次，自己造成的燃燒／中毒傷害 +${wpPct(.02*p)}，最多 8 層（整場）。`,
    dyn:(c,p,q)=>({dotDmg:(q.n||0)*.02*p})},   // 層數在 wpPoison() 累積
  fangh:{n:'催化燒瓶',m:'atk',s:'dotDmg',r:'pen',fx:'滲透',t:p=>`全隊攻擊力 +${wpPct(.08*p)}。自己造成傷害時給目標 2 層中毒，持續兩回合，每回合對同一個敵人只觸發一次。`,
    turn(c,p){ teamBuff({key:'wpFangh',name:'滲透',turns:1,good:true,mods:{atkPct:.08*p}}); },
    hit(c,p,q,t){ if(t.alive&&wpLim(c,'fh'+t.uid)) addPoison(t,2,2,c); }},
  fur:{n:'金幣天秤',m:'def',s:'dmgPct',r:'dr',fx:'分紅',t:p=>`每回合開始，全隊獲得 裝備者防禦×${wpPct(.9*p)} 的護盾。`,
    turn(c,p){ const n=stat(c,'def')*.9*p; wpSay(c,'全隊護盾'); aliveAllies().forEach(a=>{ if(a.shield<n*4) giveShield(a,n); }); }},
  lindsay:{n:'蔓延孢囊',m:'atk',s:'dotDmg',r:'pen',fx:'孢子',t:p=>`每回合開始，敵方全體獲得 ${wpInt(1.5*p)} 層中毒（一回合）；對中毒的敵人傷害 +${wpPct(.1*p)}。`,
    turn(c,p){ wpSay(c,'全體中毒'); E().forEach(e=>addPoison(e,wpInt(1.5*p),1,c)); }, vs:(c,p,t)=>poisonN(t)>0?.1*p:0},
  gauss:{n:'誓言指環',m:'atk',s:'chaseDmg',r:'critRate',fx:'相隨',t:p=>`隊伍裡第一名隊友（不含自己）施放技能後，自己追擊一次：攻擊×${wpPct(.7*p)} 魔法傷害。每回合一次。`,
    acast(c,p,q,src){ if(src!==allies.find(a=>a!==c)||!T()||!wpLim(c,'a')) return; wpSay(c,`跟隨 ${src.name}`); dealDamage(c,T(),.7*p,{type:'magic',chase:true,label:'相隨'}); chaseEvent(c); }},
  michiko:{n:'燈下花傘',m:'atk',s:'skillDmg',r:'critDmg',fx:'成雙',t:p=>`同一回合把兩個技能各放過一次，大招點 +1，且傷害 +${wpPct(.18*p)}，持續到下回合結束。`,
    cast(c,p,q,sk,ult){ if(ult) return; const s=c.wt.kinds=c.wt.kinds||new Set(); s.add(sk.name); if(s.size<2||!wpLim(c,'a')) return; wpSay(c,'大招點 +1'); addUlt(c,1); addBuff(c,{key:'wpMichi',name:'成雙',turns:2,good:true,mods:{dmgPct:.18*p}}); }},
  flower:{n:'混亂收音機',m:'atk',s:'dmgPct',r:'pen',fx:'雜訊',t:p=>`自己每回合第一次造成傷害時，隨機賦予目標一種負面狀態；目標每有一種負面狀態，自己對牠傷害 +${wpPct(.04*p)}（最多 5 種）。`,
    hit(c,p,q,t){ if(t.alive&&wpLim(c,'a')){ wpSay(c); chaosApply(c,t,1); } }, vs:(c,p,t)=>Math.min(5,wpDebuffs(t))*.04*p},
  mandy:{n:'千兆觸鏡',m:'atk',s:'skillDmg',r:'dmgPct',fx:'門檻',t:p=>`敵人生命首次低於 75%／50%／25% 時，各對牠追加一次 攻擊×${wpPct(1.1*p)} 魔法傷害。`,
    ahit(c,p,q,src,t){ if(!t.alive) return; const g=t.hp/t.maxHp, n=g<.25?3:g<.5?2:g<.75?1:0; t.wpGate=t.wpGate||0; if(n<=t.wpGate) return; const k=n-t.wpGate; t.wpGate=n; wpSay(c,`${t.name} 跌破門檻`); for(let i=0;i<k;i++) wpHit(c,t,1.1*p,{type:'magic'}); }},
  limobai:{n:'舞龍長棍',m:'atk',s:'chaseDmg',r:'pen',fx:'趁亂',t:p=>`我方每賦予敵人 4 次負面狀態，追加一擊 攻擊×${wpPct(.9*p)}，自己穿透 +${wpPct(.02*p)}（最多 5 層，整場有效）。`,
    debuff(c,p,q){ q.n=(q.n||0)+1; if(q.n<4) return; q.n=0; q.k=Math.min(5,(q.k||0)+1); wpSay(c,`穿透 ${q.k} 層`); wpHit(c,T(),.9*p); }, dyn:(c,p,q)=>({pen:(q.k||0)*.02*p})},
  mibai:{n:'混色調色盤',m:'atk',s:'critRate',r:'critDmg',fx:'靈感',t:p=>`我方每施放 ${wpInt(17-5*p)} 次技能或大招，下回合行動格 +1。`,
    acast(c,p,q){ q.n=(q.n||0)+1; }, turn(c,p,q){ const k=wpInt(17-5*p); if((q.n||0)<k) return; q.n-=k; state.ap++; state.turnAP=state.ap; wpSay(c,'行動格 +1'); }},
  lolita:{n:'陰陽鬼牌',m:'hp',s:'healPct',r:'ultDmg',fx:'還魂',t:p=>`自己受到致命傷時不會倒下，回復到 ${wpPct(Math.min(.9,.4*p))} 生命。每場一次。`,
    save(c,p,q){ if(q.used) return 0; q.used=true; return Math.min(.9,.4*p); }},
  samik:{n:'再現留聲機',m:'atk',s:'ultDmg',r:'critRate',fx:'回放',t:p=>`自己每放 2 次大招，回放一次：對敵方全體造成 攻擊×${wpPct(1.5*p)}。`,
    cast(c,p,q,sk,ult){ if(!ult) return; q.n=(q.n||0)+1; if(q.n<2) return; q.n=0; wpSay(c,'全體傷害'); wpAll(c,1.5*p); }},
  mick:{n:'償還彈匣',m:'hp',s:'critDmg',r:'healPct',fx:'背水',t:p=>`自己生命低於 60% 時，傷害 +${wpPct(.22*p)}，且每次施放技能回復最大生命×${wpPct(.06*p)}。`,
    cast(c,p){ if(c.hp<c.maxHp*.6){ wpSay(c); heal(c,c,c.maxHp*.06*p); } }, dyn:(c,p)=>({dmgPct:c.hp<c.maxHp*.6?.22*p:0})},
  melanie:{n:'審裁光弓',m:'atk',s:'critRate',r:'critDmg',fx:'光矢',t:p=>`我方每施放一次技能或大招存一支光矢（最多 6 支），回合結束時全部射出，每支 攻擊×${wpPct(.22*p)}，隨機目標。`,
    acast(c,p,q){ q.n=Math.min(6,(q.n||0)+1); }, end(c,p,q){ const n=q.n||0; q.n=0; if(!n||!E().length) return; wpSay(c,`${n} 支`); for(let i=0;i<n&&E().length;i++) wpHit(c,pick(E()),.22*p); }},
  sarah:{n:'救護紅刀',m:'hp',s:'healPct',r:'dotDmg',fx:'急救',t:p=>`每回合開始，清掉全隊的負面狀態，並為生命比例最低的隊友回復 裝備者生命×${wpPct(.16*p)}。`,
    turn(c,p){ const t=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0], bad=aliveAllies().some(a=>a.buffs.some(b=>!b.good)); if(!bad&&t.hp>=t.maxHp) return; wpSay(c); purify(); if(t.hp<t.maxHp) heal(c,t,c.maxHp*.16*p); }},
  stone:{n:'地基巨錘',m:'atk',s:'counterDmg',r:'critDmg',fx:'夯實',t:p=>`敵方每攻擊一次疊一層地基（最多 10 層），回合結束時全部消耗，對敵方全體反擊，每層 攻擊×${wpPct(.09*p)}。`,
    ahurt(c,p,q){ q.n=Math.min(10,(q.n||0)+1); }, end(c,p,q){ const n=q.n||0; q.n=0; if(!n||!E().length) return; wpSay(c,`${n} 層`); E().forEach(e=>wpHit(c,e,n*.09*p,{extra:false,counter:true,wp:true})); }},
  horace:{n:'灌鉛骰子',m:'atk',s:'critRate',r:'dmgPct',fx:'第三擲',t:p=>`自己每第 3 次造成傷害，追加一擊 攻擊×${wpPct(.55*p)} 真實傷害（無視防禦）。`,
    hit(c,p,q,t){ q.n=(q.n||0)+1; if(q.n%3||!t.alive) return; wpSay(c); wpHit(c,t,.55*p,{trueDmg:true}); }},
  duming:{n:'渡河船槳',m:'atk',s:'ultDmg',r:'critDmg',fx:'餘波',t:p=>`任一隊友放大招後，全隊攻擊 +${wpPct(.09*p)}，持續兩回合。`,
    acast(c,p,q,src,sk,ult){ if(!ult) return; wpSay(c,'全隊攻擊提升'); teamBuff({key:'wpDuming',name:'餘波',turns:2,good:true,mods:{atkPct:.09*p}}); }},
  hollow:{n:'分裂腦模',m:'atk',s:'dmgPct',r:'critDmg',fx:'分裂',t:p=>`自己每回合第一次施放攻擊技能或大招後，把其中最高一次傷害的 ${wpPct(.35*p)} 複製給隨機敵人（無視防禦）。`,
    hit(c,p,q,t,info){ q.top=Math.max(q.top||0,info.dmg||0); }, cast(c,p,q){ const d=q.top||0; q.top=0; if(!d||!E().length||!wpLim(c,'a')) return; wpSay(c); rawDamage(c,pick(E()),d*.35*p,'分裂'); }},
  fanny:{n:'重塑水晶瓶',m:'atk',s:'skillDmg',r:'critDmg',fx:'潮汐',t:p=>`奇數回合：自己爆擊傷害 +${wpPct(.35*p)}。偶數回合：全隊攻擊 +${wpPct(.1*p)}。`,
    turn(c,p){ if(state.turn%2){ wpSay(c,'爆擊傷害提升'); addBuff(c,{key:'wpFanA',name:'漲潮',turns:1,good:true,mods:{critDmg:.35*p}}); } else{ wpSay(c,'全隊攻擊提升'); teamBuff({key:'wpFanB',name:'退潮',turns:1,good:true,mods:{atkPct:.1*p}}); } }},
  belle:{n:'招財寶石匣',m:'atk',s:'chaseDmg',r:'healPct',fx:'進帳',t:p=>`任一隊友追擊後，全隊回復 裝備者攻擊×${wpPct(.18*p)}。每回合最多 3 次。`,
    chase(c,p){ if(!wpLim(c,'a',3)) return; wpSay(c,'全隊回復'); aliveAllies().forEach(a=>heal(c,a,stat(c,'atk')*.18*p)); }},
  haina:{n:'命運骰盅',m:'atk',s:'ultDmg',r:'critDmg',fx:'轉運',t:p=>`每回合開始，隨機一名隊友（含自己）攻擊 +${wpPct(.3*p)}，持續一回合。`,
    turn(c,p){ const a=pick(aliveAllies()); wpSay(c,a.name); addBuff(a,{key:'wpHaina',name:'轉運',turns:1,good:true,mods:{atkPct:.3*p}}); }},
  moss:{n:'老式電報機',m:'atk',s:'healPct',r:'dmgPct',fx:'電報',t:p=>`自己施放技能後，為生命比例最低的隊友回復 攻擊×${wpPct(.5*p)} 生命。每回合最多 2 次。`,
    cast(c,p,q,sk,ult){ const t=aliveAllies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; if(ult||t.hp>=t.maxHp||!wpLim(c,'a',2)) return; wpSay(c,t.name); heal(c,t,stat(c,'atk')*.5*p); }},
  jasmine:{n:'雷紋花簪',m:'atk',s:'skillDmg',r:'critDmg',fx:'電光',t:p=>`自己每回合第 2 次施放技能或大招後，對隨機敵人追加 攻擊×${wpPct(p)}。`,
    cast(c,p){ if(c.wt.casts!==2||!wpLim(c,'a')) return; wpSay(c); wpHit(c,pick(E()),p); }},
};

// ---------- 接到戰鬥 ----------
// 機制強度：1 級 50%、滿級 100%；原主人裝備（共鳴）再 ×1.5
const WP_RESONANCE=1.5;
const wpPower=(id,w,own)=>w?(.5+.5*(w-1)/(GROWTH.maxWp-1))*(own?WP_RESONANCE:1):0;
// 執行裝備者的某個時機；武器 0 級（未取得）沒有效果
function wpRun(c,ev,...args){ const W=c.wp&&WEAPONS[c.weapon]; if(W&&W[ev]&&c.alive){ c.wt=c.wt||{}; W[ev](c,c.wp,c.wq,...args); } }
const wpHas=(c,ev)=>!!(c.wp&&c.alive&&WEAPONS[c.weapon][ev]);
// core.js 的 hook() 會轉進來：把遊戲事件對應到武器時機
function wpHook(name,c,a){
  if(!c.wp) return; const go=(ev,...x)=>{ if(WEAPONS[c.weapon][ev]) react(()=>{ if(E().length) wpRun(c,ev,...x); }); };
  switch(name){
    case 'onCast': if(a[0]===c){ if(!a[2]){ c.wt=c.wt||{}; c.wt.casts=(c.wt.casts||0)+1; } go('cast',a[1],a[2]); } go('acast',a[0],a[1],a[2]); break;
    case 'onDamage': if(a[2].extra||a[2].dot||a[2].wp) break; if(a[0]===c) go('hit',a[1],a[2]); go('ahit',a[0],a[1],a[2]); break;
    case 'onChase': go('chase',a[0]); break;
    case 'onAttacked': if(a[0]===c) go('hurt',a[1],a[3]); go('ahurt',a[0],a[1]); break;
    case 'onDebuff': go('debuff',a[0]); break;
  }
}
const wpPoison=()=>aliveAllies().forEach(a=>{ if(a.wp&&a.weapon==='jupiter') a.wq.n=Math.min(8,(a.wq.n||0)+1); });   // 沼心木杖：一次完整的中毒結算
const wpDyn=(u,k)=>{ const f=WEAPONS[u.weapon].dyn; return f&&f(u,u.wp,u.wq)[k]||0; };
const wpVs=(c,t)=>{ const f=c.wp&&WEAPONS[c.weapon].vs; return f?f(c,c.wp,t):0; };
// 致命傷保命（陰陽鬼牌）
function wpSave(t){ const W=t.wp&&WEAPONS[t.weapon]; if(!W||!W.save) return false; const k=W.save(t,t.wp,t.wq); if(!k) return false;
  t.alive=true; t.hp=Math.max(1,Math.round(t.maxHp*k)); wpSay(t,'擋下致命傷'); return true; }

CHAR_ORDER.forEach(id=>{ const W=WEAPONS[id]; if(!W||!WP_MAIN[W.m]||!WP_FX[W.s]||!WP_FX[W.r]) console.error(`專武資料有誤：${id}`); });
