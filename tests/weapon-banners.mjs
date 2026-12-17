import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const get=k=>JSON.parse(readFileSync(new URL("../data/"+k+".json",import.meta.url),"utf8"));
const h=get("gacha-history"),w=new Map(get("weapons").items.map(x=>[String(x.id),x]));
assert(h.weaponPhases.length>=109);
assert.equal(new Set(h.weaponPhases.map(p=>p.id)).size,h.weaponPhases.length);
for(const p of h.weaponPhases){assert(p.start<=p.end);assert(p.banners[0].url.startsWith("https://"));assert(p.five.length>=2);assert(p.five.every(id=>w.get(id)?.rarity===5));assert(p.four.every(id=>w.get(id)?.rarity===4));}
assert(h.weaponPhases.some(p=>p.start==="2021-02-23"&&p.end==="2021-03-16"));
assert(h.weaponPhases.some(p=>p.start==="2026-12-16"&&p.five.includes("15517")&&p.five.includes("12517")));
console.log("weapon banner archive validated:",h.weaponPhases.length);
