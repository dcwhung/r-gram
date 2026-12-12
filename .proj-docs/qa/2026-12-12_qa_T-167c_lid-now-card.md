# QA — T-167c Duo 打開・直機蓋歌資訊卡 — 2026-12-12 — S1

- Tier: T2 | Commit: 381b67c（branch `feature/t-167c-lid-now-card`；base `git merge-base HEAD origin/develop` = 61f0d58）| Verdict: ✅ pass
- Ledger: SKIP 24（含 `player-favourites`：`FavouriteHeart` 冇改）/ REVERIFY 5（`player-foundation`、`player-holding`、`player-home`、`player-list`、`player-pwa`）/ UNCOVERED 13（`info-block/NowCard*`、`nowCardFit*`、`nowCard*.css/test` → `player-home`；`rotate-notice/{BrandSquare,useCoverArt}` → `player-pwa`；`app/{nowCardView*,useNowCard,OpenPortraitCard.test}` → `player-core`）/ IGNORED 2
- Plans：6 份各加一行 T-167c（`player-core` scope 加 4 個檔；其餘 scope 由 `info-block/**`、`rotate-notice/**` 已包）

## Runs

| Command | Result |
|---------|--------|
| `npm run lint` | ✅ |
| `npm run typecheck` | ✅ |
| `npx vitest run --coverage`（`apps/player`，`--coverage.include='src/**/*.{ts,tsx}'`） | 340 files / 4187 tests ✅；All 98.13 / 93.58 / 98.1 / 98.86 |
| 改動檔覆蓋率（stmts / branch / funcs / lines） | 新檔同改動檔 lines 全部 100%；`NowCard.tsx` 100 / 72.72 / 100 / 100、`NowCardCover.tsx` 92.3 / 87.5 / 100 / 100、`RotateInfo.tsx` 100 / 75 / 100 / 100；其餘 100% |
| `VITE_CATALOG_URL=… npm run build -w apps/player`（HEAD 同 develop worktree） | ✅ 兩邊 |
| 快照 `git diff 61f0d58..HEAD -- '*.snap'` | 冇改 |

## 零改變（真 app，HEAD vs develop build，Chromium `/opt/pw-browsers/chromium`，dpr 2，每邊 3 次，stub catalog／音檔／歌詞／封面）

- 手機 393×852：主頁、弧線歌單 6 張同一 hash；播緊、歌書各有 byte-identical 配對（`2efd594c…`／`6ad20530…`、`22c908e0…`／`176723b1…` 兩邊都有）
- 手機電視：遮走 video／進度條（88,1315–568,1517 px）後配對 `f5dbd23f…`（head 3 次、dev 1 次）；其餘唔同嘅位喺 video 畫面入面（影片時間）
- 打開・橫 876×612：主頁 6 張一樣；播緊配對 `ebe49da9…`（差異只喺 1141–1147,594–600 px，同邊兩次之間都會出）
- 「請打直」（觸控 393×852 播緊 → 852×393）：有封面 6 張 `7a252600…`、冇封面 6 張 `62e1bff8…`，全部一樣
- 0 page error；對外請求全部 stub，冇被擋

## 卡對設計稿（scratchpad harness 渲染 `OpenPortraitScene`，612×876 dpr 2；harness 冇入 repo、已刪）

- 9 格：播緊、暫停、歌名較長、歌名好長、歌名好長 + 唱臂喺泊位、冇歌詞、單曲簡介、冇封面、封面載入唔到：封面 (74, 340) 280、歌名 x 464 y 514、66 → 44 + 「…」、狀態行「播放中／已暫停：第 NN 首 · 0:41 / 4:31」、進度線 x 398 y 608 闊 92（= 608 × 41/271）同設計稿一致；泊位唱臂喺摺位下面，唔遮卡
- 冇封面／封面載入唔到：橫向提示頁圓標款（用戶 2026-12-12 決定），同設計稿灰方格唔同屬預期
- 字母盤、歌書、弧線歌單、拎住另一隻碟、冇歌 = 冇卡（用返原本左上排法）
- 過場（`no-preference`）：開字母盤 `now-card-out` 300 ms；收字母盤、閂歌書 `now-card-in` 400 ms 延 60 ms + 碟名 `now-card-veil-in` 300 ms，落差 24；拎碟／歌單返嚟即出（song-fade 期間心形 `tabindex -1`，約 0.8 s 後恢復）。`reduce`：冇 animation，淡出即 opacity 0、入場即到位
- a11y：心形 `aria-label`「收藏這首歌」、`aria-pressed` false／true；淡出緊卡 `aria-hidden="true"`、`pointer-events: none`、心形 `tabindex -1`，Tab 行唔到；截短歌名 `aria-label` = 全名；卡唔喺 live region；㩒心形叫 `onFavourite`

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build 設定、更新邏輯；Security／Performance n/a）

## Findings

- 冇 🔴 / 🟡
- Observation：單曲（灰色專輯）卡進度線用 `glow` = 預設綠（D180），設計稿 `singles` glow 係灰；D180 寫「進度」用 accent 灰，但設計稿 `nowCard()` 用 glow，L1 唔一致 → 開發者已列做設計開放點，等用戶
- Observation：`NowCard.tsx` branch 72.72%（lines 100%）；未覆蓋係 `?? false` 預設值分支，唔影響行為

## 建議補測

- none（`lidCardMode`／`nextCardPhase` 狀態機已有逐格測試；純畫面）

截圖：`/tmp/claude-0/s/224386282039/scratchpad/t167c-qa/shots/`（`sbs-*.png` 左 app 右設計稿、`zero-*.png`、`motion-*.png`）

```handoff-receipt
from: quality-assurance
stage: S1
status: pass
chains: player-home, player-pwa, player-core (UNCOVERED → added), player-foundation, player-holding, player-list (REVERIFY)
frozen: S1 @381b67c — player-foundation 102, player-holding 71, player-home 62, player-list 52, player-pwa 69, player-core 149 files
tickets: none
next_action: main agent commit QA docs (ledger, 6 plans, this report); continue T-167d..g
context: T-167c card not wired into App; phone, open landscape and rotate notice pixel-identical to develop; card matches mockup except user-approved no-cover art
```
