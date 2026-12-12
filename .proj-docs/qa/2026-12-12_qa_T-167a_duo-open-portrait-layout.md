# QA — T-167a Duo 打開・直版面表 — 2026-12-12 — S1

- Tier: T1（只係版面表同測試，未接入 App）| Commit: `ddab27d`（base `01855d3` = `origin/develop`）| Verdict: ✅ pass
- Ledger（`impact --since 01855d3`）：SKIP 31 / REVERIFY 3（`player-foundation`、`player-mv`、`player-booklet`）/ UNCOVERED 5（`duoLid.ts`、`duoLid.test.ts`、`duoOpenPortrait.test.ts`、`lidClearance.test.ts` → `player-foundation`；`lidTv.test.ts` → `player-mv`；分法跟 `.claude/CLAUDE.md`）/ IGNORED 3
- Review：`reviews/2026-12-12_review_T-167a_duo-open-portrait-layout.md` 100

## Runs

| Command | Result | Time |
| --- | --- | --- |
| `npm run lint` | 0 error，Prettier 全過 | — |
| `npm run typecheck` | exit 0 | — |
| `npx vitest run --project @r-gram/player` | 333 files / 4096 tests 全綠 | 112s |
| `npx vitest run --project @r-gram/player --coverage --coverage.include='src/**/*.{ts,tsx}'` | All files 98.68 / 94.22 / 98.67 / 99.4；`stage/layouts/**`（連 `skin/tvSide`、`splitTv`、`duoLid`、`duoOpenPortrait`）100%（text reporter 冇列 = 全 100） | — |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player` | exit 0（HEAD 同 develop worktree 各一次） | — |
| `git diff origin/develop HEAD -- '*.snap'` | 0 行（snapshot 冇改） | — |
| Playwright `scratchpad/t167a-qa/zero.cjs 3`（Chromium `/opt/pw-browsers/chromium`；catalog stub） | 見下 | — |

## 零改變（未接入 App）

HEAD build 對 `origin/develop` worktree build，每邊每個畫面影 3 次（dpr 2），比 PNG SHA-256：

| Viewport | 主畫面 | 電視（播歌 → 觀看 MV，`tv--open tv--risen`） |
| --- | --- | --- |
| 393 × 852 手機 | 3/3 同 hash，兩邊一樣 | 3/3 同 hash，兩邊一樣 |
| 876 × 612 打開・橫 | 3/3 同 hash，兩邊一樣 | 2 個 hash（紋理隨機），兩個 hash 兩邊都有，逐對 byte 一樣 |

冇 page error。截圖：`/tmp/claude-0/s/224386282039/scratchpad/t167a-qa/`（唔 commit）。

## 設計稿抽查（`_mockups_/iphone-duo/src/template.html`，獨立對）

- `DUO_OPEN_PORTRAIT`（第 418–447 行）：DISC 630/1164/294、PLATTER 301、ARM 970/904 base 46 park 131.5 play 99.2 turnDeg 39.2 + ARM_SCALE 0.504、ORBIT 800/−90/28.5、KNOB 215/1360、SCALE 225→382、四粒螺絲（62、1484）、BUTTON_Y 905/1035/1165、MINI 908/278/75 dy −18/30、MINI_ARM pivot (911, 877)、TITLE_RIGHT 1010、SONG_FIT.right 1000、TRACKLIST（74/1006/290/360/740/size 24/pitch 46/numberW 46/8 × 4/colGap 16）、LIST 330/15.5、PRELOAD 673/280/118/74、TV_FIT y 1546 − 992 × 0.92：全部一樣
- `NOW_CARD`（第 441 行）+ `nowCard()`（第 1753–1797 行）寫死嘅數（落影 translate(−8 18)、0.28；音量條 rx 2；歌名每次縮 2；meta 字距 1；進度線底 0.07）：一樣；`label*`、`progress` 冇抄，`nowCard()` 冇用，啱
- `LID_FADE`（第 2923 行）七個色標 + below 200；`lidLook()`（28、0.10、2、0.14）= `fold.shade`／`fold.line`：一樣
- `LID_PANEL`（第 455–476 行）：DISC (−870, 510, 350)、LIST visible 3.3、CREDITS 620/296/36/18/20、SONG_FIT 110/300/33/24/590/28、EQ 10/6/22、NOTE 340/28/18、ARC 1000/2.3 now 33 other 24、PLAIN_LAYOUT 130/1000/430/680/22、ORIGIN 396/18、`ORIGIN_LYRIC_DROP` = n1(1000 × sin 2.3°) = 40.1、TV_FIT (0, 0, 1)：一樣
- 設計稿 `DUO_OPEN_PORTRAIT.ARC {233, 21.9}`、`PLAIN_LAYOUT.bottom 1500` 冇抄：打開・直歌書只喺機蓋出（review S-922 已記），唔算偏差

## Hard Gates

all pass（PWA gate n/a：冇改 SW／manifest／build；Security / Performance n/a）

## Findings

冇三層收斂嘅 🔴／🟡。Observation：冇（review S-922「打開・直表帶住用唔到嘅 `booklet`／`tv`」已入 review，唔重複）

## 建議補測

none（純數據表；淨空、機蓋、側板電視高度都已有測試鎖住）

```handoff-receipt
agent: quality-assurance
task: T-167a
stage: S1
status: pass
next_action: main_agent_commit_qa_docs
report: .proj-docs/qa/2026-12-12_qa_T-167a_duo-open-portrait-layout.md
ledger: freeze player-foundation / player-mv / player-booklet S1 @ ddab27d
tickets: none
context: lint/typecheck 0；player 333 files 4096 tests 全綠；build 0；snapshot 冇改；393×852、876×612 主畫面同電視同 develop 像素一樣；設計稿抽查一致
```
