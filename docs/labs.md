# GENSHIN LAB 開発履歴と引き継ぎ

## Ver.0.40　祈願と公式映像室

- wish.html と labs/wish.mjs が画面、labs/wish-engine.mjs が抽選器。data/gacha-history.json の履歴を再利用。履歴画面から各開催に移動できる。恒常は各版の排出候補を再構成し、バナー未収録時は代替表示。data/wish-rules.json の changes は古い順。通常開催は履歴と図鑑を更新し、恒常追加時は standard、集録・追憶は special にも対象を追加。tests/wish.mjs で全開催を試す。
- 天井はキャラ同士、武器同士、恒常、集録と追憶でそれぞれ共有。別開催・軌定変更を確定して引いた時に命定値をリセット。武器軌定は2.0から2点、5.0から1点。履歴を逆順に引くこともできる。プレイ順で引き継ぐ。資金モードと自由モードは同じ保存枠。検証は天井0から独立試行し、試行上限で未達の例も分母に含める。
- 基本率・保証と推定を区別。ソフト天井、★4補正、掴みし明光の内部カウンター、非PU内訳の等分配はモデル。恒常の種類偏り補正や当時の全アイテム個別確率を保証しない。★5優先時は★4カウンター継続。
- 根拠は[公式告知](https://genshin.hoyoverse.com/ja/news/detail/165007)、[保証のFAQ](https://support.hoyoverse.com/hc/en-us/articles/50333940684953-How-does-the-Wish-guarantee-system-work)、[祈願と各開催詳細](https://wikiwiki.jp/genshinwiki/祈願)。開催別バナーの出典は画面内リンク。
- 仮想所持品は gl/wish/v1。履歴は直近5000件、累計と初取得日は継続。容量超過・別タブ変更時はJSON退避。Web Audioで独自に合成、読み上げは端末音声で名前のみ。初期消音。公式ボイスは映像室で公式動画として視聴する。data/official-media.json は公式チャンネルで確認済みの動画IDのみ追加。タップ時にYouTubeプレーヤーを作成し、制限時はリンクから視聴。再生可否は環境と配信元の設定による。

## 次のチャット用

9np585756y-rgb/genshin-lab の main、公開サイト、Actions と docs/labs.md を確認し、最新の未完了項目から進めてください。各機能はデータとUIを分離し、不明情報は未収録扱いにしてください。全 tests/*.mjs を Node 22 で実行し、HTTP サーバーで tests/browser-smoke.cjs と新機能のスマホ・タブレット・PC操作を確認後、GitHubへ反映し、Pagesで再検証してください。保存キーと既存データを維持し、この文書と README を更新してください。

## Ver.0.41　人物相関図

- relation.html と character.html の小図で labs/links.mjs を共有。日本語プロフィールの所属表記が一致した場合は共通所属として表示。個人的な交流は推定しない。
- data/relations.json の1行は発言者ID、相手ID、分類、要約、ゲーム内ボイスの題名、ネタバレフラグ。出典はゲーム内プロフィールと [genshin-db 5.2.15](https://www.npmjs.com/package/genshin-db/v/5.2.15) の日本語 voiceovers（licenses/genshin-db-MIT.txt）。音声データは含まない。題名の「○○について」が図鑑名と完全一致する組は重複を除き「その他」の言及に留め、初期非表示。556組のうち23組に個別説明あり。話の内容を確認してから分類を更新する。
- tests/relations.mjs で参照ID、双方向の絞り込み、非表示を確認。更新時は小図でもネタバレが出ないことを確認。

## Ver.0.42　地域と育成素材

- world.html は地域一覧から[公式マップ](https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=ja-jp)へ案内。[利用規約](https://genshin.hoyoverse.com/en/company/terms)から地図や座標一式の再配布許諾を確認できず、ピン、地下切替、ワープ、七天神像の詳細は公式側で参照。地理誌は収録されたエリア名。出身地の明記とプロフィール地域を分け、前者は明記のある4人から開始。
- genshin-db 5.2.15 の日本語データから node scripts/world.cjs /path/to/genshin-db/src/min/data.min.json で data/world.json を生成。地理誌、素材の入手先、突破・天賦、秘境の報酬、ボス固有報酬をIDで対応。週ボスの判別には報酬の冒険経験300を使用。新規データは個別に確認すること。素材の名称だけで結び付けない。data/regions.json に都市と拠点を追記。
- 9地域・特産品を含む510素材・ボス62項目・育成用秘境16件。聖遺物専用秘境、位置座標、ドロップ率は対象外。tests/world.mjs で神里綾華と赦罪からの逆引きを確認。

## Ver.0.43　手持ち管理

- collection.html で実際の手持ちを手入力。キャラ、武器複数本、聖遺物個体を別管理。gl/owned/v1 の JSON で退避・復元。仮想モードは gl/wish/v1 を読み取るだけで、凸数は最大6、武器は同種を1本にまとめ最大精錬5。試着はモード切替・再読込で破棄。
- 手持ち4人が揃うおすすめを data/teams.json から抽出。選択した1〜4人だけを同一タブの sessionStorage（gl/party-transfer/v1）から party.html?from=collection に渡す。編集結果は元の手持ちへ書き戻さない。聖遺物は入力した現在値を合算し、2点・4点セットを反映。計算未対応のレベルは確認後に下位の対応レベルへ寄せる。与える治療効果は計算対象外。天賦は凸加算前。武器スキルやセットの発動条件はPARTY LABで調整。
- 128人と205編成、装備と保存の境界は tests/owned.mjs で検証。Playwright を入れ、python3 -m http.server 8765 を別で起動し node tests/labs-browser.cjs を実行。LABS_BROWSER=webkit でWebKit、LABS_URL で末尾スラッシュ付きの検証先を指定できる。
- 次の作業候補は公式映像と相関図の個別解説の拡張、入手地点の追加検証、実機の音量と通信速度の確認。新キャラは data/characters.json に追加し、性能や素材を確認後に既存の生成処理を実行する。未検証の数値・関係は補完しない。

## Ver.0.44　公式キャラ映像の照合（2026年12月17日）

- [日本語公式チャンネル](https://www.youtube.com/@Genshin_JP) と [キャラクター紹介リスト](https://www.youtube.com/playlist?list=PLdni05PnusctemJI_lzoguaVcvrTh-MJc) を照合。旧23本の動画IDを保持し、全302本。キャラPV本編はトレーラー40本とエピソード66本の計106本で78人。実戦紹介71本を含めると111人。解説83本と衣装・記念映像等を含め、図鑑128人全員に関連映像あり。旅人は双子の映像、ドールは星々の幻境の紹介を共有。専用PVとして数えない。
- 公式投稿はチャンネルID UCAVR6Q0YgYa8xwz8rdg9Mrg と動画IDで照合。個別ページで167本の埋め込み許可を確認。残りは取得制限のため個別の再生可否未確認。配信元の設定や閲覧環境により変動するので、常にYouTubeの元動画へのリンクも表示。
- data/official-media.json に動画ID（id）、題名（title）、分類（type）、図鑑ID配列（characters）を登録する。キャラPVには format を「トレーラー」「エピソード」のどちらかに設定。短縮版は short を true にして本編数から除外。複数人の衣装PVは同じ行の配列に追加。ナレーターや共演だけで個人PVにしない。未確認のIDを推測しない。labs/film-index.mjs が検索と集計を担当。追加後は node tests/media.mjs で重複・参照先・検索を確認する。
- media.html?character=10000089 のようにIDで絞り込み可能。映像室の下部に本編未確認の50人を自動表示。character.html?id=10000089#media から図鑑の映像欄を直接開ける。

### 次のチャットへ貼る引き継ぎ文

> GENSHIN LAB の開発を引き継いでください。GitHub は https://github.com/9np585756y-rgb/genshin-lab 、公開先は https://9np585756y-rgb.github.io/genshin-lab/ です。まず main の最新コミット、Actions、公開版、docs/labs.md、data/official-media.json を照合してください。Ver.0.44で128人の関連動画を登録。優先作業は専用PV未確認のキャラの再調査と未検証の埋め込み可否の確認です。公式チャンネルで確認できる日本語版だけを採用し、実戦紹介・衣装PV・記念映像を専用PVと区別し、既存の動画IDと他LABの保存内容を維持してください。新規動画はキャラIDで紐付けてください。全単体テストとスマホ・タブレット・PCのブラウザ操作を確認してからGitHubへ反映し、公開後にも再検証してください。対応人数、変更ファイル、残件、公開URLを報告してください。

### Ver.0.44 追加照合 — 改題済みエピソード（2026年12月17日）

- 魈「護法仙衆夜叉録」(qgIVrMfs-r4) を追加。現在の[日本語公式YouTube](https://www.youtube.com/watch?v=qgIVrMfs-r4)の題名はストーリームービーだが、公開時の[案内記録](https://www.4gamer.net/games/486/G048621/20210128054/)および[公式X投稿の記録](https://twfan.net/hashtag/%E6%9D%BE%E5%B2%A1%E7%A6%8E%E4%B8%9E)は魈のエピソードと明示。originalTitle と classificationSource を併記してキャラPVに分類。鍾離はナレーターなので紐付けない。その他のストーリー動画は自動昇格しない。埋め込み再生可否は未確認。
- 303本、専用PV107本（トレーラー40・エピソード67）、79人。実戦紹介込み111人、関連映像128人、専用PV未確認49人。未確認は不存在の断定ではない。タイトル検索でも完全一致キャラの専用PV状況を表示。既存のデータ・保存キーは維持。
- tests/media.mjs と tests/media-browser.cjs に改題動画、分類、キャラ名検索、図鑑との往復、375/820/1280px、プレイヤー生成/破棄、追加表示を追加。ブラウザ試験は外部プレイヤーを模擬し、YouTube自体の再生許可は別途確認する。CIで既存LABテストと公開版の映像室試験も実施する。

## Ver.0.45 — キャラトレーラー統合・レアリティ・全体公式PV
- UIでは旧実戦紹介をキャラトレーラーと統合。元のtypeとtitleは保存。エピソード別枠。★4/★5は図鑑rarityで抽出し、複数キャラ映像は該当者がいれば表示。全体公式PVタブでキャラ・レアリティの条件を解除。未確認一覧はトレーラーまたはエピソードのいずれもない17人。
- 公式PV本編11本を追加。各sourceに日本語公式YouTubeまたはメーカー配信の告知・公式チャンネルの公開記録を記載。既存のバージョンショート3本にはshortを設定。公式PVの残りは個別確認後追加（全期間未網羅・埋め込み実再生は未確認）。
- テストは旧分類互換、レアリティ、公式PV、画面幅375/820/1280、既存機能と公開後操作を確認する。

## Ver.0.46 — 歴代公式PVリンクの全バージョン照合
- [公式コンテンツ動画一覧](https://wikiwiki.jp/genshinwiki/ゲーム外の公式コンテンツ/動画#v5)に明示されたYouTube IDを event-history.json の55バージョンと照合。Ver.1.0はTGSゲームプレイトレーラー。44本追加、全358本。全体PV本編57本（バージョン55、メインストーリー2）。推測IDなし。source/linkSource/verification を記録し、一覧由来で投稿元を直接再確認できないリンクにはその旨をカード表示。全個別投稿元・埋め込み可否の確認は残件。既存Luna IV/Vの番号を履歴と合わせ6.3/6.4に修正。
- 公式PVカテゴリでVer.を選択でき、media.html?version=7.3 で直接開ける。テストは全55版のID/タイトル対応とスマホ等のフィルター操作。既存データ・保存キーは維持。

## Ver.0.47 — イベント履歴の画像整理・PV連携
- event-history.jsonの608件を維持し、原神Wikiのイベント総合ページに実在する共通タイトル画像を鍛錬の道、地脈の奔流、熟知の奔流、豊材の奔流、百貨珍品に使用（bannerSharedで区別）。開催回固有の画像は流用しない。共通53件、個別29件追加で318件。残り290件は文字一覧。画像取得失敗時も空枠を消す。外部画像そのものの全件読み込みは未検証。
- 55版のPVをofficial-media.jsonから読み、events.html?version=Xとmedia.html?version=Xを相互リンク。データ取得失敗時もイベント履歴は閲覧可能。Ver.1.0はゲームプレイトレーラー表記。
- tests/event-history.mjsとtests/labs-browser.cjsにデータ整合・画像有無・画像失敗・PV往復・375/820/1280pxテストを追加。保存キー変更なし。

## Ver.0.48 — 映像室のシリーズ絞り込みと再生位置維持
- 公式PVは公開版のversion、キャラ映像はgacha-history.jsonのdebut.version（初回PUから推定を含む）を使用。全128キャラにdebut項目あり、126人は実装版あり、ドール2人は未確認として独立表示。シリーズ（1.x〜7.x）と個別版・レアリティを組み合わせ可能。複数キャラ映像では同一キャラが条件を満たす場合のみ。全体PVは作品のversion。関連なしは版指定時除外。既存の動画・保存キー変更なし。
- プレイヤーは現在位置に重ねるdialogに変更。iframeは再生時だけ生成。閉じる・Esc・背景クリックで破棄し、開いた時点のスクロール位置とフォーカスを復元する。外部YouTube実再生は未確認。
- tests/media.mjs、tests/media-browser.cjsで5.xの9本、キャラの版・星の併用、ページ下部での開閉とスクロール維持を試験。
