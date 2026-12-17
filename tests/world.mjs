import fs from "node:fs";
import assert from "node:assert/strict";
import { catalogue } from "../labs/places.mjs";
const get = (k) => JSON.parse(fs.readFileSync("data/" + k + ".json"));
const { atlas, materials, related, required } = catalogue(
  get("world"),
  get("ja-characters"),
  get("characters").characters,
  get("weapons").items,
);
for (const x of atlas)
  for (const id of x.ids) assert(materials.has(id), x.name + id);
for (const key of ["緋櫻毬", "菫色ノ庭", "恒常からくり陣形", "若陀龍王"])
  assert(
    related(atlas.find((x) => x.name === key)).some(
      (x) => x.name === "神里綾華",
    ),
    key,
  );
assert(
  related(atlas.find((x) => x.name === "深潮の余韻")).some(
    (x) => x.name === "赦罪",
  ),
);
console.log(
  "PASS",
  atlas.length,
  "entries",
  required.size,
  "characters and weapons",
);
