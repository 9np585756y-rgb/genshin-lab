(function(){
'use strict';
const day=86400000;
const dateNum=s=>Date.parse(s+'T00:00:00Z');
const diff=(a,b)=>Math.round((dateNum(b)-dateNum(a))/day);
const n=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
function calculate(d,c,mode='event',asOf=d.cutoff){
 const event=d.phases.filter(p=>p.start<=asOf&&[...p.five,...p.four].includes(c.id)).map(p=>({...p,kind:'通常'}));
 const cw=d.chronicled.filter(p=>p.start<=asOf&&p.five.includes(c.id)).map(p=>({...p,kind:'集録'}));
 const history=(mode==='event'?event:mode==='chronicled'?cw:[...event,...cw]).sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end));
 const periods=[];
 for(const p of history){const last=periods.at(-1);if(last&&p.start<=last.end){if(p.end>last.end)last.end=p.end;last.items.push(p)}else periods.push({start:p.start,end:p.end,items:[p]})}
 const gaps=[];for(let i=1;i<periods.length;i++)gaps.push({from:periods[i-1].end,to:periods[i].start,days:diff(periods[i-1].end,periods[i].start)});
 const last=periods.at(-1),active=!!last&&last.start<=asOf&&last.end>=asOf;
 const values=gaps.map(x=>x.days);
 return {id:c.id,history,periods,gaps,eventCount:event.length,chronicledCount:cw.length,count:history.length,returnCount:Math.max(0,periods.length-1),active,days:!last?null:active?0:diff(last.end,asOf),lastEnd:last?.end??null,lastKind:last?[...new Set(last.items.filter(p=>p.end===last.end).map(p=>p.kind))].join('＋'):null,first:periods[0]?.start??null,average:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,min:values.length?Math.min(...values):null,max:values.length?Math.max(...values):null};
}
const show=v=>v==null?'—':Math.round(v)+'日';
function mount(root,d,c){const s=calculate(d,c,'both');const box=n('section','rs-mini');box.append(n('h3','','復刻統計（通常＋集録）'),n('p','muted','データ基準日：'+d.cutoff+' · 終了日から次回開始日までの暦日差'));const grid=n('div','gh-stats');for(const [k,v] of [['最終開催から',s.active?'開催中':show(s.days)],['平均復刻間隔',show(s.average)],['最長復刻間隔',show(s.max)]]){const cell=n('div');cell.append(n('small','',k),n('strong','',v));grid.append(cell)}box.append(grid,n('p','muted',s.lastEnd?'最終開催：'+s.lastEnd+' · '+s.lastKind:'対象の開催履歴なし'),n('p','muted',s.gaps.length?'集計間隔 '+s.gaps.length+'件。過去の実績であり、次回開催の予測ではありません。':'間隔の計算には2回以上の開催が必要です。'));const a=n('a','gh-more','詳細な復刻統計を見る');a.href='reruns.html?character='+encodeURIComponent(c.id)+'&v=0.15.2';box.append(a);root.append(box)}
window.LabReruns={calculate,show,mount,diff};
})();