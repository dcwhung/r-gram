# Review — 2026-12-12 — T-093f HomeView MV 電視（正面控制板款）

- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-093f-square-tv` commit `6e203e7`（`test:`）+ `eda2d35`（`feat:`），base `a9d2ae8`；24 檔，+943 / −176
- Tier：T2（播放端 UI + 共用電視元件重構）
- 依據（L1）：Implementation Plan T-093f 行；Functional Spec CR-031 D229、D232；設計稿 `_mockups_/home-view/src/realistic.js`（`HV_TV_LAYOUT`、`layoutTvHomeView`、`tvSetReal`、`tvGlassReal`、`tvControlPlate`）、`template.html`（`HV_TV_BODY`、`tvRise`）
- 總評：數值逐項對得返設計稿；共用元件重構只加可選參數（預設值 = 舊行為），手機同 Duo 嘅測試同快照冇改都過。冇 🔴 / 🟡。

## Hard Gates

all pass：`npm run lint` exit 0（連 Prettier）；`npm run typecheck` exit 0；相關 unit（`src/components/tv`、`src/stage/layouts`、`src/app/{AppMv,HomeScene*,OpenPortraitMv,useHomeMv}`）49 檔 1086 passed / 6 skipped / 1 todo，exit 0；覆蓋率（`components/tv/**` + `stage/layouts/**`）lines 99.51%、branches 93.46%，新檔全部 100%（報告 skipFull 冇列）；冇新依賴。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 設計稿數值、44 CSS px、inert 全部有測試 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | `stretchedGlass` 抽出共用；`PanelGlyph` 共用；`TvBodySkin` 介面 |
| 測試覆蓋 | 15 | 15 | 3 份新測試 + `bleedClearance` 去咗 `TV_PENDING` todo |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**

## 核對

- **TDD**：`6e203e7` 只有測試（5 檔），`eda2d35` 冇改測試檔；`test:` commit import 唔到新模組，按 CLAUDE.md 容許。
- **設計稿對照**（`HV_TV_LAYOUT`）：size 366.2、corner 0、front {9.8, 9.4, 347, 250.6}（圓角 10 = `TV_SKIN.front.box.corner`）、screenGrow [63.4, 3.6]（bezel / edge / lip / glass 四個形狀都加，同 `Object.values(TV_SHAPES)` 一致）、畫面 w + 63.4、16:9、上下置中；strip {25.4, 316, 268, 285}、LED cx 31、字基線 rowY + 4.9、MV 40.7 / 12.6、歌名 64.5 / 14、時間 10.6 / 1.3；plate {20, 300, 326, 54, 9}，落影 (−1.5, 3, blur 2, .6)，兩層框 1.7 / 0.8 同內光暗 = `TV_PARTS.panel`（數值同 `tvControlPlate` 一樣）；旋鈕 x 46、124，cy 327，× 0.8（刻度盤 25.8 = `TV_PARTS.dial.r`）；icon dx 27、dy −4、唔縮、#d9d6cc；喇叭柵 182 起、闊 30、6 條、上下 10、坑 2.3 + 光 .45 @ .16；掣 [246, 285, 324] @ 327；`tvRise` 1090 = `PHONE_TV.rise`；`HV_TV_BODY` {w 1080, y 0, bare} → `tvFit {0, 0, 1}`、冇地影 / 天線 / 腳。
- **手機 / Duo 冇變**：`TvBody`、`TvShell`、`TvBezel` 預設 `TV_SKIN`；`TvStrip.dashes` 預設 true；`TvDialFace.x` 預設 `knobs.x`；`TvVolumeKnob` 傳 `knobs.x`、`TvSeekKnob` 傳 `seekX ?? knobs.x`（手機 / split / lid 冇 `seekX`）；`SideGlyph` 計法同舊（`x + dx·k`、`y − dy·scale·k`）；`tvGlassStretch.ts` 係 `tvSide.ts` 原樣搬出。`AppMv.test`、`tvLayout.test`、`Tv.test`、`splitTv.test`、`lidTv.test`、`HomeSceneMarkup` 快照冇改都過。
- **拖動中心**：`useKnobDrag` 由感應圓（`hitCircle`）攞中心，快轉旋鈕喺 `seekX` 都轉得啱。
- **感應範圍**：旋鈕中心距 78 × k ≈ 230、掣距 39 × k ≈ 115 單位，都大過 44 CSS px（87.35 單位），唔重疊；`bleedClearance` 而家驗埋 square 電視。
- **inert**：`SquareTv.test` 用 `HomeScene` + `TvLayer={SquareTv}` 驗 `home-layer` inert。
- **版本號**：只改播放端、入 `develop`，唔使升（CLAUDE.md）。

## 🟢 / Observation

- S-980 `skin/tvSquare.ts` `strip.timeX: 341` 冇元件讀（只有 `tvSquare.test` 驗）；時間右邊實際用 `lineX + lineW` = 341.4（開發者自報，差 0.4 預覽 px ≈ 1.2 單位）。可以喺 `TvLayout.strip` 加可選 `timeRight` 跟設計稿，或者刪咗 `timeX` 免得誤導。
- S-981 `SideGlyph.tsx` 而家放埋 `PanelGlyph` 同 `SquareGlyph`：檔名只講 Duo 側板，日後搵唔到；可以改名 `PanelGlyph.tsx`（純搬，下次掂呢檔時做）。
- S-982 `SquareTv.test.tsx`（`components/tv`，player-mv）渲染 `HomeScene` 驗 inert，跨咗 player-home；QA 鏈清單如要準，可以搬去 `src/app/HomeSceneSquareTv.test.tsx` 或喺 frozen plan 列明。
- Observation：旋鈕把手角度跟真狀態（音量 / 快轉），唔係設計稿寫死嘅 45° / 18°（示意圖）；歌名截短空位 24 沿用手機（設計稿冇長歌名）；冇凹刻虛線 = 設計稿冇畫。三項都係開發者自報，合理。
- Observation：`SquareTv` 未接入 App（T-093g 做），`SQUARE` 版面喺 app 未用得，所以改 `SQUARE.tv` 冇即時影響。

## 做得好嘅地方

- 共用元件全部用「可選參數 + 預設 = 舊值」擴展，手機同 Duo 零改動測試證明咗冇回歸。
- `stretchedGlass` 由 Duo 抽出畀兩款共用，冇複製 70 行。
- 測試直接用設計稿預覽 px × k 對數，唔係抄實作嘅數。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093f HomeView front-panel MV TV (6e203e7 test + eda2d35 feat)
  status: pass
  score: 100
  hard_gates: { lint: pass, type: pass, tests: pass, coverage: pass, no_critical: pass, security: n/a }
  blocking: []
  non_blocking: [S-980, S-981, S-982]
  next_action: proceed（main agent commit review 檔，行 QA S1：player-mv、player-skin）
  context: "數值逐項對設計稿 HV_TV_LAYOUT / HV_TV_BODY；共用電視元件重構預設值保持手機同 Duo 輸出，相關測試同快照冇改都過；SquareTv 由 T-093g 接入 App"
```
