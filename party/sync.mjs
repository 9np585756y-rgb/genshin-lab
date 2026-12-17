// Offline import from a reviewed genshin-db checkout. Never overwrite curated rows.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { execFileSync } from "node:child_process";
import { profiles, elements, roleNames, conversions } from "./profiles.mjs";
const {
  values: { source, write, id },
} = parseArgs({
  options: {
    source: { type: "string" },
    write: { type: "boolean" },
    id: { type: "string", multiple: true },
  },
});
const root = fileURLToPath(new URL("../", import.meta.url));
const read = (dir, key, optional = false) => {
  const path = join(dir, key + ".json");
  return optional && !fs.existsSync(path)
    ? {}
    : JSON.parse(fs.readFileSync(path, "utf8"));
};
const data = new Map();
const get = (k) => {
  const v = read(join(root, "data"), k);
  data.set(k, v);
  return v;
};
const roster = get("characters").characters,
  chars = get("ja-characters"),
  descriptions = get("ja-talents"),
  cons = get("ja-constellations"),
  growth = get("character-stats"),
  skills = get("talent-stats").items;
const dirty = new Set();
const overrides = read(root, "party/overrides");
for (const [key, v] of Object.entries(overrides)) {
  const [stat, rate, cap] = v.blessing || [];
  if (
    !/^1000\d{4}$/.test(key) ||
    v.roles?.some(
      (r) =>
        !Object.hasOwn(roleNames, r) &&
        !["hex", "moon", "support", "construct", "flex", "normal"].includes(r),
    ) ||
    v.specials?.some((s) => !Object.hasOwn(conversions, s)) ||
    (v.blessing &&
      (!["hp", "atk", "def", "em"].includes(stat) || !(rate > 0 && cap > 0)))
  )
    throw Error("登録内容を確認してください " + key);
  if (!v.profile) continue;
  const { name, en, rarity, weapon, element, iconKey } = v.profile;
  if (
    ["10000005", "10000007", "10000117", "10000118"].includes(key) ||
    !name ||
    !elements.includes(element) ||
    ![4, 5].includes(rarity) ||
    !["片手剣", "両手剣", "長柄武器", "法器", "弓"].includes(weapon) ||
    (iconKey && !/^\w+$/.test(iconKey))
  )
    throw Error("先行登録内容を確認してください " + key);
  const old = roster.find((c) => c.id === key);
  if (old) {
    if (old.name !== name || old.element !== element || old.rarity !== rarity)
      throw Error("先行登録のIDが既存のキャラと重複 " + key);
    continue;
  }
  const url = (prefix) =>
    iconKey
      ? "https://enka.network/ui/UI_AvatarIcon_" + prefix + iconKey + ".png"
      : "";
  roster.push({
    id: key,
    name,
    en: en || name,
    element,
    rarity,
    special: false,
    icon: url(""),
    fallback: url("Side_"),
  });
  dirty.add("characters");
  console.log("+ 先行登録", key, name);
}
const insert = (file, bucket, key, v) => {
  if (v && !Object.hasOwn(bucket, key)) {
    bucket[key] = v;
    dirty.add(file);
    console.log("+", key, file);
  }
};
if (source) {
  const dir = resolve(source),
    load = (k) => read(dir, k, true);
  const pics = load("image/characters"),
    base = load("stats/characters"),
    params = load("stats/talents");
  const pending = new Set(id);
  if (write && !id?.length)
    throw Error("公開済みの対象を --id 10000xxx で指定してください");
  const pick = (o, fields) =>
    Object.fromEntries(
      fields.filter((f) => o[f] != null).map((f) => [f, o[f]]),
    );
  for (const filename of fs
    .readdirSync(join(dir, "Japanese/characters"))
    .sort()) {
    if (!/^[a-z0-9_-]+\.json$/i.test(filename)) continue;
    const k = filename.slice(0, -5),
      j = load("Japanese/characters/" + k),
      key = String(j.id);
    if (
      !/^1000\d{4}$/.test(key) ||
      [10000005, 10000007, 10000117, 10000118].includes(j.id) ||
      (id && !id.includes(key)) ||
      !elements.includes(j.elementText) ||
      ![4, 5].includes(j.rarity) ||
      !j.name ||
      !j.weaponText
    )
      continue;
    if (Object.hasOwn(chars, k) && String(chars[k].id) !== key)
      throw Error("重複キー " + k);
    const old = roster.find((c) => c.id === key);
    if (
      old &&
      (old.element !== j.elementText ||
        old.name !== j.name ||
        old.rarity !== j.rarity)
    )
      throw Error("図鑑との差異 " + key + " " + j.name);
    if (Object.keys(chars).some((s) => s !== k && String(chars[s].id) === key))
      throw Error("ID重複 " + key);
    pending.delete(key);
    const icon = (name) =>
      /^UI_AvatarIcon_\w+$/.test(name)
        ? "https://enka.network/ui/" + name + ".png"
        : "";
    const urls = {
      icon: icon(pics[k]?.filename_icon),
      fallback: icon(pics[k]?.filename_sideIcon),
    };
    if (!old) {
      roster.push({
        id: key,
        name: j.name,
        en: load("English/characters/" + k).name || j.name,
        element: j.elementText,
        rarity: j.rarity,
        special: false,
        ...urls,
      });
      dirty.add("characters");
      console.log("+", key, j.name);
    } else
      for (const prop in urls)
        if (!old[prop] && urls[prop]) {
          old[prop] = urls[prop];
          dirty.add("characters");
        }
    insert(
      "ja-characters",
      chars,
      k,
      pick(j, [
        "id",
        "name",
        "title",
        "description",
        "weaponText",
        "region",
        "affiliation",
        "birthday",
        "constellation",
        "substatText",
        "cv",
        "gender",
        "costs",
      ]),
    );
    const t = load("Japanese/talents/" + k),
      c = load("Japanese/constellations/" + k);
    const extract = (raw, re) => ({
      id: raw.id,
      name: raw.name,
      ...Object.fromEntries(
        Object.keys(raw)
          .filter((n) => re.test(n) && raw[n])
          .map((n) => [n, pick(raw[n], ["name", "description"])]),
      ),
    });
    const combats = ["combat1", "combat2", "combat3"];
    if (combats.every((n) => t[n]?.name && t[n]?.description))
      insert(
        "ja-talents",
        descriptions,
        k,
        extract(t, /^(combat|passive)\d+$/),
      );
    if ([1, 2, 3, 4, 5, 6].every((n) => c["c" + n]?.description))
      insert("ja-constellations", cons, k, extract(c, /^c[1-6]$/));
    const b = base[k];
    if (
      b?.base &&
      b.promotion &&
      b.specialized &&
      b.curve &&
      ["attack", "defense", "hp"].every(
        (s) => b.base[s] > 0 && growth.curve[90][b.curve[s]],
      )
    )
      insert("character-stats", growth.items, key, {
        name: j.name,
        label: j.substatText,
        statType: j.substatType,
        ...b,
      });
    if (
      combats.every(
        (n) =>
          t[n]?.name &&
          Array.isArray(t[n].attributes?.labels) &&
          params[k]?.[n] &&
          Object.values(params[k][n]).every(
            (a) => Array.isArray(a) && a.length && a.every(Number.isFinite),
          ),
      )
    )
      insert("talent-stats", skills, k, {
        name: j.name,
        skills: Object.fromEntries(
          combats.map((n) => [
            n,
            {
              name: t[n].name,
              labels: t[n].attributes.labels,
              parameters: params[k][n],
            },
          ]),
        ),
      });
  }
  if (pending.size)
    throw Error("対象が見つかりません " + [...pending].join(", "));
}
if (write) {
  for (const f of dirty) {
    const path = join(root, "data", f + ".json");
    const newline = fs.readFileSync(path, "utf8").endsWith("\n") ? "\n" : "";
    fs.writeFileSync(
      path + ".tmp",
      JSON.stringify(data.get(f), null, f === "characters" ? 2 : 0) + newline,
    );
    fs.renameSync(path + ".tmp", path);
  }
  execFileSync(process.execPath, [join(root, "party/prepare.cjs")]);
}
console.log(
  (write ? "更新" : "確認のみ") +
    " ・ 図鑑 " +
    roster.length +
    " 件 ／ 変更ファイル " +
    dirty.size +
    " 件（図鑑データ）",
);
const meta = read(root, "party/performance");
for (const v of profiles(roster, meta)) {
  if (v.special) continue;
  const k = v.trav
    ? v.talent
    : Object.keys(chars).find((n) => String(chars[n].id) === v.id);
  const missing = Object.entries({
    図鑑: !!k,
    画像: v.icon,
    基礎値: growth.items[v.id],
    天賦: descriptions[k],
    倍率: skills[k],
    命ノ星座: cons[k],
    役割: v.roles.length || overrides[v.id]?.roles?.length,
  })
    .filter(([, ok]) => !ok)
    .map(([field]) => field);
  if (missing.length)
    console.log(v.id, v.name, "未収録・要確認", missing.join("／"));
}
