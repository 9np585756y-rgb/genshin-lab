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
