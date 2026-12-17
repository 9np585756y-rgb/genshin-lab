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
