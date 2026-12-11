# QA — mockup-home-view（T-092，PR #9）重驗 — 2026-12-10 — S1
- Tier: T1 | Commit: d9ff9eb | Verdict: ✅ pass
- 上一份：`.proj-docs/qa/2026-12-10_14-31_qa_mockup-home-view.md`（462bc16，❌ W-107）
- Ledger: SKIP 27 / REVERIFY 0 / UNCOVERED 0 / IGNORED 7；鏈 `mockup-home-view` 沿用 frozen plan `.proj-docs/qa/plans/mockup-home-view.md`（冇改）
- 462bc16 → d9ff9eb 只改 `src/template.html`（3 行：歌單欄行 rect x、淨空表加一行）同生成嘅 `index.html`

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD`（排除 home-view + 共用決定檔） | 0 個其他檔（AC-1） |
| `git diff --quiet origin/develop...HEAD -- _mockups_/home-turntable _mockups_/iphone-duo apps packages` | exit 0 |
| `python3 src/build.py && git diff --exit-code index.html` | 363 KB，exit 0（AC-2） |
| Playwright 載入（normal + `reducedMotion: reduce`） | 0 console error／warning、0 pageerror、0 request fail |
| `#live` 尺寸／卡片 | 544 × 544 CSS px；73 格，75 個 stage（同上次一樣） |
| `ul.facts` 淨空表 | 10 符合 / 0 唔符合；新加「歌單欄行同細掣 22（≥ 0）」 |
| 未揀歌：`elementFromPoint` 喺 info／MV／模式掣中心 + 四邊 | 全部打中自己個掣（上次被 `x=0` rect 蓋住）；歌單欄行 rect 而家 x 178、闊 342 |
| 真 pointer 㩒模式掣（未揀歌） | 順序播放 → 全部重複（同手機稿一樣） |
| 真 pointer 依次㩒碟、i、MV、■、碟心、模式、旋鈕 | 全部有反應，0 error |

AC-3／4／6／7：今次 diff 冇掂常數、動畫、畫面清單，引用上一份報告結果（全部過），唔重跑。

## Hard Gates
all pass

## Findings
### ✅ W-107 已修正（d9ff9eb）
- 上次 L2 嘅重現步驟（`elementFromPoint` + `page.mouse.click` 模式掣）而家過；截圖 `/tmp/claude-0/s/289754561382/scratchpad/qa/re-mode.png`
### 🟢 / Observation
- S-751 `aria-label="轉去呢隻碟"` 口語（同手機稿照抄）→ backlog，T-093 喺 `zh-Hant.ts` 用書面語
- Observation：MV 標題用固定 `SONG.title`，同手機稿一樣

## 建議補測
- none

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-home-view
commit: d9ff9eb
status: pass
next_action: proceed（PR #9 可以 merge 入 develop）
blocking: []
non_blocking: [S-751]
ledger_freeze: mockup-home-view S1 @ d9ff9eb（plan + 6 個 scope 檔）
files_written:
  - .proj-docs/qa/plans/mockup-home-view.md
  - .proj-docs/qa/2026-12-10_14-31_qa_mockup-home-view.md
  - .proj-docs/qa/2026-12-10_14-36_qa_mockup-home-view.md
  - .proj-docs/qa/verification-ledger.tsv
context: "T-092 HomeView mockup S1 重驗 pass：W-107 修正已驗（模式掣未揀歌時㩒得，淨空表 10/10 符合，0 error）。S-751 入 backlog。"
```
