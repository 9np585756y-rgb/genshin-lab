import assert from "node:assert/strict";
import fs from "node:fs";
import { network, edges, colors } from "../labs/links.mjs";
const get = (k) => JSON.parse(fs.readFileSync("data/" + k + ".json"));
const rows = get("relations"),
  nodes = network(get("characters").characters, get("ja-characters"), rows);
for (const [a, b, t, description, title, sp] of rows) {
  assert(
    nodes.has(a) &&
      nodes.has(b) &&
      a !== b &&
      colors[t] &&
      description &&
      title,
  );
  for (const [u, v] of [
    [a, b],
    [b, a],
  ]) {
    assert(edges(nodes.get(u), t, true).some((e) => e.id === v));
    if (sp) assert(!edges(nodes.get(u), t).some((e) => e.id === v));
  }
}
assert(edges(nodes.get("10000002"), "家族").length);
console.log("PASS relationship sources", rows.length);

const npcs = get("npcs").characters,
  detail = get("relation-details").edges,
  combined = network(
    get("characters").characters,
    get("ja-characters"),
    rows,
    npcs,
    detail,
  );
assert.equal(combined.size, 176);
assert.equal(detail.length, 189);
for (const e of detail) {
  assert(
    combined.has(e.from) &&
      combined.has(e.to) &&
      colors[e.type] &&
      e.label.length <= 12 &&
      e.sourceUrl.startsWith("https://"),
  );
  assert(
    edges(combined.get(e.from), e.type, true).some(
      (x) => x.id === e.to && x.label === e.label,
    ),
  );
  if (e.spoiler)
    assert(
      !edges(combined.get(e.from), e.type, false).some(
        (x) => x.id === e.to && x.label === e.label,
      ),
    );
}
assert(
  edges(combined.get("npc-alice"), "家族").some(
    (e) => e.id === "10000029" && e.label === "母娘",
  ),
);
assert(
  edges(combined.get("10000029"), "家族").some((e) => e.id === "npc-alice"),
);
assert(
  edges(combined.get("npc-vedrfolnir"), "家族", true).some(
    (e) => e.id === "npc-dainsleif",
  ),
);
assert(!edges(combined.get("npc-vedrfolnir"), "家族").length);
console.log("PASS combined NPC network", combined.size, detail.length);

const roleRows = get("character-roles").roles;
assert.equal(roleRows.length, combined.size);
for (const v of roleRows) {
  assert(combined.has(v.id));
  assert(v.role && v.sourceUrl.startsWith("https://"));
}
assert(
  roleRows.some((v) => v.id === "10000003" && v.role.includes("代理団長")),
);
assert(
  edges(combined.get("10000003"), "家族").some(
    (e) => e.id === "10000014" && e.label === "実の姉妹",
  ),
);
console.log("PASS researched roles", roleRows.length);

const ids = new Set(combined.keys());
assert.deepEqual(new Set(roleRows.map((r) => r.id)), ids);
assert.deepEqual(new Set(detail.flatMap((e) => [e.from, e.to])), ids);
assert.equal(
  new Set(
    detail.map((e) => [...[e.from, e.to].sort(), e.type, e.label].join("|")),
  ).size,
  detail.length,
);
for (const row of roleRows)
  assert(
    [0, 1, 2].includes(row.rank) &&
      new URL(row.sourceUrl).protocol === "https:",
  );
for (const e of detail) {
  assert.equal(typeof e.spoiler, "boolean");
  assert(
    e.text &&
      e.source &&
      e.from !== e.to &&
      e.label !== "同一所属" &&
      new URL(e.sourceUrl).protocol === "https:",
  );
}
assert(
  edges(combined.get("10000021"), "友人").some((e) => e.id === "10000051"),
);
assert(!edges(combined.get("10000084")).some((e) => e.label === "義兄弟"));
assert(
  edges(combined.get("10000084"), "家族", true).some(
    (e) => e.label === "義兄弟",
  ),
);
assert(
  !edges(combined.get("10000089")).some(
    (e) => e.id === "npc-focalors" && e.label === "神格と人性",
  ),
);
assert(
  edges(combined.get("10000089"), "", true).some(
    (e) => e.label === "神格と人性",
  ),
);
assert(
  edges(combined.get("10000020"), "師弟").some((e) => e.id === "10000006"),
);
assert(
  edges(combined.get("10000077"), "友人").some((e) => e.id === "10000035"),
);
assert(!detail.some((e) => e.type === "友人" && /言及|同一所属/.test(e.label)));
console.log(
  "PASS relationship coverage, uniqueness and disclosure",
  ids.size,
  detail.length,
);
