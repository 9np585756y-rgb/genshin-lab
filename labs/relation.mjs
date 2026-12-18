import { $, esc, get, option, images, image } from "./common.mjs";
import { network, edges, colors, orgGroups, orgOptions, orgGroup, normalize, priority } from "./links.mjs?v=57";
async function init() {
  const [{ characters }, profiles, data, npcs, details, supplement] = await Promise.all(
    [...["characters", "ja-characters", "relations"].map(get),get("npcs").catch(()=>({characters:[]})),get("relation-details").catch(()=>({edges:[]})),get("profile-supplements").catch(()=>({characters:{}}))],
  );
  for(const [id,p] of Object.entries(supplement.characters))if(!Object.values(profiles).some(x=>String(x.id)===id))profiles[id]={id,...p};
  const nodes = network(characters, profiles, data, npcs.characters, details.edges),
    all = [...nodes.values()],
    q = new URLSearchParams(location.search),
    mini = $("mini-rel");
  const profile = x=>(x.kind==="npc"?"npcs.html?id=":"character.html?id=")+encodeURIComponent(x.id);
  const portrait=x=>image(x).replace(/<i>[^<]*<\/i>/,'<i class="human-fallback" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="9" fill="currentColor"/><path d="M6 43v-4a18 18 0 0 1 36 0v4z" fill="currentColor"/></svg></i>');
  const card = x=>portrait(x)+"<b>"+esc(x.name)+"</b>"+(x.kind==="npc"?'<small class="npc-mark">NPC</small>':"");
  const chip = (e) =>
    '<span class="rlabel" style="color:' +
    colors[e.type] +
    '">' +
    esc(e.label||e.type) +
    "</span>";
  let current = nodes.get(q.get("id")) || all[0];
  if (mini) {
    if (!nodes.has(q.get("id"))) return;
    const links = edges(current).sort((a,b)=>priority(a)-priority(b)).slice(0, 4);
    mini.innerHTML =
      '<h2>人物相関図</h2><div class="rel-mini"><div>' +
      card(current) +
      "</div><div>" +
      links
        .map(
          (e) =>
            '<a href="' +
            profile(nodes.get(e.id)) +
            '" style="--line:' +
            colors[e.type] +
            '">' +
            chip(e) +
            card(nodes.get(e.id)) +
            "</a>",
        )
        .join("") +
      "</div></div>" +
      (links.length ? "" : "公開範囲内の関係は未収録。") +
      ' <a href="relation.html?id=' +
      current.id +
      '">この人物を中心に見る ↗</a>';
    images(mini);
    return;
  }
  $("loading").remove();
  $("relations").hidden = false;
  const visible = x=>edges(x,$("type").value,$("spoiler").checked).filter(e=>$("mentions").checked||!/言及/.test(e.label)).sort((a,b)=>priority(a)-priority(b));
  for (const k of ["region", "type"]) {
    const vals =
      k === "type"
        ? Object.keys(colors)
        : [...new Set(all.map((x) => x[k]).filter(Boolean))].sort((a, b) =>
            a.localeCompare(b, "ja"),
          );
    $(k).innerHTML =
      option("", "すべて") + vals.map((v) => option(v, v)).join("");
  }
  $("org-group").innerHTML=option("","全グループ")+orgGroups.map(v=>option(v,v)).join("");
  let page=0;
  function refreshOrg(){const old=$("org").value,opts=orgOptions(all,$("org-group").value,$("region").value,$("kind").value,$("org-find").value);$("org").innerHTML=option("","すべて（"+opts.length+"組織）")+opts.map(v=>option(v,v)).join("");$("org").value=opts.includes(old)?old:"";}
  function filter() {
    page=0;refreshOrg();
    const list = all.filter(
      (x) =>
        [x.name,x.en,x.title,...(x.aliases||[])].some(v=>normalize(v).includes(normalize($("find").value))) &&
        (!$("kind").value||x.kind===$("kind").value) && (!$("org-group").value||orgGroup(x.org)===$("org-group").value) && (!$("org-find").value||normalize(x.org).includes(normalize($("org-find").value))) &&
        ["region", "org"].every((k) => !$(k).value || x[k] === $(k).value) &&
        (!$("type").value || visible(x).length),
    );
    if (!list.includes(current)) current = list[0];
    $("center").innerHTML = list.map((x) => option(x.id, x.name+(x.kind==="npc"?"（NPC）":""))).join("");
    $("faces").innerHTML = list.length
      ? list
          .slice(0, 6)
          .map(
            (x) =>
              '<button data-id="' +
              x.id +
              '" aria-label="' +
              esc(x.name) +
              '">' +
              portrait(x) +
              "</button>",
          )
          .join("") +
        "<small>" +
        list.length +
        "人</small>"
      : "該当なし。検索条件を変更してください。";
    render();
  }
  const stage = $("stage"),
    scene = $("scene");
  let dx = 0,
    dy = 0,
    z = 1,
    r = 0;
  const move = () =>
    (scene.style.transform =
      "translate(" + dx + "px," + dy + "px) scale(" + z + ")");
  function fit() {
    dx = dy = 0;
    z = Math.min(
      1,
      Math.min(stage.clientWidth, stage.clientHeight) / (2 * r + 110),
    );
    move();
  }
  function render() {
    $("faces")
      .querySelectorAll("button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.id === current?.id),
      );
    $("edge-focus").hidden=true;
    if (!current) {
      $("graph-count").textContent="該当なし";$("prev").disabled=$("next").disabled=true;
      scene.replaceChildren();
      $("edges").replaceChildren();
      return;
    }
    $("center").value = current.id;
    const rows=visible(current), allIds=[...new Set(rows.map(e=>e.id))], size=stage.clientWidth<600?6:10;
    page=Math.min(page,Math.max(0,Math.ceil(allIds.length/size)-1));
    const ids=allIds.slice(page*size,(page+1)*size);
    $("graph-count").textContent=allIds.length?(page*size+1)+"〜"+(page*size+ids.length)+" / "+allIds.length+"人":"関係未収録";
    $("prev").disabled=page===0;$("next").disabled=(page+1)*size>=allIds.length;
    r=ids.length?Math.max(136,ids.length*22):0;
    const node = (x, l, t) =>
      '<button class="orbit'+(x.id===current.id?" center-node":"")+(x.kind==="npc"?" npc-node":"")+'" style="left:' +
      l +
      "px;top:" +
      t +
      'px" data-id="' +
      x.id +
      '">' +
      card(x) +
      "</button>";
    let lines="",buttons="",labels="";
    ids.forEach((id, i) => {
      const theta = (2 * Math.PI * i) / ids.length - Math.PI / 2,
        l = Math.cos(theta) * r,
        t = Math.sin(theta) * r;
      rows
        .filter((e) => e.id === id)
        .forEach((e, j) => {
          lines +=
            '<line x1="0" y1="0" x2="' +
            l +
            '" y2="' +
            t +
            '" stroke="' +
            colors[e.type] +
            '" stroke-width="3" transform="translate(' +
            -Math.sin(theta) * 6 * j +
            " " +
            Math.cos(theta) * 6 * j +
            ')"/>';
        });
      const related=rows.filter(e=>e.id===id),primary=related[0],caption=[...new Set(related.map(e=>e.label||e.type))];
      if($("labels").checked)labels+='<button class="edge-label" data-edge="'+esc(id)+'" style="left:'+(l*.52)+'px;top:'+(t*.52)+'px;--edge:'+colors[primary.type]+'" title="'+esc(caption.join("・"))+'">'+esc(caption[0])+(caption.length>1?" +"+(caption.length-1):"")+'</button>';
      buttons += node(nodes.get(id), l, t);
    });
    scene.innerHTML =
      '<svg width="1" height="1" aria-hidden="true">' +
      lines +
      "</svg>" +
      buttons + labels +
      node(current, 0, 0);
    $("edges").innerHTML =
      '<div class="line"><h2>' +
      esc(current.name) +
      " ・ " +
      allIds.length +
      '人</h2><a href="' +
      profile(current) +
      '">キャラ詳細 ↗</a></div>' +
      (rows
        .map((e) => {
          const x = nodes.get(e.id);
          return (
            '<div class="panel line"><button data-id="' +
            x.id +
            '">' +
            esc(x.name) +
            "</button><div>" +
            chip(e) +
            " " +
            esc(e.text) +
            "<br><small>出典　" +
            (e.sourceUrl?'<a target="_blank" rel="noopener noreferrer" href="'+esc(e.sourceUrl)+'">'+esc(e.source)+' ↗</a>':esc(e.source)) +
            '</small></div><a href="' +
            profile(x) +
            '">詳細 ↗</a></div>'
          );
        })
        .join("") ||
        "<p>この条件の関係は未収録です。ネタバレ表示や絞り込みを確認してください。</p>");
    fit();
    images($("relations"));
  }
  let drag;
  stage.onpointerdown = (e) => {
    drag = [e.clientX - dx, e.clientY - dy, e.pointerId];
  };
  stage.onpointermove = (e) => {
    if (!drag || drag[2] !== e.pointerId) return;
    const x = e.clientX - drag[0],
      y = e.clientY - drag[1];
    if (Math.hypot(x - dx, y - dy) < 4 && !stage.hasPointerCapture(e.pointerId))
      return;
    stage.setPointerCapture(e.pointerId);
    dx = x;
    dy = y;
    move();
  };
  stage.onpointerup = stage.onpointercancel = () => (drag = null);
  $("prev").onclick=()=>{page--;render()};$("next").onclick=()=>{page++;render()};$("labels").onchange=render;
  for (const id of ["find", "region", "kind", "org-group", "org-find", "org", "type", "spoiler","mentions"])
    $(id).oninput = filter;
  $("center").onchange = (e) => {
    current = nodes.get(e.target.value);page=0;
    render();
  };
  function reset() {
    for (const k of ["find", "region", "org", "type","kind","org-group","org-find"]) $(k).value = ""; $("mentions").checked=true;$("labels").checked=true;
  }
  $("reset").onclick = () => {
    reset();
    filter();
  };
  $("relations").onclick = (e) => {
    const edgeId=e.target.closest("[data-edge]")?.dataset.edge;
    if(edgeId&&current){const x=nodes.get(edgeId),items=visible(current).filter(v=>v.id===edgeId);$("edge-focus").hidden=false;$("edge-focus").innerHTML="<h3>"+esc(current.name)+" ↔ "+esc(x.name)+"</h3>"+items.map(v=>"<p>"+chip(v)+" "+esc(v.text)+"<br><small>出典： "+(v.sourceUrl?'<a target="_blank" rel="noopener noreferrer" href="'+esc(v.sourceUrl)+'">'+esc(v.source)+' ↗</a>':esc(v.source))+"</small></p>").join("");return;}
    const id = e.target.closest("[data-id]")?.dataset.id;
    if (!id) return;
    current = nodes.get(id);page=0;
    if (!Array.from($("center").options).some((o) => o.value === id)) {
      for (const k of ["find", "region", "org","kind","org-group","org-find"]) $(k).value = "";
      filter();
    } else render();
  };
  $("fit").onclick = fit;
  $("plus").onclick = () => {
    z = Math.min(3, z * 1.35);
    move();
  };
  $("minus").onclick = () => {
    z = Math.max(0.1, z / 1.35);
    move();
  };
  let lastWidth=stage.clientWidth;new ResizeObserver(()=>{if(stage.clientWidth!==lastWidth){lastWidth=stage.clientWidth;render();}else fit();}).observe(stage);
  filter();
}
init().catch(() => {
  ($("mini-rel") || $("loading")).textContent =
    "相関図を読み込めませんでした。再読み込みしてください。";
});
