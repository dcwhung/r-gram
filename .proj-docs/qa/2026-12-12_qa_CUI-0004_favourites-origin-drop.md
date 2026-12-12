# QA — CUI-0004 / W-178 HomeView 歌書讓開 Favourites 原本嗰隻碟 — 2026-12-12 — S1

- Tier: T1 | Commit: f1e983e（branch `fix/cui-0004-favourites-origin-drop`；base `git merge-base HEAD origin/develop` = 3840c4c）| Verdict: ✅ pass
- Ledger: SKIP 30 / REVERIFY 1（`player-booklet`）/ UNCOVERED 0 / IGNORED 1（review 報告）
- Plan：`plans/player-booklet.md`（加 CUI-0004 一行，scope 檔不變）；`player-booklet` 凍結 @f1e983e
- Ticket：CUI-0004 → `tickets/completed/0001-0200/`

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | ✅ exit 0（ESLint + Prettier） | — |
| `npm run typecheck` | ✅ exit 0 | 17 s |
| `npx vitest run --project @r-gram/player` | 354 files / 4536 passed、6 skipped、1 todo | 211 s |
| 改動源檔覆蓋率（`bookletView`、`BookletLayer`、`Booklet`、`plainColumn`、`rollPose`） | lines／statements／functions 100%；branches `rollPose` 96.8，其餘 100 | — |
| 臨時接入 build（scratchpad `git archive` HEAD 同 base 3840c4c，`sceneLayout` 加 `square: SQUARE`、`shownStage` 唔再改 square；唔入 repo，用完已刪） | ✅ 兩邊 | — |

## HomeView 544 × 544（dpr 2，`reduce`，stub catalog + 佔位歌詞；HEAD 對 base）

| 情況 | base | HEAD | 設計稿 S-977 / 預期 |
|------|------|------|------|
| Favourites 冇簡介・弧線 | 9 行，頂行頂 362.5（4.8 格） | 8 行，頂行頂 419.2 > 原本嗰隻碟底 367.9 | 上面 3 行；設計稿頂行頂 432.8 > 366 ✅ |
| Favourites 冇簡介・直身一欄 | clip 頂 330，第 1 行疊原本嗰隻碟 | clip 頂 379，第 1 行頂 381 | 330 + 49 = 379 ✅ |
| Favourites 冇簡介・暫停直排 | clip 頂 330，第 2 行疊原本嗰隻碟 | clip 頂 379（上面淡出、唔疊） | 設計稿欄頂落 49，首見行 389.9 ✅ |
| Favourites 有簡介：弧線／直身 | 8 行 419.2／429 | 一樣 | 427 不變 ✅ |
| 非 Favourites：冇簡介／有簡介直身 | 332／380 | 一樣 | 330／378 不變 ✅ |

- 截圖對設計稿兩格（`_mockups_/home-view/index.html` @9a114c5「Favourites（冇簡介）：歌書弧線」「…+ 暫停（直排）」）：排位一致；0 page error
- 手機 393 × 852（Favourites 冇簡介 弧線／直身／暫停、Favourites 有簡介 直身／暫停、專輯暫停）：base 對 HEAD 量度（曲詞編監、左上、弧線行數、欄頂）全部一樣；截圖暫停 / 弧線 4 格逐 pixel 一樣，直身 2 格淨係唱片夾進度圈（播放時間）有差，歌詞區一樣
- Duo 橫／機蓋：`SplitBooklet`、`LidBooklet` 冇傳 `originLine`（照舊 `creditsLowered`），`SplitSceneBooklet`、`OpenPortraitBooklet`、`BookletSplitRows` 測試全綠

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config；Security／Performance n/a）

## Findings

### 🟢 / Observation
- S-985、S-986、S-987（review，backlog）：照舊；S-986 嘅設計稿已經喺 develop（`_mockups_/home-view` @9a114c5 有 S-977 兩格），只剩 PR `Design Origin:` 寫法
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/cui4-qa/`（`shots/`、`cells.cjs`、`phone.cjs`、`mock.cjs`、`probe.cjs`）

## 建議補測
- none（`HomeSceneSquareBooklet.test` 兩條 render 測試鎖住 FOCUS−3／−4 同欄頂 379；`bookletClearance.test`、`bookletView.test` 鎖住淨空同 `hasOriginLine`）

```handoff-receipt
agent: quality-assurance
task: CUI-0004
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_CUI-0004_favourites-origin-drop.md
tickets: CUI-0004 (completed)
context: player-booklet re-frozen @f1e983e; 4536 player tests green; wired square harness 544x544: Favourites no-intro arc 3 above (top 419.2 > origin 367.9), plain/paused clip 379, intro 427 and non-Favourites 330/378 unchanged, matches mockup S-977 cards; phone 393x852 identical to base (only progress ring timing)
```
