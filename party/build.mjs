import { traitDefaults, stacksMax } from "./traits.mjs?v=0.20";
// Persist only public build inputs. All derived values are recomputed on load.
export const levelFactors = {
  1: 17.17,
  10: 34.14,
  20: 80.58,
  30: 136.29,
  40: 207.38,
  50: 323.6,
  60: 492.88,
  70: 765.64,
  80: 1077.44,
  90: 1446.85,
  95: 1561.47,
  100: 1674.87,
};
export const damageTypes = ["物理", ..."炎水雷氷風岩草"];
export const talentNames = ["通常攻撃", "元素スキル", "元素爆発"];
export const scales = {
  atk: "攻撃力",
  hp: "HP上限",
  def: "防御力",
  em: "元素熟知",
};
export const fields = {
  specialBase: ["反応の基礎ボーナス %", 500],
  specialFlat: ["反応専用の実数加算", 100000],
  elevate: ["ダメージ向上 %", 500],
  bond: ["命の契約（HP上限比 %）", 200],
  overflowFan: ["上限超過テンション", 400],
  hpFlat: ["HP実数", 100000],
  hpPct: ["HP %", 600],
  atkFlat: ["攻撃力実数", 10000],
  atkPct: ["攻撃力 %", 600],
  defFlat: ["防御力実数", 10000],
  defPct: ["防御力 %", 600],
  em: ["元素熟知", 5000],
  er: ["チャージ %", 500],
  cr: ["会心率 %", 300],
  cd: ["会心ダメ %", 1000],
  dmg: ["追加ダメージバフ %", 1000],
  flat: ["基礎ダメージ加算", 100000],
  reactionBonus: ["反応ボーナス %", 500],
  enemy: ["敵レベル", 200, 1],
  res: ["敵の初期耐性 %", 500, -200],
  shred: ["耐性低下 %", 300],
  reduce: ["防御力低下 %", 90],
  ignore: ["防御力無視 %", 100],
  ratio: ["手動倍率 %", 20000],
  baseHP: ["基礎HP", 100000],
  baseATK: ["基礎攻撃力", 5000],
  baseDEF: ["基礎防御力", 5000],
};
export const mainStats = {
  hpFlat: 4780,
  atkFlat: 311,
  hpPct: 46.6,
  atkPct: 46.6,
  defPct: 58.3,
  er: 51.8,
  em: 187,
  cr: 31.1,
  cd: 62.2,
  物理: 58.3,
  ...Object.fromEntries([..."炎水雷氷風岩草"].map((e) => [e, 46.6])),
};
const shared = ["hpPct", "atkPct", "defPct", "em"];
export const pieces = {
  flower: ["生の花", "hpFlat"],
  plume: ["死の羽", "atkFlat"],
  sands: ["時の砂", ...shared, "er"],
  cup: ["空の杯", ...shared, ...damageTypes],
  hat: ["理の冠", ...shared, "cr", "cd"],
};
export const defaults = {
  customBase: false,
  annaBurst: false,
  anchor: false,
  specialManual: "",
  polar: 0,
  dew: 1,
  moonDomain: false,
  nightingale: false,
  hymn: false,
  laumaActive: false,
  laumaRes: false,
  taiyin: false,
  odetteBurst: false,
  flameVeil: false,
  moonCrit: 0,
  lumi: false,
  stormCrit: 0,
  setExtra: false,
  previousAttack: 0,
  scrollBuff: 0,
  instructor: false,
  petra: false,
  participates: true,
  ...traitDefaults,
  weaponSecond: false,
  extraStacks: 0,
  song: 0,
  ...Object.fromEntries(Object.keys(fields).map((k) => [k, 0])),
  enemy: 90,
  res: 10,
  level: 90,
  normal: 8,
  skill: 8,
  burst: 8,
  weapon: 0,
  wl: 90,
  refine: 1,
  setA: 0,
  setB: 0,
  flower: "",
  plume: "",
  sands: "",
  cup: "",
  hat: "",
  panelElement: "炎",
  panelBonus: 0,
  hit: "",
  type: "",
  kind: "",
  reaction: "",
  scale: "atk",
  aura: "",
  shield: false,
  geoHit: false,
  grass1: false,
  grass2: false,
  stacks: 0,
  weaponOn: false,
  artifactStacks: 0,
  offField: false,
  artifactOn: false,
  nightsoul: false,
  bennett: false,
  fan: 0,
  jade: false,
  deep: false,
  vv: false,
  noble: false,
  mill: false,
  dragon: false,
  chef: false,
  chev: false,
  waterSword: false,
  huTao: false,
  low: false,
  dragonLayers: 0,
  fullHp: false,
  ayaka: false,
  ayakaSkill: false,
  skirk: 0,
  resolve: 0,
};
const choices = {
  specialManual: ["", "月感電", "月開花", "月結晶", "星電導", "星拡散"],
  level: Object.keys(levelFactors).map(Number),
  type: ["", ...damageTypes],
  kind: ["", "通常", "重撃", "落下", "スキル", "爆発"],
  aura: ["", "氷", "凍結"],
  scale: Object.keys(scales),
  panelElement: damageTypes,
  ...Object.fromEntries(
    Object.entries(pieces).map(([k, v]) => [k, ["", ...v.slice(1)]]),
  ),
};
const limits = {
  polar: [0, 12],
  dew: [1, 3],
  moonCrit: [0, 3],
  stormCrit: [0, 4],
  previousAttack: [0, 2],
  scrollBuff: [0, 3],
  ...Object.fromEntries(Object.entries(stacksMax).map(([k, n]) => [k, [0, n]])),
  extraStacks: [0, 4],
  song: [0, 3],
  skirk: [0, 3],
  resolve: [0, 60],
  normal: [1, 10],
  skill: [1, 10],
  burst: [1, 10],
  refine: [1, 5],
  wl: [1, 90],
  weapon: [0, 99999],
  setA: [0, 99999],
  setB: [0, 99999],
  stacks: [0, 10],
  artifactStacks: [0, 5],
  fan: [0, 400],
  dragonLayers: [0, 3],
};
export function sanitize(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw Error("育成設定を確認してください。");
  let v = { ...defaults };
  for (const k of Object.keys(v)) {
    if (!Object.hasOwn(raw, k)) continue;
    const x = raw[k],
      bounds = limits[k];
    if (
      typeof x !== typeof v[k] ||
      (choices[k] && !choices[k].includes(x)) ||
      (typeof x === "number" &&
        (!Number.isFinite(x) ||
          x < (fields[k]?.[2] ?? 0) ||
          (x > (fields[k]?.[1] ?? 500) && !bounds))) ||
      (bounds && (!Number.isInteger(x) || x < bounds[0] || x > bounds[1])) ||
      (k === "hit" && !/^(?:[123]-\d{1,3}-\d{1,2}|manual)?$/.test(x)) ||
      (k === "reaction" &&
        !["", "蒸発", "溶解", "草激化", "超激化"].includes(x))
    )
      throw Error("育成設定の値が不正です。");
    v[k] = x;
  }
  return v;
}
export function resonanceKeys(p) {
  const els = p.filter((x) => x && !x.special).map((x) => x.e);
  if (els.length !== 4) return [];
  return new Set(els).size === 4
    ? ["全"]
    : [...new Set(els.filter((e, i) => els.indexOf(e) !== i))];
}
export const resonanceData = {
  炎: ["熱誠の炎", "攻撃力 +25%", "氷の付着時間 −40%"],
  水: ["治療の水", "HP上限 +25%", "炎の付着時間 −40%"],
  氷: [
    "粉砕の氷",
    "会心率 +15%",
    "氷付着・凍結中の敵が対象。雷の付着時間 −40%",
  ],
  雷: [
    "強権の雷",
    "雷粒子を1個生成",
    "感電・過負荷・超電導・原激化・超激化・超開花など。間隔5秒。水の付着時間 −40%",
  ],
  草: [
    "蔓生の草",
    "元素熟知 +50",
    "燃焼・原激化・開花後に+30、超激化・草激化・超開花・烈開花後に+20。各6秒",
  ],
  風: [
    "迅速の風",
    "移動速度 +10%",
    "スタミナ消費 −15% ／ スキルのクールタイム −5%",
  ],
  岩: [
    "不動の岩",
    "シールド強化 +15%",
    "盾ありで与ダメージ +15%。命中後、敵の岩耐性 −20%（15秒）",
  ],
  全: ["交錯の護り", "全元素・物理耐性 +15%", "4人全員の元素が異なると発動"],
};
export function cap(level) {
  return level < 40
    ? 1
    : level < 50
      ? 2
      : level < 60
        ? 4
        : level < 70
          ? 6
          : level < 80
            ? 8
            : 10;
}
