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

const extras = data("archive-extras");
const posts = new Set(),
  slugs = new Set(),
  models = new Set(),
  portraits = new Set();
let birthdays = 0;
for (const [id, extra] of Object.entries(extras)) {
  const x = rows.find((x) => x.id === id);
  assert(x, id);
  assert.match(extra.roster, /^[a-z0-9-]+$/);
  assert(!slugs.has(extra.roster));
  slugs.add(extra.roster);
  const m = extra.model;
  if (m) {
    assert.match(m.uid, /^[a-f0-9]{32}$/);
    assert(
      m.url.startsWith("https://sketchfab.com/3d-models/") &&
        m.url.endsWith(m.uid),
    );
    assert(
      m.poster.startsWith(
        "https://media.sketchfab.com/models/" + m.uid + "/thumbnails/",
      ),
    );
    assert(m.creator && m.author.startsWith("https://sketchfab.com/"));
    models.add(m.uid);
  }
  const pics = gallery(x, details[id], [], extra);
  if (extra.portrait) {
    assert.match(extra.portrait, /^https:\/\/[\w-]+\.hoyoverse\.com\//);
    assert(
      pics.some((p) => p.section === "portrait" && p.url === extra.portrait),
    );
    portraits.add(extra.portrait);
  }
  if (extra.birthdays) birthdays++;
  const art = pics.filter((p) => p.section === "birthdays");
  assert.equal(art.length, extra.birthdays?.length || 0);
  for (const [i, b] of (extra.birthdays || []).entries()) {
    assert.match(b.post, /^\d+$/);
    assert(!posts.has(b.post));
    assert.match(b.url, /^https:\/\/upload-os-bbs\.hoyolab\.com\/upload\//);
    assert.equal(art[i].year, b.date.slice(0, 4));
    assert.equal(art[i].post, b.post);
    if (i) assert(b.date <= extra.birthdays[i - 1].date);
    posts.add(b.post);
  }
}
assert.equal(extras["10000005"].roster, "traveler-aether");
assert.equal(extras["10000007"].roster, "traveler-lumine");
const totals = [slugs.size, models.size, portraits.size, birthdays, posts.size];
assert.deepEqual(totals, [126, 13, 88, 111, 748]);
console.log(
  "PASS external models, embeds, portraits, birthday characters and illustrations",
  totals,
);
