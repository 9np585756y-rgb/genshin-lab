// Per-wearer state. Party-wide Moonlight and Furnace effects are read from
// the wearer, so one activation updates all four slots and duplicates collapse.
export const setTriggers = {
  10002: "敵のHPが50%以上",
  10005: "自分のHPが70%以下",
  10006: "スキル使用後8秒以内",
  14002: "敵に雷付着中",
  14003: "敵に炎付着中",
  15008: "敵を倒して10秒以内",
  15023: "潜光が有効（爆発後16秒・場にいる間）",
  15024: "今回の通常攻撃で幽谷祭祀が発動",
  15027: "重撃命中後15秒以内",
  15034: "スキル発動後10秒以内",
  15040: "元素エネルギーが0",
  15041: "月反応時に出場・蓄念が有効（4秒）",
  15042: "元素ダメージ後・崇拝が有効（8秒）",
  15044: "攻撃命中後6秒以内",
  15046: "超電導・星電導を受けた敵",
  15047: "星拡散を起こして10秒以内",
  15048: "星反応発生か星反応ダメージ後12秒以内",
  15049: "星火が1点以上（不滅の光が有効）",
};
export const setStacks = {
  15018: ["スキル命中の重数", 2],
  15023: ["潜光中のHP減少回数", 4],
  15028: ["開花系の強化層数", 4],
  15029: ["鏡中の水仙の層数", 3],
  15030: ["5秒以内の被弾層数", 5],
  15036: ["残っている与ダメージ強化（1段10%）", 5],
  15039: ["永遠に輝く流光の層数", 5],
};
export function teamEffects(team, config) {
  const active = new Set(
    team
      .map(config)
      .filter((b) => b.artifactOn && b.setA && b.setA === b.setB)
      .map((b) => b.setA),
  );
  const moons = team.filter((v) => v.roles.includes("moon")).length;
  return {
    moons,
    stage: Math.min(2, moons),
    light: Number(active.has(15041)) + Number(active.has(15042)),
    song: active.has(15042),
    furnace: active.has(15048),
  };
}
export function applySets({
  set,
  b,
  artifact,
  kind,
  x,
  party,
  partySet,
  buff,
  type,
}) {
  const on = b.artifactOn,
    k = Math.min(b.artifactStacks, setStacks[set]?.[1] || 0);
  const add = (keys, n) => {
    if (n) for (const key of keys.split(" ")) artifact(key, n);
  };
  if (set === 10001 && kind === "重撃") add("cr", 30);
  if (set === 10002 && on) add("dmg", 30);
  if (set === 10005 && on) add("cr", 24);
  if (set === 10006 && on) add("通常 重撃", 25);
  if ((set === 14002 || set === 14003) && on) add("dmg", 35);
  if (set === 15008 && on) add("重撃", 50);
  if (set === 15018) {
    add("atkPct", 9 * k);
    if (k === 2) add("物理", 25);
  }
  if (set === 15023 && on) add("atkPct", 8 + 10 * k);
  if (set === 15027 && on) add("通常 重撃 落下", 40);
  if (set === 15029) {
    add("atkPct", [0, 7, 16, 25][k]);
    add("水", [0, 4, 9, 15][k]);
  }
  if (set === 15030) add("スキル 爆発", 10 + 8 * k);
  if (set === 15034 && on) add("岩", b.setExtra ? 50 : 20);
  if (set === 15036) add("dmg", 10 * k);
  if (set === 15039) add("落下", 15 * k);
  if (set === 15040 && on) {
    if (b.previousAttack !== 2) add("通常", 60);
    if (b.previousAttack !== 1) add("爆発", 60);
  }
  if (set === 15041 && on) add("cr", party.stage * 15);
  if (set === 15044 && on) {
    add("atkPct", 25);
    if (b.setExtra && x.roles.includes("hex")) add("cr", 20);
  }
  if ((set === 15046 || set === 15047) && on) add("cr", 16);
  if (set === 15048 && on) add("atkPct", 12);
  if (set === 15050) add("スキル 爆発", 25);
  if (party.song && party.stage)
    buff("em", 60 * party.stage, "月輝明光・崇拝　熟知+" + 60 * party.stage);
  if (partySet(10007) && b.instructor) buff("em", 120, "教官4　熟知+120");
  if (partySet(15014) && b.petra && "水雷炎氷".includes(type))
    buff(type, 35, "磐岩4　" + type + "+35%");
  if (partySet(15037) && b.scrollBuff && type !== "物理") {
    const n = [0, 12, 28, 40][b.scrollBuff];
    buff(type, n, "絵巻4　" + type + "+" + n + "%");
  }
}
export function specialSetBonus(r, set, b, party) {
  let n = 0;
  if (r.startsWith("月")) {
    if (set === 15043 && b.offField) n += party.stage === 2 ? 60 : 20;
    n += party.light * 10;
  } else if (party.furnace) n += 50;
  if (set === 15046 && r === "星電導") n += 40;
  if (set === 15047 && b.artifactOn && r === "星拡散") n += 40;
  if (set === 15002 && r === "星拡散") n += 20;
  if (set === 15005 && ["月感電", "星電導"].includes(r)) n += 20;
  if (set === 15028 && r === "月開花")
    n += 10 + 2.5 * Math.min(4, b.artifactStacks);
  return n;
}
export function extraSetBonus(n, set, b) {
  if (set === 15028 && ["開花", "烈開花", "超開花"].includes(n))
    return 40 + 10 * Math.min(4, b.artifactStacks);
  if (set === 15046 && n === "超電導") return 80;
  return 0;
}
