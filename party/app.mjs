import { rotationEditor, outline } from "./rotation-ui.mjs?v=0.34";
import {
  prepare,
  openEditor,
  results,
  resonance,
  slotGear,
  autoGearTeam,
} from "./workbench.mjs?v=0.34";
import {
  profiles,
  elements,
  roleNames,
  decode,
  conversions,
} from "./profiles.mjs?v=0.27";
import { inspect, reactions, names } from "./rules.mjs?v=0.27";
import { roll, modes, suggest } from "./planner.mjs?v=0.27";
import { collection, pack, unpack } from "./storage.mjs?v=0.27";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        k
      ],
  );
const colors = {
  炎: "#ff967c",
  水: "#75caff",
  風: "#7cdbc4",
  雷: "#c1a0f6",
  草: "#b6da6c",
  氷: "#b1e5f6",
  岩: "#f1c66f",
  可変: "#c8c4b9",
};
const color = (x) => 'style="--el:' + colors[x.e] + '"';
const options = (obj, first) =>
  (first ? '<option value="">' + first + "</option>" : "") +
  Object.entries(obj)
    .map(([k, v]) => '<option value="' + esc(k) + '">' + esc(v) + "</option>")
    .join("");
const dict = (arr) => Object.fromEntries([...arr].map((k) => [k, k]));
const load = async (path) => {
  const r = await fetch(path + "?v=0.34", { cache: "no-cache" });
  if (!r.ok) throw Error(path);
  return r.json();
};
const label = (x) => x.name + (x.trav ? "・" + x.e : "");
const rank = (c) => (c === 6 ? "完凸" : c ? c + "凸" : "無凸");
const text = (id) => $(id).value;
const norm = (s) => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
const tag = (s, cls = "") =>
  '<span class="tag ' + cls + '">' + esc(s) + "</span>";
const roleTags = (x) =>
  x.roles
    .filter((k) => roleNames[k])
    .map((k) => tag(roleNames[k], k))
    .join("") +
  (x.n === 103 ? tag("条件付き回復・耐性低下", "heal") : "") +
  x.specials.map((s) => tag(s, "gold")).join("");
const pic = (x) =>
  '<div class="pic" ' +
  color(x) +
  '><img data-key="' +
  x.key +
  '" alt="' +
  esc(x.name) +
  '"><span hidden>' +
  esc(x.name[0]) +
  "</span><em>" +
  x.e +
  "</em><i>★" +
  x.rarity +
  "</i></div>";
const mini = (p) =>
  '<div class="mini">' +
  p
    .map((x) =>
      x
        ? "<div>" +
          pic(x) +
          esc(x.name) +
          "<br><small>" +
          rank(x.c) +
          "</small></div>"
        : "<div>空き</div>",
    )
    .join("") +
  "</div>";
const summary = (p) => p.filter(Boolean).map(label).join("・") || "空の編成";
const blank = () => [null, null, null, null];
let all,
  byKey,
  teams,
  db,
  slots = blank(),
  title = "新しい編成",
  tab = "analysis",
  editing = 0,
  timer,
  limit = 12,
  ideas = [],
  saveIndex = -1;
const notify = (s) => {
  clearTimeout(timer);
  $("toast").textContent = s;
  $("toast").hidden = false;
  timer = setTimeout(() => ($("toast").hidden = true), 4000);
};
const delayScroll = (y) => requestAnimationFrame(() => window.scrollTo(0, y));
const iconSources = new Map();
// LabImages starts its timeout immediately. Queue portraits here so waiting
// for a network connection cannot consume the entire fallback budget.
const pendingImages = new Set();
let fetchingImages = 0;
function drainImages() {
  while (pendingImages.size && fetchingImages < 18) {
    const list = [...pendingImages];
    const img = list.find((i) => i.closest("#slots")) || list.at(-1);
    pendingImages.delete(img);
    if (!img.isConnected || img.closest("dialog:not([open])")) continue;
    fetchingImages++;
    startImage(img);
  }
}
function startImage(img) {
  const x = byKey.get(img.dataset.key);
  const fallback = img.nextElementSibling;
  fallback.hidden = false;
  img.style.visibility = "hidden";
  const done = (ok, src) => {
    if (ok) {
      iconSources.set(x.id, src);
      img.style.visibility = "visible";
      fallback.hidden = true;
    } else img.hidden = true;
    fetchingImages--;
    queueMicrotask(drainImages);
  };
  if (window.LabImages) {
    const urls = LabImages.candidates(x.icon, x.fallback);
    const cached = iconSources.get(x.id);
    if (cached) urls.unshift(cached);
    LabImages.load(img, [...new Set(urls)], done, 30000);
  } else {
    img.onload = () => done(true, img.src);
    img.onerror = () => done(false);
    img.src = x.icon;
  }
}
const watch = new IntersectionObserver(
  (entries) => {
    entries.reverse().forEach((e) => {
      if (e.isIntersecting) {
        watch.unobserve(e.target);
        e.target.nextElementSibling.hidden = false;
        pendingImages.add(e.target);
      }
    });
    drainImages();
  },
  { rootMargin: "300px" },
);
function display(id, markup) {
  const root = $(id);
  root.querySelectorAll("img").forEach((i) => {
    watch.unobserve(i);
    pendingImages.delete(i);
  });
  root.innerHTML = markup;
  root.querySelectorAll("img[data-key]").forEach((i) => watch.observe(i));
}
function slot(x, i) {
  if (!x)
    return (
      '<button class="empty" data-pick="' +
      i +
      '"><span>0' +
      (i + 1) +
      "</span><b>＋</b>キャラ追加</button>"
    );
  const name = esc(x.name);
  const fixed = x.lock ? 'aria-pressed="true"' : 'aria-pressed="false"';
  const select = (k, opts, v) =>
    "<select data-" +
    k +
    '="' +
    i +
    '" aria-label="' +
    name +
    (k === "con" ? " 命ノ星座" : " 元素") +
    '">' +
    Object.entries(opts)
      .map(
        ([a, b]) =>
          '<option value="' +
          a +
          '" ' +
          (a == v ? "selected" : "") +
          ">" +
          b +
          "</option>",
      )
      .join("") +
    "</select>";
  return (
    '<div class="slot" ' +
    color(x) +
    '><button data-pick="' +
    i +
    '" aria-label="' +
    name +
    'を変更">' +
    pic(x) +
    "<strong>" +
    name +
    "</strong></button>" +
    (x.trav ? select("element", dict(elements), x.e) : "") +
    (x.special || x.n === 62
      ? "<small>凸設定なし</small>"
      : select(
          "con",
          Array.from({ length: 7 }, (_, j) => rank(j)),
          x.c,
        )) +
    (x.special
      ? ""
      : '<button class="setup" data-build="' +
        i +
        '">' +
        (x.build ? "育成 Lv." + x.build.level : "育成を設定") + slotGear(x) +
        "</button>") +
    '<div class="ops"><button data-move="' +
    i +
    '" data-dir="-1" aria-label="左へ" ' +
    (!i ? "disabled" : "") +
    '>←</button><button data-move="' +
    i +
    '" data-dir="1" aria-label="右へ" ' +
    (i === 3 ? "disabled" : "") +
    '>→</button><button data-lock="' +
    i +
    '" ' +
    fixed +
    ">" +
    (x.lock ? "固定中" : "固定") +
    '</button><button data-remove="' +
    i +
    '">外す</button></div></div>'
  );
}
const rotation = rotationEditor($("rotation"), {
  members: () => slots,
  loadData: () => prepare(load),
  applyComparison: changes => {
    const map=new Map(changes);
    slots=slots.map(x=>x&&!x.build&&map.has(x.key)?{...x,build:map.get(x.key)}:x);
    update();
    notify(changes.length+"人に比較用装備を反映（★4優先・R1・サブステータスなし）");
  },
  display,
  pic,
  color,
  esc,
  notify,
});
function update() {
  rotation.prune();
  $("title").textContent = title;
  $("count").textContent = slots.filter(Boolean).length + " / 4";
  $("save").disabled = $("clear").disabled = !slots.some(Boolean);
  // Retain loaded portraits across order, constellation and lock changes.
  const portraits = new Map(
    [...$("slots").querySelectorAll("img[data-key]")]
      .filter(
        (i) => i.complete && i.naturalWidth && i.style.visibility === "visible",
      )
      .map((i) => [i.dataset.key, i]),
  );
  display("slots", slots.map(slot).join(""));
  $("slots")
    .querySelectorAll("img[data-key]")
    .forEach((img) => {
      const prev = portraits.get(img.dataset.key);
      if (prev) {
        watch.unobserve(img);
        img.replaceWith(prev);
      }
    });
  pane();
}
function pane() {
  for (const btn of $("tabs").children) {
    const active = tab === btn.dataset.tab;
    btn.setAttribute("aria-pressed", active);
    $(btn.dataset.tab).hidden = !active;
  }
  if (tab === "rotation") rotation.render();
  else rotation.stop();
  if (tab === "analysis") analysis(inspect(slots));
  if (tab === "ideas") improve(inspect(slots));
  if (tab === "archive") archive();
  if (tab === "library") library();
}
const list = (items) =>
  items.map((s) => '<p class="check">' + esc(s) + "</p>").join("");
const panel = (name, content) =>
  '<section class="panel"><h2>' + name + "</h2>" + content + "</section>";
const rxTags = (a) =>
  a.rx
    .map((r) => tag(r.name, conversions[r.name] ? "gold" : "apply"))
    .join("") || "反応候補なし";
function analysis(a) {
  if (!slots.some(Boolean)) {
    display(
      "analysis",
      panel(
        "最初のひとりを選びましょう",
        '<p>「＋」から選ぶと、元素反応や役割がここに表示されます。</p><div class="row"><button data-pick="0" class="primary">キャラを探す</button><button data-open="archive">おすすめから始める</button></div>',
      ),
    );
    return;
  }
  const elem = a.els
    .map(
      (e) =>
        '<span class="tag" style="--el:' +
        colors[e] +
        '">' +
        e +
        " × " +
        a.team.filter((x) => x.e === e).length +
        "</span>",
    )
    .join("");
  const special = slots.some((x) => x?.special);
  const upgrades = Object.entries(conversions)
    .filter(([, v]) => a.rx.some((r) => r.name === v[2]))
    .map(([r, v]) => {
      const eligible = all.filter((x) => x.specials.includes(r));
      return (
        "<p>" +
        v[2] +
        " → " +
        r +
        "<br><small>" +
        esc(eligible.map(label).join("・")) +
        "のいずれかを編成</small></p>"
      );
    });

  const roles = Object.entries(a.roles)
    .map(
      ([k, v]) =>
        '<div class="stat">' +
        tag(roleNames[k], k) +
        "<span>" +
        esc(names(v) || "—") +
        "</span></div>",
    )
    .join("");
  const bars = a.grades
    .map(
      (g) =>
        '<div class="stat"><span>' +
        g.label +
        "</span>" +
        (g.total
          ? '<div class="row"><meter style="flex:1" min="0" max="' +
            g.total +
            '" value="' +
            g.value +
            '"></meter>' +
            g.value +
            "/" +
            g.total +
            "</div>"
          : "対象なし") +
        "</div><small>" +
        g.why +
        "</small>",
    )
    .join("");
  const rules = a.checks
    .map(
      (v) =>
        '<div class="check"><b class="' +
        (v.ok ? "ok" : "warn") +
        '">' +
        (v.ok ? "✓ 条件一致" : v.optional ? "◇ 別の反応候補" : "△ 未達") +
        "　" +
        esc(v.title) +
        "</b><br>" +
        esc(v.why) +
        "</div>",
    )
    .join("");
  display(
    "analysis",
    (special
      ? '<p class="warn">ドールは性能未収録。役割・反応の集計から除き、共鳴と評価は保留します。</p>'
      : "") +
      panel(
        "元素構成　" + elem,
        resonance(slots, colors) +
          "<h3>起こせる元素反応</h3><div>" +
          rxTags(a) +
          "</div>" +
          (a.rx.some((r) => /^[月星]/.test(r.name))
            ? '<p class="gold">「育成」→「天賦」で月・星反応の一撃を選べます。雷雲・月籠・星拡散は「計算内訳」で参加者別に確認できます。</p>'
            : "") +
          (upgrades.length
            ? "<details><summary>月・星反応に変えるには</summary>" +
              upgrades.join("") +
              "</details>"
            : "") +
          (a.rx.length
            ? "<details><summary>反応の組み合わせを見る</summary>" +
              a.rx
                .map(
                  (r) => "<p>" + r.name + "　" + [...r.es].join(" × ") + "</p>",
                )
                .join("") +
              "<small>元素を付着させる順番や敵の状態によって変わります。月・星に変換する反応は変換後の名称で表示します。</small></details>"
            : ""),
      ) +
      results(slots) +
      '<div class="duo stack"><div>' +
      panel(
        "天賦と編成条件",
        rules || "個別の条件判定なし。未登録の天賦は未検証です。",
      ) +
      (a.tips.length ? panel("組み合わせと使い方", list(a.tips)) : "") +
      panel(
        "改善のヒント",
        list(a.issues.slice(0, 3)) +
          '<button data-open="ideas">改善候補を見る →</button>',
      ) +
      "</div><div>" +
      panel(
        "ルールベースの相性評価",
        '<p class="muted">実測火力・DPSではありません。各条件を1目盛りとして集計します。</p>' +
          (a.full ? bars : "通常キャラ4人で評価します。"),
      ) +
      panel(
        "役割と担当",
        roles + "<small>代表的な運用での候補。— は登録なし。</small>",
      ) +
      "</div></div>" +
      "<details><summary>各キャラの天賦と選択した命ノ星座</summary>" +
      slots
        .filter(Boolean)
        .map((x) => detail(x))
        .join("") +
      "</details>",
  );
}
function improve(a) {
  ideas = suggest(slots, all, a);
  display(
    "ideas",
    panel(
      "見直しポイント",
      list([...a.missed.map((x) => x.title + "　" + x.why), ...a.issues]) ||
        "登録済みの注意点はありません。",
    ) +
      '<h2>入れ替え候補</h2><small>空き枠を優先し、役割や条件の改善を1枠ずつ比較します。★4も優先して探します。</small><div class="cards">' +
      ideas
        .map(
          ({ x, i, old, reasons, lost }, j) =>
            '<article><div class="row">' +
            pic(x) +
            "<div><b>" +
            esc(label(x)) +
            "</b><br><small>" +
            (i + 1) +
            "枠目 · " +
            esc(old ? old.name + "と交代" : "空き枠へ") +
            "</small></div></div><div>" +
            roleTags(x) +
            "</div><div>" +
            list(reasons) +
            "</div>" +
            (lost.length
              ? '<small class="warn">交代で失う役割　' +
                lost.join("・") +
                "</small>"
              : "") +
            '<button class="primary" data-adopt="' +
            j +
            '">このキャラクターを採用</button></article>',
        )
        .join("") +
      "</div>" +
      (ideas.length
        ? ""
        : "固定を外すか、メンバーを変更してください。今の条件では改善候補がありません。"),
  );
}
let talents = {},
  constellations = {};
function detail(x) {
  const t = talents[x.talent],
    cs = constellations[x.talent];
  const items = [
    t?.combat2,
    t?.combat3,
    t?.passive1,
    t?.passive2,
    t?.passive3,
    ...Array.from({ length: x.c }, (_, i) => cs?.["c" + (i + 1)]),
  ].filter((v) => v?.description);
  return (
    "<details><summary>" +
    esc(label(x)) +
    "の性能" +
    (x.c ? "・" + rank(x.c) + "まで" : "") +
    "</summary><p>" +
    esc(x.desc || "性能未収録") +
    "</p>" +
    items
      .map(
        (v) =>
          "<details><summary>" +
          esc(v.name) +
          "</summary>" +
          esc(v.description.replaceAll("**", "")).replaceAll("\n", "<br>") +
          "</details>",
      )
      .join("") +
    (items.length ? "" : "詳細未収録・読込前") +
    '<p><a href="character.html?id=' +
    x.id +
    '&v=0.27" target="_blank" rel="noopener">図鑑を別タブで開く</a></p></details>'
  );
}
function choose() {
  const query = norm(text("search")),
    e = text("element"),
    r = text("role"),
    s = text("convert");
  const list = all.filter(
    (x) =>
      (!query || norm(x.name + x.en).includes(query)) &&
      (!e || x.e === e) &&
      (!text("rarity") || x.rarity == text("rarity")) &&
      (!text("weapon") || x.weapon === text("weapon")) &&
      (!r ||
        x.roles.includes(r) ||
        (r === "support" &&
          x.roles.some((k) =>
            ["heal", "shield", "buff", "energy", "shred", "group"].includes(k),
          )) ||
        (["support", "heal", "shred"].includes(r) && x.n === 103) ||
        (r === "shred" && [90, 107, 123].includes(x.n))) &&
      (!s ||
        (s === "moon" && x.roles.includes("moon")) ||
        (s === "any" && x.specials.length) ||
        x.specials.includes(s)),
  );
  $("hits").textContent =
    list.length +
    "候補 · 旅人は元素別 ／ 役割は代表例・条件付きの効果を含みます";
  display(
    "choices",
    list
      .map((x) => {
        const blocked = slots.some(
            (v, j) => j !== editing && v?.unit === x.unit,
          ),
          current = slots[editing]?.key === x.key;
        return (
          '<div class="choice ' +
          (current ? "current" : "") +
          '" ' +
          color(x) +
          '><button data-add="' +
          x.key +
          '" ' +
          (blocked ? "disabled" : "") +
          ">" +
          pic(x) +
          '<div class="info"><b>' +
          esc(label(x)) +
          "</b> " +
          (blocked ? "編成済み" : current ? "選択中" : "") +
          "<small>" +
          x.weapon +
          " · " +
          (x.cost
            ? "爆発 " + x.cost
            : x.n === 106
              ? "戦意"
              : x.n === 114
                ? "蛇の狡智"
                : "コスト未収録") +
          "</small><small>" +
          esc(x.desc || "未収録・未検証") +
          "</small>" +
          roleTags(x) +
          "</div></button>" +
          detail(x) +
          "</div>"
        );
      })
      .join("") || "該当なし。検索条件を減らしてください。",
  );
  $("choices").scrollTop = 0;
}
function picker(i) {
  editing = i;
  $("pickTitle").textContent = i + 1 + "枠目を選択";
  $("filters").reset();
  choose();
  $("slots").children[i].classList.add("selected");
  $("picker").showModal();
}
function archive() {
  const q = norm(text("query")),
    min = $("closeOnly").checked ? 3 : 0;
  const filtered = teams
    .map((t, i) => ({
      ...t,
      i,
      n: t.p.filter((x) => slots.some((y) => y?.unit === x.unit)).length,
    }))
    .filter(
      (t) => t.n >= min && norm(t.name + t.type + summary(t.p)).includes(q),
    )
    .sort((a, b) => b.n - a.n);
  $("found").textContent =
    filtered.length +
    " / " +
    teams.length +
    "件 · 一致人数順（旅人は同一人物として集計）";
  display(
    "results",
    filtered
      .slice(0, limit)
      .map(
        (t) =>
          '<article><small class="gold">' +
          t.n +
          "人一致　" +
          esc(t.type) +
          "</small><strong>" +
          esc(t.name) +
          "</strong>" +
          mini(t.p) +
          "<small>" +
          esc(t.summary) +
          '</small><div class="row"><button data-load="' +
          t.i +
          '">読み込む</button><button data-diff="' +
          t.i +
          '">比較</button></div></article>',
      )
      .join(""),
  );
  $("more").hidden = limit >= filtered.length;
}
function compare(a, b) {
  const render = (t, other) => {
    const v = inspect(t.p);
    const diff = t.p.filter(
      (x) =>
        x &&
        !other.p.some(
          (y) =>
            y?.key === x.key &&
            x.c === y.c &&
            JSON.stringify(x.build) === JSON.stringify(y.build),
        ),
    );
    return (
      '<div class="panel"><h3>' +
      esc(t.name) +
      "</h3>" +
      mini(t.p) +
      results(t.p, true) +
      (outline(t.plan) ? '<p class="gold">' + outline(t.plan) + "</p>" : "") +
      '<p class="gold">相手と異なる枠・凸・育成</p>' +
      esc(diff.map((x) => label(x) + " " + rank(x.c)).join("・") || "なし") +
      "<p>" +
      rxTags(v) +
      "</p>" +
      esc(v.res.join("・")) +
      (v.full
        ? v.grades
            .map(
              (g) =>
                '<div class="line">' +
                g.label +
                "<b>" +
                (g.total ? g.value + "/" + g.total : "—") +
                "</b></div>",
            )
            .join("")
        : "<p>評価保留</p>") +
      Object.entries(v.roles)
        .filter(([, xs]) => xs.length)
        .map(
          ([k, xs]) =>
            "<div>" + tag(roleNames[k], k) + esc(names(xs)) + "</div>",
        )
        .join("") +
      list(v.missed.map((x) => x.title + " 未達")) +
      "</div>"
    );
  };
  return '<div class="duo compare">' + render(a, b) + render(b, a) + "</div>";
}
const current = () => ({
  name: "編集中 · " + title,
  p: slots,
  plan: rotation.get(),
});
function comparison() {
  const items = [current(), ...db.list];
  display(
    "comparison",
    text("left") === text("right")
      ? "別の編成を選ぶと比較できます。"
      : compare(items[text("left")], items[text("right")]),
  );
}
function library() {
  const list = db.list;
  display(
    "records",
    list
      .map(
        (r, i) =>
          "<article><strong>" +
          esc(r.name) +
          "</strong>" +
          mini(r.p) +
          (outline(r.plan) ? "<small>" + outline(r.plan) + "</small>" : "") +
          '<div class="row"><button data-use="' +
          i +
          '">呼出</button><button data-rename="' +
          i +
          '">改名</button><button data-copy="' +
          i +
          '">複製</button><button data-del="' +
          i +
          '">削除</button></div></article>',
      )
      .join("") || "保存した編成がありません。",
  );
  $("left").innerHTML = $("right").innerHTML = options(
    [current(), ...list].map((r, i) => i + " · " + r.name),
  );
  if (list.length) $("right").value = "1";
  comparison();
}
function naming(i = -1) {
  saveIndex = i;
  $("action").textContent = i < 0 ? "新しく保存" : "編成名を変更";
  $("name").value = (
    i < 0 ? (title === "新しい編成" ? summary(slots) : title) : db.list[i].name
  ).slice(0, 60);
  $("nameDialog").showModal();
  $("name").select();
}
function commit(rows) {
  notify(
    db.update(rows)
      ? "保存一覧を更新しました"
      : "一時保存です。JSONを書き出してください。",
  );
  if (tab === "library") library();
}
function replace(p, name, plan) {
  slots = p.map((x) => x && { ...x });
  title = name;
  rotation.reset(plan);
  tab = plan?.steps?.length ? "rotation" : "analysis";
  update();
}
function bind() {
  $("picker").onclose = () =>
    document.querySelector(".selected")?.classList.remove("selected");
  $("filters").onsubmit = (e) => e.preventDefault();
  $("filters").oninput = choose;
  $("filters").onreset = () => {
    if ($("picker").open) requestAnimationFrame(choose);
  };
  $("mode").onchange = () => {
    $("core").hidden = text("mode") !== "core";
    $("target").hidden = text("mode") !== "target";
  };
  $("roll").onclick = () => {
    try {
      const p = roll(slots, all, text("mode"), text("core"), text("target"));
      slots = p;
      title = modes[text("mode")];
      update();
      notify("固定以外を再抽選しました");
    } catch (e) {
      notify(e.message);
    }
  };
  $("clear").onclick = () => {
    if (confirm("固定を含む4枠をすべて解除しますか？"))
      replace(blank(), "新しい編成");
  };
  $("query").oninput = $("closeOnly").onchange = () => {
    limit = 12;
    archive();
  };
  $("more").onclick = () => {
    limit += 12;
    archive();
  };
  $("save").onclick = () => naming();
  $("nameForm").onsubmit = (e) => {
    e.preventDefault();
    let name = text("name").trim();
    if (!name) {
      $("name").value = "";
      $("name").reportValidity();
      return;
    }
    $("nameDialog").close();
    let next = db.list.slice();
    if (saveIndex < 0) {
      next.push({
        name,
        plan: rotation.get(),
        p: slots.map((x) => x && { ...x }),
      });
      title = name;
      $("title").textContent = name;
    } else next[saveIndex] = { ...next[saveIndex], name };
    commit(next);
  };
  $("export").onclick = () => {
    let rows = db.list;
    if (!rows.length && slots.some(Boolean))
      rows = [{ name: title, p: slots, plan: rotation.get() }];
    if (!rows.length) return notify("書き出す編成がありません。");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([pack(rows)], { type: "application/json" }),
    );
    a.download = "genshin-lab-parties.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $("import").onclick = () => $("file").click();
  $("file").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const rows = unpack(await file.text(), all);
      if (!rows.length) throw Error("編成が空です。");
      commit([...db.list, ...rows]);
    } catch (err) {
      notify(
        "読み込めませんでした。" +
          (err instanceof SyntaxError
            ? "JSON形式を確認してください。"
            : err.message),
      );
    } finally {
      e.target.value = "";
    }
  };
  $("left").onchange = $("right").onchange = comparison;
  $("slots").onchange = (e) => {
    const d = e.target.dataset;
    if (d.con != null) slots[d.con] = { ...slots[d.con], c: +e.target.value };
    else if (d.element != null) {
      const old = slots[d.element];
      slots[d.element] = {
        ...byKey.get(old.id + e.target.value),
        lock: old.lock,
        ...(old.build
          ? {
              build: {
                ...old.build,
                normal: 1,
                skill: 1,
                burst: 1,
                hit: "",
                type: "",
                kind: "",
                reaction: "",
              },
            }
          : {}),
      };
      notify("旅人の元素を変更し、凸数と天賦を初期化しました。");
    }
    update();
  };
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const d = btn.dataset,
      y = window.scrollY;
    if ("close" in d) return btn.closest("dialog").close();
    if ("tab" in d || "open" in d) {
      tab = d.tab || d.open;
      pane();
      if (d.open) $("tabs").scrollIntoView({ block: "nearest" });
      return;
    }
    if("autoGear" in d){
      const snapshot=slots.slice(),mode=$("autoGearMode").value;
      btn.disabled=true;
      prepare(load).then(()=>{
        if(snapshot.some((v,j)=>slots[j]!==v))return notify("編成が変わったため、もう一度実行してください。");
        const changes=new Map(autoGearTeam(slots,mode));
        slots=slots.map(x=>x&&changes.has(x.key)?{...x,build:changes.get(x.key)}:x);
        update();
        notify(changes.size?changes.size+"人におすすめ装備を設定しました。":"未育成・未固定で対応候補のあるキャラがいません。");
      }).catch(()=>notify("育成データを取得できませんでした。")).finally(()=>btn.disabled=false);
      return;
    }
    if ("build" in d) {
      const i = +d.build,
        previous = slots[i];
      btn.disabled = true;
      prepare(load)
        .then(() => {
          if (previous !== slots[i] || document.querySelector("dialog[open]"))
            return;
          openEditor(
            slots,
            i,
            (v) => {
              slots[i] = v;
              update();
              delayScroll(y);
              notify(v.name + "の育成設定を反映しました。");
            },
            talents,
          );
        })
        .catch((err) => {
          console.error(err);
          notify("育成データを取得できませんでした。再度お試しください。");
        })
        .finally(() => (btn.disabled = false));
      return;
    }
    if ("pick" in d) return picker(+d.pick);
    if ("add" in d) {
      const x = byKey.get(d.add);
      if (slots[editing]?.key !== x.key) slots[editing] = { ...x };
      $("picker").close();
    } else if ("lock" in d) {
      const x = slots[d.lock];
      slots[d.lock] = { ...x, lock: !x.lock };
    } else if ("remove" in d) slots[d.remove] = null;
    else if ("move" in d) {
      const i = +d.move,
        j = i + +d.dir;
      [slots[i], slots[j]] = [slots[j], slots[i]];
    } else if ("adopt" in d) {
      let { x, i } = ideas[d.adopt];
      slots[i] = { ...x };
      notify(label(x) + "を" + (i + 1) + "枠目に採用しました");
    } else if ("load" in d || "use" in d) {
      let r = "load" in d ? teams[d.load] : db.list[d.use];
      replace(r.p, r.name, r.plan);
      notify(r.name + "を読み込みました");
      return;
    } else if ("diff" in d) {
      display("difference", compare(current(), teams[d.diff]));
      $("compareDialog").showModal();
      return;
    } else if ("rename" in d) return naming(+d.rename);
    else if ("copy" in d) {
      let r = db.list[d.copy];
      return commit([
        ...db.list,
        { name: r.name.slice(0, 55) + "（コピー）", p: r.p.slice() },
      ]);
    } else if ("del" in d) {
      if (confirm(db.list[d.del].name + "を削除しますか？"))
        commit(db.list.filter((_, i) => i !== +d.del));
      return;
    } else return;
    update();
    delayScroll(y);
  });
}
async function init() {
  const [chars, meta, archiveData] = await Promise.all([
    load("data/characters.json"),
    load("party/performance.json"),
    load("data/teams.json"),
  ]);
  all = profiles(chars.characters, meta)
    .reverse()
    .sort((a, b) => Number(a.special) - Number(b.special));
  byKey = new Map(all.map((x) => [x.key, x]));
  teams = archiveData.teams.flatMap((t) => {
    try {
      return [{ ...t, p: decode(t.members, all) }];
    } catch {
      console.warn("未対応の編成", t.id);
      return [];
    }
  });
  db = collection(all, (s) => ($("warning").textContent = s));
  $("element").innerHTML = options(dict(elements), "全元素");
  $("weapon").innerHTML = options(
    dict(new Set(all.map((x) => x.weapon))),
    "全武器",
  );
  $("rarity").innerHTML = options({ 4: "★4", 5: "★5" }, "全レア");
  $("role").innerHTML = options(
    {
      ...roleNames,
      main: "メインアタッカー",
      sub: "サブアタッカー",
      support: "サポーター",
      heal: "ヒーラー",
      shield: "シールダー",
      apply: "元素付着役",
      trigger: "元素反応起爆役",
    },
    "全役割",
  );
  $("convert").innerHTML = options(
    { any: "月・星変換", ...dict(Object.keys(conversions)), moon: "月兆対象" },
    "特殊反応",
  );
  $("mode").innerHTML = options(modes);
  $("core").innerHTML = options(
    Object.fromEntries(
      all.filter((x) => !x.special).map((x) => [x.key, label(x)]),
    ),
  );
  $("target").innerHTML = options(dict(Object.keys(reactions)));
  const q = new URLSearchParams(location.search),
    t = teams.find((t) => t.id === q.get("team")),
    x = all.find(
      (x) => x.id === q.get("character") && (!x.trav || x.e === "風"),
    );
  if (q.get("from") === "collection") {
    try {
      const snapshot = JSON.parse(sessionStorage.getItem("gl/party-transfer/v1"));
      slots = decode(snapshot.members, all);
      title = snapshot.virtual ? "ガチャ獲得品の仮想編成" : "手持ち編成";
    } catch {
      notify("編成を取得できません。COLLECTION LABで選び直してください。");
    }
  } else if (t) {
    slots = t.p.slice();
    title = t.name;
  } else if (x) slots[0] = x;
  const memo = new Map();
  const shared = (path) => {
    if (!memo.has(path)) memo.set(path, load(path));
    return memo.get(path);
  };
  prepare(shared)
    .then(() => {
      if(slots.some(x=>x?.build))update();
      else if (tab === "library") comparison();
    })
    .catch(() => {});
  if (["rotation","library"].includes(q.get("tab"))) tab = q.get("tab");
  bind();
  update();
  $("loading").hidden = true;
  $("editor").hidden = false;
  Promise.all([
    load("data/ja-talents.json"),
    shared("data/ja-constellations.json"),
  ])
    .then(([t, c]) => {
      talents = t;
      constellations = c;
      if ($("picker").open) {
        const y = $("choices").scrollTop;
        choose();
        $("choices").scrollTop = y;
      } else if (
        tab === "analysis" &&
        !$("analysis").querySelector("details[open]")
      )
        analysis(inspect(slots));
    })
    .catch(() => notify("天賦の詳細を取得できませんでした。"));
}
init().catch((e) => {
  console.error(e);
  $("loading").textContent =
    "編成データを読み込めませんでした。再読み込みしてください。";
});
