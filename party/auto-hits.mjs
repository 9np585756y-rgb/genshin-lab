// Single-target hit proposals, not a frame or aura simulator.
const round=n=>Math.round(n*1000)/1000;
const group=(hit,count=1,offset=0,interval=0)=>({hit,count,offset:round(offset),interval:round(interval),reaction:""});
const direct=new Set(["32/E","32/Q","25/E","60/E","2/E","26/E","89/Q"]);
const find=(r,id)=>r.meta.hits.find(h=>h.id===id);
const known=(r,groups,note,review=false)=>({groups:groups.filter(g=>find(r,g.hit)),note,review:review||groups.some(g=>!find(r,g.hit))});
function selected(r) {
  const h=r.hit;
  if(!h||h.id==="manual"||h.reaction||h.alternative||h.sourceRow===undefined)return [];
  return r.meta.hits.filter(v=>v.sourceRow===h.sourceRow&&!v.alternative&&v.multiplicity>=1&&v.multiplicity<=60).map(v=>group(v.id,v.multiplicity));
}
function base(r) {
  const n=r.x.n,a=r.s.act,d=r.duration;
  if(r.s.hit==="-")return {groups:[],note:"試算しない指定",review:true};
  if(r.x.name==="ナヒーダ"&&a==="Q")return known(r,[],"爆発は直接ダメージなし。条件付き効果は別途設定。");
  if(n===23&&a==="E")return known(r,[group("2-0-0",4,2.1,1.667)],"グゥオパァ4回・全命中、時刻近似。設置時保持は一部対応。");
  if(n===23&&a==="Q"&&d!==null){
    const count=Math.max(0,Math.floor((d-.934)/1.2)+1);
    return known(r,[group("3-0-0",1,.3),group("3-1-0",1,.55),group("3-2-0",1,.933),...(count?[group("3-3-0",count,.934,1.2)]:[])],"旋火輪約1.2秒ごとに全命中する仮定。3段＋回転。設置時保持・蒸発は一部対応。");
  }
  if(r.x.name==="久岐忍"&&a==="E"&&d!==null){
    const count=Math.floor((d+(r.x.c>=2?3:0))/1.5);
    return known(r,[group("2-0-0"),group("2-2-0",count,1.5,1.5)],"草輪1.5秒間隔・草原核が範囲内の近似。4凸追撃は別途。",r.x.c>=4);
  }
  if(r.x.name==="トーマ"&&a==="E")return known(r,[group("2-0-0")],"スキル初撃。");
  if(r.x.name==="トーマ"&&a==="Q")return known(r,[group("3-0-0")],"発動＋通常連動の熾炎崩滅。");
  if(n===37&&a==="E"&&d!==null)return known(r,[group("2-1-0",1),group("2-1-0",1,d)],"氷蓮の生成＋自然消滅の2回、全命中。敵による早期破壊は未判定。");
  if(n===82&&a==="E")return known(r,[group("2-0-0",3,.3,.35)],"白朮の遊糸徴霊3回の全命中を仮定。時刻近似、敵との距離による不発・2凸追撃は別途。",r.x.c>=2);
  if(n===32&&a==="E"&&r.s.mode===2)return known(r,[...selected(r),group("2-3-0")],"2段チャージの追加爆発は位置と条件を確認。",true);
  if(n===2&&a==="Q")return known(r,[group("3-0-0",19,1,.25),group("3-1-0",1,5.75)],"爆発19斬撃＋咲き1回。時刻近似、全命中・設置時保持は一部対応。2凸追加刃は別途。",r.x.c>=2);
  if(n===87&&a==="N"&&r.hit?.name.includes("衡平な裁量"))return known(r,[group(r.hit.id,8,.15,.4)],"衡平な裁量8ヒット（60fps・短縮チャージ前提）。",r.x.c>=6||r.s.span<3);
  if(n===87&&a==="Q")return known(r,[group("3-0-0",1,.5),group("3-1-0",2,1.1,0)],"爆発1回＋瀑2回の全命中、時刻近似。");
  if(n===25&&a==="Q")return known(r,[],"通常攻撃に連動する剣雨（2→3、6凸は2→3→5）。");
  if(n===60&&a==="Q")return known(r,[group("3-0-0")],"発動ダメージ＋通常攻撃に連動する玲瓏一擲3本。2凸追加矢・E終了追撃は未対応。",r.x.c>=2);
  if(n===52&&a==="E")return known(r,[group("2-0-0")],"発動ダメージ＋登録した直接命中に連動する追撃（0.9秒間隔）。");
  if(n===52&&a==="Q")return known(r,[group("3-0-0")],"初撃のみ。夢想の一心の攻撃は手動追加、または参考ローテーションを使用。",true);
  if(r.x.name==="フィッシュル"&&a==="E")return known(r,[group("2-1-0"),group("2-0-0",r.x.c>=6?12:10,1,1)],"オズ召喚＋通常射撃を1秒間隔で近似。再召喚・固有天賦・6凸連携は未対応。",true);
  const groups=selected(r);
  const ok=groups.length>0&&(a==="N"||direct.has(n+"/"+a));
  return known(r,groups,ok?(a==="N"?"選択した通常系の1段／1回。多段を展開（同時刻近似）。":"登録倍率の多段を展開（同時刻近似）。"):"倍率候補のみ。発生回数・追加攻撃・発動条件を確認してください。",!ok);
}
export function autoHitPlan(rows,length) {
  const out=new Map(), normalTimes=[], directTimes=[];
  const actors=rows.filter(r=>r.x&&!r.delay&&!r.condition&&!r.unknown);
  for(const r of actors){
    if(r.s.events===undefined){
      const proposal=base(r);
      if(r.s.act==="N"&&r.x.n===52&&actors.some(q=>q.i<r.i&&q.x.key===r.x.key&&q.s.act==="Q"&&q.duration!==null&&r.start<q.start+q.duration)){
        proposal.groups=[];proposal.review=true;proposal.note="夢想の一心中の通常攻撃は爆発の倍率で登録してください。";
      }
      out.set(r.i,proposal);
    }
    const gs=r.s.events??out.get(r.i)?.groups??[];
    for(const g of gs){
      const h=find(r,g.hit);if(!h)continue;
      for(let j=0;j<g.count;j++){
        const t=round(r.start+g.offset+j*g.interval);
        if(t>=length)continue;
        const current=rows.find(q=>q.start<=t&&t<q.end);
        if(current?.x?.key===r.x.key){
          if((r.s.act==="N"&&h.kind==="通常")||(r.x.n===52&&r.s.act==="Q"&&/^\d段ダメージ/.test(h.sourceLabel||"")))normalTimes.push(t);
          directTimes.push(t);
        }
      }
    }
  }
  const unique=a=>[...new Set(a)].sort((a,b)=>a-b);
  for(const r of actors){
    const v=out.get(r.i);if(!v)continue;
    const n=r.x.n,a=r.s.act,isRain=a==="Q"&&(n===25||n===60),isEye=a==="E"&&n===52;
    const isThoma=r.x.name==="トーマ"&&a==="Q";
    if(!isRain&&!isEye&&!isThoma)continue;
    if(r.duration===null){v.review=true;v.note+=" 継続時間未収録。";continue;}
    const cutoff=Math.min(length,r.start+r.duration,actors.find(q=>q.i>r.i&&q.x.key===r.x.key&&q.s.act===a)?.start??Infinity);
    let last=-Infinity,wave=0;
    const hit=n===25?"3-0-0":n===60||isThoma?"3-1-0":"2-1-0";
    if(!find(r,hit)){v.review=true;continue;}
    for(const t of unique(isRain||isThoma?normalTimes:directTimes)){
      if(t<=r.start||t>=cutoff||t-last<(isRain||isThoma?1:.9)-1e-7)continue;
      last=t;
      const count=n===25?(r.x.c>=6?[2,3,5]:[2,3])[wave++%(r.x.c>=6?3:2)]:n===60?3:1;
      v.groups.push(group(hit,count,t-r.start));
    }
    if(isRain&&wave===0&&n===25)v.note+=" 通常攻撃登録がないため0回。";
  }
  for(const [i,v] of out){
    const r=rows[i];
    v.groups=v.groups.map(g=>{
      let count=0;while(count<g.count&&round(r.start+g.offset+count*g.interval)<length)count++;
      return {...g,count};
    }).filter(g=>g.count>0);
    if(v.groups.length>32){v.groups=v.groups.slice(0,32);v.review=true;v.note+=" 上限32組で打ち切り。";}
  }
  return out;
}
