# Code Review — T-093e HomeView 歌書

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-093e-square-booklet`（HEAD 32280f8），base `git merge-base HEAD origin/develop` = c7e1866
- Commit：0fba946 `test:` → dd8bce0 `feat:`（右下曲詞編監、D231 `aboveLowered`）；7d706db `test:` → 32280f8 `fix:`（弧線上面整數格）
- Tier：T2（版面表 + 共用純函數 `creditRows`）
- 總評：✅ pass（95）— 冇 🔴；1 條 🟡（偏離設計稿數值，等用戶確認）；4 條 🟢

## Hard Gates

all pass — `npm run lint` ✅（ESLint + Prettier）、`npm run typecheck` ✅；相關 unit（`components/booklet`、`stage/layouts`、`lyrics`、`HomeSceneSquareBooklet`、`HomeSceneBooklet`、`HomeSceneMarkup`、`HomeSceneSquare`、`OpenPortraitBooklet`、`AppSplit`、`AppLyrics`、`splitBookClearance`）48 檔 1153 測試 ✅；`HomeSceneMarkup` 快照冇改；coverage `creditRows.ts` lines 100%、branch 95.2%（未覆蓋 = `ys[index] ?? column.y` 防禦 fallback）；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                                                       |
| -------- | ------ | ------- | -------------------------------------------------------------------------- |
| 正確性   | 20     | 25      | 右下錨點同設計稿公式一致；W-176：弧線上面 4 格偏離設計稿 4.8，未經確認     |
| 安全性   | 20     | 20      | 純畫面                                                                     |
| 可維護性 | 20     | 20      | 右下分支集中喺三個細 helper；手機、Duo 路徑不變                            |
| 測試覆蓋 | 15     | 15      | 期望值由設計稿公式計（S-906）；長名淨空、捲動中淨空都有；紅燈 worktree 實測 |
| 性能     | 10     | 10      | 每次 render 多一次 measure 最長名，可忽略                                  |
| 代碼風格 | 10     | 10      | 常數有名、有出處；長度合規                                                 |
| **總分** | **95** | **100** |                                                                            |

**結果：✅ pass**（W-176 要喺入 `develop` 前由用戶拍板）

## 核對結果

- **TDD**：worktree 跑 0fba946：17 個紅（`creditRows` 右下 8 個、`square.test` 2 個、`bookletClearance` 4 個、`HomeSceneSquareBooklet` 3 個；冇 `bottomRight`／`CreditRow.x`）；dd8bce0 全綠。7d706db 2 個紅（`rows.above` 仲係 4.8）→ 32280f8 綠。`feat:`／`fix:` commit 冇改測試檔。
- **手機／Duo 不變**：`CreditRow.x === column.x`（左上）有新斷言；`creditRight` 左上路徑原封不動（`bottomRight` 先 return）；`HomeSceneMarkup` 快照、`OpenPortraitBooklet`、`AppSplit`、`splitBookClearance` 照過；`roll.rows` 只喺 `SQUARE` 設。
- **設計稿數值**（`_mockups_/home-view/src/template.html`）：`HV_CREDITS.pad` 70 → x = y = 1010 ✅；`HV_TYPE` 建議 creditLabel 21／creditValue 24 ✅；pitch round(24 × 48/26) = 44 ✅；名離標籤 round(21 × 44/24) = 39 ✅（code 用手機比例 44/24、48/26，同設計稿 `labelGapPerSize`、`HV_TYPE_PITCH.credit` 相等；`square.test` 用設計稿常數鎖住）；標籤 x = W − pad − gap − 最長名（`creditsOrigin()`）✅；最後一行基線 H − pad、向上排 ✅；直身一欄 x 185、y 330–1040、hubGap 12 ✅。
- **淨空**：長名（40 字 × 4）縮到 18 再截短，成欄 ≥ minLeft 685、右邊 ≤ 1010；唔掂直身一欄、唱片夾窿、弧線每一列（停定 + 成首歌掃描）。實測 k = 4.8 嗰列右邊 ≈ 634，離 685 有 ~50。
- **D231**：`aboveLowered` = 3，`rollLayoutFor` 沿用 Duo 打開・橫做法；`creditRows(..., lowered)` 右下忽略 ✅。
- **QA 鏈**：`app/HomeSceneSquareBooklet.test.tsx` 未列入 player-booklet（見 S-968）。
- **版本**：日常入 `develop`，播放端唔使升；冇 Worker 改動。

## 🟡 W-176 — 弧線歌詞上面由 4.8 格改做 4 格，偏離設計稿而未改設計稿／未經確認

- 位置：`apps/player/src/stage/layouts/square.ts` `ROLL_ROWS.above = Math.floor(ARC_ROWS)`（32280f8）
- L1：`square.ts` 檔頭「改數值之前先改設計稿並取得確認」；`.claude/CLAUDE.md`「數值以設計稿 `template.html` 嘅常數做準」；設計稿 `applyType()` `ROLL.visibleSteps = min(6, arcRows)` = 4.8。另一邊 D227「上下見幾多行唔疊左上資訊」支持修正本身。
- L2：7d706db 測試 `rowTop(layout, -visibleSteps) < moved`：4.8 格嗰列頂高過單曲簡介移低咗嘅「第 nn 首」行（y 357），即係設計稿數值喺單曲簡介格會疊；`square.test` 鎖 `above: 4`。
- 影響：冇簡介（大部分歌）都冇咗設計稿嗰條淡色半格；設計稿未同步，T-093g 逐格截圖會見到差異。
- 方案 A（推薦）：問用戶揀「一律 4 格」定方案 B；揀咗之後先改設計稿 `template.html`（跑 `build.py`）再保留／調整 app，plan 記決定。
- 方案 B：加 `roll.rows.aboveNote`（有單曲簡介先收到 4 格，冇簡介照 4.8），同 `aboveLowered` 一樣經 `rollLayoutFor` 揀；保住設計稿畫面，多一個欄位同測試。

## 🟢 / Observation

- S-968：`apps/player/src/app/HomeSceneSquareBooklet.test.tsx` 唔喺 `.claude/CLAUDE.md` player-booklet 清單（落咗 player-core 預設）；主 session 加入 player-booklet（同 frozen plan）。
- S-969：`square.test` `bottomRight: { minLeft: credits.bottomRight?.minLeft }` 係自己比自己；`CREDITS_MIN_LEFT` 685 註解寫「≈ 645 再留 controlGap 40」，但 645 係已隱藏嘅第 5 格，淨空測試淨驗唔疊、冇驗 ≥ controlGap。可以喺 `bookletClearance` 加「弧線列右邊 + controlGap ≤ minLeft」，或者註解改用實測 ≈ 634。
- S-970（Observation）：長名縮到 minSize 18 單位 ≈ 9.1 CSS px（設計稿 `HV_TYPE_MIN_PX` 14；曲詞編監 21／24 本身已係設計稿標橙、用戶第 6 稿接受）。設計稿冇畫長名；T-093g 截圖時順手畀用戶睇。
- S-971：`BookletCreditsLayout.x`／`y` 喺左上同右下意思唔同（標籤左邊 vs 欄右邊；第一行 vs 最後一行），靠註解分；日後再加錨點可考慮改 discriminated union（`anchor: 'topLeft' | 'bottomRight'`）。

## ✅ 做得好嘅地方

- 右下分支收喺 `baselines`／`nameRoom`／`labelX` 三個細 helper，左上路徑一字不改；`creditRight` 記住 S-923 教訓。
- 測試期望值全部由設計稿常數同公式計，並加咗長名、捲動中（唔止停定）嘅淨空，連設計稿原值會疊都寫成斷言。
- 開放問題（暫停直身一欄 y 330 同單曲簡介左上行重疊）冇偷偷改，留畀用戶。

## Handoff receipt

```handoff-receipt
protocol: 1
status: pass
score: 95/100
stage: T2
ledger: n/a
hard_gates:
  lint: pass
  type_check: pass
  tests: pass
  coverage: "100%"
next_action: merge_develop
next_agent: null
branch: "feature/t-093e-square-booklet"
context: "T-093e right-bottom credits match mockup; W-176 (roll rows above 4 vs mockup 4.8) needs user decision + mockup sync before merge; S-968 add test to player-booklet chain"
blockers:
  - "W-176: user to choose whole 4 rows above (then update mockup) or aboveNote option B, before merging to develop"
```
