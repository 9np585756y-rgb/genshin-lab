// A rule registers a switch only for eligible characters. Both rendering and
// calculation use the same eligibility check, including when restoring JSON.
export const stacksMax = {
  dilucStacks: 3,
  xiaoTime: 5,
  xiaoSkill: 3,
  keqingHits: 4,
  yoiStacks: 10,
  yelanHp: 4,
  yelanTime: 15,
  chevStacks: 3,
  marks: 4,
  mirrors: 4,
  lyneyStacks: 3,
  drain: 4,
  ganyuStacks: 5,
  wrio: 5,
  wave: 5,
  monaDive: 3,
};
const flags =
  `itto ittoEnd ayatoLow wrioNormal wrioCharge xilonenDef ayakaDef ayakaDance lisaDef barb kaeya dawn dilucHigh dilucSix razorDef pepper guoba pyroWheel beidou beidouSelf rainSword jadeScreen kleeMine kleeFlower kleeSix sweeping chong ganyuShot ganyuField ganyuHit albedoEm albedoPlunge albedoFlower omen omenVape keqing keqingReaction swirlShare sucroseSkill sucroseBurst kazuha kazuhaTwo kazuhaSix yoi yoiCrit eye raidenAtk sara gorou gorouBurst yaeHit quill shenheArea shenheHold shenheTap yun ayatoField tighnariShot shrine quicken faruzan faruzanFlat mirrorSix mika lyney lyneyHit arleSix samples xilonenBless chefCrit coldDish elegy wolf freedom pines crane rosariaBack rosariaSix chevAtk`.split(
    " ",
  );
export const traitDefaults = Object.fromEntries([
  ...flags.map((k) => [k, false]),
  ...Object.keys(stacksMax).map((k) => [k, 0]),
]);
export function infusion(x, b, hit, kind) {
  if (hit.index !== 0 || hit.type !== "物理") return hit.type;
  if (x.n === 49 && b.yoi && kind === "通常") return "炎";
  if (
    (x.n === 57 && b.itto) ||
    (x.n === 34 && b.sweeping) ||
    (x.n === 26 && b.xiaoTime) ||
    (x.n === 96 && b.bond >= 30) ||
    (x.n === 46 && b.huTao) ||
    (x.n === 16 && b.dawn) ||
    (x.n === 47 && x.c >= 6 && b.kazuhaSix)
  )
    return x.e;
  return hit.type;
}
const labels = {
  cr: "会心率",
  cd: "会心ダメージ",
  em: "元素熟知",
  atkPct: "攻撃力",
  defPct: "防御力",
  hpPct: "HP上限",
  atkFlat: "攻撃力",
  defFlat: "防御力",
  reduce: "敵防御低下",
  ignore: "防御無視",
  shred: "対象耐性低下",
  flat: "基礎加算",
  dmg: "与ダメージ",
  er: "元素チャージ効率",
  reactionBonus: "反応ボーナス",
};
export function applyTraits({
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
}) {
  const controls = [],
    get = (n) => team.find((y) => y.n === n),
    level = (v) => (v === x ? b.level : (v?.build?.level ?? 90));
  const members = team.filter((v) => !v.special),
    count = (e) => members.filter((y) => e.includes(y.e)).length;
  const varied = new Set(members.map((v) => v.e)).size;
  const basic = ["通常", "重撃", "落下"].includes(kind),
    normal = kind === "通常",
    charged = kind === "重撃",
    skill = kind === "スキル",
    burst = kind === "爆発";
  const own = x.n,
    c = x.c,
    a1 = b.level >= 20,
    a4 = b.level >= 60;
  const selectable = (key, name, ok = true) => {
    if (!ok) return 0;
    controls.push({ key, name, max: stacksMax[key] });
    return b[key];
  };
  const give = (label, key, value) => {
    if (!Number.isFinite(value) || value === 0) return;
    const unit = ["flat", "atkFlat", "defFlat", "em"].includes(key) ? "" : "%";
    buff(
      key,
      value,
      label +
        "　" +
        (labels[key] || key) +
        " +" +
        Number(value.toFixed(2)) +
        unit,
    );
  };
  const param = (t, n) => t.skill.parameters["param" + n][t.lv - 1];
  const q = (n, i, k) => param(skillsOf(get(n))[i], k);
  const teammate = (n, key, label, ok = true, minC = 0, minLevel = 1) => {
    const v = get(n);
    return selectable(
      key,
      v?.name + (minC ? minC + "凸" : "") + "・" + label,
      !!v && ok && v.c >= minC && level(v) >= minLevel,
    );
  };
  const self = (n, key, label, ok = true, minC = 0, minLevel = 1) =>
    own === n && teammate(n, key, label, ok, minC, minLevel);
  const addIf = (n, key, label, stat, val, ok = true, minC = 0, minLv = 1) => {
    if (teammate(n, key, label, ok, minC, minLv))
      give(get(n).name + (minC ? minC + "凸" : ""), stat, val);
  };
  let multiplier = 1,
    sharedEm = 0;
  if (own === 25 && a4) give("行秋・虚実の筆", "水", 20);
  if (own === 34 && c >= 2 && charged) give("ノエル2凸", "重撃", 15);
  if (own === 41 && a4)
    give("モナ・運命の流れに任せましょう！", "水", s.er * 0.2);
  if (own === 58 && skill && c >= 6) give("八重神子6凸", "ignore", 60);
  if (own === 69 && charged && c >= 1) give("ティナリ1凸", "cr", 15);
  if (own === 96) give("アルレッキーノ・戦闘中", "炎", 40);
  if (self(2, "ayakaDance", "薄氷の舞が有効", charged, 6))
    give("神里綾華6凸", "重撃", 298);
  if (self(15, "kaeya", "敵に氷付着", normal || charged, 1))
    give("ガイア1凸", "cr", 15);
  if (self(16, "dawn", "黎明の炎付与中") && a4)
    give("ディルック・黎明", "炎", 20);
  if (self(16, "dilucHigh", "敵HP50%超", true, 1))
    give("ディルック1凸", "dmg", 15);
  give(
    "ディルック2凸",
    "atkPct",
    10 * self(16, "dilucStacks", "被弾による強化層数", true, 2),
  );
  if (self(16, "dilucSix", "スキル後の強化通常", normal, 6))
    give("ディルック6凸", "通常", 30);
  if (self(24, "beidouSelf", "最大反撃後10秒", normal || charged, 0, 60))
    give("北斗・満天の霹靂", "dmg", 15);
  if (self(25, "rainSword", "爆発継続中のスキル", skill, 4)) multiplier *= 1.5;
  const xt = self(26, "xiaoTime", "爆発中の段階（開始時1、3秒ごと＋1）");
  if (xt) {
    if (basic) give("魈・靖妖儺舞", "dmg", param(ts[2], 1) * 100);
    if (a1) give("魈・継続強化", "dmg", xt * 5);
  }
  give(
    "魈・風輪両立",
    "スキル",
    15 * self(26, "xiaoSkill", "スキル連続使用の強化層数", skill, 0, 60),
  );
  if (self(29, "kleeFlower", "爆裂花火を消費", charged, 0, 20))
    give("クレー・爆裂花火", "重撃", 50);
  self(34, "sweeping", "大掃除の攻撃力転換中");
  if (
    self(
      37,
      "ganyuShot",
      "霜華の矢から5秒以内",
      hit.name.includes("霜華"),
      0,
      20,
    )
  )
    give("甘雨・霜華", "cr", 20);
  if (
    self(
      38,
      "albedoFlower",
      "敵HP50%未満",
      hit.name.includes("刹那の花"),
      0,
      20,
    )
  )
    give("アルベド・刹那の花", "dmg", 25);
  give(
    "モナ6凸",
    "重撃",
    60 * self(41, "monaDive", "虚実流動の強化秒数", charged, 6),
  );
  if (self(42, "keqing", "天街巡遊後8秒", true, 0, 60)) {
    give("刻晴・天街巡遊", "cr", 15);
    give("刻晴・天街巡遊", "er", 15);
  }
  if (self(42, "keqingReaction", "雷反応後10秒", true, 4))
    give("刻晴4凸", "atkPct", 25);
  give(
    "刻晴6凸",
    "雷",
    6 * self(42, "keqingHits", "8秒内の攻撃種別数", true, 6),
  );
  if (self(45, "rosariaBack", "背後からスキル命中後5秒", true, 0, 20))
    give("ロサリア・背後攻撃", "cr", 12);
  self(47, "kazuhaSix", "スキル・爆発後5秒", basic, 6);
  if (self(49, "yoi", "焔硝の庭火舞い発動中", normal))
    multiplier *= param(ts[1], 4);
  give(
    "宵宮・袖火百景図",
    "炎",
    2 * self(49, "yoiStacks", "通常攻撃命中の層数", true, 0, 20),
  );
  if (self(49, "yoiCrit", "炎会心後6秒", true, 2)) give("宵宮2凸", "炎", 25);
  if (self(69, "tighnariShot", "花筐の矢発射後4秒", true, 0, 20))
    give("ティナリ・花筐の矢", "em", 50);
  const marks = self(73, "marks", "蘊種印の敵数（4体以上は4）", true, 4);
  if (marks) give("ナヒーダ4凸", "em", 80 + 20 * marks);
  give(
    "アルハイゼン2凸",
    "em",
    50 * self(78, "mirrors", "8秒内の鏡生成数", true, 2),
  );
  if (self(78, "mirrorSix", "鏡上限時の生成後6秒", true, 6)) {
    give("アルハイゼン6凸", "cr", 10);
    give("アルハイゼン6凸", "cd", 70);
  }
  if (self(84, "lyney", "炎付着中の敵", true, 0, 60))
    give("リネ・炎の人数", "dmg", Math.min(100, 60 + 20 * (count("炎") - 1)));
  give(
    "リネ2凸",
    "cd",
    20 * self(84, "lyneyStacks", "一意専心の層数", true, 2),
  );
  self(57, "itto", "憤怒の鬼王発動中");
  if (teammate(57, "ittoEnd", "爆発終了後10秒", true, 4)) {
    give("荒瀧一斗4凸", "defPct", 20);
    give("荒瀧一斗4凸", "atkPct", 20);
  }
  if (own === 57 && c >= 6 && charged) give("荒瀧一斗6凸", "cd", 70);
  if (self(103, "xilonenDef", "夜魂バースト後15秒", true, 0, 60))
    give("シロネン・夜魂バースト", "defPct", 20);
  if (own === 66) {
    selectable("wave", "神里綾人・浪閃の層数");
    controls.at(-1).max = c >= 2 ? 5 : 4;
    if (c >= 2 && b.wave >= 3) give("神里綾人2凸", "hpPct", 50);
    if (self(66, "ayatoLow", "敵HP50%以下", hit.name.includes("瞬水剣"), 1))
      give("神里綾人1凸", "dmg", 40);
  }
  if (self(86, "wrioNormal", "烈霜の懲戒中・HP50%超", normal))
    multiplier *= param(ts[1], 1);
  if (self(86, "wrioCharge", "恩典の戒めを消費", charged, 0, 20)) {
    give("リオセスリ・恩典の戒め", "dmg", c >= 1 ? 200 : 50);
    if (c >= 6) {
      give("リオセスリ6凸", "cr", 10);
      give("リオセスリ6凸", "cd", 80);
    }
  }
  const wr = self(86, "wrio", "抵罪の赦免の層数", true, 0, 60);
  if (wr) {
    give("リオセスリ・抵罪の赦免", "atkPct", 6 * wr);
    if (c >= 2 && burst) give("リオセスリ2凸", "爆発", 40 * wr);
  }
  const salon = own === 89 && /^2-[234]-/.test(hit.id);
  if (salon) {
    const drained = self(89, "drain", "サロンメンバーがHPを消費した人数");
    multiplier *= 1 + 0.1 * Math.min(drained, members.length);
  }
  if (own === 89 && c >= 2 && b.fan >= 400)
    give("フリーナ2凸", "hpPct", 0.35 * b.overflowFan);
  if (self(96, "arleSix", "スキル発動後20秒", normal || burst, 6)) {
    give("アルレッキーノ6凸", "cr", 10);
    give("アルレッキーノ6凸", "cd", 70);
  }
  addIf(2, "ayakaDef", "霜滅命中後6秒", "reduce", 30, true, 4);
  addIf(6, "lisaDef", "薔薇の雷光命中後10秒", "reduce", 15, true, 0, 60);
  addIf(14, "barb", "スキル中に出場", "水", 15, type === "水", 2);
  addIf(20, "razorDef", "スキル短押し命中後7秒", "reduce", 15, true, 4);
  addIf(23, "pepper", "唐辛子を拾って10秒", "atkPct", 10, true, 0, 60);
  addIf(23, "guoba", "グゥオパァー命中後6秒", "shred", 15, type === "炎", 1);
  addIf(
    23,
    "pyroWheel",
    "旋火輪の展開中",
    "炎",
    15,
    type === "炎" && !(own === 23 && burst),
    6,
  );
  addIf(24, "beidou", "雷斫り中・近くの敵", "shred", 15, type === "雷", 6);
  addIf(27, "jadeScreen", "璇璣屏を通過", "岩", 12, type === "岩", 0, 60);
  addIf(29, "kleeMine", "ブービートラップ命中後10秒", "reduce", 23, true, 2);
  addIf(29, "kleeSix", "爆発発動後25秒", "炎", 10, type === "炎", 6);
  addIf(
    36,
    "chong",
    "領域終了時の霊刃命中後8秒",
    "shred",
    10,
    type === "氷",
    0,
    60,
  );
  addIf(37, "ganyuField", "爆発領域内", "氷", 20, type === "氷", 0, 60);
  addIf(37, "ganyuHit", "霜華命中後6秒", "shred", 15, type === "氷", 1);
  give(
    "甘雨4凸",
    "dmg",
    5 *
      teammate(37, "ganyuStacks", "領域内の段階（初期1、3秒ごと＋1）", true, 4),
  );
  addIf(38, "albedoEm", "爆発発動後10秒", "em", 125, true, 0, 60);
  addIf(38, "albedoPlunge", "陽華の領域内", "落下", 30, kind === "落下", 4);
  if (teammate(41, "omen", "星異の敵")) {
    give("モナ・星異", "dmg", 100 * q(41, 2, 10));
    if (get(41).c >= 4) give("モナ4凸", "cr", 15);
  }
  addIf(
    41,
    "omenVape",
    "星異の敵に命中後8秒",
    "reactionBonus",
    15,
    rx === "蒸発",
    1,
  );
  const swirlable = "炎水氷雷";
  addIf(
    43,
    "swirlShare",
    "自身の元素を拡散後8秒",
    "em",
    50,
    swirlable.includes(x.e),
    0,
    20,
  );
  addIf(
    43,
    "sucroseBurst",
    "爆発で対象元素に変化",
    type,
    20,
    swirlable.includes(type),
    6,
  );
  addIf(45, "rosariaSix", "爆発命中後10秒", "shred", 20, type === "物理", 6);
  const kaz2 = teammate(47, "kazuhaTwo", "流風秋野の領域内", true, 2);
  if (kaz2) give("楓原万葉2凸", "em", 200);
  addIf(52, "raidenAtk", "夢想の一心の終了後10秒", "atkPct", 30, own !== 52, 4);
  const cost = energy(ts[2]);
  if (teammate(52, "eye", "雷罰悪曜の眼が有効", burst && cost))
    give("雷電将軍・必要エネルギー" + cost, "爆発", q(52, 1, 4) * cost * 100);
  if (teammate(55, "gorou", "旗の領域内・出場中")) {
    const n = Math.min(3, count("岩"));
    give("ゴロー・旗", "defFlat", q(55, 1, 2));
    if (n >= 3) give("ゴロー・粉砕", "岩", q(55, 1, 3) * 100);
    if (type === "岩" && get(55).c >= 6)
      give("ゴロー6凸", "cd", [0, 10, 20, 40][n]);
  }
  addIf(55, "gorouBurst", "爆発後12秒", "defPct", 25, true, 0, 20);
  addIf(58, "yaeHit", "殺生櫻命中後5秒", "雷", 20, type === "雷", 4);
  give(
    "夜蘭4凸",
    "hpPct",
    10 * teammate(60, "yelanHp", "25秒内に糸でマークした敵数", true, 4),
  );
  const sec = teammate(
    60,
    "yelanTime",
    "出場中・爆発の段階（開始時1、毎秒＋1）",
    true,
    0,
    60,
  );
  if (sec) give("夜蘭・玲瓏一擲", "dmg", Math.min(50, 1 + 3.5 * (sec - 1)));
  if (
    teammate(
      63,
      "shenheArea",
      "敵と出場キャラが爆発領域内",
      ["氷", "物理"].includes(type),
    )
  ) {
    give("申鶴・領域", "shred", q(63, 2, 2) * 100);
    if (type === "氷") {
      if (level(get(63)) >= 20) give("申鶴・領域", "氷", 15);
      if (get(63).c >= 2) give("申鶴2凸", "cd", 15);
    }
  }
  addIf(63, "shenheTap", "一回押し後10秒", "dmg", 15, !basic, 0, 60);
  addIf(63, "shenheHold", "長押し後15秒", "dmg", 15, basic, 0, 60);
  if (teammate(66, "ayatoField", "水囿の領域内", normal))
    give("神里綾人・水囿", "通常", 100 * q(66, 2, 2));
  addIf(
    73,
    "quicken",
    "蘊種印の敵が激化を受けて8秒以内",
    "reduce",
    30,
    true,
    2,
  );
  if (
    teammate(76, "faruzan", "祈風の恵みと敵の耐性低下が有効", type === "風")
  ) {
    give("ファルザン・爆発", "風", 100 * q(76, 2, 2));
    give("ファルザン・爆発", "shred", 100 * q(76, 2, 4));
    if (get(76).c >= 6) give("ファルザン6凸", "cd", 40);
  }
  addIf(80, "mika", "霊風状態・出場中", "cd", 60, type === "物理", 6);
  addIf(84, "lyneyHit", "炎重撃命中後6秒", "shred", 20, type === "炎", 4);
  give(
    "シュヴルーズ6凸",
    "dmg",
    20 *
      teammate(
        90,
        "chevStacks",
        "8秒内に受けた治療の層数",
        "炎雷".includes(type),
        6,
      ),
  );
  addIf(
    112,
    "chefCrit",
    "水・氷4人でスキルか爆発後15秒",
    "cd",
    60,
    type === "氷" && count("水氷") === 4,
    1,
    60,
  );
  const converted = count(swirlable),
    geoAlways = get(103)?.c >= 2;
  const active = teammate(
    103,
    "samples",
    "変化した音源2個以上・起動中",
    converted >= 2,
  );
  const bless = self(103, "xilonenBless", "夜魂の加護中");
  if (bless && converted < 2 && a1 && (normal || kind === "落下"))
    give("シロネン・夜魂", "dmg", 30);
  const geo =
    geoAlways || (bless && converted < 3) || (active && converted < 3);
  if (
    get(103) &&
    ((geo && type === "岩") ||
      (active && swirlable.includes(type) && count(type)))
  )
    give("シロネン・音源", "shred", 100 * q(103, 1, 2));
  if (geoAlways) {
    if (x.e === "岩") give("シロネン2凸", "dmg", 50);
    if (active && x.e === "炎") give("シロネン2凸", "atkPct", 45);
    if (active && x.e === "水") give("シロネン2凸", "hpPct", 45);
    if (active && x.e === "氷") give("シロネン2凸", "cd", 60);
  }
  return {
    controls,
    multiplier,
    sharedEm,
    salon,
    teammate,
    selectable,
    give,
    param,
    q,
    get,
    level,
    kaz2,
    basic,
    normal,
    charged,
    skill,
    burst,
    varied,
    count,
  };
}

// A support snapshot includes its build, resonance and non-recursive effects.
// Never feed a derived EM share back into another percentage-based EM share.
export function share(ctx, t) {
  const {
    team,
    x,
    b,
    type,
    s,
    statsOf,
    isolated,
    weaponOf,
    masteryValues,
    percentages,
  } = ctx;
  const {
    give,
    selectable,
    teammate,
    get,
    level,
    q,
    kaz2,
    normal,
    burst,
    basic,
    varied,
  } = t;
  const hasWeapon = (id) =>
    team.filter((y) => !y.special && weaponOf(y)?.id === id);
  const description = (y) =>
    weaponOf(y).effects[(y === x ? b : y.build).refine - 1] || "";
  for (const y of hasWeapon(14511))
    if (y !== x)
      give(y.name + "・千夜に浮かぶ夢", "em", masteryValues(description(y))[1]);
  let millennial = 0;
  for (const [id, key, name, stat] of [
    [15503, "elegy", "終焉を嘆く詩", "em"],
    [11503, "freedom", "蒼古なる自由への誓い", "basic"],
    [12503, "pines", "松韻の響く頃"],
    [12502, "wolf", "狼の末路"],
    [14515, "crane", "鶴鳴の余韻", "落下"],
  ]) {
    const users = hasWeapon(id);
    if (
      !users.length ||
      !selectable(key, name + "・チーム強化中（同名は最高精錬）")
    )
      continue;
    const refs = users.map(description),
      values = refs.map(percentages);
    if (stat === "落下") {
      give(name, stat, Math.max(...values.map((n) => n[0])));
      continue;
    }
    const atk = Math.max(...values.map((n) => n.at(-1)));
    if (id === 12502) give(name, "atkPct", atk);
    else millennial = Math.max(millennial, atk);
    if (stat === "em")
      give(name, "em", Math.max(...refs.map((r) => masteryValues(r)[1])));
    if (stat === "basic" && basic)
      give(name, "dmg", Math.max(...values.map((n) => n[1])));
  }
  give("千年の大楽章（最大値）", "atkPct", millennial);
  if (isolated) return;
  if (
    teammate(
      47,
      "kazuha",
      "対象元素を拡散して8秒以内",
      "炎水氷雷".includes(type),
      0,
      60,
    )
  ) {
    const v = get(47),
      em =
        v === x
          ? s.em
          : statsOf(v).em + (kaz2 && !v.build?.kazuhaTwo ? 200 : 0);
    give("楓原万葉・熟知" + Math.round(em), type, 0.04 * em);
  }
  if (
    teammate(43, "sucroseSkill", "スキルか爆発命中後8秒", x.n !== 43, 0, 60)
  ) {
    const em = statsOf(get(43)).em * 0.2;
    give("スクロース・熟知共有", "em", em);
    t.sharedEm += em;
  }
  if (teammate(73, "shrine", "摩耶の宮殿内・出場中")) {
    if (level(get(73)) >= 20) {
      const highest = Math.max(
        ...team
          .filter((y) => !y.special)
          .map((y) => (y === x ? s.em - t.sharedEm : statsOf(y).em)),
      );
      const em = Math.min(250, highest * 0.25);
      give("ナヒーダ・最高熟知" + Math.round(highest), "em", em);
      t.sharedEm += em;
    }
    const pyro = Math.min(2, t.count("炎") + Number(x.c >= 1));
    if (x.n === 73 && ctx.hit.name.includes("滅浄三業") && pyro)
      give("摩耶の宮殿・炎" + pyro, "dmg", 100 * q(73, 2, pyro));
  }
  if (teammate(56, "sara", "天狗呪雷の強化中")) {
    give(
      "九条裟羅・天狗呪雷",
      "atkFlat",
      statsOf(get(56)).baseAtk * q(56, 1, 2),
    );
    if (type === "雷" && get(56).c >= 6) give("九条裟羅6凸", "cd", 60);
  }
  if (teammate(63, "quill", "氷翎の残り回数あり", type === "氷"))
    give("申鶴・氷翎", "flat", statsOf(get(63)).atk * q(63, 1, 3));
  if (teammate(64, "yun", "飛雲旗陣が有効", normal)) {
    const v = get(64),
      extra = level(v) >= 60 ? [0, 0.025, 0.05, 0.075, 0.115][varied] : 0;
    give(
      "雲菫・飛雲旗陣（" + varied + "元素）",
      "flat",
      statsOf(v).def * (q(64, 2, 2) + extra),
    );
    if (v.c >= 2) give("雲菫2凸", "通常", 15);
  }
  if (
    teammate(
      76,
      "faruzanFlat",
      "烈風護持を消費する一撃",
      type === "風" && b.faruzan,
      0,
      60,
    )
  )
    give("ファルザン・烈風護持", "flat", statsOf(get(76)).baseAtk * 0.32);
  if (
    teammate(
      90,
      "chevAtk",
      "マグナムブレット発射後30秒",
      "炎雷".includes(x.e),
      0,
      60,
    )
  )
    give(
      "シュヴルーズ・HP参照",
      "atkPct",
      Math.min(40, statsOf(get(90)).hp / 1000),
    );
  if (
    teammate(
      112,
      "coldDish",
      "冷製料理を消費・出場中",
      type === "氷" && x.n !== 112,
      2,
    )
  )
    give("エスコフィエ2凸", "flat", 2.4 * statsOf(get(112)).atk);
}
export function afterStats(ctx, t, hp, def) {
  const { x, s, b, hit, ts } = ctx,
    { give, normal, charged, burst, skill, basic, param } = t;
  const own = x.n,
    c = x.c,
    a4 = b.level >= 60;
  if (own === 57 && b.itto)
    give("荒瀧一斗・鬼王", "atkFlat", param(ts[2], 2) * def);
  if (own === 57 && a4 && hit.name.includes("逆袈裟"))
    give("荒瀧一斗・逆袈裟", "flat", def * 0.35);
  if (own === 66 && hit.name.includes("瞬水剣"))
    give(
      "神里綾人・浪閃",
      "flat",
      hp * param(ts[1], 5) * Math.min(c >= 2 ? 5 : 4, b.wave),
    );
  if (own === 30 && a4)
    give(
      "鍾離・HP上限参照",
      "flat",
      hp * (basic ? 0.0139 : skill ? 0.019 : 0.33),
    );
  if (own === 34 && b.sweeping)
    give(
      "ノエル・大掃除" + (c >= 6 ? "＋6凸" : ""),
      "atkFlat",
      def * (param(ts[2], 3) + (c >= 6 ? 0.5 : 0)),
    );
  if (own === 47 && c >= 6 && b.kazuhaSix && basic)
    give("楓原万葉6凸", "dmg", s.em * 0.2);
  if (own === 58 && a4 && skill) give("八重神子・殺生櫻", "dmg", s.em * 0.15);
  if (own === 69 && a4 && (charged || burst))
    give("ティナリ・熟知参照", "dmg", Math.min(60, s.em * 0.06));
  if (own === 73 && a4 && hit.name.includes("滅浄三業")) {
    const em = Math.min(800, Math.max(0, s.em - 200));
    give("ナヒーダ・滅浄三業", "dmg", em * 0.1);
    give("ナヒーダ・滅浄三業", "cr", em * 0.03);
  }
  if (own === 78 && a4 && (hit.name.includes("光幕") || burst))
    give("アルハイゼン・熟知参照", "dmg", Math.min(100, s.em * 0.1));
  if (t.salon && a4)
    give("フリーナ・サロンメンバー", "dmg", Math.min(28, hp * 0.0007));
}
