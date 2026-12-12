# QA — T-167d 機蓋分欄歌單欄、全畫面弧線歌單 — 2026-12-12 — S1

- Tier: T2 | Commit: 295b0b0（branch `feature/t-167d-lid-track-grid`；base `git merge-base HEAD origin/develop` = 03141bb）| Verdict: ✅ pass
- Ledger: SKIP 26 / REVERIFY 4（`player-core`、`player-foundation`、`player-holding`、`player-list`）/ UNCOVERED 1（`app/OpenPortraitColumn.test.tsx` → `player-holding`，跟 CLAUDE.md 鏈表）/ IGNORED 3
- Plans：4 份各加一行 T-167d（`player-holding` scope 加 `OpenPortraitColumn.test.tsx`）

## Runs

| Command | Result |
|---------|--------|
| `npm run lint` | ✅ |
| `npm run typecheck` | ✅ |
| `npx vitest run --coverage`（`apps/player`，`--coverage.include='src/**/*.{ts,tsx}'`） | 341 files / 4210 tests ✅；All 98.52 / 94.23 / 98.56 / 99.24 |
| 改動檔覆蓋率（stmts / branch / funcs / lines） | lines 全部 100%；`SplitTrackGrid` 100 / 77.77、`TopLists` 100 / 75、`held-tracks/TrackGrid` 94.87 / 85.71、`splitColumn` 100 / 95；其餘 100% |
| `VITE_CATALOG_URL=… npm run build -w apps/player`（HEAD 同 develop worktree） | ✅ 兩邊 |
| 快照 `git diff origin/develop..HEAD -- '*.snap'` | 冇改 |

## 零改變（真 app，HEAD vs develop build，Chromium `/opt/pw-browsers/chromium`，dpr 2，每邊 3 次，stub catalog（7 隻碟：12／9／3／0／30／32 首、單曲）／音檔／歌詞）

- 手機 393×852：主頁、30 首碟歌單欄、弧線歌單、拎住另一隻碟（連細唱片機、歌單欄）6 張同一 hash；播緊 head 3 張 = dev 其中 2 張（`afb891dc…`；dev 第 1 次差少少，同邊之間都會出）
- 打開・橫 876×612：主頁、左屏 30 首分欄、弧線歌單、播緊、拎住另一隻碟 全部 6 張同一 hash
- 0 page error；對外請求全部 stub，冇被擋

## 場景對設計稿（scratchpad harness 渲染 `OpenPortraitScene` 612×876 dpr 2；接線版 App = scratchpad worktree 補丁令 `openPortrait` 用 `OpenPortraitScene`；兩樣都冇入 repo、已刪）

- 14 格同設計稿打開・直一致：歌單（㩒碟面）、Favourites 歌單、歌單（專輯未有歌）、Favourites 歌單（未有收藏）、中心係最後一首（接駁位）、歌少嘅碟（3 首）、歌單欄 3 首（一欄）／32 首（8 × 4，第 31、32 首佔位）、長歌單 30 首（拎住）、播緊時拎住另一隻碟、未揀歌嘅主頁、向上撥（下一首）、向下撥（重頭播起）、單曲簡介：弧線歌單
- 歌號冇白邊（`stroke` 冇）；欄頂 290 → 拎住 360（第一行 169 → 209 CSS px = 70 設計單位）；32 首欄底 367 px，喺摺位（437 px）上面
- 過場（接線版 App，`no-preference`）：㩒碟面 → `.held-collapse` 動畫（150 ms 時 scaleY 0.71、opacity 0.69）→ 約 300 ms 內欄消失、弧線歌單開（D127）；Escape 閂歌單 → 約 500 ms 內欄返嚟。`reduce`：㩒碟面 40 ms 已開、冇 `.held-collapse`；閂即時
- 已知差異（唔係 finding）：S-938 欄頂轉位逐欄飄、S-939「…」差一個字、S-940 弧線歌名截約 8 字（D23）；資料（封面、收藏內容）同設計稿唔同屬 harness 資料

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build 設定、更新邏輯；Security／Performance n/a）

## Findings

- 冇 🔴 / 🟡
- Observation：harness 直接 render 歌單時 listbox 有成個舞台嘅虛線 focus 框；真 App（打開・直接線版同手機 develop）用滑鼠開空碟歌單 focus 喺掣、冇框 → harness 造成，唔報

## 建議補測

- none（`gridShown`、`gridTop` topAway、`numberHalo`、D127 計時同 reduce 路徑已有直接測試）

截圖：`/tmp/claude-0/s/224386282039/scratchpad/t167d-qa/shots/`（`zero-*`、`sbs-*`（左 app 右設計稿）、`m-*`（過場）、`app-swipe*`）

```handoff-receipt
from: quality-assurance
stage: S1
status: pass
chains: player-holding (REVERIFY + UNCOVERED OpenPortraitColumn.test), player-list, player-foundation, player-core (REVERIFY)
frozen: S1 @295b0b0 — player-holding 72, player-list 52, player-foundation 102, player-core 149 files
tickets: none
next_action: main agent commit QA docs (ledger, 4 plans, this report); continue T-167e..g
context: T-167d grid/arc list not wired into App; phone and open landscape pixel-identical to develop; scene matches mockup 打開・直 cells except accepted S-938/S-939/S-940
```
