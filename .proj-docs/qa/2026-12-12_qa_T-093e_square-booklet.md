# QA — T-093e HomeView 歌書（square booklet）— 2026-12-12 — S1

- Tier: T2 | Commit: 01cb420（branch `feature/t-093e-square-booklet`；base `git merge-base HEAD origin/develop` = c7e1866）| Verdict: ✅ pass
- Ledger: SKIP 29 / REVERIFY 2（`player-booklet`、`player-foundation`）/ UNCOVERED 1（`app/HomeSceneSquareBooklet.test.tsx` → 按 CLAUDE.md 入 `player-booklet`，S-968）/ IGNORED 3。`player-core`、`player-home` 冇改 = SKIP
- Plans：`player-booklet.md`（scope 加新測試檔 + AC-25 一行）、`player-foundation.md`（一行）；兩條鏈凍結 @01cb420

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | ✅ exit 0（ESLint + Prettier） | — |
| `npm run typecheck` | ✅ exit 0（C-005 已修） | — |
| `npx vitest run --project @r-gram/player --coverage` | 354 files / 4529 passed、6 skipped、1 todo | 144 s |
| 改動源檔覆蓋率 | lines／statements／functions 全部 100%；branches：`BookletCredits` 80、`creditRows` 95.2、`rollPose` 96.8，其餘 100 | — |
| 臨時接入 build（scratchpad `git archive` HEAD，`sceneLayout` 加 `square: SQUARE`、`shownStage` 唔再將 square 當直度；唔入 repo）+ base c7e1866 build | ✅ 兩邊 | — |

## 對設計稿（`origin/feature/T-092-homeview-mockup` @f4cc1d4，544×544，dpr 2，`reduce`，stub catalog + 佔位歌詞）

- 曲詞編監：基線 878／922／966／1010、標籤 21／名 24、名離標籤 39 同設計稿一樣；名右邊 1009.8 = 規格 1080 − 70（設計稿格量到 989.7，見 Observation）；有簡介、Favourites 單曲有簡介都唔落（D231）
- 弧線（`#noteGrid` 第 5／7 格）：冇簡介上面 4.8 格、單曲有簡介 4 格（頂行底 392 喺「第 nn 首」行下面，字冇疊）、Favourites 單曲有簡介 3 格（頂行頂 419.2 > 左上第四行底 415.9）
- 直身一欄（`#grid` 第 9 格、`#noteGrid` 第 6／8 格）：冇時間標記欄頂 332／380／429（設計稿 330／378／427 + 字形頂）；暫停直排同樣喺「第 nn 首」行（或者原本嗰隻碟）下面開始，左上文字冇被遮
- 長名（S-970）：四行縮到 18／20／18／18 再「…」，標籤左邊 693.9 ≥ `minLeft` 685，名右邊 ≤ 1010；0 page error（10 格）
- 手機零改變：393×852 單曲有簡介（冇時間標記、暫停直排、Favourites 暫停直排）base 對 HEAD DOM 一樣、截圖逐 pixel 一樣

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- O-1 設計稿 `creditsOrigin()` 用 `textWidth` 估計，估闊咗約 20，格入面名右邊停喺 989.7；App 用真量度，右邊 1009.8 = 規格「最長嗰行右邊 = 1080 − 70」。App 啱，唔使改（設計稿下次改先順手修）
- O-2 S-970（known）：名縮到 18 ≈ 9 CSS px，等 T-093g 截圖畀用戶睇；S-972 backlog
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/t093e-qa/`（`shots/`、`cells.cjs`、`mock.cjs`；冇入 repo，接入用嘅 source copy 已刪）

## 建議補測
- none（改動源檔 lines 100%；`HomeSceneSquareBooklet.test`、`creditRows.test`、`square.test`、`bookletClearance.test` 鎖住右下錨點、行數同欄頂）

```handoff-receipt
agent: quality-assurance
task: T-093e
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_T-093e_square-booklet.md
tickets: none
context: player-booklet + player-foundation re-frozen @01cb420 (HomeSceneSquareBooklet.test joins player-booklet, S-968); 4529 player tests green; wired-harness 544x544 matches mockup f4cc1d4 cells; phone 393x852 pixel-identical vs base
```
