import {defaults, pieces, sanitize} from "./build.mjs?v=0.20";
export const subKeys=["hpFlat","hpPct","atkFlat","atkPct","defFlat","defPct","em","er","cr","cd"];
export const subNames={hpFlat:"HP実数",hpPct:"HP%",atkFlat:"攻撃力実数",atkPct:"攻撃力%",defFlat:"防御力実数",defPct:"防御力%",em:"元素熟知",er:"元素チャージ効率%",cr:"会心率%",cd:"会心ダメージ%"};
// Approximate mean of the four five-star substat roll tiers.
export const rollMean={hpFlat:253.94,hpPct:4.955,atkFlat:16.535,atkPct:4.955,defFlat:19.675,defPct:6.195,em:19.815,er:5.505,cr:3.305,cd:6.605};
const stat={"攻撃力%":"atkPct","HP%":"hpPct","防御力%":"defPct","元素熟知":"em","元素チャージ効率":"er","会心率":"cr","会心ダメージ":"cd","物理ダメージ":"物理",...Object.fromEntries([..."炎水雷氷風岩草"].map(e=>[e+"元素ダメージ",e]))};
export function buildProfiles(db,x){
  return (db.builds?.[x.id]?.builds||[]).filter(v=>!x.trav||v.role.startsWith(x.e));
}
export function recommendGear(db,x,{index=0,mode="rank",used=new Set(),part="all",current=x.build||{}}={}){
  const profile=buildProfiles(db,x)[index];if(!profile)return null;
  const weapons=(profile.weapons||[]).map(([id])=>db.weapons.find(w=>w.id===id&&w.type===x.weapon&&db.weaponStats.items[id]?.promotion?.length)).filter(Boolean).filter(w=>!used.has(w.id));
  const weapon=mode==="four"?weapons.find(w=>w.rarity===4)||weapons.find(w=>w.rarity<4)||weapons[0]:weapons[0];
  const sets=(profile.artifacts||[]).map(([id])=>db.sets.find(s=>s.id===id&&Math.max(0,...(s.rarities||[]))===5)).filter(Boolean);
  const a=sets[0],z=profile.artifactTitle?.includes("2+2")?sets.find(s=>s.id!==a?.id):a;
  const notes=[];
  const patch={};
  if(part!=="artifact"&&weapon)Object.assign(patch,{weapon:weapon.id,wl:db.weaponStats.items[weapon.id].promotion.at(-1).maxlevel,refine:1,stacks:0,weaponOn:false,weaponSecond:false,extraStacks:0,song:0});
  if(part!=="weapon"&&a){
    Object.assign(patch,{setA:a.id,setB:z?.id||0,artifactOn:false,artifactStacks:0,setExtra:false,previousAttack:0,flower:"hpFlat",plume:"atkFlat"});
    for(const [i,k] of ["sands","cup","hat"].entries()){
      const choices=(profile.main?.[i]||"").normalize("NFKC").split("/").map(t=>t.trim().replace(/\(.*\)$/,""));
      patch[k]=choices.map(t=>stat[t]).find(v=>pieces[k].slice(1).includes(v))||"";
      if(choices[0]?.includes("治療効果"))notes.push("治療効果の冠は現行ダメージ計算対象外。対応する代替メインを選択しました。");
      else if(!patch[k])notes.push(pieces[k][0]+"の推奨メインは未対応。");
    }
    if(!z)notes.push("2セット目の候補が不足しています。");
  }
  if(part!=="artifact"&&!weapon)notes.push("使用可能なおすすめ武器がありません。");
  if(part!=="weapon"&&!a)notes.push("★5聖遺物候補がありません。");
  if(!Object.keys(patch).length)return null;
  return {build:sanitize({...defaults,...current,...patch}),patch,profile,notes};
}
export function recommendTeam(db,party,mode="rank"){
  const used=new Set(party.filter(x=>x?.build?.weapon).map(x=>x.build.weapon));
  const out=[];
  for(const x of party){
    if(!x||x.special||x.lock||x.build)continue;
    const r=recommendGear(db,x,{mode,used});
    if(r){if(r.patch.weapon)used.add(r.patch.weapon);out.push([x.key,r.build]);}
  }
  return out;
}
export function scoreWeights(profile,mode="auto",weaponName=""){
  const w=Object.fromEntries(subKeys.map(k=>[k,0]));
  if(mode==="crit")return {...w,cr:1,cd:1};
  if(mode==="atk")return {...w,cr:1,cd:1,atkPct:1};
  if(mode==="hp")return {...w,cr:1,cd:1,hpPct:1};
  if(mode==="def")return {...w,cr:1,cd:1,defPct:1};
  if(mode==="em")return {...w,em:1};
  if(mode==="er")return {...w,er:1};
  const s=profile?.sub||"";
  if(!s)return {...w,cr:1,cd:1};
  if(/会心系/.test(s)){w.cr=1;w.cd=1;}
  if(/会心率/.test(s)&&(!s.includes("西風")||weaponName.includes("西風")||s.includes("会心系")))w.cr=1;
  if(/会心ダメ/.test(s))w.cd=1;
  if(/攻撃力[%％]/.test(s))w.atkPct=1;
  if(/HP[%％]/i.test(s))w.hpPct=1;
  if(/防御力[%％]/.test(s))w.defPct=1;
  if(/熟知/.test(s))w.em=1;
  // ER is scored only in the explicitly selected ER mode.
  return w;
}
// User-selected score coefficients; flat stats are not scored.
export const scoreFactors={hpFlat:0,hpPct:1,atkFlat:0,atkPct:1,defFlat:0,defPct:1,em:0.25,er:1,cr:2,cd:1};
export function artifactScore(values,weights){
  let rolls=0,cv=0,score=0;
  for(const k of subKeys){
    const v=Number(values?.[k]||0);if(!Number.isFinite(v)||v<0)throw Error("サブステータスの数値を確認してください。");
    rolls+=v/rollMean[k]*(weights[k]||0);
    score+=v*scoreFactors[k]*(weights[k]||0);
    if(k==="cr")cv+=2*v;else if(k==="cd")cv+=v;
  }
  return {cv,rolls,score};
}
export function sumPieces(items){
  const sum=Object.fromEntries(subKeys.map(k=>[k,0]));
  for(const item of items)for(const k of subKeys){const v=Number(item[k]||0);if(!Number.isFinite(v)||v<0)throw Error("数値を確認してください。");sum[k]+=v;}
  return Object.fromEntries(subKeys.map(k=>[k,Math.round(sum[k]*100)/100]));
}
