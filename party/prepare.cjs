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
      desc: desc || "役割・個別効果は未検証",
      cost: q?.parameters[code]?.[0],
      talent: name,
    };
  }
}
// An early profile yields to the archive as soon as those fields exist.
for (const [id, v] of Object.entries(require("./overrides.json"))) {
  const { roles, specials, blessing, desc, profile } = v;
  const entry = out[id] || { weapon: profile?.weapon };
  out[id] = {
    ...entry,
    roles,
    specials,
    blessing,
    desc:
      desc ||
      (entry.desc && !entry.desc.includes("未検証")
        ? entry.desc
        : profile?.desc) ||
      "役割・個別効果は未検証",
  };
}
require("fs").writeFileSync(
  __dirname + "/performance.json",
  "{\n" +
    Object.entries(out)
      .map(([k, v]) => JSON.stringify(k) + ":" + JSON.stringify(v))
      .join(",\n") +
    "\n}\n",
);
