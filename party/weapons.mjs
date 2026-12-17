// Values come from the selected refinement in data/weapons.json. The index
// selects a percentage in description order, including threshold percentages.
const toggles = {
  11301: ["水・氷付着中の敵", "dmg"],
  12302: ["炎・雷付着中の敵", "dmg"],
  15301: ["水・炎付着中の敵", "dmg"],
  14301: ["水・雷付着中の敵", "dmg"],
  12405: ["水・雷付着中の敵", "dmg"],
  11410: ["被弾による無効期間外", "dmg"],
  11422: ["紙傘の邪気を付与した敵", "dmg"],
  11416: ["風の発生後8秒", "atkPct", 1],
  11425: ["スキル発動後15秒", "atkPct"],
  11426: ["スキル発動後5秒", "er", 1],
  11431: ["スキル発動後15秒", "defPct"],
  13431: ["スキル発動後15秒", "defPct"],
  14415: ["スキル発動後10秒", "er"],
  12425: ["治療を受けた後8秒", "atkPct"],
  15425: ["治療を受けた後8秒", "dmg"],
  15406: ["重撃が弱点に命中後10秒", "atkPct", 1],
  15413: ["スキル発動後6秒", "atkPct"],
  15424: ["陽炎の矢の効果中", "重撃", 1],
  12431: ["炎関連反応の後8秒", "スキル"],
  14425: ["スキル発動後15秒", "elemental"],
  15514: ["拡散・星拡散の後12秒", "atkPct"],
  11518: ["爆発命中後3秒", "atkPct", 1],
  13514: ["甘美なメロディー発動中", "atkPct", 2],
  13515: ["スキル・爆発の発動後20秒", "atkPct"],
  13516: ["荒涼たる挽歌の効果中", "cd", 1],
};
const stacked = {
  11515: ["命の契約増加", 3, "dmg", 1],
  11510: ["消費した波穂", 2, "通常", 1],
  11513: ["自身のHP変動", 3, "スキル"],
  11520: ["湖色の哀しみ", 3, "atkPct"],
  12512: ["契印", 2, "スキル", 1],
  12513: ["懸木の祝福", 6, "スキル 爆発"],
  12515: ["四風の詩", 4, "dmg", 1],
  13505: ["攻撃命中", 7, "atkPct"],
  13513: ["燃焼・草攻撃", 2, "dmg", 1],
  14502: ["出場中の4秒ごと", 4, "elemental", 1],
  14509: ["神楽舞", 3, "スキル"],
  14513: ["HP変動", 3, "通常", 1],
  14516: ["盛夏", 4, "通常", 1],
  15502: ["飛翔0.1秒ごと", 5, "通常 重撃", 1],
  11406: ["通常・重撃命中", 4, "atkPct defPct"],
  12407: ["通常・重撃命中", 4, "atkPct defPct"],
  12409: ["与ダメージ強化", 5, "dmg"],
  13402: ["スキル発動", 2, "通常 重撃"],
  14407: ["元素反応後", 2, "elemental"],
  14426: ["通常・重撃命中", 3, "通常"],
  15410: ["待機で獲得した強化", 10, "dmg"],
  15430: ["照準0.5秒ごと", 6, "重撃", 1],
};
for (const id of [11404, 12404, 13408, 14404, 15404])
  stacked[id] = ["会心後の非会心命中", 5, "cr"];
export const shieldWeapons = [11504, 12504, 13504, 14504, 12511, 12402];
export const moreStacks = {
  ...stacked,
  11511: ["壮大な詩篇", 3],
  11424: ["スキル命中", 4],
  13507: ["円頓", 6],
  14417: ["盈虚", 5],
  15419: ["重撃命中", 2],
  15507: ["白夜極星", 4],
  15509: ["飛雷の巴紋", 3],
  ...Object.fromEntries(
    shieldWeapons.slice(0, 4).map((id) => [id, ["命中・盾ありで倍増", 5]]),
  ),
};
export const moreConditions = {
  ...Object.fromEntries(Object.entries(toggles).map(([id, v]) => [id, v[0]])),
  11415: "スピンドルの加算が有効",
  11512: "裁葉発動中",
  15511: "エンドレスハント発動中",
  13405: "近くに敵が2人以上（オフで2人未満）",
  14424: "5秒超の待機後・効果中",
  12418: "スキル命中・反応後8秒",
  13419: "元素反応後10秒",
  14431: "鍛冶の冠発動中",
  12432: "指定反応の後15秒",
  12514: "焚光発動中",
  12511: "スキル命中後8秒",
  11517: "スキル発動後12秒",
  14405: "通常攻撃命中後6秒",
  15412: "通常攻撃命中後5秒",
  14413: "通常攻撃命中後6秒",
  13512: "命の契約あり（30%未満）",
  14519: "初霞の彩り発動中",
  15517: "ペールクラウンの遺産が有効",
  12517: "侍女の掟（雷攻撃命中後15秒）が有効",
};
export const secondConditions = {
  12511: "被弾後8秒",
  11517: "元素エネルギーが0",
  14405: "スキル・爆発命中後6秒",
  15412: "スキル命中後5秒",
  14413: "重撃命中後6秒",
  13512: "命の契約が30%以上",
  14519: "薄暮の輝き発動中",
  12517: "侍女の掟が星電導で強化済み",
};
export const secondStacks = {
  11513: ["仲間のHP変動", 2],
  11424: ["爆発命中", 4],
};
export const percentages = (ref) =>
  (ref?.match(/[\d.]+(?=%)/g) || []).map(Number);
export const masteryValues = (ref) =>
  [...ref.matchAll(/元素熟知\+(\d+)/g)].map((m) => +m[1]);
export function energy(t) {
  const key = t.skill?.labels
    .find((l) => l.startsWith("元素エネルギー|"))
    ?.match(/param\d+/)?.[0];
  return t.skill?.parameters[key]?.[0] ?? 0;
}
export function equipmentEffects({
  id,
  x,
  team,
  kind,
  b,
  num: n,
  ref,
  effect,
  energyTotal,
}) {
  if (!ref) return;
  const on = b.weaponOn,
    second = b.weaponSecond,
    a = masteryValues(ref),
    k = Math.min(b.stacks, moreStacks[id]?.[1] || 0);
  const others = team.filter((y) => y.id !== x.id && !y.special);
  const same = others.filter((y) => y.e === x.e).length,
    different = others.length - same;
  const put = (key, v) => {
    if (v) effect(key, v);
  };
  if (on && toggles[id]) {
    const [, key, index = 0] = toggles[id];
    put(key, n[index]);
  }
  if (k && stacked[id]) {
    const [, , keys, index = 0] = stacked[id];
    for (const key of keys.split(" ")) put(key, n[index] * k);
  }
  if (shieldWeapons.slice(0, 4).includes(id))
    put("atkPct", n[1] * k * (b.shield ? 2 : 1));
  if ([12416, 13416, 15416].includes(id))
    put("爆発", Math.min(n[1], energyTotal * n[0]));
  if (id === 14511) {
    put("em", same * a[0]);
    put(x.e, different * n[0]);
  }
  if (id === 15512) put("atkPct", n[Math.min(3, same + 1)]);
  if (id === 15514 && different) {
    let j = Math.min(2, different);
    put("重撃", n[j]);
    put("爆発", n[j + 2]);
  }
  if (
    id === 13424 &&
    new Set(team.filter((y) => !y.special).map((y) => y.e)).size >= 3
  )
    put("em", a[0]);
  if (id === 13405) {
    put("atkPct", n[on ? 0 : 2]);
    if (on) put("defPct", n[1]);
  }
  if (id === 14501) put("elemental", n[0]);
  if (id === 15517 && on) put("atkPct", n[0]);
  if (id === 12517 && on && second) put("atkPct", n[2]);
  if (id === 15503) put("em", a[0]);
  if (id === 11503) put("dmg", n[0]);
  if (id === 12503) put("atkPct", n[0]);
  if (id === 11513) put("hpPct", n[1] * Math.min(2, b.extraStacks));
  if (id === 11424 && ["スキル", "爆発"].includes(kind))
    put("cr", kind === "スキル" ? k * n[1] : Math.min(4, b.extraStacks) * n[2]);
  if (id === 13505 && k === 7) put("dmg", n[1]);
  if (id === 13507) put("atkPct", k * n[1] * (b.offField ? 2 : 1));
  if (id === 13514 && b.offField) put("atkPct", n[1]);
  if (id === 14509 && k === 3) put("elemental", n.at(-1));
  if (id === 14513) put("重撃", k * n[2]);
  if (id === 14426) put("重撃", k * n[1]);
  if (id === 15507) {
    put("スキル", n[0]);
    put("爆発", n[0]);
    if (k) put("atkPct", n[k]);
  }
  if (id === 15509 && k)
    put("通常", Number(ref.match(/\+([\d.]+)\/([\d.]+)\/([\d.]+)%/)?.[k]));
  if (id === 12514 && on) {
    const m = b.nightsoul ? 1 + n[2] / 100 : 1;
    put("cd", n[0] * m);
    put("atkPct", n[1] * m);
  }
  if (id === 12511) {
    if (on) put("atkPct", n[0]);
    if (second) put("atkPct", n[1]);
    if (!b.shield) put("hpPct", n[2]);
  }
  if (id === 11517 && on) {
    put("atkPct", n[0]);
    if (second) {
      put("atkPct", n[1]);
      put("cd", n[2]);
    }
  }
  if (id === 13512) {
    if (x.n === 96) {
      if (b.bond > 0) put("dmg", n[1] + (b.bond >= 30 ? n[3] : 0));
    } else if (on || second) put("dmg", n[1] + (second ? n[3] : 0));
  }
  if (id === 14519 && kind === "落下")
    put("cd", (on ? n[1] : 0) + (second ? n[2] : 0));
  if (id === 12402 && b.shield) put("dmg", n.at(-1));
  if (id === 14402 && b.song)
    put(["", "atkPct", "elemental", "em"][b.song], [0, ...n, a[0]][b.song]);
  if (id === 15411 && b.song) put("dmg", n[b.song - 1]);
  if (id === 14424 && on) {
    put("hpPct", n[0]);
    put("em", a[0]);
  }
  if ([12418, 13419].includes(id) && on) {
    put("atkPct", n[0]);
    put("em", a[0]);
  }
  if (id === 12432 && on) put("em", a[0]);
  if (id === 14417) {
    put("em", k * a[0]);
    put("atkPct", -k * n[0]);
  }
  if (id === 15419) put("em", k * a[0]);
  if (id === 14405 || id === 15412) {
    if (on) {
      put("スキル", n[0]);
      if (id === 14405) put("爆発", n[0]);
    }
    if (second) put("通常", n[1]);
  }
  if (id === 14413) {
    if (on) put("重撃", n[0]);
    if (second) put("atkPct", n[1]);
  }
}
