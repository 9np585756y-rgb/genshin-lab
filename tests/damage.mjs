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
const by = (n) => all.find((x) => x.n === n);
const calc = (x, o = {}, other = []) =>
  buildStats(db, x, [x, ...other], sanitize(o));
function near(a, b) {
  assert(Math.abs(a - b) < 1e-6, a + " vs " + b);
}
const base = {
  base: 2000,
  level: 90,
  enemy: 90,
  res: 10,
  reduce: 0,
  ignore: 0,
  cr: 50,
  cd: 100,
  bonus: 0,
  em: 0,
  rx: "",
  element: "炎",
  rxBonus: 0,
};
near(calculate(base).normal, 900);
near(calculate(base).crit, 1800);
near(calculate(base).avg, 1350);
near(calculate({ ...base, cr: 150 }).avg, 1800);
near(calculate({ ...base, cr: -10 }).avg, 900);
near(calculate({ ...base, rx: "溶解" }).normal, 1800);
near(calculate({ ...base, rx: "蒸発" }).normal, 1350);
near(
  calculate({ ...base, rx: "蒸発", element: "水", em: 1400 }).normal,
  1800 * 2.39,
);
near(calculate({ ...base, rx: "超激化", element: "雷" }).extra, 1446.85 * 1.15);
near(
  calculate({ ...base, rx: "草激化", element: "草", em: 1200 }).extra,
  1446.85 * 1.25 * 3.5,
);
near(calculate({ ...base, reduce: 100, ignore: 50 }).defense, 1 / 1.05);
near(transformative("超開花", 90, 0, 10), 1446.85 * 3 * 0.9);
near(resMult(-0.2), 1.1);
near(resMult(0), 1);
near(resMult(0.75), 0.25);
near(resMult(1), 0.2);
assert.equal(Math.round(growth(db.chars, 10000002, 90).atk), 342);
assert.equal(Math.round(growth(db.weaponStats, 11509, 90).atk), 674);
assert.deepEqual(resonanceKeys([by(2), by(112), by(25), by(89)]), ["氷", "水"]);
assert.deepEqual(resonanceKeys([by(2), by(32), by(25), by(52)]), ["全"]);
assert.deepEqual(resonanceKeys([by(2), by(112), by(25)]), []);
near(
  calc(by(2), {}, [by(32), by(23), by(89)]).stats.atk,
  calc(by(2)).stats.atk * 1.25,
);
near(calc(by(2), { aura: "氷" }, [by(112), by(25), by(89)]).stats.cr, 20);
const c3 = { ...by(2), c: 3 };
assert.equal(calc(c3).ts[2].lv, 11);
assert.equal(calc(c3, {}, [by(114), by(25), by(89)]).ts[1].lv, 9);
assert.equal(calc(by(2), {}, [by(33)]).ts[0].lv, 9);
near(calc(by(2), { weapon: 11509, refine: 5, stacks: 3 }).bonus, 80);
near(calc(by(2), { setA: 14001, setB: 14001, aura: "凍結" }).stats.cr, 45);
near(calc(by(2), { setA: 14001, setB: 14001 }).bonus, 15);
near(calc(by(2), { setA: 14001, setB: 15032 }).bonus, 35);
near(calc(by(2), { setA: 15020, setB: 15020, hit: "3-0-0" }).bonus, 30);
near(calc(by(52), { weapon: 13415, refine: 5, hit: "3-0-0" }).stats.cr, 17);
assert.equal(calc(by(87)).hit.terms[0].key, "hp");
assert.equal(calc(by(103)).hit.terms[0].key, "def");
assert.deepEqual(
  calc(by(73), { hit: "2-2-0" }).hit.terms.map((t) => t.key),
  ["atk", "em"],
);
const ben = { ...by(32), c: 1, build: sanitize({ weapon: 11501, burst: 10 }) };
near(
  calc(by(23), { bennett: true }, [ben]).stats.atk -
    calc(by(23), {}, [ben]).stats.atk,
  (growth(db.chars, ben.id, 90).atk + growth(db.weaponStats, 11501, 90).atk) *
    1.208,
);
const p = [by(23), ben, null, null];
assert.deepEqual(
  stateOf(unpack(pack([{ name: "test", p }]), all)[0].p),
  stateOf(p),
);
assert(!decode([{ id: by(2).id }, null, null, null], all)[0].build);
for (const bad of [
  { level: 101 },
  { refine: 6 },
  { cr: "x" },
  { type: "<img>" },
  { hit: "<b>" },
  { enemy: -10 },
])
  assert.throws(() => sanitize(bad));
let total = 0,
  hitCount = 0;
for (const x of all.filter((x) => !x.special)) {
  const v = { ...x, c: x.n === 62 ? 0 : 6 },
    r = calc(v);
  if (!r.ch) {
    assert(!r.value);
    assert(calc(v, { baseATK: 300, ratio: 200 }).value);
    continue;
  }
  if (!db.talents[x.talent] && !r.ch.preview) {
    assert(!r.hits.length && !r.value, x.name);
    continue;
  }
  assert(r.hits.length, x.name);
  if (db.consts[x.talent] || r.ch.preview)
    assert.equal(
      r.ts.reduce((a, t) => a + t.plus, 0),
      x.n === 62 ? 0 : x.n === 33 ? 7 : 6,
      x.name,
    );
  total++;
  for (const h of r.hits) {
    const t = calc(
      v,
      { normal: 10, skill: 10, burst: 10, hit: h.id },
      v.n === 126 ? [by(125)] : [],
    );
    assert(
      Number.isFinite(t.value?.avg) && t.hit.id === h.id,
      x.name + " " + h.name,
    );
    hitCount++;
  }
}
const refCounts = new Set();
for (const w of db.weapons) {
  const x = all.find((t) => t.weapon === w.type && t.talent);
  for (let refine of [1, 5]) {
    const t = calc(x, { weapon: w.id, refine, weaponOn: true, stacks: 2 });
    assert(
      t.ws && Number.isFinite(t.value?.avg) && Number.isFinite(t.stats.atk),
      w.name,
    );
    if (t.effects.length) refCounts.add(w.id);
  }
}
for (const a of db.sets) {
  const t = calc(by(2), { setA: a.id, setB: a.id });
  assert(t.set === a.id && Number.isFinite(t.value.avg));
}
console.log({
  variants: total,
  hitCount,
  weapons: db.weapons.length,
  sets: db.sets.length,
  samplePassiveCount: refCounts.size,
});

// 7.3: catalogue growth and artifact stats feed the actual damage engine.
assert.equal(Math.round(growth(db.weaponStats,15517,90).atk),674);
assert.equal(Math.round(growth(db.weaponStats,12517,90).atk),741);
assert.equal(Math.round(growth(db.weaponStats,15517,90).bonus*10)/10,44.1);
assert.equal(Math.round(growth(db.weaponStats,12517,90).bonus*10)/10,16.5);
const artBase=calc(by(2),{hit:"manual",ratio:100});
const artBuilt=calc(by(2),{hit:"manual",ratio:100,flower:"hpFlat",plume:"atkFlat",sands:"atkPct",cr:10,cd:20});
near(artBuilt.stats.hp-artBase.stats.hp,4780);
near(artBuilt.stats.atk-artBase.stats.atk,311+artBase.baseAtk*.466);
near(artBuilt.stats.cr-artBase.stats.cr,10);
near(artBuilt.stats.cd-artBase.stats.cd,20);
assert(artBuilt.value.avg>artBase.value.avg);
const anna=by(149),danika=by(147);
const an0=calc(anna,{weapon:15517,weaponOn:false});
const an1=calc(anna,{weapon:15517,weaponOn:true});
near(an1.stats.atk-an0.stats.atk,an0.baseAtk*.4);
assert.equal(an1.stats.cd-an0.stats.cd,40);
const d0=calc(danika,{weapon:12517});
const d1=calc(danika,{weapon:12517,weaponOn:true,weaponSecond:true});
near(d1.stats.atk-d0.stats.atk,d0.baseAtk*.16);

const epoch0=calc(by(2),{setA:15049,setB:15049,hit:"manual",ratio:100,type:"氷"});
const epoch1=calc(by(2),{setA:15049,setB:15049,hit:"manual",ratio:100,type:"氷",artifactOn:true});
near(epoch1.stats.cr-epoch0.stats.cr,20);
const epochStar=calc(anna,{setA:15049,setB:15049,artifactOn:true});
const epochOff=calc(anna,{setA:15049,setB:15049});
near(epochStar.stats.cr-epochOff.stats.cr,40);
const emp=calc(by(2),{setA:15050,setB:15050,hit:"manual",ratio:100,kind:"スキル"});
near(emp.stats.er,120);
near(emp.bonus,25);

// Data-driven effects: additional items need no new ID-specific code.
const synthetic={id:99999,type:"片手剣",effects:["任意の表示文"],combatEffects:[{stat:"atkPct",value:[10,20,30,40,50],flag:"weaponOn"}]};
db.weapons.push(synthetic);const testOff=calc(by(2),{weapon:99999,weaponOn:false,refine:2});const testOn=calc(by(2),{weapon:99999,weaponOn:true,refine:2});near(testOn.stats.atk-testOff.stats.atk,testOff.baseAtk*.2);
const syntheticSet={id:99998,effect2:"テスト",effect4:"テスト",combatEffects2:[{stat:"atkPct",value:18}],combatEffects4:[{stat:"cr",value:20,flag:"artifactOn",element:"氷",phase:"late"}]};db.sets.push(syntheticSet);const sOff=calc(by(2),{setA:99998,setB:99998,hit:"manual",ratio:100,type:"氷"});const sOn=calc(by(2),{setA:99998,setB:99998,hit:"manual",ratio:100,type:"氷",artifactOn:true});near(sOn.stats.cr-sOff.stats.cr,20);
