// KQM elemental gauge database, ICD, gauge theory and additive reactions.
// Single enemy, deterministic hit order. Unverified sources never apply by default.
export const auraSource="https://library.keqingmains.com/resources/compendiums/elemental-gauges";
const rule=(gu,group="",seconds=2.5)=>({gu,group,seconds});
export function application(x,act,hit,type){
 if(!hit||hit.reaction||hit.id==="manual")return null;
 if(type==="物理")return rule(0);
 const n=x.name,id=hit.id,j=hit.sourceRow;
 if(n==="香菱"&&act==="E"&&j===0)return rule(1);
 if(n==="香菱"&&act==="Q"&&j===3)return rule(1);
 if(n==="香菱"&&act==="Q"&&j>=0&&j<=2)return rule(1,"Q-swing");
 if(n==="行秋"&&act==="E"&&j===0)return rule(1);
 if(n==="行秋"&&act==="Q"&&j===0)return rule(1,"Q-rain");
 if(n==="夜蘭"&&act==="E"&&j===0)return rule(1);
 if(n==="夜蘭"&&act==="Q"&&j===0)return rule(2,"Q-cast");
 if(n==="夜蘭"&&act==="Q"&&j===1)return rule(1,"Q-dice",2);
 if(n==="ベネット"&&act==="E"&&j===0)return rule(2);
 if(n==="ベネット"&&act==="E"&&j>=1&&j<=3)return rule(1);
 if(n==="ベネット"&&act==="Q"&&j===0)return rule(2);
 if(n==="雷電将軍"&&act==="E"&&j===0)return rule(1,"E-cast");
 if(n==="雷電将軍"&&act==="E"&&j===1)return rule(1,"E-eye");
 if(n==="雷電将軍"&&act==="Q"&&j===0)return rule(2,"Q-cast");
 if(n==="雷電将軍"&&act==="Q"&&j>=3&&j<=11)return rule(1,"Q-tachi");
 if(n==="ナヒーダ"&&act==="E"&&j<=1)return rule(1);
 if(n==="ナヒーダ"&&act==="E"&&j===2)return rule(1.5);
 if(n==="ナヒーダ"&&act==="N"&&hit.kind==="通常")return rule(1,"N");
 if(n==="ナヒーダ"&&act==="N"&&hit.kind==="重撃")return rule(1);
 if(n==="神里綾華"&&act==="E"&&j===0)return rule(2);
 if(n==="神里綾華"&&act==="Q"&&j<=1)return rule(1,"Q-storm");
 if(n==="甘雨"&&act==="E"&&j===1)return rule(1);
 if(n==="甘雨"&&act==="Q"&&j===0)return rule(1,"Q-ice");
 if(n==="ヌヴィレット"&&act==="N"&&hit.name.includes("衡平な裁量"))return rule(1,"N-beam");
 if(n==="ヌヴィレット"&&act==="E"&&j===0)return rule(1);
 if(n==="ヌヴィレット"&&act==="Q"&&j===0)return rule(1);
 if(n==="ヌヴィレット"&&act==="Q"&&j===1)return rule(1,"Q-waterfall");
 if(n==="フィッシュル"&&act==="E"&&j===1)return rule(1);
 if(n==="久岐忍"&&act==="E"&&j===0)return rule(1,"E-ring");
 if(n==="久岐忍"&&act==="E"&&j===2)return rule(1,"E-ring");
 if(n==="トーマ"&&act==="E"&&j===0)return rule(1);
 if(n==="トーマ"&&act==="Q"&&j===0)return rule(2);
 if(n==="トーマ"&&act==="Q"&&j===1)return rule(1,"Q-wave");
 if(n==="スクロース"&&act==="E"&&j===0)return rule(1);
 if(n==="スクロース"&&act==="N"&&hit.kind==="通常")return rule(1,"N");
 if(n==="スクロース"&&act==="N"&&hit.kind==="重撃")return rule(1);
 if(n==="スクロース"&&act==="Q"&&j===0)return rule(1,"Q-wind");
 if(n==="楓原万葉"&&act==="E"&&j===0)return rule(1);
 if(n==="楓原万葉"&&act==="E"&&j===2)return rule(2);
 if(n==="楓原万葉"&&act==="Q"&&j===0)return rule(2);
 if(n==="楓原万葉"&&act==="Q"&&j===1)return rule(1);
 if(n==="ガイア"&&act==="E"&&j===0)return rule(2);
 if(n==="白朮"&&act==="E"&&j===0)return rule(1,"E");
 // Oz uses a non-standard ICD; do not guess the normal shots.
 return null;
}
const elements=["炎","水","氷","雷","草"];
const round=v=>Math.round(v*1000)/1000;
// Only attacks with known AoE are assumed to touch nearby cores. Enemy ICD
// does not govern application on a newly created separate core.
export function coreContact(x,act,hit){
 const n=x.name,j=hit.sourceRow;
 return (n==="久岐忍"&&act==="E"&&(j===0||j===2))||
 (n==="雷電将軍"&&act==="E"&&(j===0||j===1))||
 (n==="トーマ"&&(act==="E"||act==="Q"))||
 (n==="香菱"&&act==="Q")||(n==="ベネット"&&(act==="E"||act==="Q"));
}
export function auraEngine(initial="",advanced=false){
 const a=new Map(),icd=new Map(),cores=[],damage=[],limits=new Map();
 let time=0,quickUntil=0,quickGauge=0,ecNext=null,ecOwner="",uncertainUntil=0;
 let created=0,converted=0,suppressed=0;
 function emit(name,key,t){
  if(!advanced||!key)return;
  const family=["開花","超開花","烈開花"].includes(name)?"bloom":name;
  const cap=family==="bloom"||name.endsWith("拡散")||name==="超電導"?2:1;
  const id=key+"/"+family;
  const recent=(limits.get(id)||[]).filter(v=>t-v<.5-1e-7);
  if(recent.length>=cap){suppressed++;return;}
  recent.push(t);limits.set(id,recent);damage.push({name,key,time:round(t)});
 }
 function makeCore(key){
  if(cores.length>=5){const c=cores.shift();emit("開花",c.key,time);}
  cores.push({key,expires:time+6});created++;
 }
 function touch(key,type){
  if(!advanced||!cores.length||!["炎","雷"].includes(type))return;
  for(const c of cores.splice(0)){converted++;emit(type==="雷"?"超開花":"烈開花",key,time);}
 }
 function drain(){return damage.splice(0);}
 function metrics(){return {created,converted,remaining:cores.length,suppressed};}
 function put(e,gu){
  const g=.8*gu,old=a.get(e),rate=g/(2.5*gu+7);
  if(!old)a.set(e,{g,rate});
  else if(g>old.g)old.g=g;
 }
 if(elements.includes(initial))put(initial,1);
 function consume(e,g){const v=a.get(e);if(v){v.g-=g;if(v.g<=1e-9)a.delete(e);}}
 function decay(t){for(const [e,v] of a)consume(e,(t-time)*v.rate);time=t;}
 function ecTick(){consume("水",.4);consume("雷",.4);}
 function advance(t){
  if(t<time-1e-7)throw Error("Aura events must be ordered");
  // Expiry and periodic damage must be emitted in chronological order.
  while(true){
   const next=Math.min(ecNext??Infinity,cores[0]?.expires??Infinity);
   if(next>t||!Number.isFinite(next))break;
   decay(next);
   if(cores[0]?.expires===next){const c=cores.shift();emit("開花",c.key,next);}
   if(ecNext===next){
    if(a.has("水")&&a.has("雷")){emit("感電",ecOwner,next);ecTick();ecNext+=1;}
    else ecNext=null;
   }
  }
  decay(t);
  if(!a.has("水")||!a.has("雷"))ecNext=null;
  if(quickUntil<=t){quickUntil=0;quickGauge=0;}
 }
 function state(){return [...a].map(([e,v])=>e+" "+round(v.g)+"U").concat(quickUntil?["原激化 "+round(quickUntil-time)+"秒"]:[],uncertainUntil>time?["複合反応未対応"]:[],cores.length?["草原核 "+cores.length+"個"]:[]).join(" / ")||"なし";}
 function hit(t,key,type,r,contact=false){
  advance(t);const before=state();
  if(contact)touch(key,type);
  const result=(status,rx="",other=[])=>({status,rx,other,before,after:state(),gu:r?.gu??null});
  if(r===null)return result("未確認");
  if(!r.gu)return result("付着なし");
  if(r.group){
   const id=key+"/"+r.group;let v=icd.get(id);
   if(!v||t-v.start>=r.seconds-1e-7){v={start:t,hits:0};icd.set(id,v);}
   else{v.hits++;if(v.hits%3!==0)return result("ICD");}
  }
  if(uncertainUntil>t)return result("複合未対応");
  const gu=r.gu,has=e=>a.has(e),other=[];
  let rx="";
  if(type==="炎"&&has("水")){rx="蒸発";consume("水",gu*.5);}
  else if(type==="水"&&has("炎")){rx="蒸発";consume("炎",gu*2);}
  else if(type==="炎"&&has("氷")){rx="溶解";consume("氷",gu*2);}
  else if(type==="氷"&&has("炎")){rx="溶解";consume("炎",gu*.5);}
  if((type==="炎"&&has("雷"))||(type==="雷"&&has("炎"))){other.push("過負荷");consume(type==="炎"?"雷":"炎",gu);}
  if((type==="氷"&&has("雷"))||(type==="雷"&&has("氷"))){other.push("超電導");consume(type==="氷"?"雷":"氷",gu);}
  if(rx||other.length){
   for(const n of other)emit(n,key,time);
   return result("付着",rx,other);
  }
  if((type==="水"&&has("雷"))||(type==="雷"&&has("水"))){
   put(type,gu);
   ecOwner=key;
   if(ecNext===null){emit("感電",key,t);ecTick();ecNext=has("水")&&has("雷")?t+1:null;}
   return result("付着","",["感電"]);
  }
  if((type==="草"||type==="雷")&&quickUntil>t)rx=type==="草"?"草激化":"超激化";
  const opposite=type==="草"?"雷":type==="雷"?"草":"";
  if(opposite&&has(opposite)){
   const amount=Math.min(a.get(opposite).g,gu);
   quickUntil=t+amount*5+6;quickGauge=amount;consume(opposite,gu);
   other.push("原激化");
   return result("付着",rx,other);
  }
  if(rx){put(type,gu);return result("付着",rx);}
  if(advanced&&((type==="水"&&(has("草")||quickUntil))||(type==="草"&&has("水")))){
   makeCore(key);
   if(type==="水"){
    if(has("草"))consume("草",gu*.5);
    else{quickGauge-=gu*.5;if(quickGauge<=0){quickGauge=0;quickUntil=0;}}
   }else consume("水",gu*2);
   return result("付着","",["開花"]);
  }
  // Frozen, burning and mixed quicken interactions require separate
  // aura states. Stop inference for the rest of this cycle rather than invent.
  const unsupported=(type==="水"&&has("氷"))||(type==="氷"&&has("水"))?"凍結":
    (type==="炎"&&(has("草")||quickUntil))||(type==="草"&&has("炎"))?"燃焼":
    (type==="水"&&(has("草")||quickUntil))||(type==="草"&&has("水"))?"開花":"";
  if(unsupported){uncertainUntil=Infinity;return result("複合未対応","",[unsupported]);}
  if(type==="風"||type==="岩"){
   const affected=[...a.keys()].filter(e=>e!=="草");
   for(const e of affected)consume(e,.5*gu);
   const names=affected.map(e=>type==="風"?e+"拡散":"結晶");
   for(const n of names)if(n!=="結晶")emit(n,key,time);
   return result("付着","",names);
  }
  if(elements.includes(type))put(type,gu);
  return result("付着");
 }
 return {hit,advance,state,drain,metrics};
}
