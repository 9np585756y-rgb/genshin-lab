export const normalize=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[\s・「」]/g,"");
export function filterNPCs(rows,{q="",region="",category="",org="",sort="featured"}={}){
 const key=normalize(q);const result=rows.filter(x=>(!region||x.region===region)&&(!category||x.category===category)&&(!org||x.org===org)&&(!key||[x.name,x.en,x.title,x.region,x.category,x.org,...x.aliases].some(v=>normalize(v).includes(key))));
 if(sort==="name")result.sort((a,b)=>a.name.localeCompare(b.name,"ja"));if(sort==="region")result.sort((a,b)=>a.region.localeCompare(b.region,"ja")||a.name.localeCompare(b.name,"ja"));return result;
}
export const npcHref=id=>"npcs.html?id="+encodeURIComponent(id);
