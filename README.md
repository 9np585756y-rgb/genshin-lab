# genshin-lab
自分専用の原神攻略Wiki・編成研究サイト
## Ver.0.44　研究室

[GACHA LAB](wish.html) ・ [公式映像室](media.html) ・ [RELATION LAB](relation.html) ・ [WORLD LAB](world.html) ・ [COLLECTION LAB](collection.html) ・ [開発履歴・仕様・引き継ぎ](docs/labs.md)


[公式映像室](https://9np585756y-rgb.github.io/genshin-lab/media.html) は図鑑のキャラIDで検索できます。トレーラーとエピソードの本編をキャラPVに分類。実戦紹介、解説、衣装PVを区別しています。登録時は data/official-media.json を更新し、node tests/media.mjs を実行してください。

## PARTY LAB Ver.0.16

Open [PARTY LAB](https://9np585756y-rgb.github.io/genshin-lab/party.html?v=0.20) on Pages or serve this directory over HTTP. No build is needed.

- `party.html?team=team-001` loads an archive team. `party.html?character=10000002` starts with one member.
- `data/characters.json` and `data/teams.json` remain the shared rosters. All selections use string avatar IDs. Traveler variants and dolls each share a duplicate-prevention key.
- Run `node party/prepare.cjs` after changing Japanese character, talent stat or build data. Commit the regenerated `party/performance.json`. Ver.7.3 fallback entries reference the [official release](https://genshin.hoyoverse.com/ja/news/detail/168359).
- `party/profiles.mjs` defines typical role tags, conversions, and restricted passives. Verify against the in-repo Japanese talent/constellation data and the sources linked on the page. `party/rules.mjs` applies conditional roles, counts and interactions. Register new effects explicitly. The gauges count heuristics, never measured damage.
- `party/planner.mjs` samples eligible teams and evaluates substitutions. Strict element checks are selection rules for randomization only. The manual editor permits off-condition experiments.
- `party/storage.mjs` validates version 1 JSON and persists local parties. Each entry has a name and four nullable member records with id, element, c (0–6) and lock. Import appends only after validating the entire payload.
- Use `node tests/party.mjs` to check the roster, all archived lineups, special conditions, selection constraints, and JSON round trips. Refresh module query strings together when releasing a patch.

## Ver.0.17 — builds and hit estimates

Use 育成 on a party slot. 編成に反映 updates the working party and 編成を保存 creates a persistent snapshot. The optional member property `build` extends the existing v1 JSON without migrating or deleting old parties. Unconfigured support characters use Lv.90, talent 8 and no weapon. The default opponent is Lv.90 with 10% resistance. Level breakpoints assume ascension.

- `party/build.mjs` defines validated input defaults, reaction level factors, and resonance information.
- `party/damage.mjs` reads the existing character, weapon, artifact, talent and constellation data. It decomposes multi-hit rows, handles typed scaling terms and conditionally applies supported effects. Each output is one hit. Transformative damage is shown separately. No rotation or measured DPS is implied.
- `party/workbench.mjs` and `party/workbench.css` provide the per-slot editor and result summaries.
- Run `node tests/party.mjs` and `node tests/damage.mjs`. The latter checks formulas, breakpoints, compatibility with old JSON, roster and data coverage. A finite output is a structural check, not validation of every combat interaction.
- References consulted 2026-12-17 include [KQM](https://library.keqingmains.com/combat-mechanics/damage/damage-formula), [原神 Wiki*](https://wikiwiki.jp/genshinwiki/ダメージ計算式), [resonances](https://kamigame.jp/genshin/page/127720787359581690.html), and [artifact stats](https://wikiwiki.jp/genshinwiki/聖遺物/データと研究).

## Ver.0.18 — effects and party support

- Run `node tests/traits.mjs` in addition to both suites above. It includes C0/C6 hit enumeration, weapon refinement checks, additive vs multiplicative damage, conditional support and old save compatibility.
- `party/traits.mjs` defines condition fields, character and team rules. Conditions apply to the selected hit. The contributing member's own build supplies their stats. A second, isolated calculation excludes recursive transfers. No timing, rotation, hit history, or snapshot simulation is implied. Only the listed effects are applied. Do not re-enter automatic effects in the manual fields.
- `party/weapons.mjs` maps selected refinement text to individual stat effects and stack limits. Recheck percentage positions after refreshing the Japanese data. An effect in one case does not establish complete weapon coverage.
- Sources include the in-repo Japanese talent, constellation and weapon descriptions, [KQM damage formula and conversion rules](https://library.keqingmains.com/combat-mechanics/damage/damage-formula), [Bennett](https://library.keqingmains.com/bennett/), [Xilonen](https://keqingmains.com/q/xilonen-quickguide/), [Arlecchino](https://keqingmains.com/q/arlecchino-quickguide/) and [Furina](https://keqingmains.com/furina/).

## Ver.0.19 — 月・星反応と新キャラの追加

「育成」→「天賦」の反応名から専用の一撃を選び、「戦闘条件」で発動状態を指定します。「計算内訳」では参加者の装備・元素熟知・会心を使った雷雲、月籠1基、星拡散の試算も確認できます。これらを一撃の期待値に足していません。月開花と星電導の反応発生時に単独ダメージはありません。天賦・装備の条件、付着順、対象数、発動回数はゲーム内で確認してください。

- [ダメージ計算式](https://wikiwiki.jp/genshinwiki/ダメージ計算式) と [KQM](https://library.keqingmains.com/combat-mechanics/damage/damage-formula) を参照。専用式と付着参加者の集計は `party/reactions.mjs`、追加の聖遺物効果は `party/sets.mjs` に分離しています。詳しい効果の値は図鑑の日本語データに基づきます。
- 装備者側の4セット発動状態を保存すると、月輝明光と星反応のチーム強化は他の枠にも反映されます。発動中の同名効果は一度だけ加算。全装備・全固有効果のシミュレーションは未対応です。

### 新キャラを追加する手順

1. 公式発表を確認してから、必要なら `party/overrides.json` のダニカの例に沿ってキャラIDと `profile` を記入します。画像が未確認なら `iconKey` は省略できます。下記の最初の2行で確認・反映すると図鑑と編成に追加されます。役割や倍率を推測する必要はありません。
2. [genshin-db](https://github.com/theBowja/genshin-db) の日本語データが揃ったら、下記のパスと対象IDを置き換えて実行します。初回から直接取り込むこともできます。複数人は `--id` を繰り返します。外部データからの書き込みは指定した公開済みIDに限定します。
3. 確認済みの項目だけ `profile` と同じ階層に記入します。`roles` は profiles.mjs のタグ配列、`specials` は変換可能な反応名の配列、`blessing` は専用基礎ボーナスの [参照値のキー, 1ポイントごとの百分率, 上限の百分率] です。複雑な条件は rules.mjs と traits.mjs に個別実装します。任意の先行数値は出典を添えて preview.mjs に登録します。
4. 変更差分と取り込み漏れを確認してテストします。公開前に追加キャラの詳細、アイコン、装備選択、凸の倍率、過去の保存編成をブラウザでも確認します。

```sh
node party/sync.mjs
node party/sync.mjs --write
node party/sync.mjs --source ../genshin-db/src/data
node party/sync.mjs --source ../genshin-db/src/data --id 10000147 --id 10000149 --write
git diff --stat
for test in intake party damage traits reactions; do node "tests/$test.mjs" || exit 1; done
```

Node.js 20以上を推奨。引数なしの監査は、先行値があっても正式な成長曲線や天賦等が欠けているキャラを報告します。既存の図鑑レコードや手動設定を保持し、欠けているレコードと画像URLを補います。既存倍率の訂正や効果の変更には別途レビューが必要です。外部データの自動巡回や無人公開は行いません。

## Ver.0.20 — スキル回し

[雷電ナショナルで開く](https://9np585756y-rgb.github.io/genshin-lab/party.html?v=0.20&team=team-027&tab=rotation) →「順番の例を作る」。最初の2秒間隔は編集用の仮置きです。キャラごとのボタンで行動を追加できます。行動をタップすると、次までの秒数・継続時間・再使用間隔・試算する一撃を調整できます。タイムラインを再生するか、スライダーで残り時間を確認してください。

- `party/rotation.mjs` が天賦から時間を読み取り、開始時を含み終了時を含まない区間で判定します。使用不可の行動は効果を発生させません。2周目の待機秒数は、各行動の最終使用から次周の初使用までに足りない秒数の最大値です。CTは1回分として扱います。複数チャージ・祭礼のリセット・状態終了から数えるCTなどは手動調整が必要です。
- `party/rotation-ui.mjs` と `party/rotation.css` が編集画面を担当します。1編成につき48行動まで。待機を含む行動の間隔は0.1〜120秒です。図鑑に時間のない行動はCT判定を保留します。手動で0秒を指定するとその制約を外せます。
- `party/storage.mjs` は従来の保存形式の各編成に任意の rotation を追加します。新旧両方を読み込めます。キャラが編成から外れたときは、そのキャラの行動を編集中のプランから外します。枠の並べ替えでは維持します。
- 一撃は既存の育成計算を呼び出します。支援は発動後の行動から有効です。ベネット、夜蘭、鍾離の長押し、フリーナ、旧貴族4、先行収録のダニカ・アナスターシャの一部に時間判定があります。対応外の条件は育成設定に従います。粒子、付着、交代制限、モーション、継続ヒットとスナップショットの再現、周回の総火力やDPSは未実装です。
- 参照先は図鑑の天賦・凸・装備データ、[KQMのCT仕様](https://library.keqingmains.com/combat-mechanics/cooldowns)、[聖遺物](https://library.keqingmains.com/equipment/artifacts)、[ダニカ](https://gamewith.jp/genshin/article/show/565500)、[アナスターシャ](https://gamewith.jp/genshin/article/show/565492)です。

開発を再開するときは main と公開中のバージョンを照合し、下記でテストを実行します。公開後に実際のブラウザでも操作と旧保存データの読み込みを確認してください。

```sh
for test in tests/*.mjs; do node "$test" || exit 1; done
```

## Ver.0.21 — チャージ回復

夜蘭・スクロースの1凸は元素スキル2チャージ。使用した順に回復し、行動の詳細で使用前後の残数と回復予定を確認できます。CT開始までの秒数は任意入力（旧JSONでは即時の近似）。夜蘭の長押しなどは終了までの時間を指定します。2周目は1周目のCTを固定して再生し、必要な末尾待機を求めます。その他の複数チャージ、祭礼、短縮の特殊条件、エネルギー収支は未対応。

参照: [KQM CT](https://library.keqingmains.com/combat-mechanics/cooldowns)、[夜蘭](https://keqingmains.com/q/yelan-quickguide/)、[スクロース](https://keqingmains.com/q/sucrose-quickguide/)、[夜蘭長押し](https://wikiwiki.jp/genshinwiki/夜蘭)。

### Ver.0.21 追加検証

- チャージ対応を14キャラに拡張。基礎チャージ：魈2・クレー2・八重神子3・ナヴィア2・ヴァレサ2（猛烈パッションの追加使用は未判定）。凸追加：アンバー4、魈1、甘雨2、スクロース1、夜蘭1、申鶴1、白朮1、リネット4、閑雲1、藍硯6。アンバー4凸のCT20%短縮と万葉1凸のCT10%短縮・爆発によるEリセットを追加。
- タルタリヤのEはCT開始欄で近接時間（0〜30秒）を入力。6秒＋経過整数秒の近似、30秒で強制終了45秒、1凸20%短縮。未入力は自動CT未収録扱い。近接状態中の別行動、6凸リセット、祭礼、八重神子爆発による設置物依存のリセット、他の特殊再発動は未実装。2周目は同じCT・同じ行動条件の近似。確率や未収録数値は補完しない。
- 出典： [KQM CT](https://library.keqingmains.com/combat-mechanics/cooldowns)、[魈](https://keqingmains.com/q/xiao-quickguide/)、[クレー](https://keqingmains.com/klee/)、[八重神子](https://keqingmains.com/q/yae-quickguide/)、[ナヴィア](https://keqingmains.com/q/navia-quickguide/)、[タルタリヤ](https://library.keqingmains.com/tartaglia/)、[夜蘭の実測](https://library.keqingmains.com/evidence/characters/hydro/yelan)、リポジトリの日本語凸・天賦データ。

ヴァレサの基礎チャージ出典：[KQM TCL](https://library.keqingmains.com/characters/electro/varesa)。

### 自動テスト

GitHub Actions で全6個のNode.jsテストとChromiumによる画面幅320・768・1280pxの編成・スキル回し編集・保存再読込・おすすめ編成連携の検査を実行します。ローカルでもブラウザ用の依存関係を導入後、HTTPサーバーを起動して `node tests/browser-smoke.cjs` で実行できます。外部画像の実配信やSafariの表示は別途確認が必要です。

## Ver.0.22 — ローテーション火力（手動ヒット入力・試算）

スキル回しの各行動に倍率、命中回数、発動からの時刻、間隔、増幅・加算反応の指定を登録します。行動を越える継続ヒットも同一周内なら集計。動的効果は命中時刻で再評価し、会心期待値を合算します。未設定や計算不能の行動がある間は部分合計のみで、全行動を指定した場合のみ参考DPSを表示します。CT待機込みDPSは同じダメージを延長時間で割った参考値で、待機中の追撃は再計算しません。武器未設定・育成未設定の警告を表示。従来のJSONは互換です。敵条件の不一致はDPS保留。エネルギー収支、敵付着、追撃回数の自動推定、スナップショット、複数敵・実戦再現は未対応。gcsimと同等のシミュレーションではありません。

参考：[KQM damage formula](https://library.keqingmains.com/combat-mechanics/damage/damage-formula)、[gcsim](https://docs.gcsim.app/)。

「比較用装備を一括設定」は図鑑登録の最初のおすすめビルドから★4優先・R1・武器最大レベル、対応する聖遺物セットとLv20メインステータスだけを採用し、既存育成を上書きしません。サブステータス、武器効果の条件、元素チャージの必要値は自動推定しません。未収録の装備や未対応メインステータスは空欄。これは実際の所持装備ではありません。

比較用の自動装備では、所持数が不明なため既存装備も含め同じ武器を別キャラへ重複割当しません（実際に複数本所持している場合は手動設定可能）。

## Ver.0.23 — 自動ヒット候補

全収録キャラの天賦倍率から選択した行の複数倍率と明示された×回数を展開。スラッシュ区分、特殊反応や未確認の継続攻撃は候補に留め、未確定の行動があれば部分DPSを表示します。個別モデルは香菱、行秋、夜蘭、雷電将軍、神里綾華、ヌヴィレット、フィッシュル、ナヒーダなど。通常攻撃連携は登録された通常系命中時刻をトリガーの近似に使用し、同時刻の多段は1回の機会とします。連鎖追撃・長い通常攻撃の追加波、敵付着、エネルギー、スナップショット、特殊凸、攻撃の当たり判定は未自動化。時間は近似、全命中の単体シナリオであり実測・gcsim相当ではありません。自動候補は再計算され、手動設定は優先されます。雷電ナショナルの参考回しは20秒の編集用シナリオ（雷電の爆発内攻撃を明示登録）。

参照：[香菱](https://library.keqingmains.com/characters/pyro/xiangling)、[行秋](https://library.keqingmains.com/characters/hydro/xingqiu)、[夜蘭](https://library.keqingmains.com/characters/hydro/yelan)、[雷電](https://library.keqingmains.com/raiden/)、[綾華](https://library.keqingmains.com/kamisato-ayaka/)、[ヌヴィレット](https://library.keqingmains.com/characters/hydro/neuvillette)、[フィッシュル](https://library.keqingmains.com/fischl/)。

甘雨の氷蓮は生成・自然消滅、白朮Eは3命中の候補を追加。雷電爆発後の通常系は通常天賦と混同しないよう要確認にします。 [甘雨](https://library.keqingmains.com/characters/cryo/ganyu)・[白朮](https://library.keqingmains.com/baizhu/)。

## Ver.0.24 — 設置時ステータス保持と時間連動

KQMのSnapshot & Dynamic表に基づく明示されたヒットを分類。保持するのは今回時間連動するベネット攻撃力と旧貴族4（ベネット完凸炎バフも現在の一体化実装に従う）のみ。発動開始時を既定の近似とし、行動内の保持時刻を手動変更できます。保持時刻前のヒットは動的評価。夜蘭・フリーナ・雷電Eの爆発ダメージバフ、敵の玉璋耐性低下は命中時評価。未分類のヒットは動的近似として件数を明示。固定パネル・条件バフ・実際のHP/テンション変化・フレーム・バフ更新間隔・付着・反応は未完全対応。旧データ互換、時間連動OFFでは従来の手動条件を維持。出典：https://library.keqingmains.com/combat-mechanics/snapshot-and-dynamic

## Ver.0.25 — 元素付着・ICD・反応自動判定（試験版）
単体、無付着または指定1Uから開始。全ヒットを命中時刻順に処理し、同時刻は直接攻撃→追撃→登録順の近似。KQMの付着表と個別キャラ検証に基づくホワイトリスト（香菱、行秋、夜蘭、ベネット、雷電、ナヒーダ、綾華、甘雨、ヌヴィレットなど）。標準ICDは2.5秒/3ヒット、夜蘭追撃2秒/3ヒット。0.8付着税・減衰、蒸発/溶解の0.5/2倍消費、原激化の持続と草/超激化を計算。感電は1秒ごと0.4U消費の近似、過負荷/超電導/拡散/結晶は付着のみで別ダメージ未加算。凍結・燃焼・開花が発生した場合はその周の自動付着推定を中断して明示。未収録の攻撃は付着なしと仮定せず未確認として計数、直接ダメージのみ集計。手動反応は倍率優先、付着状態は自動モデルのまま。実測・完全なDPSではない。旧データでは自動反応OFF。資料：https://library.keqingmains.com/combat-mechanics/elemental-effects/elemental-gauge-theory ・ https://library.keqingmains.com/combat-mechanics/elemental-effects/internal-cooldown-of-elemental-application/ ・ https://library.keqingmains.com/resources/compendiums/elemental-gauges ・ https://library.keqingmains.com/combat-mechanics/elemental-effects/additive-reactions

## Ver.0.26 — 独立反応と草原核
単体の独立反応ダメージをレベル・熟知・反応ボーナス・反応元素耐性で算出。攻撃力・敵防御・通常会心は使わない。過負荷・超電導・拡散、感電の1秒周期近似、開花・超開花・烈開花。草原核は最大5個、6秒で自然爆発、雷/炎の範囲攻撃で変換。草原核ダメージは同一所有者0.5秒2回まで。久岐忍EとトーマQの候補追加。翠緑・深林の時間連動、魔女・雷怒・楽園の反応ボーナスを一部反映。草原核は全て範囲内・着弾即時近似、感電早期tick/複合付着・燃焼・凍結・特殊開花/月反応・反応会心・全キャラの発動条件は未完全対応。個別の敵への実測値ではない。出典： https://library.keqingmains.com/combat-mechanics/elemental-effects/transformative-reactions ・ https://library.keqingmains.com/resources/compendiums/elemental-gauges ・ https://library.keqingmains.com/characters/electro/kuki-shinobu

## Ver.0.27 — 元素エネルギー収支（期待値）
KQM粒子表を参照した対応スキルについて、登録ヒットに連動する粒子数・既定0.7秒の飛翔時間を近似し、実際の行動順から受け取り役を判定。同元素3、異元素1、無色2、4人控え0.6/3人0.7/2人0.8、各受取者ERを乗算。西風は会心率・精錬・内部CTの確率状態分布で期待粒子を算出（装備者が出場中のみ）。雷電Qは実際に登録した一心攻撃で最大5回、1秒間隔、天賦・ERを用いて固定回復。初期満タン、CT待機を含む2周を検証、満タン超過を記録。足りない爆発は不足量を記録し仮補充する条件付き計算で、DPSは変更しない。必要ER下限は2周目の生成量から逆算した目安（回復あふれ・回収時刻・未実装効果を無視）。未収録粒子・敵ドロップは手動指定可能。祭礼リセット、敵HP粒子、通常攻撃のランダム固定回復、特殊ゲージ、その他の武器・凸・エネルギー効果は未完全対応。保存のenergyCheck/particleCount/particleDelay/neutralParticles/flatEnergyは任意。資料：https://library.keqingmains.com/combat-mechanics/energy ・ https://library.keqingmains.com/resources/compendiums/elemental-skill-particles ・ https://library.keqingmains.com/characters/electro/raiden-shogun

ER目安は現在の固定回復と粒子期待値を固定した場合の近似。チャージ効率自体の時間変動はまだ未対応。

## Ver.0.44 — 公式映像室（追加照合）
図鑑128人に関連映像303本。専用PV本編は107本・79人、実戦紹介込み111人、専用PV未確認49人。改題済みの魈エピソード「護法仙衆夜叉録」は公開時の分類を出典付きで記録。公式動画はタップして初めて埋め込みプレイヤーを生成します。詳細と残件は [docs/labs.md](docs/labs.md)。

## Ver.0.45 — 映像室再分類
キャラクタートレーラーと旧実戦紹介を統合（111本）。エピソード67本、キャラ映像111人、★4/★5絞り込み。バージョンPV本編11本を出典付きで追加。全体PVはキャラIDなし、レアリティなし。公式PV全期間の網羅は未完了。

## Ver.0.46 — 歴代バージョンPV
イベント履歴55バージョンに対応する日本語YouTubeリンクを照合、44本追加。全358映像、全体公式PV57本。Ver.1.0はTGSゲームプレイトレーラー。投稿元の再確認状況を明記し、全動画の実再生は未確認。映像室にバージョン選択を追加。

## Ver.0.47 — イベント履歴と公式PV連携
55バージョンの映像室への往復リンク、共通バナー53件・個別29件追加（318/608件）。画像なし・取得失敗は枠なし文字一覧。開催回固有の画像の誤流用なし。

## Ver.0.48 — 映像室の検索・再生改善
公式PVとキャラ映像をシリーズ/個別版で絞り込み。キャラは実装版（推定含む）で分類。再生はスクロール位置を維持するダイアログ方式。

## Ver.49 — NPC図鑑
未プレイアブル重要人物48人（画像14人）を別図鑑として追加。安定ID・出典・関連キャラ参照、地域/分類/所属/名前検索と詳細表示。相関図の人物追加は次回。

## Ver.50 — RELATION LAB
176人の人物ネットワーク、49件の個別関係追加、線上ラベル・出典詳細・人型代用・組織グループと検索、NPC図鑑相互リンク。

## Ver.51 — VOICE LAB 先行公開
フリーナ1人6件の日本語音声資料、公式YouTube2本の遅延埋め込み。トップ・映像室・フリーナ詳細から移動可能。個別ゲーム音声の直接再生と許諾は未確認。音声の再配布なし。

## Ver.54 — 鑑賞図鑑・国組織相関図・全キャラボイス索引
既存128キャラのイラスト・名刺・アイコン・衣装・祈願・公式映像を性能から分離。176人の既存関係を国/組織で囲む別ビュー。全文転載の許諾未確認につきボイス全文は資料参照、全キャラ索引（個別URL未確認を明記）。Ver.53の音声試験は維持。

## Ver.55 — 鑑賞図鑑表示と人物関係拡充
既存図鑑に近い4列カード、元素・レア・並び替え、全幅立ち絵。役職33人、個別関係26件追加（計75件）。出典付き。役職は物語時点に注意。
