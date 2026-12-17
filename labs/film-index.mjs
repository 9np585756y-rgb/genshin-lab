// Character IDs are explicit. Titles may name guests, voice actors or narrators.
export const channel = "https://www.youtube.com/@Genshin_JP";
export const dedicated = (video) => video.type === "キャラPV" && !video.short;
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
  function search({ id = "", query = "", type = "" } = {}) {
    const pool = id ? people.get(id) || [] : videos;
    const q = normalize(query);
    const exact = findCharacters(query);
    return pool.filter((v) => {
      if (
        type === "キャラPV"
          ? !dedicated(v)
          : type === "ショート"
            ? !v.short
            : type && v.type !== type
      )
        return false;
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
