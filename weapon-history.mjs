const day=86400000;
const diff=(a,b)=>Math.round((Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/day);
export function weaponHistory(data,id,asOf=data.cutoff){
 const key=String(id);
 const history=(data.weaponPhases||[]).filter(p=>p.start<=asOf&&[...p.five,...(p.four||[])].map(String).includes(key)).sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end));
 const periods=[];
 for(const p of history){const prev=periods.at(-1);if(prev&&p.start<=prev.end){if(p.end>prev.end)prev.end=p.end;}else periods.push({start:p.start,end:p.end});}
 const gaps=periods.slice(1).map((p,i)=>diff(periods[i].end,p.start));
 const first=history[0],last=history.at(-1),lastPeriod=periods.at(-1);
 const active=!!lastPeriod&&lastPeriod.end>=asOf;
 return {history,count:history.length,first:first||null,last:last||null,lastEnd:lastPeriod?.end||null,active,days:!lastPeriod?null:active?0:diff(lastPeriod.end,asOf),average:gaps.length?gaps.reduce((a,b)=>a+b,0)/gaps.length:null,max:gaps.length?Math.max(...gaps):null};
}
const n=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const days=v=>v==null?"—":Math.round(v).toLocaleString("ja-JP")+"日";
const link=(txt,href,cls="button")=>{const a=n("a",cls,txt);a.href=href;return a};
let request;
function load(){return request||(request=fetch("data/gacha-history.json?v=0.37",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{request=null;throw e}));}
export async function mountWeaponHistory(root,weapon){
 try{
  const data=await load(),s=weaponHistory(data,weapon.id);
  root.replaceChildren();
  root.append(n("p","muted wh-note","武器祈願（神鋳賦形）のPU実績 · データ基準日："+data.cutoff+"。集録・追憶祈願、恒常・配布などは含みません。"));
  if(!s.count){root.append(n("p","wh-empty","収録範囲内の個別ピックアップ履歴はありません。入手不可という意味ではありません。"));return;}
  const facts=n("div","wh-metrics");
  for(const [label,value] of [["PU回数",s.count+"回"],["復刻待ち",s.active?"開催中":days(s.days)],["平均復刻間隔",days(s.average)],["最長復刻間隔",days(s.max)]]){
   const box=n("div","wh-metric");box.append(n("small","muted",label),n("strong",label==="復刻待ち"&&s.active?"wh-active":"",value));facts.append(box);
  }
  root.append(facts);
  const timing=n("div","wh-dates");
  for(const [label,value] of [["初回PU","Ver."+s.first.version+" · "+s.first.start],["最終PU","Ver."+s.last.version+" · "+s.last.start+" ～ "+s.last.end]]){const cell=n("div");cell.append(n("small","muted",label),n("strong","",value));timing.append(cell);}
  root.append(timing,n("p","muted wh-note","復刻間隔は前回終了日から次回開始日までの暦日差。次回開催を予測するものではありません。"));
  const list=n("div","wh-list"),all=s.history.slice().reverse();
  function entry(p){
   const a=link("","gacha.html?v=0.36&kind=weapon&weapon="+encodeURIComponent(weapon.id)+"#"+p.id,"wh-entry");
   const banner=p.banners?.[0];
   if(banner?.url){const frame=n("div","wh-thumb"),img=n("img");img.alt="";img.loading="lazy";img.decoding="async";img.onerror=()=>{img.hidden=true;frame.append(n("small","muted","画像未取得"));};frame.append(img);img.src=banner.url;a.append(frame);}
   const info=n("div","wh-info");info.append(n("strong","","Ver."+p.version+" · 神鋳賦形"),n("small","muted",p.start+" ～ "+p.end),n("small",p.end>=data.cutoff?"wh-active":"",p.end>=data.cutoff?"開催中":"バナー・PU詳細を見る"));a.append(info);return a;
  }
  list.append(...all.slice(0,5).map(entry));root.append(list);
  if(all.length>5){const more=n("button","","全"+all.length+"件を表示");more.type="button";more.onclick=()=>{list.replaceChildren(...all.map(entry));more.hidden=true;};root.append(more);}
  root.append(link("この武器のガチャ履歴を一覧で見る","gacha.html?v=0.36&kind=weapon&weapon="+encodeURIComponent(weapon.id),"button wh-all"));
 }catch(e){root.textContent="武器祈願の履歴を取得できませんでした。";console.warn(e);}
}
