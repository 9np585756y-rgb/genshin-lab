(() => {
  // Release-specific page URLs keep cached HTML from loading an old module.
  const revision = new URL(document.currentScript.src).searchParams.get("v");
  function page(url) {
    const link = new URL(url, location.href);
    if (revision) link.searchParams.set("v", revision);
    return link.href;
  }
  const labs = [
    ["archive.html", "CHARACTER ARCHIVE", "3Dモデル・誕生日絵・衣装・祈願", "✦"],
    ["org-chart.html", "国・組織相関図", "所属ごとに人物を配置", "◎"],
    ["voice-index.html", "全キャラボイス索引", "台詞の資料・言及", "♪"],
    ["voices.html", "VOICE LAB", "フリーナのボイス資料", "♪"],
    ["npcs.html", "NPC図鑑", "未プレイアブル人物", "✦"],
    ["wish.html", "GACHA LAB", "祈願を試す", "✧"],
    ["party.html", "PARTY LAB", "編成と育成", "◇"],
    ["collection.html", "COLLECTION LAB", "手持ちと育成", "◇"],
    ["relation.html", "RELATION LAB", "人物相関図", "◎"],
    ["world.html", "WORLD LAB", "地域と素材の逆引き", "◈"],
    ["media.html", "映像室", "公式PV・ボイス", "▷"],
  ];
  const pages = [
    [
      "図鑑",
      [
        ["index.html", "キャラクター性能"],
        ["archive.html", "鑑賞用キャラ図鑑"],
        ["voice-index.html", "全キャラボイス索引"],
        ["npcs.html", "未プレイアブルキャラ"],
        ["equipment.html?kind=weapons", "武器"],
        ["equipment.html?kind=artifacts", "聖遺物"],
      ],
    ],
    [
      "研究室",
      [
        ["wish.html", "GACHA LAB"],
        ["party.html", "PARTY LAB"],
        ["teams.html", "おすすめ編成"],
      ],
    ],
    [
      "世界探索",
      [
        ["world.html", "WORLD LAB"],
        ["org-chart.html", "国・組織相関図"],
        ["relation.html", "人物中心相関図"],
        ["media.html", "公式映像室"],
        ["voices.html", "VOICE LAB"],
      ],
    ],
    [
      "履歴",
      [
        ["gacha.html", "祈願履歴"],
        ["events.html", "イベント履歴"],
        ["reruns.html", "復刻統計"],
      ],
    ],
    [
      "マイデータ",
      [
        ["collection.html", "COLLECTION LAB"],
        ["wish.html#bag", "仮想コレクション"],
        ["party.html?tab=library", "保存編成"],
        ["audit.html", "全キャラ確認"],
        ["image-test.html", "画像検証室"],
      ],
    ],
  ];
  const head = document.querySelector("header"),
    old = head?.querySelector("nav:not(.jump)");
  if (!head) return;
  const brand = head.querySelector("a.brand");
  if (brand) brand.href = page("./");
  const nav = document.createElement("div");
  nav.id = "lab-menu";
  nav.setAttribute("role", "navigation");
  nav.setAttribute("aria-label", "GENSHIN LAB");
  nav.innerHTML = pages
    .map(
      ([label, links]) =>
        "<details><summary>" +
        label +
        "</summary><div>" +
        links
          .map(([url, name]) => '<a href="' + page(url) + '">' + name + "</a>")
          .join("") +
        "</div></details>",
    )
    .join("");
  if (old) old.replaceWith(nav);
  else head.append(nav);
  const close = (except) =>
    nav.querySelectorAll("details[open]").forEach((x) => {
      if (x !== except) x.open = false;
    });
  document.addEventListener("click", (e) =>
    close(e.target.closest("summary")?.parentElement),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  if (/\/$|\/index\.html$/.test(location.pathname)) {
    const home = document.createElement("div");
    home.id = "lab-entrance";
    home.innerHTML = labs
      .map(
        ([url, name, desc, sign]) =>
          '<a href="' +
          page(url) +
          '"><span>' +
          sign +
          "</span><strong>" +
          name +
          "</strong><small>" +
          desc +
          "</small></a>",
      )
      .join("");
    document.querySelector("main")?.prepend(home);
  }
})();
