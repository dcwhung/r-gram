# QA — mockup-iphone-duo（B-159 方案 A：打開・橫重試感應範圍 64）— 2026-12-11 — S1（REVERIFY）
- Tier: T1 | Commit: fc2fafa | Verdict: ✅ pass
- Ledger（`impact --since b2e1276`＝`merge-base HEAD origin/develop`）: SKIP 28 / REVERIFY 1（`mockup-iphone-duo`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 5
- Plan：`.proj-docs/qa/plans/mockup-iphone-duo.md` AC-11 加打開・橫 B-159 數值（hit 64、感應範圍 556–620、620 < 635、522 < 556、大過外框、64 × 0.811 ≈ 52 px）；上次 S1 @77bcc0a（`2026-12-11_14-45_qa_mockup-iphone-duo.md`）
- Review：`.proj-docs/reviews/2026-12-11_review_B-148_duo-preload-failure.md` re-review（100，pass）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD`；`--quiet … -- _mockups_/home-turntable apps packages` | 8 個檔：`_mockups_/iphone-duo/{index.html,src/template.html}`、`.proj-docs/{backlog.md,reviews/×2,qa/×3}`；exit 0；`77bcc0a..HEAD -- _mockups_/iphone-duo/src` 只改 `failure.retry.hit` 56 → 64 同註解（AC-1） |
| `cd _mockups_/iphone-duo && python3 src/build.py && git diff --exit-code index.html` | 425 KB，exit 0（AC-2） |
| `duo-static.js`（1100×1900，預裝 Chromium） | 尺寸／viewBox 同上次一樣；「請打直」；56 格 × 3 姿勢 render、0 error（第 55、56 格 Preload 元素 < 50 係 script 門檻）；`#checkTable` 20 / 0（AC-3、AC-4、AC-8） |
| `duo-qa.js` × 3 姿勢（+ `reduce`） | 24 步 × 3 × 2：0 tap fail、0 缺動畫、reduce 0 animation、0 error；電視 ▶ ❚❚ ■ 44×44；S-831：打開・橫 `book-info-in／out`，打開・直 `lid-info-in／out`（AC-5、AC-6） |
| `ac10.js`／`ac10.js rm`／`ac10nf.js rm` | 8/8 落 `closelist`、開→收、掣冇反應；30 點每點 1 層暗層；0 error（AC-10） |
| `ac11.js` | 見下（AC-11）；`text.js` 只有 `轉去呢隻碟`（B-141）同示範資料（AC-9） |
| `ac12.js`、`ac12b.js`（+ `rm`，真 pointer） | 五個觸發三欄 `colFloatIn` 460 ms、delay 0／460／920、`cubic-bezier(.22, .75, .25, 1)`、冇中途重新開始；reduce 即跳；三姿勢轉碟 隱藏 → 約 190–280 ms 透明 → 飄 → 約 570–680 ms 飄完，停定前即刻顯示幀 0（AC-12） |
| `ac13.js`（scrollIntoView，pane 座標） | 數值同上次報告完全一樣：打開・橫 D201 413.6 < 423.2；D203 645.6 < 707.3／690；上 4 下 3 撞曲詞編監 0、1270.7 < 旋鈕 1333.8、最右 979.6；打開・直 D203 原本嗰隻碟 y 396 字 18（380.1–401.3），同第 nn 首差 5.0、弧線差 15.5、plain 差 30.6，曲詞編監同 D201 278.4–409.3（AC-13） |

### AC-11（viewBox 單位；px/單位由 `getScreenCTM` 量）
| 姿勢 | 感應範圍（外框） | `retry.y+hit/2` < `name.y−size` | `message.y` < `retry.y−hit/2` | 感應高 × px/單位 |
|------|------|------|------|------|
| 打開・橫 | 556–620 × 184 闊（外框 560–616 × 176）→ 大過外框 | 620 < 635 | 522 < 556（訊息底 529.4） | 64 × 0.811 = 51.9 ≥ 44 |
| 闔上・直 | 1250–1374（外框 1274–1350） | 1374 < 1400 | 1222 < 1250 | 124 × 0.394 = 48.9 ≥ 44 |
| 打開・直 | 1244–1368（外框 1268–1344） | 1368 < 1394 | 1216 < 1244 | 124 × 0.567 = 70.3 ≥ 44 |
- 三姿勢訊息 `未能載入唱片資料`、掣字同 `aria-label` `重試`（`role="button"`），同 `zh-Hant.ts` 一致；冇進度線；正常 Preload 打開・橫 logo 320 不變；0 error
- 截圖同 script：`/tmp/claude-0/s/286883441450/scratchpad/qa6/`

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- 冇新 finding。已知：S-847、S-848（B-164）、S-849、S-766（已接受）、B-141、B-162、B-163

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: fc2fafa
status: pass
next_action: proceed（main agent commit QA 文件；B-148／B-159 可以入 develop）
blocking: []
non_blocking: [S-847, S-848（B-164）, S-849, S-766（已接受）, B-141, B-162, B-163]
ledger_freeze: mockup-iphone-duo S1 @ fc2fafa（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/plans/mockup-iphone-duo.md
  - .proj-docs/qa/2026-12-11_15-06_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "B-159 方案 A S1 REVERIFY pass：打開・橫重試感應範圍 556–620（大過外框 560–616），620 < 635、522 < 556、64 × 0.811 = 51.9 px ≥ 44；AC-1–AC-13 全部重跑通過，168 格、72 步 × 2、版面檢查 20/0、0 error。"
```
