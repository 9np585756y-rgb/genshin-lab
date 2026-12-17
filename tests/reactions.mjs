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
import { specialDamage, combine, polar } from "../party/reactions.mjs";
import { eventEstimates } from "../party/damage.mjs";
import { inspect } from "../party/rules.mjs";
const ex = specialDamage({
  source: 1000,
  em: 400,
  coefficient: 3,
  baseBonus: 10,
  bonus: 30,
  flat: 10,
  elevate: 20,
  resist: 0.9,
  cr: 50,
  cd: 100,
});
near(ex.normal, (3300 * 2.3 + 10) * 1.2 * 0.9);
near(ex.avg, ex.normal * 1.5);
const r = specialDamage({ source: 100, coefficient: 1, cr: 50, cd: 100 });
near(combine([r, r]).avg, (150 + 250 + 250 + 300) / 4);
near(combine([r, r, r, r]).normal, 100 + 50 + 200 / 12);
near(polar(0), 1);
near(polar(1), 1.45);
near(polar(12), 2);
for (const [n, hit, rx, k] of [
  [120, "3-1-0", "月感電", 3],
  [120, "3-5-0", "月感電", 3],
  [125, "2-2-0", "月感電", 3],
  [125, "2-3-0", "月開花", 1],
  [125, "2-4-0", "月結晶", 1.6],
  [122, "2-3-0", "月開花", 1],
  [119, "2-2-0", "月開花", 1],
  [126, "2-7-0", "月結晶", 1.6],
  [133, "2-1-0", "星電導", 1],
  [133, "2-2-0", "星拡散", 1],
  [149, "2-0-0", "星電導", 1],
  [149, "2-1-0", "星拡散", 1],
  [147, "3-0-0", "星電導", 1],
]) {
  const x = by(n),
    team = n === 126 ? [by(125)] : [],
    a = calc(x, { hit }, team);
  assert.equal(a.special, rx);
  near(a.value.coefficient, k);
  near(
    a.value.avg,
    calc(x, { hit, enemy: 150, reduce: 80, dmg: 200 }, team).value.avg,
  );
  near(a.value.avg * 2, calc(x, { hit, elevate: 100 }, team).value.avg);
}
assert(!calc(by(126), { hit: "2-7-0" }).value);
assert(!calc(by(116), { hit: "2-999-0", level: 1 }).value);
near(
  calc(by(119), { hit: "2-2-0", dew: 3 }).value.avg,
  3 * calc(by(119), { hit: "2-2-0" }).value.avg,
);
assert.equal(
  calc(by(2), { hit: "manual", ratio: 100, specialManual: "月感電" }).value
    .coefficient,
  3,
);
const four = (set, extra = {}) =>
  sanitize({ setA: set, setB: set, artifactOn: true, ...extra });
const wear = (n, set) => ({ ...by(n), build: four(set) });
const flins = (opts, other = []) =>
  calc(by(120), { ...opts, hit: "3-1-0" }, other);
const lit = flins(four(15041), [wear(125, 15042)]);
near(
  lit.stats.cr -
    flins(four(15041, { artifactOn: false }), [wear(125, 15042)]).stats.cr,
  30,
);
near(lit.stats.em - flins(four(15041), [by(125)]).stats.em, 120);
near(lit.value.bonus - flins({}, [by(125)]).value.bonus, 20);
near(
  flins(four(15043, { offField: true }), [by(125)]).value.bonus -
    flins({}, [by(125)]).value.bonus,
  60,
);
const sand = (team) => calc(by(133), { hit: "2-1-0" }, team).value;
near(
  sand([wear(150, 15048), wear(149, 15048)]).bonus -
    sand([by(150), by(149)]).bonus,
  50,
);
const group = (ids, extra = {}) => {
  const p = ids.map(by);
  return eventEstimates(db, p, p[0], sanitize(extra), inspect(p).rx);
};
assert.equal(group([120, 116, 125, 43])[0].rows.length, 3);
assert(!group([125, 120], { participates: false })[0].total);
assert.equal(group([133, 58, 150, 137]).length, 0);
assert.equal(group([122, 119, 125, 82]).length, 0);
assert(group([126, 127, 125, 130])[0].total.avg > 0);
const star = group([143, 76, 150, 140]);
assert.equal(star.length, 3);
near(star[1].total.avg * 1.5, star[2].total.avg);
assert.throws(() => sanitize({ polar: 13 }));
assert.throws(() => sanitize({ specialManual: "未検証" }));
console.log(
  "PASS direct lunar and stellar hits, locks, party sets, weighted crit and participation",
);
