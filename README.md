# genshin-lab
自分専用の原神攻略Wiki・編成研究サイト

## PARTY LAB Ver.0.16

Open [PARTY LAB](https://9np585756y-rgb.github.io/genshin-lab/party.html?v=0.17) on Pages or serve this directory over HTTP. No build is needed.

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
