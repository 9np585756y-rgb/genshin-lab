import {
  pieces,
  fields,
  damageTypes,
  levelFactors,
  sanitize,
} from "../party/build.mjs?v=0.20";
export const blank = () => ({ version: 1, chars: {}, weapons: [], arts: [] });
export const stats = [
  "hpFlat",
  "hpPct",
  "atkFlat",
  "atkPct",
  "defFlat",
  "defPct",
  "em",
  "er",
  "cr",
  "cd",
];
export const label = (k) => fields[k]?.[0] ?? k + "ダメージ %";
export const slots = {
  goblet: "cup",
  circlet: "hat",
  flower: "flower",
  plume: "plume",
  sands: "sands",
};
export const mains = (k) =>
  pieces[slots[k]].slice(1).concat(k === "circlet" ? ["heal"] : []);
export const phases = ["育成予定", "育成中", "育成済み"];
export const maxLv = (w) => (w.rarity < 3 ? 70 : 90);
export const uncap = (x) => (x.special || x.n === 62 ? 0 : 6);
export function parse(raw, db) {
  const s = JSON.parse(raw);
  const ok = (v) => {
    if (!v) throw Error("所持データの形式・数値・装備先を確認してください。");
  };
  const int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
  ok(
    s?.version === 1 &&
      s.chars &&
      typeof s.chars === "object" &&
      !Array.isArray(s.chars) &&
      Array.isArray(s.weapons) &&
      Array.isArray(s.arts),
  );
  for (const [id, x] of Object.entries(s.chars)) {
    const c = db.chars.get(id);
    ok(
      c &&
        int(x.level, 1, 100) &&
        int(x.c, 0, uncap(c)) &&
        phases.includes(x.phase) &&
        ["normal", "skill", "burst"].every((k) => int(x[k], 1, 10)) &&
        db.all.some((p) => p.id === id && p.e === x.element),
    );
  }
  const equipped = new Set();
  for (const group of ["weapons", "arts"])
    for (const row of s[group]) {
      const { id, owner } = row,
        object = db[group].get(id);
      ok(
        object &&
          typeof owner === "string" &&
          (!owner || Object.hasOwn(s.chars, owner)),
      );
      if (owner) {
        const key = owner + ":" + (group === "weapons" ? "weapon" : row.slot);
        ok(!equipped.has(key));
        equipped.add(key);
      }
      if (group === "weapons")
        ok(
          int(row.wl, 1, maxLv(object)) &&
            int(row.refine, 1, 5) &&
            (!owner || object.type === db.chars.get(owner).weapon),
        );
      else {
        ok(
          object.pieces.some((x) => x.key === row.slot) &&
            mains(row.slot).includes(row.main) &&
            object.rarities.includes(row.rarity) &&
            int(row.level, 0, [0, 4, 4, 12, 16, 20][row.rarity]),
        );
        ok(Array.isArray(row.sub) && row.sub.length <= 4);
        const seen = new Set([row.main]);
        for (const [k, n] of [[row.main, row.value], ...row.sub]) {
          ok(Number.isFinite(n) && n > 0 && n <= (fields[k]?.[1] ?? 100));
        }
        for (const [k] of row.sub) {
          ok(stats.includes(k) && !seen.has(k));
          seen.add(k);
        }
      }
    }
  return s;
}
export function virtual(s, db) {
  const data = blank();
  for (const [id, r] of Object.entries(s?.bag || {})) {
    if (!Number.isSafeInteger(r?.count) || r.count < 1) continue;
    if (db.chars.has(id))
      data.chars[id] = {
        level: 1,
        normal: 1,
        skill: 1,
        burst: 1,
        element: db.chars.get(id).e,
        c: Math.min(uncap(db.chars.get(id)), r.count - 1),
        phase: phases[0],
      };
    if (db.weapons.has(id))
      data.weapons.push({
        id,
        owner: "",
        wl: 1,
        refine: Math.min(5, r.count),
        count: r.count,
      });
  }
  return data;
}
export function canForm(team, s) {
  return (
    team.members.length === 4 &&
    team.members.every((x) => Object.hasOwn(s.chars, x.id))
  );
}
export function members(ids, s) {
  const warnings = new Set();
  const rows = ids.map((id) => {
    const { c, element, phase, ...build } = s.chars[id],
      w = s.weapons.find((x) => x.owner === id);
    if (w) Object.assign(build, { weapon: +w.id, wl: w.wl, refine: w.refine });
    const counts = new Map();
    for (const a of s.arts.filter((x) => x.owner === id)) {
      counts.set(a.id, (counts.get(a.id) || 0) + 1);
      for (const [k, n] of [[a.main, a.value], ...a.sub]) {
        if (k === "heal") {
          warnings.add("与える治療効果は計算対象外です");
          continue;
        }
        if (damageTypes.includes(k)) {
          build.panelElement = k;
          build.panelBonus = n;
        } else build[k] = (build[k] || 0) + n;
      }
    }
    const sets = [...counts].flatMap(([id, n]) =>
      Array(Math.floor(n / 2)).fill(+id),
    );
    build.setA = sets[0] || 0;
    build.setB = sets[1] || 0;
    if (!Object.hasOwn(levelFactors, build.level)) {
      const original = build.level;
      build.level = Math.max(
        ...Object.keys(levelFactors)
          .map(Number)
          .filter((n) => n <= original),
      );
      warnings.add(
        "計算対応レベルに合わせてLv." +
          original +
          " → Lv." +
          build.level +
          "で試算します",
      );
    }
    return { id, c, element, build: sanitize(build) };
  });
  while (rows.length < 4) rows.push(null);
  return { rows, warnings: [...warnings] };
}
