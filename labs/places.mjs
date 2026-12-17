export function catalogue(world, profiles, characters, weapons) {
  const atlas = [],
    uses = new Map(),
    required = new Map(),
    names = new Map(),
    materials = new Map();
  function entry(type, name, region, ids = [], sources = []) {
    const row = { type, name, region, ids, sources, key: atlas.length };
    atlas.push(row);
    return row;
  }
  for (const [id, [name, kind, s]] of Object.entries(world.materials)) {
    const local = kind?.includes("特産");
    materials.set(
      +id,
      entry(
        local ? "特産品" : "育成素材",
        name,
        local ? kind.split("地域")[0] : "",
        [+id],
        s,
      ),
    );
  }
  for (const [name, d] of Object.entries(world.domains))
    entry("秘境", name, d.region, d.ids);
  for (const x of world.bosses)
    entry(x.weekly ? "週ボス" : "フィールドボス", x.name, "", x.ids);
  const byId = new Map(Object.values(profiles).map((p) => [String(p.id), p]));
  function register(x, char) {
    const key = String(x.id),
      p = char ? byId.get(key) : x;
    names.set(key, { ...x, char, profile: p });
    const ascend = [
      ...new Set(
        Object.values(p?.costs || {})
          .flat()
          .map((m) => m.id)
          .filter((id) => id !== 202),
      ),
    ];
    const traveler = ["10000005", "10000007"].includes(key);
    const talent = traveler
      ? [
          ...new Set(
            Object.entries(world.talents)
              .filter(([k]) => k.startsWith("traveler"))
              .flatMap(([, v]) => v),
          ),
        ]
      : world.talents[key] || [];
    required.set(key, { ascend, talent, traveler });
    for (const id of [...ascend, ...talent]) {
      if (!uses.has(id)) uses.set(id, new Set());
      uses.get(id).add(key);
    }
  }
  characters.forEach((x) => register(x, true));
  weapons.forEach((x) => register(x, false));
  return {
    atlas,
    materials,
    required,
    names,
    related: (r) =>
      [...new Set(r.ids.flatMap((i) => [...(uses.get(i) || [])]))].map((k) =>
        names.get(k),
      ),
  };
}
