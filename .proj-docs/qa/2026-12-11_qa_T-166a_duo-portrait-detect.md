# QA — T-166a Duo 直度判斷同縮放 — 2026-12-11 — S1

- Tier: T2 | Branch: `feature/t-166a-duo-portrait-detect` | Commit: `f4fada6`（code `f461357`）| Verdict: ✅ pass
- Ledger（base `b83c875` = `git merge-base HEAD origin/develop`）: SKIP 27 / REVERIFY 3（player-pwa、player-foundation、player-core）/ UNCOVERED 2（`stage/layouts/duoOpenPortrait.ts`、`stage/fitPaneStage.test.ts` → 歸 player-foundation）/ IGNORED 3
- Plans: `plans/player-pwa.md`（AC-16 新）、`plans/player-foundation.md`、`plans/player-core.md`（各加 2026-12-11 T-166a 一行）
- Review: `reviews/2026-12-11_review_T-166a_duo-portrait-detect.md` 100

## Runs

| Command | Result | Time |
| --- | --- | --- |
| `npm run lint` | exit 0（eslint + prettier） | ~1 min |
| `npm run typecheck` | exit 0 | ~1 min |
| `npx vitest run --project @r-gram/player` | 325 files / 3797 tests 全綠 | 137 s |
| `vitest --coverage`（`src/stage`、`useModeFocus` 測試；改動檔） | lines 100%、branches 98.8%（`useModeFocus.ts` 96.6%，line 59 係舊碼） | ~30 s |
| `npm run build -w apps/player` | exit 0；precache 17 項（同前一樣） | ~40 s |
| `git diff b83c875 HEAD -- apps/player/src/app/__snapshots__/` | 冇改 | — |
| Playwright `t166a-qa/qa.cjs`（develop worktree build 對 HEAD build；catalog stub；`serviceWorkers: 'block'`；外部 request 0） | 15 個 case 全部符合預期（見下） | ~3 min |

### 瀏覽器結果（scratchpad `t166a-qa/`）

- 像素一樣（develop 對 HEAD）：393×852、430×932、426×612、466×678、612×876（觸控）、768×1024、876×612（觸控）、1920×1080：每個 viewport 都有 byte 一樣嘅 develop／HEAD 截圖；舞台類型一樣（876×612、1920×1080 = split，其餘 = portrait）
- 890×626、876×613（觸控＋滑鼠）：develop =「請打直」，HEAD = split 舞台（viewBox 1080 × 759.6／755.8，冇 `inert`，冇露底）
- 1280×1024（滑鼠）、1080×810（觸控）、852×393（觸控手機打橫）：兩邊都「請打直」，舞台 `inert`，截圖 byte 一樣
- console／pageerror：0

## Hard Gates

all pass（PWA gate：冇改 SW、manifest、更新邏輯、build 設定 → 唔使做 vN→vN+1；Security／Performance：n/a）

## Findings

### 🟢 / Observation

- Observation（環境）：同一個 build 喺同一個 viewport 重影，Chromium 會出兩款截圖（只喺紋理區有分別，max Δ 4–16），develop 同 HEAD 都會出兩款（426×612 各影 8 次，兩款都有出現）。所以像素比對要「每邊影幾次，至少有一對 byte 一樣」，唔可以只影一次就比；同 T-166a 冇關
- Observation：`apps/player/dist` 係用 `VITE_CATALOG_URL=https://api.example/…` build 嘅（gitignore 咗，唔入 commit）

## 建議補測

- none（範圍邊界、例外、`fitPaneStage` 三條路徑、`FIT_FOR` 五個模式、`shownStage` 都已經有 unit test）

```handoff-receipt
protocol: 1
status: pass
stage: S1
ledger: "freeze player-pwa S1, player-foundation S1, player-core S1 @ f4fada6"
hard_gates:
  tests: pass
  coverage: pass
  no_blocking_finding: pass
  pwa_update: n/a
  security_data: n/a
  performance: n/a
next_action: commit_qa_docs
next_agent: main
branch: "feature/t-166a-duo-portrait-detect"
blockers: none
context: "T-166a S1 pass。player-pwa（AC-16 Duo 範圍、「請打直」回歸）、player-foundation（fitPaneStage、useStageFit、duoOpenPortrait 新入 scope）、player-core（useModeFocus）已 freeze。冇 CUI ticket。2 條 Observation（Chromium 截圖兩款係環境；dist 用 stub catalog URL build）。"
```
