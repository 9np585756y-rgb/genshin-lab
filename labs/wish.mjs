import {
  $,
  esc,
  fmt,
  option,
  get,
  images,
  image,
  vault,
  notice,
  saveFile,
} from "./common.mjs";
import {
  archive,
  types,
  series,
  fresh,
  freshCounter,
  experiment,
  restore,
  pathChanged,
  isChar,
} from "./wish-engine.mjs";
import { presentation } from "./sky.mjs";
async function main() {
  const [g, chars, weapons, rules, art] = await Promise.all(
    [
      "gacha-history",
      "characters",
      "weapons",
      "wish-rules",
      "character-art",
    ].map(get),
  );
  const items = new Map(
    [...chars.characters, ...weapons.items].map((x) => [String(x.id), x]),
  );
  const banners = archive(g, chars.characters, rules),
    byId = new Map(banners.map((b) => [b.id, b]));
  const storage = vault("gl/wish/v1", fresh, (s) => restore(s, banners, items));
  let s = storage.data,
    mode = "free",
    log = "char",
    limit = 40,
    results = [],
    kind = "character",
    b,
    goal;
  const name = (id) => items.get(id).name,
    names = (a) => a.map(name).join("・");
  const incoming = byId.get(new URLSearchParams(location.search).get("id"));
  const runShow = presentation(items, art.details),
    counter = () => s.counters[b.channel] || freshCounter();
  const label = (b) =>
    (b.start || "Ver." + b.version) +
    "　" +
    (b.kind === "standard"
      ? b.title
      : b.kind === "weapon"
        ? names(b.targets)
        : b.kind === "character"
          ? name(b.targets[0]) + " · " + b.title
          : b.title);
  function choose(k, initial) {
    kind = k;
    $("query").value = "";
    $("kinds").innerHTML = Object.entries(types)
      .map(
        ([v, n]) =>
          '<button data-kind="' +
          v +
          '" aria-pressed="' +
          (kind === v) +
          '">' +
          n +
          "</button>",
      )
      .join("");
    $("ver").innerHTML =
      option("", "全バージョン") +
      [...new Set(banners.filter((v) => v.kind === k).map((v) => v.version))]
        .map((v) => option(v, "Ver." + v))
        .join("");
    filter(initial);
  }
  function filter(initial) {
    const q = $("query").value.normalize("NFKC").trim().toLowerCase();
    const filtered = banners.filter(
      (x) =>
        x.kind === kind &&
        (!$("ver").value || x.version === $("ver").value) &&
        [x.title, ...x.targets.map(name), ...x.pu4.map(name)]
          .join(" ")
          .normalize("NFKC")
          .toLowerCase()
          .includes(q),
    );
    $("banner").innerHTML =
      filtered.map((x) => option(x.id, label(x))).join("") ||
      option("", "該当する祈願なし");
    $("sim").hidden = !filtered.length;
    if (filtered.length) select(initial || filtered[0]);
  }
  function select(x) {
    b = x;
    $("banner").value = x.id;
    $("plot").innerHTML = "";
    const c = counter();
    goal = (c.banner === b.id ? c.path : null) ?? b.targets[0];
    $("target").innerHTML =
      (kind === "weapon"
        ? option("", b.cap ? "軌定しない" : "目標を選択")
        : "") +
      b.targets
        .map((k) => option(k, (isChar(k) ? "キャラ · " : "武器 · ") + name(k)))
        .join("");
    $("target").value = goal;
    $("targetLabel").hidden = kind === "character";
    $("targetLabel").querySelector("span").textContent = b.cap
      ? "軌定対象 · 命定値上限 " + b.cap
      : "検証目標のみ · 軌定なし";
    $("heading").innerHTML =
      "<small>Ver." +
      b.version +
      "　" +
      types[kind] +
      "祈願</small><h2>" +
      esc(b.title) +
      "</h2>";
    const poster = $("poster");
    const placeholder = () => {
      poster.innerHTML =
        '<div class="fallback">' +
        (kind === "standard" ? b.targets.slice(0, 3) : b.targets.slice(0, 2))
          .map((k) => image(items.get(k), true, art.details))
          .join("") +
        "</div><strong>" +
        esc(b.title) +
        "</strong>";
      images(poster);
    };
    placeholder();
    if (b.banner?.url) {
      const im = new Image();
      im.alt = b.title;
      im.referrerPolicy = "no-referrer";
      im.onload = () => {
        if (x === b) poster.replaceChildren(im);
      };
      im.src = b.banner.url;
    }
    $("credits").innerHTML = b.banner
      ? esc(b.start + " 〜 " + b.end) +
        '　<a target="_blank" rel="noopener" href="' +
        esc(b.banner.source) +
        '">バナー出典 ↗</a>'
      : "恒常祈願 · 図鑑の立ち絵で構成";
    const r = b.rate;
    $("pool").innerHTML =
      "<p>基本確率　★5 " +
      fmt(r.five * 100) +
      "% ／ ★4 " +
      fmt(r.four * 100) +
      "% ／ ★3 " +
      fmt((1 - r.five - r.four) * 100) +
      '%。10回以内に★4以上。</p><p class="gold">★5 ' +
      esc(names(b.targets)) +
      "</p>" +
      (b.pu4.length
        ? '<p class="s4">★4 PU ' +
          esc(names(b.pu4)) +
          "</p><p>★5 PU外　" +
          esc(names([...b.w5, ...b.c5])) +
          "</p>"
        : "") +
      "<p>★4　" +
      esc(names([...b.c4, ...b.w4])) +
      "</p><p>★3　" +
      esc(names(b.three)) +
      "</p>";
    $("rule").textContent =
      kind === "standard"
        ? "恒常の目標指定は当選確率に影響しません。"
        : b.channel === "chronicled"
          ? "軌定した種類の★5のみ。目標50%、外れた次は目標確定。集録・追憶は天井共有。"
          : kind === "weapon"
            ? "★5・★4 PU各75%。PU外の次は同レアのPU確定。" +
              (b.cap
                ? "軌定は開催終了・対象変更で解除。"
                : "神鋳軌定の導入前です。")
            : "★5・★4 PU各50%。PU外の次は同レアのPU確定。" +
              (b.radiance
                ? "掴みし明光は推定モデル。"
                : "掴みし明光の導入前です。");
    refresh();
  }
  function refresh() {
    const c = counter(),
      changed = pathChanged(c, b, goal),
      n = b.rate.hard;
    $("meter").innerHTML =
      '<div class="line"><b class="gold">★5まで最大 ' +
      (n - c.p5) +
      "回</b><span>" +
      c.p5 +
      " / " +
      n +
      '</span></div><div class="rail"><b style="width:' +
      (100 * c.p5) / n +
      '%"></b></div>前回の★4から ' +
      c.p4 +
      "回" +
      (b.pu4.length
        ? "　★4 " +
          (c.g4 ? "PU確定" : "通常") +
          " ／ ★5 " +
          (c.g5 ? "PU確定" : "通常")
        : "") +
      (b.cap && goal
        ? '<div class="gold">命定値 ' +
          (changed ? 0 : c.fate) +
          " / " +
          b.cap +
          (!changed && c.fate === b.cap ? "　次の★5は軌定確定" : "") +
          "</div>"
        : "") +
      (c.fate && changed
        ? '<div class="warning">ここで引くと前の命定値が失われます。</div>'
        : "");
    const pink = kind !== "standard";
    $("gems").value = s.stones.gems;
    $("stones").value = s.stones[pink ? "pink" : "blue"];
    $("stone").querySelector("span").textContent = pink
      ? "紡がれた運命"
      : "出会いの縁";
    $("balance").textContent =
      "石を優先・残り " +
      fmt(+$("stones").value + Math.floor(s.stones.gems / 160)) +
      "回分";
    $("draws").hidden = mode === "trial";
    $("wallet").hidden = mode !== "paid";
    $("trial").hidden = mode !== "trial";
  }
  function logView() {
    $("metrics").innerHTML = [
      ["祈願", s.total],
      ["★5", s.stars],
      ["★5すり抜け", s.miss],
      ["平均★5間隔", s.stars ? fmt(s.intervals / s.stars) + "回" : "—"],
    ]
      .map(
        ([k, v]) =>
          "<div><small>" + k + "</small><strong>" + fmt(v) + "</strong></div>",
      )
      .join("");
    $("logs")
      .querySelectorAll("button")
      .forEach((t) => t.setAttribute("aria-pressed", t.dataset.log === log));
    const history = log === "history",
      list = history
        ? s.history
        : Object.entries(s.bag)
            .filter(([k]) => isChar(k) === (log === "char"))
            .sort(
              ([a], [d]) =>
                items.get(d).rarity - items.get(a).rarity ||
                s.bag[d].date.localeCompare(s.bag[a].date),
            );
    $("inventory").className = history ? "" : "grid";
    $("inventory").innerHTML =
      list
        .slice(0, limit)
        .map((v) => {
          if (history)
            return (
              '<div class="line"><span class="s' +
              v.star +
              '">#' +
              v.no +
              "　★" +
              v.star +
              " " +
              esc(name(v.id)) +
              "</span><small>" +
              esc(byId.get(v.banner).title + " " + v.reason) +
              (v.gap ? " · " + v.gap + "回目" : "") +
              "</small></div>"
            );
          const [id, { count, date }] = v,
            x = items.get(id);
          return (
            '<button data-item="' +
            id +
            '" class="tile s' +
            x.rarity +
            '">' +
            image(x) +
            esc(x.name) +
            "<b>×" +
            count +
            "　" +
            (isChar(id)
              ? Math.min(6, count - 1) + "凸"
              : "精錬" + Math.min(5, count)) +
            "</b><small>初 " +
            new Date(date).toLocaleDateString("ja-JP") +
            "</small></button>"
          );
        })
        .join("") || "<small>まだ記録がありません。</small>";
    $("more").hidden = list.length <= limit;
    images($("inventory"));
  }
  function render() {
    $("results").innerHTML =
      results
        .map(
          ({ id, star, first }, i) =>
            '<button data-result="' +
            i +
            '" class="tile s' +
            star +
            '">' +
            (first ? '<span class="new">NEW</span>' : "") +
            image(items.get(id)) +
            "<b>" +
            "★".repeat(star) +
            "</b>" +
            esc(name(id)) +
            "</button>",
        )
        .join("") || "<small>未実行</small>";
    images($("results"));
    refresh();
    logView();
  }
  $("app").onclick = (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const d = t.dataset;
    if (d.mode) {
      mode = d.mode;
      $("modes")
        .querySelectorAll("button")
        .forEach((v) => v.setAttribute("aria-pressed", v === t));
      refresh();
    }
    if (d.kind) choose(d.kind);
    if (d.log) {
      log = d.log;
      limit = 40;
      logView();
    }
    if (d.result != null) runShow([results[d.result]], true);
    if (d.item)
      runShow(
        [
          {
            id: d.item,
            star: items.get(d.item).rarity,
            reason: "仮想コレクション",
          },
        ],
        true,
      );
    if (d.draw) {
      if (
        counter().fate &&
        pathChanged(counter(), b, goal) &&
        !confirm("前の命定値をリセットして祈願しますか？")
      )
        return;
      try {
        results = series(
          s,
          b,
          goal,
          +d.draw,
          mode === "paid",
          $("soft").checked,
        );
        storage.save();
        render();
        runShow(results);
      } catch (err) {
        notice(err.message);
      }
    }
  };
  $("query").oninput = $("ver").onchange = () => filter();
  $("banner").onchange = () => select(byId.get($("banner").value));
  $("target").onchange = () => {
    goal = $("target").value;
    $("plot").innerHTML = "";
    refresh();
  };
  $("soft").onchange = () => ($("plot").innerHTML = "");
  $("more").onclick = () => {
    limit += 50;
    logView();
  };
  $("budget").onclick = () => {
    if (["gems", "stones"].some((k) => !$(k).value || !$(k).checkValidity()))
      return notice("残高には0以上の整数を入力してください。");
    s.stones.gems = +$("gems").value;
    s.stones[kind === "standard" ? "blue" : "pink"] = +$("stones").value;
    storage.save();
    refresh();
    notice("残高を設定しました。");
  };
  $("run").onclick = () => {
    if (!goal) return notice("検証する武器を選んでください。");
    const max = +$("limit").value,
      n = +$("tries").value;
    if (!max || !$("limit").checkValidity())
      return notice("上限は1〜500の整数です。");
    const { hits, median, p90 } = experiment(
      b,
      goal,
      n,
      max,
      $("soft").checked,
    );
    const cost = (x) =>
      x ? fmt(x) + "回（" + fmt(160 * x) + "原石）" : "上限内で未到達";
    const step = Math.ceil(max / 6);
    $("plot").innerHTML =
      "<p><b>" +
      esc(name(goal)) +
      "　獲得率 " +
      fmt((hits.length * 100) / n) +
      "%</b><br>中央値 " +
      cost(median) +
      "<br>90%到達 " +
      cost(p90) +
      "</p>" +
      Array.from({ length: Math.ceil(max / step) }, (_, i) => {
        const rate =
          (100 *
            hits.filter((x) => x > step * i && x <= step * (i + 1)).length) /
          n;
        return (
          "<small>" +
          fmt(160 * (step * i + 1)) +
          "〜" +
          fmt(160 * Math.min(max, step * (i + 1))) +
          "原石　" +
          fmt(rate) +
          '%</small><div class="rail"><b style="width:' +
          rate +
          '%"></b></div>'
        );
      }).join("") +
      "<small>" +
      fmt(n) +
      "試行 ／ 未獲得 " +
      fmt(n - hits.length) +
      "件 · 1回160原石換算</small>";
  };
  $("export").onclick = () => saveFile("gacha-lab.json", s);
  $("import").onclick = () => $("file").click();
  $("file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const next = restore(await f.text(), banners, items);
      if (confirm(next.total + "回分の仮想データに置き換えますか？")) {
        s = next;
        storage.save(s);
        results = [];
        select(b);
        render();
      }
    } catch {
      notice("読込失敗。GACHA LABのJSONを確認してください。");
    } finally {
      e.target.value = "";
    }
  };
  $("clear").onclick = () => {
    if (confirm("天井・仮想所持品・履歴・残高を消去しますか？")) {
      s = fresh();
      storage.save(s);
      results = [];
      select(b);
      render();
    }
  };
  $("app").hidden = true;
  $("loading").hidden = true;
  choose(incoming?.kind || "character", incoming);
  results = s.history.slice(0, 10).reverse();
  render();
  $("app").hidden = false;
  if (location.hash === "#bag") $("bag").scrollIntoView();
}
main().catch((e) => {
  $("loading").textContent = e.message;
  console.error(e);
});
