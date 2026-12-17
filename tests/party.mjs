import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  decode,
  profiles,
  stateOf,
  limits,
  conversions,
} from "../party/profiles.mjs";
import { inspect, reactions } from "../party/rules.mjs";
import { matches, roll, suggest, modes } from "../party/planner.mjs";
import { pack, unpack, collection } from "../party/storage.mjs";
const require = createRequire(import.meta.url);
const data = require("../data/characters.json").characters,
  all = profiles(data, require("../party/performance.json"));
const archive = require("../data/teams.json").teams;
const make = (...ids) =>
  ids.map((n) => (n === null ? null : all.find((x) => x.n === n)));
const test = (...ids) => inspect(make(...ids));
const has = (a, r) => a.rx.some((x) => x.name === r);
assert.equal(new Set(all.map((x) => x.id)).size, data.length);
assert.equal(all.filter((x) => x.trav).length, 14);
assert(
  all.every(
    (x) =>
      x.special ||
      (x.weapon && x.desc && (x.roles.length || x.desc.includes("未検証"))),
  ),
);
for (const t of archive) {
  const p = decode(t.members, all);
  assert.equal(inspect(p).team.length, 4);
}
for (const x of all) {
  const p = [x, null, null, null];
  assert.equal(decode(stateOf(p), all)[0].key, x.key);
}
assert.throws(() => decode(stateOf(make(5, 7, 31, 25)), all));
assert(!has(test(121, 31, 25, 32), "月感電"));
for (const [r, [es]] of Object.entries(conversions)) {
  for (const x of all.filter((x) => x.specials.includes(r))) {
    const t = [
      x,
      ...[...es]
        .filter((e) => x.e !== e)
        .map((e) =>
          all.find((v) => !v.trav && v.e === e && !v.specials.length),
        ),
    ];
    assert(has(inspect(t), r));
  }
}
assert(!has(test(149, 31, 47, 89), "氷拡散"));
assert(has(test(149, 31, 47, 89), "水拡散"));
assert.equal(test(70, 73, 14, 25).fail.length, 0);
assert.equal(test(70, 14, 25, 89).fail.length, 1);
assert.equal(test(90, 52, 23, 32).roles.shred.length, 1);
assert.equal(test(90, 52, 25, 32).roles.shred.length, 0);
assert.equal(test(114, 112, 89, 25).fail.length, 0);
assert.equal(test(114, 112, 89, 47).fail.length, 1);
assert.equal(test(123, 14, 25, 89).roles.shred.length, 0);
assert.equal(test(123, 31, 25, 89).roles.shred.length, 1);
assert.equal(test(103, 30, 89, 47).roles.heal.length, 0);
assert.equal(test(103, 30, 89, 25).roles.heal.length, 1);
assert.equal(test(89, 25, 31, 73).res.length, 1);
assert.equal(test(89, 25, 31, 52).res.length, 2);
assert.equal(test(89, 32, 31).res.length, 0);
assert.equal(test(89, 32, 31, 73).res.length, 1);
let p = make(48, 25, 60, 32);
assert.equal(inspect(p).roles.shield.length, 0);
p[0] = { ...p[0], c: 4, lock: true };
assert.equal(inspect(p).roles.shield.length, 1);
assert.deepEqual(
  stateOf(unpack(pack([{ name: "保存", p }]), all)[0].p),
  stateOf(p),
);
assert.throws(() =>
  unpack(pack([{ name: "NG", p: make(48, 48, 60, 32) }]), all),
);
let msg = "";
const db = collection(all, (v) => (msg = v));
assert(msg);
assert.equal(db.update([{ name: "test", p }]), false);
const empty = [null, null, null, null];
for (const mode of Object.keys(modes)) {
  for (let j = 0; j < 8; j++) {
    const t = roll(empty, all, mode, "10000070", "星拡散");
    assert.equal(new Set(t.map((x) => x.unit)).size, 4);
    assert(!inspect(t).fail.length);
    assert(
      t.every(
        (x) =>
          !x.specials.length || x.specials.some((r) => matches(inspect(t), r)),
      ),
    );
    if (mode === "core") assert(t.some((x) => x.n === 70));
    if (mode === "four" || mode === "five")
      assert(t.every((x) => x.rarity === (mode === "four" ? 4 : 5)));
    if (mode === "cheap")
      assert(
        t.filter((x) => x.rarity === 5 && !x.trav && x.n !== 62).length <= 1,
      );
  }
}
for (const r in reactions)
  assert(matches(inspect(roll(empty, all, "target", "", r)), r));
for (const id of Object.keys(limits))
  assert(
    roll(empty, all, "core", String(10000000 + Number(id))).some(
      (x) => x.n === +id,
    ),
  );
assert.equal(roll(p, all, "any")[0], p[0]);
assert.throws(() => roll(p, all, "five"));
assert.throws(() =>
  roll(
    p.map((x) => ({ ...x, lock: true })),
    all,
    "fit",
  ),
);
assert(suggest(p, all, inspect(p)).every((x) => x.i !== 0));
console.log(
  "Passed",
  data.length,
  "characters",
  archive.length,
  "teams",
  Object.keys(reactions).length,
  "reactions",
  Object.keys(modes).length,
  "random modes",
);
