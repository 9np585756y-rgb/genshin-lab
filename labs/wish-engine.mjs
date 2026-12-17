// Mechanics and estimated rates are documented in docs/labs.md.
export const types = {
  character: "キャラ",
  weapon: "武器",
  standard: "恒常",
  chronicled: "集録",
  memory: "追憶",
};
export const isChar = (id) =>
  String(id).startsWith("1000") && String(id).length === 8;
const ver = (v) => {
  const [a, b] = v.split(".");
  return +a * 100 + +b;
};
export function archive(g, chars, rules) {
  const out = [];
  function add(phase, kind, banner, id, featured = [], pu4 = []) {
    const { version, start, end } = phase,
      v = ver(version);
    const settings = Object.assign(
      {},
      ...rules.changes.filter((c) => ver(c.from) <= v),
    );
    const special = rules.special[phase.id],
      weapon = kind === "weapon",
      standard = kind === "standard";
    const char5 = Object.entries(rules.standard)
      .filter(([k]) => ver(k) <= v)
      .flatMap(([, arr]) => arr);
    const char4 = chars
      .filter(
        (x) =>
          x.rarity === 4 &&
          g.debut[x.id]?.version &&
          (ver(g.debut[x.id].version) < v || g.debut[x.id].version === "1.0") &&
          (standard || special || !rules.starter.includes(x.id)),
      )
      .map((x) => x.id);
    const off = (arr, pu) => arr.filter((k) => !pu.includes(k));
    const c4 =
      special && special.char4 !== "standard" ? special.char4 : off(char4, pu4);
    const w4 = off([...rules.weapon4, ...(special?.extra4 || [])], pu4);
    const c5 = special ? featured : weapon ? [] : off(char5, featured);
    const w5 = special
      ? special.weapon5
      : weapon || standard
        ? off(rules.weapon5, featured)
        : [];
    out.push({
      id,
      phase: phase.id,
      kind,
      start,
      end,
      version,
      title: banner?.title || "奔走世間",
      banner,
      channel: special ? "chronicled" : kind,
      rate: rules.rates[weapon ? "weapon" : "normal"],
      cap: special ? 1 : weapon ? settings.fate : 0,
      radiance: kind === "character" && settings.radiance,
      targets: special
        ? [...c5, ...w5]
        : standard
          ? [...char5, ...w5]
          : featured,
      pu4,
      c4,
      w4,
      c5,
      w5,
      three: rules.star3,
    });
  }
  for (const p of g.phases)
    for (const k of p.five)
      add(
        p,
        "character",
        p.banners.find((b) => b.character === k),
        p.id + "-" + k,
        [k],
        p.four,
      );
  for (const p of g.weaponPhases)
    add(p, "weapon", p.banners[0], p.id, p.five, p.four);
  for (const p of g.chronicled) {
    const spec = rules.special[p.id];
    if (spec) add(p, spec.kind, p.banners[0], p.id, p.five);
  }
  for (const version of new Set(g.phases.map((p) => p.version)))
    add({ version, id: "std-" + version }, "standard", null, "std-" + version);
  return out.reverse();
}
export const freshCounter = () => ({
  p5: 0,
  p4: 0,
  g5: false,
  g4: false,
  loss: 0,
  banner: "",
  path: "",
  fate: 0,
});
export const fresh = () => ({
  version: 1,
  counters: {},
  bag: {},
  history: [],
  total: 0,
  stars: 0,
  miss: 0,
  intervals: 0,
  stones: { gems: 0, pink: 0, blue: 0 },
});
export const pathChanged = (c, b, target) =>
  c.banner !== b.id || c.path !== target;
export function setPath(c, b, target) {
  if (!b.targets.includes(target) && !(target === "" && b.kind === "weapon"))
    throw Error("対象を選んでください");
  if (pathChanged(c, b, target)) c.fate = 0;
  c.path = target;
  c.banner = b.id;
}
export function odds(b, c, soft = true) {
  const r = b.rate,
    n = c.p5 + 1,
    m = c.p4 + 1;
  const five =
    n >= r.hard
      ? 1
      : Math.min(
          1,
          r.five + (soft ? Math.max(0, n - r.soft + 1) * r.slope : 0),
        );
  const four =
    m >= 10
      ? 1
      : Math.min(
          1,
          r.four + (soft ? Math.max(0, m - r.boost4 + 1) * r.step4 : 0),
        );
  return { five, four: Math.min(four, 1 - five) };
}
export function draw(b, c, random = Math.random, soft = true) {
  const pick = (a) => a[Math.floor(random() * a.length)];
  const split = (a, d) => pick(random() < 0.5 ? a : d);
  const { five, four } = odds(b, c, soft),
    u = random();
  c.p5++;
  c.p4++;
  if (u < five) {
    const gap = c.p5;
    c.p5 = 0;
    let id,
      reason = "",
      miss = false;
    if (b.kind === "standard") {
      id = split(b.c5, b.w5);
    } else if (b.channel === "chronicled") {
      const pool = isChar(c.path) ? b.c5 : b.w5;
      if (c.fate) {
        id = c.path;
        reason = "軌定確定";
      } else if (random() < 0.5) id = c.path;
      else {
        id = pick(pool.filter((x) => x !== c.path));
        miss = true;
      }
    } else {
      const fixed = c.path && b.cap > 0 && c.fate >= b.cap;
      if (fixed) {
        id = c.path;
        reason = "軌定確定";
      } else if (c.g5) {
        id = pick(b.targets);
        reason = "PU確定";
      } else if (random() < b.rate.pu) {
        id = pick(b.targets);
        if (b.radiance) c.loss = Math.max(0, c.loss - 1);
      } else if (
        b.radiance &&
        (c.loss >= 3 || (c.loss === 2 && random() < 0.5))
      ) {
        id = c.path;
        reason = "掴みし明光（推定）";
        c.loss = 1;
      } else {
        miss = true;
        id = pick(b.kind === "weapon" ? b.w5 : b.c5);
        if (b.radiance) c.loss++;
      }
      c.g5 = miss;
    }
    c.fate = b.cap && c.path && id !== c.path ? Math.min(c.fate + 1, b.cap) : 0;
    return {
      id,
      star: 5,
      miss,
      gap,
      reason:
        reason ||
        (miss
          ? "すり抜け"
          : id === c.path
            ? "目標獲得"
            : b.kind === "weapon"
              ? "別PU"
              : "★5"),
    };
  }
  if (u < five + four) {
    c.p4 = 0;
    let id,
      reason = "";
    if (b.pu4.length && (c.g4 || random() < b.rate.pu)) {
      id = pick(b.pu4);
      reason = c.g4 ? "★4 PU確定" : "★4 PU";
      c.g4 = false;
    } else {
      id = split(b.c4, b.w4);
      c.g4 = !!b.pu4.length;
    }
    return { id, star: 4, reason };
  }
  return { id: pick(b.three), star: 3, reason: "" };
}
export function series(state, b, target, n, paid, soft, random = Math.random) {
  const fee = b.kind === "standard" ? "blue" : "pink",
    tickets = Math.min(n, state.stones[fee]),
    price = (n - tickets) * 160;
  if (paid && state.stones.gems < price)
    throw Error("残高不足です。祈願石または原石を設定してください。");
  const c = (state.counters[b.channel] ??= freshCounter());
  setPath(c, b, target);
  if (paid) {
    state.stones[fee] -= tickets;
    state.stones.gems -= price;
  }
  const rows = [],
    date = new Date().toISOString();
  for (let i = 0; i < n; i++) {
    const hit = draw(b, c, random, soft);
    if (hit.star === 5) {
      state.stars++;
      state.intervals += hit.gap;
      if (hit.miss) state.miss++;
    }
    const entry = (state.bag[hit.id] ??= { count: 0, date });
    entry.count++;
    rows.push({
      ...hit,
      no: ++state.total,
      first: entry.count === 1,
      banner: b.id,
      date,
    });
  }
  state.history = rows.slice().reverse().concat(state.history).slice(0, 5000);
  return rows;
}
export function experiment(b, goal, tries, limit, soft, random = Math.random) {
  const hits = [];
  for (let i = 0; i < tries; i++) {
    const c = freshCounter();
    setPath(c, b, goal);
    for (let n = 1; n <= limit; n++)
      if (draw(b, c, random, soft).id === goal) {
        hits.push(n);
        break;
      }
  }
  hits.sort((a, b) => a - b);
  const at = (q) => hits[Math.ceil(tries * q) - 1] ?? null;
  return { hits, median: at(0.5), p90: at(0.9) };
}
export function restore(raw, banners, items) {
  const s = JSON.parse(raw),
    bad = () => {
      throw Error("GACHA LABの保存内容を確認してください。");
    };
  const num = (x, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(x) && x >= 0 && x <= max;
  const object = (v) => v && typeof v === "object" && !Array.isArray(v);
  const date = (d) =>
    typeof d === "string" && d.length === 24 && Number.isFinite(Date.parse(d));
  if (
    s?.version !== 1 ||
    ![s.bag, s.counters, s.stones].every(object) ||
    ![s.total, s.stars, s.miss, s.intervals].every((v) => num(v)) ||
    s.stars > s.total ||
    s.miss > s.stars ||
    s.intervals > s.total ||
    !Array.isArray(s.history) ||
    s.history.length !== Math.min(s.total, 5000)
  )
    bad();
  for (const k of ["pink", "blue", "gems"]) if (!num(s.stones[k], 1e9)) bad();
  let total = 0,
    five = 0;
  for (const [id, v] of Object.entries(s.bag)) {
    const x = items.get(id);
    if (!x || !num(v?.count) || !v.count || !date(v.date)) bad();
    total += v.count;
    if (x.rarity === 5) five += v.count;
  }
  if (total !== s.total || five !== s.stars) bad();
  const map = new Map(banners.map((b) => [b.id, b]));
  for (const [k, c] of Object.entries(s.counters)) {
    const b = map.get(c?.banner);
    if (
      !b ||
      b.channel !== k ||
      !num(c.p5, b.rate.hard - 1) ||
      !num(c.p4, s.total) ||
      !num(c.fate, b.cap) ||
      !num(c.loss, 3) ||
      typeof c.g4 !== "boolean" ||
      typeof c.g5 !== "boolean" ||
      (!b.targets.includes(c.path) &&
        !(c.path === "" && k === "weapon" && !c.fate))
    )
      bad();
  }
  s.history.forEach((r, i) => {
    if (
      !r ||
      r.no !== s.total - i ||
      !date(r.date) ||
      !map.has(r.banner) ||
      !Object.hasOwn(s.bag, r.id) ||
      items.get(r.id)?.rarity !== r.star ||
      typeof r.reason !== "string" ||
      r.reason.length > 60 ||
      (r.star === 5 && !num(r.gap, 90))
    )
      bad();
  });
  return s;
}
