// References: https://library.keqingmains.com/combat-mechanics/energy
// https://library.keqingmains.com/resources/compendiums/elemental-skill-particles
// Expected-value energy ledger, NOT a guaranteed execution or damage simulator.
import {defaults} from "./build.mjs?v=0.20";
import {buildStats,talents} from "./damage.mjs?v=0.23";
const round=n=>Math.round(n*1000)/1000;
const fav=new Set([11401,12401,13407,14401,15401]);
const simple={"行秋":5,"夜蘭":4,"神里綾華":4.5,"スクロース":4,"ジン":8/3,"重雲":4,"ガイア":8/3,"コレイ":3,"ティナリ":3.5,"九条裟羅":null,"クレー":4,"煙緋":3,"トーマ":3.4,"ゴロー":2,"荒瀧一斗":3.5,"刻晴":2.5,"ドリー":2,"アーロイ":5,"バーバラ":0,"ノエル":0,"七七":0};
export function particleValue(element,receiver,onField,partySize,er,count=1){
 const field=onField?1:1-.1*Math.max(0,partySize);
 return count*(element==="無"?2:element===receiver?3:1)*field*er/100;
}
export function energyAudit(db,p,plan,rows,table,damage,length,extra){
 const team=p.filter(x=>x&&!x.special),period=round(length+extra);
 if(!period||!team.length)return null;
 const notes=new Set(),unverified=[],baseEvents=[],bursts=[],allHits=damage.hits;
 const info=new Map(team.map(x=>{
  const b=x.build||defaults;
  const r=rows.find(q=>q.x?.key===x.key&&q.result?.stats);
  const calc=r?.result||buildStats(db,x,p,b);
  const er=Number.isFinite(calc.stats?.er)?Math.max(0,calc.stats.er):100;
  const cap=table.get(x.key)?.types.Q.energy;
  if(!Number.isFinite(calc.stats?.er))notes.add(x.name+"：ER未収録、100%近似");
  return [x.key,{key:x.key,name:x.name,element:x.e,er,capacity:Number.isFinite(cap)&&cap>0?cap:null,b}];
 }));
 const good=r=>r.x&&!r.delay&&!r.condition&&!r.unknown;
 function fieldAt(t){
  const local=round(t%period);
  const r=rows.find(q=>q.start<=local&&local<q.end);
  return r?.x?.key||rows.filter(q=>q.x&&q.start<=local).at(-1)?.x.key||team[0].key;
 }
 function particle(r,t,count,label,element=r.x?.e,delay=r.s.particleDelay??.7){
  if(count>0&&element)baseEvents.push({time:round(t+delay),type:"particle",key:r.x?.key||"",element,count,label,row:r.i});
 }
 function flat(r,t,value,label,target="all"){
  if(value>0)baseEvents.push({time:round(t),type:"flat",key:r.x.key,value,label,target,row:r.i});
 }
 for(const r of rows){
  const x=r.x,n=x?.name,hs=allHits.filter(h=>h.row===r.i);
  if(r.s.neutralParticles>0)particle(r,r.start,r.s.neutralParticles,"手動追加・無色","無");
  if(!good(r))continue;
  if(r.s.act==="Q"){
   if(r.energy>0)bursts.push({time:r.start,type:"burst",key:x.key,cost:r.energy,row:r.i,label:x.name+" Q"});
   else notes.add(n+"：爆発コスト未対応");
  }
  if(r.s.flatEnergy>0)flat(r,r.start,r.s.flatEnergy,"手動固定回復",x.key);
  if(r.s.act!=="E")continue;
  if(r.s.particleCount!==undefined){particle(r,r.start,r.s.particleCount,"手動指定");continue;}
  const first=hs[0]?.time;
  const perHit=(test,count,icd=0,max=Infinity)=>{
   let prev=-Infinity,used=0;
   for(const h of hs)if(test(h)&&h.time-prev>=icd-1e-7&&used<max){particle(r,h.time,count,n+" E");prev=h.time;used++;}
  };
  if(n==="香菱")perHit(h=>h.sourceRow===0,1,0,4);
  else if(n==="雷電将軍")perHit(h=>h.sourceRow===1,.5,.9);
  else if(n==="久岐忍")perHit(h=>h.sourceRow===2,.45,1.5);
  else if(n==="ナヒーダ")perHit(h=>h.sourceRow===2,3,7);
  else if(n==="フィッシュル")perHit(h=>h.sourceRow===0,2/3,1);
  else if(n==="甘雨")perHit(h=>h.sourceRow===1,2,1,2);
  else if(n==="アルベド")perHit(h=>h.sourceRow===1,2/3,2);
  else if(n==="珊瑚宮心海")perHit(h=>h.name!==undefined,2/3,2);
  else if(n==="モナ")perHit(h=>h.sourceRow===1,10/3,0,1);
  else if(n==="ロサリア")perHit(h=>h.hitId==="2-0-1",3,0,1);
  else if(n==="ベネット"&&first!==undefined)particle(r,first,r.s.mode?3:2.25,n+" E");
  else if(["楓原万葉","ウェンティ","申鶴"].includes(n)&&first!==undefined)particle(r,first,r.s.mode?4:3,n+" E");
  else if(n==="ディオナ"&&first!==undefined)particle(r,first,r.s.mode?4:1.6,n+" E（全爪命中）");
  else if(n==="エウルア"&&first!==undefined)particle(r,first,r.s.mode?2.5:1.5,n+" E");
  else if(n==="キャンディス"&&first!==undefined)particle(r,first,r.s.mode?3:2,n+" E");
  else if(n==="レザー"&&first!==undefined)particle(r,first,r.s.mode?4:3,n+" E");
  else if(n==="魈"&&first!==undefined){
   const during=rows.some(q=>q.x?.key===x.key&&q.s.act==="Q"&&good(q)&&q.start<=first&&first<q.start+(q.duration||0));
   if(!during)particle(r,first,3,n+" E");
  }
  else if(Object.hasOwn(simple,n)&&simple[n]!==null){if(first!==undefined)particle(r,first,simple[n],n+" E");}
  else{unverified.push({row:r.i,name:n,reason:"粒子生成条件未収録"});continue;}
  if(r.eventGroups===undefined)unverified.push({row:r.i,name:n,reason:"命中登録なし"});
  if(n==="ナヒーダ"&&!hs.some(h=>h.sourceRow===2))notes.add("ナヒーダ：滅浄三業未登録なら粒子0");
  if(n==="フィッシュル")notes.add("フィッシュル：Qによるオズ再召喚の粒子は未対応");
 }
 for(const r of rows.filter(q=>good(q)&&q.x.n===52&&q.s.act==="Q")){
  const b=r.x.build||defaults,ts=talents(db,r.x,p,b)[2];
  const base=ts.skill?.parameters?.param17?.[ts.lv-1];
  if(!Number.isFinite(base)){notes.add("雷電Q回復倍率未収録");continue;}
  const er=info.get(r.x.key).er;
  const gain=base*(1+(b.level>=60?Math.max(0,er-100)*.006:0));
  let last=-Infinity,count=0;
  for(const h of allHits.filter(h=>h.row===r.i&&h.sourceRow>=3&&h.sourceRow<=11)){
   if(h.time-last<1-1e-7||count>=5||fieldAt(h.time)!==r.x.key)continue;
   flat(r,h.time,gain,"雷電Q・夢想の一心");last=h.time;count++;
  }
 }
 // Expected Favonius proc probability with exact per-hit ready-state distribution.
 // Carry cooldown distribution through both cycles, not a guaranteed 3 particles.
 const events=[],favStates=new Map();
 for(let c=0;c<2;c++){
  for(const ev of [...baseEvents,...bursts])events.push({...ev,time:round(ev.time+c*period)});
  for(const h of allHits){
   const x=info.get(h.key),r=rows[h.row],t=round(h.time+c*period);
   if(!x||!fav.has(x.b.weapon)||fieldAt(t)!==x.key||!Number.isFinite(h.critRate)||h.critRate<=0||h.special)continue;
   const ref=Math.min(5,Math.max(1,x.b.refine||1)),chance=Math.min(1,h.critRate/100)*(.6+.1*(ref-1)),cd=12-1.5*(ref-1);
   const states=favStates.get(x.key)||new Map([[0,1]]),next=new Map();
   let ready=0;
   for(const [until,prob] of states){if(until<=t+1e-7)ready+=prob;else next.set(until,(next.get(until)||0)+prob);}
   const proc=ready*chance;
   if(ready-proc>1e-12)next.set(0,ready-proc);
   if(proc>1e-12){const until=round(t+cd);next.set(until,(next.get(until)||0)+proc);events.push({time:round(t+(r.s.particleDelay??.7)),type:"particle",key:x.key,element:"無",count:3*proc,label:"西風・期待値",row:r.i});}
   favStates.set(x.key,next);
  }
 }
 const order={burst:0,flat:1,particle:2};
 events.sort((a,b)=>a.time-b.time||order[a.type]-order[b.type]||a.row-b.row);
 const meters=new Map([...info].map(([k,x])=>[k,x.capacity||0]));
 const cycles=Array.from({length:2},()=>new Map([...info].map(([k])=>[k,{spent:0,particle:0,baseParticle:0,flat:0,wasted:0,shortage:0,casts:0,missingCasts:0}])));
 const log=[],checks=[];
 for(const e of events){
  if(e.time>=2*period)continue;
  const cycle=Math.min(1,Math.floor(e.time/period)),m=cycles[cycle];
  if(e.type==="burst"){
   const v=m.get(e.key),before=meters.get(e.key),missing=Math.max(0,e.cost-before);
   v.spent+=e.cost;v.casts++;v.shortage+=missing;if(missing>1e-7)v.missingCasts++;
   checks.push({cycle:cycle+1,time:e.time,key:e.key,name:info.get(e.key).name,row:e.row,before,cost:e.cost,missing});
   // Planned rotation remains conditional: hypothetical refill for shortfall.
   meters.set(e.key,Math.max(0,before-e.cost));continue;
  }
  const catcher=fieldAt(e.time),gains=[];
  for(const x of info.values()){
   if(x.capacity===null)continue;
   const v=m.get(x.key);
   const base=e.type==="particle"?particleValue(e.element,x.element,catcher===x.key,team.length,100,e.count):0;
   const gain=e.type==="particle"?base*x.er/100:(e.target==="all"||e.target===x.key?e.value:0);
   if(e.type==="particle"){v.baseParticle+=base;v.particle+=gain;}else v.flat+=gain;
   const before=meters.get(x.key),after=Math.min(x.capacity,before+gain);
   v.wasted+=gain-(after-before);meters.set(x.key,after);
   if(gain>0)gains.push({key:x.key,name:x.name,gain,after});
  }
  log.push({...e,cycle:cycle+1,catcher:info.get(catcher)?.name||"不明",gains});
 }
 const members=[...info.values()].map(x=>{
  const first=cycles[0].get(x.key),second=cycles[1].get(x.key);
  const required=second.spent<=second.flat?100:second.baseParticle>0?Math.max(100,(second.spent-second.flat)/second.baseParticle*100):null;
  return {key:x.key,name:x.name,er:x.er,capacity:x.capacity,first,second,required:second.casts?required:null,end:meters.get(x.key)};
 });
 return {period,checks,members,log,unverified,notes:[...notes],missing:checks.filter(c=>c.missing>1e-7).length,conditional:checks.some(c=>c.missing>1e-7),expected:true};
}
