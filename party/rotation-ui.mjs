import {
  actions,
  example,
  fresh,
  keepMembers,
  maxSteps,
  maxGroups,
  comparisonTeam,
  nationalExample,
  planOf,
  simulate,
  step,
  usable,
  lengthOf,
} from "./rotation.mjs?v=0.33";
const seconds = (v) => (v == null ? "未収録" : v + "秒");
const val = (n) => (n == null ? "—" : Math.round(n).toLocaleString("ja-JP"));
export const outline = (plan) =>
  plan?.steps?.length
    ? "スキル回し　" +
      plan.steps.length +
      "行動 ／ " +
      seconds(lengthOf(plan.steps))
    : "";
export function rotationEditor(
  root,
  { members, loadData, display, pic, color, esc, notify, applyComparison },
) {
  let plan = fresh(),
    selected = 0,
    data,
    result,
    cursor = 0,
    clock = null;
  const $ = (sel) => root.querySelector(sel);
  function stop() {
    clearInterval(clock);
    clock = null;
    if ($("[data-rot=play]")) $("[data-rot=play]").textContent = "▶ 再生";
  }
  function reset(value) {
    stop();
    plan = value ? planOf(value, members()) : fresh();
    selected = cursor = 0;
  }
  function prune() {
    const updated = keepMembers(plan, members());
    if (updated.steps.length !== plan.steps.length) {
      reset(updated);
      notify("編成から外れたキャラの行動を取り除きました。");
    }
  }
  function render(typing = false) {
    stop();
    if (root.hidden) return;
    const p = members(),
      team = usable(p);
    if (!team.length)
      return display(
        root.id,
        '<div class="panel"><h2>スキル回しを組む</h2><p>戦闘データのあるキャラを選択してください。</p><button data-open="archive">おすすめ編成から始める</button></div>',
      );
    if (!data) {
      root.innerHTML =
        '<p role="status">天賦の時間と育成設定を読み込んでいます…</p>';
      loadData()
        .then((d) => {
          data = d;
          render();
        })
        .catch(() => {
          root.innerHTML =
            '<button data-rot="retry">データの取得に失敗しました。再試行</button>';
        });
      return;
    }
    result = simulate(data, p, plan);
    const { rows, length, extra, conflicts, unknown } = result;
    selected = Math.min(Math.max(0, selected), Math.max(0, rows.length - 1));
    const r = rows[selected];
    cursor = r?.start || 0;
    const status = result.unmet
      ? "条件未達 " + result.unmet + "件"
      : conflicts
        ? "CT不足 " + conflicts + "件"
        : extra
          ? "次の周まで ＋" + seconds(extra)
          : unknown
            ? "CT未収録 " + unknown + "件"
            : "次の周も再使用可";
    const toolbar =
      '<div class="line"><h2>スキル回し</h2><div class="row"><button data-rot="sample">順番の例を作る</button>' +
      (r ? '<button data-rot="clear">消去</button>' : "") +
      (nationalExample(p)?'<button data-rot="national">雷電ナショナル参考ローテ</button>':"") +
      "</div></div>";
    const picker =
      '<div class="rt-pick">' +
      team
        .map(
          (x) =>
            "<div " +
            color(x) +
            '><div class="rt-who">' +
            pic(x) +
            "<b>" +
            esc(x.name) +
            '</b></div><div class="rt-actions">' +
            ["N", "E", "Q"]
              .map(
                (a, i) =>
                  '<button data-rot="add" data-actor="' +
                  esc(x.key) +
                  '" data-action="' +
                  a +
                  '" aria-label="' +
                  esc(x.name) +
                  "の" +
                  actions[a] +
                  'を追加">' +
                  ["通常", "スキル", "爆発"][i] +
                  "</button>",
              )
              .join("") +
            "</div></div>",
        )
        .join("") +
      "</div>";
    const add =
      toolbar +
      picker +
      '<div class="line"><small>タップで末尾に追加。間隔の初期値2秒は仮置きです。</small><button data-rot="wait">＋ 待機</button></div><div class="line"><small>比較用：未育成のみ、図鑑のおすすめ★4優先・R1・聖遺物メイン（サブなし）</small><button data-rot="comparison-build" '+(comparisonTeam(data,team).length?"":"disabled")+'>比較用装備を一括設定</button></div>';
    const rules =
      '<details class="rt-guide"><summary>時間とダメージの読み方</summary><p>間隔は次の行動までの時間です。最後の間隔も1周に含めます。例は支援役から順にスキルと爆発を並べた編集用の案です。実際の動作時間や交代時間に合わせて調整してください。</p><p>タイムラインのNは通常系、Eは元素スキル、Qは元素爆発、CTはクールタイムです。魈・クレー・八重神子・ナヴィア・ヴァレサと、夜蘭・スクロース・アンバー・甘雨・申鶴・白朮・リネット・閑雲・藍硯の凸チャージを反映します。回復は順番に進みます。未対応キャラは1回分の近似です。2周目は1周目と同じCTで全行動を再確認します。未収録は判定外です。風共鳴とベネットの固有天賦、香菱4凸と行秋2凸の継続延長を反映します。長押しなど発動終了後から始まるCTは、CT開始までの秒数を入力してください（例：夜蘭の疾走終了時）。タルタリヤは近接継続時間でCTを試算します。アンバー4凸と万葉1凸のCT短縮、万葉1凸の爆発によるスキルCTリセットにも対応。祭礼等の確率リセット、連続再発動やその他の特殊短縮は未対応です。エネルギー収支を有効にすると、登録ヒットの粒子・西風・雷電Qを近似計算します。爆発不足でも火力は条件付きで維持し、別欄で不足量を表示します。</p><p>育成の設定を使い、各行動の開始時に選んだ一撃が当たると仮定します。登録したヒットは指定時刻に動的バフを再計算します。継続攻撃や追撃の実際の発生回数、敵の付着、設置時保持は対応済み攻撃のベネット・旧貴族のみ反映します。手動の属性・バフ区分・蒸発や激化は育成と同じ一撃のときに引き継ぎます。違う一撃は自動属性・反応指定なしです。</p><p>時間連動を有効にすると、ベネットの攻撃力支援、夜蘭の出場バフ、鍾離の長押しシールドと耐性低下、フリーナの設定済みテンション、先行収録のアナスターシャの慈愛爆発、ダニカの設定済みの錨、旧貴族4の効果を後続の行動に適用します。発動の瞬間を含む最初の一撃は対象外です。その他の条件は育成の設定を使用します。表示する継続時間は天賦上の参考値で、交代や被弾による解除は含みません。</p><a href="https://library.keqingmains.com/combat-mechanics/cooldowns" target="_blank" rel="noopener">KQM・クールタイムの資料 ↗</a></details>';
    let content = '<div class="panel">' + add + "</div>";
    if (r) {
      const board =
        '<div class="panel rt-board"><div class="line"><div><small>1周の計画　' +
        rows.length +
        '行動</small><strong class="rt-time">' +
        seconds(length) +
        '</strong></div><div class="rt-status"><b class="' +
        (result.unmet || conflicts || extra || unknown ? "warn" : "ok") +
        '">' +
        status +
        "</b>" +
        (extra && !conflicts && !result.unmet
          ? '<button data-rot="extend">末尾で待つ</button>'
          : "") +
        "</div></div>" +
        (unknown
          ? "<small>CT未収録の" +
            unknown +
            "件は再使用判定から除外しています。</small>"
          : "") +
        '<div class="rt-tracks">' +
        team.map((x) => lane(x, rows, length)).join("") +
        "</div>" +
        '<div class="rt-transport"><button data-rot="play">▶ 再生</button><input type="range" id="rt-seek" min="0" max="' +
        length +
        '" step="0.001" aria-label="経過時間"><output id="rt-now"></output></div><div id="rt-live"></div>' +
        '<label class="rt-check"><input type="checkbox" data-field="auto" ' +
        (plan.auto ? "checked" : "") +
        "> 効果時間を一撃の試算に反映</label><label class=\"rt-check\"><input type=\"checkbox\" data-field=\"autoHits\" "+(plan.autoHits?"checked":"")+"> 未設定の攻撃を自動推定</label><label class=\"rt-check\"><input type=\"checkbox\" data-field=\"autoReactions\" "+(plan.autoReactions?"checked":"")+"> 元素反応を自動判定（試験版）</label><label class=\"rt-check\"><input type=\"checkbox\" data-field=\"energyCheck\" "+(plan.energyCheck?"checked":"")+"> 元素エネルギー収支を検証</label>"+(plan.autoReactions?select("initialAura","敵の初期付着（1U）",[["","なし"],...["炎","水","氷","雷","草"].map(e=>[e,e])],plan.initialAura||""):"")+"<small>ベネット・夜蘭・鍾離・フリーナ・雷電E・先行収録のアナスターシャ・旧貴族4に対応。その他は育成で設定。</small></div>";
      const queue =
        '<div class="panel rt-list"><h3>行動順</h3><div class="rt-scroll">' +
        rows
          .map(
            (q) =>
              '<button data-rot="pick" data-i="' +
              q.i +
              '" aria-pressed="' +
              (q.i === selected) +
              '" ' +
              (q.x ? color(q.x) : "") +
              "><small>" +
              seconds(q.start) +
              "</small><span>" +
              esc(q.x?.name || "待機") +
              "</span><b>" +
              (q.x ? actions[q.s.act] : seconds(q.s.span)) +
              "</b>" +
              (q.condition
                ? "<em>条件未達</em>"
                : q.delay
                  ? "<em>CTが" + seconds(q.delay) + "不足</em>"
                  : q.nextGap
                    ? "<em>次の周で" + seconds(q.nextGap) + "不足</em>"
                    : "") +
              "</button>",
          )
          .join("") +
        "</div></div>";
      content +=
        board + damageSummary(result) + energySummary(result.energy) +
        '<div class="rt-edit">' +
        queue +
        inspector(r, team, p) +
        "</div><p><small>上の「編成を保存」で行動順と時間も保存されます。</small></p>";
    } else
      content +=
        '<div class="panel"><h3>最初の行動を選びましょう</h3>スキルと爆発の順番、支援の残り時間、次の周までの待ち時間を確認できます。</div>';
    // Replacing the focused field on blur cancels the next tap on touch devices.
    if (typing && r) {
      const next = document.createElement("template");
      next.innerHTML = content;
      for (const selector of [
        ".rt-board",
        ".rt-list",
        ".rt-inspector h3",
        ".rt-times",
        ".rt-dmg-summary",
        ".rt-energy",
        ".rt-energy-note",
        ".rt-group-note",
        ".rt-snapshot-note",
      ]) {
        const replacement = next.content.querySelector(selector);
        if (replacement) $(selector)?.replaceWith(replacement);
      }
      const snapInput=$('[data-field="snapshotOffset"]');
      if(snapInput){snapInput.max=Math.max(0,r.s.span-.001);if(document.activeElement!==snapInput)snapInput.value=r.s.snapshotOffset??"";}
      const releaseInput = $('[data-field="release"]');
      if (releaseInput) {
        releaseInput.max = r.x?.n === 33 && r.s.act === "E" ? Math.min(30,r.s.span) : r.s.span;
        if (document.activeElement !== releaseInput) releaseInput.value = r.s.release ?? "";
      }
      for (const [i,g] of (r.s.events||[]).entries()) {
        const el=$('[data-field="event-'+i+'-interval"]');
        if(el&&document.activeElement!==el) el.value=g.interval;
      }
      for (const k of ["cd", "duration"]) {
        const input = $('[data-field="' + k + '"]');
        if (input) input.placeholder = seconds(r[k]);
      }
    } else display(root.id, content + rules);
    if (r) {
      const sc = $(".rt-scroll"),
        item = sc.querySelector("[aria-pressed=true]");
      sc.scrollTop = item.offsetTop - (sc.clientHeight - item.offsetHeight) / 2;
      seek(cursor);
    }
  }
  function lane(x, rows, length) {
    return (
      '<div class="rt-lane" ' +
      color(x) +
      "><span>" +
      esc(x.name) +
      "</span><div>" +
      rows
        .filter((q) => q.x === x)
        .map(
          (q) =>
            '<button data-rot="pick" data-i="' +
            q.i +
            '" aria-label="' +
            esc(x.name) +
            " " +
            seconds(q.start) +
            " " +
            actions[q.s.act] +
            '" aria-pressed="' +
            (q.i === selected) +
            '" class="' +
            (q.condition ? "<em>条件未達</em>" : q.delay ? "rt-bad" : "") +
            '" style="left:' +
            (100 * q.start) / length +
            "%;width:" +
            (100 * q.s.span) / length +
            '%">' +
            q.s.act +
            "</button>",
        )
        .join("") +
      "<i></i></div></div>"
    );
  }
  const select = (key, label, values, v) =>
    "<label>" +
    label +
    '<select data-field="' +
    key +
    '">' +
    values
      .map(
        ([id, name]) =>
          '<option value="' +
          esc(id) +
          '" ' +
          (v === id ? "selected" : "") +
          ">" +
          esc(name) +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const input = (key, label, value, hint, max = 120) =>
    "<label>" +
    label +
    '<input type="number" inputmode="decimal" data-field="' +
    key +
    '" min="' +
    (key === "span" ? ".1" : "0") +
    '" step="0.001" max="' + max + '" value="' +
    (value ?? "") +
    '" placeholder="' +
    esc(hint || "") +
    '"></label>';
  function energySummary(e) {
    if(!e)return "";
    return '<div class="panel rt-energy"><h3>元素エネルギー収支・2周検証</h3><p><b>'+ (!e.checks.length?"爆発の検証対象なし":e.conditional?"エネルギー不足 "+e.missing+"回":"登録済み爆発は期待値上で発動可") +'</b> ／ 1周 '+seconds(e.period)+'</p><small>初期満タン、粒子平均数・西風確率の期待値。CT待機込み。足りない爆発は不足分を仮補充して予定行動を維持するため、火力は発動できた場合の条件付き試算です。</small>'+
    '<div class="rt-energy-grid">'+e.members.map(m=>'<div><b>'+esc(m.name)+'</b><small>ER '+val(m.er)+'% ／ 爆発 '+val(m.capacity)+'</small><small>2周目回復 '+val(m.second.particle+m.second.flat)+' ／ 消費 '+val(m.second.spent)+'</small><small>粒子 '+val(m.second.particle)+' ／ 固定 '+val(m.second.flat)+' ／ あふれ '+val(m.second.wasted)+'</small><div class="rt-dmg-bar"><i style="width:'+Math.min(100,m.second.spent?100*(m.second.particle+m.second.flat)/m.second.spent:0)+'%"></i></div><small>必要ER目安 '+(m.required===null?"—":val(m.required)+"%")+' ／ 不足 '+val(m.second.shortage)+'</small></div>').join("")+'</div>'+
    (e.unverified.length?'<p class="warn">未確認の粒子生成 '+e.unverified.length+'行動。手動入力で補完してください。</p><small>'+esc(e.unverified.map(n=>n.name+"・"+n.reason).join(" ／ "))+'</small>':"")+
    e.notes.map(n=>'<small>'+esc(n)+'</small>').join(" ")+
    '<details><summary>爆発発動チェック（'+e.checks.length+'件）</summary><div class="rt-aura-log">'+e.checks.map(c=>'<div><b>'+c.cycle+'周目 '+seconds(c.time)+' '+esc(c.name)+'</b><small>'+val(c.before)+' / '+c.cost+' ／ '+(c.missing>1e-7?"不足 "+val(c.missing):"発動可")+'</small></div>').join("")+'</div></details>'+
    '<details><summary>粒子・固定回復ログ（'+e.log.length+'件）</summary><div class="rt-aura-log">'+e.log.map(l=>'<div><b>'+seconds(l.time)+' '+esc(l.label)+'</b><small>'+ (l.type==="particle"?val(l.count)+"個 "+esc(l.element)+" ／ 受取 "+esc(l.catcher):"固定回復 "+val(l.value))+'</small><small>'+esc(l.gains.map(g=>g.name+" +"+val(g.gain)).join(" ／ "))+'</small></div>').join("")+'</div></details><small>必要ER目安は2周目の回復量から逆算（現在の固定回復・粒子生成を維持）。回復あふれ・タイミング・未対応の武器/凸/敵ドロップで変動します。実戦保証ではありません。</small></div>';
  }
  function damageSummary(v) {
    const d=v.damage;
    const show=d.dps!==null;
    const messages=[...d.issues];
    if(v.energy?.conditional)messages.push("エネルギー不足あり：表示DPSは爆発が全て使えた場合の条件付き試算です。");
    if(d.bare.length) messages.push("武器未設定："+d.bare.join("・"));
    if(d.unbuilt.length) messages.push("育成未設定："+d.unbuilt.join("・"));
    if(d.failures) messages.push("CT・入力・倍率に要確認の行動："+d.failures+"件");
    if(d.configured<d.actions) messages.push("未設定・要確認の行動があります。部分DPSを表示し、全体DPSは保留します。");
    if(d.autoReactions){
      messages.push("付着 "+d.applications+"回 ／ ICD "+d.icdHits+"回 ／ 付着未確認・複合未対応 "+d.unknownApplications+"回");
      if(d.unsupportedReactions)messages.push("未対応の反応："+d.unsupportedReactions+"回。");
      if(d.manualReactions)messages.push("手動指定 "+d.manualReactions+"ヒット：倍率優先・付着は自動モデルを維持。");
    }
    if(d.snapshotHits||d.dynamicHits||d.unverifiedHits) messages.push("設置時保持 "+d.snapshotHits+"ヒット ／ 命中時更新 "+d.dynamicHits+"ヒット ／ 保持仕様未確認 "+d.unverifiedHits+"ヒット");
    if(d.autoCount) messages.push("自動候補 "+d.autoCount+"行動 ／ 要確認 "+d.reviewCount+"行動。全命中・時刻近似のシナリオです。");
    return '<div class="panel rt-dmg-summary"><div class="line"><h3>1ローテーション火力</h3><small>直接攻撃＋独立反応の参考値</small></div><div class="rt-dmg-metrics"><div><small>'+ (show&&!d.autoReactions?"登録ヒット総ダメージ":"集計済みの部分ダメージ") +'</small><strong>'+val(d.hits.length?d.total:null)+'</strong></div><div><small>'+ (d.autoReactions?"直接攻撃＋対応反応の参考DPS":"参考DPS（1周）") +'</small><strong>'+val(d.dps)+'</strong>'+(d.dps===null&&d.partialDps!==null?'<small>集計分DPS '+val(d.partialDps)+'</small>':"")+'</div><div><small>CT待機込み参考DPS</small><strong>'+val(d.cycleDps)+'</strong></div><div><small>設定済み行動 / 登録ヒット</small><strong>'+d.configured+'/'+d.actions+' ／ '+d.hits.length+'</strong></div></div>'+
      messages.map(m=>'<p class="warn">'+esc(m)+'</p>').join("")+
      '<small>単体・会心期待値。登録または自動推定した命中を集計。比較用装備のサブステータスは0。エネルギーは別の収支検証（不足によるダメージ削除なし）。未対応追撃は未自動化。反応自動は単体・近似。過負荷・感電・超電導・拡散・開花系の追加ダメージを集計。燃焼・凍結・特殊反応や未確認付着は未完全対応。設置時保持は対応済み攻撃のベネット・旧貴族のみ。草原核は範囲内、着弾即時の仮定。</small>'+
      (d.autoReactions?'<div class="rt-reactions"><h4>元素反応の内訳</h4><p>直接ダメージ '+val(d.directTotal)+' ／ 独立反応 '+val(d.reactionTotal)+'</p><p>草原核 '+d.coreStats.created+'個生成 ／ '+d.coreStats.converted+'個変換 ／ 残り '+d.coreStats.remaining+'個 ／ ダメージ上限 '+d.coreStats.suppressed+'回</p><p>'+esc(Object.entries(d.reactionDamageCounts).map(([n,v])=>n+" "+v+"ヒット").join(" ／ ")||"独立反応なし")+'</p><details><summary>独立反応ダメージログ（'+d.reactionHits.length+'件）</summary><div class="rt-transform-log">'+d.reactionHits.map(h=>'<div>'+seconds(h.time)+' '+esc(h.name+" "+h.reaction)+' '+val(h.value)+'（熟知 '+val(h.em)+'）</div>').join("")+'</div></details><p>'+esc(Object.entries(d.reactionCounts).map(([n,v])=>n+" "+v+"回").join(" ／ ")||"反応なし")+'</p>'+d.reactionOwners.map(o=>'<small>'+esc(o.name+"・"+o.reaction+" "+o.count+"回")+'</small>').join(" ")+'<details><summary>命中順・付着ログ（'+d.hits.length+'件）</summary><div class="rt-aura-log">'+d.hits.map(h=>'<div><b>'+seconds(h.time)+' '+esc(h.name)+'</b><small>'+esc(h.hit+" ／ "+(h.reaction||"反応なし")+" ／ "+(h.aura?.status||"")+" ／ "+(h.aura?.before||"")+" → "+(h.aura?.after||""))+'</small></div>').join("")+'</div></details></div>':"")+
      (d.total>0?'<div class="rt-dmg-bars">'+d.members.map(m=>'<div><div class="line"><b>'+esc(m.name)+'</b><span>'+val(m.total)+' ／ '+(100*m.total/d.total).toFixed(1)+'%</span></div><div class="rt-dmg-bar"><i style="width:'+100*m.total/d.total+'%"></i></div></div>').join("")+'</div>':"")+'</div>';
  }
  function groups(r) {
    const gs=r.s.events;
    const suggestion=r.proposal;
    const snap=r.snapshot;
    const opts=r.meta.hits.map(h=>[h.id,h.name]);
    const html=(gs||[]).map((g,i)=>{
      const k="event-"+i+"-";
      const options=opts.some(([id])=>id===g.hit)?opts:[...opts,[g.hit,"倍率未収録"]];
      const numeric=(prop,label,value,max,step,min=0)=>'<label>'+label+'<input type="number" inputmode="decimal" data-field="'+k+prop+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
      return '<div class="rt-dmg-group"><div class="line"><b>ヒット '+(i+1)+'</b><button data-rot="event-remove" data-i="'+i+'">削除</button></div>'+
        select(k+"hit","使用する倍率",options,g.hit)+
        '<div class="rt-fields">'+numeric("count","命中回数",g.count,60,1,1)+numeric("offset","発動から何秒後",g.offset,120,.001)+numeric("interval","命中間隔（秒・同時は0）",g.interval,120,.001)+'</div>'+
        select(k+"reaction","反応（自動優先・手動上書き）",[["","自動ON時に判定"],["なし","反応なし固定"],["蒸発","蒸発"],["溶解","溶解"],["草激化","草激化"],["超激化","超激化"]],g.reaction)+'</div>';
    }).join("");
    return '<div class="rt-dmg-editor"><h3>ローテーションに加えるヒット</h3><small>発動後の秒数は次の行動を越えても可。命中回数・間隔を実際の回しに合わせて入力。倍率の異なる攻撃は別々に登録します。</small>'+
      (snap?'<div class="rt-snapshot"><h4>設置時ステータス保持</h4><small>対象：'+esc(snap.names.join("・"))+'</small>'+input("snapshotOffset","保持する時刻（発動から秒）",r.s.snapshotOffset,"0・発動開始の近似",Math.max(0,r.s.span-.001))+'<label class="rt-check"><input type="checkbox" data-field="snapshotDynamic" '+(r.s.snapshotDynamic?"checked":"")+'> この行動を命中時更新にする（比較用）</label><p class="rt-snapshot-note"><small>'+ (r.snapshotBuffs?"保持時刻 "+seconds(snap.time)+" ／ ベネット "+(r.snapshotBuffs.bennett?"有効":"なし")+" ／ 旧貴族 "+(r.snapshotBuffs.noble?"有効":"なし"):"時間連動OFFまたは命中時更新")+'</small></p></div>':"")+
      (suggestion?'<div class="rt-group-note"><p><small>'+esc(suggestion.note)+'</small></p><small>候補 '+suggestion.groups.reduce((n,g)=>n+g.count,0)+'ヒット'+(suggestion.review?' ／ 要確認':'')+'</small><button data-rot="accept-proposal" '+(!suggestion.groups.length&&suggestion.review?"disabled":"")+'>候補を手動欄にコピー</button></div>':"")+
      html+'<div class="row"><button data-rot="event-add" '+(!opts.length||(gs||[]).length>=maxGroups?"disabled":"")+'>＋ ヒット登録</button><button data-rot="event-none">ダメージなし</button><button data-rot="event-clear">未設定に戻す</button></div>'+
      '<div class="rt-group-note"><small>'+(gs===undefined?(r.generated?"自動集計："+val(r.eventDamage):"未設定"):gs.length===0?"ダメージなしを指定済み":"この行動の登録ダメージ："+val(r.eventDamage))+'</small>'+ (r.eventIssues||[]).map(m=>'<p class="warn">'+esc(m)+'</p>').join("")+'</div></div>';
  }
  function inspector(r, team, p) {
    const { x, s, meta, hit, result: calc } = r;
    const controls =
      '<div class="rt-controls">' +
      [
        ["prev", "↑ 前へ", r.i === 0],
        ["next", "↓ 後へ", r.i === result.rows.length - 1],
        ["copy", "複製"],
        ["delete", "削除"],
      ]
        .map(
          ([key, label, disabled]) =>
            '<button data-rot="' +
            key +
            '" ' +
            (disabled ? "disabled" : "") +
            ">" +
            label +
            "</button>",
        )
        .join("") +
      "</div>";
    let html =
      '<div class="line"><h3>' +
      (r.i + 1) +
      "番目　" +
      seconds(r.start) +
      "〜" +
      seconds(r.end) +
      "</h3>" +
      (x ? '<button data-build="' + p.indexOf(x) + '">育成</button>' : "") +
      "</div>" +
      controls;
    if (r.condition)
      html += '<div class="rt-error">' + esc(r.condition) + "</div>";
    if (r.delay)
      html +=
        '<div class="rt-error">CTがあと' +
        seconds(r.delay) +
        '残るため、この行動の効果と試算を保留します。<button data-rot="fix">直前に待機を追加</button></div>';
    html +=
      '<div class="rt-fields">' +
      (x
        ? select(
            "key",
            "キャラ",
            team.map((a) => [a.key, a.name]),
            s.key,
          ) + select("act", "行動", Object.entries(actions).slice(0, 3), s.act)
        : "") +
      input("span", "次までの間隔（秒）", s.span) +
      (meta?.cds.length > 1
        ? select(
            "mode",
            "発動の区分",
            meta.cds.map((m, i) => [i, m.label + " " + seconds(m.value)]),
            s.mode,
          )
        : "") +
      "</div>";
    if (x) {
      html +=
        "<small>" +
        esc(meta.name) +
        "　Lv." +
        meta.level +
        (r.energy ? " ／ 必要エネルギー " + r.energy : "") +
        "</small>";
      if (meta.early)
        html +=
          "<small>先行収録の時間です。特殊な時間停止や封印は未判定です。</small>";
      if (s.act !== "N")
        html +=
          '<div class="rt-fields">' +
          input("cd", "CT（秒）", s.cd, seconds(r.cd)) +
          input("duration", "継続（秒）", s.duration, seconds(r.duration)) +
          input("release", r.x?.n === 33 && s.act === "E" ? "近接継続時間（秒）" : "CT開始まで（秒）", s.release, r.x?.n === 33 && s.act === "E" ? "入力必須（自動CT）" : "0秒・即時近似", r.x?.n === 33 && s.act === "E" ? Math.min(30,s.span) : s.span) +
          '</div><small class="rt-times">空欄は自動。CT ' +
          seconds(r.cd) +
          " ／ " +
          esc(meta.durationLabel) +
          " " +
          seconds(r.duration) +
          (result.wind ? " ／ 風共鳴あり" : "") +
          (r.timingNote ? " ／ " + r.timingNote : "") + (r.reset ? " ／ スキルCTリセット" : "") +
          (r.charges ? " ／ チャージ " + r.charges.before + "→" + (r.condition ? r.charges.before : r.charges.after) + "/" + r.charges.count + (r.charges.recovery.length && !r.condition ? " ／ 回復予定 " + r.charges.recovery.map(seconds).join("・") + "（周の開始から）" : "") : "") +
          "</small>";
      if (plan.auto && team.some((a) => [30, 32].includes(a.n)))
        html +=
          '<label class="rt-check"><input data-field="field" type="checkbox" ' +
          (s.field ? "checked" : "") +
          "> 鼓舞エリア内・HP条件達成／玉璋シールドの範囲内</label>";
      html += select(
        "hit",
        "試算する一撃",
        [
          ["", "自動" + (!s.hit && hit ? "・" + hit.name : "")],
          ["-", "試算しない"],
          ...meta.hits.map((h) => [
            h.id,
            (h.reaction ? "【" + h.reaction + "】" : "") + h.name,
          ]),
          ...(s.hit && s.hit !== "-" && !hit
            ? [[s.hit, "選択した一撃は未収録"]]
            : []),
        ],
        s.hit,
      );
      if (calc?.value) {
        html +=
          '<div class="rt-hit"><small>' +
          esc(hit.name) +
          " ／ " +
          esc(calc.type) +
          (calc.rx ? "・" + esc(calc.rx) : "") +
          '</small><div class="line"><b>1ヒット期待値</b><strong>' +
          val(calc.value.avg) +
          "</strong></div><small>非会心 " +
          val(calc.value.normal) +
          "　会心 " +
          val(calc.value.crit) +
          (calc.w ? " ／ "+esc(calc.w.name) : " ／ 武器なし") +
          "</small><small>攻撃力 "+val(calc.stats.atk)+" ／ HP "+val(calc.stats.hp)+" ／ 防御力 "+val(calc.stats.def)+" ／ 会心率 "+Number(calc.stats.cr.toFixed(1))+"% ／ 会心ダメージ "+Number(calc.stats.cd.toFixed(1))+"%</small>" + (!x.build ? '<p class="warn">育成未設定：武器・聖遺物なしの基礎値です。「育成」で装備を設定してください。</p>' : "") +
          (calc.notes.length
            ? "<details><summary>反映した効果</summary>" +
              calc.notes.map((n) => "<p>" + esc(n) + "</p>").join("") +
              "</details>"
            : "") +
          "</div>";
      } else if (!r.delay && !r.condition && s.hit !== "-")
        html +=
          '<p class="warn">試算保留。対象の一撃、基礎値、発動条件を確認してください。</p>';
    }
    if(plan.energyCheck){
      const notes=result.energy?.unverified.filter(q=>q.row===r.i)||[];
      html+='<div class="rt-snapshot"><h4>エネルギー入力</h4><div class="rt-fields">'+
        (x&&s.act==="E"?input("particleCount","粒子数（自動上書き）",s.particleCount,"空欄で自動",60):"")+
        input("particleDelay","粒子受取まで（秒）",s.particleDelay,"0.7",5)+
        input("neutralParticles","追加無色粒子",s.neutralParticles,"0",60)+
        (x?input("flatEnergy","本人の固定回復",s.flatEnergy,"0",120):"")+
        '</div><small class="rt-energy-note">'+esc(notes.map(n=>n.reason).join(" ／ ")||"生成は登録された命中に連動。手動粒子は行動開始時の生成として扱います。")+'</small></div>';
    }
    if (x) html += groups(r);
    return '<div class="panel rt-inspector">' + html + "</div>";
  }
  function seek(t) {
    cursor = Math.min(t, result.length);
    const now = result.rows.find((r) => r.start <= cursor && cursor < r.end);
    $("#rt-seek").value = cursor;
    $("#rt-now").textContent = cursor.toFixed(1) + "秒";
    $(".rt-tracks").style.setProperty(
      "--pos",
      (100 * cursor) / result.length + "%",
    );
    const effects = result.activeAt(cursor);
    $("#rt-live").innerHTML =
      "<strong>" +
      esc(
        now
          ? now.x
            ? now.x.name +
              " ・ " +
              actions[now.s.act] +
              (now.condition ? "（条件未達）" : now.delay ? "（CT不足）" : "")
            : "待機"
          : "1周終了",
      ) +
      "</strong><div>" +
      (effects
        .map(
          (a) =>
            '<span class="tag">' +
            esc(a.label) +
            "　残り" +
            Math.ceil((a.end - cursor) * 10 - 1e-7) / 10 +
            "秒</span>",
        )
        .join("") || "<small>継続中の効果なし</small>") +
      "</div>" +
      (result.damage.hits.length?'<small>経過ダメージ '+val([...result.damage.hits,...result.damage.reactionHits].filter(h=>h.time<=cursor).reduce((n,h)=>n+h.value,0))+' ／ '+val(result.damage.total)+'</small>':"");
  }
  function edit(fn, typing = false) {
    const draft = planOf(plan, members()),
      old = selected;
    try {
      fn(draft, draft.steps);
      if (draft.steps.length > maxSteps) throw Error("1周は48行動までです。");
      plan = planOf(draft, members());
    } catch (e) {
      selected = old;
      notify(e.message);
    }
    render(typing);
  }
  root.addEventListener("input", (e) => {
    const el = e.target,
      k = el.dataset.field;
    if (el.id === "rt-seek") {
      stop();
      seek(+el.value);
      return;
    }
    if (
      el.type !== "number" ||
      !k ||
      !el.validity.valid ||
      (k === "span" && !el.value)
    )
      return;
    edit((draft, steps) => {
      const s = steps[selected];
      const group = k.match(/^event-(\d+)-(count|offset|interval)$/);
      if (group) {
        if (el.value==="") return;
        s.events[+group[1]][group[2]]=+el.value;

        return;
      }
      if (["particleCount","particleDelay","neutralParticles","flatEnergy"].includes(k)&&el.value==="")delete s[k];
      else if (k === "snapshotOffset" && el.value === "") delete s.snapshotOffset;
      else if (k === "release" && el.value === "") delete s.release;
      else s[k] = el.value === "" ? null : +el.value;
      if (k === "span" && s.release > s.span) s.release = s.span;
      if(k==="span"&&s.snapshotOffset>=s.span)s.snapshotOffset=Math.max(0,Math.round((s.span-.001)*1000)/1000);
    }, true);
  });
  root.addEventListener("change", (e) => {
    const el = e.target,
      k = el.dataset.field;
    if (!k) return;
    if (!el.validity.valid || (k === "span" && !el.value)) {
      notify("間隔は0.1〜120秒、CT・継続時間は0〜120秒、CT開始までは行動間隔以内で指定してください。");
      render();
      return;
    }
    if (el.type === "number") return;
    edit((draft, steps) => {
      const s = steps[selected];
      const group=k.match(/^event-(\d+)-(hit|reaction)$/);
      if (group) s.events[+group[1]][group[2]]=el.value;
      else if (k === "auto") draft.auto = el.checked;
      else if(k==="autoHits")draft.autoHits=el.checked;
      else if(k==="autoReactions")draft.autoReactions=el.checked;
      else if(k==="energyCheck")draft.energyCheck=el.checked;
      else if(k==="initialAura")draft.initialAura=el.value;
      else if(k==="snapshotDynamic")s.snapshotDynamic=el.checked;
      else if (k === "key" || k === "act")
        steps[selected] = step(
          k === "key" ? el.value : s.key,
          k === "act" ? el.value : s.act,
          s.span,
        );
      else if (k === "field") s.field = el.checked;
      else if (k === "hit") s.hit = el.value;
      else {
        s[k] = el.value === "" ? null : +el.value;
        if (k === "mode") {
          s.cd = s.duration = null;
          delete s.release;
          delete s.snapshotOffset;
          delete s.snapshotDynamic;
          delete s.particleCount;
          s.hit = "";
          delete s.events;
        }
      }
    });
  });
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rot]");
    if (!btn) return;
    const { rot, actor, action, i } = btn.dataset;
    if (rot === "retry") return render();
    if (rot === "comparison-build") {
      const changes=comparisonTeam(data,members());
      if(changes.length) applyComparison(changes);
      return;
    }
    if (rot === "play") {
      if (clock) return stop();
      if (cursor >= result.length) seek(0);
      const origin = performance.now() - cursor * 1000;
      btn.textContent = "Ⅱ 停止";
      clock = setInterval(() => {
        seek((performance.now() - origin) / 1000);
        if (cursor >= result.length || root.hidden) stop();
      }, 100);
      return;
    }
    if(rot==="national"){
      if(plan.steps.length&&!confirm("現在の回しを参考ローテーションで置き換えますか？"))return;
      reset(nationalExample(members()));render();return;
    }
    if (rot === "clear" || rot === "sample") {
      if (
        plan.steps.length &&
        !confirm(
          rot === "clear"
            ? "スキル回しを消去しますか？"
            : "現在のスキル回しを例で置き換えますか？",
        )
      )
        return;
      reset();
      if (rot === "sample") {plan.steps = example(members());plan.autoHits=true;plan.energyCheck=true;}
      render();
      return;
    }
    edit((draft, steps) => {
      const r = result.rows[selected];
      if(rot==="accept-proposal"&&r.proposal&&(!r.proposal.review||r.proposal.groups.length)){
        steps[selected].events=r.proposal.groups.map(g=>({...g}));
      }
      if (rot === "event-add") {
        const hit=r.hit||r.meta?.hits[0];
        if(!hit) throw Error("倍率が未収録です。");
        (steps[selected].events??=[]).push({hit:hit.id,count:1,offset:0,interval:1,reaction:""});
      }
      if(rot==="event-remove") steps[selected].events.splice(+i,1);
      if(rot==="event-none") steps[selected].events=[];
      if(rot==="event-clear") delete steps[selected].events;
      if (rot === "pick") selected = +i;
      if (rot === "add" || rot === "wait" || rot === "extend") {
        if (rot === "wait" && !steps.length)
          throw Error("先にキャラの行動を追加してください。");
        const span =
          rot === "extend"
            ? Math.min(120, Math.max(0.1, result.extra))
            : rot === "wait"
              ? 1
              : 2;
        steps.push(step(actor, action || "W", span));
        selected = steps.length - 1;
      }
      if (rot === "fix") {
        steps.splice(selected, 0, step("", "W", Math.min(120, Math.max(0.1, r.delay))));
        selected++;
      }
      if (rot === "delete") {
        steps.splice(selected, 1);
        if (steps.every((s) => s.act === "W")) steps.length = 0;
      }
      if (rot === "copy") {
        steps.splice(selected, 0, { ...steps[selected] });
        selected++;
      }
      if (rot === "prev" || rot === "next") {
        const j = selected + (rot === "prev" ? -1 : 1);
        [steps[j], steps[selected]] = [steps[selected], steps[j]];
        selected = j;
      }
    });
  });
  return { get: () => plan, render, reset, prune, stop };
}
