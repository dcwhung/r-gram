# QA — T-166b Duo 闔上・直版面表補齊 — 2026-12-11 — S1

- Tier: T1 | Branch: `feature/t-166b-duo-closed-layout` | Commit: `5ff929f`（code `0e9ddae`）| Verdict: ✅ pass
- Ledger（base `0eb8654` = `git merge-base HEAD origin/develop`）: SKIP 27 / REVERIFY 2（player-foundation、player-startup）/ UNCOVERED 2（`stage/layouts/testing/mockupTitle.ts` → player-foundation；`app/Turntable.test.ts` → player-home，同 `Turntable.tsx` 一條鏈）/ IGNORED 2
- Plans: `plans/player-foundation.md`（AC-38 新）、`plans/player-startup.md`、`plans/player-home.md`（各加 2026-12-11 T-166b 一行）
- Review: `reviews/2026-12-11_review_T-166b_duo-closed-layout.md` 100

## Runs

| Command | Result | Time |
| --- | --- | --- |
| `npm run lint` | exit 0（eslint + prettier） | ~1 min |
| `npm run typecheck` | exit 0 | ~1 min |
| `npx vitest run`（`apps/player`，即 `@r-gram/player`） | 326 files / 3920 tests 全綠 | 153 s |
| `vitest --coverage`（`stage/layouts`、`flagScene` 測試；改動檔） | `duoPane.ts`、`duoSplit.ts`、`flagScene.ts` lines／branches 100%；`testing/mockupTitle.ts` lines 100%、branches 66.7%（測試工具，`?? 0`） | ~40 s |
| `npm run build -w apps/player` | exit 0；precache 17 項（同 develop 一樣） | ~40 s |
| `git diff 0eb8654 HEAD -- apps/player/src/app/__snapshots__/` | 冇改 | — |
| Playwright `t166b-qa/qa.cjs`（develop worktree build 對 HEAD build；catalog stub：Komorebi + 「We Are RubberBand (Greatest Hits)」；每邊每個 viewport 開 3 次；`serviceWorkers: 'block'`；對外 request 全部 abort） | 見下 | ~9 min |
| Playwright `t166b-qa/preload.cjs`（catalog hang／失敗） | 6 個 case 都有 byte 一樣嘅 develop／HEAD 截圖 | ~4 min |

### 瀏覽器結果（scratchpad `t166b-qa/`）

- 狀態：主頁 → 播 Komorebi → 轉去最長碟名（拎住另一隻碟）→ 播最長碟名 → 開歌書
- 393×852、426×612（仍然係手機舞台 1080 × 1920）：四個狀態都有 byte 一樣嘅 develop／HEAD 截圖；拎住另一隻碟兩邊都係 48 號截「…」（手機下限不變）
- 876×612（觸控）、1920×1080：主頁、播緊、歌書 byte 一樣；淨係「拎住另一隻碟」唔同，差異框只喺碟名嗰行（876：x 27–307、y 64–78）
    - develop：「We Are RubberBand (Greatest…」48 號；HEAD：「We Are RubberBand (Greatest Hits)」43 號成個顯示，右邊 783 < 細唱片機左邊 `rightWhenHeld` 798
    - 設計稿 `_mockups_/iphone-duo/index.html`「打開・橫：最長碟名：We Are RubberBand (Greatest Hits)」格：成個顯示、38.6 號；「最長碟名（播緊）」格 49.9 號。HEAD 同設計稿一樣成個顯示、一行、唔撞細唱片機（`t166b-qa/sbs-876-hold.png`、`mockup-split-hold.png`）
    - 播緊同歌書：兩邊都係 57 號成個顯示（左屏全闊 1010，48 已經放得落），所以歌書嘅 38 下限喺呢個碟名冇作用，屬預期
- Split Preload（426×612、876×612、1920×1080 × 載入中、載入失敗）：develop／HEAD byte 一樣
- console／pageerror：0

## Hard Gates

all pass（PWA gate：冇改 SW、manifest、更新邏輯、build 設定；Security／Performance：n/a）

## Findings

### 🟢 / Observation

- Observation：App 打開・橫拎住另一隻碟嘅最長碟名係 43 號，設計稿 38.6：設計稿用估算字闊（`textWidth`：拉丁字 0.56 em），App 用真字體量度，放得落就用較大字級；兩邊都成個顯示，冇違反 S-905（下限 38）
- Observation（環境，同 T-166a）：同一個 build 重影會出兩款紋理像素，所以每邊影 3 次再搵 byte 一樣嗰對

## 建議補測

- none（`duoPane.test`、`duoSplit.test`、`clearance`／`bleedClearance`、`flagScene.test`、`Turntable.test` 已鎖住新值同三個最長碟名）

```handoff-receipt
protocol: 1
status: pass
stage: S1
ledger: "freeze player-foundation S1, player-startup S1, player-home S1 @ 5ff929f"
hard_gates:
  tests: pass
  coverage: pass
  no_blocking_finding: pass
  pwa_update: n/a
  security_data: n/a
  performance: n/a
next_action: commit_qa_docs
next_agent: main
branch: "feature/t-166b-duo-closed-layout"
blockers: none
context: "T-166b S1 pass。player-foundation（AC-38；mockupTitle 入 scope）、player-startup（flagSceneFor designHeight）、player-home（Turntable.test 入 scope）已 freeze。手機同 426×612 像素不變；打開・橫淨係拎住另一隻碟嘅最長碟名由截短變成個顯示（43 號，對設計稿）。冇 CUI ticket；2 條 Observation。"
```
