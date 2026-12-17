// node scripts/world.cjs path/to/genshin-db/src/min/data.min.json
const fs = require("node:fs"),
  path = require("node:path");
const d = require(path.resolve(process.argv[2])).data.Japanese;
const read = (k) => require("../data/" + k + ".json");
const values = Object.values,
  unique = (v) => [...new Set(v)];
const costs = (c) =>
  unique(
    values(c || {})
      .flat()
      .map((x) => x.id)
      .filter((x) => x !== 202),
  );
const ids = new Set(
  [...values(read("ja-characters")), ...read("weapons").items].flatMap((x) =>
    costs(x.costs),
  ),
);
const talents = {};
for (const [k, t] of Object.entries(d.talents)) {
  const id = read("ja-characters")[k]?.id;
  if (!id && !k.startsWith("traveler")) continue;
  const materials = costs(t.costs);
  for (const m of materials) ids.add(m);
  talents[id || k] = materials;
}
const areas = {},
  domains = {},
  bosses = [],
  materials = {};
for (const x of values(d.geographies))
  if (x.regionName && x.areaName)
    (areas[x.regionName] ??= new Set()).add(x.areaName);
for (const k of Object.keys(areas))
  areas[k] = [...areas[k]].sort((a, b) => a.localeCompare(b, "ja"));
for (const x of values(d.domains)) {
  if (x.domainType === "UI_ABYSSUS_RELIC") continue;
  const group = (domains[x.entranceName] ??= { region: x.regionName, ids: [] });
  group.ids = unique([
    ...group.ids,
    ...x.rewardPreview.map((o) => o.id).filter((i) => ids.has(i)),
  ]);
}
for (const x of values(d.enemies)) {
  if (x.monsterType !== "MONSTER_BOSS") continue;
  const drops = x.rewardPreview
    .filter((o) => Math.floor(o.id / 1000) === 113)
    .map((o) => o.id);
  drops.forEach((i) => ids.add(i));
  const weekly = x.rewardPreview.some((o) => o.id === 102 && o.count === 300);
  bosses.push({ name: x.name, weekly, ids: drops });
}
for (const m of values(d.materials))
  if (ids.has(m.id) || m.typeText?.includes("特産"))
    materials[m.id] = [
      m.name,
      m.typeText,
      m.sources.filter((s) => !/[{}<>]|採集ポイントへ/.test(s)),
    ];
fs.writeFileSync(
  "data/world.json",
  JSON.stringify({ areas, domains, bosses, materials, talents }) + "\n",
);
