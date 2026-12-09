# Batch Review — 2026-12-09 23:31 UTC — audit v1.0.0 修正（第 3 批）

- 審閱者：Code Reviewer（獨立，冇參與實作）
- 範圍：branch `chore/release-v1.0.0`
  - Section A：Lane H `refactor/player-shared-constants`，`git diff 58cc3b3 93bfdbd`（唔計淨係 docs 嘅 `e57a43e` 第 2 批 review 報告）
  - Section B：main agent 對上兩批 review 嘅修正：`7d3c210`、`03b35b2`、`58cc3b3`
- 來源：`.proj-docs/reports/2026-12-09_22-20_audit-report_v1.0.0.md`（A-015、A-016、A-022）、第 1 / 2 批 review（S-733 至 S-740）
- Tier：Section A T1（播放端零行為重構，跨多條鏈）；Section B T1（Worker 細修）+ T0（docs）

## 整體 verdict

- 涵蓋 commit：`1b359a9`、`7f7b2ae`、`c5f52eb`、`b3595a9`、`0a2218e`、`c7c90db`、merge `ad8fa54` / `93bfdbd`；`7d3c210`、`03b35b2`、`58cc3b3`
- Hard gates（臨時 worktree @ `93bfdbd`，跑完已移除）：all pass
  - `npm ci` 0、`npm run lint`（ESLint + Prettier）0、`npm run typecheck` 0、`npm run build -w apps/player` 0
  - 播放端：`npx vitest related --run <75 個改動檔>` → 292 files / 3261 tests 全綠
  - Worker：`vitest --project @r-gram/api` `edgeCache`、`oauthCallback`、`catalogEdgeCache`、`catalogImage` → 4 files / 76 tests 全綠
  - TDD：將 `edgeCache.ts` 換返 `03b35b2` 版本，S-738 新 test 失敗（1 failed / 8 passed），換返即綠
  - Coverage：新模組（`math`、`script`、`cssVars`、`viewportEvents`、`typography`）每個都有直接 unit test；security scan n/a（冇新依賴）
- 🔴 0、🟡 0、🟢 3、Observation 1
- 整體 score：100/100 — Status：✅ pass

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 每份合併嘅常數 / 函數逐個對過，數值同公式一樣 |
| 安全性 | 20 | 20 | Cache API 出錯唔再變 500 |
| 可維護性 | 20 | 20 | 🟢 S-741 至 S-743 唔扣分 |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | lint 全過 |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## Section A — Lane H `refactor/player-shared-constants`（A-015、A-016、A-022、S-733、S-736）— ✅ pass（100）

核對項（全部成立）：
- **數值 / 公式**：`DEG_TO_RAD`（`Math.PI / 180`）、`RAD_TO_DEG`、`FULL_TURN_DEG` 360、`HALF_TURN_DEG` 180、`MS_PER_SECOND` 1000、`BLUR_PER_DEVIATION` 2、`HTTP_OK` 200 同舊值一樣。`easeOutCubic` = `1 − (1 − k)³`，同 `skipMotion`、`rollGlide`、`gustAt` 三處舊式一樣。`clamp01`：`arcRows` 舊式 `max(0, min(1, v))` 同新式 `min(1, max(0, v))` 對所有數（連 NaN → NaN）結果一樣。`lerp` 冇夾，同舊式一樣。
- **`isCjk` 界線**：`>= 0x2E80`，`textMeasure`、`labelWord` 原本都係 `?? 0` → 等價。`breakAt.isWordChar`：舊式空字串 `?? CJK_FROM` → 唔係字元；新式 `!isCjk('')` → 係字元。但 `chars` 嚟自 `Array.from(text)`，唔會有空字串元素，出界係 `undefined`（已經擋）→ 冇行為改變。
- **字重**：15 處舊常數逐個對 `PHONE_TYPOGRAPHY`（300 / 400 / 500 / 700 / 900）：useArcTitles 700→bold、BookletCredits 400→regular、PausedColumn 700→bold、PlainLyrics 500→medium、RollingLyrics 700→bold、labelWord 400、flagTagline 400、useShownTitles 500 / 400、AlbumLines 400 / 900 / 400、MiniCaption 400 / 700、TvStrip 300 / 700、UpdateButton 400、noteLine 400、songFit 700 → 全部一樣。`typography.test.ts` 鎖住數值同「主版面、電視係同一份表」。
- **Import cycle**：`math`、`script`、`units`、`viewportEvents` 冇 import；`cssVars` 只 type-import React；`typography.ts` 只 type-import `types.ts` → 全部係葉，唔會整出新循環。`labelWord`、`flagTagline`、`noteLine`、`songFit`、`AlbumLines` 直接 import `stage/layouts/typography`，唔經 `stage/layouts/index`，所以唔會拉入 `phone.ts` → `geometry` 等，理由成立。`units.ts` 經 `catalogCaching.ts`、`fontSource.ts` 俾 `vite.config.ts`（Node）讀；佢冇 import，build 過到。
- **`cssVars` typing**：key 限 `` `--${string}` ``、值限 `string | number`，斷言只做一次；`@ts-expect-error` test 由 typecheck 鎖住（漏 `--` 會出 compile error）。jsdom test 證明數字變 `'2'`、唔加 px，同普通 style 混用冇問題。`HeldGhost`、`MachineGhost` 改咗做 spread，冇再 `as CSSProperties`，style 由 TS 結構檢查。
- **S-736**：`MEDIA_ERR_*` 改做有名常數，數值 1–4 跟 HTML 標準，對照表內容一樣。
- **`.claude/CLAUDE.md`**：`player-foundation` 加咗 `stage/layouts/typography`、`src/hooks/**`、`src/utils/{pointer,storage,fetchWithTimeout,math,script,cssVars}.ts`、`src/config/units.ts`；檔案全部存在，冇同其他鏈重疊（ledger 冇呢啲路徑），同 `plans/player-foundation.md` 嘅「`src/**` 減除外」一致。frozen plan 檔案清單由 QA 喺 S1 重新 freeze。
- **刻意例外（直接 import `PHONE_TYPOGRAPHY`）**：接受。五個模組都冇 `StageLayout` 參數（`InfoLayout`、`LabelWordLayout`、模組常數），而 `LayoutId` 只有 `'phone'`（`stage/layouts/types.ts:8`）。加第二個版面時要處理 → S-741。

## Section B — main agent 修正（S-734、S-735、S-738、S-739、S-740）— ✅ pass（100）

- `7d3c210`（T0 docs）：兩份 spec 喺 D107 / T-113 嗰幾行加 A-003 註，舊文字保留；backlog B-135 清楚列出部署後要驗嘅項目。✅
- `03b35b2` → `58cc3b3`（S-738）：`match()` 用 `.catch` 當 miss、`console.warn`，照讀 R2；先 commit test 再 commit fix，RED 已經重現（見上面）。✅
- S-739：錯誤訊息改做 `not a JSON object`，同 `isRecord` 檢查一致；冇 test 鎖訊息字眼，冇需要。✅
- S-740 / B-136：`edgeCache.ts` 檔頭寫明刻意唔 purge 同 workers.dev 限制，backlog 有部署後驗證步驟。✅
- **Version bump（B-104）**：S-738 / S-739 改 Worker 行為。`apps/api/package.json` 同 `package-lock.json` 已經係 `1.0.1`（`e05f4ef`，同一個未發佈批次）。部署 branch `origin/claude/charming-cannon-8yulp0`（同 `origin/main`）@ `c58409e` 仲係 `0.1.8`，冇 `e05f4ef` → 1.0.1 未部署過，**唔使再升**。✅

## 🟢 Suggestion / Observation

- S-741：`components/{disc/labelWord.ts:8, flag/flagTagline.ts:8, info-block/noteLine.ts:6, info-block/songFit.ts:6, info-block/AlbumLines.tsx:6}` 直接讀 `PHONE_TYPOGRAPHY`，其他元件就讀 `layout.typography`。同一張表有兩條路（簡介字重：`SongNote` 經 `NOTE_WEIGHT`，歌單欄經 `layout.typography`）。加第二個裝置版面時改做經 layout 傳入，併入 B-127。
- S-742：`components/info-block/noteLine.ts:9`：`NOTE_WEIGHT` 註解寫「左上同歌單欄共用」，但 `useShownTitles` 已經改讀 `layout.typography.weights.regular`，而家得 `SongNote` 用。註解要更新。
- S-743：`components/flag/flagMesh.ts:87`（今次改過嘅 `gustAt`）仲係手寫 `Math.min(1, Math.max(0, …))`；`metal/lathe.ts:31`、`tv/knobAngle.ts:12`、`tv/knobKeys.ts:12`、`mv/mvAudio.ts:53`、`rotate-notice/RotateInfo.tsx:64`、`textures/paintTexture.ts:38` 一樣。可以改用 `clamp01`。唔喺 A-015 列明嘅五處入面，唔 block。
- O-1：`apps/api/src/catalog/edgeCache.ts:63`：`.catch` 只接到 reject，`caches.default.match` 同步 throw 就接唔到。workerd 實際係回 Promise，重現唔到，只記錄。

## ✅ 做得好嘅地方

- 每個新 util 都有細而準嘅 test（`isCjk` 界線 ±1、`clamp01` 兩邊、`cssVars` 嘅 compile-time 檢查）。
- `typography.ts` 刻意放喺葉模組避開循環，檔頭寫低原因；`units.ts` 寫明 Node 會讀，唔好 import 瀏覽器嘢。
- S-738 先 commit test，test 失敗可以重現，跟足 TDD。

## 修訂代碼

冇 🔴 / 🟡，唔使修訂。

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
mode: batch
scope: chore/release-v1.0.0 — Lane H refactor/player-shared-constants (58cc3b3..93bfdbd) + 7d3c210, 03b35b2, 58cc3b3
report: .proj-docs/reviews/2026-12-09_23-31_review_audit-fixes_batch-3.md
status: pass
score: 100
fixes:
  - A (Lane H, A-015/A-016/A-022/S-733/S-736): pass 100
  - B (S-734/S-735/S-738/S-739/S-740): pass 100
hard_gates:
  lint: pass
  typecheck: pass
  tests: pass (player related 292 files / 3261 tests; api 4 files / 76 tests)
  build_player: pass
  coverage: pass (new modules each have direct unit tests)
  no_critical: pass
  security_scan: n/a (no new dependencies)
findings: C 0 / W 0 / S 3 (S-741, S-742, S-743) / Observation 1
version_bump: not needed (apps/api 1.0.1 not yet deployed; deploy branch at 0.1.8)
next_action: proceed_to_qa
context: Zero-behaviour refactor verified; S-741..S-743 go to backlog (S-741 with B-127). QA: impact lists REVERIFY on 13 player chains and UNCOVERED new shared files (now owned by player-foundation per CLAUDE.md).
```
