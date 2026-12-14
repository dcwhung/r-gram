# QA — P2 設計稿整理（B-140、B-143、B-158 ③、B-160、B-162、B-164 ①、B-170、B-176）— 2026-12-14 — S1
- Tier: T1 | Commit: 7a2a51b（base a4c6902）| Verdict: ✅ pass
- Ledger: SKIP 29 / REVERIFY 2（mockup-iphone-duo、mockup-home-view）/ UNCOVERED 0；`_mockups_/home-turntable` 冇鏈（`impact` ignore）→ 開新鏈 `mockup-home-turntable`（plan `plans/mockup-home-turntable.md`）
- L1：`.proj-docs/backlog.md` 舊 B-140／B-143／B-158／B-160／B-162／B-164／B-170／B-176 原文；plans `mockup-iphone-duo`（AC-2、AC-8、AC-10、AC-12）、`mockup-home-view`（AC-2、AC-8）
- Review：`reviews/2026-12-14_review_P2-mockup-cleanups.md` 100

## Runs
| Command | Result | Time |
|---------|--------|------|
| 三份 `python3 src/build.py` → `git diff --exit-code` | 乾淨 | 2s |
| Duo 載入、`#checkTable`、「顯示感應範圍」重試掣（`duo.cjs load`）| 0 error；11 行 0「唔符合」；三個姿勢 Preload（載入失敗）重試掣 `#0a84ff` 虛線 `10 7` + fill，同其他感應範圍一樣；`.grid` 3 格同樣；DOM 冇 `#e0457b` | 8s |
| Duo live 三個姿勢 × head／a4c6902（`duo.cjs {split,closed,openPortrait}`、`trans.cjs`）| 見下；全部 0 console／page error | 3 min |
| HomeView、手機稿（`pages.cjs`）| 見下；0 error | 40s |

Script 同截圖：`/tmp/claude-0/s/032881947908/scratchpad/qa-p2/`

## 驗收結果
- **B-164 打開・橫開字母盤**（播緊，歌單欄頂 140 → 0）：所有 animation 停喺 150 ms：head `col-float` 0、animation 得 `panelRowIn`（12 行，opacity 0.81／0.66／0.41／0.07／0…逐行入），`gridcol-*` 冇 transform transition；a4c6902 `col-float` 2 + `colFloatIn`。截圖 `dial-playing-150ms-split.png`、`dial-150ms-split.png`（未播）
- **B-158 打開・橫弧線歌單**：非空暗層 1 塊 `.list-dim` `M-1148.8 -8H1088V1560…`（a4c6902：2 塊 rect）；左屏旋鈕、中、頂、左下、摺位右邊 `elementFromPoint` 全部 `closelist`；真滑鼠㩒左屏 → `data-swap="list"` 非空 1 → 0。摺位：`list-open-split.png` 冇光線、歌號唔再被切暗；`base-list-open-split.png` 左屏邊有一條光線（修正前）
- **B-158 打開・橫歌書**：開 = 1 塊 `.book-dim`（同上 path；a4c6902 2 塊），收 = 0；`booklet-open-split.png` 摺位冇接縫
- **回歸 闔上・直、打開・直**：開字母盤（未播／播緊）、弧線歌單開收、歌書開收嘅 150 ms 狀態、暗層 path、`col-float` 同 a4c6902 一模一樣
- **B-176**：HomeView「MV 電視（靜音）」1 格，有 `speakerMuted` path（`M8.4 3.8L12 8.2M12 3.8L8.4 8.2`）；放大圖 `home-view-muted-icon-zoom.png` 見到喇叭 + ×
- **B-160**：見 Runs 第 2 行
- **B-170 手機稿**：MV 3 格（MV 電視／靜音／收返之後）× 擬真、原本材質：svg md5 同 a4c6902 全部一樣（擬真靜音格用 `M8.4…` ×；原本材質用 `M3 -6l12 12`）
- Hard Gates：all pass（Lint／typecheck／unit／coverage n/a：`_mockups_` 喺 ignore 入面，冇 app code；PWA gate n/a）

## Findings
### 🟢 / Observation
- none（review 嘅 S-999、S-1000 已入 backlog B-180，唔重複）

## 建議補測
- none（設計稿，冇 unit test；no edge case gap）

```handoff-receipt
HANDOFF_RECEIPT:
  from: quality-assurance
  task: P2-mockup-cleanups S1 (B-140, B-143, B-158 ③, B-160, B-162, B-164 ①, B-170, B-176)
  branch: claude/festive-mayer-53f215
  head: 7a2a51b
  stage: S1
  status: pass
  hard_gates: {lint: n/a, typecheck: n/a, tests: pass, coverage: n/a, build: pass, no_blocking_finding: pass, pwa: n/a}
  findings: {critical: [], major: [], minor: [], observation: []}
  frozen: [mockup-iphone-duo, mockup-home-view, mockup-home-turntable]
  next_action: pr_to_develop
  context: "三份 build 乾淨、0 error、#checkTable 0 唔符合。打開・橫開字母盤冇 col-float（a4c6902 有），淨係逐行飄落；歌單同歌書一塊全舞台暗層、摺位冇光線；㩒左屏收歌單；闔上・直、打開・直同 a4c6902 一樣。HomeView 靜音格係喇叭 + ×；重試掣感應範圍藍色；手機稿 MV 格兩款材質同 a4c6902 一樣。新開 mockup-home-turntable 鏈。已 commit QA 報告、plan、ledger（docs:）。"
```
