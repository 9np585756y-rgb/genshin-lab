import { roleNames, conversions, limits } from "./profiles.mjs?v=0.16-r2";
export const reactions = {
  蒸発: "水炎",
  溶解: "氷炎",
  過負荷: "雷炎",
  凍結: "水氷",
  燃焼: "草炎",
  原激化: "草雷",
  超激化: "草雷",
  草激化: "草雷",
  感電: "水雷",
  超電導: "氷雷",
  開花: "水草",
  烈開花: "水草炎",
  超開花: "水草雷",
  拡散: "風",
  結晶: "岩",
  ...Object.fromEntries(Object.entries(conversions).map(([r, [e]]) => [r, e])),
};
const resonance = {
  炎: "熱誠の炎 · 攻撃力",
  水: "治療の水 · HP上限",
  風: "迅速の風 · 移動・スタミナ・スキル間隔",
  雷: "強権の雷 · 対象反応で粒子",
  草: "蔓生の草 · 元素熟知",
  氷: "粉砕の氷 · 氷付着・凍結中の敵への会心率",
  岩: "不動の岩 · シールドと与ダメージ",
};
const stellar = "星電導",
  swirl = "星拡散";
const extra = [
  [3, 4, "shred", "爆発エリア内で風耐性低下"],
  [23, 1, "shred", "グゥオパァー命中で炎耐性低下"],
  [24, 1, "shield", "爆発時にシールド"],
  [24, 6, "shred", "爆発中は付近の雷耐性低下"],
  [25, 2, "shred", "剣雨命中で水耐性低下"],
  [25, 6, "", "強化剣雨命中で自身のエネルギー回復"],
  [31, 6, "", "オズの滞在延長と連携攻撃"],
  [32, 1, "", "攻撃力アップのHP制限を解除"],
  [
    32,
    6,
    "",
    "領域内の片手剣・両手剣・長柄に炎付与。物理運用や上書き可能な付与と競合",
  ],
  [39, 6, "buff", "爆発範囲内でHPが50%超なら熟知支援"],
  [45, 6, "shred", "爆発命中で物理耐性低下"],
  [48, 4, "shield", "爆発発動時にシールド"],
  [56, 6, "", "攻撃力バフ中に雷の会心ダメージ強化"],
  [76, 6, "", "爆発バフ中は風の会心ダメージ強化"],
  [87, 1, "guard", "登場時に遺龍の栄光1層・重撃中の中断耐性強化（本人）"],
  [89, 2, "", "HP変動によるテンション獲得量アップ"],
  [90, 6, "", "治療終了時に全体回復、治療で炎・雷ダメージ強化"],
  [103, 2, "shred", "岩のサンプル音源は常時有効"],
  [125, 6, "", "月の領域で月反応後、参加元素の会心ダメージ強化"],
];
export const names = (xs) => xs.map((x) => x.name).join("・");
export function inspect(slots) {
  const p = slots.filter(Boolean),
    team = p.filter((x) => !x.special),
    full = team.length === 4;
  const get = (n) => team.find((x) => x.n === n),
    has = (n) => !!get(n),
    tagged = (k) => team.filter((x) => x.roles.includes(k));
  const count = (es) => team.filter((x) => es.includes(x.e)).length,
    is = (es) => [...es].every((e) => count(e));
  const els = [...new Set(team.map((x) => x.e))],
    aura = "炎水雷氷",
    nAura = count(aura);
  const res = full
    ? els.length === 4
      ? ["交錯の護り · 全元素・物理耐性"]
      : els.filter((e) => count(e) > 1).map((e) => resonance[e])
    : [];
  let rx = [],
    checks = [],
    tips = [],
    issues = [];
  const test = (ok, title, why, strict = false) =>
    checks.push({ ok: !!ok, title, why, strict });
  const add = (r, es) => rx.push({ name: r, es });
  const enabled = (r) => team.filter((x) => x.specials.includes(r));
  const active = (r) => rx.some((x) => x.name === r);
  const moon = tagged("moon"),
    hex = tagged("hex");
  for (const [r, [es, ids, base]] of Object.entries(conversions)) {
    const who = enabled(r);
    if (who.length) {
      const ok = is(es);
      if (ok) add(r, es);
      test(
        ok,
        r + " · " + names(who),
        es.split("").join(" × ") +
          " で" +
          base +
          "を変換" +
          (!ok ? "。不足：" + [...es].filter((e) => !count(e)).join("・") : ""),
      );
    }
  }
  for (const [r, es] of Object.entries(reactions)) {
    if (conversions[r] || !is(es)) continue;
    if (es.length === 1) {
      for (let e of aura)
        if (
          count(e) &&
          !(e === "氷" && r === "拡散" && active(swirl)) &&
          !(e === "水" && r === "結晶" && active("月結晶"))
        )
          add(e + r, e + es);
    } else if (
      !Object.entries(conversions).some(([k, v]) => v[2] === r && active(k))
    )
      add(r, es);
  }
  if (active(swirl) && active(stellar))
    tips.push(
      "両方の星反応が可能。両方の輝映に対応するキャラでは、極星フィールド内の輝映・星電導が優先。",
    );
  if (active("超開花") || active("烈開花"))
    tips.push(
      "水と草で核を作り、" +
        (active("超開花") ? "雷で超開花" : "") +
        (active("烈開花") ? " 炎で烈開花" : "") +
        "。起爆役の攻撃が核に当たるか確認。",
    );
  if (active("原激化"))
    tips.push(
      "草＋雷で原激化。激化中に雷を重ねると超激化、草なら草激化。" +
        (count("水") ? "水付着が多いと開花で激化を消費。" : ""),
    );
  if (has(122) && moon.length >= 2 && active("月開花"))
    issues.push(
      "ネフェルの満照スキル中は草原核・豊穣の核が虚言の核に置換されます。15秒間は超開花・烈開花や核の破裂と競合。",
    );
  if (active("月開花"))
    tips.push(
      "月開花で草露を蓄積。草露の消費や月開花ダメージには対応する天賦が必要。",
    );
  if (moon.length)
    tips.push(
      "月兆・" +
        (moon.length >= 2 ? "満照" : "初照") +
        "（" +
        names(moon) +
        "）。月兆人数と反応変換は別判定。",
    );
  if (hex.length)
    test(
      hex.length >= 2,
      "魔導秘儀 · 候補" + hex.length + "人",
      names(hex) + "。対象2人以上が魔女の課題をクリア済みの場合。",
    );
  const roles = Object.fromEntries(
    Object.keys(roleNames).map((k) => [k, tagged(k)]),
  );
  const give = (n, key) => {
    if (key && get(n) && !roles[key].includes(get(n))) roles[key].push(get(n));
  };
  for (const [n, c, k, s] of extra)
    if (get(n)?.c >= c) {
      give(n, k);
      tips.push(get(n).name + " " + c + "凸 · " + s);
    }
  for (const [id, [es, title, detail]] of Object.entries(limits)) {
    const n = +id;
    if (!has(n)) continue;
    const ok = is(es) && count(es) === p.length;
    test(
      ok,
      get(n).name + " · " + title,
      [...es].join("・") + "のみ、各1人以上。" + detail,
      true,
    );
    if (ok && n === 90) {
      give(n, "shred");
      if (get(n).c >= 1) {
        give(n, "energy");
        tips.push(
          "シュヴルーズ1凸 · 本人以外の出場キャラが過負荷を起こすとエネルギー回復（間隔10秒）",
        );
      }
    }
    if (ok && n === 70)
      tips.push(
        "豊穣の核は超開花・烈開花に変化しない。自傷に備えて回復を用意。",
      );
  }
  if (has(114))
    tips.push(
      "スカーク · 死川渡りは他の水・氷キャラが各自の元素攻撃を命中させて最大" +
        (count("水氷") - 1) +
        "層。武芸伝授とは別条件。",
    );
  if (has(112))
    test(
      count("水氷") === 4,
      "エスコフィエ · 最大効果",
      "水・氷" +
        count("水氷") +
        "人。スキル・爆発命中で水・氷耐性−" +
        [0, 5, 10, 15, 55][count("水氷")] +
        "%。",
    );
  if (has(103)) {
    test(
      nAura >= 2,
      "シロネン · 回復型",
      "炎水雷氷が計" +
        nAura +
        "人。2人以上で爆発が回復型。スキル後の通常・落下命中で夜魂値を満たして耐性低下。",
    );
    if (nAura >= 2) {
      give(103, "heal");
      give(103, "shred");
    }
    if (get(103).c >= 1 && (nAura >= 2 || get(103).c >= 2)) give(103, "guard");
  }
  if (has(55)) {
    test(
      count("岩") >= 3,
      "ゴロー · 岩" + count("岩") + "人",
      "本人含め1人で防御、2人で中断耐性、3人で岩ダメージも強化。",
    );
    if (count("岩") >= 2) {
      give(55, "guard");
      if (get(55).c >= 4) {
        give(55, "heal");
        tips.push("ゴロー4凸 · 岩2人以上で爆発中に回復");
      }
    }
  }
  if (has(94))
    test(
      get(94).c ? count("岩") >= 2 : tagged("construct").length,
      "千織 · たもとの追加",
      get(94).c
        ? "1凸で他の岩キャラがいれば可。"
        : "岩元素創造物が必要。" + names(tagged("construct")),
    );
  if (has(87)) {
    let stacks = Math.min(3, els.length - 1 + Number(get(87).c >= 1));
    test(
      stacks === 3,
      "ヌヴィレット · 遺龍の栄光",
      "水関連の異なる反応を起こすと最大" +
        stacks +
        " / 3層の見込み（1凸の登場分込み）。",
    );
  }
  if (has(119)) {
    if (get(119).c && active("月開花")) {
      give(119, "heal");
      tips.push("ラウマ1凸 · 対応効果中に月開花で出場キャラを回復");
    }
    tips.push(
      "ラウマ · スキル後は" +
        (moon.length > 1
          ? "満照で月開花ダメージの会心を強化。"
          : "初照で開花・超開花・烈開花に会心を付与。"),
    );
  }
  if (get(125)?.c >= 1 && moon.length >= 2) {
    const buffs = [
      ["月感電", "energy", "エネルギー回復"],
      ["月開花", "guard", "中断耐性"],
      ["月結晶", "shield", "シールド"],
    ].filter(([k]) => active(k));
    if (buffs.length === 1) give(125, buffs[0][1]);
    if (buffs.length)
      tips.push(
        "コロンビーナ1凸・満照 · 引力値が最多の反応に応じて1つ発動。" +
          buffs.map(([k, , v]) => k + "で" + v).join("、"),
      );
  }
  if (has(98))
    tips.push("クロリンデの夜巡り中、穿夜以外の治療は命の契約に変換。");
  if (has(126))
    tips.push(
      "兹白 · 他の岩" +
        (count("岩") - 1) +
        "人で防御力＋" +
        15 * (count("岩") - 1) +
        "%、水" +
        count("水") +
        "人で熟知＋" +
        60 * count("水") +
        "。",
    );
  if (has(107)) {
    const ok = active("凍結") || active("溶解");
    test(
      ok,
      "シトラリ · 炎・水耐性低下",
      "イツパパがいる間に凍結か溶解が必要。",
    );
    if (ok) give(107, "shred");
  }
  if (has(128))
    test(
      count("風") >= 2 && [...aura].some((e) => count(e) >= 2),
      "ファルカ · 暁の風の行軍の最大強化",
      "風2人と炎水雷氷のいずれか同元素2人。片方のみでも強化あり。",
    );
  if (has(84))
    test(
      count("炎") >= 3,
      "リネ · フィナーレの喝采の最大強化",
      "炎付着中の敵に対して、他の炎キャラ2人まで追加強化。",
    );
  if (has(99))
    test(active("燃焼"), "エミリエ · 芳香", "燃焼している敵の近くで瓶を強化。");
  if (has(101))
    test(
      active("燃焼") || active("烈開花"),
      "キィニチ · 夜魂値",
      "燃焼または烈開花で夜魂値の獲得を補助。",
    );
  if (has(106)) {
    const others = team.filter(
      (x) =>
        x.n !== 106 && (x.region === "ナタ" || x.talent === "travelerpyro"),
    );
    tips.push(
      "マーヴィカ · 戦意は夜魂値消費や通常攻撃命中で獲得。ほかの夜魂候補：" +
        (names(others) || "なし"),
    );
  }
  if (has(89))
    test(
      roles.heal.length,
      "フリーナ · テンション獲得補助",
      "HPの増減で蓄積。ウーシア運用を想定し、プネウマの単体回復を別扱い。全体回復と好相性。",
    );
  if (has(96))
    tips.push(
      "アルレッキーノは戦闘中、自分の爆発以外で回復不可。シールドで保護。",
    );
  if (has(46) && has(32))
    tips.push(
      "胡桃のHP50%以下の強化とベネットの回復が競合。領域の使い分けを。",
    );
  if (has(52) && has(24))
    issues.push(
      "雷電将軍の爆発中の通常攻撃は爆発ダメージのため、北斗の放電を起動できません。",
    );
  if (has(93))
    tips.push(
      "閑雲の爆発で跳躍を補助。" +
        (has(26) || has(92) || has(111)
          ? "落下攻撃を主力にする仲間と好相性。"
          : "落下攻撃をローテーションに組み込みましょう。"),
    );
  const linked = team.filter((x) => [25, 50, 60].includes(x.n));
  if (linked.length)
    test(
      tagged("normal").length,
      names(linked) + " · 通常攻撃連動",
      "爆発中に通常攻撃の動作を挟む。" +
        (names(tagged("normal")) || "重撃・落下だけでは追撃が出ないので注意。"),
    );
  if (has(64))
    test(
      tagged("normal").some((x) => x.n !== 52),
      "雲菫 · 通常攻撃ダメージ支援",
      "通常攻撃のダメージが対象。爆発扱いの攻撃には乗らない。",
    );
  if (has(24))
    tips.push(
      "北斗の放電は通常・重撃の命中が必要。行秋や夜蘭の通常攻撃動作による追撃と区別。",
    );
  if (has(91))
    test(
      nAura >= 2,
      "ナヴィア · 相互連携ネットワークの最大強化",
      "炎水雷氷の仲間" +
        nAura +
        "人。攻撃力＋" +
        Math.min(nAura, 2) * 20 +
        "%（最大2層）。",
    );
  if (has(104)) {
    const types = els.filter((e) => aura.includes(e)).length;
    test(
      types >= (get(104).c >= 1 ? 2 : 3),
      "チャスカ · スピリット転化の確率最大",
      "炎水雷氷のうち" +
        types +
        "種類。無凸は3種類、1凸以上は2種類で確率最大。",
    );
  }
  if (has(123)) {
    const white = ["過負荷", "燃焼", "炎拡散", "炎結晶"].filter(active);
    if (white.length) {
      give(123, "shred");
      tips.push(
        "ドゥリン · 白焔の龍で" +
          white.join("・") +
          "を起こすと炎と反応した元素の耐性を低下。",
      );
    }
    if (active("蒸発") || active("溶解"))
      tips.push(
        "ドゥリン · 黒蝕の龍は本人が起こす蒸発・溶解を強化。白焔の龍の耐性低下とは選択制。",
      );
    if (get(123).c >= 1) {
      give(123, "buff");
      tips.push("ドゥリン1凸 · 白焔の龍で他の仲間の攻撃を強化。");
    }
  }
  if (has(127))
    test(
      count("水岩") >= 3,
      "イルーガ · 魔を狩る者の黄昏の最大強化",
      "水・岩が計" +
        count("水岩") +
        "人。3人まで夜鳴鶯の歌が強化され、月結晶で効果が増加。",
    );
  if (has(140) && active(swirl))
    tips.push(
      "ヴォジャニーツァ · スキルで星の嵐を流星の嵐に変化。生成・起爆で近くの敵の風耐性を6秒間35%低下。",
    );
  if (has(120))
    test(
      moon.length >= 2 && active("月感電"),
      "フリンズ · 厳冬の響き",
      "月兆2人以上の満照状態で、本人が起こす月感電のダメージを強化。",
    );
  if (has(115) && active("凍結"))
    tips.push(
      "ダリアの爆発で西風の恵みを受けたキャラが凍結を起こすと祝福を2層獲得。",
    );
  if (has(105))
    tips.push(
      "オロルンの宿霊玉を敵に当て、通常・重撃・落下攻撃を命中させると出場キャラの元素エネルギーを回復。",
    );
  if (has(137))
    test(
      count("雷") >= 2,
      "バレリー · 弾幕攻撃の奇襲",
      "爆発中、他の出場キャラの雷元素攻撃で衝撃エネルギーを獲得。",
    );
  if (has(129) && rx.some((r) => r.es.includes("氷")))
    tips.push(
      "ローエンの奇策中、仲間が氷関連反応を起こすと両者の攻撃力が8秒間アップ。",
    );
  if (has(76))
    test(
      count("風") > 1,
      "ファルザン · 風支援",
      "他の風キャラがいれば風バフと風耐性低下を共有可能。",
    );
  if (has(63))
    test(
      count("氷") > 1,
      "申鶴 · 氷翎",
      "他の氷キャラも氷ダメージで氷翎を消費可能。",
    );
  if (has(32) && has(23))
    tips.push(
      "ベネットの領域内で香菱の旋火輪を発動し、攻撃力強化を維持。炎粒子も香菱で受け取りましょう。",
    );
  if (has(73) && has(65) && count("水"))
    tips.push(
      "ナヒーダの印と水付着で核を生成。久岐忍の輪を核に当てて超開花を狙えます。",
    );
  if (count("炎") && count("雷") && count("草") && count("水"))
    issues.push(
      "炎と雷が同じ草原核を奪い合います。起爆役の元素を絞ると安定します。",
    );
  if (active("凍結") && count("炎"))
    issues.push("炎付着で溶解が起こると凍結維持が難しくなります。");
  const risk = team.filter(
    (x) => x.cost >= 70 && count(x.e) === 1 && !roles.energy.length,
  );
  const fixed = roles.main.filter((x) => !x.roles.includes("flex"));
  if (fixed.length > 1)
    issues.push(
      names(fixed) +
        "は出場時間が競合しやすい組み合わせ。交代時に強化が切れないか確認。",
    );
  if (!roles.main.length)
    issues.push(
      "メイン火力が未指定です。交代中心なら通常攻撃を担当する人を決めましょう。",
    );
  if (!roles.heal.length)
    issues.push(
      "継続回復役が不在です。" +
        (roles.shield.length
          ? "シールドの切れ目に注意。"
          : "回復役かシールド役を検討。"),
    );
  if (roles.apply.length < 2)
    issues.push(
      "継続的な元素付着の候補が少なめ。反応狙いなら控えから付着できる仲間を検討。",
    );
  if (risk.length)
    issues.push(
      names(risk) +
        "は爆発コスト70以上で同元素の仲間・充電支援なし。粒子の受け渡しとチャージ効率を確認。",
    );
  const optional = checks.filter((c) =>
    Object.keys(conversions).some((k) => c.title.startsWith(k + " · ")),
  );
  for (const check of optional)
    if (!check.ok) {
      const key = check.title.split(" · ")[0];
      if (enabled(key).every((x) => x.specials.some(active)))
        check.optional = true;
    }
  const missed = checks.filter((x) => !x.ok && !x.optional),
    fail = missed.filter((x) => x.strict);
  const protect = roles.shield.length || roles.guard.length;
  const gauge = (label, flags, why) => ({
    label,
    value: flags.filter(Boolean).length,
    total: flags.length,
    why,
  });
  const grades = [
    gauge(
      "火力の相性",
      [
        roles.main.length,
        roles.sub.length,
        roles.buff.length || roles.shred.length,
      ],
      "メイン・控え・強化か耐性低下を各1目盛り。",
    ),
    gauge(
      "元素反応",
      [
        rx.length,
        rx.length && roles.apply.length >= 2,
        rx.length && roles.trigger.length,
      ],
      "反応あり・付着候補2人以上・起爆候補。単色編成では低め。",
    ),
    gauge(
      "耐久",
      [roles.heal.length, roles.shield.length, protect],
      "回復・盾・攻撃を中断されにくい手段（盾含む）。",
    ),
    gauge(
      "エネルギー",
      [!risk.length, els.some((e) => count(e) > 1), roles.energy.length],
      "孤立した高コスト枠のリスクなし・同元素ペア・充電支援。",
    ),
    gauge(
      "性能の活用",
      [
        !fail.length,
        fixed.length <= 1,
        roles.main.length && (roles.sub.length || roles.buff.length),
      ],
      "専用条件の違反なし・出場競合なし・主力と控え火力か支援。",
    ),
    gauge(
      "操作のしやすさ",
      [
        fixed.length <= 1,
        protect,
        !issues.some((t) => /凍結維持|奪い合い|起動でき/.test(t)),
      ],
      "出場競合なし・中断対策・登録済みの付着や連動の衝突なし。",
    ),
    gauge(
      "編成条件",
      checks.filter((x) => !x.optional).map((x) => x.ok),
      "下の個別判定で満たした項目数。最大強化や任意の支援も含む。",
    ),
  ];
  return {
    team,
    full,
    res,
    els,
    rx,
    roles,
    checks,
    missed,
    fail,
    issues,
    tips,
    grades,
    risk,
    conflict: fixed.length > 1,
  };
}
