# QA — T-093f HomeView MV 電視（正面控制板款）— 2026-12-12 — S1

- Tier: T2 | Commit: dc671ad（branch `feature/t-093f-square-tv`；impact base = a9d2ae8，branch 開出嘅位，主 session 指定）| Verdict: ✅ pass
- Ledger: SKIP 29 / REVERIFY 2（`player-mv`、`player-foundation`）/ UNCOVERED 8（`tv/{SquareTv,SquarePlate,SquareTv.test}`、`layouts/{squareTv,squareTv.test}`、`layouts/skin/{tvSquare,tvSquare.test,tvGlassStretch}` → `player-mv`）/ IGNORED 2
- `player-skin` SKIP（冇改 `components/textures/**`；plan 行寫嘅「QA 鏈：player-skin」唔使驗）
- Plans：`player-mv` 加 T-093f 一行（AC-19、新 scope、S-982 註明）、`player-foundation` 加一行；兩條鏈凍結 @dc671ad

## Runs

| Command | Result |
|---------|--------|
| `npm run lint` | ✅ exit 0 |
| `npm run typecheck` | ✅ exit 0 |
| `npx vitest run --project @r-gram/player` | 356 files / 4527 passed, 6 skipped, 1 todo ✅（204 s） |
| 覆蓋率 `src/components/tv` + `src/stage/layouts`（36 files / 923 tests） | 改動同新檔 lines 全部 100%；除 `TvSeekKnob`（branch 94.11，第 63 行）、`TvVolumeKnob`（branch 88.23，第 46、50 行；兩個都係舊分支）之外 stmts／branch／funcs 都 100% |
| 快照 `git diff a9d2ae8 HEAD -- '*.snap'` | 冇改 |
| `vite build apps/player`（base a9d2ae8、HEAD 兩個 scratch worktree） | ✅ 兩邊 |

## 零改變（真 app，base a9d2ae8 對 HEAD build，Chromium `/opt/pw-browsers/chromium`，dpr 2，`reduce`，每邊 3 次；stub catalog 有 MV；`currentTime` 凍結；`video`、進度線 mask）

- 手機 393×852、Duo 打開・橫 876×612、Duo 打開・直 612×876：電視播緊、❚❚、靜音、■ 收埋 4 款 × 6 張同一 hash；感應座標同 base 一樣（手機 ▶ ❚❚ ■ 44.34、旋鈕 51.67；打開・橫 43.97 / 88.82；打開・直 43.99 / 62.08）；背後 `inert`；收埋 focus 返「觀看 MV」；0 page error

## HomeView 對設計稿（scratch worktree 臨時將 `square` 接入 App：`HomeScene layout={SQUARE} TvLayer={SquareTv}`；544×544 dpr 2；冇入 repo，worktree 已刪）

- 「MV 電視」格：機身填滿 544 × 544、冇天線、腳、落地影；顯像管闊到成個面板；進度線、LED + MV + 歌名 + 0:07；深色凹板：音量旋鈕、快轉／倒轉旋鈕（細啲、icon 喺右）、喇叭柵 6 條、▶ ❚❚ ■ —— 版面同設計稿一致
- 暫停：❚❚ 著燈（`aria-pressed`）；播緊：▶ 著燈
- 靜音：`aria-valuetext`「已靜音」，icon = 喇叭 + ×（`M8.4 3.8L12 8.2M12 3.8L8.4 8.2`）；冇靜音 = 喇叭 + 聲波
- 感應：▶ ❚❚ ■ 44.00 × 44.00 CSS px、兩粒旋鈕 61.32 px，冇重疊
- 「MV 收返之後」格：唱臂泊位、唱片壓碟 ▶、MV 掣冇著燈；focus 返「觀看 MV」；電視開住時 `home-layer` `inert`、focus 入「MV 電視」
- 過場（`no-preference`）：`tv-fade-in`、`tv-rise`、`tv-crt-on` 有行；■ 之後向下收埋；`reduce`：冇電視動畫，即時

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- Observation：設計稿玻璃入面嘅「MV」框同歌名係示意 MV 畫面嘅一部分（`realistic.js` `tvGlassReal`），手機電視一樣唔畫；唔係今次改動

## 建議補測

- none（數值表有 `squareTv.test`、`tvSquare.test`；元件有 `SquareTv.test`；`bleedClearance.test` 已取消 square 電視嘅 `todo`）

截圖同 script：`/tmp/claude-0/s/224386282039/scratchpad/t093f-qa/`（`zero.cjs`、`square.cjs`、`mock.cjs`；`shots/sbs-mv.png`、`shots/sbs-after.png`（左設計稿右 app）、`shots/sq-*`、`shots/zero-*`）

```handoff-receipt
from: quality-assurance
stage: S1
status: pass
chains: player-mv (REVERIFY + UNCOVERED 8), player-foundation (REVERIFY)
frozen: S1 @dc671ad — player-mv, player-foundation
tickets: none
next_action: main agent commits QA docs; merge develop into branch, then PR → develop
context: Square front-panel TV matches mockup cells "MV 電視"/"MV 收返之後" at 544x544 (bare body, full-width tube, plate with knobs + grille + ▶❚❚■); hits 44.00 px / knobs 61.32 px no overlap; mute = speaker+×; inert + focus in/out; reduce instant. Phone 393x852, Duo open landscape 876x612 and open portrait 612x876 TV states pixel-identical to a9d2ae8. Full player suite green; changed files 100% coverage; snapshots unchanged.
```
