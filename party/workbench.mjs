import { catalogueControls } from "./equipment-effects.mjs?v=0.34";
import {buildProfiles,recommendGear,recommendTeam,subKeys,subNames,scoreWeights,artifactScore,sumPieces} from "./gear-lab.mjs?v=0.31";
import { preview } from "./preview.mjs?v=0.20";
import { kinds } from "./reactions.mjs?v=0.33";
import { setTriggers, setStacks, extraSetBonus } from "./sets.mjs?v=0.33";
import {
  secondConditions,
  secondStacks,
  shieldWeapons,
} from "./weapons.mjs?v=0.32";
import {
  defaults,
  scales,
  fields,
  mainStats,
  pieces,
  damageTypes,
  talentNames,
  levelFactors,
  cap,
  sanitize,
  resonanceKeys,
  resonanceData,
} from "./build.mjs?v=0.20";
import {
  buildStats,
  eventEstimates,
  compatible,
  stackRules,
  weaponConditions,
  transform,
  transformative,
  four,
} from "./damage.mjs?v=0.34";
import { inspect } from "./rules.mjs?v=0.20";
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (n, d = 0) =>
  Number.isFinite(n)
    ? n.toLocaleString("ja-JP", { maximumFractionDigits: d })
    : "—";
const range = (n) => Array.from({ length: n }, (_, j) => j + 1);
const text = (s, cls = "") => '<p class="' + cls + '">' + esc(s) + "</p>";
const record = (vals) => vals.map((v) => [v, v]);
const row = (...items) => '<div class="bgrid">' + items.join("") + "</div>";
const list = (s) => s.filter(Boolean).join(" ／ ") || "なし";
const cn = ["無凸", "1凸", "2凸", "3凸", "4凸", "5凸", "完凸"];
const attr = {
  atk: "攻撃力",
  def: "防御力",
  hp: "HP上限",
  em: "元素熟知",
  cr: "会心率",
  cd: "会心ダメ",
  er: "チャージ",
  flat: "基礎加算",
  dmg: "与ダメージ",
  elemental: "全元素ダメージ",
  reactionBonus: "反応ボーナス",
};
function buffs(arr) {
  return list(
    arr.map((v) => {
      const [key, val] = v.split(" "),
        n = Number(val);
      return (
        (attr[key] || fields[key]?.[0]?.replace(" %", "") || key) +
        " " +
        (n >= 0 ? "+" : "") +
        fmt(n, 2) +
        (["atkFlat", "defFlat", "hpFlat", "flat", "em"].includes(key)
          ? ""
          : "%")
      );
    }),
  );
}
let db, request;
export function prepare(load) {
  if (!request)
    request = Promise.all(
      [
        "character-stats",
        "weapon-stats",
        "weapons",
        "artifacts",
        "talent-stats",
        "ja-constellations",
        "builds",
      ].map((k) => load("data/" + k + ".json")),
    )
      .then(([chars, weaponStats, w, a, t, c, builds]) => {
        db = {
          chars,
          weaponStats,
          weapons: w.items,
          sets: a.items.filter((s) => s.effect2),
          talents: t.items,
          consts: c,
          builds: builds.characters,
        };
        return db;
      })
      .catch((e) => {
        request = null;
        throw e;
      });
  return request;
}
export function resonance(p, colors) {
  const keys = resonanceKeys(p),
    members = p.filter((x) => x && !x.special);
  if (!keys.length) {
    const counts = [...new Set(members.map((x) => x.e))].filter(
      (e) => members.filter((x) => x.e === e).length >= 2,
    );
    return (
      '<div class="res-wait">元素共鳴　' +
      (counts.length
        ? counts.map((e) => resonanceData[e][0]).join("・") + "の候補　"
        : "") +
      "発動まであと" +
      (4 - members.length) +
      "人</div>"
    );
  }
  return (
    '<div class="res-list">' +
    keys
      .map((k) => {
        const [name, main, info] = resonanceData[k];
        return (
          '<section class="res-card" style="--el:' +
          (colors[k] || "#edcf92") +
          '"><div><b>' +
          name +
          "</b><small>発動中</small></div><strong>" +
          main +
          "</strong><p>" +
          info +
          "</p><small>" +
          members
            .filter((x) => k === "全" || x.e === k)
            .map((x) => esc(x.name))
            .join(" ・ ") +
          "</small></section>"
        );
      })
      .join("") +
    "</div>"
  );
}
function gearThumb(icon, rarity=0) {
  const url=icon?.url || "";
  return '<span class="gear-frame gear-r'+(Number(rarity)||0)+'" aria-hidden="true"><span class="gear-placeholder">◇</span>'+
    (url?'<img class="gear-art" loading="lazy" decoding="async" alt="" data-gear-url="'+esc(url)+'" data-gear-fallback="'+esc(icon.fallback||"")+'" src="'+esc(url)+'">':"")+'</span>';
}
if(typeof document!=="undefined")document.addEventListener("error",e=>{
  const img=e.target;
  if(!img?.matches?.("img[data-gear-url]"))return;
  const urls=window.LabImages?.candidates(img.dataset.gearUrl,img.dataset.gearFallback)||[img.dataset.gearUrl,img.dataset.gearFallback].filter(Boolean);
  const next=Number(img.dataset.gearAttempt||0)+1;
  img.dataset.gearAttempt=String(next);
  if(urls[next])img.src=urls[next];else img.hidden=true;
},true);
const gearRarity=v=>v?.rarity||Math.max(0,...(v?.rarities||[]));
const gearIcon=v=>v?.icon||v?.pieces?.[0]?.icon;
function gearItem(v,label,extra=""){
  return '<span class="gear-item">'+gearThumb(gearIcon(v),gearRarity(v))+
    '<span class="gear-copy"><b>'+esc(v?.name||label)+'</b><small>'+esc(v?extra:"未設定")+'</small></span></span>';
}
function equipmentVisual(r,b){
  const [a,z]=r.art;
  return '<div class="gear-summary">'+gearItem(r.w,"武器なし",r.w?"Lv."+r.ws.level+" ・ R"+b.refine:"")+
    (r.set?gearItem(a,"聖遺物","4セット"):gearItem(a,"セットAなし","2セット")+gearItem(z,"セットBなし","2セット"))+'</div>';
}
export function slotGear(x){
  if(!db||!x?.build)return "";
  const b=x.build,w=db.weapons.find(v=>v.id===b.weapon),a=db.sets.find(v=>v.id===b.setA),z=db.sets.find(v=>v.id===b.setB);
  return '<span class="slot-gear" aria-label="装備概要">'+[[w,w?"R"+b.refine:"武器なし"],[a,a&&a.id===z?.id?"4点":"2点"],...(a&&a.id===z?.id?[]:[[z,"2点"]])].map(([v,label])=>'<span title="'+esc((v?.name||"未設定")+" "+label)+'">'+gearThumb(gearIcon(v),gearRarity(v))+'<small>'+esc(v?label:"未設定")+'</small></span>').join("")+'</span>';
}
export function autoGearTeam(p,mode){return db?recommendTeam(db,p,mode):[];}
function equipment(r, b) {
  const parts = r.art.filter(Boolean);
  return list([
    r.w ? r.w.name + " Lv." + r.ws.level + " R" + b.refine : "武器なし",
    r.set
      ? parts[0].name + "×4"
      : parts.map((a) => a.name + "×2").join(" ＋ ") || "セットなし",
  ]);
}
export function results(p, compact = false) {
  if (!p.some((x) => x?.build)) return "";
  if (!db) return "<p>育成データの読み込み待ち</p>";
  return (
    '<div class="build-list"><h3>設定済みの育成とダメージ</h3>' +
    p
      .map((x, i) => {
        if (!x?.build) return "";
        const b = x.build,
          r = buildStats(db, x, p, b);
        return (
          '<div class="build-summary"><div><strong>' +
          esc(x.name) +
          " Lv." +
          b.level +
          " ・ " +
          cn[x.c] +
          "</strong><small>天賦 " +
          r.ts.map((t) => t.lv).join(" / ") +
          "　" +
          "</small>" + equipmentVisual(r, b) + "<small>" +
          esc(r.hit.name) +
          " ・ " +
          r.type +
          " ・ " +
          (r.rx || "反応なし") +
          " ／ 敵Lv." +
          b.enemy +
          " 耐性" +
          b.res +
          '%</small></div><div><strong class="gold">期待値 ' +
          fmt(r.value?.avg) +
          "</strong>" +
          (compact ? "" : ' <button data-build="' + i + '">調整</button>') +
          "</div></div>"
        );
      })
      .join("") +
    "<small>選択した攻撃1ヒットの試算。キャラごとの敵条件と発動設定を使います。</small></div>"
  );
}
const typeLabels = ["キャラ・天賦", "武器", "聖遺物", "戦闘条件", "計算内訳"];
export function openEditor(p, i, apply, descriptions = {}) {
  const original = p[i],
    dialog = $("bench"),
    body = $("b-body");
  let x = { ...original },
    b = { ...defaults, ...x.build },
    tab = 0;
  let profileIndex=0,gearMode="rank",scoreMode="auto",scoreRows=Object.keys(pieces).map(()=>({})),scoreMessage="";
  const team = () => p.map((v, j) => (j === i ? x : v));
  const evaluate = () => buildStats(db, x, team(), b);
  const before = evaluate().value?.avg;
  function sel(k, name, entries, value = b[k]) {
    return (
      "<label>" +
      esc(name) +
      '<select data-b="' +
      k +
      '">' +
      entries
        .map(
          ([v, l]) =>
            '<option value="' +
            esc(v) +
            '" ' +
            (value === v ? "selected" : "") +
            ">" +
            esc(l) +
            "</option>",
        )
        .join("") +
      "</select></label>"
    );
  }
  const num = (k) => {
    const [label, max, min = 0] =
      fields[k] ||
      { fan: ["フリーナ テンション", 400], panelBonus: ["属性バフ %", 500] }[k];
    return (
      "<label>" +
      label +
      '<input type="number" step="any" inputmode="' +
      (min < 0 ? "text" : "decimal") +
      '" data-b="' +
      k +
      '" min="' +
      min +
      '" max="' +
      max +
      '" value="' +
      b[k] +
      '"></label>'
    );
  };
  const check = (k, n) =>
    '<label class="toggle"><input data-b="' +
    k +
    '" type="checkbox" ' +
    (b[k] ? "checked" : "") +
    ">" +
    esc(n) +
    "</label>";
  const stack = (k, n, l) =>
    sel(k, n, record([0, ...range(l)]), Math.min(b[k], l));
  const section = (name, html) =>
    '<section class="block"><h3>' + name + "</h3>" + html + "</section>";
  const note = (s) => text(s, "muted");
  const formula = (r) =>
    r.hit.terms
      .map((t) => scales[t.key] + " × " + fmt(100 * t.ratio, 3) + "%")
      .join(" ＋ ");
  const portrait = (url, name) =>
    url
      ? '<img src="' + esc(url) + '" alt="' + esc(name) + '" class="gear">'
      : "";
  function header(r) {
    const overview=$("b-gear-overview"),gearHtml=equipmentVisual(r,b);
    if(overview.dataset.gearHtml!==gearHtml){overview.innerHTML=gearHtml;overview.dataset.gearHtml=gearHtml;}
    const diff = r.value && before != null ? r.value.avg - before : 0;
    $("b-name").textContent = x.name + "　" + cn[x.c] + " ・ Lv." + b.level;
    $("b-numbers").innerHTML = [
      ["非会心", r.value?.normal],
      ["会心時", r.value && r.stats.cr > 0 ? r.value.crit : null],
      ["期待値", r.value?.avg],
    ]
      .map(
        ([k, n]) =>
          "<div><small>" + k + "</small><strong>" + fmt(n) + "</strong></div>",
      )
      .join("");
    $("b-line").textContent =
      r.type +
      " ・ " +
      r.hit.name +
      " ／ " +
      (r.rx || "反応なし") +
      (Math.abs(diff) > 0.5
        ? "　変更前比 " + (diff > 0 ? "+" : "") + fmt(diff)
        : "");
    $("b-stats").innerHTML = Object.entries(r.stats)
      .map(
        ([k, n]) =>
          "<div><small>" +
          attr[k] +
          "</small><b>" +
          fmt(n, 1) +
          (["cr", "cd", "er"].includes(k) ? "%" : "") +
          "</b></div>",
      )
      .join("");
    $("b-err").textContent = r.locked
      ? x.n === 116
        ? "固有天賦の解放には突破後Lv.20以上が必要です。"
        : "追加攻撃には月兆・満照が必要です。"
      : !r.value
        ? "参照ステータスと天賦倍率を入力してください。"
        : !r.w
          ? "武器なしの試算です。武器タブで選択できます。"
          : "";
  }
  function recommendPanel(){
    const profiles=buildProfiles(db,x);
    if(!profiles.length)return section("おすすめ装備",note("図鑑に運用別候補がありません。手動で設定してください。"));
    return section("おすすめ装備を自動設定",
      '<div class="bgrid">'+sel("recProfile","運用",profiles.map((p,i)=>[i,p.role]),profileIndex)+
      sel("recMode","武器候補", [["rank","図鑑のおすすめ順"],["four","★4・低レア優先"]],gearMode)+'</div>'+
      '<div class="row"><button type="button" class="primary" data-rec="all">武器＋聖遺物</button><button type="button" data-rec="weapon">武器だけ</button><button type="button" data-rec="artifact">聖遺物だけ</button></div>'+
      note("図鑑候補から選択。武器は最大Lv.・R1、聖遺物は★5 +20のメイン。サブ数値・キャラLv・天賦は維持し、装備効果の発動は自動で仮定しません。最適DPSや所持品を保証する機能ではありません。")+
      (scoreMessage?text(scoreMessage,"gold"):""));
  }
  function scorePanel(r){
    const profile=buildProfiles(db,x)[profileIndex],weights=scoreWeights(profile,scoreMode,r.w?.name||"");
    const total=artifactScore(b,weights);
    const modes=[["auto","運用別（図鑑）"],["crit","会心のみ"],["atk","攻撃力型"],["hp","HP型"],["def","防御力型"],["em","熟知型"],["er","チャージ型"]];
    const names=Object.values(pieces).map(v=>v[0]);
    const bodyRows=scoreRows.map((v,i)=>'<details class="score-piece"><summary>'+names[i]+' <span data-score-piece="'+i+'"></span></summary><div class="bgrid">'+subKeys.map(k=>'<label>'+subNames[k]+'<input type="number" min="0" max="'+fields[k][1]+'" step="any" inputmode="decimal" data-score-row="'+i+'" data-score-key="'+k+'" value="'+esc(v[k]||"")+'" '+(b[Object.keys(pieces)[i]]===k?'disabled title="メインと同じステータスは入力不可"':'')+'></label>').join("")+'</div></details>').join("");
    return section("聖遺物スコア計算機",
      sel("scoreMode","評価方式",modes,scoreMode)+
      '<p class="muted">評価対象：'+esc(subKeys.filter(k=>weights[k]).map(k=>subNames[k]).join("・")||"なし")+'</p>'+
      '<div class="score-metrics"><div>現在の入力合計・会心<strong id="score-current-cv">'+fmt(total.cv,1)+'</strong></div><div>運用別スコア<strong id="score-current-role">'+fmt(total.score,1)+'</strong></div></div>'+
      note("会心スコア＝会心率×2＋会心ダメージ。運用別は評価対象のみ加算：会心率×2、会心ダメージ・攻撃力%・HP%・防御力%×1、元素熟知×0.25。元素チャージ効率はチャージ型を選択した時のみ×1。メイン・武器・セット効果は除外。手動補正を合計欄に混ぜた場合はスコアにも含まれます。実数は既定の評価対象外です。チャージ必要量や反応条件は未判定。")+
      '<h4>部位ごとに計算（任意）</h4>'+note("ゲーム内のサブステータスを入力。数値は現在の画面内のみ保持し、反映すると5部位の合計で育成欄を置き換えます。")+
      bodyRows+'<div class="score-metrics"><div>入力合計・会心<strong id="score-draft-cv">0</strong></div><div>入力合計・運用別<strong id="score-draft-role">0</strong></div></div>'+
      '<button type="button" class="primary" data-score-apply>5部位の合計を育成に反映</button>');
  }
  function refreshScores(r=evaluate()){
    const cv=body.querySelector("#score-current-cv");if(!cv)return;
    const weights=scoreWeights(buildProfiles(db,x)[profileIndex],scoreMode,r.w?.name||"");
    const current=artifactScore(b,weights);
    cv.textContent=fmt(current.cv,1);body.querySelector("#score-current-role").textContent=fmt(current.score,1);
    const clean=scoreRows.map((v,i)=>Object.fromEntries(subKeys.map(k=>[k,b[Object.keys(pieces)[i]]===k?0:v[k]||0])));
    clean.forEach((v,i)=>{const q=artifactScore(v,weights);body.querySelector('[data-score-piece="'+i+'"]').textContent="会心 "+fmt(q.cv,1)+" / 運用 "+fmt(q.score,1);});
    const q=artifactScore(sumPieces(clean),weights);body.querySelector("#score-draft-cv").textContent=fmt(q.cv,1);body.querySelector("#score-draft-role").textContent=fmt(q.score,1);
  }
  function skillTab(r) {
    const opts = r.hits.map((h) => [
      h.id,
      (h.reaction ? "【" + h.reaction + "】" : "") +
        talentNames[h.index] +
        " ｜ " +
        h.name,
    ]);
    opts.push(["manual", "倍率を手動入力"]);
    const passives = [1, 2, 3, 4]
      .map((n) => descriptions[x.talent]?.["passive" + n])
      .filter((t) => t?.description)
      .map(
        (t) => text(t.name, "gold") + text(t.description.replaceAll("**", "")),
      )
      .join("");
    const arrow = "初期値";
    const candidates = r.hits.filter((h) => h.reaction);
    const current = inspect(team()).rx.map((e) => e.name);
    const shortcuts = [...new Set(candidates.map((h) => h.reaction))]
      .map(
        (rx) =>
          '<button class="rx-jump" data-rx="' +
          rx +
          '" aria-pressed="' +
          (r.special === rx) +
          '">' +
          rx +
          (current.includes(rx) ? " ✓" : "") +
          "</button>",
      )
      .join("");
    const chosen =
      (shortcuts
        ? '<div class="row">' +
          shortcuts +
          "</div>" +
          note("タップで対象の一撃を選択。✓ は編成内で起こせる反応です。")
        : "") +
      sel("hit", "試算する攻撃（1ヒット）", opts, r.hit.id) +
      (r.hit.reaction
        ? note(
            r.type +
              "元素・" +
              r.special +
              "扱い。発動条件は戦闘条件タブで確認できます。",
          )
        : row(
            sel("type", "ダメージ属性", [
              ["", "自動・" + r.autoType],
              ...record(damageTypes),
            ]),
            sel("kind", "適用するバフ", [
              ["", arrow + "・" + r.hit.kind],
              ...record(["通常", "重撃", "落下", "スキル", "爆発"]),
            ]),
          )) +
      (r.hit.id === "manual"
        ? row(sel("scale", "参照値", Object.entries(scales)), num("ratio")) +
          sel("specialManual", "計算方式", [
            ["", "通常のダメージ"],
            ...record(kinds),
          ])
        : text(formula(r), "gold")) +
      note(
        "一部の元素付与は戦闘条件で自動切替。手動指定を優先します。連撃・持続は1回分です。月・星の専用倍率は【反応名】付きの攻撃です。特殊攻撃は属性と区分を確認してください。",
      );
    return (
      recommendPanel() + section(
        "キャラクター",
        row(
          sel(
            "level",
            "レベル（突破後）",
            record(Object.keys(levelFactors).map(Number)),
          ),
          x.n === 62
            ? ""
            : sel(
                "c",
                "命ノ星座",
                cn.map((n, c) => [c, n]),
                x.c,
              ),
        ) +
          (preview[x.n] && (!db.talents[x.talent] || !db.chars.items[x.id])
            ? text(
                "先行収録 ・ Lv.90の表示値と星反応の倍率（Lv.1〜13）のみ。通常の攻撃は手動入力です。",
                "gold",
              ) +
              '<a target="_blank" rel="noopener" href="' +
              preview[x.n].source +
              '">参照した数値表 ↗</a>' +
              (b.level === 90
                ? check("customBase", "基礎値を手動で指定（突破補正も手入力）")
                : "")
            : "") +
          (!r.ch
            ? text(
                "このレベルの基礎値は手動設定です。武器を除く基礎値を入力してください。会心は初期値5%／50%を仮定します。",
                "warn",
              ) + row(num("baseHP"), num("baseATK"), num("baseDEF"))
            : note(
                "基礎攻撃力 " +
                  fmt(r.ch.atk, 1) +
                  " ＋ 武器 " +
                  fmt(r.ws?.atk || 0, 1) +
                  "　／　Lv.95・100は図鑑の成長曲線による参考値。",
              )),
      ) +
      (r.ts.every((t) => t.skill)
        ? section(
            "天賦レベル",
            row(
              ...r.ts.map((t, j) =>
                sel(
                  ["normal", "skill", "burst"][j],
                  talentNames[j],
                  range(cap(b.level)).map((n) => [
                    n,
                    "Lv." + n + (t.plus ? " → " + (n + t.plus) : ""),
                  ]),
                  t.base,
                ),
              ),
            ) +
              r.ts
                .map((t, j) =>
                  note(
                    t.skill.name +
                      "　Lv." +
                      t.lv +
                      (t.plus ? "（" + list(t.reasons) + "）" : ""),
                  ),
                )
                .join("") +
              (passives
                ? "<details><summary>固有天賦の説明</summary>" +
                  passives +
                  "</details>"
                : "") +
              (x.c && !db.consts[x.talent]
                ? note("命ノ星座の詳細は未収録です。")
                : x.c
                  ? "<details><summary>解放した命ノ星座</summary>" +
                    range(x.c)
                      .map((n) => {
                        let cs = db.consts[x.talent]?.["c" + n];
                        return cs
                          ? text(n + "凸 " + cs.name, "gold") +
                              text(cs.description.replaceAll("**", ""))
                          : "";
                      })
                      .join("") +
                    "</details>"
                  : "") +
              note(
                "天賦Lv.の加算は自動です。「戦闘条件」で発動状況を選択し、「計算内訳」で反映された効果を確認できます。説明のみ掲載の効果もあります。",
              ),
          )
        : note(
            "天賦倍率は未収録です。ゲーム内で確認した倍率を手動で入力できます。",
          )) +
      section("攻撃を選ぶ", chosen)
    );
  }
  const rec = (field) =>
    new Set(
      (db.builds[x.id]?.builds || [])
        .filter((v) => !x.trav || v.role.startsWith(x.e))
        .flatMap((v) => v[field].map((u) => u[0])),
    );
  function equipmentList(key,label,items,field){
    const fav=rec(field),ordered=items.slice().sort((a,b)=>Number(fav.has(b.id))-Number(fav.has(a.id))||gearRarity(b)-gearRarity(a)||a.name.localeCompare(b.name,"ja"));
    const selected=ordered.find(v=>v.id===b[key]);
    const caption=v=>(fav.has(v.id)?"おすすめ ・ ":"")+"★"+gearRarity(v)+(v.substat?" ・ "+v.substat:"");
    return '<div class="gear-picker"><div class="gear-label">'+esc(label)+'</div>'+gearItem(selected,"未装備",selected?caption(selected):"")+
      '<details><summary>画像から選ぶ・変更する</summary><label>装備を検索<input type="search" data-gear-search placeholder="名前・おすすめ・会心など" autocomplete="off"></label><div class="gear-options" role="group" aria-label="'+esc(label)+'">'+
      [null,...ordered].map(v=>{
        const id=v?.id||0,name=v?.name||"なし（装備を外す）",sub=v?caption(v):"";
        return '<button type="button" class="gear-option" data-gear-key="'+key+'" data-gear-id="'+id+'" data-gear-match="'+esc(name+" "+sub)+'" aria-pressed="'+(b[key]===id)+'">'+gearItem(v,name,sub)+'</button>';
      }).join("")+'</div><small class="gear-empty" hidden>該当する装備がありません。</small></details></div>';
  }
  function weaponTab(r) {
    const w = r.w;
    let html = equipmentList(
      "weapon",
      x.weapon + "のみ表示",
      db.weapons.filter((v) => v.type === x.weapon),
      "weapons",
    );
    if (w) {
      const count = w.effects.length;
      html += row(
        sel(
          "wl",
          "レベル（突破後）",
          record(range(db.weaponStats.items[w.id].promotion.at(-1).maxlevel)),
        ),
        count ? sel("refine", "精錬ランク", record(range(count))) : "",
      );
      html +=
        '<div class="row">' +
        gearThumb(w.icon,gearRarity(w)) +
        "<div><b>" +
        esc(w.name) +
        "</b><br>基礎攻撃力 " +
        fmt(r.ws.atk, 1) +
        "<br>" +
        esc(w.substat || "") +
        " " +
        (r.ws.key ? fmt(r.ws.bonus, 1) + (r.ws.key === "em" ? "" : "%") : "") +
        "</div></div>";
      const autoBond = w.id === 13512 && x.n === 96;
      if (autoBond)
        html += num("bond") + note("戦闘条件の命の契約と連動します。");
      if(w.combatEffects){for(const v of catalogueControls(w.combatEffects,w.combatLabels))html+=v.max?stack(v.key,v.label,v.max):check(v.key,v.label);html+=note("データ定義の効果を計算します。発動状態は手動指定。");}
      if (!w.combatEffects && !autoBond && weaponConditions[w.id])
        html += check("weaponOn", weaponConditions[w.id]);
      if (stackRules[w.id]) html += stack("stacks", ...stackRules[w.id]);
      if (!autoBond && secondConditions[w.id])
        html += check("weaponSecond", secondConditions[w.id]);
      if (secondStacks[w.id])
        html += stack("extraStacks", ...secondStacks[w.id]);
      if(w.id===15517)html+=note("星反応会心ダメージは星反応の攻撃にだけ反映。延長・エネルギー回復はスキル回しで手動管理。");
      if(w.id===12517)html+=note("強化は侍女の掟と両方ON。出場中の味方への星電導補正を計算。効果時間は手動管理。");
      if(w.dataNote)html+=note(w.dataNote);
      if (shieldWeapons.includes(w.id)) html += check("shield", "シールドあり");
      if (w.id === 12514) html += check("nightsoul", "夜魂の加護状態");
      if ([13507, 13514].includes(w.id)) html += check("offField", "待機中");
      if (w.id === 14402 || w.id === 15411)
        html += sel(
          "song",
          w.id === 14402 ? "登場時のテーマ曲" : "強化状態",
          (w.id === 14402
            ? ["なし", "叙唱・攻撃力", "詠唱・全元素", "間奏曲・元素熟知"]
            : ["なし", "夕暮", "流霞", "朝日"]
          ).map((v, i) => [i, v]),
        );
      if (r.energyTotal)
        html += note(
          "天賦データ上の元素エネルギー合計 " +
            r.energyTotal +
            "（記載のない仲間は除外）",
        );
      if ([15503, 12503, 11503, 12502, 14515].includes(w.id))
        html += note("味方への効果は対象キャラの「戦闘条件」で選択できます。");

      html +=
        text("追加反映　" + buffs(r.effects), "ok") +
        text(r.ref) +
        note(
          "基礎値・サブステータスと「追加反映」に表示された効果を計算。残りは戦闘条件から手動加算できます。",
        );
    }
    return recommendPanel()+section("武器と精錬", html);
  }
  function artifactTab(r) {
    let sets = row(
      equipmentList("setA", "セットA（2点）", db.sets, "artifacts"),
      equipmentList("setB", "セットB（2点）", db.sets, "artifacts"),
    );
    if (b.setA) sets += "<button data-four>同じセットを4点装備</button>";
    const single = [...new Set(r.art.filter(Boolean))];
    if ([15006, 15031].includes(r.set))
      sets += stack(
        "artifactStacks",
        r.set === 15006 ? "スキル使用回数" : "HP変動回数",
        3,
      );
    if (r.set === 15021) sets += stack("artifactStacks", "問答の層数", 4);
    if (r.set === 15035)
      sets += stack("artifactStacks", "命の契約の増減回数", 3);
    if (r.set === 15026)
      sets += check("artifactOn", "元素反応を起こしてから8秒以内");
    if (single.some((v) => v.id === 15038))
      sets += check("nightsoul", "夜魂の加護状態で出場中");
    if (r.set === 15038)
      sets += check("artifactOn", "出場中に夜魂値を消費後6秒以内");
    if (r.set === 15032) sets += check("offField", "待機中の追加効果あり");
    if ([15019, 15016].includes(r.set))
      sets += check("artifactOn", "スキル使用後の4セット効果が発動中");
    if (r.set === 14001) sets += auraSelect();
    if (r.set&&r.art[0]?.combatEffects4){for(const v of catalogueControls(r.art[0].combatEffects4,r.art[0].combatLabels))sets+=v.max?stack(v.key,v.label,v.max):check(v.key,v.label);}
    else if (setTriggers[r.set]) sets += check("artifactOn", setTriggers[r.set]);
    if(r.set===15049)sets+=note("星火の獲得・消費時間は手動管理。氷の会心率と星反応の追加会心率を分けて計算します。");
    if(r.set===15050)sets+=note("現在公開されている効果のみ計算します。");
    if (setStacks[r.set]) sets += stack("artifactStacks", ...setStacks[r.set]);
    if (r.set === 15034)
      sets += check("setExtra", "結晶シールド・月籠の追加効果あり");
    if (r.set === 15040)
      sets += sel("previousAttack", "直前6秒にダメージを与えた攻撃", [
        [0, "なし"],
        [1, "通常攻撃"],
        [2, "元素爆発"],
      ]);
    if (r.set === 15043) sets += check("offField", "待機効果が有効");
    if (r.set === 15044 && x.roles.includes("hex"))
      sets += check("setExtra", "魔女の課題クリア済み");
    if ([15041, 15042, 15043].includes(r.set))
      sets += note(
        "月兆 " +
          r.party.moons +
          "人 ・ 月輝明光 " +
          r.party.light +
          "種類。味方への効果は装備者の設定を編成に反映すると有効です。",
      );
    if (
      [15005, 15002, 15028, 15041, 15042, 15043, 15046, 15047, 15048].includes(
        r.set,
      )
    )
      sets += note(
        "月・星の補正は専用の一撃や「計算内訳」の反応別試算に含まれます。",
      );

    if (r.set === 15015) sets += check("shield", "シールドあり");
    sets +=
      text("追加反映　" + buffs(r.setEffects), "ok") +
      single
        .map(
          (a) =>
            "<details><summary>" +
            esc(a.name) +
            (r.set ? " ×4" : " ×2") +
            "</summary>" +
            gearThumb(gearIcon(a),gearRarity(a)) +
            text(a.effect2) +
            (r.set ? text(a.effect4) : "") +
            "</details>",
        )
        .join("") +
      note(
        "同じセットをA・Bに入れると4点。効果文のうち追加反映欄と戦闘条件で有効にしたものを計算します。",
      );
    const referenceSet=r.art.find(Boolean),pieceKeys={cup:"goblet",hat:"circlet"};
    const main=Object.entries(pieces).map(([k,[name,...opts]])=>{
      const piece=referenceSet?.pieces?.find(v=>v.key===(pieceKeys[k]||k));
      return '<div class="piece-card">'+gearThumb(piece?.icon,gearRarity(referenceSet))+sel(k,name,[["","未設定"],...opts.map(key=>[key,(fields[key]?.[0]||key+"ダメージ %")+" +"+mainStats[key]])])+'</div>';
    });
    return (
      recommendPanel()+section("セット効果", sets) +
      section(
        "メインステータス",
        note(
          "★5・強化+20の表示値を使う簡易設定。別の強化値は未設定にして下の合計欄に入力できます。",
        ) + note("部位画像は選択中のセットの参考です。各部位のセット所属は指定しません。") +
        '<button type="button" data-basic-main>花・羽を★5 +20に設定</button><div class="piece-list">'+main.join("")+'</div>',
      ) +
      section(
        "サブステータス・補正の合計",
        note(
          "上で設定したメインやセット効果は除きます。数値は5部位分の合計です。",
        ) +
          row(
            ...[
              "hpFlat",
              "hpPct",
              "atkFlat",
              "atkPct",
              "defFlat",
              "defPct",
              "em",
              "er",
              "cr",
              "cd",
            ].map(num),
            sel("panelElement", "追加属性", record(damageTypes)),
            num("panelBonus"),
          ),
      ) + scorePanel(r)
    );
  }
  function auraSelect() {
    return sel("aura", "氷付着・凍結状態", [
      ["", "なし"],
      ...record(["氷", "凍結"]),
    ]);
  }
  function battle(r) {
    const members = team().filter(Boolean),
      get = (n) => members.find((y) => y.n === n),
      set = (id) => members.some((y) => four(y === x ? b : y.build) === id);
    let conditions = [];
    if (r.keys.includes("氷") || r.set === 14001) conditions.push(auraSelect());
    if (r.keys.includes("岩") || r.set === 15015)
      conditions.push(check("shield", "シールドあり"));
    if (r.keys.includes("岩"))
      conditions.push(check("geoHit", "岩共鳴の耐性低下が発動済み"));
    if (r.keys.includes("草"))
      conditions.push(
        check("grass1", "草共鳴 ＋30 発動中"),
        check("grass2", "草共鳴 ＋20 発動中"),
      );
    if (get(32))
      conditions.push(check("bennett", "ベネットの領域内・攻撃力バフ有効"));
    if (get(89))
      conditions.push(
        num("fan") + note("テンション上限は無凸300、1凸以上400。0は爆発なし。"),
      );
    if (get(30)) conditions.push(check("jade", "鍾離の玉璋シールドで敵に接近"));
    if (
      get(112) &&
      (get(112) === x ? b.level : (get(112).build?.level ?? 90)) >= 60
    )
      conditions.push(check("chef", "エスコフィエの耐性低下が発動中"));
    if (
      get(90) &&
      (get(90) === x ? b.level : (get(90).build?.level ?? 90)) >= 20
    )
      conditions.push(
        check("chev", "シュヴルーズの過負荷後・元素条件を満たす時"),
      );
    if (get(25)?.c >= 2)
      conditions.push(check("waterSword", "行秋2凸・剣雨命中後"));
    if (members.some((y) => y !== x && y.build?.weapon === 14302))
      conditions.push(check("dragon", "龍殺しの英傑譚から交代"));
    if (set(15007)) conditions.push(check("noble", "旧貴族4・爆発後"));
    if (set(15017)) conditions.push(check("mill", "千岩4・スキル命中後"));
    if (set(15025)) conditions.push(check("deep", "深林4・草耐性低下中"));
    if (set(15002)) conditions.push(check("vv", "翠緑4・対象元素を拡散済み"));
    if (x.n === 46)
      conditions.push(
        check("huTao", "胡桃のスキル発動中"),
        check("low", "胡桃のHPが50%以下"),
      );
    if (x.n === 2)
      conditions.push(
        check("ayaka", "霰歩で敵に氷を付着した後"),
        check("ayakaSkill", "スキル後6秒以内・通常と重撃を強化"),
      );
    if (x.n === 52) conditions.push(stack("resolve", "願力（元素爆発）", 60));
    if (x.n === 114)
      conditions.push(stack("skirk", "死川渡り（通常・元素爆発）", 3));
    if (x.n === 87)
      conditions.push(check("fullHp", "HP80%以上で水元素ダメージ+30%"));
    if (x.n === 87)
      conditions.push(
        stack("dragonLayers", "遺龍の栄光・反応で獲得した層数", 3),
      );
    const additions = r.controls.map(({ key, name, max }) =>
      max ? stack(key, name, max) : check(key, name),
    );
    if (x.n === 96)
      additions.unshift(
        num("bond") + note("30%以上で赤死の宴。攻撃直前の割合を入力します。"),
      );
    if (x.n === 89 && x.c >= 2)
      additions.unshift(
        num("overflowFan") +
          note("テンション400時に超過分をHP上限に変換します。"),
      );
    if (set(10007)) conditions.push(check("instructor", "教官4・反応後8秒"));
    if (set(15014) && "炎水氷雷".includes(r.type))
      conditions.push(check("petra", "磐岩4・対象の欠片取得か月結晶後"));
    if (set(15037) && r.type !== "物理")
      conditions.push(
        sel("scrollBuff", "絵巻4・対象元素に有効な効果", [
          [0, "なし"],
          [1, "通常 +12%"],
          [2, "夜魂分のみ +28%"],
          [3, "両方 +40%"],
        ]),
      );
    const lunar = inspect(team()).rx.filter((v) => kinds.includes(v.name));
    const specials = [];
    if (r.special === "星電導")
      specials.push(
        stack(
          "polar",
          "極星フィールドの元素力（前の4秒間の氷・雷付着回数）",
          12,
        ),
      );
    if (r.special === "月開花" && x.n === 119)
      specials.push(sel("dew", "消費する草露", record([1, 2, 3])));
    if (x.n === 126 && r.hit.name.includes("翔ける霊駒") && r.special)
      specials.push(check("taiyin", "太陰降の4秒以内"));
    if (x.n === 122 && r.party.stage === 2)
      specials.push(check("flameVeil", "偽りの帳3層到達・更新後8秒"));
    if (x.n === 125) specials.push(stack("moonCrit", "誘月の層数", 3));
    if (x.n === 136)
      specials.push(stack("stormCrit", "ビーコン生成後の強化層数", 4));
    if (get(119))
      specials.push(
        check("laumaRes", "ラウマ・スキル命中後の草／水耐性低下"),
        check("laumaActive", "ラウマ・スキル後20秒（満照で月開花の会心強化）"),
        check("hymn", "ラウマ・蒼の讃歌を消費"),
      );
    if (get(125))
      specials.push(check("moonDomain", "コロンビーナ・月の領域内"));
    if (get(127) && r.special === "月結晶")
      specials.push(check("nightingale", "イルーガ・夜鳴鶯の歌を消費"));
    if (get(130)) specials.push(check("lumi", "リンネア・ルミの近くの敵"));
    if (get(147))
      specials.push(check("anchor", "ダニカ・輝映中の雷の錨に近い敵"));
    if (get(149))
      specials.push(check("annaBurst", "アナスターシャ・新世界への強化中"));
    if (x.n === 150) specials.push(check("odetteBurst", "雪鳥の夢の効果中"));
    if (
      lunar.some(
        (v) =>
          ["月感電", "月結晶", "星拡散"].includes(v.name) && v.es.includes(x.e),
      )
    )
      specials.push(
        check(
          "participates",
          "反応の合算に参加（このキャラが付着・起動した場合）",
        ),
      );
    const options = compatible(r.type);
    return (
      section(
        "敵と反応",
        row(
          num("enemy"),
          num("res"),
          r.special
            ? ""
            : sel(
                "reaction",
                "反応を起こす一撃",
                [["", "なし"], ...record(options)],
                r.rx,
              ),
        ) +
          note(
            r.special
              ? "月・星の一撃には通常のダメージバフと敵防御を適用しません。"
              : "選択した属性で起こせる増幅・激化を試算。敵への事前付着を仮定し、編成外の元素も指定できます。",
          ) +
          (r.rx && !inspect(team()).rx.some((v) => v.name === r.rx)
            ? text(
                "編成内でこの反応を起こせません。必要な付着や発動条件が揃った場合の参考値です。",
                "warn",
              )
            : "") +
          (r.special
            ? num("shred")
            : row(num("shred"), num("reduce"), num("ignore"))),
      ) +
      (specials.length || r.special || lunar.length
        ? section(
            "月反応・星反応",
            specials.join("") +
              row(num("specialBase"), num("specialFlat"), num("elevate")) +
              note(
                "手動分だけを追加。実数加算は専用の一撃のみ。反応参加者の合算は計算内訳で確認できます。",
              ),
          )
        : "") +
      (additions.length
        ? section(
            "固有天賦・凸・仲間の支援",
            note(
              "この一撃に有効な条件を選択。仲間の育成設定を参照し、割合で共有された熟知の再配布は除外します。",
            ) + additions.join(""),
          )
        : "") +
      section(
        "共鳴・天賦・装備の発動条件",
        note(
          "自動適用される常時効果は計算内訳に表示。未設定の仲間はLv.90、天賦8、武器なしで参照します。",
        ) +
          conditions.join("") +
          (!conditions.length ? note("切替対象の条件なし") : ""),
      ) +
      section(
        "追加の補正",
        (r.special
          ? num("reactionBonus")
          : row(num("dmg"), num("flat"), num("reactionBonus"))) +
          note(
            "Ver.0.20で自動反映する効果が増えました。以前の編成で手動加算した効果が「計算内訳」にもある場合は、重複する分を手入力から除いてください。",
          ),
      )
    );
  }
  function explanation(r) {
    const v = r.value;
    const groups = eventEstimates(db, team(), x, b, inspect(team()).rx);
    const groupHtml = groups.length
      ? section(
          "参加者ごとの月・星反応",
          note(
            "付着に参加した同元素の仲間を含む1回分。会心の全組み合わせで高い順に100%、50%、1/12、1/12を合算します。上の一撃には足しません。",
          ) +
            groups
              .map(
                ({ name, label, type, rows, missing, total }) =>
                  '<details class="rx-result"><summary>' +
                  name +
                  " ・ " +
                  label +
                  "<strong>" +
                  type +
                  "　" +
                  (total ? "期待値 " + fmt(total.avg) : "保留") +
                  "</strong></summary>" +
                  (total
                    ? text(
                        "全員非会心 " +
                          fmt(total.normal) +
                          " ／ 全員会心 " +
                          fmt(total.crit),
                        "gold",
                      )
                    : text(
                        missing.length
                          ? missing.join("・") + "の参加者が必要です。"
                          : "参加者の基礎値が未収録です。",
                        "warn",
                      )) +
                  rows
                    .map((z) =>
                      text(
                        z.name +
                          " Lv." +
                          z.level +
                          " ・ 熟知" +
                          fmt(z.stats.em) +
                          " ／ 個別期待値 " +
                          (z.manual ? "未収録" : fmt(z.value.avg)),
                      ),
                    )
                    .join("") +
                  "</details>",
              )
              .join("") +
            note(
              "初期耐性と手入力の耐性低下はこの画面の値、装備と発動設定は各参加者の値です。未設定はLv.90・武器なし。参加は戦闘条件で変更できます。",
            ) +
            (groups.some((g) => g.name === "星拡散")
              ? note(
                  "星の嵐は生成後3秒間に星拡散を3回起こすと強化。通常と強化は別ケースです。",
                )
              : "") +
            (groups.some((g) => g.name === "月結晶")
              ? note(
                  "月結晶3回で月籠が共鳴。水を付着した人と、水付着中に岩で起動した人を選択してください。",
                )
              : ""),
        )
      : "";
    const data = v
      ? (r.special
          ? [
              [
                "参照値",
                formula(r) +
                  " × " +
                  fmt(r.multiplier, 3) +
                  " → " +
                  fmt(v.source, 2),
              ],
              ["反応係数", "×" + fmt(v.coefficient, 3)],
              ["基礎ボーナス", "+" + fmt(v.baseBonus, 3) + "%"],
              ["熟知補正", "+" + fmt(v.mastery * 100, 2) + "%"],
              ["反応ボーナス", "+" + fmt(v.bonus, 2) + "%"],
              ["実数加算", "+" + fmt(v.flat, 2)],
              ["ダメージ向上", "+" + fmt(v.elevate, 2) + "%"],
              ["耐性補正", "×" + fmt(v.resist, 4)],
              ["会心期待補正", "×" + fmt(1 + (v.chance * r.stats.cd) / 100, 4)],
            ]
          : [
              [
                "基礎値",
                formula(r) +
                  (r.multiplier !== 1
                    ? " × 固有倍率 " + fmt(r.multiplier, 5)
                    : "") +
                  " ＋ 加算 " +
                  fmt(r.flat, 2) +
                  " → " +
                  fmt(v.base, 2),
              ],
              ["激化加算", "＋" + fmt(v.extra, 2)],
              ["ダメージバフ", "×" + fmt(1 + r.bonus / 100, 4)],
              ["蒸発・溶解", "×" + fmt(v.amp, 4)],
              [
                "防御補正",
                "×" +
                  fmt(v.defense, 4) +
                  "（低下 " +
                  fmt(r.reduce, 1) +
                  "%・無視 " +
                  fmt(Math.min(100, r.ignore), 1) +
                  "%）",
              ],
              [
                "耐性補正",
                "×" +
                  fmt(v.resist, 4) +
                  "（実効耐性 " +
                  fmt(b.res - r.shred, 1) +
                  "%）",
              ],
              [
                "会心期待補正",
                "×" +
                  fmt(
                    1 +
                      (Math.max(0, Math.min(100, r.stats.cr)) * r.stats.cd) /
                        10000,
                    4,
                  ),
              ],
            ]
        )
          .map(
            ([k, t]) =>
              '<div class="b-factor"><b>' +
              k +
              "</b><span>" +
              t +
              "</span></div>",
          )
          .join("")
      : r.locked
        ? "発動条件が未達です。"
        : "基礎値か天賦倍率が未設定です。";
    const reactions = inspect(team())
      .rx.map((v) => v.name)
      .filter((n) => transform[n]);
    const extra = reactions
      .map((n) => {
        const el = transform[n][1];
        const bonus =
          (r.set === 15006 && ["過負荷", "燃焼", "烈開花"].includes(n)) ||
          (r.set === 15005 &&
            ["過負荷", "感電", "超電導", "超開花"].includes(n))
            ? 40
            : r.set === 15002 && n.endsWith("拡散")
              ? 60
              : 0;
        return (
          '<div class="line">' +
          n +
          "（" +
          el +
          "）<b>" +
          fmt(
            transformative(
              n,
              b.level,
              r.stats.em,
              b.res - b.shred,
              bonus + b.reactionBonus + extraSetBonus(n, r.set, b),
            ),
          ) +
          "</b></div>"
        );
      })
      .join("");
    return (
      section(
        "1ヒットの計算過程",
        data +
          note(
            r.special
              ? "（参照値 × 反応係数 × 基礎補正 ×（1＋熟知補正＋反応ボーナス）＋実数加算）× 向上補正 × 会心補正 × 耐性補正。通常のダメージバフや防御補正は対象外。"
              : "（基礎値＋激化加算）× バフ × 増幅反応 × 防御補正 × 耐性補正。会心率は0〜100%に制限。会心不可の場合は会心値を表示しません。",
          ),
      ) +
      section(
        "反映した補正",
        text(equipment(r, b)) +
          text("武器追加効果　" + buffs(r.effects)) +
          text("セット追加効果　" + buffs(r.setEffects)) +
          (r.notes.length
            ? '<div class="effect-notes"><b>共鳴・天賦・チーム効果</b>' +
              r.notes.map((n) => text(n, "ok")).join("") +
              "</div>"
            : note("共鳴・天賦・チーム効果なし")) +
          note(
            "キャラ・武器の基礎値と突破、武器サブ、選択した聖遺物ステータスと手入力値を含みます。未表示のパッシブ・凸・装備効果は未計算。",
          ),
      ) +
      groupHtml +
      (extra
        ? section(
            "劇変反応の単発参考値",
            note(
              "編成で可能な反応に、選択中のレベルと熟知を当てた別計算です。実際の起爆可否は未判定。各反応の耐性には手動入力の初期耐性と低下量だけを使い、直接攻撃には合算しません。",
            ) + extra,
          )
        : "") +
      section(
        "計算範囲と資料",
        note(
          "月開花と星電導の反応単独にはダメージがありません。専用天賦は攻撃一覧から選択。この画面は単発試算です。1周の火力は編成の「スキル回し」で確認できます。複数体・一部固有効果は未対応。実測DPSではありません。",
        ) +
          '<div class="row"><a target="_blank" rel="noopener" href="https://library.keqingmains.com/combat-mechanics/damage/damage-formula">KQM Damage Formula</a><a target="_blank" rel="noopener" href="https://wikiwiki.jp/genshinwiki/ダメージ計算式">原神 Wiki* 計算式</a><a target="_blank" rel="noopener" href="https://kamigame.jp/genshin/page/127720787359581690.html">元素共鳴一覧</a></div>',
      )
    );
  }
  function render(reset = false) {
    const r = evaluate();
    header(r);
    const y = body.scrollTop;
    body.innerHTML = [skillTab, weaponTab, artifactTab, battle, explanation][
      tab
    ](r);
    refreshScores(r);
    body.scrollTop = reset ? 0 : y;
    body
      .querySelectorAll("img:not([data-gear-url])")
      .forEach((img) => (img.onerror = () => (img.hidden = true)));
    $("b-tabs").innerHTML = typeLabels
      .map(
        (v, j) =>
          '<button data-btab="' +
          j +
          '" aria-pressed="' +
          (j === tab) +
          '">' +
          v +
          "</button>",
      )
      .join("");
  }
  function update(e) {
    if(e.target.hasAttribute?.("data-gear-search")){
      const q=e.target.value.normalize("NFKC").toLocaleLowerCase("ja").trim(),picker=e.target.closest(".gear-picker");
      let count=0;
      picker.querySelectorAll(".gear-option").forEach(button=>{
        button.hidden=!button.dataset.gearMatch.normalize("NFKC").toLocaleLowerCase("ja").includes(q);
        if(!button.hidden)count++;
      });
      picker.querySelector(".gear-empty").hidden=count!==0;
      return;
    }
    const el=e.target;
    if(el.dataset.scoreRow!==undefined){
      if(!el.validity.valid)return;
      scoreRows[+el.dataset.scoreRow][el.dataset.scoreKey]=Number(el.value||0);
      refreshScores();return;
    }
    const k=el.dataset.b;
    if(!k)return;
    if(k==="recProfile"){profileIndex=Number(el.value);scoreMessage="";render();return;}
    if(k==="recMode"){gearMode=el.value;render();return;}
    if(k==="scoreMode"){scoreMode=el.value;render();return;}
    const value =
      el.type === "checkbox"
        ? el.checked
        : typeof b[k] === "number" || k === "c"
          ? Number(el.value)
          : el.value;
    if (el.type === "number" && !el.validity.valid) {
      if (e.type === "change") el.reportValidity();
      return;
    }
    if (k === "c") x = { ...x, c: value };
    else b[k] = value;
    if (k === "weapon") {
      b.refine = 1;
      b.stacks = 0;
      b.weaponOn = false;
      b.extraStacks = 0;
      b.weaponSecond = false;
      b.song = 0;
      b.wl = db.weaponStats.items[value]?.promotion.at(-1).maxlevel || 90;
    }
    if (k === "setA" || k === "setB") {
      b.artifactOn = false;
      b.artifactStacks = 0;
      b.setExtra = false;
      b.previousAttack = 0;
    }
    if (k === "customBase" && !value) {
      b.baseATK = 0;
      b.baseHP = 0;
      b.baseDEF = 0;
    }
    if (k === "hit") {
      b.type = "";
      b.kind = "";
    }
    if (k === "hit" || k === "type") b.reaction = "";
    if (k === "level")
      for (let v of ["normal", "skill", "burst"])
        b[v] = Math.min(b[v], cap(b.level));
    if (k === "fan") b.fan = Math.round(value);
    if (el.type === "number") {
      if (e.type === "change") el.value = b[k];
      const r=evaluate();header(r);refreshScores(r);
    } else render();
  }
  body.oninput = update;
  body.onchange = (e) => {
    if (e.target.type === "number") update(e);
  };
  dialog.onclick = (e) => {
    const el = e.target.closest("button");
    if (!el) return;
    if (body.querySelector(":invalid")) {
      body.querySelector(":invalid").reportValidity();
      return;
    }
    if(el.dataset.rec){
      const used=new Set(p.filter((v,j)=>j!==i&&v?.build?.weapon).map(v=>v.build.weapon));
      const r=recommendGear(db,x,{index:profileIndex,mode:gearMode,part:el.dataset.rec,current:b,used});
      if(!r){scoreMessage="対応する候補がありません。";render();return;}
      b=r.build;scoreMessage="おすすめ装備を設定しました。"+r.notes.join(" ");
      render();return;
    }
    if(el.hasAttribute("data-score-apply")){
      const clean=scoreRows.map((v,i)=>Object.fromEntries(subKeys.map(k=>[k,b[Object.keys(pieces)[i]]===k?0:v[k]||0])));
      const sum=sumPieces(clean);
      if(!Object.values(sum).some(Boolean)&&!confirm("すべて0の合計で現在のサブステータスを置き換えますか？"))return;
      if(Object.entries(sum).some(([k,v])=>v>fields[k][1])){alert("合計が入力可能範囲を超えています。");return;}
      Object.assign(b,sum);render();return;
    }
    if(el.dataset.gearKey){
      update({target:{dataset:{b:el.dataset.gearKey},type:"select-one",value:el.dataset.gearId}});
      return;
    }
    if(el.hasAttribute("data-basic-main")){
      b.flower="hpFlat";b.plume="atkFlat";render();return;
    }
    if (el.dataset.rx) {
      const h = evaluate().hits.find((h) => h.reaction === el.dataset.rx);
      if (!h) return;
      b.hit = h.id;
      b.kind = "";
      b.type = "";
      b.reaction = "";
      render();
      return;
    }
    if (el.dataset.btab != null) {
      tab = +el.dataset.btab;
      render(true);
    }
    if (el.hasAttribute("data-four")) {
      b.setB = b.setA;
      b.artifactOn = false;
      b.artifactStacks = 0;
      b.setExtra = false;
      b.previousAttack = 0;
      render();
    }
    if (el.id === "b-reset") {
      b = { ...defaults };
      render(true);
    }
    if (el.id === "b-apply") {
      const validated = sanitize(b);
      dialog.close();
      apply({ ...x, build: validated });
    }
  };
  render(true);
  dialog.showModal();
}
