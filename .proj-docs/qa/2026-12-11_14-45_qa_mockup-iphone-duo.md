# QA — mockup-iphone-duo（B-161 方案 A：機蓋 D203 原本嗰隻碟行）— 2026-12-11 — S1（REVERIFY）
- Tier: T1 | Commit: 77bcc0a | Verdict: ✅ pass
- Ledger（`impact --since 6bdb954`＝`merge-base HEAD origin/develop`）: SKIP 28 / REVERIFY 1（`mockup-iphone-duo`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 2（review 報告、backlog）
- Plan：`.proj-docs/qa/plans/mockup-iphone-duo.md` AC-13 打開・直條件改為「D203 出原本嗰隻碟行（y 396、字 18），同第 nn 首、弧線第一行、plain 欄唔重疊，曲詞編監同 D201 一樣」；上次 S1 @a1498c5（`2026-12-11_14-15_qa_mockup-iphone-duo.md`）
- Review：`.proj-docs/reviews/2026-12-11_review_B-154_W-130_duo-booklet-column.md` re-review 3（100，pass；S-849、S-850）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD`；`--quiet … -- _mockups_/home-turntable apps packages` | 4 個檔：`_mockups_/iphone-duo/{index.html,src/template.html}`、`.proj-docs/{backlog.md,reviews/…B-154…}`；exit 0；`a1498c5..HEAD -- _mockups_` 都只係嗰兩個檔（AC-1） |
| `cd _mockups_/iphone-duo && python3 src/build.py && git diff --exit-code index.html` | 425 KB，exit 0（AC-2） |
| `duo-static.js`（1100×1900，預裝 Chromium） | 尺寸／viewBox 同上次一樣；「請打直」；56 格 × 3 姿勢 render、0 error（第 55、56 格 Preload 元素 < 50 係 script 門檻）；`#checkTable` 20 / 0（AC-3、AC-4、AC-8） |
| `duo-qa.js` × 3 姿勢（+ `reduce`） | 24 步 × 3 × 2：0 tap fail、0 缺動畫、reduce 0 animation、0 error；電視 ▶ ❚❚ ■ 44×44；S-831：打開・橫 `book-info-in／out`，打開・直 `lid-info-in／out`（AC-5、AC-6） |
| `ac10.js`／`ac10.js rm`／`ac10nf.js rm` | 8/8 落 `closelist`、開→收、掣冇反應；30 點每點 1 層暗層；歌名 109–148 < 歌單欄 177；0 error（AC-10） |
| `ac11.js`；`text.js` | 數值同上次一樣（45.4／48.9／70.3 px ≥ 44），文字同 `zh-Hant.ts` 一致（AC-11）；只有 `轉去呢隻碟`（B-141）同示範資料（AC-9） |
| `ac12.js`、`ac12b.js`（+ `rm`，真 pointer） | 五個觸發三欄 `colFloatIn` 460 ms、delay 0／460／920、`cubic-bezier(.22, .75, .25, 1)`、冇中途重新開始；reduce 即跳 0 animation；三姿勢轉碟 隱藏 → 約 210–250 ms 透明 → 飄 → 約 620 ms 飄完，停定前即刻顯示幀 0（AC-12）。闔上・直第一次 run 㩒鄰碟喺 log 時窗內未生效（script 時序），按 plan 重跑 1 次通過 |
| `ac13.js`（scrollIntoView，pane 座標） | 見下（AC-13） |

### AC-13（pane 座標，1080 闊）
| 畫面 | 關鍵量度 | 結果 |
|------|---------|------|
| 打開・橫 D201 | 「第 02 首」底 413.6 < 曲詞編監頂 423.2 | ✅ |
| 打開・橫 D203 | 原本嗰隻碟 y 442；曲詞編監 471.2–645.6 < 弧線第一行頂 707.3／plain 690；上 3 下 3 | ✅ |
| 打開・橫普通歌 | 上 4（0.1／0.3／0.5／0.7）下 3；撞曲詞編監 0；最低行 1270.7 < 旋鈕 1333.8；最右 979.6 ≤ 1080 | ✅ |
| 打開・直 D203 | 原本嗰隻碟 y 396、字 18，bbox 380.1–401.3；「第 02 首」底 375.1（差 5.0）；弧線第一行頂 416.8（差 15.5，落 40.1）；plain 頂 431.9（差 30.6）；同歌詞 bbox 重疊 0 | ✅ |
| 打開・直 D201 vs D203 | 曲詞編監都係 278.4–409.3（`NO_CREDIT_SHIFT`） | ✅ |
- 比較格（上下各 6、上 6 下 3）只驗 render。截圖同 script：`/tmp/claude-0/s/286883441450/scratchpad/qa5/`

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- 冇新 finding。S-847（B-164 ①）照舊；S-848（B-164 ②）而家只剩 D201（第 02 首底 375.1 vs 歌詞頂 376.7），D203 歌詞落咗一行之後有 15.5 淨空
- 已知：S-766（已接受）、B-141、B-162、B-163、S-849（機蓋 D203 最尾一行入漸變約 3，review 已接受）

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: 77bcc0a
status: pass
next_action: proceed（main agent commit QA 文件；B-154／B-161 可以入 develop）
blocking: []
non_blocking: [S-847, S-848（B-164）, S-849, S-766（已接受）, B-141, B-162, B-163]
ledger_freeze: mockup-iphone-duo S1 @ 77bcc0a（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/plans/mockup-iphone-duo.md
  - .proj-docs/qa/2026-12-11_14-45_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "B-161 方案 A S1 REVERIFY pass：機蓋 D203 原本嗰隻碟 y396 字18，同第 nn 首差 5.0、弧線第一行差 15.5（落 40.1）、plain 差 30.6，曲詞編監同 D201 一樣；AC-1–AC-13 全部重跑通過，168 格、72 步 × 2、版面檢查 20/0、0 error。"
```
