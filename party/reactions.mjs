import { preview } from "./preview.mjs?v=0.20";
// Sources: 原神 Wiki*「ダメージ計算式」, KQM Lunar Reaction Guide,
// data/ja-talents.json and data/talent-stats.json. Values here are PER HIT.
import { specialSetBonus } from "./sets.mjs?v=0.33";
export const kinds = ["月感電", "月開花", "月結晶", "星電導", "星拡散"];
const direct = [3, 1, 1.6, 1, 1];
export const events = [
  ["月感電", "雷雲の雷撃", "雷", 1.8],
  ["月結晶", "月籠の共鳴・1基", "岩", 0.96],
  ["星拡散", "発生時", "風", 0.45],
  ["星拡散", "星の嵐", "氷", 1.2],
  ["星拡散", "強化された嵐", "氷", 1.8],
];
export function polar(n) {
  return n === 0 ? 1 : 1.4 + Math.min(12, n) * 0.05;
}
export function specialDamage({
  source,
  coefficient,
  baseBonus = 0,
  bonus = 0,
  em = 0,
  flat = 0,
  elevate = 0,
  cr = 0,
  cd = 0,
  resist = 1,
}) {
  const mastery = (6 * em) / (2000 + em);
  const before =
    source * coefficient * (1 + baseBonus / 100) * (1 + mastery + bonus / 100) +
    flat;
  const normal = before * (1 + elevate / 100) * resist;
  const chance = Math.max(0, Math.min(1, cr / 100));
  const crit = normal * (1 + cd / 100);
  return {
    normal,
    crit,
    avg: normal + (crit - normal) * chance,
    chance,
    mastery,
    source,
    coefficient,
    baseBonus,
    bonus,
    flat,
    elevate,
    resist,
  };
}
// Roll each participant independently. Sort after crit, not by average damage.
export function combine(values) {
  const sum = (arr) =>
    arr.sort((a, b) => b - a).reduce((v, d, i) => v + d / [1, 2, 12, 12][i], 0);
  let avg = 0;
  for (let mask = 0; mask < 2 ** values.length; mask++) {
    let p = 1;
    const amounts = values.map((v, i) => {
      const crit = mask & (1 << i);
      p *= crit ? v.chance : 1 - v.chance;
      return crit ? v.crit : v.normal;
    });
    avg += sum(amounts) * p;
  }
  return {
    normal: sum(values.map((v) => v.normal)),
    crit: sum(values.map((v) => v.crit)),
    avg,
  };
}
// Most skills explicitly name the reaction. Exceptions use the Japanese hit
// label and parameter, not array positions that can change on data refresh.
const implicit = [
  [119, 1, "長押し2段", "月開花"],
  [120, 2, "雷霆のシンフォニー", "月感電"],
  [122, 1, "「虚ろな影」の幻の戯", "月開花"],
  [125, 0, "月露浄化", "月開花"],
  [126, 1, "翔ける霊駒の2段目", "月結晶"],
  [126, 1, "4段目追加", "月結晶"],
  [126, 2, "スキル2段", "月結晶"],
  [130, 1, "パワーハンマー", "月結晶"],
  [130, 1, "100万トン", "月結晶"],
];
export function specialHits(x, ts) {
  const out = [];
  for (const [i, t] of ts.entries()) {
    t.skill?.labels.forEach((line, j) => {
      const [name, expr] = line.split("|");
      if (x.n === 35 || !expr || /アップ|増加|加算|上限/.test(name)) return;
      const special = implicit.find(
        ([n, index, key]) => x.n === n && i === index && name.includes(key),
      )?.[3];
      const names = special
        ? [special]
        : kinds.filter((k) => name.includes(k) && name.endsWith("ダメージ"));
      if (!names.length) return;
      const parts = expr.split("/");
      if (parts.length !== names.length) return;
      parts.forEach((part, l) => {
        const m = part.match(
          /^(?:草露1滴につき)?(攻撃力|防御力|HP上限|元素熟知)?\{(param\d+):(?:F\d)?P\}(?:×(\d+))?$/,
        );
        if (!m) return;
        const ratio = t.skill.parameters[m[2]]?.[t.lv - 1];
        if (!(ratio > 0)) return;
        const reaction = names[l],
          type = { 月感電: "雷", 月開花: "草", 月結晶: "岩" }[reaction] || x.e;
        const label =
          name.replace("星電導/星拡散", reaction) +
          (m[3] ? "（" + m[3] + "回のうち1回）" : "");
        out.push({
          id: i + 1 + "-" + j + "-" + l,
          index: i,
          reaction,
          type,
          kind: "反応",
          name: label,
          terms: [
            {
              key:
                { 防御力: "def", HP上限: "hp", 元素熟知: "em" }[m[1]] || "atk",
              ratio,
            },
          ],
        });
      });
    });
  }
  if (x.n === 116)
    out.push({
      id: "2-999-0",
      index: 1,
      reaction: "月感電",
      name: "固有天賦・ビルギッタの追加放電",
      kind: "反応",
      type: "雷",
      terms: [{ key: "atk", ratio: 0.65 }],
    });
  return out;
}
export function directCoefficient(name, b) {
  return name === "星電導" ? polar(b.polar) : direct[kinds.indexOf(name)];
}
function blessing(v, rx) {
  if (!v.specials.includes(rx)) return;
  if (v.trav) return ["atk", 0.0035, 7];
  if ([116, 120, 133, 143, 147, 149, 150].includes(v.n))
    return ["atk", 0.007, 14];
  if ([119, 122].includes(v.n)) return ["em", 0.0175, 14];
  if (v.n === 125) return ["hp", 0.0002, 7];
  if ([126, 130].includes(v.n)) return ["def", 0.007, 14];
  if (v.n === 136) return ["em", 0.028, 14];
  return v.blessing;
}
export function reactionStats({
  team,
  x,
  b,
  statsOf,
  skillsOf,
  config,
  party,
  stats,
  rx,
  set,
  notes,
  hit,
  event,
  weaponOf,
}) {
  const get = (n) => team.find((y) => y.n === n),
    read = (v) => (v === x ? stats : statsOf(v));
  const talent = (v, i, k) => {
    const t = skillsOf(v)[i];
    return t.skill.parameters["param" + k][t.lv - 1];
  };
  const add = (label, n, suffix = "%") => {
    if (n) notes.push(label + " +" + Number(n.toFixed(2)) + suffix);
    return n;
  };
  let baseBonus = b.specialBase,
    bonus = b.reactionBonus,
    flat = event ? 0 : b.specialFlat,
    elevate = b.elevate;
  for (const v of team) {
    if (!v.specials.includes(rx)) continue;
    const effect = blessing(v, rx);
    if (
      !effect ||
      ([147, 149].includes(v.n) &&
        config(v).level !== 90 &&
        !config(v).baseATK &&
        !v.talent)
    ) {
      notes.push(v.name + "・基礎ボーナス未収録");
      continue;
    }
    const [stat, rate, cap] = effect;
    baseBonus += add(v.name + "・基礎", Math.min(cap, read(v)[stat] * rate));
  }
  bonus += add("聖遺物・反応", specialSetBonus(rx, set, b, party));
  if(rx==="星電導"&&!b.offField&&weaponOf){
    let spring=0;
    for(const v of team){
      const gear=weaponOf(v),cfg=config(v);
      if(gear?.id!==12517||!cfg.weaponOn)continue;
      const nums=(gear.effects[cfg.refine-1]?.match(/[\d.]+(?=%)/g)||[]).map(Number);
      spring+= (nums[1]||0)+(cfg.weaponSecond?(nums[3]||0):0);
    }
    bonus+=add("春の水・出場中の星電導",spring);
  }
  if (rx === "月感電" && x.n === 120 && party.stage === 2 && b.level >= 20)
    bonus += add("フリンズ・満照", 20);
  const bina = get(125),
    lauma = get(119),
    illuga = get(127);
  if (rx.startsWith("月") && b.moonDomain && bina)
    bonus += add("コロンビーナ・月の領域", 100 * talent(bina, 2, 2));
  if (rx === "月開花" && lauma) {
    if (b.hymn)
      flat += add("ラウマ・蒼の讃歌", read(lauma).em * talent(lauma, 2, 4), "");
    if (b.laumaActive && party.stage === 2 && config(lauma).level >= 20) {
      stats.cr += 10;
      stats.cd += 20;
      notes.push("ラウマ・満照 会心率+10%／会心ダメージ+20%");
    }
  }
  if (rx === "月結晶" && !event && illuga && b.nightingale) {
    const count = Math.min(3, team.filter((v) => "岩水".includes(v.e)).length);
    const extra = config(illuga).level >= 60 ? [0, 0.48, 0.96, 1.6][count] : 0;
    flat += add(
      "イルーガ・夜鳴鶯の歌",
      read(illuga).em * (talent(illuga, 2, 4) + extra),
      "",
    );
  }
  if (
    rx === "月結晶" &&
    !event &&
    x.n === 126 &&
    b.level >= 20 &&
    b.taiyin &&
    hit.name.includes("翔ける霊駒")
  )
    flat += add("兹白・太陰降", stats.def * 0.6, "");
  if (rx.startsWith("星") && get(149) && b.annaBurst) {
    const lv = skillsOf(get(149))[2].lv;
    bonus += add("アナスターシャ・新世界へ", preview[149].starBoost[lv - 1]);
  }
  if (rx.startsWith("星") && x.n === 150 && b.odetteBurst)
    bonus += add("オデット・雪鳥の夢", 100 * talent(x, 2, 3));
  return { baseBonus, bonus, flat, elevate };
}
