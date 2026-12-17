export const colors = {
  家族: "#f6aabf",
  友人: "#88e6cd",
  仲間: "#9fc6ff",
  師弟: "#f9d18c",
  主従: "#cfadff",
  所属組織: "#6ad5ed",
  敵対: "#ff836b",
  協力: "#b2d88a",
  その他: "#bbbfcc",
};
export function network(chars, profiles, rows) {
  const info = new Map(Object.values(profiles).map((x) => [String(x.id), x]));
  const nodes = new Map(
    chars.map((x) => [
      x.id,
      {
        ...x,
        org: info.get(x.id)?.affiliation || "",
        region: info.get(x.id)?.region || "",
        edges: [],
      },
    ]),
  );
  function connect(a, b, type, text, source, spoiler = false) {
    for (const [left, right] of [
      [a, b],
      [b, a],
    ])
      left.edges.push({ id: right.id, type, text, source, spoiler });
  }
  for (const [from, to, type, text, title, sp] of rows) {
    const a = nodes.get(from),
      b = nodes.get(to);
    if (a && b)
      connect(
        a,
        b,
        type,
        text,
        "ゲーム内ボイス・" + a.name + "「" + title + "」",
        !!sp,
      );
  }
  for (const a of nodes.values())
    if (a.org)
      for (const b of nodes.values())
        if (a.id < b.id && a.org === b.org)
          connect(
            a,
            b,
            "所属組織",
            "共通の所属表記　" + a.org,
            "ゲーム内プロフィール・所属",
          );
  return nodes;
}
export const edges = (x, type = "", spoiler = false) =>
  x.edges.filter((e) => (spoiler || !e.spoiler) && (!type || e.type === type));
