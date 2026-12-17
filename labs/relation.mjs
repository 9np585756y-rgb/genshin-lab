import { $, esc, get, option, images, image } from "./common.mjs";
import { network, edges, colors } from "./links.mjs";
async function init() {
  const [{ characters }, profiles, data] = await Promise.all(
    ["characters", "ja-characters", "relations"].map(get),
  );
  const nodes = network(characters, profiles, data),
    all = [...nodes.values()],
    q = new URLSearchParams(location.search),
    mini = $("mini-rel");
  const profile = (x) => "character.html?id=" + x.id;
  const card = (x) => image(x) + "<b>" + esc(x.name) + "</b>";
  const chip = (e) =>
    '<span class="rlabel" style="color:' +
    colors[e.type] +
    '">' +
    e.type +
    "</span>";
  let current = nodes.get(q.get("id")) || all[0];
  if (mini) {
    if (!nodes.has(q.get("id"))) return;
    const links = edges(current).slice(0, 4);
    mini.innerHTML =
      '<h2>人物相関図</h2><div class="rel-mini"><div>' +
      card(current) +
      "</div><div>" +
      links
        .map(
          (e) =>
            '<a href="' +
            profile(nodes.get(e.id)) +
            '" style="--line:' +
            colors[e.type] +
            '">' +
            chip(e) +
            card(nodes.get(e.id)) +
            "</a>",
        )
        .join("") +
      "</div></div>" +
      (links.length ? "" : "公開範囲内の関係は未収録。") +
      ' <a href="relation.html?id=' +
      current.id +
      '">この人物を中心に見る ↗</a>';
    images(mini);
    return;
  }
  $("loading").remove();
  $("relations").hidden = false;
  const visible = (x) => edges(x, $("type").value, $("spoiler").checked);
  for (const k of ["region", "org", "type"]) {
    const vals =
      k === "type"
        ? Object.keys(colors)
        : [...new Set(all.map((x) => x[k]).filter(Boolean))].sort((a, b) =>
            a.localeCompare(b, "ja"),
          );
    $(k).innerHTML =
      option("", "すべて") + vals.map((v) => option(v, v)).join("");
  }
  function filter() {
    const list = all.filter(
      (x) =>
        x.name.includes($("find").value.trim()) &&
        ["region", "org"].every((k) => !$(k).value || x[k] === $(k).value) &&
        (!$("type").value || visible(x).length),
    );
    if (!list.includes(current)) current = list[0];
    $("center").innerHTML = list.map((x) => option(x.id, x.name)).join("");
    $("faces").innerHTML = list.length
      ? list
          .slice(0, 6)
          .map(
            (x) =>
              '<button data-id="' +
              x.id +
              '" aria-label="' +
              esc(x.name) +
              '">' +
              image(x) +
              "</button>",
          )
          .join("") +
        "<small>" +
        list.length +
        "人</small>"
      : "該当なし。検索条件を変更してください。";
    render();
  }
  const stage = $("stage"),
    scene = $("scene");
  let dx = 0,
    dy = 0,
    z = 1,
    r = 0;
  const move = () =>
    (scene.style.transform =
      "translate(" + dx + "px," + dy + "px) scale(" + z + ")");
  function fit() {
    dx = dy = 0;
    z = Math.min(
      1,
      Math.min(stage.clientWidth, stage.clientHeight) / (2 * r + 110),
    );
    move();
  }
  function render() {
    $("faces")
      .querySelectorAll("button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.id === current?.id),
      );
    if (!current) {
      scene.replaceChildren();
      $("edges").replaceChildren();
      return;
    }
    $("center").value = current.id;
    const rows = visible(current),
      ids = [...new Set(rows.map((e) => e.id))];
    r = ids.length ? Math.max(132, ids.length * 18) : 0;
    const node = (x, l, t) =>
      '<button class="orbit" style="left:' +
      l +
      "px;top:" +
      t +
      'px" data-id="' +
      x.id +
      '">' +
      card(x) +
      "</button>";
    let lines = "",
      buttons = "";
    ids.forEach((id, i) => {
      const theta = (2 * Math.PI * i) / ids.length - Math.PI / 2,
        l = Math.cos(theta) * r,
        t = Math.sin(theta) * r;
      rows
        .filter((e) => e.id === id)
        .forEach((e, j) => {
          lines +=
            '<line x1="0" y1="0" x2="' +
            l +
            '" y2="' +
            t +
            '" stroke="' +
            colors[e.type] +
            '" stroke-width="3" transform="translate(' +
            -Math.sin(theta) * 6 * j +
            " " +
            Math.cos(theta) * 6 * j +
            ')"/>';
        });
      buttons += node(nodes.get(id), l, t);
    });
    scene.innerHTML =
      '<svg width="1" height="1" aria-hidden="true">' +
      lines +
      "</svg>" +
      buttons +
      node(current, 0, 0);
    $("edges").innerHTML =
      '<div class="line"><h2>' +
      esc(current.name) +
      " ・ " +
      ids.length +
      '人</h2><a href="' +
      profile(current) +
      '">キャラ詳細 ↗</a></div>' +
      (rows
        .map((e) => {
          const x = nodes.get(e.id);
          return (
            '<div class="panel line"><button data-id="' +
            x.id +
            '">' +
            esc(x.name) +
            "</button><div>" +
            chip(e) +
            " " +
            esc(e.text) +
            "<br><small>出典　" +
            esc(e.source) +
            '</small></div><a href="' +
            profile(x) +
            '">詳細 ↗</a></div>'
          );
        })
        .join("") ||
        "<p>この条件の関係は未収録です。ネタバレ表示や絞り込みを確認してください。</p>");
    fit();
    images($("relations"));
  }
  let drag;
  stage.onpointerdown = (e) => {
    drag = [e.clientX - dx, e.clientY - dy, e.pointerId];
  };
  stage.onpointermove = (e) => {
    if (!drag || drag[2] !== e.pointerId) return;
    const x = e.clientX - drag[0],
      y = e.clientY - drag[1];
    if (Math.hypot(x - dx, y - dy) < 4 && !stage.hasPointerCapture(e.pointerId))
      return;
    stage.setPointerCapture(e.pointerId);
    dx = x;
    dy = y;
    move();
  };
  stage.onpointerup = stage.onpointercancel = () => (drag = null);
  for (const id of ["find", "region", "org", "type", "spoiler"])
    $(id).oninput = filter;
  $("center").onchange = (e) => {
    current = nodes.get(e.target.value);
    render();
  };
  function reset() {
    for (const k of ["find", "region", "org", "type"]) $(k).value = "";
  }
  $("reset").onclick = () => {
    reset();
    filter();
  };
  $("relations").onclick = (e) => {
    const id = e.target.closest("[data-id]")?.dataset.id;
    if (!id) return;
    current = nodes.get(id);
    if (!Array.from($("center").options).some((o) => o.value === id)) {
      for (const k of ["find", "region", "org"]) $(k).value = "";
      filter();
    } else render();
  };
  $("fit").onclick = fit;
  $("plus").onclick = () => {
    z = Math.min(3, z * 1.35);
    move();
  };
  $("minus").onclick = () => {
    z = Math.max(0.1, z / 1.35);
    move();
  };
  new ResizeObserver(fit).observe(stage);
  filter();
}
init().catch(() => {
  ($("mini-rel") || $("loading")).textContent =
    "相関図を読み込めませんでした。再読み込みしてください。";
});
