import { preview } from "./preview.mjs?v=0.20";
import { sanitize } from "./build.mjs?v=0.20";
// Numeric keys are Enka avatar IDs minus 10000000. Tags describe typical uses,
// not exclusive builds. Conditional roles are evaluated in rules.mjs.
export const elements = [..."炎水風雷草氷岩"];
export const roleNames = {
  main: "メイン火力",
  sub: "控え火力",
  buff: "火力支援",
  heal: "回復",
  shield: "シールド",
  apply: "元素付着",
  guard: "中断耐性",
  energy: "エネルギー支援",
  shred: "耐性低下",
  group: "集敵",
  trigger: "反応起爆",
};
const tags = {
  support: [103],
  main: [
    2, 16, 20, 21, 26, 27, 29, 33, 34, 37, 42, 44, 46, 48, 49, 51, 52, 57, 59,
    62, 66, 69, 71, 75, 78, 81, 84, 85, 86, 87, 91, 92, 96, 97, 98, 101, 102,
    104, 106, 109, 111, 113, 114, 120, 122, 126, 128, 129, 133, 136, 143, 147,
    149,
  ],
  sub: [
    6, 15, 22, 23, 24, 25, 30, 31, 37, 38, 41, 45, 47, 50, 52, 54, 58, 60, 63,
    65, 66, 67, 73, 74, 77, 79, 82, 83, 89, 94, 99, 100, 105, 106, 107, 112,
    116, 119, 121, 123, 125, 130, 131, 132, 137, 140, 148, 149, 150,
  ],
  buff: [
    6, 23, 27, 32, 33, 36, 38, 41, 43, 44, 45, 46, 47, 52, 55, 56, 59, 60, 63,
    64, 66, 70, 72, 73, 76, 80, 82, 83, 89, 90, 93, 95, 110, 113, 115, 116, 119,
    124, 125, 127, 129, 130, 131, 132, 136, 140, 147, 148,
  ],
  heal: [
    3, 14, 32, 34, 35, 39, 53, 54, 65, 68, 77, 80, 82, 88, 90, 93, 95, 109, 112,
    113, 124, 130, 140, 148,
  ],
  shield: [30, 34, 39, 44, 50, 61, 74, 82, 107, 108, 115, 116, 131, 137],
  apply: [
    2, 6, 14, 15, 21, 23, 24, 25, 29, 31, 33, 35, 36, 37, 39, 41, 42, 45, 46,
    48, 49, 50, 52, 54, 58, 60, 65, 66, 67, 68, 69, 70, 71, 73, 74, 77, 78, 79,
    81, 82, 84, 86, 87, 88, 89, 96, 98, 99, 101, 102, 105, 106, 107, 112, 114,
    116, 119, 120, 121, 122, 123, 125, 129, 133, 136, 137, 140, 147, 148, 149,
    150,
  ],
  guard: [24, 25, 79, 140],
  energy: [22, 29, 52, 56, 68, 105],
  shred: [30, 51, 63, 76, 112, 119, 130, 140],
  group: [3, 22, 43, 47, 59, 76, 108, 109],
  trigger: [
    2, 3, 6, 15, 16, 20, 21, 22, 23, 29, 31, 33, 37, 42, 43, 45, 46, 47, 48, 49,
    50, 52, 53, 58, 59, 65, 68, 69, 70, 71, 73, 75, 78, 79, 81, 83, 85, 86, 87,
    92, 96, 97, 98, 101, 102, 104, 106, 108, 109, 111, 113, 116, 119, 120, 122,
    125, 126, 128, 130, 132, 133, 136, 143, 147, 149, 150,
  ],
  normal: [
    2, 16, 20, 27, 29, 33, 34, 42, 46, 48, 49, 51, 52, 59, 66, 71, 75, 78, 81,
    85, 86, 96, 98, 102, 114, 120, 128,
  ],
  flex: [44, 52, 106, 147, 149],
  moon: [116, 119, 120, 121, 122, 124, 125, 126, 127, 130],
  hex: [20, 22, 29, 31, 38, 41, 43, 123, 128, 129, 131, 132],
  construct: [27, 30, 38, 57, 100],
};
const traveler = {
  風: "anemo group trigger",
  岩: "geo sub construct",
  雷: "electro energy apply sub",
  草: "dendro sub apply buff",
  水: "hydro apply",
  炎: "pyro sub apply",
  氷: "cryo trigger",
};
export const conversions = {
  月感電: ["水雷", [116, 120, 125], "感電"],
  月開花: ["水草", [119, 122, 125], "開花"],
  月結晶: ["水岩", [125, 126, 130], "水結晶"],
  星電導: ["氷雷", [133, 136, 147, 149, 150], "超電導"],
  星拡散: ["氷風", [133, 143, 149, 150], "氷拡散"],
};
export const limits = {
  70: ["水草", "金盃の豊穣", "七域のダンス3段目の後、開花で豊穣の核を生成"],
  90: ["炎雷", "尖兵協同戦術", "過負荷を受けた敵の炎・雷耐性を6秒間40%低下"],
  114: ["氷水", "武芸伝授", "チームの元素スキルLv.+1"],
};
export function profiles(chars, meta) {
  return chars.flatMap((c) => {
    const id = c.id,
      n = Number(id) - 10000000,
      trav = [5, 7].includes(n);
    return (trav ? elements : [c.element]).map((e) => {
      const [attr, ...tr] = trav ? traveler[e].split(" ") : [""];
      const key = trav ? "traveler" + attr : id;
      const info = meta[key] || {};
      const roles = trav
        ? tr
        : Object.keys(tags).filter((k) => tags[k].includes(n));
      const special = Object.entries(conversions)
        .filter(
          ([, v]) =>
            v[1].includes(n) || (trav && e === "氷" && v[0].includes("氷")),
        )
        .map(([k]) => k);
      return {
        ...c,
        ...info,
        n,
        trav,
        e,
        key: trav ? id + e : id,
        unit: trav ? "旅人" : c.special ? "ドール" : id,
        weapon: info.weapon || "未収録",
        roles: info.roles || roles,
        desc:
          (info.desc || "役割・個別効果は未検証") +
          (preview[n] && !info.talent ? "（Lv.90・星反応を先行収録）" : ""),
        specials: info.specials || special,
        c: 0,
        lock: false,
      };
    });
  });
}
export const stateOf = (p) =>
  p.map(
    (x) =>
      x && {
        id: x.id,
        element: x.e,
        c: x.c,
        lock: x.lock,
        ...(x.build ? { build: sanitize(x.build) } : {}),
      },
  );
export function decode(raw, all) {
  if (!Array.isArray(raw) || raw.length !== 4)
    throw Error("4枠の編成が必要です");
  const used = new Set();
  return raw.map((m) => {
    if (m === null) return null;
    const x = all.find(
      (t) => t.id === m.id && (!m.element || t.e === m.element),
    );
    const c = m.c ?? 0;
    if (
      !x ||
      used.has(x.unit) ||
      !Number.isInteger(c) ||
      c < 0 ||
      c > 6 ||
      ((x.special || x.n === 62) && c !== 0)
    )
      throw Error("未登録のキャラ・元素、重複、または凸数を確認してください");
    used.add(x.unit);
    return {
      ...x,
      c,
      lock: m.lock === true,
      ...(m.build != null ? { build: sanitize(m.build) } : {}),
    };
  });
}
