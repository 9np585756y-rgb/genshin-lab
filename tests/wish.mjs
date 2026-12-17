import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  archive,
  draw,
  odds,
  restore,
  series,
  setPath,
  freshCounter,
  fresh,
  experiment,
} from "../labs/wish-engine.mjs";
const read = createRequire(import.meta.url),
  g = read("../data/gacha-history.json"),
  c = read("../data/characters.json").characters,
  w = read("../data/weapons.json").items;
const items = new Map([...c, ...w].map((x) => [String(x.id), x]));
const all = archive(g, c, read("../data/wish-rules.json")),
  pick = (kind, v) => all.find((b) => b.kind === kind && b.version === v);
let seed = 9833;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const state = fresh();
for (const b of all) {
  for (const [a, rarity] of [
    [b.targets, 5],
    [b.pu4, 4],
    [b.c4, 4],
    [b.w4, 4],
    [b.c5, 5],
    [b.w5, 5],
    [b.three, 3],
  ])
    for (const id of a)
      assert.equal(items.get(id)?.rarity, rarity, b.id + " " + id);
  assert(b.targets.length && b.c4.length && b.w4.length);
  const counter = freshCounter();
  setPath(counter, b, b.targets[0]);
  for (let i = 0; i < 500; i++) {
    const v = draw(b, counter, rng);
    assert.equal(items.get(v.id)?.rarity, v.star);
    assert(counter.p5 < b.rate.hard && counter.fate <= b.cap);
  }
  series(state, b, b.targets[0], 10, false, true, rng);
}
assert.deepEqual(restore(JSON.stringify(state), all, items), state);
assert.throws(() => restore('{"version":1}', all, items));
const char = pick("character", "7.3"),
  weapon = pick("weapon", "7.3"),
  old = pick("weapon", "2.0"),
  special = pick("memory", "6.7"),
  q = pick("chronicled", "7.2");
assert.equal(pick("weapon", "1.6").cap, 0);
assert.equal(old.cap, 2);
assert.equal(weapon.cap, 1);
assert.equal(q.channel, special.channel);
const a = freshCounter();
setPath(a, char, char.targets[0]);
a.p5 = 89;
assert(draw(char, a, () => 0.9).miss);
assert(a.g5);
a.p5 = 89;
assert.equal(draw(char, a, () => 0.9).id, a.path);
setPath(a, old, old.targets[0]);
for (let i = 0; i < 3; i++) {
  a.p5 = 79;
  draw(old, a, () => 0.99);
  assert.equal(a.fate, [1, 2, 0][i]);
}
setPath(a, weapon, weapon.targets[0]);
a.p5 = 79;
draw(weapon, a, () => 0.98);
assert.equal(a.fate, 1);
setPath(a, weapon, weapon.targets[1]);
assert.equal(a.fate, 0);
assert(a.g5);
const b = freshCounter();
setPath(b, special, special.targets.at(-1));
b.p5 = 89;
assert(draw(special, b, () => 0.8).miss);
assert.equal(b.fate, 1);
b.p5 = 55;
setPath(b, q, q.targets[0]);
assert.equal(b.fate, 0);
assert.equal(b.p5, 55);
assert.equal(odds(char, { p5: 73, p4: 0 }).five, 0.066);
const paid = fresh();
paid.stones.pink = 1;
paid.stones.gems = 1440;
series(paid, char, char.targets[0], 10, true, true, rng);
assert.equal(paid.stones.gems, 0);
assert.throws(() => series(paid, char, char.targets[0], 1, true, true, rng));
assert.equal(
  experiment(char, char.targets[0], 500, 180, true, rng).hits.length,
  500,
);
console.log("PASS", all.length, "wish options", all.length * 500, "pulls");
