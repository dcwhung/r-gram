# QA — T-093c HomeView 主畫面（square）— 2026-12-12 — S1

- Tier: T1 | Commit: a67f82a（branch `feature/t-093c-square-home`；base `git merge-base HEAD origin/develop` = 833e76f）| Verdict: ✅ pass
- Ledger: SKIP 30 / REVERIFY 2（`player-foundation`、`player-holding`）/ UNCOVERED 1（`app/HomeSceneSquare.test.tsx` → 按 CLAUDE.md 入 `player-home`）/ IGNORED 3
- Plans：3 份各加一行 T-093c（沿用，冇重寫）；3 條鏈凍結 @a67f82a

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | ✅ | — |
| `npm run typecheck` | ✅ | — |
| `npx vitest run --project @r-gram/player --coverage --coverage.include='src/**/*.{ts,tsx}'` | 351 files / 4482 passed、6 skipped、2 todo（T-093d／e／f 未做，明文） | 150 s |
| 改動源檔覆蓋率 | `geometry.ts` lines 100%（branch 90，未覆蓋 109／187／261 係舊函數）；`held-tracks/` lines 100%；`square.ts`、`types.ts` 100% | — |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`（HEAD、`origin/develop` 833e76f worktree） | ✅ 兩邊 | — |

## 零改變（真 build HEAD 對 develop，Chromium `/opt/pw-browsers/chromium`，dpr 2，觸控，`reduce`，stub catalog，每邊 3 次）

- 拎住另一隻碟（播 Komorebi 第 1 首 → 轉碟去 Concert，歌單欄出）：393×852、426×612、612×876、876×612、544×544 每款 dev／head 有 byte-identical 一對（兩邊自己亦有相同一對）
- 主畫面：876×612、544×544 byte-identical；544×544 照出手機版（square 未接入 App），`held-hit` x = 0 兩邊一樣；0 page error

## 臨時接入（唔 commit；scratch worktree 改 `sceneLayout` + `useModeFocus`，544×544，Concert 加長到 14 首）

- HEAD：每行 `held-hit` x 178／闊 342（= 位置條到 right + rowReach，同設計稿第 1416 行 W-107）；三粒細掣中心 `elementFromPoint` 都係細掣；㩒播放模式：順序播放 → 全部重複
- 修正前（a496c12）：每行 x 0／闊 520；三粒細掣中心都係 `held-hit`；㩒播放模式冇反應 → 證明修正同新測試有效

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/t093c-qa/`（冇入 repo）

## 建議補測
- none（改動源檔 lines 100%；`clearance.test` 每款版面鎖住細掣淨空；`HeldTrackList.test`、`square.test`、`geometry.test` 鎖數值）

```handoff-receipt
agent: quality-assurance
task: T-093c
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_T-093c_square-home.md
tickets: none
context: player-foundation / player-holding / player-home re-frozen @a67f82a (HomeSceneSquare.test joins player-home); 4482 player tests green (6 skip/2 todo by design); real builds byte-identical vs develop incl. holding state on 5 viewports; temp SQUARE wiring proves small buttons take taps while holding (pre-fix they did not)
```
