import { $, esc, get, option } from "./common.mjs";
import { catalogue } from "./places.mjs";
async function init() {
  const [world, regions, profiles, { characters }, { items }] =
    await Promise.all(
      ["world", "regions", "ja-characters", "characters", "weapons"].map(get),
    );
  const { atlas, materials, required, names, related } = catalogue(
    world,
    profiles,
    characters,
    items,
  );
  const q = new URLSearchParams(location.search);
  const origins = {
    コロンビーナ: "ナド・クライ",
    藍硯: "沈玉の谷",
    オロルン: "謎煙の主",
    香菱: "璃月",
  };
  const link = (x) =>
    '<a href="' +
    (x.char ? "character.html?id=" : "equipment.html?kind=weapons&id=") +
    x.id +
    '">' +
    esc(x.name) +
    "</a>";
  const chip = (x) =>
    '<button data-place="' + x.key + '">' + esc(x.name) + "</button>";
  const chips = (ids) =>
    ids
      .map((i) =>
        materials.has(i)
          ? chip(materials.get(i))
          : "<small>未収録 #" + i + "</small>",
      )
      .join("") || "未収録";
  const types = ["地域", "すべて", ...new Set(atlas.map((x) => x.type))];
  let mode = "地域";
  $("modes").innerHTML = types
    .map((t) => '<button data-mode="' + t + '">' + t + "</button>")
    .join("");
  $("area").innerHTML =
    option("", "全地域") +
    Object.keys(regions)
      .map((k) => option(k, k))
      .join("");
  for (const [k, data] of [
    ["wc", characters],
    ["ww", items],
  ]) {
    $(k).innerHTML =
      option("", "選択してください") +
      data.map((x) => option(x.id, x.name)).join("");
    $(k).onchange = () => {
      $(k === "wc" ? "ww" : "wc").value = "";
      showNeeds($(k).value);
    };
  }
  function showNeeds(key) {
    const x = names.get(key),
      r = required.get(key);
    $("info").replaceChildren();
    $("needs").innerHTML = x
      ? '<section class="panel"><h2>' +
        link(x) +
        "</h2>" +
        (x.char
          ? "<p>プロフィール地域　" +
            esc(x.profile?.region || "未収録") +
            "　所属　" +
            esc(x.profile?.affiliation || "未収録") +
            "<br>出身地　" +
            (origins[x.name] || "未確認") +
            "</p>"
          : "") +
        '<h3>突破素材</h3><div class="row">' +
        chips(r.ascend) +
        "</div>" +
        (x.char
          ? "<h3>天賦素材" +
            (r.traveler ? "（全元素の合算）" : "") +
            '</h3><div class="row">' +
            chips(r.talent) +
            "</div>"
          : "") +
        "</section>"
      : "";
  }
  function detail(r) {
    const refs = related(r),
      sources =
        r.ids.length === 1 && materials.get(r.ids[0]) === r
          ? atlas
              .filter(
                (x) =>
                  !materials.has(x.ids[0]) || materials.get(x.ids[0]) !== x,
              )
              .filter((x) => x.ids.includes(r.ids[0]))
              .map(chip)
              .join("")
          : chips(r.ids);
    $("info").innerHTML =
      '<section class="panel"><div class="line"><h2>' +
      esc(r.name) +
      '</h2><button id="hide">閉じる</button></div><small>' +
      esc(r.type + "　" + r.region) +
      "</small><p>" +
      r.sources.map(esc).join("<br>") +
      "</p><h3>" +
      (["育成素材", "特産品"].includes(r.type) ? "入手先" : "主な育成素材") +
      '</h3><div class="row">' +
      (sources || (r.sources.length ? "上記の入手方法を参照" : "未収録")) +
      "</div>" +
      [true, false]
        .map(
          (c) =>
            "<h3>関連" +
            (c ? "キャラ" : "武器") +
            '</h3><div class="row">' +
            (refs
              .filter((x) => x.char === c)
              .map(link)
              .join("") || "該当なし・未収録") +
            "</div>",
        )
        .join("") +
      "</section>";
    $("hide").onclick = () => $("info").replaceChildren();
    $("info").focus({ preventScroll: true });
    $("info").scrollIntoView({ block: "nearest" });
  }
  function results() {
    const str = $("query").value.trim(),
      area = $("area").value;
    $("modes")
      .querySelectorAll("button")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    $("area").disabled = mode.includes("ボス");
    const places = Object.entries(regions).filter(
      ([k, v]) =>
        (!area || area === k) &&
        [k, ...v, ...(world.areas[k] || [])].some((s) => s.includes(str)),
    );
    const list = atlas.filter(
      (r) =>
        (mode === "すべて" || mode === r.type) &&
        (mode.includes("ボス") || !area || area === r.region) &&
        [r.name, ...r.sources].some((s) => s.includes(str)),
    );
    $("hits").innerHTML =
      (mode === "地域" || mode === "すべて"
        ? places
            .map(
              ([k, v]) =>
                '<div class="panel"><div class="line"><h2>' +
                k +
                '</h2><button data-area="' +
                k +
                '">地域の特産品</button></div><p>' +
                esc(v.join("　／　")) +
                "</p><details><summary>地理誌のエリア・関連人物</summary><p>" +
                esc((world.areas[k] || []).join(" ・ ")) +
                '</p><div class="row">' +
                [...names.values()]
                  .filter((x) => x.char && x.profile?.region === k)
                  .map(link)
                  .join("") +
                "</div></details></div>",
            )
            .join("")
        : "") +
        (list.length
          ? "<p>" +
            list.length +
            '件　項目を選んで関連図鑑を表示</p><div class="row">' +
            list.map(chip).join("") +
            "</div>"
          : "") || "該当なし・未収録。全地域でも検索できます。";
  }
  $("query").oninput = () => {
    mode = "すべて";
    results();
  };
  $("area").onchange = results;
  $("explore").onclick = (e) => {
    const d = e.target.closest("button")?.dataset;
    if (d?.place !== undefined) detail(atlas[d.place]);
    if (d?.mode || d?.area) {
      $("info").replaceChildren();
      mode = d.mode || "特産品";
      $("query").value = "";
      if (d.area) $("area").value = d.area;
      if (mode.includes("ボス")) $("area").value = "";
      results();
    }
  };
  for (const [id, k] of [
    ["wc", "character"],
    ["ww", "weapon"],
  ])
    if (q.has(k)) {
      $(id).value = q.get(k);
      showNeeds($(id).value);
    }
  results();
  $("loading").remove();
  $("explore").hidden = false;
}
init().catch(() => {
  $("loading").textContent =
    "地域データを読み込めませんでした。再読み込みしてください。";
});
