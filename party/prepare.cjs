// Run node party/prepare.cjs after updating the archive.
const get = (name) => require("../data/" + name + ".json");
const ja = get("ja-characters"),
  builds = get("builds").characters,
  stats = get("talent-stats").items,
  talents = get("ja-talents");
const out = {};
for (const c of get("characters").characters) {
  let k = Object.keys(ja).find((k) => ja[k].id == c.id);
  if (!k) continue;
  let traveler = c.element === "可変";
  for (const name of traveler
    ? Object.keys(talents).filter((k) => k.startsWith("traveler"))
    : [k]) {
    let q = stats[name]?.skills?.combat3;
    let code = q?.labels
      .find((x) => x.startsWith("元素エネルギー|"))
      ?.match(/param\d+/)?.[0];
    let e = {
      anemo: "風",
      cryo: "氷",
      pyro: "炎",
      hydro: "水",
      geo: "岩",
      dendro: "草",
      electro: "雷",
    }[name.slice(8)];
    let desc = builds[c.id]?.builds
      .filter((b) => !traveler || b.role.startsWith(e))
      .map((b) => b.role)
      .join(" / ");
    out[traveler ? name : c.id] = {
      weapon: ja[k].weaponText,
      region: ja[k].region,
      desc,
      cost: q?.parameters[code]?.[0],
      talent: name,
    };
  }
}
// Ver.7.3 official release notes, pending the next Japanese data refresh.
out[10000147] ??= {
  weapon: "両手剣",
  desc: "星電導支援・掃討モードで出場火力（詳細未収録）",
};
out[10000149] ??= {
  weapon: "弓",
  desc: "星電導・星拡散の出場／控え火力（詳細未収録）",
};
require("fs").writeFileSync(
  __dirname + "/performance.json",
  "{\n" +
    Object.entries(out)
      .map(([k, v]) => JSON.stringify(k) + ":" + JSON.stringify(v))
      .join(",\n") +
    "\n}\n",
);
