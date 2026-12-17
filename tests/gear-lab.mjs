import assert from "node:assert/strict";
import {artifactScore,scoreWeights,recommendGear,recommendTeam,sumPieces} from "../party/gear-lab.mjs";
const profile={role:"水 · HP型",weapons:[[11],[12]],artifacts:[[21]],main:["HP%","水元素ダメージ","会心率 / 会心ダメージ"],sub:"HP%、会心系、必要な元素チャージ効率"};
const db={builds:{1:{builds:[{...profile,role:"風 · 熟知"},profile]}},weapons:[{id:11,type:"弓",rarity:5},{id:12,type:"弓",rarity:4}],weaponStats:{items:{11:{promotion:[{maxlevel:90}]},12:{promotion:[{maxlevel:90}]}}},sets:[{id:21,rarities:[4,5]}]};
const x={id:1,key:"a",trav:true,e:"水",weapon:"弓"};
const a=recommendGear(db,x,{mode:"four"});
assert.equal(a.build.weapon,12);assert.equal(a.build.setA,21);assert.equal(a.build.setB,21);assert.equal(a.build.sands,"hpPct");assert.equal(a.build.cup,"水");
assert.equal(recommendGear(db,x,{part:"weapon",current:{cr:10}}).build.cr,10);
assert.equal(recommendTeam(db,[{...x,lock:true}]).length,0);
assert.equal(recommendTeam(db,[{...x,build:a.build}]).length,0);
assert.equal(artifactScore({cr:10,cd:20},scoreWeights(profile)).cv,40);
assert.equal(scoreWeights(profile).hpPct,1);assert.equal(scoreWeights(profile).atkPct,0);
assert.equal(sumPieces([{cr:3.9},{cr:2.7}]).cr,6.6);
assert.equal(artifactScore({cr:10,cd:20},scoreWeights(profile,"crit")).score,40);
assert.equal(artifactScore({cr:10.5,cd:21,defPct:7.3,er:6.5,atkPct:11.7},scoreWeights(profile,"def")).score,49.3);
assert.equal(artifactScore({em:40,er:10,cr:10},scoreWeights(profile,"em")).score,10);
assert.equal(artifactScore({hpPct:10,atkPct:20,defPct:30,er:5,hpFlat:1000},scoreWeights(profile,"hp")).score,10);
for(const mode of ["auto","atk","hp","def","em","crit"]){
  assert.equal(scoreWeights(profile,mode).er,0);
  assert.equal(artifactScore({er:25},scoreWeights(profile,mode)).score,0);
}
assert.equal(artifactScore({er:25},scoreWeights(profile,"er")).score,25);
console.log("gear lab checks passed");
