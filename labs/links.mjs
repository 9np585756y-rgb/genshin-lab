export const colors = {
  家族: "#f6aabf",
  友人: "#88e6cd",
  仲間: "#9fc6ff",
  師弟: "#f9d18c",
  主従: "#cfadff",
  所属組織: "#6ad5ed",
  敵対: "#ff836b",
  協力: "#b2d88a",
  その他: "#bbbfcc",
};
export const normalize=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/\s/g,"");
const majorGroups=[
 ["ファデュイ",/ファデュイ|冬契軍/],["魔女会・五大罪人",/魔女会|五大罪人/],["騎士団・教会",/西風騎士団|西風教会/],["璃月七星・仙人",/璃月七星|月海亭|璃月仙人|真君洞天/],["稲妻の奉行・神社",/奉行|終末番|鳴神大社/],["教令院・学院",/教令院|学院/],["フォンテーヌの機関",/フォンテーヌ廷|法廷|特巡隊|メロピデ要塞/],["ナタの部族",/トラロカン|ミクトラン|テテオカン|ナナツカヤン|ウィッツトラン|メツトリ/],["冒険者協会",/冒険者協会/],["地域・団体など",/.+/]];
export const orgGroup=org=>{if(!org||/^(?:——|なし|不明)$/.test(org))return "";return majorGroups.find(([,re])=>re.test(org))?.[0]||"";};
export const orgGroups=majorGroups.map(([name])=>name);
export const orgOptions=(nodes,group="",region="",kind="",query="")=>[...new Set([...nodes].filter(x=>(!group||orgGroup(x.org)===group)&&(!region||x.region===region)&&(!kind||x.kind===kind)&&x.org&&orgGroup(x.org)&&normalize(x.org).includes(normalize(query))).map(x=>x.org))].sort((a,b)=>a.localeCompare(b,"ja"));
export const priority=e=>e.type==="その他"?(e.label==="言及"?9:6):e.type==="所属組織"?7:e.type==="家族"?0:e.type==="師弟"?1:e.type==="友人"?2:3;
export function network(chars, profiles, rows, npcs=[], details=[]) {
  const info = new Map(Object.values(profiles).map((x) => [String(x.id), x]));
  const nodes = new Map(
    chars.map((x) => [
      x.id,
      {
        ...x,
        org: info.get(x.id.split("-")[0])?.affiliation || "",
        region: info.get(x.id.split("-")[0])?.region || "",
        kind: "playable",
        edges: [],
      },
    ]),
  );
  for(const x of npcs)if(!nodes.has(x.id))nodes.set(x.id,{...x,kind:"npc",icon:x.portrait?.url||"",org:x.org||"",region:x.region||"",edges:[]});
  function connect(a, b, type, text, source, spoiler = false,label=type,sourceUrl="") {
    for (const [left, right] of [
      [a, b],
      [b, a],
    ])
      left.edges.push({ id: right.id, type, text, source, spoiler, label, sourceUrl });
  }
  for (const [from, to, type, text, title, sp] of rows) {
    const a = nodes.get(from),
      b = nodes.get(to);
    if (a && b)
      connect(
        a,
        b,
        type,
        text,
        "ゲーム内ボイス・" + a.name + "「" + title + "」",
        !!sp,
        type==="その他"?(text==="プロフィールのボイスで相手に言及。"?"言及":"人物への言及"):type==="家族"&&/双子/.test(text)?"双子の兄妹":type==="家族"&&/妹/.test(text)?"兄妹":type==="主従"&&/家司/.test(text)?"家司と当主":type==="師弟"&&/助手/.test(text)?"師匠と助手":type,
      );
  }
  for(const e of details){const a=nodes.get(e.from),b=nodes.get(e.to);if(a&&b&&a!==b&&colors[e.type]){
    // Keep the original voice evidence as well; add the documented specific relation.
    connect(a,b,e.type,e.text,e.source,e.spoiler,e.label,e.sourceUrl);
  }}
  for (const a of nodes.values())
    if (orgGroup(a.org))
      for (const b of nodes.values())
        if (a.id < b.id && a.org === b.org && !a.edges.some(e=>e.id===b.id&&e.type==="所属組織"))
          connect(
            a,
            b,
            "所属組織",
            "共通の所属表記　" + a.org,
            "プロフィール・図鑑の所属表記（親交を意味しない）",
            a.kind==="npc"&&a.spoiler||b.kind==="npc"&&b.spoiler||false,"同一所属",
          );
  return nodes;
}
export const edges = (x, type = "", spoiler = false) =>
  x.edges.filter((e) => (spoiler || !e.spoiler) && (!type || e.type === type));
