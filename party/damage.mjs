import { catalogueEffects } from "./equipment-effects.mjs?v=0.34";
import { previewSkills, previewStats } from "./preview.mjs?v=0.20";
import { teamEffects, applySets } from "./sets.mjs?v=0.33";
import {
  specialHits,
  specialDamage,
  directCoefficient,
  reactionStats,
  events,
  combine,
} from "./reactions.mjs?v=0.33";
import { applyTraits, afterStats, share, infusion } from "./traits.mjs?v=0.20";
import {
  equipmentEffects,
  energy,
  moreStacks,
  moreConditions,
  percentages,
  masteryValues,
} from "./weapons.mjs?v=0.32";
// References: KQM Damage Formula, 原神 Wiki* ダメージ計算式 (links in party.html).
import {
  cap,
  defaults,
  levelFactors,
  resonanceKeys,
  mainStats,
  pieces,
  scales,
  damageTypes,
} from "./build.mjs?v=0.20";
export const statMap = {
  ATTACK_PERCENT: "atkPct",
  HP_PERCENT: "hpPct",
  DEFENSE_PERCENT: "defPct",
  CRITICAL: "cr",
  CRITICAL_HURT: "cd",
  ELEMENT_MASTERY: "em",
  CHARGE_EFFICIENCY: "er",
  PHYSICAL_ADD_HURT: "物理",
  ELEC_ADD_HURT: "雷",
  ROCK_ADD_HURT: "岩",
  FIRE_ADD_HURT: "炎",
  WATER_ADD_HURT: "水",
  ICE_ADD_HURT: "氷",
  WIND_ADD_HURT: "風",
  GRASS_ADD_HURT: "草",
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function growth(table, id, level) {
  const item = table.items[id];
  if (!item) return null;
  level = Math.min(
    level,
    table.curve[100] && item.base.hp ? 100 : item.promotion.at(-1).maxlevel,
  );
  const phase =
    item.promotion.find((v) => v.maxlevel > level) || item.promotion.at(-1);
  const v = (k) =>
    (item.base[k] ?? 0) * (table.curve[level][item.curve[k]] ?? 0) +
    (phase[k] || 0);
  const key = statMap[item.statType?.replace("FIGHT_PROP_", "")];
  const extra = item.base.hp ? phase.specialized : v("specialized");
  return {
    level,
    atk: v("attack"),
    hp: v("hp"),
    def: v("defense"),
    cr: 100 * (item.base.critrate || 0),
    cd: 100 * (item.base.critdmg || 0),
    key,
    bonus: key ? extra * (key === "em" ? 1 : 100) : 0,
  };
}
const clean = (s) => s.replace(/[・·*\s]/g, "");
export function talents(db, x, p, b) {
  const loaded = db.talents[x.talent]?.skills,
    skills = loaded || previewSkills(x),
    cs = db.consts[x.talent];
  const result = ["normal", "skill", "burst"].map((k, i) => ({
    base: Math.min(cap(b.level), b[k]),
    plus: 0,
    skill: skills?.["combat" + (i + 1)],
    reasons: [],
  }));
  function boost(t, n, reason) {
    t.plus += n;
    t.reasons.push(reason);
  }
  if (!loaded && skills) {
    if (x.c >= 3) boost(result[2], 3, "3凸");
    if (x.c >= 5) boost(result[1], 3, "5凸");
  }
  for (let n of [3, 5]) {
    const desc = cs?.["c" + n]?.description || "";
    if (x.c < n || !/Lv\.\+3/.test(desc)) continue;
    const t = result
      .filter((t) => t.skill && clean(desc).includes(clean(t.skill.name)))
      .sort((a, b) => b.skill.name.length - a.skill.name.length)[0];
    if (t) boost(t, 3, n + "凸");
  }
  if (p.some((v) => v?.n === 33)) boost(result[0], 1, "タルタリヤ");
  const team = p.filter(Boolean);
  if (
    team.some((v) => v.n === 114) &&
    team.some((v) => v.e === "水") &&
    team.every((v) => "水氷".includes(v.e))
  )
    boost(result[1], 1, "スカーク");
  for (let t of result) t.lv = t.base + t.plus;
  return result;
}
export function attacks(x, ts) {
  const list = [];
  for (const [i, t] of ts.entries()) {
    const sk = t.skill;
    if (!sk) continue;
    sk.labels.forEach((line, j) => {
      let [label, expr] = line.split("|");
      if (
        /雷霆のシンフォニー|月露浄化|4段目追加ダメージ|翔ける霊駒の2段目|パワーハンマー|100万トン|につきアップする/.test(
          label,
        ) ||
        (x.n === 126 && i === 2 && label.includes("2段"))
      )
        return;
      if (
        !expr ||
        !/ダメージ($|·)|狙い撃ち$/.test(label) ||
        /星電導|星拡散|月感電|月開花|月結晶|月反応|星反応|付加元素|元素変化/.test(
          label,
        )
      )
        return;
      if (
        x.n === 58 &&
        i === 1 &&
        ((x.c < 2 && j === 3) || (x.c >= 2 && j === 0))
      )
        return;
      let kind = ["通常", "スキル", "爆発"][i];
      if (i === 0 || ([33, 106, 114, 120, 126, 128].includes(x.n) && i === 1)) {
        if (/落下/.test(label)) kind = "落下";
        else if (
          /重撃|狙い|霜華|花筐|蔵蘊|打破の矢|プロップアロー|貫影|焔硝の矢|逆袈裟|左一文字|星璇/.test(
            label,
          )
        )
          kind = "重撃";
        else if (/段ダメージ|通常攻撃/.test(label)) kind = "通常";
      }
      if (x.n === 66 && label.includes("瞬水剣")) kind = "通常";
      let type =
        i === 0 &&
        x.weapon !== "法器" &&
        !/ブレードハント|フルチャージ|断流|霊息|迸発|破局|霜華|花筐|蔵蘊|打破の矢|プロップアロー|貫影|焔硝の矢|暴風の矢|クラッカーバレット|二段チャージ|突破|満開/.test(
          label,
        )
          ? "物理"
          : x.e;
      if (label.includes("物理")) type = "物理";
      // Slash-delimited entries are alternatives; repeated hits are reported per hit.
      let part = 0;
      for (let seg of expr.split("/")) {
        let alternative = part;
        seg = seg.replace(/[（）]/g, "");
        const mixed =
          new Set(seg.match(/攻撃力|元素熟知|防御力|HP上限/g)).size > 1;
        const slices = mixed ? [seg] : seg.split("+");
        for (const term of slices) {
          const id = i + 1 + "-" + j + "-" + part++;
          const terms = [];
          for (const a of term.split("+")) {
            const m = a.match(
              /^(攻撃力|HP上限|防御力|元素熟知)?\{(param\d+):(?:F\d)?P\}(?:×\d+)?$/,
            );
            if (!m) {
              terms.length = 0;
              break;
            }
            const key =
              Object.keys(scales).find((k) => scales[k] === m[1]) || "atk";
            const ratio = sk.parameters[m[2]]?.[t.lv - 1];
            if (!Number.isFinite(ratio)) {
              terms.length = 0;
              break;
            }
            terms.push({ key, ratio });
          }
          if (!terms.length) continue;
          let suffix = expr.includes("/")
            ? " ／ " +
              (label.startsWith("低空/")
                ? alternative
                  ? "高空"
                  : "低空"
                : "数値" + part)
            : slices.length > 1
              ? " ／ " + part + "撃目"
              : "";
          if (term.includes("×"))
            suffix += "（" + term.split("×")[1] + "回中の1回）";
          const multiplicity=term.match(/×(\d+)$/);
          list.push({ id, name: label + suffix, kind, type, terms, index: i, sourceLabel:label, sourceRow:j, alternative:expr.includes("/"), multiplicity:multiplicity?Number(multiplicity[1]):1 });
        }
      }
    });
  }
  return list.concat(specialHits(x, ts));
}
export function resMult(r) {
  return r < 0 ? 1 - r / 2 : r < 0.75 ? 1 - r : 1 / (1 + 4 * r);
}
export function calculate({
  base,
  level,
  enemy,
  res,
  reduce,
  ignore,
  cr,
  cd,
  bonus,
  em,
  rx,
  element,
  rxBonus,
}) {
  const defense =
    (level + 100) /
    (level +
      100 +
      (enemy + 100) *
        (1 - clamp(reduce, 0, 90) / 100) *
        (1 - clamp(ignore, 0, 100) / 100));
  const resist = resMult(res / 100);
  let amp = 1,
    extra = 0;
  if (rx === "蒸発" || rx === "溶解") {
    const forward = rx === "蒸発" ? element === "水" : element === "炎";
    amp = (forward ? 2 : 1.5) * (1 + (2.78 * em) / (em + 1400) + rxBonus / 100);
  }
  if (rx === "超激化" || rx === "草激化")
    extra =
      levelFactors[level] *
      (rx === "超激化" ? 1.15 : 1.25) *
      (1 + (5 * em) / (em + 1200) + rxBonus / 100);
  const normal = (base + extra) * (1 + bonus / 100) * defense * resist * amp;
  return {
    normal,
    crit: normal * (1 + cd / 100),
    avg: normal * (1 + (clamp(cr, 0, 100) * cd) / 10000),
    amp,
    extra,
    defense,
    resist,
    base,
  };
}
export const transform = {
  燃焼: [0.25, "炎"],
  超電導: [1.5, "氷"],
  感電: [2, "雷"],
  開花: [2, "草"],
  過負荷: [2.75, "炎"],
  超開花: [3, "草"],
  烈開花: [3, "草"],
  氷砕き: [3, "物理"],
  炎拡散: [0.6, "炎"],
  水拡散: [0.6, "水"],
  氷拡散: [0.6, "氷"],
  雷拡散: [0.6, "雷"],
};
export function transformative(name, lv, em, res, bonus = 0) {
  return (
    transform[name][0] *
    levelFactors[lv] *
    (1 + (16 * em) / (2000 + em) + bonus / 100) *
    resMult(res / 100)
  );
}
export function compatible(type) {
  return (
    {
      炎: ["蒸発", "溶解"],
      水: ["蒸発"],
      氷: ["溶解"],
      雷: ["超激化"],
      草: ["草激化"],
    }[type] || []
  );
}
export const stackRules = {
  ...moreStacks,
  11509: ["霧切の巴紋", 3],
  14514: ["HP変動", 3],
  13511: ["赤砂の夢", 3],
  11407: ["元素ダメージ後", 2],
  11408: ["敵撃破", 3],
  12408: ["敵撃破", 3],
  13404: ["敵撃破", 3],
  14408: ["敵撃破", 3],
  15408: ["敵撃破", 3],
};
export const weaponConditions = {
  ...moreConditions,
  13501: "HP50%未満",
  13509: "爆発後12秒以内",
  15508: "周囲に敵がいる",
  11302: "HP90%以上",
  13401: "水・炎付着中の敵",
  11405: "炎・雷付着中の敵",
  15405: null,
  15414: "元素エネルギー満タン",
  11514: "付近の岩元素攻撃命中後",
};
const simple = {
  攻撃力: "atkPct",
  防御力: "defPct",
  HP: "hpPct",
  HP上限: "hpPct",
  会心率: "cr",
  会心ダメージ: "cd",
  元素熟知: "em",
  元素チャージ効率: "er",
  全元素ダメージ: "elemental",
  与えるダメージ: "dmg",
  元素爆発のダメージ: "爆発",
  元素爆発ダメージ: "爆発",
  元素スキルのダメージ: "スキル",
  元素スキルダメージ: "スキル",
  通常攻撃のダメージ: "通常",
  通常攻撃ダメージ: "通常",
  重撃ダメージ: "重撃",
  落下攻撃の与えるダメージ: "落下",
  通常攻撃と重撃のダメージ: "both",
  通常攻撃と重撃ダメージ: "both",
  通常攻撃と重擊ダメージ: "both",
  元素スキルと元素爆発のダメージ: "skills",
  物理ダメージ: "物理",
  ...Object.fromEntries(
    [..."炎水氷草風雷岩"].map((e) => [e + "元素ダメージ", e]),
  ),
};
function fixedEffect(text, add) {
  const m = text?.match(/^([^+。、「」]+)\+([\d.]+)(%?)(?:[。、]|$)/);
  if (!m || !Object.hasOwn(simple, m[1]) || (!m[3] && m[1] !== "元素熟知"))
    return;
  for (const key of { both: ["通常", "重撃"], skills: ["スキル", "爆発"] }[
    simple[m[1]]
  ] || [simple[m[1]]])
    add(key, +m[2]);
}
export const weaponOf = (db, x, b) =>
  db.weapons.find((w) => w.id === b.weapon && w.type === x.weapon);
export function setsOf(db, b) {
  return [b.setA, b.setB].map((id) =>
    db.sets.find((s) => s.id === id && s.effect2),
  );
}
export function four(b) {
  return b?.setA && b.setA === b.setB ? b.setA : 0;
}
export function buildStats(db, x, p, b, isolated = false, event = null) {
  const team = p.filter(Boolean),
    config = (y) => (y === x ? b : y.build || defaults);
  const snapshots = new Map();
  function statsOf(y) {
    if (!snapshots.has(y)) {
      const result = buildStats(db, y, p, config(y), true);
      snapshots.set(y, { ...result.stats, baseAtk: result.baseAtk });
    }
    return snapshots.get(y);
  }
  const ts = talents(db, x, p, b),
    hits = attacks(x, ts);
  const hit = event
    ? {
        id: "event",
        name: event[1],
        type: event[2],
        reaction: event[0],
        kind: "反応",
        terms: [],
      }
    : hits.find((h) => h.id === b.hit) ||
      (b.hit === "manual"
        ? null
        : hits.find((h) => !h.reaction && h.index === 1) ||
          hits.find((h) => !h.reaction) ||
          (b.baseATK || b.baseHP || b.baseDEF || b.ratio || b.customBase
            ? null
            : hits[0])) || {
        id: "manual",
        name: "手動入力",
        type: x.e,
        kind: "スキル",
        terms: [{ key: b.scale, ratio: b.ratio / 100 }],
      };
  const special = hit.reaction || (hit.id === "manual" ? b.specialManual : "");
  const kind = special ? "反応" : b.kind || hit.kind,
    autoType = infusion(x, b, hit, kind),
    type = hit.reaction ? hit.type : b.type || autoType,
    rx = special || (compatible(type).includes(b.reaction) ? b.reaction : "");
  const ch = growth(db.chars, x.id, b.level) || previewStats(x, b);
  const w = weaponOf(db, x, b),
    ws = w && growth(db.weaponStats, w.id, b.wl);
  const baseAtk = (ch?.atk ?? b.baseATK) + (ws?.atk || 0);
  const art = setsOf(db, b),
    set = art[0] && four(b);
  const notes = [],
    s = {
      ...b,
      cr: b.cr + (ch?.cr ?? 5),
      cd: b.cd + (ch?.cd ?? 50),
      er: b.er + 100,
    };
  const add = (k, n) => {
    if (k && Number.isFinite(n)) s[k] = (s[k] || 0) + n;
  };
  for (const v of [ch, ws]) if (v?.key) add(v.key, v.bonus);
  for (const k of Object.keys(pieces)) if (b[k]) add(b[k], mainStats[b[k]]);
  if (b.panelBonus) add(b.panelElement, b.panelBonus);
  const effects = [];
  const effect = (k, v) => {
    add(k, v);
    effects.push(k + " " + (v >= 0 ? "+" : "") + v);
  };
  const ref = w?.effects[b.refine - 1] || "",
    num = (ref.match(/[\d.]+(?=%)/g) || []).map(Number);
  const id = w?.id;
  const skillsOf = (y) => (y === x ? ts : talents(db, y, p, config(y)));
  const energyTotal = [12416, 13416, 15416].includes(id)
    ? team.reduce((n, y) => n + energy(skillsOf(y)[2]), 0)
    : 0;
  const context={b,type,kind,reaction:rx};
  if(w?.combatEffects)catalogueEffects(w.combatEffects,context,effect);
  else {equipmentEffects({ id, x, team, kind, b, num, ref, effect, energyTotal });fixedEffect(ref, effect);}
  if (id === 13509 && b.weaponOn) effect("er", num[3]);
  if (id === 11509 && b.stacks) effect(x.e, num[Math.min(b.stacks, 3)]);
  if (id === 14514 && b.stacks) effect("重撃", num[1] * Math.min(3, b.stacks));
  if (id === 15508 && b.weaponOn) effect("dmg", num[1]);
  if ([11302, 13401, 11405].includes(id) && b.weaponOn)
    effect(id === 11302 ? "cr" : "dmg", num.at(-1));
  if (id === 11407 && b.stacks) effect("dmg", num[0] * Math.min(2, b.stacks));
  if (stackRules[id]?.[0] === "敵撃破")
    effect("atkPct", num[0] * Math.min(3, b.stacks));
  if (id === 15405) effect("重撃", -num[1]);
  if (id === 15414) {
    effect("重撃", num[1]);
    if (b.weaponOn) {
      effect("通常", num[0]);
      effect("重撃", num[1]);
    }
  }
  if (id === 11514) {
    effect("スキル", num[1]);
    effect("defPct", num[3]);
    if (b.weaponOn) {
      effect("通常", num[0]);
      effect("スキル", num[1]);
    }
  }
  if (id === 11426 && kind === "スキル") effect("cr", num[0]);
  if ((id === 11413 && kind === "スキル") || (id === 13415 && kind === "爆発"))
    effect("cr", num[1]);
  if (id === 11518 && kind === "爆発") effect("cd", num[0]);
  const setEffects = [];
  for (const a of new Set(art.filter(Boolean))) {
    if (a.id === 10010) {
      add("hpFlat", 1000);
      setEffects.push("hpFlat +1000");
    }
    if (a.id === 10011) {
      add("defFlat", 100);
      setEffects.push("defFlat +100");
    }
    const addTwo=(k,v)=>{
      add(k, v);
      setEffects.push(k + " +" + v);
    };
    if(a.combatEffects2)catalogueEffects(a.combatEffects2,context,addTwo);else fixedEffect(a.effect2,addTwo);
  }
  const artifact = (k, v) => {
    add(k, v);
    setEffects.push(k + " +" + v);
  };
  const activeSet=art[0];
  catalogueEffects(set?activeSet?.combatEffects4:null,context,artifact);
  if (set === 15001 && !["法器", "弓"].includes(x.weapon)) artifact("通常", 35);
  if (set === 15003 && ["法器", "弓"].includes(x.weapon)) artifact("重撃", 35);
  if (set === 15032) artifact("スキル", b.offField ? 50 : 25);
  if (set === 15031) artifact("cr", 12 * Math.min(3, b.artifactStacks));
  if (set === 15021) {
    artifact("defPct", 6 * Math.min(4, b.artifactStacks));
    artifact("岩", 6 * Math.min(4, b.artifactStacks));
  }
  if (set === 15035) artifact("dmg", 18 * Math.min(3, b.artifactStacks));
  if (set === 15026 && b.artifactOn) {
    const others = p.filter((y) => y && !y.special && y.id !== x.id);
    artifact("atkPct", 14 * others.filter((y) => y.e === x.e).length);
    artifact("em", 50 * others.filter((y) => y.e !== x.e).length);
  }
  if (art.some((v) => v?.id === 15038) && b.nightsoul) artifact("dmg", 15);
  if (set === 15038 && b.artifactOn) artifact("cr", 40);

  if (set === 14001 && b.aura) artifact("cr", b.aura === "凍結" ? 40 : 20);
  if (set === 15006) {
    artifact("炎", 7.5 * Math.min(3, b.artifactStacks));
    if (rx === "蒸発" || rx === "溶解") artifact("reactionBonus", 15);
  }
  if (set === 15005 && rx === "超激化") artifact("reactionBonus", 20);
  if (set === 15019 && b.artifactOn)
    for (const k of ["通常", "重撃", "落下"]) artifact(k, 50);
  if (set === 15016 && b.artifactOn)
    for (const k of ["通常", "重撃"]) artifact(k, 30);
  if (set === 15015 && b.shield)
    for (const k of ["通常", "重撃"]) artifact(k, 40);
  const keys = resonanceKeys(p),
    has = (k) => keys.includes(k);
  function buff(k, v, n) {
    add(k, v);
    notes.push(n);
  }
  if (has("炎")) buff("atkPct", 25, "炎共鳴 攻撃力+25%");
  if (has("水")) buff("hpPct", 25, "水共鳴 HP+25%");
  if (has("氷") && b.aura) buff("cr", 15, "氷共鳴 会心率+15%");
  if (has("草")) {
    const v = 50 + 30 * b.grass1 + 20 * b.grass2;
    buff("em", v, "草共鳴 熟知+" + v);
  }
  if (has("岩") && b.shield) {
    buff("dmg", 15, "岩共鳴 与ダメージ+15%");
    if (type === "岩" && b.geoHit) buff("shred", 20, "岩共鳴 岩耐性−20%");
  }
  const get = (n) => team.find((t) => t.n === n),
    partySet = (id) => team.some((v) => four(v === x ? b : v.build) === id);
  const party = teamEffects(team, config);
  applySets({ set, b, artifact, kind, x, party, partySet, buff, type });
  if (x.n === 126 && b.level >= 60) {
    const geo = team.filter((v) => v !== x && v.e === "岩").length,
      hydro = team.filter((v) => v.e === "水").length;
    if (geo)
      buff("defPct", 15 * geo, "兹白・岩の仲間 防御力+" + 15 * geo + "%");
    if (hydro) buff("em", 60 * hydro, "兹白・水の仲間 熟知+" + 60 * hydro);
  }
  if (x.n === 122 && b.level >= 20 && party.stage === 2 && b.flameVeil)
    buff("em", 100, "ネフェル・偽りの帳 熟知+100");
  if (x.n === 125 && b.level >= 20 && b.moonCrit)
    buff(
      "cr",
      b.moonCrit * 5,
      "コロンビーナ・誘月 会心率+" + 5 * b.moonCrit + "%",
    );
  if (x.n === 136 && b.level >= 60 && b.stormCrit)
    buff(
      "cr",
      b.stormCrit * 5,
      "ミティヤ・ビーコン 会心率+" + 5 * b.stormCrit + "%",
    );
  if (b.laumaRes && get(119) && "水草".includes(type)) {
    const t = skillsOf(get(119))[1],
      v = t.skill.parameters.param8[t.lv - 1] * 100;
    buff("shred", v, "ラウマ・耐性−" + Number(v.toFixed(2)) + "%");
  }
  if (
    b.anchor &&
    get(147) &&
    config(get(147)).level >= 20 &&
    "氷雷".includes(type) &&
    team.some((v) => v.e === "氷")
  )
    buff("shred", 30, "ダニカ・輝映中の雷の錨 耐性−30%");
  if (b.lumi && get(130) && config(get(130)).level >= 20 && type === "岩")
    buff("shred", 15 * party.stage, "ルミ・岩耐性−" + 15 * party.stage + "%");
  if (b.noble && partySet(15007)) buff("atkPct", 20, "旧貴族4 攻撃力+20%");
  if (b.mill && partySet(15017)) buff("atkPct", 20, "千岩4 攻撃力+20%");
  if (b.vv && partySet(15002) && "炎水氷雷".includes(type))
    buff("shred", 40, "翠緑4 対象耐性−40%");
  if (b.deep && partySet(15025) && type === "草")
    buff("shred", 30, "深林4 草耐性−30%");
  const dragon = team.find(
    (v) => v !== x && v.build?.weapon === 14302 && v.weapon === "法器",
  );
  if (b.dragon && dragon)
    buff(
      "atkPct",
      24 + 6 * (dragon.build.refine - 1),
      "龍殺しの英傑譚の交代効果",
    );
  const support = (v) => {
    const d = v === x ? b : v.build || defaults;
    return [d, talents(db, v, p, d)[2]];
  };
  if (b.bennett && get(32)) {
    const v = get(32),
      [d, t] = support(v),
      weapon = weaponOf(db, v, d);
    const base =
      growth(db.chars, v.id, d.level).atk +
      (weapon ? growth(db.weaponStats, weapon.id, d.wl).atk : 0);
    const value =
      base * (t.skill.parameters.param4[t.lv - 1] + (v.c >= 1 ? 0.2 : 0));
    buff(
      "atkFlat",
      value,
      "ベネット 爆発Lv." + t.lv + " 攻撃力+" + Math.round(value),
    );
    if (v.c === 6 && type === "炎") buff("dmg", 15, "ベネット完凸 炎+15%");
  }
  if (b.fan && get(89)) {
    const [, t] = support(get(89)),
      value =
        Math.min(b.fan, get(89).c ? 400 : 300) *
        t.skill.parameters.param5[t.lv - 1] *
        100;
    buff(
      "dmg",
      value,
      "フリーナ 爆発Lv." + t.lv + " 与ダメージ+" + value.toFixed(1) + "%",
    );
  }
  if (b.jade && get(30)) buff("shred", 20, "玉璋シールド 耐性−20%");
  if (
    b.chef &&
    get(112) &&
    config(get(112)).level >= 60 &&
    "氷水".includes(type)
  ) {
    let v = [0, 5, 10, 15, 55][team.filter((t) => "氷水".includes(t.e)).length];
    buff("shred", v, "エスコフィエ 耐性−" + v + "%");
  }
  if (
    b.chev &&
    get(90) &&
    config(get(90)).level >= 20 &&
    get(90).e === "炎" &&
    team.every((t) => "炎雷".includes(t.e)) &&
    team.some((t) => t.e === "雷") &&
    "炎雷".includes(type)
  )
    buff("shred", 40, "シュヴルーズ 耐性−40%");
  if (b.waterSword && get(25)?.c >= 2 && type === "水")
    buff("shred", 15, "行秋2凸 水耐性−15%");
  if (x.n === 52 && x.c >= 2 && hit.index === 2)
    buff("ignore", 60, "雷電将軍2凸 爆発で防御力60%無視");
  if (x.n === 52 && b.level >= 60)
    buff(
      "雷",
      (s.er - 100) * 0.4,
      "雷電将軍 殊勝な御体（チャージ超過分の40%）",
    );
  if (x.n === 54) buff("cr", -100, "珊瑚宮心海 会心率−100%");
  if (
    x.n === 2 &&
    b.ayakaSkill &&
    b.level >= 20 &&
    ["通常", "重撃"].includes(kind)
  )
    buff("dmg", 30, "神里綾華 スキル後 通常・重撃+30%");
  if (x.n === 87 && b.fullHp && b.level >= 60)
    buff("水", 30, "ヌヴィレット HP80%以上 水+30%");
  if (x.n === 2 && b.ayaka && b.level >= 60)
    buff("氷", 18, "神里綾華 霰歩命中 氷+18%");
  if (x.n === 46 && b.low && b.level >= 60)
    buff("炎", 33, "胡桃 HP50%以下 炎+33%");
  if (x.n === 60 && b.level >= 20) {
    let v = [0, 6, 12, 18, 30][
      new Set(team.filter((t) => !t.special).map((t) => t.e)).size
    ];
    buff("hpPct", v, "夜蘭 元素タイプ数でHP+" + v + "%");
  }
  const ctx = {
    x,
    b,
    team,
    type,
    kind,
    hit,
    rx,
    s,
    buff,
    ts,
    statsOf,
    skillsOf,
    energy,
    isolated,
    weaponOf: (y) => weaponOf(db, y, config(y)),
    percentages,
    masteryValues,
  };
  const traits = applyTraits(ctx);
  share(ctx, traits);
  if (set === 15020) artifact("爆発", Math.min(75, s.er / 4));
  if (id === 13509)
    effect("atkPct", Math.min(num[2], ((s.er - 100) * num[1]) / 100));
  const hp = (ch?.hp ?? b.baseHP) * (1 + s.hpPct / 100) + s.hpFlat;
  const def = (ch?.def ?? b.baseDEF) * (1 + s.defPct / 100) + s.defFlat;
  if (id === 13501 || id === 11505)
    effect(
      "atkFlat",
      (hp * (num[1] + (id === 13501 && b.weaponOn ? num[3] : 0))) / 100,
    );
  if (id === 11511 && b.stacks)
    effect(
      "em",
      (hp * (num[1] * Math.min(3, b.stacks) + (b.stacks >= 3 ? num[2] : 0))) /
        100,
    );
  if (!isolated)
    for (const y of team) {
      if (y === x || config(y).stacks < 3 || ctx.weaponOf(y)?.id !== 11511)
        continue;
      const n = percentages(ctx.weaponOf(y).effects[config(y).refine - 1]);
      const em = (statsOf(y).hp * n[2]) / 100;
      traits.give(y.name + "・聖顕の鍵", "em", em);
      traits.sharedEm += em;
    }
  if (id === 13511)
    effect(
      "atkFlat",
      ((s.em - traits.sharedEm) * (num[0] + num[1] * Math.min(3, b.stacks))) /
        100,
    );
  if (id === 14506 && kind === "通常") effect("flat", (hp * num[1]) / 100);
  if (id === 14431 && b.weaponOn)
    effect("通常", Math.min(num[1], (hp * num[0]) / 1000));
  if (id === 11415 && b.weaponOn && kind === "スキル")
    effect("flat", (def * num[0]) / 100);
  if (id === 15511 && b.weaponOn && kind === "重撃")
    effect("flat", (s.em * num[1]) / 100);
  if (id === 11512 && b.weaponOn && ["通常", "スキル"].includes(kind))
    effect("flat", (s.em * num[1]) / 100);
  afterStats(ctx, traits, hp, def);
  if (id === 12510 && ["通常", "重撃"].includes(kind))
    effect("flat", (def * num[1]) / 100);
  if (x.n === 46 && b.huTao) {
    const v = Math.min(
      4 * baseAtk,
      hp * ts[1].skill.parameters.param2[ts[1].lv - 1],
    );
    buff("atkFlat", v, "胡桃 蝶導来世 攻撃力+" + Math.round(v));
  }
  const atk = baseAtk * (1 + s.atkPct / 100) + s.atkFlat;
  if (x.n === 96) {
    if (b.bond >= 30 && kind === "通常" && hit.index === 0)
      traits.give(
        "赤死の宴" + (x.c >= 1 ? "＋1凸" : ""),
        "flat",
        ((atk * b.bond) / 100) * (traits.param(ts[0], 12) + Number(x.c >= 1)),
      );
    if (x.c >= 6 && hit.index === 2)
      traits.give("アルレッキーノ6凸", "flat", ((atk * b.bond) / 100) * 7);
  }
  if ([120, 133].includes(x.n) && b.level >= 60) {
    const em = Math.min(160, atk * 0.08);
    buff("em", em, x.name + "・攻撃力参照 熟知+" + Number(em.toFixed(2)));
  }
  if (set === 15024 && b.artifactOn && kind === "通常")
    artifact("flat", 0.7 * atk);
  if(set===15049&&!activeSet?.combatEffects4&&b.artifactOn&&type==="氷")artifact("cr",special?.startsWith("星")?40:20);
  catalogueEffects(set?activeSet?.combatEffects4:null,context,artifact,"late");
  catalogueEffects(w?.combatEffects,context,effect,"late");
  const stats = { atk, hp, def, em: s.em, cr: s.cr, cd: s.cd, er: s.er };
  if (x.n === 52 && hit.index === 2 && b.resolve) {
    const gain =
      ts[2].skill.parameters[hit.name.includes("一太刀") ? "param2" : "param3"][
        ts[2].lv - 1
      ] *
      b.resolve *
      atk;
    buff("flat", gain, "願力 " + b.resolve + "層 基礎加算+" + Math.round(gain));
  }
  const rawBase = hit.terms.reduce((tot, t) => tot + t.ratio * stats[t.key], 0);
  let multiplier = traits.multiplier;
  if (
    x.n === 114 &&
    b.level >= 60 &&
    b.skirk &&
    (hit.index === 2 || (hit.index === 1 && kind === "通常"))
  ) {
    const layers = Math.min(
      b.skirk,
      team.filter((y) => y.n !== 114 && "氷水".includes(y.e)).length,
    );
    multiplier *= (hit.index === 2 ? [1, 1.05, 1.15, 1.6] : [1, 1.1, 1.2, 1.7])[
      layers
    ];
    notes.push("スカーク 死川渡り " + layers + "層（他の水・氷人数まで）");
  }
  if (x.n === 87 && hit.name.includes("衡平な裁量") && b.level >= 20) {
    const layers = clamp(b.dragonLayers + (x.c ? 1 : 0), 0, 3);
    multiplier *= [1, 1.1, 1.25, 1.6][layers];
    if (x.c >= 2) add("cd", 14 * layers);
    notes.push("遺龍の栄光 " + layers + "層（登場時の凸効果込み）");
  }
  if (special && x.n === 119 && hit.id !== "manual" && !event)
    multiplier = b.dew;
  const base = rawBase * multiplier;
  const bonus =
    s.dmg +
    (s[type] || 0) +
    (s[kind] || 0) +
    (type === "物理" ? 0 : s.elemental || 0);
  const ready = hit.terms.every(
    (t) =>
      t.ratio > 0 &&
      (ch ||
        t.key === "em" ||
        b[{ atk: "baseATK", hp: "baseHP", def: "baseDEF" }[t.key]] > 0),
  );
  if (id === 15517 && !w?.combatEffects && b.weaponOn && special?.startsWith("星")) effect("cd", num[1]);
  stats.cd = s.cd;
  const locked =
    !event &&
    ((x.n === 116 && hit.id === "2-999-0" && b.level < 20) ||
      (x.n === 126 && hit.name.includes("4段目追加") && party.stage < 2));
  const formula =
    special && !isolated
      ? reactionStats({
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
          weaponOf: (y) => weaponOf(db, y, config(y)),
        })
      : null;
  const value =
    locked || !ready
      ? null
      : special
        ? formula
          ? specialDamage({
              ...formula,
              source: event ? levelFactors[b.level] : base,
              coefficient: event ? event[3] : directCoefficient(special, b),
              em: stats.em,
              cr: stats.cr,
              cd: stats.cd,
              resist: resMult((b.res - s.shred) / 100),
            })
          : null
        : calculate({
            base: base + s.flat,
            level: b.level,
            enemy: b.enemy,
            res: b.res - s.shred,
            reduce: s.reduce,
            ignore: s.ignore,
            cr: s.cr,
            cd: s.cd,
            bonus,
            em: s.em,
            rx,
            element: type,
            rxBonus: s.reactionBonus,
          });
  return {
    special,
    locked,
    party,
    controls: traits.controls,
    autoType,
    energyTotal,
    multiplier,
    flat: s.flat,
    reduce: clamp(s.reduce, 0, 90),
    ts,
    hits,
    hit,
    kind,
    type,
    rx,
    ch,
    w,
    ws,
    art,
    set,
    ref,
    stats,
    baseAtk,
    value,
    bonus,
    notes,
    effects,
    setEffects,
    keys,
    shred: s.shred,
    ignore: s.ignore,
  };
}

// Participants default to the matching elements. Strike-specific effects use
// the reaction type, not the wearer's currently selected normal attack.
export function eventEstimates(db, p, active, config, rx) {
  const team = p.filter((y) => y && !y.special);
  const results = [];
  for (const event of events) {
    const [name, label, type] = event,
      found = rx.find((r) => r.name === name);
    if (!found) continue;
    const participants = team.filter(
      (y) =>
        found.es.includes(y.e) &&
        (y === active ? config : y.build || defaults).participates,
    );
    const missing = [...found.es].filter(
      (e) => !participants.some((y) => y.e === e),
    );
    const rows = participants.map((y) => {
      const d = y === active ? config : y.build || defaults;
      const r = buildStats(
        db,
        y,
        p,
        { ...d, res: config.res, shred: config.shred },
        false,
        event,
      );
      return {
        name: y.name,
        level: d.level,
        stats: r.stats,
        value: r.value,
        shred: r.shred,
        manual: !r.ch,
      };
    });
    results.push({
      name,
      label,
      type,
      rows,
      missing,
      total:
        missing.length || rows.some((r) => r.manual)
          ? null
          : combine(rows.map((r) => r.value)),
    });
  }
  return results;
}
