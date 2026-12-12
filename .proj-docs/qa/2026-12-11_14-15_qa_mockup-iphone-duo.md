# QA — mockup-iphone-duo（B-154／W-130／W-131／S-831）— 2026-12-11 — S1（REVERIFY）
- Tier: T1 | Commit: a1498c5 | Verdict: ✅ pass
- Ledger（`impact --since d68cd91`＝`merge-base HEAD origin/develop`）: SKIP 29 / REVERIFY 1（`mockup-iphone-duo`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 5
- Plan：`.proj-docs/qa/plans/mockup-iphone-duo.md` 加 AC-12（歌單欄飄入、轉碟）、AC-13（打開・橫歌書淨空），AC-1 範圍加 `.proj-docs/qa`；上次 S1 @483051e
- Review：`.proj-docs/reviews/2026-12-11_review_B-154_W-130_duo-booklet-column.md`（100，pass；B-161–B-163 已入 backlog）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD`；`--quiet … -- _mockups_/home-turntable apps packages` | 8 個檔：`_mockups_/iphone-duo/{index.html,src/template.html}`、`.proj-docs/{backlog.md,reviews/×2,qa/×3}`；exit 0（AC-1） |
| `cd _mockups_/iphone-duo && python3 src/build.py && git diff --exit-code index.html` | 424 KB，exit 0（AC-2） |
| `duo-static.js`（1100×1900，預裝 Chromium） | 426×612／612×876／876×612 viewBox 啱；闔上・橫「請打直」；「跳去畫面」56 格 × 3 姿勢全部 render、0 error（第 55、56 格 Preload 元素 < 50 係 script 門檻）；`#checkTable` 20 / 0（AC-3、AC-4、AC-8） |
| `duo-qa.js` × 3 姿勢（+ `reduce`） | 24 步 × 3 × 2 落點正確、有反應、0 error；電視 ▶ ❚❚ ■ 44×44；收歌單 `veilOut`+`lineFold`、轉返載入嘅碟 `machineGrow`、MV ❚❚／▶ 冇升起；reduce 全部即時（AC-5、AC-6）；S-831：打開・橫 `book-info-in／out`（veilIn／veilOut），打開・直 `lid-info-in／out`（cardIn／cardOut） |
| `ac10.js`／`ac10.js rm`／`ac10nf.js rm` | 8/8 落 `closelist`、開→收、掣冇反應；30 點每點 1 層暗層；歌名 109–148 < 歌單欄 177；0 error（AC-10） |
| `ac11.js` | 數值同上次報告一樣（45.4／48.9／70.3 px ≥ 44，唔疊 logo／tagline／App 名），文字同 `zh-Hant.ts` 一致（AC-11）；`text.js` 只有 `轉去呢隻碟`（B-141）同示範資料（AC-9） |
| `ac12.js`、`ac12b.js`（+ `rm`，真 pointer）；`ac13.js`（scrollIntoView，pane 座標） | 見下（AC-12、AC-13） |

### AC-12（打開・橫「歌單欄：32 首」，每 rAF 記錄）
- 開弧線歌單 0→140、收弧線歌單 140→0（收歌單動畫完 ≈ 400 ms 先飄）、揀歌 0→140、開字母盤 140→0、收字母盤 0→140：五個都係 `gridcol-0/1/2` 加 `col-float`，`colFloatIn` 460 ms，delay 0／460／920，CSS `cubic-bezier(.22, .75, .25, 1)`，keyframe `translate(170px, -62px)` opacity 0 → none；中途冇重畫重新開始（元素 id 唔變）
- reduce：五個觸發 transform 即刻喺新位、0 animation、opacity 1
- 轉碟（字母盤開住㩒 juntos）：打開・橫 74 ms 0 行 → 330 ms 18 行 opacity 0 → 飄緊 → 818 ms 飄完；闔上・直、打開・直同樣（隱藏 → 240／247 ms 透明 → 飄）；停定前即刻顯示嘅幀 0。reduce 即刻出（設計：即刻）。旋鈕拖住轉碟三次都停喺冇歌嘅碟（示範資料），0 error

### AC-13（左屏 pane 座標，1080 闊）
| 畫面 | 關鍵量度 | 結果 |
|------|---------|------|
| D201 | 「第 02 首」底 413.6 < 曲詞編監頂 423.2 | ✅ |
| D203 有時間標記 | 原本嗰隻碟 421.7–449.6；曲詞編監 471.2–645.6 < 歌詞第一行頂 707.3；上 3 下 3 | ✅ |
| D203 冇時間標記 | 曲詞編監底 645.6 < mask 690／字頂 691.5；最右 979.6 ≤ 1080 | ✅ |
| 普通歌（㩒 i） | 上 4（opacity 0.1／0.3／0.5／0.7）下 3；行同曲詞編監 bbox 重疊 0；最低行底 1270.7 < 旋鈕頂 1333.8；最右 566.4 | ✅ |
| 打開・直 D201 vs D203 | 曲詞編監都係 278.4–409.3；D203 冇「原本嗰隻碟」行 | ✅ |
- 比較格（上下各 6、上 6 下 3）照設計撞「監」／旋鈕（用戶冇揀），只驗 render。截圖同 script：`/tmp/claude-0/s/286883441450/scratchpad/qa4/`

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- S-847 打開・橫開字母盤（播緊時）：第一欄 `colFloatIn` 同行嘅 `panelRowIn` 同時行，起點偏移疊埋（約 2 × (170, −62)）；第 2、3 欄行飄完先輪到欄飄。冇 AC 規定，屬視覺細節（backlog，T-091 實作時揀一種）
- S-848 打開・直機蓋 D201／D203「第 02 首」底 375.1 同歌詞第一行頂 376.7 只差 1.6 單位（冇重疊；機蓋原有排位，唔係今次改動）
- 已知：S-766（已接受）、B-141、B-161–B-163（backlog）、摺位輔助線

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: a1498c5
status: pass
next_action: proceed（main agent commit QA 文件；S-847、S-848 入 backlog；B-154 可以入 develop）
blocking: []
non_blocking: [S-847, S-848, S-766（已接受）, B-141, B-161, B-162, B-163]
ledger_freeze: mockup-iphone-duo S1 @ a1498c5（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/plans/mockup-iphone-duo.md
  - .proj-docs/qa/2026-12-11_14-15_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "Duo 設計稿 B-154／W-130／W-131／S-831 S1 REVERIFY pass：AC-1–AC-13 全過；五個觸發三欄 colFloatIn 460 ms delay 0/460/920、reduce 即跳；三姿勢轉碟先隱藏後飄落、0 幀即刻出；打開・橫歌書 D201／D203／plain 淨空、上 4 下 3 唔撞監同旋鈕；168 格跳去畫面、72 步 × 2、版面檢查 20/0，0 error。"
```
