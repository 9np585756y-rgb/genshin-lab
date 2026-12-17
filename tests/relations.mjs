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

const npcs=get("npcs").characters,detail=get("relation-details").edges,combined=network(get("characters").characters,get("ja-characters"),rows,npcs,detail);assert.equal(combined.size,176);assert.equal(detail.length,75);for(const e of detail){assert(combined.has(e.from)&&combined.has(e.to)&&colors[e.type]&&e.label.length<=12&&e.sourceUrl.startsWith("https://"));assert(edges(combined.get(e.from),e.type,true).some(x=>x.id===e.to&&x.label===e.label));if(e.spoiler)assert(!edges(combined.get(e.from),e.type,false).some(x=>x.id===e.to&&x.label===e.label));}assert(edges(combined.get("npc-alice"),"家族").some(e=>e.id==="10000029"&&e.label==="母娘"));assert(edges(combined.get("10000029"),"家族").some(e=>e.id==="npc-alice"));assert(edges(combined.get("npc-vedrfolnir"),"家族",true).some(e=>e.id==="npc-dainsleif"));assert(!edges(combined.get("npc-vedrfolnir"),"家族").length);console.log("PASS combined NPC network",combined.size,detail.length);

const roleRows=get("character-roles").roles;assert.equal(roleRows.length,33);for(const v of roleRows){assert(combined.has(v.id));assert(v.role&&v.sourceUrl.startsWith("https://"));}assert(roleRows.some(v=>v.id==="10000003"&&v.role.includes("代理団長")));assert(edges(combined.get("10000003"),"家族").some(e=>e.id==="10000014"&&e.label==="実の姉妹"));console.log("PASS researched roles",roleRows.length);
