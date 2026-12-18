import { $, esc, get, option, image, images } from "./common.mjs";
import {
  network,
  colors,
  orgGroup,
  priority,
  normalize,
} from "./links.mjs?v=57";

const mode = $("chart-mode"),
  scope = $("chart-scope"),
  board = $("org-board"),
  query = $("chart-query");
const spoiler = $("chart-spoiler"),
  mentions = $("chart-mentions"),
  type = $("chart-type");
const region = (x) => x.region || "不明・その他";
const human =
  '<i class="human-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="13" r="9"/><path d="M5 45v-5a19 19 0 0 1 38 0v5z"/></svg></i>';
const face = (x) => image(x).replace(/<i>[^<]*<\/i>/, human);
const source = (url, title) =>
  url
    ? `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} ↗</a>`
    : esc(title);
const mention = (e) => /言及/.test(e.label);
const personUrl = (x) =>
  (x.kind === "npc" ? "npcs.html" : "archive.html") +
  "?id=" +
  encodeURIComponent(x.id) +
  "&v=57";
const scrollToPart = (id) => $(id).scrollIntoView({ block: "start" });

async function init() {
  const [c, p, n, r, d, roles, extra] = await Promise.all(
    [
      "characters",
      "ja-characters",
      "npcs",
      "relations",
      "relation-details",
      "character-roles",
      "profile-supplements",
    ].map(get),
  );
  for (const [id, v] of Object.entries(extra.characters))
    if (!Object.values(p).some((row) => String(row.id) === id))
      p[id] = { id, ...v };
  const nodes = network(c.characters, p, r, n.characters, d.edges);
  const all = [...nodes.values()],
    roleMap = new Map(roles.roles.map((x) => [x.id, x]));
  const role = (x) => {
    const row = roleMap.get(x.id);
    return row?.spoiler && !spoiler.checked ? null : row;
  };
  function org(x) {
    const v = role(x);
    if (v?.chartOrg && (!v.orgSpoiler || spoiler.checked)) return v.chartOrg;
    return orgGroup(x.org) ? x.org : "所属未登録";
  }
  const group = (x) =>
    orgGroup(x.org) ||
    orgGroup(org(x) === "所属未登録" ? "" : org(x)) ||
    "所属未登録";
  const unit = (x) =>
    mode.value === "region"
      ? region(x)
      : mode.value === "affiliation"
        ? org(x)
        : group(x);
  const params = new URLSearchParams(location.search);
  if (["org", "affiliation"].includes(params.get("mode")))
    mode.value = params.get("mode");
  let selected = nodes.get(params.get("id")),
    visible = [];
  type.innerHTML =
    option("", "全関係") +
    Object.keys(colors)
      .map((t) => option(t, t))
      .join("");
  function scopes(preferred) {
    const values = [...new Set(all.map(unit))].sort((a, b) =>
      a.localeCompare(b, "ja"),
    );
    scope.innerHTML = values.map((v) => option(v, v)).join("");
    const fallback =
      mode.value === "region"
        ? "フォンテーヌ"
        : mode.value === "affiliation"
          ? "西風騎士団"
          : "騎士団・教会";
    scope.value = values.includes(preferred)
      ? preferred
      : values.includes(fallback)
        ? fallback
        : values[0];
  }
  function member(x) {
    const v = role(x);
    return `<button class="org-member${v?.rank === 0 ? " role-leader" : ""}" data-node="${esc(x.id)}" aria-pressed="${x === selected}">
    ${face(x)}<strong>${esc(x.name)}</strong>${v ? `<small class="org-role">${esc(v.role)}</small>` : ""}
    <small>${esc(region(x))}${x.kind === "npc" ? " · NPC" : ""}</small></button>`;
  }
  function drawGroups() {
    const q = normalize(query.value);
    visible = all.filter((x) =>
      q
        ? [x.name, x.en, org(x), x.org, role(x)?.role].some((s) =>
            normalize(s).includes(q),
          )
        : unit(x) === scope.value,
    );
    const groups = new Map();
    for (const x of visible) {
      const key = org(x);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(x);
    }
    board.innerHTML =
      [...groups]
        .sort(
          (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "ja"),
        )
        .map(([name, members]) => {
          members.sort((a, b) => (role(a)?.rank ?? 9) - (role(b)?.rank ?? 9));
          const top = members.filter((x) => role(x)?.rank === 0);
          const rest = members.filter((x) => !top.includes(x));
          return `<section class="org-group"><h3>${esc(name)} <small>${members.length}人</small></h3>
     ${top.length ? `<div class="org-members directors">${top.map(member).join("")}</div>` : ""}
     ${rest.length ? `<div class="org-members">${rest.map(member).join("")}</div>` : ""}</section>`;
        })
        .join("") || "該当する人物がいません。";
    board.scrollTop = 0;
    images(board);
  }
  function collect() {
    const ids = new Set(visible.map((x) => x.id)),
      pairs = new Map();
    for (const x of selected ? [selected] : visible)
      for (const e of x.edges) {
        if (
          e.label === "同一所属" ||
          (!spoiler.checked && e.spoiler) ||
          (!mentions.checked && mention(e)) ||
          (type.value && type.value !== e.type)
        )
          continue;
        if (!selected) {
          if (ids.has(e.id)) {
            if (x.id >= e.id) continue;
          } else if (!normalize(query.value)) continue;
        }
        const key = x.id + "/" + e.id;
        if (!pairs.has(key))
          pairs.set(key, { left: x, right: nodes.get(e.id), details: [] });
        pairs.get(key).details.push(e);
      }
    const compare = (a, b) =>
      Number(mention(a)) - Number(mention(b)) ||
      priority(a) - priority(b) ||
      Number(!!b.sourceUrl) - Number(!!a.sourceUrl);
    for (const pair of pairs.values()) pair.details.sort(compare);
    return [...pairs.values()].sort((a, b) =>
      compare(a.details[0], b.details[0]),
    );
  }
  function endpoint(x) {
    return `<button class="endpoint" data-person="${esc(x.id)}" aria-label="${esc(x.name)}の関係を見る">${face(x)}<strong>${esc(x.name)}</strong><small>${esc(org(x))}</small></button>`;
  }
  function connection({ left, right, details }) {
    const first = details[0],
      label = first.label || first.type;
    return `<article class="org-edge" style="--edge:${colors[first.type]}">
    <div class="edge-row">${endpoint(left)}
    <div class="edge-link${mention(first) ? " mentioned" : ""}"><small>${mention(first) ? "言及" : first.type}</small>
      <div class="org-lines"><span>${esc(label)}</span></div>
    </div>${endpoint(right)}</div>
    <details><summary>${esc(label)} · 詳細と出典${details.length > 1 ? " (" + details.length + ")" : ""}</summary>
    ${details.map((e) => `<div class="evidence"><strong style="color:${colors[e.type]}">${esc(e.label || e.type)}</strong> ${esc(e.text)}<small>${source(e.sourceUrl, e.source)}</small></div>`).join("")}
    </details></article>`;
  }
  function drawEdges() {
    const pairs = collect();
    $("mention-note").hidden = !mentions.checked || spoiler.checked;
    $("chart-reset").disabled = !selected;
    $("person-link").href =
      "relation.html?v=57" +
      (selected ? "&id=" + encodeURIComponent(selected.id) : "");
    $("chart-status").textContent =
      (normalize(query.value) ? "全地域の検索結果" : scope.value) +
      " · " +
      visible.length +
      "人 ／ " +
      (selected ? selected.name + "の関係" : "関係") +
      " " +
      pairs.length +
      "組";
    $("to-edges").textContent = "関係 " + pairs.length + "組";
    const v = selected && role(selected);
    $("chart-focus").innerHTML = selected
      ? `<div class="focus-card"><div class="line"><strong>${esc(selected.name)}</strong><a href="${personUrl(selected)}">図鑑へ ↗</a></div>
    ${esc(org(selected))}${v ? " · " + esc(v.role) : ""}
    ${v ? `<small>${esc(v.note || "")} ${source(v.sourceUrl, v.source || "役職の出典")}</small>` : ""}
    <button id="focus-reset">${esc(scope.value)}の一覧へ</button></div>`
      : '<p class="hint">両端の人物を押すと、その人の関係に切り替わります。</p>';
    $("chart-edges").innerHTML =
      pairs.map(connection).join("") ||
      '<p class="hint">この条件の関係は未収録です。関係の種類や表示設定も確認できます。</p>';
    $("chart-edges").scrollTop = 0;
    images($("chart-edges"));
    const url = new URL(location.href);
    if (selected) url.searchParams.set("id", selected.id);
    else url.searchParams.delete("id");
    if (mode.value === "region") url.searchParams.set("region", scope.value);
    else url.searchParams.delete("region");
    if (mode.value !== "region") {
      url.searchParams.set("mode", mode.value);
      url.searchParams.set("scope", scope.value);
    } else {
      url.searchParams.delete("mode");
      url.searchParams.delete("scope");
    }
    history.replaceState(null, "", url);
  }
  function render() {
    drawGroups();
    drawEdges();
  }
  function choose(x) {
    selected = x;
    if (x && (!visible.includes(x) || normalize(query.value))) {
      query.value = "";
      scope.value = unit(x);
      drawGroups();
    }
    board
      .querySelectorAll("[data-node]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.node === x?.id)),
      );
    drawEdges();
    if (x) {
      scrollToPart("connections");
      $("connections").focus({ preventScroll: true });
    }
  }
  function reset() {
    selected = null;
    query.value = "";
    render();
    scrollToPart("groups");
  }
  board.onclick = (e) => {
    const el = e.target.closest("[data-node]");
    if (el)
      choose(
        el.dataset.node === selected?.id ? null : nodes.get(el.dataset.node),
      );
  };
  $("chart-edges").onclick = (e) => {
    const b = e.target.closest("[data-person]");
    if (b) choose(nodes.get(b.dataset.person));
  };
  $("chart-focus").onclick = (e) => {
    if (e.target.closest("#focus-reset")) reset();
  };
  $("to-groups").onclick = () => scrollToPart("groups");
  $("to-edges").onclick = () => scrollToPart("connections");
  $("chart-reset").onclick = reset;
  mode.onchange = () => {
    scopes(selected && unit(selected));
    selected = null;
    query.value = "";
    render();
  };
  scope.onchange = () => {
    selected = null;
    query.value = "";
    render();
  };
  query.oninput = () => {
    selected = null;
    render();
  };
  spoiler.onchange = () => {
    scopes(selected ? unit(selected) : scope.value);
    render();
  };
  type.onchange = mentions.onchange = drawEdges;
  $("chart-labels").onchange = () =>
    $("chart-edges").classList.toggle("no-labels", !$("chart-labels").checked);
  scopes(
    selected ? unit(selected) : params.get("scope") || params.get("region"),
  );
  render();
  if (selected) scrollToPart("connections");
}
init().catch((e) => {
  $("chart-status").textContent = "相関図を読み込めませんでした。";
  console.error(e);
});
