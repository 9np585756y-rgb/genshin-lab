import { $, get, esc, option, image, images } from "./common.mjs";
import { makeIndex, types, dedicated, channel } from "./film-index.mjs?v=44a";
const watch = (v) =>
  '<a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' +
  esc(v.id) +
  '">YouTubeで見る ↗</a>';
const library = (c) => "media.html?character=" + encodeURIComponent(c.id);
const detail = (c) =>
  "character.html?id=" + encodeURIComponent(c.id) + "#media";
const tag = (v) => (v.short ? "ショート" : v.format || v.type);
const rank = (v) => (v.short ? 100 : types.indexOf(v.type));
async function init() {
  const root = $("media");
  if (!root) return;
  const [videos, { characters }] = await Promise.all([
    get("official-media"),
    get("characters"),
  ]);
  const index = makeIndex(videos, characters);
  const isDetail = location.pathname.endsWith("character.html");
  const q = new URLSearchParams(location.search);
  const person = index.byId.get(q.get(isDetail ? "id" : "character"));
  if (isDetail && !person) {
    root.textContent = "キャラクターを選んでください。";
    return;
  }
  const pvCount = videos.filter(dedicated).length;
  const choices = [...characters].sort((a, b) =>
    a.name.localeCompare(b.name, "ja"),
  );
  const missing = choices.filter(
    (c) => !index.people.get(c.id).some(dedicated),
  );
  root.innerHTML =
    (isDetail
      ? '<div class="film-line"><h2>公式映像・ボイス</h2><a href="' +
        library(person) +
        '">映像室で見る ↗</a></div>'
      : '<section class="reel"><div><small>CHARACTER FILMS</small><h2>キャラPV <strong>' +
        pvCount +
        "</strong> 本</h2><p>トレーラー・エピソードの本編を " +
        index.full.length +
        " 人分収録。実戦紹介も含めると " +
        index.featured.length +
        ' 人分。</p></div><a href="' +
        channel +
        '" target="_blank" rel="noopener">原神公式チャンネル ↗</a></section>' +
        '<div class="fields film-fields"><label>キャラを選択<select id="mc">' +
        option("", "全キャラ（" + characters.length + "人）") +
        choices.map((c) => option(c.id, c.name)).join("") +
        "</select></label>" +
        '<label>名前・タイトル検索<input type="search" placeholder="例　フリーナ、劇中人" id="mq"></label><label>映像の種類<select id="mt">' +
        option("", "すべて") +
        [...types, "ショート"]
          .filter((k) =>
            videos.some((v) => (k === "ショート" ? v.short : v.type === k)),
          )
          .map((k) => option(k, k))
          .join("") +
        "</select></label></div>" +
        '<div class="film-line"><div id="film-tabs">' +
        ["", "キャラPV", "実戦紹介", "チュートリアル"]
          .map(
            (t) =>
              '<button data-genre="' +
              t +
              '">' +
              (t === "チュートリアル" ? "解説" : t || "すべて") +
              "</button>",
          )
          .join("") +
        '</div><button id="mreset">リセット</button></div>') +
    '<div id="film-status" aria-live="polite"></div><div id="player"></div><div class="videos"></div><button id="film-more" hidden>続きを表示</button>' +
    '<p class="film-note">再生を選ぶとYouTubeに接続します。再生できない場合は「YouTubeで見る」からご覧ください。</p>' +
    (isDetail
      ? ""
      : '<details class="panel"><summary>専用PVの本編が未確認のキャラ（' +
        missing.length +
        '人）</summary><p>公式トレーラーとエピソードの本編が対象です。実戦紹介・衣装PV・記念映像などは別に掲載しています。</p><div class="missing-films">' +
        missing
          .map((c) => '<a href="' + library(c) + '">' + esc(c.name) + "</a>")
          .join("") +
        "</div></details>");
  const grid = root.querySelector(".videos"),
    player = $("player");
  let rows = [],
    position = 0;
  function more() {
    const next = rows.slice(position, position + (isDetail ? 6 : 18));
    grid.insertAdjacentHTML(
      "beforeend",
      next
        .map((v) => {
          const c = index.byId.get(v.characters?.[0]);
          return (
            '<article class="vcard"><div class="film-top">' +
            (c && !isDetail
              ? '<a class="film-face" href="' +
                detail(c) +
                '" aria-label="' +
                esc(c.name) +
                'の詳細">' +
                image(c) +
                "</a>"
              : "") +
            "<div><small>" +
            esc(tag(v)) +
            "</small><b>" +
            esc(v.title) +
            '</b>' +
            (v.originalTitle ? '<small>公開時：' + esc(v.originalTitle) + '</small>' : '') +
            '</div></div><div class="watch"><button data-video="' +
            esc(v.id) +
            '" aria-label="' +
            esc(v.title) +
            'のプレイヤーを開く">▷ 再生</button>' +
            watch(v) +
            "</div></article>"
          );
        })
        .join(""),
    );
    position += next.length;
    $("film-more").hidden = position >= rows.length;
    $("film-more").textContent =
      "続きを表示（残り" + (rows.length - position) + "本）";
    images(grid);
  }
  function render() {
    player.replaceChildren();
    const id = isDetail ? person.id : $("mc").value,
      query = isDetail ? "" : $("mq").value.trim(),
      type = isDetail ? "" : $("mt").value;
    const exact = index.findCharacters(query);
    const c = index.byId.get(id) || (exact.length === 1 ? exact[0] : undefined);
    rows = index.search({ id, type, query }).sort((a, b) => rank(a) - rank(b));
    position = 0;
    root
      .querySelectorAll("[data-genre]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.genre === type));
    if (!isDetail) $("mreset").disabled = !id && !type && !query;
    const pv = c && index.people.get(c.id).filter(dedicated);
    $("film-status").innerHTML =
      (c
        ? (isDetail
            ? ""
            : '<a href="' + detail(c) + '">' + esc(c.name) + "の図鑑 ↗</a>　") +
          (pv.length
            ? "専用PV " + pv.length + "本"
            : "専用PVの本編は未確認です。") +
          "　"
        : "") +
      (rows.length ? "該当 " + rows.length + "本" : "該当映像は未収録です。") +
      (!rows.length && type
        ? '<button data-genre="">種類をすべてに戻す</button>'
        : "");
    grid.replaceChildren();
    more();
  }
  if (!isDetail) {
    $("loading").hidden = true;
    $("mc").value = person?.id || "";
    $("mc").onchange = () => {
      $("mq").value = "";
      $("mt").value = "";
      render();
    };
    $("mq").oninput = render;
    $("mt").onchange = render;
    $("mreset").onclick = () => {
      $("mc").value = $("mt").value = $("mq").value = "";
      render();
    };
  }
  $("film-more").onclick = more;
  root.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-genre")) {
      $("mt").value = button.dataset.genre;
      render();
      return;
    }
    const v = rows.find((v) => v.id === button.dataset.video);
    if (!v) return;
    player.innerHTML =
      '<div class="watch"><strong>' +
      esc(v.title) +
      "</strong>" +
      watch(v) +
      '<button id="end-video">閉じる</button></div><iframe title="' +
      esc(v.title) +
      '" src="https://www.youtube-nocookie.com/embed/' +
      esc(v.id) +
      '?playsinline=1" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    $("end-video").onclick = () => {
      player.replaceChildren();
      button.focus({ preventScroll: true });
      button.scrollIntoView({ block: "nearest" });
    };
    player.scrollIntoView({ block: "nearest" });
  });
  render();
}
init().catch(() => {
  if ($("loading") && location.pathname.endsWith("media.html"))
    $("loading").hidden = true;
  if ($("media"))
    $("media").innerHTML =
      '映像の一覧を取得できませんでした。<a href="' +
      channel +
      '">公式チャンネル ↗</a>';
});
