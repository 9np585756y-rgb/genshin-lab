import { $, get, esc, option } from "./common.mjs";
async function init() {
  const [videos, { characters }] = await Promise.all([
    get("official-media"),
    get("characters"),
  ]);
  const detail = location.pathname.endsWith("character.html");
  const name = characters.find(
    (x) => x.id === new URLSearchParams(location.search).get("id"),
  )?.name;
  const root = $("media");
  if (!root) return;
  const list = detail
    ? videos.filter((v) => name && v.title.includes(name))
    : videos;
  root.innerHTML =
    (detail
      ? '<h2>公式映像・ボイス</h2><a href="media.html">映像室を開く ↗</a>'
      : '<div class="fields"><label>タイトル・キャラ名<input type="search" id="mq"></label><label>種類<select id="mt">' +
        option("", "すべて") +
        [...new Set(videos.map((v) => v.type))]
          .map((v) => option(v, v))
          .join("") +
        "</select></label></div>") +
    '<p>「プレイヤーを開く」でYouTubeに接続します。再生不可の場合は公式リンクからご覧ください。</p><div id="player"></div><div class="videos"></div>';
  const link = (v) =>
    '<a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' +
    v.id +
    '">公式で見る ↗</a>';
  function render() {
    $("player").replaceChildren();
    const rows = list.filter(
      (v) =>
        detail ||
        ((!$("mt").value || v.type === $("mt").value) &&
          v.title.includes($("mq").value.trim())),
    );
    root.querySelector(".videos").innerHTML =
      rows
        .map(
          (v) =>
            '<div class="vcard"><small>▷　' +
            v.type +
            "</small><b>" +
            esc(v.title) +
            '</b><div class="watch"><button data-video="' +
            v.id +
            '">プレイヤーを開く</button>' +
            link(v) +
            "</div></div>",
        )
        .join("") || "<small>該当映像は未収録です。</small>";
  }
  if (!detail) {
    $("loading").hidden = true;
    $("mq").oninput = $("mt").onchange = render;
  }
  root.onclick = (e) => {
    const v = list.find((v) => v.id === e.target.dataset.video);
    if (!v) return;
    $("player").innerHTML =
      '<div class="watch"><strong>' +
      esc(v.title) +
      "</strong>" +
      link(v) +
      '<button id="end-video">閉じる</button></div><iframe title="' +
      esc(v.title) +
      '" src="https://www.youtube-nocookie.com/embed/' +
      v.id +
      '?playsinline=1" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    $("end-video").onclick = () => $("player").replaceChildren();
    $("player").scrollIntoView({ block: "nearest" });
  };
  render();
}
init().catch(() => {
  if ($("media")) $("media").textContent = "映像の一覧を取得できませんでした。";
});
