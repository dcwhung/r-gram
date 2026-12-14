# QA — T-170 字母盤開住時拖碟疊揀碟（CR-032）— 2026-12-14 — S1
- Tier: T2（新功能，player 跨三條鏈）| Commit: `5c05af4`（base `48dce96` = origin/develop）| Verdict: ✅ pass
- Ledger: SKIP 26 / REVERIFY 7（player-dial、player-core、player-foundation、player-list、mockup-iphone-duo、mockup-home-view、release-1.2.0）/ UNCOVERED 6（全部喺 `player-dial` plan 嘅 `disc-stack/**`、`knob/**` scope 入面，今次 freeze 入 `player-dial`）
- release-1.2.0（S3）STALE 留低：下次發佈 S3 處理，唔喺 S1 重驗
- L1：FS v1.44 §CR-032 D233–D236（連修訂 D132、FR-035）；Plan v1.39 T-170；設計稿手機第 30 版 `data-stack`

## Runs
| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | pass（Prettier 乾淨） | 18s |
| `npm run typecheck` | pass | 10s |
| `npm run coverage` | 477 files / 6317 passed、6 skipped；All files 98.74 / 94.4 / 98.76 / 99.42；`disc-stack` 99.58%，`useStackDrag.ts` 98.75% | 144s |
| `npm run build -w apps/player` | pass（`dist/sw.js` 照出） | 8s |
| `build.py` × 3 份設計稿 + `git diff --exit-code _mockups_` | 乾淨 | — |
| Browser `qa-t170/check.cjs`（dev server、seed catalog、CDP touch） | 5 版面 + 減少動態效果全部 pass，0 pageerror / console error | ~60s |
| Browser `qa-t170/mouse.cjs`（1280 × 800 電腦、滑鼠） | pass | ~5s |
| Browser `qa-t170/list.cjs`（字母盤收住㩒碟面） | 手機、打開・橫都開弧線歌單，`stack-hit` 0 | ~10s |
| Browser `qa-t170/mock.cjs`（3 份設計稿） | 0 error；`#checkTable` / `ul.facts` 0 項唔符合 | ~10s |

Browser 結果（手機 390×844、Duo 闔上・直 426×612、打開・直 612×876、打開・橫 876×612、HomeView 544×544、電腦 1280×800）：

| 驗收 | 結果 |
|------|------|
| 字母盤收住冇 `stack-hit` | 6/6 = 0 |
| 由轉盤上嗰隻向左拖 240 px：途中 `knob-move--live`、指針 transform 變、`aria-valuenow` 0→1；鬆手吸附 1、`live` 甩、字母盤留住 | 6/6（減少動態效果 50 ms 內已到位） |
| 輕㩒轉盤上嗰隻 | 6/6 冇變、字母盤留住 |
| 輕㩒鄰碟（落點 `elementFromPoint` = 嗰個圓） | 6/6 轉去嗰隻、字母盤留住 |
| 㩒字母盤同碟疊以外（舞台空位） | 6/6 收字母盤（D132） |

## Hard Gates
all pass（Tests、Coverage ≥ 80%、No blocking finding；PWA gate n/a：冇改 sw / manifest / build 設定；Security / Performance n/a）

## Findings
### Observation
- O-1 手機、Duo 闔上・直、HomeView：字母盤開住指住未載入嘅碟時，左上歌單欄（`held-hit` 行，`HeldTrackRow.tsx:79`）蓋住前一隻碟約 65–75% 可見面積（`qa-t170/ovl.cjs`：手機 1552 / 2034 取樣點），㩒嗰度唔轉碟、拖嗰度係捲歌單。設計稿第 30 版歌單行 `<rect>` 同樣喺 `data-stack` 上面接 pointer（`_mockups_/home-turntable/src/template.html` 1745 行），所以同 Design Source 一致，冇違反 L1；前一隻碟露出嚟嘅部分照拖得、㩒得。如用戶想歌單欄讓碟疊，要開 CR
- O-2 Duo 闔上・直：鄰碟同轉盤上嗰隻嘅圓互相重疊（半徑 = 碟 × 0.72），㩒重疊位落「後面嘅碟」（畫喺上面）—— 同碟疊畫法、設計稿一致

## 建議補測
- none（`stackDrag` 純計算已有 `stackDrag.test.ts`；手勢、C-006 capture 交接已有 `StackHit.test.tsx`、`KnobStack.test.tsx`）

## Ledger
- freeze S1：`player-dial`（+ 6 個新檔）、`player-core`、`player-foundation`、`player-list`、`mockup-iphone-duo`、`mockup-home-view`（plan 各加一行 2026-12-14 記錄）

```handoff-receipt
agent: quality-assurance
task: T-170
stage: S1
status: pass
next_action: main_agent_commit_then_pr_to_develop
blocking_findings: 0
observations: O-1 (held column covers previous stack disc, matches mockup), O-2
tickets: none
ledger: freeze player-dial, player-core, player-foundation, player-list, mockup-iphone-duo, mockup-home-view @5c05af4; release-1.2.0 S3 stale until next release
context: lint/typecheck/coverage(6317 pass)/build green; real CDP touch on phone, Duo closed/open-portrait/open-landscape, HomeView, desktop mouse, reduced motion — drag follows + snaps + dial stays open, neighbour tap turns, platter tap no-op, outside tap closes, no hit area when closed
```
