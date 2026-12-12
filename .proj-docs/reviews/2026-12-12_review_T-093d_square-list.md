# Code Review — T-093d HomeView 弧線歌單同上下撥預覽

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-093d-square-list`（HEAD 18e7642），base `git merge-base HEAD origin/develop` = 250acf3
- Commit：08be940 `test:` → a08c648 `feat:`（`washScope`、`veilPath`、`SkipWash`、`skipOver` portal 層）→ 18e7642 `docs:`（QA 鏈）
- Tier：T2（播放端版面表 + 共用元件 + 新 portal 層）
- 總評：✅ pass — 冇 🔴／🟡；3 條 🟢

## Hard Gates

all pass — `npm run lint`（ESLint + Prettier）✅；`npm run typecheck` ✅；`vitest related`（10 個改動源檔）164 檔 2572 測試 ✅（`HomeSceneMarkup` 快照冇改、照過）；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分    | 滿分    | 備注                                                                                          |
| -------- | ------- | ------- | --------------------------------------------------------------------------------------------- |
| 正確性   | 25      | 25      | washPath、0.62、層次（prevNext 喺 buttons／info 後面）同設計稿第 2300–2301、2382 行一致       |
| 安全性   | 20      | 20      | 純畫面                                                                                        |
| 可維護性 | 20      | 20      | `washScope` 必填（新 layout 唔會漏）；`veilPath` 拎走 ArcVeil 同壓暗嘅重複                    |
| 測試覆蓋 | 15      | 15      | 設計稿公式計期望值；層次、530 × 544 延伸、手機回歸、每個 layout 範圍都有測試                  |
| 性能     | 10      | 10      | portal target 只喺掛載時 set 一次；撥嘅進度照舊唔經 React render                              |
| 代碼風格 | 10      | 10      | `SWIPE_WASH` 有名常數；長度合規                                                               |
| **總分** | **100** | **100** |                                                                                               |

**結果：✅ pass**

## 核對結果

- **TDD**：將 8 個改動源檔還原到 08be940 再跑 4 個測試檔：7 個紅（壓暗路徑、0.62、延伸高度、層次、`square`／`phone` 嘅 `washScope`），59 個綠（弧線歌單格：T-093b 版面表已經做好，屬 characterisation test，同 T-093c 一樣處理）。`feat:` commit 冇改測試檔。
- **ArcVeil 輸出一樣**：`veilPath` 同舊 inline 字串逐段相同（`clear = px(r)`、`px(disc.x − clear)`、`px(top)`、`px(left)`、`DESIGN_WIDTH`）；弧線歌單測試全綠。
- **手機／Duo markup 不變**：手機 `washScope: 'disc'` → `wanted` false → 冇 `skip-over` 層、`useSkipOverPortal` 原樣返回 node；`HomeSceneMarkup` 快照冇改。Duo（`SplitDeck` → `MachineDeck`）冇 `SkipOverStage` provider → context null → 原位。`SplitArcList` 冇改。
- **Portal**：
  - 事件：預覽 `pointerEvents="none"`、`aria-hidden`，冇事件經 portal 冒泡；手勢 state 同 pointer capture 留喺碟面（`useSkip` 喺 `MachineDeck`），portal 唔影響。
  - 座標：`skip-over` 層 `translate(0 extraUnits)` = 貼底組；原本嘅父層（`MachineDeck` → `Turntable` → `data-anchor="bottom"`）之間冇其他 transform（`SwapMachine` 淨係包 `TurntableDeck`，預覽係兄弟），所以搬層唔會甩位。
  - focus／inert：portal target 仍喺 `.home-layer` 入面，電視開住時一樣 inert；預覽唔入 Tab。
  - 卸載：放手後 `preview` 變 null，portal 內容跟 React 卸載；`SkipOverStage` 卸載時 target 一齊走。只有 target 由 null → 元素嗰下（掛載時）會 remount，撥之前已經完成。
  - 減少動態效果：`useSettle` 嘅即時路徑冇改。
- **對設計稿**：`HV_SWIPE_WASH` 0.62（第 419 行）；washPath `M0 0H W V H H0z` + 壓碟窿（第 2300 行）；層次 `[turntable, buttons, panel, infoLayer, prevNext, overlays]`（第 2382 行）→ 實作預覽喺 `data-anchor="top"` 後面、`over` 前面，蓋住旋鈕（貼底組）、細掣同左上資訊。歌單同書開住時 `canSkipNow` 要求 `overlay === null`，同設計稿 `prevNextAvailable` 一致。
- **版本**：日常 PR 去 `develop`，播放端唔升；冇改 Worker。
- **QA 鏈**：`skipOver`、`HomeSceneSquareList.test` 加入 `player-list`；`SkipWash`、`veilPath`、`SkipPreviewSquare.test` 喺 `src/components/arc-list` 已經包括。

## 🟢 Suggestion

- S-965 `SkipWash.tsx`：兩條分支（`StageWashPath`、碟面）重複 `data-skip`、`className`、`fillRule`、`fillOpacity` 四個屬性；可以只計 `d`／`transform`，砌一個 `<path>`。
- S-966 `HomeSceneSquareList.test` 嘅層次測試用 544 × 544（`extraUnits` 0）：`skip-over` 層嘅 `translate(0 extraUnits)` 喺整格冇測（`SkipPreviewSquare` 只係單獨測壓暗路徑）。建議加一個 530 × 544 嘅整格個案（行 y = 碟 y + extraUnits），或者喺 T-093g 截圖格覆蓋。
- S-967 `HomeScene` 用 `layout.skipPreview.washScope === 'stage'` 決定 `wanted`，`SkipWash` 又再讀一次 `washScope`：兩處要同步。可以 `SkipOverStage` 直接收 `layout`（或者 `scope`）自己判斷，等「範圍」只有一個讀法。

## Observation

- 壓暗窿用 `hubKindFor()`（全域碟款）；設計稿用 `discStyleFor(st, album)`。手機 T-140 一直係咁，唔係今次引入。
- 撥嘅預覽行名喺字級 36 照舊截 8 字（開發者決定，T-093g 截圖覆核）。

## ✅ 做得好嘅地方

- 用 portal 留住手勢 state，同時做到設計稿嘅層次；手機、Duo 零 markup 改動。
- `washScope` 設為必填，`square.test` 加「其他 layout 一律 `disc`」守住回歸。
- 期望值由設計稿常數同公式計（S-906），註明設計稿行號。

## Handoff receipt

```
HANDOFF_RECEIPT
from: code-reviewer
task: T-093d
branch: feature/t-093d-square-list
status: pass
score: 100
hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass, no_critical: pass, security_scan: n/a }
findings: { critical: 0, warning: 0, suggestion: 3 (S-965, S-966, S-967) }
next_action: proceed_to_qa
context: 冇 🔴／🟡；S-965–S-967 入 backlog，S-966 可以喺 T-093g 截圖格跟
```
