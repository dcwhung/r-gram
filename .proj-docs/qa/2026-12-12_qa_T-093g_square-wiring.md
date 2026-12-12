# QA — T-093g HomeView 接入 App、Preload、全格截圖 — 2026-12-12 — S1

- Tier: T2 | Commit: 78c5dc2（branch `feature/t-093g-square-wiring`；code = d638323；base `git merge-base HEAD origin/develop` = 4978ec1）| Verdict: ✅ pass
- Ledger: SKIP 27 / REVERIFY 4（`player-core`、`player-foundation`、`player-pwa` 行 S1；`duo-integration` 係 S2 journey，留 UAT／S3）/ UNCOVERED 2（`AppSquare.test.tsx`、`sceneLayout.test.ts` → 入 `player-core`）/ IGNORED 2
- `player-startup`、`player-mv` SKIP（今次冇改佢哋嘅檔；Preload 同電視喺下面真 build 一齊睇）
- Plans：`player-core`（scope 加兩個新測試檔）、`player-foundation`、`player-pwa` 各加一行 T-093g；3 條鏈凍結 @78c5dc2

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | exit 0（連 Prettier） | — |
| `npm run typecheck` | exit 0 | — |
| `npx vitest run --project @r-gram/player` | 359 檔、4602 passed / 6 skipped，exit 0 | 126 s |
| 改動源檔覆蓋率（`App`、`sceneLayout`、`useModeFocus`、`deviceClass`、`usePhoneLandscape`、`square`；15 個測試檔 246 個） | lines 100%；branch 95.12%（`App` 90、`useModeFocus` 96，其餘 100） | 15 s |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`（HEAD、4978ec1 worktree） | ✅ 兩邊 | — |

## 真 build（Chromium `/opt/pw-browsers/chromium`，dpr 2，stub catalog／音檔／MV；harness 喺 scratchpad）

- 判斷：544×544（觸控、滑鼠）、544×530（觸控、滑鼠）、568×520（觸控、滑鼠）= viewBox 1080×1080、冇「請打直」；530×544 = 1080×1108.5（高出部分 `--stage-extra`）；569×530、560×519（觸控、滑鼠）照出「請打直」，同 4978ec1 byte-identical（852×393 觸控亦一樣）
- Preload／失敗：544×544（觸控、滑鼠）、568×520、530×544：重試框 145×62.5／138.6×59.7／141.3×60.8 CSS px（≥ 44），同「R Gram」、提示、副題全部唔重疊（544：重試底 449.3、「R Gram」頂 452.4）；Preload 位置對設計稿 Preload 格一致
- 轉模式 544×544 → 393×852 → 876×612 → 544×544（`reduce` 觸控、`no-preference` 觸控、`reduce` 滑鼠）：同一個 `<audio>`（1 個）一直播、`currentTime` 一直行；歌書、弧線歌單開住就保持；MV 同一個 `<video>` 繼續播；冇再升起（150 ms 時冇電視動畫）；focus 留喺「觀看 MV」／歌書掣／listbox／電視組
- 零改變（HEAD 對 4978ec1，每格每邊 3 次，Preload、失敗、主頁、歌書、電視）：393×852、426×612、612×876、876×612（觸控）、1280×800（滑鼠）全部有 byte-identical 一對
- 設計稿對照（自己重影 544×544：主頁、歌單、播緊、暫停、歌書有時間標記、暫停直排、MV、轉碟；睇開發者 sbs：長創作人員、拎住另一隻碟、Favourites 碟／歌單、530×544 上下撥預覽）：零件位置、層次、壓暗範圍同設計稿一致；差異只係 stub 資料（碟名、歌數、冇封面）同 S-988 已列嘅三點
- 0 page error（全部 script）

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- Observation：MV 開住時轉模式，focus 由「暫停 MV」去電視組（`MV 電視`），返 544 仍喺電視組；屬既有行為（review 已列），符合 `duo-integration` AC-2「focus 留喺電視」
- `duo-integration`（S2）因 `App.tsx`、`sceneLayout.ts`、`deviceClass.ts`（同之前 develop 改咗嘅 `HomeScene.tsx`）STALE：S1 唔做 journey；今次 AC-1 尺寸已 byte-identical、轉模式已驗，下次 UAT／S3 重新 freeze
- HomeView 真機（U-40）未驗，屬用戶
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/t093g-qa/`（冇入 repo）

## 建議補測
- none（接線同映射；改動檔 lines 100%，`AppSquare.test` 已包尺寸 × 輸入、Preload、失敗、轉模式）

```handoff-receipt
agent: quality-assurance
task: T-093g
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_T-093g_square-wiring.md
tickets: none
context: player-core/foundation/pwa re-frozen @78c5dc2 (player-core scope + AppSquare.test, sceneLayout.test); 4602/4602 (+6 skipped) player tests; square sizes no rotate notice, 569x530/560x519 still rotate; round trip keeps audio/video/booklet/list/focus; 5 non-square viewports byte-identical vs 4978ec1; duo-integration S2 left for UAT
```
