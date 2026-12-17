import { profiles, decode } from "../party/profiles.mjs";
import { parse, blank, virtual, members, canForm } from "../labs/owned.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const get = (k) => JSON.parse(fs.readFileSync(k + ".json"));
const map = (list) => new Map(list.map((x) => [String(x.id), x])),
  all = profiles(get("data/characters").characters, get("party/performance"));
const db = {
  all,
  chars: map(all),
  weapons: map(get("data/weapons").items),
  arts: map(get("data/artifacts").items),
};
const teams = get("data/teams").teams,
  group = teams[0].members.map((x) => x.id);
const s = blank(),
  validate = (x) => parse(JSON.stringify(x), db);
for (const x of all) {
  s.chars[x.id] = {
    element: x.e,
    phase: "育成済み",
    c: 0,
    normal: 8,
    skill: 9,
    burst: 10,
    level: 89,
  };
  const [m] = decode(members([x.id], s).rows, all);
  assert.equal(m.build.level, 80);
  assert.equal(m.e, x.e);
}
assert(teams.every((t) => canForm(t, s)));
const owner = group[0];
s.weapons.push({ id: "11515", owner, wl: 89, refine: 3 });
for (const [slot, main, value] of [
  ["flower", "hpFlat", 4780],
  ["goblet", "氷", 46.6],
])
  s.arts.push({
    id: "15044",
    owner,
    main,
    value,
    slot,
    level: 20,
    rarity: 5,
    sub: [["cr", 6.2]],
  });
const result = decode(members(group, validate(s)).rows, all);
assert.equal(result[0].build.refine, 3);
assert.equal(result[0].build.cr, 12.4);
assert.equal(result[0].build.setA, 15044);
assert.equal(result[0].build.panelBonus, 46.6);
assert.equal(result[0].build.hpFlat, 4780);
assert.throws(() => validate({ ...s, arts: [...s.arts, s.arts[0]] }));
assert.throws(() =>
  validate({ ...s, weapons: [{ ...s.weapons[0], refine: 7 }] }),
);
const v = validate(
  virtual({ bag: { [owner]: { count: 9 }, 11515: { count: 3 } } }, db),
);
assert.equal(v.chars[owner].c, 6);
assert.equal(v.weapons[0].refine, 3);
assert(!canForm(teams[0], v));
console.log(
  "PASS",
  db.chars.size,
  "characters",
  teams.length,
  "recommendations, gear validation and transfer",
);
