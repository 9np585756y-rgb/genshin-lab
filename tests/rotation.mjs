import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { profiles, stateOf, decode } from "../party/profiles.mjs";
import { pack, unpack } from "../party/storage.mjs";
import { defaults, sanitize, resonanceKeys } from "../party/build.mjs";
import {
  calculate,
  transformative,
  resMult,
  buildStats,
  growth,
} from "../party/damage.mjs";
const require = createRequire(import.meta.url);
const get = (k) => require("../data/" + k + ".json");
const db = {
  chars: get("character-stats"),
  weaponStats: get("weapon-stats"),
  weapons: get("weapons").items,
  sets: get("artifacts").items.filter((s) => s.effect2),
  talents: get("talent-stats").items,
  consts: get("ja-constellations"),
};
const all = profiles(
  get("characters").characters,
  require("../party/performance.json"),
);
import {
  step,
  planOf,
  keepMembers,
  example,
  simulate,
  usable,
} from "../party/rotation.mjs";
const by = (n) => all.find((x) => x.n === n);
const make = (n, act = "Q", span = 2) => step(by(n).key, act, span);
const run = (p, ...steps) => simulate(db, p, { auto: true, steps });
const p = [32, 23, 25, 52].map(by);
let r = run(p, make(32), make(23), make(32, "E"), make(32, "E"), make(32, "Q"));
assert.equal(r.rows[0].duration, 12);
assert.equal(r.rows[0].energy, 60);
assert.equal(r.rows[0].cd, 15);
assert.equal(r.rows[2].cd, 2);
assert.equal(r.rows[3].delay, 0);
assert.equal(r.rows[4].delay, 7);
assert.equal(r.conflicts, 1);
assert.equal(r.rows[4].result, undefined);
assert.equal(
  r.activeAt(12).some((a) => a.tag === "bennett"),
  false,
);
const inside = run(p, make(32, "Q", 11.9), make(23)).rows[1].result;
const outside = run(p, make(32, "Q", 12), make(23)).rows[1].result;
assert(inside.value.avg > outside.value.avg);
assert.equal(
  run(p, make(32, "Q", 2), { ...make(23), field: false }).rows[1].result.value
    .avg,
  outside.value.avg,
);
assert.equal(run(p, make(23, "Q", 1)).extra, 19);
assert.equal(run(p, make(23, "Q", 20)).extra, 0);
const c = p.map((x) => ({ ...x, c: 4 }));
assert.deepEqual(
  run(c, make(23), make(25)).rows.map((v) => v.duration),
  [14, 18],
);
const noble = [
  { ...by(32), build: sanitize({ setA: 15007, setB: 15007 }) },
  ...p.slice(1),
];
assert(
  run(noble, make(32), make(23)).rows[1].result.value.avg > inside.value.avg,
);
assert.equal(
  run(noble, make(32, "Q", 12), make(23)).rows[1].result.value.avg,
  outside.value.avg,
);
const jade = run([by(30), by(23)], { ...make(30, "E"), mode: 1 }, make(23));
assert.equal(jade.rows[0].cd, 12);
assert.equal(jade.rows[0].duration, 20);
assert.equal(jade.rows[1].result.shred, 20);
assert.equal(run([by(30)], make(30, "E")).rows[0].duration, null);
assert.equal(run([by(23), by(25), by(43), by(47)], make(23)).rows[0].cd, 19);
assert.equal(
  run(p, { ...make(32), cd: 3, duration: 1 }, make(32)).rows[1].delay,
  1,
);
const plan = { auto: true, steps: [make(32), step("", "W", 1.5), make(23)] };
assert.deepEqual(unpack(pack([{ name: "検証", p, plan }]), all)[0].plan, plan);
assert.deepEqual(keepMembers(plan, p.slice().reverse()), plan);
assert.equal(keepMembers(plan, p.slice(1)).steps.length, 2);
for (const v of [
  { span: -1 },
  { span: Infinity },
  { span: null },
  { act: "ZZ" },
  { key: "bad" },
  { mode: -1 },
  { cd: 121 },
  { hit: "<x>" },
])
  assert.throws(() =>
    planOf({ auto: true, steps: [{ ...make(32), ...v }] }, p),
  );
assert.throws(() => planOf({ auto: true, steps: Array(49).fill(make(32)) }, p));
let tested = 0,
  timed = 0,
  casts = 0;
for (const x of usable(all)) {
  const party = [x, null, null, null];
  const v = run(party, ...["N", "E", "Q"].map((k) => step(x.key, k)));
  for (const row of v.rows) {
    if (row.cd > 0) timed++;
    if (row.cd !== 0) casts++;
    if (row.result?.value) assert(Number.isFinite(row.result.value.avg));
  }
}
for (const t of get("teams").teams) {
  const team = decode(t.members, all);
  const v = run(team, ...example(team));
  assert.equal(v.rows.length, 8);
  assert(
    v.rows.every(
      (r) =>
        !r.delay && (!r.result?.value || Number.isFinite(r.result.value.avg)),
    ),
    t.id,
  );
  tested++;
}
console.log("PASS rotation", { tested, timed, casts });
assert.equal(run([by(147)], make(147, "E")).rows[0].duration, 25);
const anna = run([by(149)], make(149, "Q"));
assert.equal(anna.unmet, 1);
assert.equal(anna.rows[0].result, undefined);
const star = run([by(149), by(147)], make(149, "E"), make(149), make(147));
assert.equal(star.unmet, 0);
assert.equal(star.rows[1].cd, 18);
assert(star.rows[2].result.value.bonus > 0);
assert.equal(
  run([by(149)], { ...make(149, "E"), mode: 1 }, { ...make(149), mode: 1 })
    .rows[1].duration,
  14,
);

// Ver.0.21: sequential charge recovery and second-cycle checks.
for (const [n, cd] of [[60,10],[43,15]]) {
  const c0=[{...by(n),c:0}], c1=[{...by(n),c:1}];
  const e=make(n,"E",2);
  assert.equal(run(c0,e,e).rows[1].delay,cd-2);
  const twice=run(c1,e,e);
  assert.equal(twice.conflicts,0);
  assert.deepEqual(twice.rows[1].charges.recovery,[cd,2*cd]);
  assert.equal(run(c1,e,e,e).rows[2].delay,cd-4);
  assert.equal(twice.extra,2*cd-6);
  const mid=run(c1,e,{...e,span:cd-2});
  assert.equal(mid.rows[0].nextGap,0);
  assert.equal(mid.rows[1].nextGap,cd-2);
  assert.equal(mid.extra,cd-2);
  assert.equal(run(c1,e,{...e,span:2*cd-2}).extra,0);
  const plan={auto:true,steps:[{...e,release:1}]};
  assert.deepEqual(unpack(pack([{name:"CT開始",p:[...c1,null,null,null],plan}]),all)[0].plan,plan);
}
const hold=run([{...by(60),c:0}],{...make(60,"E",3),release:3},make(60,"E"));
assert.equal(hold.rows[1].delay,10);
assert.throws(()=>planOf({auto:true,steps:[{...make(60,"E"),release:3}]},[by(60)]));
console.log("PASS sequential charge regression");

// Extended verified charge coverage and stance timing.
for (const [n, base, extraAt] of [[21,1,4],[26,2,1],[29,2],[37,1,2],[43,1,1],[58,3],[60,1,1],[63,1,1],[82,1,1],[83,1,4],[91,2],[93,1,1],[108,1,6],[111,2]]) {
  for (const c of extraAt === undefined ? [0,6] : [0,extraAt-1,extraAt,6]) {
    const x={...by(n),c};
    const capacity=base+Number(extraAt!==undefined&&c>=extraAt);
    const e={...make(n,"E",0.1),hit:"-"};
    const v=run([x],...Array(capacity+1).fill(e));
    assert.equal(v.rows[0].charges.count,capacity,n);
    assert.equal(v.rows[capacity-1].charges.after,0,n);
    assert(v.rows[capacity].delay>0,n);
    assert.equal(v.conflicts,1,n);
  }
}
assert.equal(run([{...by(21),c:4}],make(21,"E")).rows[0].cd,12);
const tart=make(33,"E",8);
assert.equal(run([by(33)],tart).rows[0].unknown,true);
let stance=run([{...by(33),c:0}],{...tart,release:8},tart);
assert.equal(stance.rows[0].cd,14);
assert.equal(stance.rows[0].charges.recovery[0],22);
assert.equal(run([{...by(33),c:1}],{...tart,release:8}).rows[0].cd,11.2);
assert.equal(run([{...by(33),c:0}],{...tart,span:30,release:30}).rows[0].cd,45);
assert.equal(run([{...by(33),c:0}],{...tart,span:31,release:31}).unmet,1);
const k1={...by(47),c:1}, k0={...by(47),c:0};
const ke=make(47,"E"), kq=make(47,"Q");
assert.equal(run([k1],ke,kq,ke).rows[2].delay,0);
assert(run([k0],ke,kq,ke).rows[2].delay>0);
assert.equal(run([k1],ke,kq,ke).rows[0].cd,5.4);
console.log("PASS extended charge coverage");

// Explicit hit events, no automatic extrapolation from a preview hit.
const grp=(hit,count=1,offset=0,interval=1,reaction="")=>({hit,count,offset,interval,reaction});
const solo=[by(32),null,null,null];
let e={...make(32,"E",4),events:[grp("2-0-0",2,0,1)]};
let dv=run(solo,e);
assert.equal(dv.damage.hits.length,2);
assert.equal(dv.damage.complete,true);
assert(Math.abs(dv.damage.total-2*dv.rows[0].result.value.avg)<1e-8);
assert.equal(dv.damage.dps,dv.damage.total/4);
assert.equal(run(solo,make(32,"E")).damage.dps,null);
assert.equal(run(solo,{...e,events:[grp("2-0-0",2,3,1)]}).damage.dps,null);
assert.equal(run(solo,{...e,events:[grp("2-999-0")]}).damage.dps,null);
assert.equal(run(solo,{...e,events:[]}).damage.dps,null);
assert.equal(run(solo,e,make(32,"Q")).damage.dps,null);
assert.equal(run(solo,{...e,events:[grp("2-0-0",2,0,0)]}).damage.hits.length,2);
assert.throws(()=>planOf({auto:true,steps:[{...e,events:[grp("2-0-0",0,0,0)]}]},solo));
assert.deepEqual(unpack(pack([{name:"DPS",p:solo,plan:{auto:true,steps:[e]}}]),all)[0].plan.steps[0].events,e.events);
const naked=run([by(32),by(23),by(25),by(52)],make(32,"E")).rows[0].result;
assert(Math.abs(naked.value.avg-242.64764967340798)<1e-6);
assert(Math.abs(naked.value.normal-naked.value.base*(1+naked.bonus/100)*naked.value.defense*naked.value.resist*naked.value.amp)<1e-6);
console.log("PASS explicit rotation damage and naked hit audit");

import { comparisonBuild } from "../party/rotation.mjs";
const dbPreset={...db,builds:get("builds").characters};
for(const n of [52,23,25,32,60]){
 const x=by(n), b=comparisonBuild(dbPreset,x);
 assert(b,n);assert(b.weapon>0,n);assert.equal(b.cr,0);assert.equal(b.cd,0);
 assert.equal(b.plume,"atkFlat");
 const eq=run([{...x,build:b}],make(n,"E")).rows[0].result;
 const bare=run([x],make(n,"E")).rows[0].result;
 assert(eq.w);assert(eq.stats.atk>bare.stats.atk);assert(eq.value.avg>bare.value.avg);
}
console.log("PASS catalogue equipment baseline");

import { comparisonTeam } from "../party/rotation.mjs";
const comp=comparisonTeam(dbPreset,[52,23,25,32].map(by));
assert.equal(comp.length,4);
assert.equal(new Set(comp.map(([,b])=>b.weapon)).size,4);
console.log("PASS unique comparison equipment");

import { nationalExample } from "../party/rotation.mjs";
const autoRun=(party,...steps)=>simulate(db,party,{auto:true,autoHits:true,steps});
let autoV=autoRun([by(23)],{...make(23,"N",2),hit:"1-3-0"});
assert.equal(autoV.damage.hits.length,4);
assert.equal(autoV.damage.complete,true);
autoV=autoRun([by(25)],make(25,"E",2));
assert.equal(autoV.damage.hits.length,2);
autoV=autoRun([by(2)],make(2,"Q",8));
assert.equal(autoV.damage.hits.length,20);
autoV=autoRun([by(87)],{...make(87,"N",4),hit:"1-5-0"});
assert.equal(autoV.damage.hits.length,8);
autoV=autoRun([by(25),by(32)],make(25,"Q",2),make(32,"N",1),make(32,"N",1),make(32,"N",1));
assert.equal(autoV.rows[0].generated.groups.reduce((n,g)=>n+g.count,0),7);
autoV=autoRun([{...by(25),c:6},by(32)],make(25,"Q",2),make(32,"N",1),make(32,"N",1),make(32,"N",1));
assert.equal(autoV.rows[0].generated.groups.reduce((n,g)=>n+g.count,0),10);
autoV=autoRun([by(60),by(32)],make(60,"Q",2),make(32,"N",1),make(32,"N",1));
assert.equal(autoV.rows[0].generated.groups.reduce((n,g)=>n+g.count,0),7);
autoV=autoRun([by(52),by(32)],make(52,"E",1),make(32,"N",1),make(32,"N",1));
assert.equal(autoV.rows[0].generated.groups.length,3);
autoV=autoRun([by(23)],{...make(23,"N",2),hit:"1-3-0",events:[grp("1-3-0")]});
assert.equal(autoV.damage.hits.length,1);
const national=nationalExample(p);
assert(national);
const nv=simulate(db,p,national);
assert.equal(nv.damage.complete,true,JSON.stringify(nv.rows.map(r=>[r.x?.name,r.s.act,r.eventIssues,r.generated?.note])));
assert(nv.damage.hits.length>30);
assert.equal(nv.damage.dps,nv.damage.total/nv.length);
assert.equal(nv.length,20);
assert.deepEqual(unpack(pack([{name:"auto",p,plan:national}]),all)[0].plan,national);
let coverage=0;
for(const x of usable(all)){
 const v=autoRun([x],step(x.key,"N"));
 assert(v.rows[0].proposal||v.rows[0].unknown,x.name);
 assert(v.damage.hits.every(h=>Number.isFinite(h.value)),x.name);
 coverage++;
}
console.log("PASS auto hit proposals, national scenario and all-character catalogue",coverage);

assert.equal(autoRun([by(37)],make(37,"E",10)).damage.hits.length,2);
assert.equal(autoRun([by(82)],make(82,"E",2)).damage.hits.length,3);
assert.equal(autoRun([by(52)],make(52,"Q",2),make(52,"N",1)).rows[1].generated.review,true);
const nationalOrder=[52,23,25,32].map(by);
const equippedNational=nationalOrder.map(x=>({...x,build:new Map(comparisonTeam(dbPreset,nationalOrder)).get(x.key)}));
const modeledNational=simulate(dbPreset,equippedNational,nationalExample(equippedNational));
assert.equal(modeledNational.damage.complete,true);
assert.equal(modeledNational.damage.hits.length,51);
console.log("20s equipped national scenario", {total:modeledNational.damage.total,dps:modeledNational.damage.dps,cycleDps:modeledNational.damage.cycleDps,hits:modeledNational.damage.hits.length,extra:modeledNational.extra});
let proposals=0;
for(const x of usable(all))for(const act of ["N","E","Q"]){
 const v=autoRun([x],step(x.key,act,20));
 assert(v.rows[0].proposal||v.rows[0].unknown||v.rows[0].condition,x.name+"/"+act);
 assert(v.damage.hits.every(h=>Number.isFinite(h.value)),x.name+"/"+act);
 proposals++;
}
console.log("PASS all character-form N/E/Q candidates",proposals);

const snapTeam=[{...by(32),build:sanitize({setA:15007,setB:15007})},by(23),by(25),by(52)];
const py={...make(23,"Q",2),events:[grp("3-3-0",2,0,10)]};
const waitSnap=step("","W",12);
const snapRun=run(snapTeam,make(32,"Q",2),py,make(25,"N",2),waitSnap);
const sh=snapRun.damage.hits.filter(h=>h.row===1);
assert.equal(sh.length,2);
assert(sh.every(h=>h.timing==="snapshot"&&h.bennett&&h.noble));
assert.equal(sh[0].value,sh[1].value);
const liveRun=run(snapTeam,make(32,"Q",2),{...py,snapshotDynamic:true},make(25,"N",2),waitSnap);
const lh=liveRun.damage.hits.filter(h=>h.row===1);
assert(lh[0].value>lh[1].value);
assert.equal(lh[1].bennett,false);
assert.equal(lh[1].noble,false);
const lateSnap=run(snapTeam,make(32,"Q",11.5),{...py,snapshotOffset:1},waitSnap);
assert.equal(lateSnap.rows[1].snapshotBuffs.bennett,false);
const offSnap=run(snapTeam,make(32,"Q",2),{...py,field:false},waitSnap);
assert.equal(offSnap.rows[1].snapshotBuffs.bennett,false);
const xqSnap=run(snapTeam,make(32,"Q",2),{...make(25,"Q",2),events:[grp("3-0-0",2,0,10)]},make(23,"N",2),waitSnap);
const xh=xqSnap.damage.hits.filter(h=>h.row===1);
assert(xh[0].value>xh[1].value);
assert(xh.every(h=>h.timing==="dynamic"));
const eyeSnap=run(snapTeam,make(52,"E",1),{...make(23,"Q",2),events:[grp("3-3-0")]},waitSnap);
const noEye=run(snapTeam,{...make(23,"Q",2),events:[grp("3-3-0")]},waitSnap);
assert(eyeSnap.damage.hits[0].value>noEye.damage.hits[0].value);
const savedSnap={auto:true,steps:[{...py,snapshotDynamic:true,snapshotOffset:1}]};
assert.deepEqual(unpack(pack([{name:"snap",p:snapTeam,plan:savedSnap}]),all)[0].plan,savedSnap);
assert.throws(()=>planOf({auto:true,steps:[{...py,snapshotOffset:2}]},snapTeam));
console.log("PASS snapshot ATK retention, dynamic attacks, Raiden eye and saved options", {frozen:sh.map(h=>h.value),dynamic:lh.map(h=>h.value)});

import { auraEngine, application } from "../party/aura.mjs";
const app=(gu,group="",seconds=2.5)=>({gu,group,seconds});
let au=auraEngine("水");
assert.equal(au.hit(0,"xl","炎",app(1)).rx,"蒸発");
assert.equal(au.hit(.2,"xl","炎",app(1)).rx,"蒸発");
assert.equal(au.hit(.4,"xl","炎",app(1)).rx,"");
au=auraEngine("炎");
assert.equal(au.hit(0,"xq","水",app(1)).rx,"蒸発");
assert.equal(au.state(),"なし");
au=auraEngine("炎");
assert.equal(au.hit(0,"cryo","氷",app(1)).rx,"溶解");
au=auraEngine("氷");
assert.equal(au.hit(0,"pyro","炎",app(1)).rx,"溶解");
au=auraEngine("草");
assert.deepEqual(au.hit(0,"raiden","雷",app(1)).other,["原激化"]);
assert.equal(au.hit(1,"raiden","雷",app(1)).rx,"超激化");
assert.equal(au.hit(2,"nahida","草",app(1)).rx,"草激化");
au=auraEngine("水");
const statuses=[0,.1,.2,.3,2.5,2.6].map(t=>au.hit(t,"x","炎",app(1,"N")).status);
assert.deepEqual(statuses,["付着","ICD","ICD","付着","付着","ICD"]);
au=auraEngine("水");au.advance(10);assert.equal(au.state(),"なし");
au=auraEngine("雷");assert.deepEqual(au.hit(0,"xq","水",app(1)).other,["感電"]);assert(au.state().includes("水"));au.advance(2);assert.equal(au.state(),"なし");
au=auraEngine("水");assert.equal(au.hit(0,"cryo","氷",app(1)).status,"複合未対応");assert.equal(au.hit(1,"xl","炎",app(1)).status,"複合未対応");
const vaporTeam=[by(23),by(25),null,null];
const vaporSteps=[{...make(23,"Q",2),events:[grp("3-3-0",1,3,0)]},{...make(25,"E",2),events:[grp("2-0-0",1,0,0)]}];
const vap=simulate(db,vaporTeam,{auto:true,autoReactions:true,steps:vaporSteps});
assert.deepEqual(vap.damage.hits.map(h=>h.reaction),["","蒸発"]);
assert.equal(vap.damage.reactionOwners[0].name,"香菱");
const vapOff=simulate(db,vaporTeam,{auto:true,steps:vaporSteps});
assert(vap.damage.total>vapOff.damage.total);
const manualOff={auto:true,autoReactions:true,initialAura:"水",steps:[{...make(23,"Q",2),events:[grp("3-3-0",1,0,0,"なし")]}]};
assert.equal(simulate(db,vaporTeam,manualOff).damage.hits[0].reaction,"");
assert.deepEqual(unpack(pack([{name:"aura",p:vaporTeam,plan:manualOff}]),all)[0].plan,manualOff);
const autoNational=simulate(dbPreset,equippedNational,{...nationalExample(equippedNational),autoReactions:true});
assert.equal(autoNational.damage.hits.length,51);
assert(autoNational.damage.hits.every(h=>Number.isFinite(h.value)));
console.log("PASS chronological aura, decay, ICD, melt/vape/quicken, manual priority", {nationalTotal:autoNational.damage.total,nationalDps:autoNational.damage.dps,counts:autoNational.damage.reactionCounts,unknown:autoNational.damage.unknownApplications,unsupported:autoNational.damage.unsupportedReactions});

let core=auraEngine("草",true);
core.hit(0,"hydro","水",app(1));
assert.equal(core.metrics().created,1);
core.hit(.2,"kuki","雷",app(1,"ring"),true);
assert.deepEqual(core.drain().map(x=>[x.name,x.key]),[["超開花","kuki"]]);
core=auraEngine("草",true);core.hit(0,"hydro","水",app(1));core.advance(6);
assert.deepEqual(core.drain().map(x=>[x.name,x.key]),[["開花","hydro"]]);
core=auraEngine("草",true);core.hit(0,"hydro","水",app(1));core.hit(.1,"thoma","炎",app(1),true);
assert.equal(core.drain()[0].name,"烈開花");
const bloomTeam=[all.find(x=>x.name==="ナヒーダ"),by(25),{...all.find(x=>x.name==="久岐忍"),build:sanitize({em:800})},null];
const [nd,xing,ku]=bloomTeam;
const bloomSteps=[{...step(nd.key,"E",1),events:[grp("2-0-0")]},{...step(xing.key,"E",1),events:[grp("2-0-0")]},{...step(ku.key,"E",2),events:[grp("2-0-0")]}];
const bloomV=simulate(db,bloomTeam,{auto:true,autoReactions:true,steps:bloomSteps});
assert.equal(bloomV.damage.coreStats.created,1);
assert.equal(bloomV.damage.reactionHits.filter(h=>h.reaction==="超開花").length,1);
assert.equal(bloomV.damage.reactionHits.find(h=>h.reaction==="超開花").name,"久岐忍");
assert(bloomV.damage.reactionTotal>0);
assert.equal(bloomV.damage.total,bloomV.damage.directTotal+bloomV.damage.reactionTotal);
assert(Math.abs(bloomV.damage.members.reduce((a,h)=>a+h.total,0)-bloomV.damage.total)<1e-6);
const kukiV=autoRun([ku],step(ku.key,"E",20));
assert(kukiV.damage.hits.length>=9);
console.log("PASS transformative reactions, bloom ownership and Kuki ring", {hyperbloom:bloomV.damage.reactionHits,core:bloomV.damage.coreStats});

// Reactions are separately capped for each owner, including shared bloom family.
let capCore=auraEngine("草",true);
for(let i=0;i<3;i++){capCore.hit(i*.1,"hydro","水",app(1));capCore.hit(i*.1+.01,"dendro","草",app(1));}
capCore.hit(.4,"kuki","雷",app(1),true);
assert(capCore.drain().filter(e=>e.name==="超開花").length<=2);
assert(capCore.metrics().converted>=2);
const nv26=simulate(dbPreset,equippedNational,{...nationalExample(equippedNational),autoReactions:true});
assert(nv26.damage.reactionHits.length>0);
assert.equal(nv26.damage.total,nv26.damage.directTotal+nv26.damage.reactionTotal);
console.log("Ver.0.27 national test",{total:nv26.damage.total,dps:nv26.damage.dps,direct:nv26.damage.directTotal,reaction:nv26.damage.reactionTotal,reactions:nv26.damage.reactionDamageCounts});

import { particleValue } from "../party/energy.mjs";
assert.equal(particleValue("炎","炎",true,4,200),6);
assert(Math.abs(particleValue("炎","炎",false,4,200)-3.6)<1e-8);
assert.equal(particleValue("無","水",true,4,150,3),9);
const energyTeam=[by(32),{...by(23),build:sanitize({er:100})},by(25),by(52)];
const funnel=[{...make(32,"E",.5),events:[grp("2-0-0")],particleCount:2,particleDelay:1},make(23,"Q",2),step("","W",20)];
const ev=simulate(db,energyTeam,{auto:true,energyCheck:true,steps:funnel});
assert.equal(ev.energy.log[0].catcher,"香菱");
assert.equal(ev.energy.log[0].count,2);
assert.equal(ev.energy.log[0].gains.find(g=>g.name==="香菱").gain,12);
assert(ev.energy.conditional);
assert(ev.energy.checks.some(c=>c.cycle===2&&c.missing>0));
assert.equal(ev.damage.dps,null);
const noEnergy=simulate(db,energyTeam,{auto:true,steps:funnel});
assert.equal(noEnergy.energy,null);
const savedEnergy={auto:true,energyCheck:true,steps:funnel};
assert.deepEqual(unpack(pack([{name:"energy",p:energyTeam,plan:savedEnergy}]),all)[0].plan,savedEnergy);
assert.throws(()=>planOf({...savedEnergy,steps:[{...funnel[0],particleDelay:6}]},energyTeam));
const en27=simulate(dbPreset,equippedNational,{...nationalExample(equippedNational),autoReactions:true});
assert(en27.energy.log.some(e=>e.label.includes("雷電Q")));
assert(en27.energy.log.filter(e=>e.cycle===1&&e.label.includes("雷電Q")).length<=5);
assert(en27.energy.log.some(e=>e.label.includes("行秋 E")&&e.count===5));
assert.equal(en27.energy.period,21);
assert.equal(en27.damage.total,nv26.damage.total);
console.log("PASS energy funnel, two-cycle shortage, persistence and Raiden refund",JSON.stringify({members:en27.energy.members.map(({name,er,second,required})=>({name,er,second,required})),checks:en27.energy.checks,particleEvents:en27.energy.log.length,missing:en27.energy.missing,unknown:en27.energy.unverified}));

// Favonius expected-value procs: R5 guaranteed at 100% CR; ICD crosses cycles.
const favB={...by(32),build:sanitize({weapon:11401,refine:5,cr:100})};
const favTeam=[favB,by(23),null,null];
const favSteps=[{...step(favB.key,"N",4),events:[grp("1-0-0",2,0,1)]},step("","W",3)];
const favV=simulate(db,favTeam,{auto:true,energyCheck:true,steps:favSteps});
const favLog=favV.energy.log.filter(e=>e.label==="西風・期待値");
assert.equal(favLog.length,2);assert(favLog.every(e=>Math.abs(e.count-3)<1e-8));
const favOff=simulate(db,favTeam,{auto:true,energyCheck:true,steps:[{...step(favB.key,"N",1),events:[grp("1-0-0",1,2,0)]},step(by(23).key,"N",6)]});
assert(!favOff.energy.log.some(e=>e.label==="西風・期待値"));
console.log("PASS Favonius expected probability, cooldown and off-field exclusion");
