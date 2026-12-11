# QA — mockup-home-view（T-092 跟手機稿第 28 版，CR-028，PR #15）— 2026-12-11 — S1
- Tier: T1 | Commit: b66ef08 | Verdict: ✅ pass
- 上一份：`.proj-docs/qa/2026-12-10_14-36_qa_mockup-home-view.md`（d9ff9eb，pass）
- Ledger（`impact --since origin/develop`，base 63648ce）: SKIP 27 / REVERIFY 1（`mockup-home-view`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0
- Plan：沿用 `.proj-docs/qa/plans/mockup-home-view.md`，加 AC-9（CR-028 C1–C4）同兩行 Playwright 做法（見 receipt）
- L1（CR-028）：`origin/feature/cr-028-list-close` 嘅 `_mockups_/home-turntable/src/template.html`「第 28 版」

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD` | 2 個檔：`_mockups_/home-view/{index.html,src/template.html}`（AC-1） |
| `git diff --quiet origin/develop...HEAD -- _mockups_/home-turntable _mockups_/iphone-duo apps packages` | exit 0 |
| `(cd _mockups_/home-view && python3 src/build.py) && git diff --exit-code …/index.html` | 366 KB，exit 0（AC-2） |
| `*Ms:` 數值 diff（HomeView vs 手機稿 v28） | 20 / 20 一樣（新 `listVeilOutMs 240`、`listLineFoldMs 220`、`listCloseMs 240`） |
| CSS `animation／transition` 時長 diff | 只差 `antennaIn／antennaOut`（HomeView 電視冇天線，C3 N/A） |
| 第 28 版程式段（closelist、playpause guard、machineGhost、renderLive、platter） | 同手機稿逐行一樣（只差註解字頭「手機稿」） |
| Playwright normal + `reducedMotion: reduce`（`/tmp/claude-0/s/289754561382/scratchpad/qa2/c.js`） | 0 console error／warning、0 pageerror、0 request fail |
| `#live`／卡片／淨空表 | 544 × 544；73 格、75 stage；10 符合 / 0 唔符合（同上次一樣） |

### CR-028 驗收（真 pointer + 頁內 rAF 記錄）
| 項目 | Normal | Reduced motion |
|------|--------|----------------|
| C1 收歌單 | 首格：`.list-dim`、`.list-info-out` = `veilOut 0.24s ease`；9 行 `.list-line` = `lineFold 0.22s ease-in`；歌單最後一格喺記錄起點後 257 ms、292 ms 已卸（≈ listCloseMs 240 + 一格重畫） | 即時卸，冇 `.list-closing`／`.list-info-out` |
| C1 收緊時再㩒 | 60 ms 時再㩒暗層 + 㩒 ▶：卸載時間冇延長，`data-playing` 全程 `false` | n/a（即時已閂） |
| C2 D217 | ArrowRight 轉走：`machineShrink 0.5s`；ArrowLeft 轉返：`.machine-grow` = `machineGrow 0.5s cubic-bezier(0.3, 0.7, 0.3, 1)`，真轉盤 opacity 0；760 ms 後 grow 已移除、轉盤 opacity 1 | 冇 shrink／grow，轉盤一直 opacity 1 |
| C3 MV ▶／❚❚ | 天線元素 0；㩒 ❚❚、▶、❚❚：`.tv-rise` 同一節點、冇 running 動畫、top 不變 | 同左 |
| C4 版本掣 | 4 個 `.version-glow` = `versionGlow` | `none` |

回歸（AC-8，真 pointer）：未揀歌㩒模式掣 順序播放 → 全部重複；依次㩒碟面、▶、i（開／收）、MV、■、碟心、模式、旋鈕（開／收）全部有反應，0 error。AC-3／4／7：今次 diff 冇掂版面常數同畫面清單，引用上一份結果。

## Hard Gates
all pass

## Findings
冇新 finding。
- Observation（唔使跟）：S-757 merge 次序（手機稿 v28 未入 develop 之前，`develop` 上面嘅 `home-turntable` 仍係第 27 版）— 屬 review，唔影響今次結果；今次 L1 用 `origin/feature/cr-028-list-close`。
- S-751（`aria-label="轉去呢隻碟"` 口語）仍喺 backlog，冇變。

## 建議補測
- none（設計稿，唔係 app code）

截圖：`/tmp/claude-0/s/289754561382/scratchpad/qa2/{c1,c2,c3}-*.png`（唔入 repo）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-home-view
commit: b66ef08
status: pass
next_action: proceed（PR #15 可以 merge 入 develop；merge 次序跟 review S-757）
blocking: []
non_blocking: [S-751]
ledger_freeze: mockup-home-view S1 @ b66ef08（plan + 6 個 scope 檔）
files_written:
  - .proj-docs/qa/2026-12-11_01-09_qa_mockup-home-view.md
  - .proj-docs/qa/plans/mockup-home-view.md（加 AC-9 同兩行 Playwright 做法）
  - .proj-docs/qa/verification-ledger.tsv
context: "HomeView mockup 跟手機稿第 28 版（CR-028）S1 pass：C1 收歌單倒轉過場、收緊時㩒暗層／▶ 無效；C2 machineGrow 500；C3 天線 N/A、▶／❚❚ 唔重播升起；C4 版本掣 RM 唔閃；RM 全部即時；build 可重現、0 error、淨空表 10/10。"
```
