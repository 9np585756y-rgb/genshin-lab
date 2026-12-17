// Exercise an incomplete release and a later data refresh on an isolated copy.
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { profiles } from "../party/profiles.mjs";
import { buildStats } from "../party/damage.mjs";
import { defaults } from "../party/build.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const tmp = fs.mkdtempSync(join(tmpdir(), "party-intake-"));
const read = (k) => JSON.parse(fs.readFileSync(join(tmp, k + ".json"), "utf8"));
const put = (k, v) => {
  const file = join(tmp, k + ".json");
  fs.mkdirSync(dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(v));
};
try {
  for (const dir of ["party", "data"])
    fs.cpSync(join(root, dir), join(tmp, dir), { recursive: true });
  const id = "10009999",
    name = "動作検証",
    key = "fixture";
  const run = (...args) =>
    execFileSync(
      process.execPath,
      ["party/sync.mjs", "--source", "feed", "--id", id, ...args],
      { cwd: tmp, encoding: "utf8" },
    );
  const roster = () => read("data/characters").characters;
  const before = roster();
  const first = read("party/overrides");
  const quick = {
    profile: { name, en: "Test", rarity: 5, weapon: "片手剣", element: "氷" },
  };
  put("party/overrides", { ...first, [id]: quick });
  const early = (...args) =>
    execFileSync(process.execPath, ["party/sync.mjs", ...args], {
      cwd: tmp,
      encoding: "utf8",
    });
  early();
  assert.deepEqual(roster(), before);
  early("--write");
  assert.equal(roster().at(-1).name, name);
  assert.equal(read("party/performance")[id].weapon, "片手剣");
  const pre = roster();
  const ja = read("data/ja-characters").odette;
  put("feed/Japanese/characters/" + key, {
    ...ja,
    id: Number(id),
    name,
    rarity: 5,
    elementText: "氷",
    substatType: "FIGHT_PROP_CRITICAL_HURT",
  });
  run();
  assert.deepEqual(roster(), pre);
  assert.match(run("--write"), /動作検証 未収録・要確認 .*倍率/);
  const get = () =>
    profiles(roster(), read("party/performance")).find((x) => x.id === id);
  const db = () => ({
    chars: read("data/character-stats"),
    weaponStats: read("data/weapon-stats"),
    weapons: read("data/weapons").items,
    sets: read("data/artifacts").items,
    talents: read("data/talent-stats").items,
    consts: read("data/ja-constellations"),
  });
  const evaluate = () => {
    const x = get();
    return buildStats(db(), x, [x], defaults);
  };
  assert.match(get().desc, /未検証/);
  assert.equal(evaluate().value, null);
  const sk = read("data/talent-stats").items.odette.skills,
    ts = read("data/ja-talents").odette;
  const parameters = {};
  for (const [k, v] of Object.entries(sk)) {
    ts[k].attributes = { labels: v.labels };
    parameters[k] = v.parameters;
  }
  const { base, curve, specialized, promotion } = read("data/character-stats")
    .items[10000150];
  put("feed/stats/characters", {
    fixture: { base, curve, specialized, promotion },
  });
  put("feed/stats/talents", { fixture: parameters });
  put("feed/Japanese/talents/" + key, { ...ts, name });
  put("feed/Japanese/constellations/" + key, {
    ...read("data/ja-constellations").odette,
    name,
  });
  put("feed/image/characters", {
    fixture: { filename_icon: "UI_AvatarIcon_Test" },
  });
  put("party/overrides", {
    ...first,
    [id]: {
      desc: "テスト",
      roles: ["sub"],
      specials: ["星電導"],
      blessing: ["atk", 0.007, 14],
    },
  });
  run("--write");
  assert.equal(get().desc, "テスト");
  assert.deepEqual(get().specials, ["星電導"]);
  assert(evaluate().value.avg > 0);
  assert.match(run("--write"), /変更ファイル 0 件/);
  assert.equal(roster().length, before.length + 1);
  assert.deepEqual(roster().slice(0, -1), before);
  assert.equal(read("data/character-stats").items[id].name, name);
  console.log(
    "PASS dry run, partial character, growth + talents + constellation + image refresh, metadata and repeat import",
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
