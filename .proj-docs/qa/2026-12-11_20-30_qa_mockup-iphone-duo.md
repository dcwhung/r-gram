# QA — mockup-iphone-duo（S-875：MV 電視靜音 icon「喇叭 + ×」）— 2026-12-11 — S1（REVERIFY）
- Tier: T1 | Commit: 7a388bf（ledger 行 @85a1820：之後淨加 review 同 backlog，`_mockups_/` 冇改，hash 一樣） | Verdict: ✅ pass
- Ledger（`impact --since 06583ce`＝`merge-base HEAD origin/develop`）: SKIP 28 / REVERIFY 1（`mockup-iphone-duo`：`src/{template.html,realistic.js}`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 5（連 `_mockups_/home-turntable/` 3 個檔）
- Plan：`.proj-docs/qa/plans/mockup-iphone-duo.md`（AC-1–AC-13，冇改）；上次 S1 @fc2fafa（`2026-12-11_15-06_qa_mockup-iphone-duo.md`）
- Review：`.proj-docs/reviews/2026-12-11_review_T-090_mv-muted-icon.md`（100，pass）
- 手機稿 `_mockups_/home-turntable/`（7a388bf）：ledger 冇鏈覆蓋（只有 `mockup-home-view`、`mockup-iphone-duo`），`impact` 當 ignore；今次一併驗，**冇新增 ledger 行**

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD`；`--quiet … -- apps packages` | 8 個檔：`_mockups_/{iphone-duo,home-turntable}/{index.html,src/template.html,src/realistic.js}`、`.proj-docs/{backlog.md,reviews/…mv-muted-icon.md}`；apps／packages exit 0（AC-1，見 Observation） |
| `python3 src/build.py && git diff --exit-code index.html`（Duo、手機稿各一次） | 426 KB／420 KB，兩份 exit 0（AC-2） |
| `muted.js duo`（1900 闊，scrollIntoView，`#skinClassic` 擬真／原本） | 「MV 電視（靜音）」格 × 3 姿勢 × 2 材質：擬真 `M8.4 3.8L12 8.2M12 3.8L8.4 8.2` = 1、聲波 0；原本 `M3 -6l12 12M15 -6l-12 12` = 1、聲波 0；「MV 電視」格 × 6：聲波 1、× 0；0 error |
| `device-muted.js`（`#viewSelect` 互動格） | 3 姿勢 × 2 材質：靜音 cross 1／wave 0，未靜音 cross 0／wave 1；0 pageerror |
| `muted.js phone`（`input[name=skin]` real／classic） | 靜音格擬真 × 1、原本 × 1，聲波 0；未靜音格聲波 1、× 0；0 error |
| `phone-smoke.js` | 兩個材質 98 格 render（0 空格），0 pageerror／console error／requestfailed |
| `duo-static.js`（1100×1900） | 尺寸／viewBox 同上次一樣；「請打直」；57 格 × 3 姿勢（多咗靜音格）render、0 error（第 56、57 格 Preload 元素 < 50 係 script 門檻）；`#checkTable` 20 / 0（AC-3、AC-4、AC-8） |
| `duo-qa.js` × 3 姿勢（+ `reduce`） | 24 步 × 3 × 2：0 tap fail、0 缺動畫、reduce 0 animation、0 error；電視 ▶ ❚❚ ■ 44×44；`book-info-in／out`、`lid-info-in／out`（AC-5、AC-6）。openPortrait 第一次因並行跑 `locator.screenshot` element detached，單獨重跑 1 次全綠（script 時序，唔係設計稿） |
| `ac10.js`／`ac10.js rm`／`ac10nf.js rm` | 落 `closelist`、開→收、掣冇反應；30 點每點 1 層暗層；0 error（AC-10） |
| `ac11.js` | 三姿勢數值同上次完全一樣（打開・橫 620 < 635、522 < 556、51.9 px；闔上・直 48.9；打開・直 70.3），0 error（AC-11） |
| `ac12.js`（+ `rm`）、`ac12b.js` | 五個觸發三欄 `colFloatIn` 460 ms、delay 0／460／920、`cubic-bezier(.22, .75, .25, 1)`；reduce 即跳；三姿勢轉碟停定前即刻顯示幀 0（AC-12） |
| `ac13.js`、`text.js` | 同上次輸出逐字一樣（AC-13；AC-9 只有 `轉去呢隻碟` B-141 同示範資料） |

截圖同 script：`/tmp/claude-0/s/286883441450/scratchpad/qa7/`（`zoom-montage.png` = 16 個 icon 放大對照）

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- Observation：AC-1 字面寫「`_mockups_/home-turntable/` 零改動」，今次 7a388bf 改咗手機稿；係用戶 2026-12-11 決定 S-875（所有電視一致）明確要求，唔算違反。**AC 建議（唔改 frozen plan）**：AC-1 加「S-875 起手機稿可以跟 Duo 同步改 MV 靜音 icon」；新增 AC-14「靜音 = 喇叭 + ×（擬真 `M8.4 3.8L12 8.2M12 3.8L8.4 8.2` 線 1.1、原本 `M3 -6l12 12M15 -6l-12 12` 線 3），只跟 `st.mvMuted`；未靜音照舊聲波；三姿勢 × 兩材質」
- Observation：手機稿 `_mockups_/home-turntable/` 冇 QA 鏈；如果之後仲會改，建議開 `mockup-home-turntable` 鏈（plan + freeze）
- 已知：S-877、S-878（review backlog）；S-847、S-848（B-164）、S-849、S-766（已接受）、B-141、B-162、B-163

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: 7a388bf
status: pass
next_action: proceed（main agent commit QA 文件）
blocking: []
non_blocking: [AC-1/AC-14 proposal, mockup-home-turntable chain proposal, S-877, S-878, S-766（已接受）, B-141]
ledger_freeze: mockup-iphone-duo S1 @ 7a388bf（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/2026-12-11_20-30_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "S-875 S1 REVERIFY pass：Duo 3 姿勢 × 2 材質同手機稿 2 材質，靜音格有 × 冇聲波、未靜音格照舊聲波；AC-1–AC-13 重跑冇回歸，0 error。手機稿冇 ledger 鏈，驗咗但冇加行。"
```
