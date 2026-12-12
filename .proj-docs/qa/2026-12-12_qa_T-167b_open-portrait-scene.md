# QA — T-167b Duo 打開・直主頁（OpenPortraitScene + 摺位）— 2026-12-12 — S1

- Tier: T2 | Commit: 29b749d（branch `feature/t-167b-open-portrait-scene`；base `git merge-base HEAD origin/develop` = e2d57e0）| Verdict: ✅ pass
- Ledger: SKIP 27 / REVERIFY 2（`player-core`、`player-home`）/ UNCOVERED 5（`app/{OpenPortraitScene,OpenPortraitFold,foldLine}` 連測試 → 按 CLAUDE.md 歸 `player-core`）/ IGNORED 3
- Plans: `plans/player-core.md`（scope 加 5 個檔）、`plans/player-home.md`（`HomeScene` `over` 一行）；dial／holding 冇改，SKIP

## Runs

| Command | Result |
|---------|--------|
| `npm run lint` | ✅ |
| `npm run typecheck` | ✅ |
| `npx vitest run --project @r-gram/player` | 335 files / 4121 tests ✅ |
| `… --coverage --coverage.include='src/**/*.{ts,tsx}'` | All 98.68 / 94.22 / 98.67 / 99.4；`OpenPortraitScene`、`OpenPortraitFold`、`foldLine`、`StageSvg` 100%；`HomeScene.tsx` 93.33 / 100 / 66.66 / 100（同 develop T-167a 一樣，今次冇加函數） |
| `VITE_CATALOG_URL=… npm run build -w apps/player`（HEAD 同 develop worktree） | ✅ 兩邊 |
| 快照（3 個 `.snap`）`git diff e2d57e0..HEAD` | 冇改 |

## 零改變（真 app，HEAD vs develop build，Chromium `/opt/pw-browsers/chromium`，dpr 2，每邊 3 次）

- 手機 393×852：主頁、弧線歌單、播緊（暫停 audio）、歌書 → 6 張 byte-identical（同一個 hash）
- 手機電視：每張唔同（video 畫面同進度條隨時間郁，head 對 head 都唔同）；遮走 video／進度條（88,1315–568,1517 px）後 6 張同一個 hash
- 打開・橫 876×612：主頁 6 張一樣；播緊有 byte-identical 配對（head 同 dev 都有 `1f064a7d…`、`d4a5deb7…`）
- 冇 page error；catalog／media／lyrics 用 stub，冇其他對外請求

## 場景對設計稿（scratchpad harness 渲染 `OpenPortraitScene`，612×876 dpr 2；harness 冇入 repo、已刪）

- 對過「打開・直」格：未揀歌、冇收藏、轉碟中、冇收藏：揀碟中、播緊時揀碟（兩格）、拎住另一隻碟、Favourites 碟、最長碟名 ×6、有新版本 ×2：機蓋碟名／年份／版本號（更新掣）、細唱片機、唱盤、反向唱臂、旋鈕、碟疊、三粒細掣、四粒螺絲同設計稿位置一致
- 唔同嘅只係已知延後：歌單欄（T-167d）、歌資訊卡（T-167c）；同 fixture 資料（封面、字母盤、刻度數）
- 摺位：線 y 772 高 2 #000 0.14、陰影 y 773 高 28 #000 0.10→0（= `lidLook()`）；粉紅輔助線冇畫；`aria-hidden="true"`、`pointer-events: none`、冇可 focus 嘅嘢；`elementFromPoint` 摺位中心唔係摺位；SVG 最後一層；冇重覆 id
- 置中：612×876 線中心 437.98 px（螢幕中 438）；612×980、560×900（extra 183／190 單位）= 490.02／450（正中）；640×876（左右置中）437.98。安全區唔對稱嘅夾位由 `foldLine.test` 覆蓋（Chromium 模擬唔到 inset）
- 唱臂（冇 reduced motion）：未揀歌 → 播緊 → 返泊位，480 格 78 個唔同角度，唱臂（`chrome-arm`）最高點 464.2 px，摺位底 438.5 px → 全程喺摺位下面（約 46 單位）

## Hard Gates

all pass（PWA gate no：冇改 `vite.config.ts`／manifest／更新邏輯；Security／Performance n/a）

## Findings

- 冇 🔴 / 🟡 / 🟢

## 建議補測

- none（`foldLineY` 三條路同 S-925 逐 0.5° 已有測試；純畫面、冇新狀態邏輯）

截圖：`/tmp/claude-0/s/224386282039/scratchpad/t167b-qa/`（`sbs-*.png` 左 app 右設計稿、`zero-*.png`、`vp-*.png`）

```handoff-receipt
from: quality-assurance
stage: S1
status: pass
chains: player-core (REVERIFY + 5 new files), player-home (REVERIFY)
frozen: player-core S1 145 files @29b749d; player-home S1 55 files @29b749d
tickets: none
next_action: main agent commit QA docs (ledger, plans/player-core.md, plans/player-home.md, this report); continue T-167c..g
context: T-167b scene not wired into App; phone + open landscape pixel-identical to develop; scene matches mockup except deferred track column / now card
```
