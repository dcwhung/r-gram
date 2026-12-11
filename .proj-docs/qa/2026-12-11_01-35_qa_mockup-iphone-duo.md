# QA — mockup-iphone-duo（T-090，PR #16）— 2026-12-11 — S1
- Tier: T1 | Commit: 666652b | Verdict: ✅ pass
- Ledger: SKIP 28 / REVERIFY 0 / UNCOVERED 0 / IGNORED 6（`_mockups_/**` + `.proj-docs`；新鏈 `mockup-iphone-duo`，plan：`.proj-docs/qa/plans/mockup-iphone-duo.md`）
- Review：`.proj-docs/reviews/2026-12-11_review_T-090_duo-mockup.md`（re-review 100）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD` | 6 個檔：`_mockups_/iphone-duo/{index.html,src/build.py,src/realistic.js,src/template.html}`、`.proj-docs/backlog.md`、`.proj-docs/reviews/…T-090…`（AC-1） |
| `git diff --quiet origin/develop...HEAD -- _mockups_/home-turntable apps packages` | exit 0（AC-1） |
| `python3 src/build.py && git diff --exit-code index.html` | 414 KB，exit 0（AC-2） |
| Playwright 載入 | 0 console error／warning、0 pageerror、0 request fail |
| `#device > svg` 尺寸 | 闔上・直 426×612 `0 0 1080 1552`；打開・直 612×876 `0 0 1080 1546`；打開・橫 876×612 `0 0 1080 755`（表：每欄 1080×1552 縮 0.4863）；闔上・橫 612×426「本應用程式不支援橫向操作／請將裝置轉回直向，繼續使用」（AC-3） |
| 「跳去畫面」× 3 姿勢 | 每個姿勢 50 格全部 render，0 error（第 50 格 Preload 本身只有 logo + 字）；格仔：closed 50／openPortrait 50／split 50／rotate 1（AC-4） |
| 真 pointer 流程 × 3 姿勢（24 步：播歌 → 歌書開／心形／暫停／再播／收 → MV ▶ ❚❚ ■ → 弧線歌單開／滾輪／收／滾輪揀歌播 → 字母盤開／轉碟／轉返／擰旋鈕 → 收字母盤拎住另一隻碟 → 㩒細唱片機返去 → 撥碟面 → 播放模式） | 三個姿勢 24/24 步落點正確、有反應；0 pageerror／console error（AC-5） |
| 過場（`getAnimations()`） | 所有開／閂、轉場都有 animation／transition；收歌單 `veilOut@list-dim` + `lineFold@list-line`；轉返載入嘅碟 `machineGrow`（三個姿勢）；MV ❚❚／▶ 冇 `tvRise`／`antenna*`／`mvDeck*`；心形、模式、▶／❚❚ 即時（AC-6） |
| `reducedMotion: 'reduce'` × 3 姿勢 | 24 步全部即時（0 animation）、照樣有反應，0 error（AC-6） |
| 打開・橫量度 | 細掣、旋鈕 x < 160（左屏）；碟 x 333–807、唱臂喺右屏（跨摺位）；`.book-dim` 蓋左屏 0–426 + 292–875（連摺位），`path fill=#000 opacity .8`；旋鈕 DOM 喺暗層前（暗層下面）；電視 svg 906×612 佔滿兩屏（側板款）；字母盤開咗碟疊喺左屏分欄歌單後面見到（截圖）（AC-7） |
| `#checkTable` | 20 符合 / 0 唔符合（AC-8） |
| 電視感應範圍 | 闔上・直、打開・直、打開・橫 ▶ ❚❚ ■ 都係 44×44 CSS px（AC-8） |
| 畫面字（3 姿勢 × 51 格 `text` + `aria-label`）掃口語字 | 只有 `轉去呢隻碟`（B-141，已知）；其餘係資料（歌名示範、`主僕關係`、字母盤「呢」字）（AC-9） |

截圖同 script：`/tmp/claude-0/s/286883441450/scratchpad/qa/`（`duo-qa.js`、`duo-static.js`、`split-probe.js`；`{closed,openPortrait,split}[-rm]-NN.png`、`sp-book.png`、`sp-dial.png`）。

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- S-766 打開・橫弧線歌單幾行頭一兩隻字落喺摺位：用戶 2026-12-11 已接受，唔算 finding
- B-141 `aria-label="轉去呢隻碟"` 口語：已入 backlog（T-091 喺 `zh-Hant.ts` 用書面語）
- Observation：頁面「顯示摺位」預設勾住，打開・橫預覽會見到粉紅摺位線（設計輔助，唔影響驗收）

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: 666652b
status: pass
next_action: proceed（PR #16 可以 merge 入 develop）
blocking: []
non_blocking: [S-766（已接受）, B-141]
ledger_freeze: mockup-iphone-duo S1 @ 666652b（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/plans/mockup-iphone-duo.md
  - .proj-docs/qa/2026-12-11_01-35_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "T-090 iPhone Duo mockup S1 pass：AC-1–AC-9 全過；三個姿勢真 pointer 24 步、減少動態效果、50 格跳去畫面全部 0 error；版面檢查 20/0；電視掣 44×44。"
```
