import {
  $,
  get,
  esc,
  option,
  image,
  images,
  vault,
  saveFile,
  notice,
} from "./common.mjs";
import { profiles, decode } from "../party/profiles.mjs?v=0.27";
import {
  blank,
  parse,
  virtual,
  members,
  canForm,
  phases,
  stats,
  label,
  mains,
  maxLv,
  uncap,
} from "./owned.mjs";
const map = (items) => new Map(items.map((x) => [String(x.id), x]));
const names = { chars: "キャラ", weapons: "武器", arts: "聖遺物" };
const opt = (list, fn = (x) => x) => list.map((x) => option(x, fn(x))).join("");
const stat = (k) => (k === "heal" ? "与える治療効果 %" : label(k));
async function init() {
  const [{ characters }, { items: w }, { items: a }, { teams }, resp] =
    await Promise.all([
      get("characters"),
      get("weapons"),
      get("artifacts"),
      get("teams"),
      fetch("party/performance.json"),
    ]);
  const all = profiles(characters, await resp.json()),
    db = {
      all,
      chars: map(all.filter((x) => !x.trav || x.e === "風")),
      weapons: map(w),
      arts: map(a),
    };
  const store = vault("gl/owned/v1", blank, (s) => parse(s, db));
  let mode = "real",
    tab = "chars",
    s = store.data,
    chosen = [],
    editing = -1,
    rows = [],
    matches = [];
  const val = (id) => $(id).value,
    num = (id) => +val(id),
    char = (id) => db.chars.get(id);
  const piece = (x, k) => x.pieces.find((p) => p.key === k);
  $("phase").innerHTML = option("", "すべて") + opt(phases);
  function switchTo(next) {
    mode = next;
    s = store.data;
    if (mode === "virtual") {
      try {
        s = virtual(JSON.parse(localStorage.getItem("gl/wish/v1")), db);
      } catch {
        s = blank();
        notice("仮想コレクションが読み込めません。");
      }
    }
    chosen = [];
    change("chars");
  }
  function change(next) {
    tab = next;
    $("search").value = "";
    $("phase").value = "";
    render();
  }
  function count(k) {
    return Object.keys(s[k]).length;
  }
  function render() {
    const test = mode === "virtual";
    $("scope").innerHTML = test
      ? 'GACHA LAB の獲得数から凸・精錬を換算。武器は種類ごとに1本に集約。試着・育成の変更は切替や再読み込みで戻ります。<a href="wish.html">祈願する ↗</a>'
      : "このブラウザに保存。ガチャの仮想所持品とは別に管理します。";
    $("backup").hidden = $("add").hidden = test;
    $("plabel").hidden = tab !== "chars";
    $("add").textContent = "＋ " + names[tab] + "を登録";
    for (const b of document.querySelectorAll("[data-mode]"))
      b.setAttribute("aria-pressed", b.dataset.mode === mode);
    for (const b of document.querySelectorAll("[data-tab]")) {
      const k = b.dataset.tab;
      b.setAttribute("aria-pressed", k === tab);
      b.textContent = names[k] + " " + count(k);
      b.hidden = k === "arts" && test;
    }
    $("lineup").innerHTML = Array.from({ length: 4 }, (_, i) =>
      chosen[i]
        ? '<button data-pick="' +
          chosen[i] +
          '">' +
          image(char(chosen[i])) +
          esc(char(chosen[i]).name) +
          " ×</button>"
        : "<div>枠 " + (i + 1) + "</div>",
    ).join("");
    $("send").disabled = $("empty").disabled = !chosen.length;
    matches = teams.filter((t) => canForm(t, s));
    $("teams").querySelector("summary").textContent =
      "手持ちだけで組めるおすすめ　" + matches.length + " / " + teams.length;
    $("matches").innerHTML =
      matches
        .map(
          (t, i) =>
            '<button data-team="' +
            i +
            '">' +
            esc(t.name) +
            "<br><small>" +
            t.members.map((x) => esc(char(x.id).name)).join(" ・ ") +
            "</small></button>",
        )
        .join("") ||
      "<p>4人揃った登録編成はありません。上の枠から自由に試せます。</p>";
    rows =
      tab === "chars"
        ? Object.entries(s.chars).map(([id, x]) => ({ ...x, id }))
        : s[tab];
    list();
    images($("lineup"));
  }
  function list() {
    $("stock").innerHTML =
      rows
        .map((r, i) => {
          const x = db[tab].get(r.id),
            art = tab === "arts" ? piece(x, r.slot) : null;
          if (
            ![x.name, art?.name || "", char(r.owner)?.name || ""].some((v) =>
              v.includes(val("search").trim()),
            ) ||
            (tab === "chars" && val("phase") && r.phase !== val("phase"))
          )
            return "";
          const is = chosen.includes(r.id);
          const brief =
            tab === "chars"
              ? [
                  r.phase + " ・ Lv." + r.level + " ・ " + r.c + "凸",
                  r.element +
                    " ・ 天賦 " +
                    [r.normal, r.skill, r.burst].join(" / "),
                  s.weapons
                    .filter((y) => y.owner === r.id)
                    .map((y) => db.weapons.get(y.id).name)
                    .join("") +
                    "　聖遺物 " +
                    s.arts.filter((y) => y.owner === r.id).length +
                    "点",
                ]
              : [
                  art
                    ? "★" +
                      r.rarity +
                      " +" +
                      r.level +
                      " " +
                      art.type +
                      "　" +
                      stat(r.main) +
                      " " +
                      r.value
                    : "Lv." +
                      r.wl +
                      " ・ 精錬" +
                      r.refine +
                      (r.count ? " ・ " + r.count + "本獲得" : ""),
                  art
                    ? r.sub.map(([k, v]) => stat(k) + " " + v).join(" ・ ")
                    : x.type,
                  char(r.owner)?.name || "未装備",
                ];
          return (
            '<div class="panel ' +
            (is ? "selected" : "") +
            '">' +
            image(art || x) +
            "<div><strong>" +
            esc(x.name) +
            "</strong>" +
            brief.map((v) => "<small>" + esc(v) + "</small>").join("") +
            '<div class="row"><button data-edit="' +
            i +
            '">' +
            (mode === "virtual" ? "試着・育成" : "編集") +
            "</button>" +
            (tab === "chars"
              ? '<button data-pick="' +
                r.id +
                '" aria-pressed="' +
                is +
                '">' +
                (is ? "選択中 ✓" : "編成に追加") +
                '</button><a href="world.html?character=' +
                r.id +
                '">素材</a>'
              : "") +
            "</div></div></div>"
          );
        })
        .join("") || "<p>該当する" + names[tab] + "がありません。</p>";
    images($("stock"));
  }
  function open(index) {
    editing = index;
    $("error").textContent = $("term").value = "";
    $("etitle").textContent = names[tab] + (index < 0 ? "を登録" : "の編集");
    $("lookup").hidden = $("object").disabled = index >= 0;
    $("delete").hidden = index < 0 || mode === "virtual";
    $("save").textContent = mode === "virtual" ? "一時反映" : "保存する";
    choices();
    $("edit").showModal();
    $("edit").scrollTop = 0;
  }
  function choices() {
    const choices = [...db[tab]].filter(([id, x]) =>
      editing >= 0
        ? id === rows[editing].id
        : !s.chars[id] && x.name.includes(val("term").trim()),
    );
    $("object").innerHTML =
      choices.map(([id, x]) => option(id, x.name)).join("") ||
      option("", "該当なし・登録済み");
    controls();
  }
  function controls() {
    const x = db[tab].get(val("object")),
      r = rows[editing] || {},
      root = $("controls");
    root.replaceChildren();
    $("sub").replaceChildren();
    $("save").disabled = !x;
    if (!x) return;
    function select(id, title, html, value, target = root) {
      target.insertAdjacentHTML(
        "beforeend",
        "<label>" +
          title +
          '<select id="' +
          id +
          '">' +
          html +
          "</select></label>",
      );
      if (value !== undefined) $(id).value = value;
    }
    function number(
      id,
      title,
      min,
      max,
      value,
      decimal = false,
      target = root,
    ) {
      target.insertAdjacentHTML(
        "beforeend",
        "<label>" +
          esc(title) +
          '<input id="' +
          id +
          '" type="number" inputmode="' +
          (decimal ? "decimal" : "numeric") +
          '" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          (decimal ? "any" : "1") +
          '" ' +
          (!/^n[0-3]$/.test(id) ? "required" : "") +
          "></label>",
      );
      $(id).value = value;
    }
    if (tab === "chars") {
      select("status", "育成状況", opt(phases), r.phase);
      number("level", "キャラ Lv.", 1, 100, r.level ?? 1);
      number("c", "命ノ星座（0〜" + uncap(x) + "）", 0, uncap(x), r.c ?? 0);
      if (x.trav)
        select(
          "element",
          "旅人の元素",
          opt(all.filter((t) => t.id === x.id).map((t) => t.e)),
          r.element || x.e,
        );
      for (const [k, t] of Object.entries({
        normal: "通常攻撃",
        skill: "元素スキル",
        burst: "元素爆発",
      }))
        number(k, t + "（凸補正前）", 1, 10, r[k] ?? 1);
      return;
    }
    select(
      "owner",
      "装備するキャラ",
      option("", "未装備") +
        Object.keys(s.chars)
          .filter((id) => tab === "arts" || char(id).weapon === x.type)
          .map((id) => option(id, char(id).name))
          .join(""),
      r.owner,
    );
    if (tab === "weapons") {
      number("wl", "武器 Lv.", 1, maxLv(x), r.wl ?? 1);
      number(
        "refine",
        "精錬ランク",
        1,
        r.count ? Math.min(5, r.count) : 5,
        r.refine ?? 1,
      );
      return;
    }
    select(
      "slot",
      "部位",
      x.pieces.map((p) => option(p.key, p.type)).join(""),
      r.slot,
    );
    select(
      "quality",
      "レアリティ",
      opt(x.rarities, (v) => "★" + v),
      r.rarity ?? Math.max(...x.rarities),
    );
    number("alevel", "強化 Lv.", 0, 20, r.level ?? 0);
    $("quality").onchange = () => {
      $("alevel").max = [0, 4, 4, 12, 16, 20][num("quality")];
    };
    $("quality").onchange();
    select("main", "メイン効果", "");
    $("slot").onchange = () => {
      $("main").innerHTML = opt(mains(val("slot")), stat);
    };
    $("slot").onchange();
    if (r.main) $("main").value = r.main;
    number("value", "現在のメイン値", 0.01, 100000, r.value ?? "", true);
    $("value").required = true;
    $("sub").innerHTML =
      "<p>サブ効果は実数を入力。% は 6.2 のように入力します。</p>";
    for (let i = 0; i < 4; i++) {
      const row = document.createElement("div");
      row.className = "fields";
      $("sub").append(row);
      select(
        "sub" + i,
        "サブ効果 " + (i + 1),
        option("", "なし") + opt(stats, stat),
        r.sub?.[i]?.[0],
        row,
      );
      number("n" + i, "数値", 0.01, 100000, r.sub?.[i]?.[1] ?? "", true, row);
    }
  }
  function commit(next) {
    s = parse(JSON.stringify(next), db);
    if (mode === "real") store.save(s);
    chosen = chosen.filter((id) => s.chars[id]);
    $("edit").close();
    render();
  }
  function submit(remove) {
    const next = JSON.parse(JSON.stringify(s)),
      id = val("object"),
      x = db[tab].get(id);
    if (tab === "chars") {
      if (remove) {
        delete next.chars[id];
        for (const y of [...next.weapons, ...next.arts])
          if (y.owner === id) y.owner = "";
      } else
        next.chars[id] = {
          level: num("level"),
          c: num("c"),
          element: x.trav ? val("element") : x.e,
          phase: val("status"),
          normal: num("normal"),
          skill: num("skill"),
          burst: num("burst"),
        };
    } else if (remove) next[tab].splice(editing, 1);
    else {
      const owner = val("owner"),
        r = { ...rows[editing], id, owner };
      if (tab === "weapons")
        Object.assign(r, { wl: num("wl"), refine: num("refine") });
      else {
        Object.assign(r, {
          slot: val("slot"),
          main: val("main"),
          value: num("value"),
          rarity: num("quality"),
          level: num("alevel"),
          sub: [],
        });
        for (let i = 0; i < 4; i++) {
          const k = val("sub" + i),
            n = num("n" + i);
          if (!!k !== !!n)
            throw Error("サブ効果と数値をセットで入力してください。");
          if (k) r.sub.push([k, n]);
        }
      }
      const other =
        owner &&
        next[tab].find(
          (y, i) => i !== editing && y.owner === owner && y.slot === r.slot,
        );
      if (other) {
        if (!confirm("同じ部位の装備を外して変更しますか？")) return;
        other.owner = "";
      }
      next[tab][editing < 0 ? next[tab].length : editing] = r;
    }
    commit(next);
  }
  $("entry").onsubmit = (e) => {
    e.preventDefault();
    try {
      submit(false);
    } catch (err) {
      $("error").textContent = err.message;
    }
  };
  $("delete").onclick = () => {
    if (confirm("この登録を削除しますか？")) submit(true);
  };
  $("close").onclick = () => $("edit").close();
  $("object").onchange = controls;
  $("term").oninput = choices;
  $("search").oninput = list;
  $("phase").onchange = list;
  $("add").onclick = () => open(-1);
  $("empty").onclick = () => {
    chosen = [];
    render();
  };
  $("inventory").onclick = (e) => {
    const d = e.target.closest("button")?.dataset;
    if (!d) return;
    if (d.tab) change(d.tab);
    if (d.mode && d.mode !== mode) switchTo(d.mode);
    if (d.edit !== undefined) open(+d.edit);
    if (d.team !== undefined) {
      chosen = matches[d.team].members.map((x) => x.id);
      $("teams").open = false;
      render();
      $("lineup").scrollIntoView({ block: "nearest" });
    }
    if (d.pick) {
      const id = d.pick;
      if (chosen.includes(id)) chosen = chosen.filter((x) => x !== id);
      else if (
        chosen.length === 4 ||
        chosen.some((x) => char(x).unit === char(id).unit)
      )
        return notice("同一キャラは1人、最大4人までです。");
      else chosen.push(id);
      render();
    }
  };
  $("send").onclick = () => {
    try {
      const { rows, warnings } = members(chosen, s);
      decode(rows, all);
      if (
        warnings.length &&
        !confirm(warnings.join("\n") + "\n登録値を維持して続けますか？")
      )
        return;
      sessionStorage.setItem(
        "gl/party-transfer/v1",
        JSON.stringify({ members: rows, virtual: mode === "virtual" }),
      );
      location.href = "party.html?from=collection";
    } catch (err) {
      notice("編成の転送に失敗しました。" + err.message);
    }
  };
  $("out").onclick = () => saveFile("genshin-owned.json", store.data);
  $("in").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const next = parse(await file.text(), db);
      if (confirm("現在の手持ちをファイルの内容に置き換えますか？"))
        commit(next);
    } catch {
      notice("手持ち用JSONの形式を確認してください。変更していません。");
    }
  };
  switchTo(location.hash === "#virtual" ? "virtual" : "real");
  $("inventory").hidden = false;
  $("loading").remove();
}
init().catch(() => {
  $("loading").textContent =
    "所持品の読み込みに失敗しました。再読み込みしてください。";
});
