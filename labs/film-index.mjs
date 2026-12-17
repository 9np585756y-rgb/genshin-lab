// Character IDs are explicit. Titles may name guests, voice actors or narrators.
export const channel = "https://www.youtube.com/@Genshin_JP";
export const dedicated = (video) => video.type === "キャラPV" && !video.short;
export const trailer = (v) => !v.short && (v.type === "実戦紹介" || (dedicated(v) && v.format === "トレーラー"));
export const episode = (v) => dedicated(v) && v.format === "エピソード";
export const officialPV = (v) => v.type === "バージョンPV" || (v.type === "ストーリー" && v.title.includes("公式PV"));
export const categories = ["キャラトレーラー","エピソード","公式PV","チュートリアル","関連PV","キャラアニメ","記念映像","ボイス","ストーリー","ショート"];
export function matchesType(v,type) {
  if (!type) return true;
  if (type === "キャラトレーラー") return trailer(v);
  if (type === "エピソード") return episode(v);
  if (type === "公式PV") return officialPV(v) && !v.short;
  if (type === "ショート") return !!v.short;
  if (type === "キャラPV") return dedicated(v);
  return v.type === type && !v.short && !(type === "ストーリー" && officialPV(v));
}
export const normalize = (value) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s・]/g, "")
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96));
export const types = [
  "キャラPV",
  "実戦紹介",
  "チュートリアル",
  "関連PV",
  "キャラアニメ",
  "記念映像",
  "ボイス",
  "バージョンPV",
  "ストーリー",
];
export function makeIndex(videos, characters) {
  const byId = new Map(characters.map((c) => [c.id, c]));
  const people = new Map(characters.map((c) => [c.id, []]));
  for (const v of videos)
    for (const id of v.characters || []) people.get(id)?.push(v);
  const full = characters.filter((c) => people.get(c.id).some(dedicated));
  const featured = characters.filter((c) =>
    people.get(c.id).some((v) => dedicated(v) || v.type === "実戦紹介"),
  );
  function findCharacters(query) {
    const q = normalize(query);
    return q ? characters.filter(
      (c) => normalize(c.name) === q || normalize(c.en || "") === q,
    ) : [];
  }
  function search({ id = "", query = "", type = "", rarity = "" } = {}) {
    const pool = id ? people.get(id) || [] : videos;
    const q = normalize(query);
    const exact = findCharacters(query);
    return pool.filter((v) => {
      if (!matchesType(v,type)) return false;
      if (rarity && (id ? String(byId.get(id)?.rarity) !== String(rarity) : !v.characters?.some(k => String(byId.get(k)?.rarity) === String(rarity) && (!exact.length || exact.some(c=>c.id===k))))) return false;
      if (!q) return true;
      if (exact.length) return exact.some((c) => v.characters?.includes(c.id));
      return [
        v.title,
        v.originalTitle || "",
        v.format || "",
        ...(v.characters?.flatMap((k) => [
          byId.get(k)?.name || "",
          byId.get(k)?.en || "",
        ]) || []),
      ].some((t) => normalize(t).includes(q));
    });
  }
  return { people, byId, full, featured, search, findCharacters };
}
