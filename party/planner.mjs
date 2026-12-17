import { limits, roleNames, conversions } from "./profiles.mjs?v=0.16-r2";
import { inspect, reactions } from "./rules.mjs?v=0.16-r2";
const sample = (a) => a[Math.floor(Math.random() * a.length)];
const unique = (a) => [...new Set(a)];
export const modes = {
  any: "完全ランダム",
  rx: "元素反応を重視",
  fit: "相性を重視",
  four: "★4限定",
  five: "★5限定",
  cheap: "低コスト",
  core: "指定キャラ中心",
  target: "指定反応中心",
};
export const matches = (a, r) =>
  a.rx.some(
    (x) =>
      x.name === r ||
      (["拡散", "結晶"].includes(r) &&
        x.name.endsWith(r) &&
        !conversions[x.name]),
  );
function quality(a) {
  const r = a.roles;
  return (
    4 * !!r.main.length +
    4 * !!r.heal.length +
    2 * !!r.shield.length +
    3 * !!r.sub.length +
    2 * !!r.buff.length +
    !!r.shred.length +
    2 * !!a.rx.length +
    Math.min(2, r.apply.length) -
    4 * a.conflict -
    a.risk.length -
    2 * a.missed.length +
    2 * a.checks.filter((x) => x.ok).length -
    a.issues.length
  );
}
const costly = (x) => x.rarity === 5 && !x.trav && x.n !== 62;
export function roll(slots, all, mode, core, target) {
  const base = slots.map((x) => (x?.lock ? x : null));
  if (base.every(Boolean))
    throw Error("4枠すべて固定中です。再抽選する枠の固定を外してください。");
  const accept = (x) =>
    !x.special &&
    (mode !== "four" || x.rarity === 4) &&
    (mode !== "five" || x.rarity === 5);
  if (mode === "core") {
    let x = all.find((x) => x.key === core);
    if (!x) throw Error("中心キャラを選択してください。");
    const prev = slots.find((v) => v?.key === core);
    if (!prev?.lock) {
      if (base.some((y) => y?.unit === x.unit))
        throw Error("固定した旅人と中心キャラが重複しています。");
      base[prev ? slots.indexOf(prev) : base.indexOf(null)] = prev || x;
    }
  }
  if (base.filter(Boolean).some((x) => !accept(x)))
    throw Error(
      "固定中のキャラと抽選条件が競合しています。特殊枠は抽選対象外です。",
    );
  if (mode === "cheap" && base.filter((x) => x && costly(x)).length > 1)
    throw Error("低コストは旅人・アーロイを除く★5が1人までです。");
  const pool = all.filter(accept);
  const goal = mode === "target" ? target : null;
  let best,
    score = -Infinity;
  for (let tryNo = 0; tryNo < 350; tryNo++) {
    let p = base.slice();
    while (p.includes(null)) {
      const active = p.filter(Boolean);
      const req = active.map((x) => limits[x.n]?.[0]).filter(Boolean);
      const lacks = [...(goal ? reactions[goal] : ""), ...req.join("")].find(
        (e) => !active.some((x) => x.e === e),
      );
      const needsConversion =
        conversions[goal] && !active.some((x) => x.specials.includes(goal));
      const needAura =
        ["拡散", "結晶"].includes(goal) &&
        !active.some((x) => "水炎氷雷".includes(x.e));
      const eligible = pool.filter(
        (x) =>
          !active.some((y) => x.unit === y.unit) &&
          req.every((es) => es.includes(x.e)) &&
          (!limits[x.n] || active.every((v) => limits[x.n][0].includes(v.e))) &&
          (mode !== "cheap" || !costly(x) || !active.some(costly)) &&
          (needsConversion
            ? x.specials.includes(goal)
            : lacks
              ? x.e === lacks
              : !needAura || "水炎氷雷".includes(x.e)),
      );
      if (!eligible.length) break;
      const unit = sample(unique(eligible.map((x) => x.unit)));
      p[p.indexOf(null)] = sample(eligible.filter((x) => x.unit === unit));
    }
    if (p.includes(null)) continue;
    const a = inspect(p);
    if (
      a.fail.length ||
      p.some(
        (x) => x.specials.length && !x.specials.some((r) => matches(a, r)),
      ) ||
      (["超開花", "烈開花"].includes(goal) &&
        p.some((x) => x.n === 122) &&
        p.filter((x) => x.roles.includes("moon")).length >= 2) ||
      (goal && !matches(a, goal)) ||
      (mode === "rx" && !a.rx.length)
    )
      continue;
    if (p.every((x, i) => slots[i]?.key === x.key)) continue;
    if (mode === "any") return p;
    const value =
      quality(a) +
      Math.random() * 4 +
      (mode === "rx" ? Math.min(a.rx.length, 5) * 3 : 0);
    if (value > score) {
      best = p;
      score = value;
    }
    if (tryNo >= 69 && best) break;
  }
  if (!best)
    throw Error(
      "条件に合う別の編成が見つかりません。固定枠・指定反応・月や星の変換条件・専用天賦の元素制限を確認してください。",
    );
  return best;
}
export function suggest(slots, all, a) {
  const rows = [];
  if (!a.team.length) return rows;
  for (let i = 0; i < 4; i++) {
    const old = slots[i];
    if (
      old?.lock ||
      (slots.includes(null) &&
        i !== slots.indexOf(null) &&
        (!old || !a.fail.length))
    )
      continue;
    for (const x of all) {
      if (x.special || slots.some((y) => y?.unit === x.unit)) continue;
      const next = slots.slice();
      next[i] = x;
      const b = inspect(next);
      if (b.fail.some((f) => !a.fail.some((v) => v.title === f.title)))
        continue;
      const gain = a.missed.filter((f) =>
        b.checks.some((v) => v.ok && v.title === f.title),
      );
      if (old && slots.includes(null) && !gain.length) continue;
      const add = Object.keys(roleNames).filter(
        (k) => b.roles[k].length && !a.roles[k].length,
      );
      let reasons = gain.map((v) => v.title + "を達成");
      if (a.conflict && !b.conflict) reasons.push("出場競合を緩和");
      if (a.risk.some((t) => b.team.includes(t) && !b.risk.includes(t)))
        reasons.push("爆発の回転を補助");
      reasons.push(...add.map((k) => roleNames[k] + "を追加"));
      let newRx = b.rx.filter((r) => !a.rx.some((v) => v.name === r.name));
      if (newRx.length)
        reasons.push(newRx.map((v) => v.name).join("・") + "が可能");
      if (!reasons.length) continue;
      let value =
        quality(b) -
        quality(a) +
        gain.length * 4 +
        newRx.length * 0.4 +
        add.length * 0.3;
      if (old && (limits[old.n] || old.specials.length)) value -= 4;
      if (value <= 0) continue;
      rows.push({
        x,
        i,
        old,
        value,
        reasons,
        lost: Object.keys(roleNames)
          .filter((k) => a.roles[k].length && !b.roles[k].length)
          .map((k) => roleNames[k]),
      });
    }
  }
  rows.sort((a, b) => b.value - a.value);
  let picks = [];
  for (let rank of [4, 5, 4, 5]) {
    const v = rows.find(
      (r) => r.x.rarity === rank && !picks.some((t) => t.x.unit === r.x.unit),
    );
    if (v) picks.push(v);
  }
  return picks.sort((a, b) => b.value - a.value);
}
