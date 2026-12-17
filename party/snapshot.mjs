// KQM: https://library.keqingmains.com/combat-mechanics/snapshot-and-dynamic
// Only documented hit types; unlisted talents remain unverified.
const rules=[
 ["香菱","E",/噴火/],["香菱","Q",/旋火輪/],
 ["神里綾華","Q",/斬撃|咲き/],["フィッシュル","E",/オズの攻撃/],
 ["甘雨","E",/スキルダメージ/],["甘雨","Q",/氷柱/],
 ["アルベド","E",/刹那の花/],["神里綾人","E",/水の幻影/],["神里綾人","Q",/水沫剣/],
 ["北斗","Q",/稲妻/],["ロサリア","Q",/氷槍継続/],["ガイア","Q",/スキルダメージ/],
 ["珊瑚宮心海","E",/波紋/],["ウェンティ","Q",/継続/],["スクロース","Q",/継続/],
 ["楓原万葉","Q",/継続/],["ディオナ","Q",/エリアの継続/],
 ["リサ","Q",/放電/],["モナ","E",/継続|爆裂/],["七七","E",/寒病鬼差/],
 ["早柚","Q",/むじむじだるま/],["久岐忍","Q",/1回のダメージ/],
 ["鍾離","E",/共鳴.*数値2/],["クレー","E",/ブービートラップ/]
];
const dynamic=[["行秋","Q"],["夜蘭","Q"],["雷電将軍","E"],["雷電将軍","Q"],["八重神子","E"],["八重神子","Q"],["久岐忍","E"],["エウルア","Q"],["胡桃","E"],["モナ","Q"],["フィッシュル","Q"],["トーマ","Q"],["宵宮","Q"]];
export function snapshotMode(x,act,hit){
 if(!hit||hit.reaction||hit.id==="manual"||act==="N")return "dynamic";
 if(rules.some(([name,a,re])=>x.name===name&&act===a&&re.test(hit.name)))return "snapshot";
 if(dynamic.some(([name,a])=>x.name===name&&act===a))return "dynamic";
 return "unverified";
}
export function snapshotSummary(r){
 if(!r.x)return null;
 const hits=r.meta.hits.filter(h=>snapshotMode(r.x,r.s.act,h)==="snapshot");
 return hits.length?{names:hits.map(h=>h.name),time:Math.round((r.start+(r.s.snapshotOffset??0))*1000)/1000}:null;
}
