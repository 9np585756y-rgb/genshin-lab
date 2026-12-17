import { preview } from "./preview.mjs?v=0.20";
// Time is kept in seconds to 3 decimal places. Effects use half-open intervals.
// Cooldown sources: https://library.keqingmains.com/combat-mechanics/cooldowns
import { defaults, resonanceKeys, sanitize, pieces } from "./build.mjs?v=0.20";
import { talents, attacks, buildStats, four, transformative, transform } from "./damage.mjs?v=0.32";
import { energy } from "./weapons.mjs?v=0.32";
import { autoHitPlan } from "./auto-hits.mjs?v=0.23";
import { snapshotMode, snapshotSummary } from "./snapshot.mjs?v=0.26";
import { application, auraEngine, coreContact } from "./aura.mjs?v=0.26";
import { energyAudit } from "./energy.mjs?v=0.27";

export const actions = { N: "通常系", E: "スキル", Q: "爆発", W: "待機" };
export const maxSteps = 48;
export const maxGroups = 32;
export const maxEvents = 600;
const eventReactions = ["", "なし", "蒸発", "溶解", "草激化", "超激化"];
export const fresh = () => ({ auto: true, steps: [] });
export const step = (key, act = "E", span = 2) => ({
  key: act === "W" ? "" : key,
  act,
  span,
  hit: "",
  mode: 0,
  cd: null,
  duration: null,
  field: true,
});
const round = (v) => Math.round(v * 1000) / 1000;
const validSeconds = (n, lo = 0) =>
  Number.isFinite(n) && n >= lo && n <= 120 && round(n) === n;
export function planOf(plan, p) {
  if (plan === undefined) return fresh();
  const fail = () => {
    throw Error("スキル回しのキャラ・時間・行動を確認してください。");
  };
  if (
    typeof plan?.auto !== "boolean" ||
    (plan.autoHits !== undefined && typeof plan.autoHits !== "boolean") ||
    (plan.autoReactions !== undefined && typeof plan.autoReactions !== "boolean") ||
    (plan.energyCheck !== undefined && typeof plan.energyCheck !== "boolean") ||
    (plan.initialAura !== undefined && !["","炎","水","雷","氷","草"].includes(plan.initialAura)) ||
    !Array.isArray(plan.steps) ||
    plan.steps.length > maxSteps
  )
    fail();
  const steps = plan.steps.map((s) => {
    if (
      !s ||
      !Object.hasOwn(actions, s.act) ||
      typeof s.act !== "string" ||
      typeof s.key !== "string" ||
      (s.act === "W"
        ? s.key !== ""
        : !p.some((x) => x && !x.special && x.key === s.key)) ||
      !validSeconds(s.span, 0.1) ||
      ![s.cd, s.duration].every((n) => n === null || validSeconds(n)) ||
      (s.release !== undefined && (!validSeconds(s.release) || s.release > s.span)) ||
      (s.snapshotOffset !== undefined && (s.act==="W" || !validSeconds(s.snapshotOffset) || s.snapshotOffset>=s.span)) ||
      (s.snapshotDynamic !== undefined && (s.act==="W" || typeof s.snapshotDynamic!=="boolean")) ||
      (s.particleCount!==undefined&&(s.act!=="E"||!validSeconds(s.particleCount)||s.particleCount>60)) ||
      (s.particleDelay!==undefined&&(!validSeconds(s.particleDelay)||s.particleDelay>5)) ||
      (s.neutralParticles!==undefined&&(!validSeconds(s.neutralParticles)||s.neutralParticles>60)) ||
      (s.flatEnergy!==undefined&&(s.act==="W"||!validSeconds(s.flatEnergy))) ||
      typeof s.field !== "boolean" ||
      !Number.isInteger(s.mode) ||
      s.mode < 0 ||
      s.mode > 15 ||
      typeof s.hit !== "string" ||
      !/^(?:[123]-\d{1,3}-\d{1,2}|manual|-)?$/.test(s.hit)
    )
      fail();
    let events;
    if (s.events !== undefined) {
      if (s.act === "W" || !Array.isArray(s.events) || s.events.length > maxGroups) fail();
      events = s.events.map(g => {
        if (!g || typeof g.hit !== "string" || !/^(?:[123]-\d{1,3}-\d{1,2}|manual)$/.test(g.hit) ||
            !Number.isInteger(g.count) || g.count < 1 || g.count > 60 ||
            !validSeconds(g.offset) || !validSeconds(g.interval) ||
            !eventReactions.includes(g.reaction)) fail();
        return {hit:g.hit,count:g.count,offset:g.offset,interval:g.interval,reaction:g.reaction};
      });
    }
    const { key, act, span, hit, mode, cd, duration, field } = s;
    return { key, act, span, hit, mode, cd, duration, field, ...(s.release === undefined ? {} : { release: s.release }), ...(events === undefined ? {} : {events}), ...(s.snapshotOffset===undefined?{}:{snapshotOffset:s.snapshotOffset}), ...(s.snapshotDynamic===undefined?{}:{snapshotDynamic:s.snapshotDynamic}), ...Object.fromEntries(["particleCount","particleDelay","neutralParticles","flatEnergy"].filter(k=>s[k]!==undefined).map(k=>[k,s[k]])) };
  });
  return { auto: plan.auto, steps, ...(plan.autoHits===undefined?{}:{autoHits:plan.autoHits}), ...(plan.autoReactions===undefined?{}:{autoReactions:plan.autoReactions}), ...(plan.initialAura===undefined?{}:{initialAura:plan.initialAura}), ...(plan.energyCheck===undefined?{}:{energyCheck:plan.energyCheck}) };
}
// Compare against a transparent equipment baseline: actual catalogue items and
// Lv20 artifact main stats, never guessed substats or guaranteed energy.
export function comparisonBuild(db, x, used = new Set()) {
  const b=db.builds?.[x.id]?.builds?.[0];
  if(!b) return null;
  const weapons=(b.weapons||[]).map(([id])=>db.weapons.find(w=>w.id===id&&w.type===x.weapon&&db.weaponStats.items[id])).filter(Boolean);
  // Do not assign duplicate weapons in a generated team; this also avoids
  // multiple copies of limited items such as The Catch.
  const w=weapons.find(w=>w.rarity===4&&!used.has(w.id))||weapons.find(w=>!used.has(w.id));
  const sets=(b.artifacts||[]).map(([id])=>db.sets.find(s=>s.id===id&&Math.max(...(s.rarities||[]))===5)).filter(Boolean);
  if(!w||!sets.length) return null;
  const stat={"攻撃力%":"atkPct","HP%":"hpPct","防御力%":"defPct","元素熟知":"em","元素チャージ効率":"er","会心率":"cr","会心ダメージ":"cd","物理ダメージ":"物理",...Object.fromEntries([..."炎水雷氷風岩草"].map(e=>[e+"元素ダメージ",e]))};
  const main=(k,i)=>(b.main?.[i]||"").split("/").map(s=>stat[s.trim().replace(/（.*）$/,"")]).find(v=>pieces[k].slice(1).includes(v))||"";
  const setA=sets[0].id;
  const setB=b.artifactTitle?.includes("2+2")?(sets.find(s=>s.id!==setA)?.id||0):setA;
  return sanitize({weapon:w.id,wl:db.weaponStats.items[w.id].promotion.at(-1).maxlevel,refine:1,setA,setB,flower:"hpFlat",plume:"atkFlat",sands:main("sands",0),cup:main("cup",1),hat:main("hat",2)});
}
export function comparisonTeam(db, party) {
  const used=new Set(party.filter(x=>x?.build?.weapon).map(x=>x.build.weapon));
  const out=[];
  for(const x of usable(party)) {
    if(x.build) continue;
    const b=comparisonBuild(db,x,used);
    if(b){used.add(b.weapon);out.push([x.key,b]);}
  }
  return out;
}
export function keepMembers(plan, p) {
  const steps = plan.steps.filter(
    (s) => s.act === "W" || p.some((x) => x?.key === s.key),
  );
  return steps.some((s) => s.act !== "W") ? { ...plan, steps } : fresh();
}
// Verified skill charges, distinct from recast states and conditional resets.
// [base charges, constellation granting one additional charge (if any)].
const chargeRules = {
  21: [1, 4], // Amber
  26: [2, 1], // Xiao
  29: [2],    // Klee
  37: [1, 2], // Ganyu
  43: [1, 1], // Sucrose
  58: [3],    // Yae Miko
  60: [1, 1], // Yelan
  63: [1, 1], // Shenhe
  82: [1, 1], // Baizhu
  83: [1, 4], // Lynette
  91: [2],    // Navia
  93: [1, 1], // Xianyun
  108: [1, 6], // Lan Yan
  111: [2],    // Varesa (base charges only)
};
export function chargeCount(x, act) {
  const rule = act === "E" && chargeRules[x.n];
  return rule ? rule[0] + Number(rule[1] !== undefined && x.c >= rule[1]) : 1;
}
// Approximate stance duration, explicitly supplied by the user.
// At maximum duration the game imposes a 45s cooldown.
export function stanceCooldown(seconds, constellation) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 30) return null;
  return (seconds === 30 ? 45 : 6 + Math.floor(seconds)) * (constellation >= 1 ? 0.8 : 1);
}

function spendCharge(pools, id, time, count, cd, release=0) {
  const round = v => Math.round(v*1000)/1000;
  const pending = (pools.get(id) || []).filter(t => t > time);
  pools.set(id,pending);
  const before = count-pending.length;
  const delay = before <= 0 ? round(pending[0]-time) : 0;
  if (!delay && cd > 0) pending.push(round(Math.max(time+release,pending.at(-1) || 0)+cd));
  return {delay,before,after:count-pending.length,recovery:[...pending],count};
}

function repeatCharges(rows,length,pools) {
  const casts=rows.filter(r=>r.id && r.s.act !== "N" && !r.delay && !r.condition && (r.cd !== null || r.reset));
  function replay(gap, annotate=false) {
    const copy=new Map([...pools].map(([id,q])=>[id,[...q]]));
    let ok=true;
    for(const r of casts) {
      const t=Math.round((length+gap+r.start)*1000)/1000;
      const q=r.charges ? spendCharge(copy,r.id,t,r.charges.count,r.cd,r.release) : {delay:0};
      if(annotate) r.nextGap=q.delay;
      if(q.delay) ok=false;
      else if(r.reset) copy.delete(r.reset);
    }
    return ok;
  }
  if(replay(0,true)) return 0;
  let lo=0,hi=Math.max(0,...[...pools.values()].flat().map(t=>Math.ceil((t-length)*1000)));
  while(lo<hi) {
    const m=Math.floor((lo+hi)/2);
    if(replay(m/1000)) hi=m; else lo=m+1;
  }
  return lo/1000;
}

const idx = { N: 0, E: 1, Q: 2 };
export const lengthOf = (steps) => round(steps.reduce((a, s) => a + s.span, 0));
export const usable = (p) => p.filter((x) => x && !x.special);
export function nationalExample(p) {
  const get=n=>usable(p).find(x=>x.n===n);
  if(![52,23,25,32].every(n=>get(n)))return null;
  const s=(n,a,span)=>step(get(n).key,a,span);
  const q=s(52,"Q",8);
  // Explicit 20s example, not an optimized or measured combo: 2N3C + N3.
  q.events=[{hit:"3-0-0",count:1,offset:.7,interval:0,reaction:""}];
  for(const start of [1.4,3.6,5.8]){
    for(const [i,t] of [[3,0],[4,.4],[5,.8]])q.events.push({hit:"3-"+i+"-0",count:1,offset:round(start+t),interval:0,reaction:""});
    if(start<5)for(const id of ["3-8-0","3-8-1"])q.events.push({hit:id,count:1,offset:round(start+1.2),interval:0,reaction:""});
  }
  return {auto:true,autoHits:true,energyCheck:true,steps:[s(52,"E",1),s(25,"Q",2),s(25,"E",1.5),s(32,"Q",1.5),s(32,"E",1),s(23,"Q",2),s(23,"E",1),q,step("","W",2)]};
}
export function example(p) {
  const team = usable(p);
  const main = team.find((x) => x.roles.includes("main")) || team[0];
  const series = team
    .filter((x) => x !== main)
    .sort((a, b) => Number(b.n === 32) - Number(a.n === 32))
    .concat(main || []);
  return series.flatMap((x) => [step(x.key, "E"), step(x.key, "Q")]);
}
function timers(t, act, x, early) {
  const info = early && preview[x.n]?.timing?.[act];
  if (info)
    return {
      early: true,
      cds: info.map(([label, value, duration]) => ({ label, value, duration })),
      durationLabel: "継続時間",
    };

  const cds = [],
    durations = [];
  for (const line of t.skill?.labels || []) {
    const [label, format = ""] = line.split("|");
    const values = [...format.matchAll(/\{(param\d+):[^}]+\}/g)].map(
      (m) => t.skill.parameters[m[1]]?.[t.lv - 1],
    );
    if (
      !values.length ||
      !values.every((n) => Number.isFinite(n) && n >= 0) ||
      !format.endsWith("秒")
    )
      continue;
    if (
      [
        "クールタイム",
        "スキルクールタイム",
        "スキルのクールタイム",
        "一回押しクールタイム",
        "長押しクールタイム",
        "基本クールタイム",
        "最大チャージクールタイム",
      ].includes(label)
    ) {
      values.forEach((v, j) =>
        cds.push({
          value: v,
          label:
            values.length === 1
              ? label.replace("クールタイム", "") || "基本"
              : x.n === 32
                ? ["一回押し", "1段チャージ", "2段チャージ"][j]
                : format.includes("~")
                  ? ["最短", "最長"][j]
                  : "候補" + (j + 1),
        }),
      );
    }
    if (
      !label.includes("裂晶の欠片") &&
      /継続時間$/.test(label) &&
      /^\{param\d+:[^}]+\}秒$/.test(format) &&
      !label.includes("長押し最大")
    )
      durations.push({ label, value: values[0] });
  }
  const best =
    durations.find((v) => v.label === "継続時間") ||
    (durations.length === 1 ? durations[0] : null);
  let duration = best?.value ?? null;
  if (duration !== null && act === "Q") {
    if (x.n === 23 && x.c >= 4) duration = round(duration * 1.4);
    if (x.n === 25 && x.c >= 2) duration += 3;
  }
  return { cds, duration, durationLabel: best?.label || "継続時間" };
}
export function catalog(db, p) {
  const table = new Map();
  for (const x of usable(p)) {
    const b = x.build || defaults,
      ts = talents(db, x, p, b),
      hits = attacks(x, ts);
    const types = {};
    for (const [act, i] of Object.entries(idx)) {
      const t = ts[i];
      const rows = hits.filter((h) => h.index === i);
      if (b.hit === "manual" && b.ratio > 0)
        rows.push({ id: "manual", name: "育成の手動倍率" });
      types[act] = {
        ...timers(t, act, x, !db.talents[x.talent]),
        name: t.skill?.name || actions[act],
        level: t.lv,
        hits: rows,
        energy: i === 2 ? energy(t) : 0,
      };
    }
    table.set(x.key, { x, b, types });
  }
  return table;
}
function attackFor(meta, b, s) {
  if (s.hit === "-") return null;
  return s.hit
    ? meta.hits.find((h) => h.id === s.hit)
    : meta.hits.find((h) => h.id === b.hit && h.id !== "manual") ||
        meta.hits.find((h) => h.id !== "manual");
}
// The calculation samples one selected hit against effects from earlier casts.
// It never assumes every proc hits or treats the reference hit as rotation DPS.
function sample(db, p, x, b, s, hit, active, auto, now, eventConfig = null) {
  const cfg = { ...b, hit: hit.id };
  if (hit.id !== b.hit) {
    cfg.type = "";
    cfg.kind = "";
    cfg.reaction = "";
  }
  if (eventConfig) {
    cfg.offField = eventConfig.offField;
    cfg.reaction = eventConfig.reaction;
    if(eventConfig.reactionType)cfg.type=eventConfig.reactionType;
  }
  if (auto) {
    const up = (k) => active.find((a) => a.tag === k);
    const fixed = eventConfig?.snapshot;
    cfg.bennett = fixed ? fixed.bennett : !!up("bennett") && s.field;
    cfg.noble = fixed ? fixed.noble : !!up("noble");
    cfg.jade = !!up("jade") && (eventConfig ? eventConfig.enemyNear : s.field);
    if (cfg.jade && !eventConfig?.offField) cfg.shield = true;
    cfg.eye = !!up("eye");
    cfg.yelanTime = !eventConfig?.offField && up("yelan")
      ? Math.min(15, 1 + Math.floor(round(now - up("yelan").start)))
      : 0;
    if (!up("furina")) cfg.fan = 0;
    if (p.some((v) => v?.n === 149 && !db.talents[v.talent]))
      cfg.annaBurst = !!up("annaBurst");
    if (p.some((v) => v?.n === 147 && !db.talents[v.talent]))
      cfg.anchor = cfg.anchor && !!up("10000147/E");
  }
  return buildStats(db, x, p, cfg);
}
// Explicit hit events: no guessed hit counts, automatic aura, snapshots or energy.
function rotationDamage(db, p, plan, rows, effects, length, extra) {
  const proposals=autoHitPlan(rows,length);
  const hits=[], members=new Map(), issues=[];
  let snapshotHits=0,dynamicHits=0,unverifiedHits=0;
  const pending=[],aura=auraEngine(plan.initialAura||"",true),reactionCounts={},reactionOwners=new Map(),reactionHits=[];
  const deepEffects=[],vvEffects=[],flowerStacks=new Map();
  const seenOwners=new Map();
  let reactionTotal=0;
  function addReaction(ev){
    const owner=seenOwners.get(ev.key),entry=transform[ev.name];
    if(!owner||!entry){unsupportedReactions++;return;}
    const {r,hit}=owner,x=r.x,b=x.build||defaults,t=ev.time;
    const active=effects.filter(a=>a.start<=t&&t<a.end);
    const now=rows.find(q=>q.start<=t&&t<q.end);
    const current=now?.x?now:rows.slice(0,(now?.i??rows.length-1)+1).reverse().find(q=>q.x);
    const offField=current?.x?.key!==x.key;
    const cfg={...b,hit:hit.id,type:entry[1],reaction:"",offField};
    if(plan.auto){
      cfg.bennett=!offField&&active.some(a=>a.tag==="bennett")&&!!current?.s.field;
      cfg.noble=active.some(a=>a.tag==="noble");
      cfg.jade=active.some(a=>a.tag==="jade")&&!!current?.s.field;
      if(cfg.jade&&!offField)cfg.shield=true;
      cfg.yelanTime=0;
      if(!active.some(a=>a.tag==="furina"))cfg.fan=0;
      cfg.deep=deepEffects.some(e=>e<=t&&t<e+8);
      cfg.vv=vvEffects.some(e=>e.type===entry[1]&&e.time<=t&&t<e.time+10);
    }
    const calc=buildStats(db,x,p,cfg);
    let bonus=Number(b.reactionBonus)||0;
    const set=four(b);
    if(set===15005&&["過負荷","感電","超電導","超開花"].includes(ev.name))bonus+=40;
    if(set===15006&&["過負荷","燃焼","烈開花"].includes(ev.name))bonus+=40;
    if(set===15002&&ev.name.endsWith("拡散"))bonus+=60;
    if(set===15028&&["開花","超開花","烈開花"].includes(ev.name)){
      let v=(flowerStacks.get(x.key)||[]).filter(s=>t-s<10);
      bonus+=40+10*v.length;
      if(!v.length||t-v.at(-1)>=1-1e-7){v.push(t);v=v.slice(-4);}
      flowerStacks.set(x.key,v);
    }
    const value=transformative(ev.name,b.level,calc.stats.em,b.res-calc.shred,bonus);
    if(!Number.isFinite(value)||value<0){unsupportedReactions++;return;}
    reactionTotal+=value;
    reactionHits.push({time:t,key:x.key,name:x.name,reaction:ev.name,value,em:calc.stats.em,level:b.level});
    const id=x.key+"/"+ev.name,old=reactionOwners.get(id);
    reactionOwners.set(id,{name:x.name,reaction:ev.name,count:(old?.count||0)+1});
    r.eventDamage+=value;
    const m=members.get(x.key);
    members.set(x.key,{key:x.key,name:x.name,total:(m?.total||0)+value});
    if(ev.name.endsWith("拡散")&&set===15002&&!offField)vvEffects.push({type:entry[1],time:t});
  }
  let applications=0,icdHits=0,unknownApplications=0,unsupportedReactions=0,manualReactions=0;
  const actions=rows.filter(r=>r.x);
  for(const r of actions){
    r.proposal=proposals.get(r.i);
    r.generated=plan.autoHits&&r.s.events===undefined?r.proposal:null;
    r.eventGroups=r.s.events??r.generated?.groups;
  }
  const configured=actions.filter(r=>r.eventGroups!==undefined&&!r.generated?.review).length;
  const autoCount=actions.filter(r=>r.generated).length;
  const reviewCount=actions.filter(r=>r.generated?.review).length;
  const totalRequested=actions.reduce((n,r)=>n+(r.eventGroups||[]).reduce((a,g)=>a+g.count,0),0);
  const builds=p.filter(x=>x&&!x.special);
  const bare=builds.filter(x=>!db.weapons.some(w=>w.id===x.build?.weapon&&w.type===x.weapon&&db.weaponStats.items[w.id])).map(x=>x.name);
  const unbuilt=builds.filter(x=>!x.build).map(x=>x.name);
  const opponents=new Set(builds.map(x=>[(x.build||defaults).enemy,(x.build||defaults).res].join("/")));
  if (opponents.size>1) issues.push("敵レベル・耐性を全員で統一してください。");
  if (totalRequested>maxEvents) issues.push("1周の登録ヒットは600回までです。");
  for (const r of actions) {
    r.eventDamage=0;
    r.eventIssues=[];
    r.snapshot=snapshotSummary(r);
    r.snapshotBuffs=null;
    if(plan.auto&&r.snapshot&&!r.s.snapshotDynamic){
      const at=r.snapshot.time;
      const active=effects.filter(a=>a.start<=at&&at<a.end&&a.i!==r.i);
      r.snapshotBuffs={bennett:r.s.field&&active.some(a=>a.tag==="bennett"),noble:active.some(a=>a.tag==="noble")};
    }
    if (r.eventGroups===undefined) continue;
    if (r.delay || r.condition || r.unknown) {r.eventIssues.push("行動条件・CTを確認してください。");continue;}
    if (totalRequested>maxEvents) continue;
    for (const g of r.eventGroups) {
      const hit=r.meta.hits.find(h=>h.id===g.hit);
      if (!hit) {r.eventIssues.push("指定した倍率は未収録です。");continue;}
      if (hit.reaction && g.reaction && g.reaction!=="なし") {r.eventIssues.push("専用反応の一撃に別の反応は指定できません。");continue;}
      for (let i=0;i<g.count;i++) {
        const t=round(r.start+g.offset+i*g.interval);
        if (t>=length) {r.eventIssues.push("1周の終了以降のヒットは集計外です。");break;}
        pending.push({r,g,hit,t,seq:pending.length});
      }
    }
  }
  // Same-time hits use registered order; triggered off-field waves follow direct hits.
  const proc=e=>(e.r.x.n===25&&e.r.s.act==="Q")||(e.r.x.n===60&&e.hit.sourceRow===1&&e.r.s.act==="Q")||(e.r.x.n===52&&e.r.s.act==="E"&&e.hit.sourceRow===1);
  pending.sort((a,b)=>a.t-b.t||Number(proc(a))-Number(proc(b))||a.r.i-b.r.i||a.seq-b.seq);
  for(const {r,g,hit,t} of pending){
        // Direct cast hit excludes buffs created by that cast. Later hits
        // sample the timeline at their explicit timestamp.
        const active=effects.filter(a=>a.start<=t&&t<a.end&&!(t===r.start&&a.i===r.i));
        const current=rows.find(q=>q.start<=t&&t<q.end);
        const onField=current?.x ? current : rows.slice(0,(current?.i??0)+1).reverse().find(q=>q.x);
        const offField=onField?.x?.key!==r.x.key;
        const cfg={...r.s,field:!offField&&!!onField?.s.field};
        const mode=snapshotMode(r.x,r.s.act,hit);
        const frozen=plan.auto&&!r.s.snapshotDynamic&&mode==="snapshot"&&r.snapshotBuffs&&t>=r.snapshot.time;
        if(plan.autoReactions&&plan.auto){
          const bb=r.x.build||defaults;
          // Shred is based on earlier confirmed hits, not assumed from equipment.
          cfg.deep=deepEffects.some(e=>e<=t&&t<e+8);
          cfg.vv=vvEffects.some(e=>e.type===hit.type&&e.time<=t&&t<e.time+10);
        }
        const options={offField,reaction:"",enemyNear:!!onField?.s.field,snapshot:frozen?r.snapshotBuffs:null};
        const effectiveBuild=plan.autoReactions&&plan.auto?{...(r.x.build||defaults),deep:cfg.deep,vv:cfg.vv}:r.x.build||defaults;
        let calc=sample(db,p,r.x,effectiveBuild,cfg,hit,active,plan.auto,t,options);
        let ar=null,rx=g.reaction==="なし"?"":g.reaction;
        if(plan.autoReactions){
          seenOwners.set(r.x.key,{r,hit});
          ar=aura.hit(t,r.x.key,calc.type,application(r.x,r.s.act,hit,calc.type),coreContact(r.x,r.s.act,hit));
          for(const event of aura.drain())addReaction(event);
          if(plan.auto&&four(r.x.build)===15025&&["スキル","爆発"].includes(calc.kind))deepEffects.push(t);
          if(ar.status==="未確認"||ar.status==="複合未対応")unknownApplications++;
          if(ar.status==="ICD")icdHits++;
          if(ar.status==="付着")applications++;
          if(g.reaction==="")rx=ar.rx;
          if(g.reaction!=="")manualReactions++;
          for(const other of ar.other){
            reactionCounts[other]=(reactionCounts[other]||0)+1;
            if(["燃焼","凍結"].includes(other))unsupportedReactions++;
          }
        }
        if(rx)calc=sample(db,p,r.x,effectiveBuild,cfg,hit,active,plan.auto,t,{...options,reaction:rx});
        if (rx && calc.rx!==rx) {r.eventIssues.push("指定反応と攻撃元素が一致しません。");continue;}
        if(rx){
          reactionCounts[rx]=(reactionCounts[rx]||0)+1;
          const owner=r.x.key+"/"+rx;
          const old=reactionOwners.get(owner);
          reactionOwners.set(owner,{name:r.x.name,reaction:rx,count:(old?.count||0)+1});
        }
        const value=calc.value?.avg;
        if (!Number.isFinite(value)||value<0) {r.eventIssues.push("計算できないヒットがあります。");continue;}
        const timing=frozen?"snapshot":mode==="unverified"?"unverified":"dynamic";
        if(timing==="snapshot")snapshotHits++;else if(timing==="unverified")unverifiedHits++;else dynamicHits++;
        hits.push({time:t,key:r.x.key,name:r.x.name,hit:hit.name,hitId:hit.id,sourceRow:hit.sourceRow,critRate:calc.stats.cr,special:!!hit.reaction,value,row:r.i,timing,reaction:rx||"",aura:ar,bennett:calc.notes.some(n=>n.includes("ベネット 爆発")),noble:calc.notes.some(n=>n.includes("旧貴族4")),shred:calc.shred});
        r.eventDamage+=value;
        members.set(r.x.key,{key:r.x.key,name:r.x.name,total:(members.get(r.x.key)?.total||0)+value});
  }
  for(const r of actions)r.eventIssues=[...new Set(r.eventIssues)];
  if(plan.autoReactions){aura.advance(Math.max(0,length-.001));for(const e of aura.drain())addReaction(e);}
  const directTotal=hits.reduce((a,h)=>a+h.value,0),total=directTotal+reactionTotal;
  const coreStats=aura.metrics();
  const reactionDamageCounts={};
  for(const h of reactionHits)reactionDamageCounts[h.reaction]=(reactionDamageCounts[h.reaction]||0)+1;
  const failures=actions.filter(r=>r.delay||r.condition||r.unknown||r.eventIssues.length).length;
  const complete=actions.length>0 && configured===actions.length && !issues.length && !failures && hits.length>0;
  return {total,directTotal,reactionTotal,reactionHits,reactionDamageCounts,coreStats,autoCount,reviewCount,snapshotHits,dynamicHits,unverifiedHits,autoReactions:!!plan.autoReactions,applications,icdHits,unknownApplications,unsupportedReactions,manualReactions,reactionCounts,reactionOwners:[...reactionOwners.values()],partialDps:hits.length&&length>0?total/length:null,hits:hits.sort((a,b)=>a.time-b.time||a.row-b.row),members:[...members.values()].sort((a,b)=>b.total-a.total),configured,actions:actions.length,issues,bare,unbuilt,failures,complete,dps:complete&&length>0?total/length:null,cycleDps:complete&&length+extra>0?total/(length+extra):null};
}
export function simulate(db, p, plan) {
  const table = catalog(db, p),
    rows = [],
    effects = [],
    next = new Map(),
    length = lengthOf(plan.steps);
  let time = 0;
  const wind = resonanceKeys(p).includes("風");
  const activeAt = (t) => effects.filter((a) => a.start <= t && t < a.end);
  for (const [i, s] of plan.steps.entries()) {
    const start = time,
      end = round(time + s.span);
    time = end;
    const active = activeAt(start),
      row = { i, s, start, end, active, delay: 0, unknown: false, creates: [] };
    rows.push(row);
    if (s.act === "W") continue;
    const { x, b, types } = table.get(s.key),
      meta = { ...types[s.act] },
      cast = s.act !== "N";
    const id = s.key + "/" + s.act,
      variant = meta.cds[s.mode] || meta.cds[0];
    if (meta.early && x.n === 149)
      meta.hits = meta.hits.filter(
        (h) => h.id === "manual" || h.name.includes("聖冠") === !s.mode,
      );
    if (x.n === 30 && s.act === "E")
      meta.hits = meta.hits.filter(
        (h) => h.id === "manual" || h.name.includes("長押し") === !!s.mode,
      );
    if (x.n === 32 && s.act === "E") {
      const names = ["一回押し", "1段チャージ", "2段チャージ"];
      if (meta.hits.some((h) => h.name.includes(names[s.mode])))
        meta.hits = meta.hits.filter(
          (h) => h.id === "manual" || h.name.includes(names[s.mode]),
        );
    }
    const stance = x.n === 33 && s.act === "E";
    let cd = stance ? stanceCooldown(s.release, x.c) : (variant?.value ?? null);
    if (x.n === 21 && s.act === "E" && x.c >= 4 && cd !== null) cd *= 0.8;
    if (x.n === 47 && s.act === "E" && x.c >= 1 && cd !== null) cd *= 0.9;
    if (cd !== null && wind) cd *= 0.95;
    if (x.n === 32 && s.act === "E" && cd !== null) {
      if (b.level >= 20) cd *= 0.8;
      if (b.level >= 60 && s.field && active.some((a) => a.tag === "bennett"))
        cd *= 0.5;
    }
    const shieldCast =
      x.n === 30 && s.act === "E" && variant?.label === "長押し";
    const duration = cast
      ? (s.duration ??
        variant?.duration ??
        (x.n === 30 && s.act === "E" && !shieldCast ? null : meta.duration))
      : null;
    cd = cast ? (s.cd ?? (cd === null ? null : round(cd))) : 0;
    const count = chargeCount(x, s.act);
    const release = cast ? (s.release ?? 0) : 0;
    const charges = cast && cd !== null ? spendCharge(new Map(next), id, start, count, cd, release) : null;
    const delay = charges?.delay || 0;
    const hit = attackFor(meta, b, s);
    const reset = x.n === 47 && x.c >= 1 && s.act === "Q" ? s.key + "/E" : null;
    const timingNote = stance
      ? (s.release === undefined ? "近接継続時間を入力してください。未入力時の自動CTは保留します。" : "近接終了後のCTを試算。近接中の他行動・6凸リセットは未判定です。")
      : x.n === 111 && s.act === "E" ? "基礎2チャージのみ。猛烈パッションの追加使用は未判定です。"
      : (x.n === 60 || x.n === 3 || x.n === 53 || x.n === 93 || x.n === 83) && s.act === "E"
        ? "長押し・連続動作は終了までの時間をCT開始欄で指定してください。"
        : "";
    if (stance && s.release > 30) row.condition = "近接継続時間は30秒以内です。";
    if (meta.early && x.n === 149 && s.act === "Q") {
      const required = s.mode ? "glory" : "mercy";
      if (!active.some((a) => a.tag === required))
        row.condition =
          "先に" + variant.label + "の加護を得るスキルが必要です。";
    }
    Object.assign(row, {
      x,
      meta,
      cd,
      delay,
      duration,
      hit,
      variant,
      id,
      unknown: cast && cd === null,
      energy: meta.energy,
      charges,
      release,
      reset,
      timingNote,
    });
    if (delay || row.condition) continue;
    if (hit) row.result = sample(db, p, x, b, s, hit, active, plan.auto, start);
    if (!cast) continue;
    if (cd !== null) spendCharge(next, id, start, count, cd, release);
    if (reset) next.delete(reset);
    function add(tag, label, seconds) {
      if (!seconds) return;
      for (const prev of effects)
        if (prev.tag === tag && prev.end > start) prev.end = start;
      const effect = {
        tag,
        label,
        start,
        end: round(start + seconds),
        key: x.key,
        i,
      };
      effects.push(effect);
      row.creates.push(effect);
    }
    if (x.n === 149 && meta.early && s.act === "E")
      for (const a of active)
        if (["glory", "mercy"].includes(a.tag)) a.end = start;
    const source =
      meta.early && x.n === 149
        ? s.act === "E"
          ? [s.mode ? "glory" : "mercy", "アナスターシャ・" + variant.label]
          : [
              s.mode ? "annaGlory" : "annaBurst",
              "アナスターシャ爆発・" + variant.label,
            ]
        : s.act === "Q"
          ? {
              32: ["bennett", "鼓舞エリア"],
              60: ["yelan", "玲瓏一擲"],
              89: ["furina", "フリーナ爆発"],
            }[x.n]
          : x.n===52&&s.act==="E"
            ? ["eye","雷罰悪曜の眼"]
            : shieldCast
            ? ["jade", "玉璋シールド"]
            : null;
    if (source) add(...source, duration);
    else
      add(
        id,
        x.name + "・" + actions[s.act] + " " + meta.durationLabel,
        duration,
      );
    if (s.act === "Q" && four(b) === 15007) add("noble", "旧貴族4", 12);
  }
  // Replay all successful casts, preserving the sequential recharge queue.
  // The second cycle uses the first cycle's resolved CT values.
  const extra = rows.some(r => r.delay || r.condition) ? 0 : repeatCharges(rows, length, next);
  const damage=rotationDamage(db,p,plan,rows,effects,length,extra);
  return {
    table,
    rows,
    effects,
    length,
    extra,
    wind,
    damage,
    energy:plan.energyCheck?energyAudit(db,p,plan,rows,table,damage,length,extra):null,
    activeAt,
    unmet: rows.filter((r) => r.condition).length,
    conflicts: rows.filter((r) => r.delay).length,
    unknown: rows.filter((r) => r.unknown).length,
  };
}
