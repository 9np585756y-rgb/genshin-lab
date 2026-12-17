# 装備効果のデータ追加 (0.34)
武器 data/weapons.json の combatEffects、聖遺物 data/artifacts.json の combatEffects2 / combatEffects4 に構造化ルールを記述すると、既存の計算エンジンで読み込まれます。説明文だけで条件を推測しません。既存武器固有処理との二重計算に注意し、新規IDまたは移行確認済みIDで使用してください。

例: {"stat":"atkPct","value":[20,25,30,35,40],"flag":"weaponOn"}

- value: 数値またはR1～R5の5数値。%は百分率の値。
- flag: weaponOn / weaponSecond / artifactOn / setExtra / offField / shield / nightsoul。
- stack と max: stacks / extraStacks / artifactStacks の重数と上限。
- element, kind, reaction: 対象限定。phase: late は会心率・会心ダメージ専用。
- combatLabels: 条件・重数の日本語ラベル。UIで手動条件を生成。
- 新武器は weapon-stats.json に成長曲線・突破データも必要。おすすめは builds.json。
- 複雑な味方への付与、独自倍率、効果時間・CT・エネルギー・固有反応はまだ専用処理が必要。検証は全変更でCIを実行。

ガチャ画像: gacha-history.json の各期 banners に character, title, url, source を登録。未登録は図鑑イラストによる再構成。
