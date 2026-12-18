import assert from "node:assert/strict";
import fs from "node:fs";
import { appearances, gallery } from "../labs/gallery.mjs";
const data = (k) => JSON.parse(fs.readFileSync("data/" + k + ".json"));
const rows = data("characters").characters,
  details = data("character-art").details,
  history = data("gacha-history");
const profileIds = new Set([
  ...Object.values(data("ja-characters")).map((p) => String(p.id)),
  ...Object.keys(data("profile-supplements").characters),
]);
let banners = 0,
  shared = 0;
const urls = new Set();
for (const x of rows) {
  assert(profileIds.has(x.id.split("-")[0]), x.name);
  const a = details[x.id],
    phases = appearances(history, x.id);
  assert(a.splash && x.icon && a.side, x.name);
  assert(a.card || x.special, x.name);
  if (a.namecard) assert(a.namecardIcon && a.namecardTitle);
  for (const c of a.costumes)
    assert(c.name && c.art && c.side && c.icon, x.name);
  const pics = gallery(x, a, phases);
  assert.equal(pics[0].url, a.splash);
  assert.equal(
    pics.filter((v) => v.section === "outfits").length,
    a.costumes.length,
  );
  assert(pics.every((p) => p.label && !p.label.includes("undefined")));
  for (const p of pics) if (p.section !== "skills") urls.add(p.url);
  for (const phase of phases) {
    assert(phase.banners.length, phase.id);
    assert.equal(
      pics.filter((v) => v.section === phase.id).length,
      phase.banners.length,
    );
    for (const b of phase.banners)
      assert(
        !b.character || b.character === x.id || phase.four?.includes(x.id),
      );
    if (x.rarity === 4) {
      shared++;
      const original = history.phases.find((p) => p.id === phase.id);
      assert.deepEqual(phase.banners, original.banners);
    }
    banners += phase.banners.length;
  }
}
assert.equal(rows.length, 128);
assert.equal(urls.size, 1050);
assert.equal(shared, 330);
assert.match(details["10000058"].namecard, /Yae1_P/);
assert.match(details["10000061"].namecard, /Kirara_P/);
assert.match(details["10000044"].namecardIcon, /Pic_Xinyan/);
for (const id of ["10000005", "10000007"]) {
  assert.equal(details[id].costumes[0].name, "新たなる天地");
  assert(
    gallery(
      rows.find((x) => x.id === id),
      details[id],
      [],
    ).some((p) => p.label === "水・元素スキル"),
  );
}
for (const file of fs.readdirSync(".").filter((n) => n.endsWith(".html"))) {
  const html = fs.readFileSync(file, "utf8");
  const rev = html.match(/labs\/nav\.js\?v=(\d+)/)?.[1];
  assert(rev && html.includes("Ver." + rev), file);
}
console.log(
  "PASS gallery",
  rows.length,
  "characters",
  urls.size,
  "unique primary URLs",
  shared,
  "four-star phases",
  banners,
  "banner appearances",
);
