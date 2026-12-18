// A four-star appears on all character banners in its shared phase.
export function appearances(gacha, id) {
  return [...gacha.phases, ...gacha.chronicled]
    .filter((v) => v.five?.includes(id) || v.four?.includes(id))
    .map((v) => ({
      ...v,
      banners: (v.banners || []).filter(
        (b) => !b.character || b.character === id || v.four?.includes(id),
      ),
    }))
    .sort((a, b) => b.start.localeCompare(a.start));
}

export function gallery(x, art, history, extra = {}) {
  const items = [];
  function add(section, url, label) {
    if (url?.startsWith("https://")) items.push({ section, url, label });
  }
  add("hero", art.splash, "立ち絵");
  add("gallery", art.card, "キャラカード");
  add("gallery", art.namecard, art.namecardTitle || "名刺");
  add("portrait", extra.portrait, "紹介イラスト");
  const seen = new Map();
  for (const { date, post, url } of extra.birthdays || []) {
    const year = date.slice(0, 4);
    const index = (seen.get(year) || 0) + 1;
    seen.set(year, index);
    items.push({
      section: "birthdays",
      year,
      post,
      url,
      label: year + "年の誕生日 · " + index,
    });
  }
  for (const c of art.costumes || []) {
    const title = c.name || "衣装 " + c.id;
    add("outfits", c.art, title);
    add("icons", c.icon, title + "・顔");
    add("icons", c.side, title + "・横顔");
  }
  add("icons", x.icon, "顔アイコン");
  add("icons", art.side, "横顔");
  add("icons", art.namecardIcon, "名刺アイコン");
  const skills = (v, prefix) => {
    v.talents?.forEach((t) => add("skills", t.url, prefix + t.label));
    v.constellations?.forEach((url, i) =>
      add("skills", url, prefix + "命ノ星座 " + (i + 1)),
    );
  };
  if (!art.variants?.length) skills(art, "");
  for (const v of art.variants || []) {
    add("icons", v.icon, "別アイコン");
    add("gallery", v.art, "別イラスト");
    skills(v, v.element + "・");
  }
  for (const phase of history)
    for (const b of phase.banners)
      add(phase.id, b.url, `Ver.${phase.version} · ${b.title || "祈願バナー"}`);
  return items;
}
