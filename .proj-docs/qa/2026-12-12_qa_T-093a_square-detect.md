# QA — T-093a HomeView 正方形判斷 — 2026-12-12 — S1

- Tier: T1 | Commit: cbec2ab（branch `feature/t-093a-square-detect`；base `git merge-base HEAD origin/docs/t-093-homeview-split` = 5d4e486，內容 = develop 1aadea7）| Verdict: ✅ pass
- Ledger: SKIP 27 / REVERIFY 4（`player-pwa`、`player-foundation`、`player-core` 行 S1；`duo-integration` 係 S2 journey，留 UAT／S3）/ UNCOVERED 0 / IGNORED 2
- Plans：`player-pwa`、`player-foundation`、`player-core` 各加一行 T-093a；3 條鏈凍結 @cbec2ab

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | ✅ | 22 s |
| `npm run typecheck` | ✅ | 11 s |
| `npx vitest run --project @r-gram/player` | 4329 / 4329 ✅ | 123 s |
| 改動源檔覆蓋率（`deviceClass`、`useStageFit`、`useModeFocus` 經 4 個測試檔） | lines 100%、stmts 100%、branch 98.21% | 8 s |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`（HEAD、1aadea7 worktree） | ✅ 兩邊 | — |

## 零改變（真 build HEAD 對 1aadea7；Chromium `/opt/pw-browsers/chromium`，dpr 2，`reduce`，stub catalog，每邊 3 次）

| 尺寸 | 輸入 | 結果 |
|------|------|------|
| 393×852 | 觸控 | byte-identical（viewBox 1080×2341） |
| 544×544 | 觸控、滑鼠 | byte-identical（照畫手機 1080×1920，未接入） |
| 544×530 | 觸控、滑鼠 | byte-identical（兩邊都出「請打直」） |
| 426×612／876×612／612×876 | 觸控 | byte-identical（1552／755／1546） |
| 852×393 | 觸控 | byte-identical（「請打直」） |

- 每格 base、head 各自亦有相同一對；0 page error

## Focus 交返（真 build，同一頁）

- 544×544 focus「開啟歌單」→ 544×530（出「請打直」，focus 去 body）→ 544×544：focus 返「開啟歌單」；觸控、滑鼠，HEAD 同 1aadea7 一樣（W-174 已修）

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- `duo-integration`（S2）因 `deviceClass.ts` 改咗而 REVERIFY：S1 唔做 journey；今次 AC-1 嘅尺寸已經 byte-identical，下次 UAT／S3 重新 freeze
- `square` 未有真機驗證（R-11、U-40，用戶）；`useStageFit` 嘅 `square` 喺 App 未用到（T-093g 接入時驗畫面）
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/t093a-qa/`（冇入 repo）

## 建議補測
- none（純範圍判斷同映射，改動檔 lines 100%；邊界 519／520／568／569 已有 `deviceClass.test`）

```handoff-receipt
agent: quality-assurance
task: T-093a
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_T-093a_square-detect.md
tickets: none
context: player-pwa/foundation/core re-frozen @cbec2ab; 4329/4329 player tests; 9 viewports byte-identical vs 1aadea7; focus return 544x544↔544x530 ok; duo-integration S2 left for UAT
```
