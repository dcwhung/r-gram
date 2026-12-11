# QA — mockup-home-view（T-092，PR #9）— 2026-12-10 — S1
- Tier: T1 | Commit: 462bc16 | Verdict: ❌ fail（1 個 🟡）
- Ledger: SKIP 27 / REVERIFY 0 / UNCOVERED 0 / IGNORED 7（`_mockups_/**` + 共用決定檔；新鏈 `mockup-home-view`，plan：`.proj-docs/qa/plans/mockup-home-view.md`）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD`（排除 home-view + 共用決定檔） | 0 個其他檔（AC-1） |
| `git diff --quiet origin/develop...HEAD -- _mockups_/home-turntable _mockups_/iphone-duo apps packages` | exit 0 |
| `python3 src/build.py && git diff --exit-code index.html` | built 363 KB，exit 0（AC-2） |
| `*Ms:` 常數、`SWIPE`、`PREVIOUS_RESTART_S` 對手機稿 diff | 16/16 一樣（AC-6） |
| CSS 動畫時長對手機稿 diff | 只少咗天線兩條（HomeView 唔畫天線，第 5 稿已確認）；其餘一樣 |
| Playwright 載入（normal + `reducedMotion: reduce`） | 0 console error、0 pageerror、0 request fail |
| `#live` 尺寸 | 544 × 544 CSS px，viewBox `0 0 1080 1080`（AC-3）；71 格 1080×1080 + 4 格版本掣 1080×540 |
| 卡片數 | 73 格，AC-4 列明嘅畫面全部有 |
| `ul.facts` 淨空表 | 9 符合 / 0 唔符合（但見 W-107：表冇計歌單欄每行感應範圍） |
| 真 pointer 㩒 `#live`：碟、碟心、i、MV（▶ ❚❚ ■）、旋鈕 | 全部有反應，0 error |
| 真 pointer 㩒 `#live` 模式掣（未揀歌） | **冇反應**；手機稿同一動作 → 「全部重複」 |

## Hard Gates
- Tests：plan 列明嘅檢查除 AC-5／AC-8 模式掣之外全綠
- Coverage：n/a（設計稿）| PWA / Security / Performance：n/a
- No blocking finding：❌（W-107）

## Findings
### 🟡 W-107 未揀歌／拎住另一隻碟時，歌單欄每行嘅透明 rect 蓋住左邊三粒細掣，模式掣㩒唔到  → CUI ticket 待開
- L1: 共用決定檔「功能同手機一樣：唔加、唔減功能」；caller AC-8（互動格 mode 要 work）；手機稿 `_mockups_/home-turntable/` 同一狀態模式掣㩒得
- L2: Playwright 喺 `#live` 未揀歌狀態 `elementFromPoint(模式掣中心)` → `<rect x="0" y="654" width="520" height="66" fill-opacity="0">`（`g[data-swap=panel]` 入面）；info／MV 亦一樣被蓋。`page.mouse.click` 模式掣後 facts 仍然「順序播放」，手機稿同一 script → 「全部重複」。截圖：`/tmp/claude-0/s/289754561382/scratchpad/qa/seq-7-mode.png`（同 `live-0.png` md5 一樣）
- L3: `_mockups_/home-view/src/template.html:1401` 由手機稿照抄 `<rect x="0" … width="${TRACKLIST.right + TRACKLIST.rowPad}">`。手機稿歌單欄同細掣唔同高度，所以冇事；HomeView 將歌單欄搬去細掣右邊（`HV_PANEL.x 200`、`HV_BUTTON_Y [460,580,700]`、`COLUMN_X 100`），x 0 起嘅 rect 就疊住細掣而且畫喺細掣上面。info／MV 呢個狀態本身 disabled，實際受影響係模式掣（未揀歌、播緊時拎住另一隻碟都會出歌單欄）。頁面「感應範圍」檢查只量 `data-act`，所以冇捉到
- 建議修正：rect 嘅 x 由歌單欄左邊（例如 `TRACKLIST.x` 減位置條位）開始，或者喺細掣後面畫；修完喺 facts 加一行「歌單欄行同細掣」重疊檢查

### 🟢 / Observation
- S-751 字母盤碟嘅 `aria-label="轉去呢隻碟"`（template.html:1202）係口語，同手機稿一字不差照抄（手機稿唔可以改）；`apps/player` 實作以 `zh-Hant.ts` 為準，入 backlog 喺 T-093 實作時用書面語（backlog）
- Observation：MV 電視標題同小唱片機用固定 `SONG.title`（我永遠記得），同手機稿 `realistic.js` 一樣，唔跟互動格播緊嘅歌；設計稿示範資料，唔算偏差

## 建議補測
- none（設計稿；W-107 修正後重跑本 plan 嘅 Playwright 步驟即可）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-home-view
commit: 462bc16
status: fail
next_action: invoke_developer
blocking: [W-107]
non_blocking: [S-751]
ledger_freeze: none（fail 唔 freeze；_mockups_ 屬 ledger ignore）
files_written:
  - .proj-docs/qa/plans/mockup-home-view.md
  - .proj-docs/qa/2026-12-10_14-31_qa_mockup-home-view.md
context: "T-092 HomeView 設計稿 S1：AC-1/2/3/4/6/7 pass；AC-5/8 fail（W-107 模式掣被歌單欄 rect 蓋住）。修 template.html:1401 → build → 重跑 plan 嘅 Playwright 步驟。"
```
