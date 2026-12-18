import { $, esc, get, option, image, images } from "./common.mjs";
import { appearances, gallery } from "./gallery.mjs?v=57";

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
const normalize = (s) => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
const link = (url, title) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`;
const select = $("archive-select"),
  list = $("archive-list"),
  detail = $("archive-detail"),
  dialog = $("art-dialog"),
  models = $("model-dialog");
const controls = [
  "query",
  "region",
  "element",
  "rarity",
  "sort",
  "content",
].map((k) => $("archive-" + k));
const [q, r, el, ra, sort, content] = controls;

function card(x, index) {
  return `<a class="archive-card" style="--accent:${x.rarity === 5 ? "#e7bf7b" : "#b7a0e5"};--glow:${x.rarity === 5 ? "#846145" : "#62518c"};--el:${colors[x.element] || "#ddd"}" href="archive.html?id=${encodeURIComponent(x.id)}&amp;v=57">
   <div class="archive-card-image">${index < 8 ? image(x).replace('loading="lazy"', 'fetchpriority="high"') : image(x)}<span class="archive-element">${esc(x.element)}</span>${x.extra.model ? '<span class="model-badge" aria-label="サイト内3D">3D</span>' : ""}</div>
   <div class="archive-card-text"><strong>${esc(x.name)}</strong><span class="archive-stars">${"★".repeat(x.rarity || 0)}</span><small>${esc(x.region)}</small></div></a>`;
}
let items = [],
  current = 0;
function zoom(on) {
  const view = $("art-view");
  view.classList.toggle("zoomed", on);
  $("art-zoom").textContent = on ? "全体表示" : "2倍に拡大";
  view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2;
  view.scrollTop = (view.scrollHeight - view.clientHeight) / 2;
}
// Request a smaller preview from HoYoLAB. Retain the original for zooming.
function preview(url) {
  return url + "?x-oss-process=image/resize,w_800/format,webp";
}
function show(i) {
  current = (i + items.length) % items.length;
  const { label, url, post } = items[current];
  $("art-source").hidden = !post;
  if (post) $("art-source").href = "https://www.hoyolab.com/article/" + post;
  else $("art-source").removeAttribute("href");
  const source = detail.querySelector(
    `[data-index="${current}"] img.ready`,
  )?.currentSrc;
  $("art-caption").textContent = `${current + 1} / ${items.length}　${label}`;
  // Use a fresh element so a delayed previous request cannot replace the current image.
  const full = new Image();
  full.id = "art-full";
  full.alt = label;
  $("art-view").replaceChildren(full);
  $("art-msg").textContent = "画像を読み込み中…";
  if (!dialog.open) dialog.showModal();
  zoom(false);
  LabImages.load(
    full,
    post
      ? [url, preview(url)]
      : [...new Set([source, ...LabImages.candidates(url)].filter(Boolean))],
    (ok, loaded) => {
      if (!full.isConnected) return;
      full.hidden = !ok;
      $("art-msg").textContent = ok
        ? post && loaded !== url
          ? "軽量画像を表示中です。元の投稿からも確認できます。"
          : ""
        : "画像を取得できませんでした。前後の画像に移動できます。";
    },
    post ? 45000 : 20000,
  );
}
$("art-close").onclick = () => dialog.close();
$("art-prev").onclick = () => show(current - 1);
$("art-next").onclick = () => show(current + 1);
$("art-zoom").onclick = () => zoom(!$("art-view").classList.contains("zoomed"));
dialog.onkeydown = (e) => {
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    show(current + (e.key === "ArrowLeft" ? -1 : 1));
  }
};
dialog.onclose = () => $("art-view").replaceChildren();

function tiles(section, year) {
  return items
    .map(({ section: key, url, label }, i) =>
      key === section && (!year || items[i].year === year)
        ? `<button type="button" class="${key === "hero" ? "archive-splash" : "art-tile"}" data-art="${esc(url)}" data-index="${i}" aria-label="${esc(label)}を拡大">
 <img data-url="${esc(key === "birthdays" ? preview(url) : url)}" ${key === "birthdays" ? `data-alt="${esc(url)}"` : ""} alt="${esc(label)}" decoding="async" ${key === "hero" ? 'fetchpriority="high"' : 'loading="lazy"'}>
 <span>${key === "hero" ? "全体表示・拡大 ↗" : esc(label)}</span></button>`
        : "",
    )
    .join("");
}
function credits(m) {
  return (
    link(m.url, "Sketchfab") +
    "　投稿 " +
    link(m.author, m.creator) +
    "　© HoYoverse"
  );
}
function modelSection({ roster, model }) {
  if (!roster) return "";
  const external = link(
    "https://skowt.cc/games/genshin-impact/roster/" + roster,
    "Skowt で見る",
  );
  return `<section id="models"><h2>3Dモデル</h2>
    ${
      model
        ? `<button id="model-launch" type="button" aria-haspopup="dialog">
      <img alt="" loading="lazy" data-url="${esc(model.poster)}">
      <span>3Dで見る</span></button>
      <p class="model-info">ドラッグで回転・ピンチで拡大<br>${credits(model)}</p>`
        : ""
    }
    <div class="model-external">${external}<small>外部サイトの「Models」から選択</small></div></section>`;
}
function startViewer({ name, extra: { model } }) {
  const frame = document.createElement("iframe");
  frame.title = $("model-caption").textContent = name + " · 3Dモデル";
  frame.allowFullscreen = true;
  frame.allow = "autoplay; fullscreen; xr-spatial-tracking";
  frame.src =
    "https://sketchfab.com/models/" + model.uid + "/embed?autostart=1";
  $("model-credit").innerHTML = credits(model);
  $("model-view").replaceChildren(frame);
  models.showModal();
}
$("model-close").onclick = () => models.close();
models.onclose = () => $("model-view").replaceChildren();

function birthdaySection({ birthdays }) {
  if (!birthdays?.length) return "";
  const years = [...new Set(birthdays.map((b) => b.date.slice(0, 4)))];
  return `<section id="birthdays">
   <div class="line"><h2>誕生日イラスト · ${birthdays.length}枚</h2>
    <select aria-label="誕生日イラストの年" id="birth-year">${years.map((y) => option(y, y + "年")).join("")}${option("", "すべて")}</select></div>
   <div class="archive-media" id="birthday-art">${tiles("birthdays", years[0])}</div>
   <small>© HoYoverse · 拡大画面から HoYoLAB の投稿を開けます。</small></section>`;
}

function video(v) {
  return `<article class="archive-video"><img alt="" loading="lazy" data-url="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg"><small>${esc(v.type)}</small><strong>${esc(v.title)}</strong><div class="line"><button data-video="${esc(v.id)}">▷ 映像を開く</button>${link("https://www.youtube.com/watch?v=" + encodeURIComponent(v.id), "YouTube")}</div><div class="video-slot"></div></article>`;
}
detail.onclick = (e) => {
  const art = e.target.closest("[data-index]"),
    b = e.target.closest("[data-video]");
  if (art) show(+art.dataset.index);
  if (!b) return;
  const slot = b.closest("article").querySelector(".video-slot"),
    open = !!slot.firstChild;
  detail.querySelectorAll(".video-slot").forEach((x) => x.replaceChildren());
  detail
    .querySelectorAll("[data-video]")
    .forEach((x) => (x.textContent = "▷ 映像を開く"));
  if (!open && /^[\w-]{11}$/.test(b.dataset.video)) {
    const frame = document.createElement("iframe");
    frame.src =
      "https://www.youtube-nocookie.com/embed/" +
      b.dataset.video +
      "?playsinline=1";
    frame.title = "公式映像";
    frame.allowFullscreen = true;
    slot.append(frame);
    b.textContent = "閉じる";
  }
};

async function init() {
  const [c, p, a, g, m, s, extras] = await Promise.all([
    ...[
      "characters",
      "ja-characters",
      "character-art",
      "gacha-history",
      "official-media",
      "profile-supplements",
    ].map(get),
    get("archive-extras").catch(() => null),
  ]);
  const profiles = new Map(Object.values(p).map((v) => [String(v.id), v]));
  const rows = c.characters.map((x) => {
    const profile =
      profiles.get(x.id.split("-")[0]) || s.characters[x.id] || {};
    return {
      ...x,
      profile,
      extra: extras?.[x.id] || {},
      region: profile.region || "不明・その他",
      num: Number(x.id.split("-")[0]),
    };
  });
  r.innerHTML =
    option("", "全地域") +
    [...new Set(rows.map((x) => x.region))]
      .sort()
      .map((x) => option(x, x))
      .join("");
  el.innerHTML =
    option("", "全元素") +
    Object.keys(colors)
      .map((x) => option(x, x))
      .join("");
  select.innerHTML =
    option("", "キャラを選択") + rows.map((x) => option(x.id, x.name)).join("");
  if (!extras) content.hidden = true;
  function renderDetail(x) {
    const { id, profile: p } = x,
      art = a.details[id] || {},
      history = appearances(g, id),
      videos = m.filter((v) => v.characters?.includes(id));
    items = gallery(x, art, history, x.extra);
    const count = art.costumes?.length || 0;
    detail.innerHTML = `<div class="archive-name"><div><small>${esc(p.title || x.region)}</small><h1>${esc(x.name)}</h1></div><div class="gold">${esc(x.element)}　${"★".repeat(x.rarity)}</div></div>
  ${tiles("hero")}
  <nav class="archive-detail-nav" aria-label="鑑賞メニュー">${x.extra.roster ? '<a class="model-link" href="#models">' + (x.extra.model ? "3Dモデル" : "3D・外部") + "</a>" : ""}<a href="#pictures">画像</a>${x.extra.birthdays ? '<a href="#birthdays">誕生日絵 ' + x.extra.birthdays.length + "</a>" : ""}${count ? '<a href="#outfits">衣装 ' + count + "</a>" : ""}<a href="#wishes">祈願 ${history.length}</a><a href="#films">映像 ${videos.length}</a></nav>
  <section class="panel profile"><strong>${esc([x.region, p.affiliation].filter(Boolean).join(" · "))}</strong>
  <p>${esc(p.description || "")}</p>
  <small>${esc([p.cv?.japanese && "CV　" + p.cv.japanese, p.birthday && "誕生日　" + p.birthday, p.constellation].filter(Boolean).join("　／　"))}</small>
  ${s.characters[id] ? "<p>" + link(s.sourceUrl, "公式紹介") + "　" + link(s.cvSourceUrl, "声優情報") + "</p>" : ""}
  <div class="archive-detail-nav"><a href="org-chart.html?id=${id}&amp;v=57">国・組織相関図</a><a href="relation.html?id=${id}&amp;v=57">人物相関図</a><a href="character.html?id=${id}&amp;v=57">性能・育成</a><a href="voice-index.html?character=${id}">ボイス資料</a></div></section>
  ${modelSection(x.extra)}
  <section id="pictures"><h2>イラスト・名刺</h2><div class="archive-media paintings">${tiles("portrait")}${tiles("gallery") || "<small>キャラカードは未収録です。</small>"}</div>${art.namecard ? "" : "<small>個別の名刺は未収録です。</small>"}</section>
  ${birthdaySection(x.extra)}
  ${count ? '<section id="outfits"><h2>衣装</h2><div class="archive-media costumes">' + tiles("outfits") + "</div></section>" : ""}
  <section><h2>アイコン</h2><div class="icon-grid">${tiles("icons")}</div>
  <details><summary>天賦・命ノ星座のアイコン</summary><div class="icon-grid">${tiles("skills") || "未収録"}</div></details></section>
  <section id="wishes"><h2>登場した祈願 · ${history.length}枠</h2>
  ${history.length && x.rarity === 4 ? '<p class="hint">同時期にピックアップされた祈願のバナーをまとめています。</p>' : ""}
  <div class="archive-media wishes">${
    history
      .map(
        (
          v,
        ) => `<article class="banner-tile"><strong>Ver.${esc(v.version)} · ${v.name ? "集録祈願" : esc(v.phase) + "期"}</strong><small>${esc(v.start)} ～ ${esc(v.end)}</small>
  ${tiles(v.id) || "<small>画像未収録</small>"}</article>`,
      )
      .join("") || "登録済み祈願なし"
  }</div><a href="gacha.html?v=57">祈願履歴を見る ↗</a></section>
  <section id="films"><h2>公式映像 · ${videos.length}本</h2><div class="archive-media">${videos.map(video).join("") || "登録映像なし"}</div></section>`;
    if ($("model-launch")) $("model-launch").onclick = () => startViewer(x);
    if ($("birth-year"))
      $("birth-year").onchange = (e) => {
        $("birthday-art").innerHTML = tiles("birthdays", e.target.value);
        images($("birthday-art"));
      };
    images(detail);
  }
  function render() {
    if (models.open) models.close();
    const x = rows.find((x) => x.id === select.value);
    list.hidden = $("archive-tools").hidden = !!x;
    detail.hidden = $("archive-back").hidden = !x;
    $("archive-status").hidden = !!x;
    if (x) {
      renderDetail(x);
      return;
    }
    detail.replaceChildren();
    const query = normalize(q.value);
    const shown = rows.filter(
      (x) =>
        (!content.value ||
          (content.value === "costumes"
            ? a.details[x.id]?.costumes?.length
            : x.extra[content.value])) &&
        (!el.value || x.element === el.value) &&
        (!ra.value || String(x.rarity) === ra.value) &&
        (!r.value || x.region === r.value) &&
        (!query ||
          normalize(
            [x.name, x.en, x.profile.affiliation, x.profile.cv?.japanese].join(
              " ",
            ),
          ).includes(query)),
    );
    shown.sort((a, b) =>
      sort.value === "name"
        ? a.name.localeCompare(b.name, "ja")
        : sort.value === "rarity"
          ? b.rarity - a.rarity || b.num - a.num
          : sort.value === "old"
            ? a.num - b.num
            : b.num - a.num,
    );
    $("archive-status").textContent = shown.length + " / " + rows.length + "人";
    list.innerHTML =
      shown.map(card).join("") ||
      '<p class="no-match">該当なし。条件を変更するかリセットしてください。</p>';
    images(list);
  }
  function saveList() {
    history.replaceState(
      { filters: controls.map((x) => x.value), y: scrollY },
      "",
      location.href,
    );
  }
  function open(id) {
    if (!id) {
      back();
      return;
    }
    if (!detail.hidden)
      history.replaceState(history.state, "", "?id=" + id + "&v=57");
    else {
      saveList();
      history.pushState({ fromList: true }, "", "?id=" + id + "&v=57");
    }
    select.value = id;
    render();
    scrollTo(0, 0);
  }
  function back() {
    if (history.state?.fromList) history.back();
    else {
      history.replaceState(null, "", "?v=57");
      select.value = "";
      render();
      scrollTo(0, 0);
    }
  }
  function restore() {
    if (dialog.open) dialog.close();
    const id = new URLSearchParams(location.search).get("id");
    select.value = rows.some((x) => x.id === id) ? id : "";
    if (!select.value)
      controls.forEach(
        (x, i) =>
          (x.value = history.state?.filters?.[i] ?? (x === sort ? "new" : "")),
      );
    render();
    scrollTo(0, history.state?.y || 0);
  }
  history.scrollRestoration = "manual";
  addEventListener("popstate", restore);
  for (const c of controls)
    c.oninput = () => {
      render();
      saveList();
    };
  $("archive-reset").onclick = () => {
    controls.forEach((x) => (x.value = x === sort ? "new" : ""));
    render();
    saveList();
  };
  select.onchange = () => open(select.value);
  list.onclick = (e) => {
    const a = e.target.closest("a");
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    e.preventDefault();
    open(new URL(a.href).searchParams.get("id"));
  };
  // Section shortcuts should not add extra Back steps between a detail and its list.
  detail.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) {
      e.preventDefault();
      $(a.hash.slice(1))?.scrollIntoView();
    }
  });
  $("archive-back").onclick = back;
  restore();
}
init().catch((e) => {
  $("archive-status").textContent =
    "読込に失敗しました。再読み込みしてください。";
  console.error(e);
});
