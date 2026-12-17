// Catalogue effects: validated, explicit data. No execution of descriptive text.
const stats=new Set(["hpPct","atkPct","defPct","hpFlat","atkFlat","defFlat","cr","cd","em","er","dmg","elemental","通常","重撃","落下","スキル","爆発","物理",..."炎水雷氷風岩草","reactionBonus","flat","shred"]);
const flags=new Set(["weaponOn","weaponSecond","artifactOn","setExtra","offField","shield","nightsoul"]);
const stacks=new Set(["stacks","extraStacks","artifactStacks"]);
export function validEffect(r){
 return !!r&&stats.has(r.stat)&&["early","late",undefined].includes(r.phase)&& (r.phase!=="late"||["cr","cd"].includes(r.stat))&&
 (typeof r.value==="number"&&Number.isFinite(r.value)||Array.isArray(r.value)&&r.value.length===5&&r.value.every(Number.isFinite))&&
 (!r.flag||flags.has(r.flag))&&(!r.stack||stacks.has(r.stack)&&Number.isInteger(r.max)&&r.max>0&&r.max<=20)&&
 (!r.element||[..."炎水雷氷風岩草","物理"].includes(r.element))&&
 (!r.kind||["通常","重撃","落下","スキル","爆発","反応"].includes(r.kind))&&
 (!r.reaction||["星","月","星電導","星拡散","月感電","月開花","月結晶","蒸発","溶解","超激化","草激化"].includes(r.reaction));
}
export function catalogueEffects(rules,context,apply,phase="early"){
 if(!Array.isArray(rules))return;
 const {b,type,kind,reaction}=context;
 for(const r of rules){
  if(!validEffect(r)||(r.phase||"early")!==phase)continue;
  if(r.flag&&!b[r.flag]||r.element&&r.element!==type||r.kind&&r.kind!==kind)continue;
  if(r.reaction&&!(r.reaction==="星"||r.reaction==="月"?reaction?.startsWith(r.reaction):reaction===r.reaction))continue;
  let value=Array.isArray(r.value)?r.value[Math.max(0,Math.min(4,(b.refine||1)-1))]:r.value;
  if(r.stack)value*=Math.max(0,Math.min(r.max,b[r.stack]||0));
  if(value)apply(r.stat,value);
 }
}
export function catalogueControls(rules,labels={}){
 const result=[];
 for(const r of rules||[]){
  if(!validEffect(r))continue;
  if(r.flag&&!result.some(v=>v.key===r.flag))result.push({key:r.flag,label:labels[r.flag]||({weaponOn:"武器効果が発動中",weaponSecond:"追加武器効果が発動中",artifactOn:"4セット効果が発動中",setExtra:"追加セット効果が発動中",offField:"待機中",shield:"シールドあり",nightsoul:"夜魂状態"})[r.flag]});
  if(r.stack&&!result.some(v=>v.key===r.stack))result.push({key:r.stack,label:labels[r.stack]||"効果の重数",max:r.max});
 }
 return result;
}
