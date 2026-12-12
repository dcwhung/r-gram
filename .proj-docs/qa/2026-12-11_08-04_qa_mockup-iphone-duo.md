# QA — mockup-iphone-duo（T-090 confirm）— 2026-12-11 — S1（REVERIFY）
- Tier: T1 | Commit: 9e152ba | Verdict: ✅ pass
- Ledger（`impact --since facc123`）: SKIP 28 / REVERIFY 1（`mockup-iphone-duo`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 1（review 報告）
- Plan：`.proj-docs/qa/plans/mockup-iphone-duo.md` 加 AC-10（打開・橫弧線歌單開住時左屏壓暗，用戶 2026-12-11）同對應指令；上次 S1 報告：`2026-12-11_01-35_qa_mockup-iphone-duo.md`
- Review：`.proj-docs/reviews/2026-12-11_review_T-090_duo-confirm.md`（re-review 100，W-115、W-116 已修）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only facc123...HEAD` | 3 個檔：`_mockups_/iphone-duo/{index.html,src/template.html}`、`.proj-docs/reviews/…duo-confirm.md`；`git diff --quiet … -- _mockups_/home-turntable apps packages` exit 0（AC-1） |
| `cd _mockups_/iphone-duo && python3 src/build.py && git diff --exit-code index.html` | 416 KB，exit 0（AC-2） |
| `duo-static.js`（Playwright 1100×1900） | 闔上・直 426×612 `0 0 1080 1552`；打開・直 612×876 `0 0 1080 1546`；打開・橫 876×612 `0 0 1080 755`；闔上・橫 612×426「請打直」；0 console error／warning／pageerror／request fail（AC-3） |
| 「跳去畫面」× 3 姿勢 | 50 格 × 3 全部 render，0 error（第 50 格 Preload 只有 logo + 字，元素少，同上次一樣）；grid closed 50／openPortrait 50／split 50／rotate 1（AC-4） |
| `duo-qa.js` 真 pointer × 3 姿勢（24 步，同上次流程） | 24/24 步落點正確、有反應；0 error；電視 ▶ ❚❚ ■ 44×44（AC-5、AC-8） |
| 過場 | 收歌單 `veilOut@list-dim` + `lineFold@list-line`；轉返載入嘅碟 `machineGrow`；MV ❚❚／▶ 冇 `tvRise`／`antenna*`；心形、模式即時（AC-6） |
| `reducedMotion: 'reduce'` × 3 姿勢 | 24 步全部即時、0 animation、0 error（AC-6） |
| `#checkTable` | 20 符合 / 0 唔符合（AC-8） |
| `ac10.js`（打開・橫，播緊 → 開弧線歌單 → 真 pointer 㩒左屏，每個目標各開一次歌單） | 旋鈕、模式掣、i 掣、MV 掣、心形位、歌單欄、碟名、歌名 8/8：`elementFromPoint` 落 `closelist`；歌單 開→收；有 `veilOut` + `lineFold`；模式、心形、播放、字母盤、歌書、電視全部冇變（AC-10） |
| `ac10.js rm` | 同上 8/8 收起，0 animation（即時），0 error（AC-10） |
| 暗度（W-115） | `elementsFromPoint` 喺 x 60–850 × y 150/306/470 共 30 點，每點剛好 1 層 `#000 opacity 0.8`；截圖亮度（熄咗「顯示摺位」）x 400–470（左屏、摺位、右屏）開歌單後全部係開之前嘅 0.17–0.22 倍，冇壓暗兩次（≈0.04）（AC-10） |
| 白字同歌單欄（W-116） | 歌名 y 109–148，歌單欄頂 177，唔撞；碟名歌名組 `pointer-events="none"`，白字喺暗層上面（`qa2/ac10nf-list-rm.png`）（AC-10） |
| 畫面字掃口語字 | 同上次一樣：只有 `轉去呢隻碟`（B-141）同示範資料（AC-9） |

截圖同 script：`/tmp/claude-0/s/286883441450/scratchpad/qa2/`（`duo-qa.js`、`duo-static.js`、`ac10.js`、`ac10nf.js`、`text.js`；`{closed,openPortrait,split}[-rm]-NN.png`、`ac10-*.png`、`ac10nf-*.png`）。

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- Observation：歌單欄開收弧線歌單時即時跳位（W-116 修法嘅代價，已知，唔算 finding）
- Observation：「顯示摺位」預設勾住，粉紅摺位線畫喺暗層上面，所以預設截圖入面摺位睇落未壓暗；熄咗之後摺位同兩屏暗度一致（設計輔助，唔影響驗收）
- S-766（已接受）、B-141（backlog）：同上次一樣

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: 9e152ba
status: pass
next_action: proceed（main agent commit QA 文件；T-090 可以 merge 入 develop）
blocking: []
non_blocking: [S-766（已接受）, B-141, Observation：歌單欄即時跳位（W-116 代價）, Observation：摺位輔助線]
ledger_freeze: mockup-iphone-duo S1 @ 9e152ba（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/plans/mockup-iphone-duo.md
  - .proj-docs/qa/2026-12-11_08-04_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "T-090 Duo 確認稿 S1 REVERIFY pass：AC-1–AC-10 全過；新 AC-10（打開・橫弧線歌單左屏壓暗）8 個左屏落點全部 closelist、有 veilOut + lineFold、減少動態效果即時、暗度單層 0.8；三個姿勢 24 步 × 2、150 格跳去畫面、版面檢查 20/0，0 error。"
```
