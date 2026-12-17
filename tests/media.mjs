import fs from "node:fs";
import assert from "node:assert/strict";
import { makeIndex, types, dedicated, trailer, episode, officialPV } from "../labs/film-index.mjs";
const load = (k) =>
  JSON.parse(
    fs.readFileSync(new URL("../data/" + k + ".json", import.meta.url)),
  );
const { characters } = load("characters"),
  videos = load("official-media");
const idx = makeIndex(videos, characters);
assert.equal(videos.length, new Set(videos.map((x) => x.id)).size);
for (const v of videos) {
  assert.match(v.id, /^[A-Za-z0-9_-]{11}$/);
  assert(v.title && types.includes(v.type));
  assert(
    Array.isArray(v.characters) &&
      new Set(v.characters).size === v.characters.length,
  );
  if (!["バージョンPV", "ストーリー"].includes(v.type))
    assert(v.characters.length, v.title);
  if (dedicated(v)) assert(["トレーラー", "エピソード"].includes(v.format));
  for (const id of v.characters) {
    const c = idx.byId.get(id);
    assert(c, v.title);
    assert(idx.search({ id }).includes(v));
    if (dedicated(v)) {
      assert((v.originalTitle || v.title).includes(c.name), v.title);
      if (v.originalTitle) assert.match(v.classificationSource, /^https:\/\//);
    }
  }
}
const ids = characters.map((c) => c.id);
const linked = ids.filter((id) => idx.search({ id }).length);
assert(linked.length >= 128);
for (const id of ids)
  if (!linked.includes(id))
    console.warn("公式映像の追加候補", id, idx.byId.get(id).name);
for (const c of characters) {
  const id = c.id;
  assert.deepEqual(idx.search({ query: c.name }), idx.search({ id }), c.name);
  assert.deepEqual(
    idx.search({ id, type: "キャラPV" }),
    idx.search({ id }).filter(dedicated),
  );
}
const works = (q) => idx.search({ query: q }).map((v) => v.title);
assert(works("りね").every((t) => !t.includes("リネット")));
assert(works("フリーナ").some((t) => t.includes("劇中人")));
assert(works("シグウィン").some((t) => t.includes("ヌヴィレット")));
assert(!works("ヌヴィレット").some((t) => t.includes("シグウィン")));
assert(!idx.search({ id: "unknown" }).length);
assert.equal(linked.length, characters.length);
assert(idx.search({ id: "10000026", type: "キャラPV" }).some(v => v.id === "qgIVrMfs-r4"));
assert(idx.search({ query: "護法仙衆夜叉録" }).some(v => v.id === "qgIVrMfs-r4"));
assert(idx.search({ query: "エピソード 魈" }).some(v => v.id === "qgIVrMfs-r4"));
assert(!idx.search({ id: "10000026", type: "実戦紹介" }).some(v => v.id === "qgIVrMfs-r4"));
assert(!idx.search({ id: "10000003", type: "キャラPV" }).length);
assert.equal(idx.findCharacters("ジン")[0].id, "10000003");
assert(idx.full.length >= 78 && idx.featured.length >= 111);
console.log(
  "PASS official videos",
  videos.length,
  linked.length,
  "linked",
  idx.full.length,
  "PV",
  idx.featured.length,
  "including demos",
);

assert.equal(videos.filter(trailer).length,111);
assert.equal(videos.filter(episode).length,67);
for (const rarity of [4,5]) for(const v of idx.search({type:"キャラトレーラー",rarity})) assert(v.characters.some(k=>idx.byId.get(k).rarity===rarity));
assert(idx.search({type:"キャラトレーラー",id:"10000026"}).some(v=>v.id==="-tCIg3NQh6Y"));
assert(idx.search({type:"エピソード",id:"10000026"}).some(v=>v.id==="qgIVrMfs-r4"));
assert(idx.search({type:"公式PV"}).every(v=>officialPV(v)&&!v.short));
assert(idx.search({type:"公式PV"}).some(v=>v.id==="7FEl4aRKtOE"));
assert(!idx.search({type:"公式PV",rarity:5}).length);

const versionList=load("event-history").versions;
const versionPV=videos.filter(v=>v.type==="バージョンPV"&&!v.short);
assert.equal(versionPV.length,versionList.length);
assert.equal(new Set(versionPV.map(v=>v.version)).size,versionList.length);
for(const ver of versionList){const v=versionPV.find(v=>v.version===ver.version);assert(v,ver.version);assert.equal(v.versionTitle,ver.title);assert(v.linkSource&&v.verification);assert(idx.search({type:"公式PV"}).includes(v));}
assert.equal(versionPV.find(v=>v.id==="wTL5hRtmWjM").version,"6.3");
assert.equal(versionPV.find(v=>v.id==="V30u55XoYrE").version,"6.4");
assert.equal(idx.search({type:"公式PV"}).length,57);

const debut=load("gacha-history").debut, grouped=makeIndex(videos,characters,debut);
assert.equal(characters.filter(c=>debut[c.id]?.version).length,126);
assert.equal(characters.filter(c=>!debut[c.id]?.version).length,2);
assert(grouped.search({version:"unknown",id:"10000117-11701"}).length>0);
assert.equal(grouped.search({type:"公式PV",version:"5.x"}).length,9);
assert.equal(grouped.search({type:"公式PV",version:"5.0"}).length,1);
for(const v of grouped.search({type:"キャラトレーラー",version:"5.x",rarity:"4"}))assert(v.characters.some(id=>debut[id]?.version.startsWith("5.")&&idx.byId.get(id).rarity===4));
assert(grouped.search({type:"キャラトレーラー",version:"5.x"}).length>0);
assert(grouped.search({type:"キャラトレーラー",version:"1.x",id:"10000026"}).length>0);
assert(!grouped.search({type:"キャラトレーラー",version:"5.x",id:"10000026"}).length);
