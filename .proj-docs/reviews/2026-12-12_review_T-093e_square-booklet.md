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

---

# Re-review — W-176（方案 B）、S-969

- 日期：2026-12-12；目標：9b1d410 `test:` → 791b8cd `fix:`（HEAD 791b8cd）；設計稿對照 `origin/feature/T-092-homeview-mockup` 42688a3（`HV_BOOK_ABOVE`、`HV_INFO_EXTRA`）
- 總評：❌ fail — Type check hard gate 紅（C-005）；行為本身同設計稿一致

## Hard Gates

| Gate       | 結果                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| Lint       | pass                                                                                                        |
| Type check | **fail**：`apps/player/src/lyrics/rollPose.ts(88,25): error TS2304: Cannot find name 'RollRowsLayout'`       |
| Tests      | pass：相關 47 檔 1129 測試（Vitest 唔做 type check，所以綠）                                                |
| Coverage   | pass（新分支：`aboveFor` 三條路、`plainForInfo` 有／冇 `infoDrop` 都有測試行到）                            |

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                              |
| -------- | ------ | ------- | ------------------------------------------------- |
| 正確性   | 10     | 25      | C-005：`tsc -b` 失敗，CI typecheck 會擋            |
| 安全性   | 20     | 20      |                                                   |
| 可維護性 | 20     | 20      | `aboveFor`、`plainForInfo` 細、冇 infoDrop 回原物件 |
| 測試覆蓋 | 15     | 15      | 紅燈 worktree 實測                                |
| 性能     | 10     | 10      | `useMemo` deps 係 primitive                        |
| 代碼風格 | 10     | 10      |                                                   |
| **總分** | **85** | **100** |                                                   |

**結果：❌ fail**（hard gate）

## 核對結果

- **TDD**：worktree 跑 9b1d410：6 個紅 —— `square.test` 冇 `aboveNote`／`infoDrop`；`bookletClearance` 有簡介最高一列高過移低咗嘅行、`plainForInfo` 未有（import 唔到，CLAUDE.md 容許）；`HomeSceneSquareBooklet` 4.5 格冇簡介被藏、欄頂 330 ≠ 378／427。S-969 嘅 controlGap 測試本身綠（鎖現有數值，合理）。`fix:` commit 冇改測試檔。
- **設計稿**：`above` 4.8、`aboveNote` 4（`HV_BOOK_ABOVE.note`）、`aboveLowered` 3（`favouritesNote`）✅；`infoDrop.note` = `SQUARE.info.note.pitch` = round(30 × 38/24) = 48 ✅、`origin` = `SQUARE.info.origin.belowTrack` = round(30 × 36/22) = 49 ✅（`HV_INFO_EXTRA`）；欄頂 330／378／427 ✅；「lowered」= 簡介 + 原本嗰隻碟，同設計稿 `songNote && songFrom` 一致；暫停直排同冇時間標記用同一個 `plainForInfo` 版面 ✅。
- **手機／Duo 不變**：手機冇 `roll.rows`、冇 `infoDrop` → `rollLayoutFor`／`plainForInfo` 回原物件；Duo 打開・橫 `rows` 冇 `aboveNote` → 有簡介冇落一行時照舊；`LidBooklet` 唔傳 `introNote`。`HomeSceneMarkup` 快照、`HomeSceneBooklet`、`OpenPortraitBooklet`、`AppSplit`、`splitBookClearance` 照過。
- **S-969**：註解改用實測 ≈ 634；新測試成首歌掃描，同曲詞編監同高嘅弧線列右邊離最長名欄 ≥ controlGap ✅。`minLeft` 改 `expect.any(Number)`（唔再自己比自己）✅。
- **S-968**：`.claude/CLAUDE.md` 已加；`.proj-docs/qa/plans/player-booklet.md` 仲未列 `HomeSceneSquareBooklet.test.tsx`（QA 凍結時補）。
- 已知未決（唔係 finding）：Favourites 單曲 + 簡介左上次序（app：簡介 → 歌號 → 原本嗰隻碟；設計稿：簡介 → 原本嗰隻碟 → 歌號），等用戶。

## 🔴 C-005 — `rollPose.ts` 用咗冇 import 嘅型別，type check 失敗

- 位置：`apps/player/src/lyrics/rollPose.ts:88` `const aboveFor = (rows: RollRowsLayout['rows'], ...)`
- L1：Hard Gate「Type check exit 0」；`.github/workflows/ci.yml` 跑 `npm run typecheck`。
- L2：`npm run typecheck` → `TS2304: Cannot find name 'RollRowsLayout'`（32280f8 時綠）。另外就算 import 咗，`RollRowsLayout` 本身冇 `rows` 欄，`['rows']` 都會錯。
- 方案 A（推薦）：改做 `rows: RollLyricsLayout['rows']`（`RollLyricsLayout` 已經 import），一行。
- 方案 B：import `RollRowsLayout`，參數型別寫 `rows: RollRowsLayout | undefined`。
- Commit：`fix: C-005 | rollPose aboveFor 參數型別`（淨改型別，唔使 `test:`；typecheck 就係驗證）。

## 🟢

- S-972：`square.test` 嘅 `infoDrop` 期望值讀 `SQUARE.info`（`origin.belowTrack`），冇用設計稿 `HV_INFO_EXTRA` 48／49 字面值鎖住（`note.pitch` 有公式斷言，`origin` 冇）；可以喺 `MOCKUP` 加 `infoExtra: { noteDy: 48, originDy: 49 }` 對數。
- S-973：`bookletView.hasIntroNote` 冇直接 unit test（經 `HomeSceneSquareBooklet` 間接覆蓋）；可以喺 `bookletView.test.ts` 加 null track／冇簡介／有簡介三個 case。

## Handoff receipt（re-review）

```handoff-receipt
protocol: 1
status: fail
score: 85/100
stage: T2
ledger: n/a
hard_gates:
  lint: pass
  type_check: fail
  tests: pass
  coverage: "100%"
next_action: invoke_developer
next_agent: frontend-developer
branch: "feature/t-093e-square-booklet"
context: "W-176 option B and S-969 match mockup 42688a3 and phone/Duo are unchanged, but tsc fails: rollPose.ts:88 RollRowsLayout['rows'] -> use RollLyricsLayout['rows'] (C-005); then re-review C-005 only"
blockers:
  - "C-005: npm run typecheck fails (TS2304 in apps/player/src/lyrics/rollPose.ts:88)"
```

---

# Re-review 2 — C-005、S-973

- 日期：2026-12-12；目標：f2260dd `fix:`（C-005）、a127fca `test:`（S-973）；HEAD f2260dd
- 總評：✅ pass（100）— C-005 已修；冇 🔴／🟡

## Hard Gates

all pass — `npm run lint` exit 0；`npm run typecheck`（`tsc -b`，全部 workspace）exit 0（reviewer 自己跑）；相關 unit（`bookletView.test`、`lyrics/**`、`bookletClearance.test`、`HomeSceneSquareBooklet.test`）13 檔 224 測試綠。

## 核對結果

- **C-005**：`aboveFor` 參數改做 `RollLyricsLayout['rows']`（即係 `RollRowsLayout | undefined`），淨改型別一行，行為不變；commit 格式 `fix: C-005 | …` ✅。
- **S-973**：`hasIntroNote` 加有簡介、`null`、空白簡介、冇歌四個 case；空白（`'  '`）經 `noteOf` 當冇，同 `creditsLowered` 一致 ✅。係鎖現有行為嘅 `test:`（本身綠），合理。
- 仍然開放：S-972（`infoDrop` 用設計稿 `HV_INFO_EXTRA` 字面值鎖）入 backlog；S-968 frozen plan `player-booklet.md` 由 QA 凍結時補新測試檔。

## Handoff receipt（re-review 2）

```handoff-receipt
protocol: 1
status: pass
score: 100/100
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
context: "C-005 fixed (f2260dd), typecheck exit 0 verified by reviewer; S-973 tests added; only S-972 (backlog) and S-968 frozen-plan entry remain"
```
