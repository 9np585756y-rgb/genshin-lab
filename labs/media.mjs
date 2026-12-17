import { $, get, esc, option, image, images } from "./common.mjs";
import { makeIndex, types, dedicated, trailer, episode, officialPV, categories, matchesType, versionMatches, versionSeries, channel } from "./film-index.mjs?v=48";
const watch = (v) =>
  '<a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' +
  esc(v.id) +
  '">YouTubeで見る ↗</a>';
const library = (c) => "media.html?character=" + encodeURIComponent(c.id);
const detail = (c) =>
  "character.html?id=" + encodeURIComponent(c.id) + "#media";
const tag = (v) => (v.short ? "ショート" : v.format || v.type);
const rank = (v) => v.short ? 100 : trailer(v) ? 0 : episode(v) ? 1 : officialPV(v) ? 2 : 3 + types.indexOf(v.type);
async function init() {
  const root = $("media");
  if (!root) return;
  const [videos, { characters }, history] = await Promise.all([
    get("official-media"),
    get("characters"),
    get("gacha-history").catch(()=>({debut:{}})),
  ]);
  const debut = history.debut || {};
  const index = makeIndex(videos, characters, debut);
  const isDetail = location.pathname.endsWith("character.html");
  const q = new URLSearchParams(location.search);
  const versionVideos = videos.filter(v=>v.type==="バージョンPV" && !v.short && v.version);
  const series = [...new Set(versionVideos.map(v=>versionSeries(v.version)))].filter(Boolean).sort((a,b)=>Number(b.split(".")[0])-Number(a.split(".")[0]));
  const allVersions = [...new Set([...versionVideos.map(v=>v.version),...Object.values(debut).map(v=>v.version).filter(Boolean)])].sort((a,b)=>Number(b)-Number(a));
  const seriesLabel = s=>{const a=allVersions.filter(v=>versionMatches(v,s));return "Ver."+s+"（"+a.at(-1)+"〜"+a[0]+"）";};
  const person = index.byId.get(q.get(isDetail ? "id" : "character"));
  if (isDetail && !person) {
    root.textContent = "キャラクターを選んでください。";
    return;
  }
  const pvCount = videos.filter(trailer).length;
  const choices = [...characters].sort((a, b) =>
    a.name.localeCompare(b.name, "ja"),
  );
  const missing = choices.filter(
    (c) => !index.people.get(c.id).some(v=>trailer(v)||episode(v)),
  );
  root.innerHTML =
    (isDetail
      ? '<div class="film-line"><h2>公式映像・ボイス</h2><a href="' +
        library(person) +
        '">映像室で見る ↗</a></div>'
      : '<section class="reel"><div><small>CHARACTER FILMS</small><h2>キャラトレーラー <strong>' +
        pvCount +
        "</strong> 本</h2><p>旧・実戦紹介を統合。エピソードと合わせて " +
        index.featured.length +
        " 人分。全体公式PV " + videos.filter(v=>matchesType(v,"公式PV")).length +
        ' 本。</p></div><a href="' +
        channel +
        '" target="_blank" rel="noopener">原神公式チャンネル ↗</a></section>' +
        '<div class="fields film-fields"><label>キャラを選択<select id="mc">' +
        option("", "全キャラ（" + characters.length + "人）") +
        choices.map((c) => option(c.id, c.name)).join("") +
        "</select></label>" +
        '<label>レアリティ<select id="mr">'+option("","すべて")+option("5","★5")+option("4","★4")+'</select></label>' +
        '<label>名前・タイトル検索<input type="search" placeholder="例　フリーナ、劇中人" id="mq"></label><label>映像の種類<select id="mt">' +
        option("", "すべて") +
        categories.filter(k=>videos.some(v=>matchesType(v,k)))
          .map((k) => option(k, k))
          .join("") +
        "</select></label>" + '<label id="series-field">シリーズ<select id="ms">'+option("","全シリーズ")+series.map(s=>option(s,seriesLabel(s))).join("")+option("unknown","実装時期未確認")+'</select></label><label id="version-field"><span id="version-label">実装バージョン</span><select id="mv">'+option("","全バージョン")+'</select></label></div><p id="version-note" class="film-note"></p>' +
        '<div class="film-line"><div id="film-tabs">' +
        ["", "キャラトレーラー", "エピソード", "公式PV", "チュートリアル"]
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
    '<div id="film-status" aria-live="polite"></div><dialog id="player" aria-label="動画プレイヤー"></dialog><div class="videos"></div><button id="film-more" hidden>続きを表示</button>' +
    '<p class="film-note">再生を選ぶとYouTubeに接続します。再生できない場合は「YouTubeで見る」からご覧ください。歴代PVは公開リンク一覧と照合し、投稿元を再確認できていないものは明示しています。</p>' +
    (isDetail
      ? ""
      : '<details class="panel"><summary>トレーラー・エピソードが未確認のキャラ（' +
        missing.length +
        '人）</summary><p>旧実戦紹介を含めたトレーラーとエピソードの本編が対象です。衣装PV・記念映像は別分類です。</p><div class="missing-films">' +
        missing
          .map((c) => '<a href="' + library(c) + '">' + esc(c.name) + "</a>")
          .join("") +
        "</div></details>");
  const grid = root.querySelector(".videos"),
    player = $("player");
  let rows = [], position = 0, opener = null, savedScroll = null;
  function closePlayer(){if(player.open) player.close();player.replaceChildren();if(opener?.isConnected) opener.focus({preventScroll:true});if(savedScroll!==null) window.scrollTo({top:savedScroll,behavior:"instant"});opener=null;savedScroll=null;}
  player.addEventListener("cancel",e=>{e.preventDefault();closePlayer();});
  player.addEventListener("click",e=>{if(e.target===player){const b=player.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePlayer();}});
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
            esc(tag(v)) + (v.version ? " · Ver."+esc(v.version) : c && debut[c.id]?.version ? " · 実装 Ver."+esc(debut[c.id].version) : c ? " · 実装時期未確認" : "") + (v.characters?.length ? " · "+esc([...new Set(v.characters.map(k=>index.byId.get(k)?.rarity).filter(Boolean))].sort((a,b)=>b-a).map(n=>"★"+n).join(" / ")) : "") +
            "</small><b>" +
            esc(v.title) +
            '</b>' +
            (v.originalTitle ? '<small>公開時：' + esc(v.originalTitle) + '</small>' : '') +
            (v.verification && v.verification.includes('未再確認') ? '<small class="film-verify">'+esc(v.verification)+'</small>' : '') +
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
    closePlayer();
    const id = isDetail ? person.id : $("mc").value,
      query = isDetail ? "" : $("mq").value.trim(),
      type = isDetail ? "" : $("mt").value, rarity = isDetail ? "" : $("mr").value, exactVersion = isDetail ? "" : $("mv").value, version = exactVersion || (isDetail ? "" : $("ms").value);
    if (!isDetail) { $("version-label").textContent=type==="公式PV"?"PVバージョン":"バージョン"; $("version-note").textContent=type==="公式PV"?"公式PVのバージョンで絞り込み。":"キャラ映像は初実装バージョン（初回PUからの推定を含む）で絞り込み。すべてでは全体PVも対象。"; }
    const exact = index.findCharacters(query);
    const c = index.byId.get(id) || (exact.length === 1 ? exact[0] : undefined);
    rows = index.search({ id, type, query, rarity, version }).sort((a, b) => rank(a) - rank(b) || (officialPV(a)&&officialPV(b) ? Number(b.version||0)-Number(a.version||0) : 0));
    position = 0;
    root
      .querySelectorAll("[data-genre]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.genre === type));
    if (!isDetail) $("mreset").disabled = !id && !type && !query && !rarity && !version;
    const pv = c && index.people.get(c.id).filter(v=>trailer(v)||episode(v));
    $("film-status").innerHTML =
      (c
        ? (isDetail
            ? ""
            : '<a href="' + detail(c) + '">' + esc(c.name) + "の図鑑 ↗</a>　") +
          (pv.length
            ? "トレーラー・エピソード " + pv.length + "本"
            : "トレーラー・エピソードは未確認です。") +
          "　"
        : "") +
      (rows.length ? "該当 " + rows.length + "本" : "該当映像は未収録です。") +
      (exactVersion && type==="公式PV" ? '　<a class="film-event-link" href="events.html?version='+encodeURIComponent(exactVersion)+'">Ver.'+esc(exactVersion)+'のイベント履歴 ↗</a>' : "") +
      (!rows.length && type
        ? '<button data-genre="">種類をすべてに戻す</button>'
        : "");
    grid.replaceChildren();
    more();
  }
  function refreshVersions() { const old=$("mv").value,s=$("ms").value, pv=$("mt").value==="公式PV"; const vs=(pv?versionVideos.map(v=>v.version).sort((a,b)=>Number(b)-Number(a)):allVersions).filter(v=>versionMatches(v,s)); $("mv").innerHTML=option("","全バージョン")+vs.map(v=>option(v,"Ver."+v+(pv?" "+(versionVideos.find(x=>x.version===v)?.versionTitle||""):""))).join(""); $("mv").value=vs.includes(old)?old:""; }
  function refreshChoices() {
      const selected = $("mc").value, rarity = $("mr").value;
      const version=$("mv").value||$("ms").value;
      const list = choices.filter(c=>(!rarity || String(c.rarity)===rarity) && ($("mt").value==="公式PV" || versionMatches(debut[c.id]?.version,version)));
      $("mc").innerHTML = option("","全キャラ（"+list.length+"人）")+list.map(c=>option(c.id,c.name)).join("");
      $("mc").value = list.some(c=>c.id===selected)?selected:"";
    }
  if (!isDetail) {
    $("loading").hidden = true;
    $("mc").value = person?.id || "";
    refreshVersions();
    if (q.get("version") && versionVideos.some(v=>v.version===q.get("version"))) { $("mt").value="公式PV"; refreshVersions(); $("mv").value=q.get("version"); $("mc").value=""; }
    $("ms").onchange=()=>{$("mv").value="";refreshVersions();refreshChoices();render();};
    $("mv").onchange = ()=>{refreshChoices();render();};
    $("mc").onchange = () => {
      $("mq").value = "";
      $("mt").value = "";
      $("ms").value=$("mv").value=""; refreshVersions(); refreshChoices();
      render();
    };
    $("mr").onchange = () => { refreshChoices(); render(); };
    $("mq").oninput = render;
    $("mt").onchange = () => { if ($("mt").value === "公式PV") { $("mr").value = $("mc").value = $("mq").value = ""; } refreshVersions(); refreshChoices(); render(); };
    $("mreset").onclick = () => {
      $("mc").value = $("mt").value = $("mq").value = $("mr").value = $("mv").value = $("ms").value = "";
      refreshVersions(); refreshChoices();
      render();
    };
  }
  $("film-more").onclick = more;
  root.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-genre")) {
      $("mt").value = button.dataset.genre;
      if (button.dataset.genre === "公式PV") { $("mr").value = $("mc").value = $("mq").value = ""; }
      refreshVersions(); refreshChoices(); render();
      return;
    }
    const v = rows.find((v) => v.id === button.dataset.video);
    if (!v) return;
    opener=button; savedScroll=window.scrollY;
    player.innerHTML =
      '<div class="watch"><strong>' +
      esc(v.title) +
      "</strong>" +
      watch(v) +
      '<button id="end-video" autofocus>閉じる ×</button></div><iframe title="' +
      esc(v.title) +
      '" src="https://www.youtube-nocookie.com/embed/' +
      esc(v.id) +
      '?playsinline=1" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    $("end-video").onclick = closePlayer;
    player.showModal();
    $("end-video").focus({preventScroll:true});
    window.scrollTo({top:savedScroll,behavior:"instant"});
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
