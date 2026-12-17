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
import { traitDefaults, stacksMax } from "../party/traits.mjs";
import { stackRules } from "../party/damage.mjs";
const ch = (n, c = 0, o = {}) => ({ ...by(n), c, build: sanitize(o) });
const ayaka = ch(2),
  burst = { hit: "3-0-0" },
  normal = { hit: "1-0-0" };
const hit = (n, b = {}, other = [], c = 0) => calc(ch(n, c), b, other);
const plus = (n, b = {}, other = [], c = 0) =>
  hit(n, b, other, c).bonus - hit(n, {}, other, c).bonus;
near(hit(25).bonus, 20);
near(hit(25, { rainSword: true }, [], 4).multiplier, 1.5);
near(hit(25, { rainSword: true }, [], 3).multiplier, 1);
near(hit(25, { level: 50 }).bonus, 0);
near(hit(30, burst).flat, hit(30, burst).stats.hp * 0.33);
near(hit(58, { em: 100 }, [], 6).ignore, 60);
near(plus(58, { em: 100 }), 15);
near(plus(73, { hit: "2-2-0", em: 1500 }), 80);
near(hit(73, { hit: "2-2-0", em: 1500 }).stats.cr, 29);
near(hit(73, { hit: "2-2-0", em: 0, level: 50 }).stats.cr, 5);
near(plus(78, { hit: "2-2-0", em: 1200 }), 100);
near(hit(2, { ayakaDef: true }, [], 4).reduce, 30);
near(hit(2, { ayakaDef: true }, [], 3).reduce, 0);
near(hit(2, { ayakaDef: true, reduce: 80 }, [], 4).reduce, 90);
near(plus(2, { hit: "1-5-0", type: "氷", ayakaDance: true }, [], 6), 298);
near(hit(2, { shrine: true }, [ch(73, 0, { em: 1100 })]).stats.em, 250);
const ka = ch(47, 2, { em: 500 });
near(plus(2, { kazuha: true }, [ka]), hit(47, { em: 500 }).stats.em * 0.04);
near(
  plus(2, { kazuha: true, kazuhaTwo: true }, [ka]),
  (hit(47, { em: 500 }).stats.em + 200) * 0.04,
);
near(plus(2, { kazuha: true }, [ch(47, 0, { level: 50 })]), 0);
near(
  hit(2, { sucroseSkill: true, swirlShare: true }, [ch(43, 0, { em: 500 })])
    .stats.em,
  150,
);
near(hit(2, { quill: true }, [ch(63)]).flat, hit(63).stats.atk * 0.730496);
near(hit(2, { shenheArea: true }, [ch(63)]).shred, 13);
near(
  hit(2, { chef: true, chefCrit: true }, [ch(112, 1), ch(89), ch(25)]).stats
    .cd - hit(2).stats.cd,
  60,
);
near(
  hit(2, { chef: true, chefCrit: true }, [ch(112, 1), ch(89), ch(47)]).stats
    .cd - hit(2).stats.cd,
  0,
);
near(hit(2, { coldDish: true }, [ch(112, 2)]).flat, hit(112).stats.atk * 2.4);
near(plus(2, { omen: true }, [ch(41)]), 56);
near(plus(2, { ...burst, eye: true }, [ch(52)]), 23.2);
near(hit(2, { samples: true }, [ch(103), ch(25)]).shred, 30);
near(hit(2, { samples: true }, [ch(103), ch(47)]).shred, 0);
near(
  hit(2, { samples: true }, [ch(103, 2), ch(25)]).stats.cd - hit(2).stats.cd,
  60,
);
near(hit(30, {}, [ch(103, 2)]).shred, 30);
near(
  hit(2, { ...normal, yun: true }, [ch(64)]).flat,
  hit(64).stats.def * (hit(64).ts[2].skill.parameters.param2[7] + 0.05),
);
near(hit(2, { ...normal, yun: true }, [ch(64, 2)]).bonus, 15);
near(
  hit(89, { hit: "2-2-0", drain: 4 }, [ch(2), ch(14), ch(63)]).multiplier,
  1.4,
);
near(hit(49, { ...normal, yoi: true }).multiplier, 1.55842);
near(hit(86, { ...normal, wrioNormal: true }).multiplier, 1.63591);
assert.equal(hit(34, { ...normal, sweeping: true }).type, "岩");
assert.equal(hit(66, { wave: 4 }).kind, "通常");
near(hit(66, { wave: 3 }, [], 2).stats.hp, hit(66).stats.hp * 1.5);
near(
  hit(96, { hit: "1-1-0", bond: 100 }, [], 1).flat,
  hit(96).stats.atk * 3.058,
);
near(hit(96, { hit: "1-1-0", bond: 29 }, [], 1).flat, 0);
near(hit(96, { hit: "1-1-0", bond: 30, weapon: 13512 }).bonus, 76);
near(
  hit(96, { hit: "1-1-0", bond: 30, weapon: 13512, type: "物理" }).bonus,
  36,
);
near(plus(2, { weapon: 11513, stacks: 3 }), 24);
near(
  hit(2, { weapon: 11513, extraStacks: 2 }).stats.hp,
  hit(2).stats.hp * 1.28,
);
near(plus(2, { weapon: 11515, stacks: 3, refine: 5 }), 96);
near(plus(2, { weapon: 11424, stacks: 4 }), 16);
near(
  hit(2, { weapon: 11424, stacks: 4 }).stats.cr,
  hit(2, { weapon: 11424 }).stats.cr + 8,
);
near(plus(58, { weapon: 14509, stacks: 3 }), 48);
near(plus(58, { weapon: 14402, song: 2, refine: 5 }), 96);
near(hit(58, { weapon: 14402, song: 3, refine: 5 }).stats.em, 480);
near(plus(2, {}, [ch(73, 0, { weapon: 14511 })]), 0);
near(hit(2, {}, [ch(73, 0, { weapon: 14511 })]).stats.em, 40);
near(plus(52, { weapon: 13505, stacks: 7 }), 12);
near(hit(52, { weapon: 13424 }, [ch(2), ch(23)]).stats.em, 120);
near(hit(52, { weapon: 13424 }, [ch(2)]).stats.em, 0);
near(hit(52, { weapon: 13416 }, [ch(2), ch(23)]).energyTotal, 250);
near(hit(49, { ...normal, weapon: 15509, stacks: 2 }).bonus, 24);
near(hit(49, { ...normal, weapon: 15509, stacks: 3, refine: 5 }).bonus, 80);
near(hit(49, { ...normal, weapon: 15502, stacks: 5 }).bonus, 52);
near(hit(2, { bennett: true, type: "炎" }, [ch(32, 6)]).bonus, 15);
const enabled = Object.fromEntries(
  Object.keys(traitDefaults).map((k) => [k, stacksMax[k] || true]),
);
let n = 0,
  ids = new Set(),
  keys = new Set();
for (const v of all.filter((v) => !v.special)) {
  for (const c of [0, 6]) {
    const x = { ...v, c };
    for (const h of calc(x).hits) {
      const r = calc(
        x,
        { ...enabled, hit: h.id, em: 400, bond: 130 },
        x.n === 126 ? [by(125)] : [],
      );
      assert(Number.isFinite(r.value?.avg), v.name + h.name);
      for (const { key, name } of r.controls) {
        assert(
          Object.hasOwn(defaults, key) && !name.includes("undefined"),
          name,
        );
        keys.add(key);
      }
      n++;
    }
  }
}
for (const w of db.weapons) {
  const x = all.find((v) => v.weapon === w.type && v.talent);
  for (let refine = 1; refine <= 5; refine++) {
    const o = {
      weapon: w.id,
      stacks: stackRules[w.id]?.[1] || 0,
      extraStacks: 2,
      weaponOn: true,
      weaponSecond: true,
      refine,
      offField: true,
      shield: true,
      em: 400,
      song: 3,
    };
    const r = calc(x, o, [ch(32), ch(37), ch(47)]);
    assert(
      r.effects.every((e) => !e.match(/NaN|undefined|Infinity/)),
      w.name + r.effects,
    );
    if (r.effects.length) ids.add(w.id);
  }
}
for (const v of [
  { marks: 5 },
  { song: 4 },
  { extraStacks: 6 },
  { bond: 201 },
  { shrine: "yes" },
])
  assert.throws(() => sanitize(v));
assert(!hit(2, { kazuha: true }).controls.some((v) => v.key === "kazuha"));
const team = [
  ch(2, 4, { ayakaDef: true, quill: true }),
  ch(63, 2, { weapon: 13507, stacks: 6 }),
  ka,
  null,
];
assert.deepEqual(
  stateOf(unpack(pack([{ name: "s", p: team }]), all)[0].p),
  stateOf(team),
);
console.log({
  hitsBothConstellationStates: n,
  controls: keys.size,
  weaponEffects: ids.size,
});
