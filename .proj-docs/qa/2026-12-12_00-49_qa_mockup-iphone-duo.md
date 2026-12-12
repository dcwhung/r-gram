# QA — mockup-iphone-duo（T-166b 對齊：歌名第二行 400、碟名下限 38、歌書 3／3）— 2026-12-12 — S1（REVERIFY）
- Tier: T1 | Commit: 0c024c7（改動 6200127 + 0c024c7） | Verdict: ✅ pass
- Ledger（`impact --since 1587796`＝`merge-base HEAD origin/develop`）: SKIP 28 / REVERIFY 1（`mockup-iphone-duo`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 1
- Plan：`.proj-docs/qa/plans/mockup-iphone-duo.md`（AC-1–AC-13，冇改）；上次 S1 @85a1820（`2026-12-11_20-30_qa_mockup-iphone-duo.md`）
- Review：`.proj-docs/reviews/2026-12-12_review_T-090_duo-t166b-align.md`（100，S-914–S-916（原 S-911–S-913，撞號改號）已修）
- 範圍：只驗 `_mockups_/iphone-duo/`；merge 入嚟嘅 `apps/` 改動屬其他鏈（develop 已驗），今次唔驗

## Runs（Playwright + `/opt/pw-browsers/chromium`，viewport 1900 闊，`file://` 開 build 咗嘅 `index.html`）
| Command | Result |
|---------|--------|
| `git diff --name-only 1587796..HEAD`；`--quiet … -- _mockups_/home-turntable apps packages` | 3 個檔（`iphone-duo/{index.html,src/template.html}`、review）；其餘 exit 0（AC-1） |
| `(cd _mockups_/iphone-duo && python3 src/build.py) && git diff --exit-code index.html` | 427 KB，exit 0（AC-2） |
| `cmp.js`：舊（1587796 嘅 `index.html`，同 85a1820 一樣）vs 新，每格 `svg.stage` outerHTML（id 計數器正規化） | 3 姿勢 × 2 材質：舊 57 格全部同新一模一樣（0 changed），新增 1 格（新卡）；「請打直」一樣；0 pageerror／console error |
| `measure.js` 新卡「歌名好長（第二行都長）+ 唱臂喺泊位」（scrollIntoView，getBBox→user 單位） | 闔上・直第二行「二行都仲係好長…」右界 **383.9 ≤ 400**、以「…」收尾（字 32，y 334）；心形 401.4–428.4 |
| 同上，像素遮罩（逐個收起唱臂／心形／粗體字比較，dpr 2） | 心形 ∩ 唱臂 = **0 px**（擬真、原本兩款；最近距離 10／28 px），第二行 ∩ 唱臂 = 0；打開・直、打開・橫都係 0。截圖 `new-closed-real.png`、`zoom-closed-{real,classic}.png` |
| 同上，全部卡 `RB Slab` 碟名 `font-size` | 最細 **38.6**（闔上・直「最長碟名：We Are RubberBand (Greatest Hits)」）≥ 38；兩款材質一樣 |
| 同上，`.book-line` | 闔上・直 6 張歌書卡全部**上 3 下 3**（opacity 0.3/0.5/0.7/1/0.7/0.5/0.3）；打開・直同（S-915 繼承）；打開・橫照舊上 4 下 3、D203 3／3 |
| `duo-static.js` | 尺寸／viewBox 同上次一樣；「請打直」；58 格 × 3 姿勢 render（57、58 = Preload 格，元素 < 50 係 script 門檻）；`#checkTable` 20 / 0；0 error（AC-3、AC-4、AC-8） |
| `duo-qa.js` × 3 姿勢（+ `reduce`） | 24 步 × 3 × 2 全 ok、reduce 即時、電視 ▶ ❚❚ ■ 44×44、0 error（AC-5、AC-6）。打開・橫第一次並行跑 `locator.screenshot` element detached（同上次一樣係 script 時序），單獨重跑 1 次全綠；打開・直單獨重跑輸出同上次逐字一樣 |
| `ac10.js`／`ac10.js rm`／`ac10nf.js rm` | 輸出同上次逐字一樣（AC-10） |
| `ac11.js` | 數值同上次一樣，淨係「跳去畫面」格數 58 → 59（新卡）（AC-11） |
| `ac12.js`（+ `rm`）、`ac12b.js` | 三欄 `colFloatIn` 460 ms、delay 0／460／920、easing 一樣；reduce 即跳；轉碟停定前即刻顯示幀 0；差異只係 rAF 取樣時間（AC-12） |
| `ac13.js` | 同上次逐字一樣（AC-13） |
| `text.js` | 只多咗新卡示範歌名（資料）；其餘同上次（AC-9，B-141 已知） |

Script、截圖：`/tmp/claude-0/s/286883441450/scratchpad/qa8/`

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- Observation：原本材質（對照）闔上・直新卡，唱臂嘅柔和陰影同第一行尾（「放唔落」，約 x 612–667、y 290–298）有 29 px 重疊；唔係唱臂管，擬真材質 0 px；第一行右界（772）今次冇改，舊卡一樣。冇 AC 違反
- Observation：打開・橫新卡第二行「長 (Live 2021)」實際右界 336.9，心形喺 406.5（`textWidth` 估算比真字型闊）；舊「歌名好長（斷兩行）」卡同樣，今次冇改
- **AC 建議（唔改 frozen plan）**：AC-14「闔上・直歌名第二行右界 ≤ 400、放唔落用『…』，心形唔撞泊位唱臂（新卡）；英文碟名 `font-size` ≥ 38（`ALBUM_TITLE_MIN`）；闔上・直歌書弧線上 3 下 3（`LYRIC_ROWS`）」
- 已知：S-766（已接受）、B-141、B-162、B-163

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: 0c024c7
status: pass
next_action: proceed（main agent commit QA 文件）
blocking: []
non_blocking: [AC-14 proposal, classic-skin arm shadow vs first line (observation), split heart gap estimate (observation), S-766（已接受）, B-141]
ledger_freeze: mockup-iphone-duo S1 @ 0c024c7（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/2026-12-12_00-49_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "T-166b Duo 對齊 S1 REVERIFY pass：新卡闔上・直第二行右界 383.9 ≤ 400 帶「…」，心形唱臂 0 px 重疊；舊 57 格 × 3 姿勢 × 2 材質同 parent 一模一樣；碟名最細 38.6；闔上・直歌書 3／3；AC-1–AC-13 冇回歸，0 error。"
```

## 補記（2026-12-12，改號）

Review ID 同主 session 嘅 T-166c review 撞號，S-911–S-913 改做 S-914–S-916。`template.html` 淨改兩句註解入面嘅 ID（冇改任何數值或者畫法），`index.html` 重新 build；ledger 呢兩個檔嘅 SHA-256 已更新，凍結 commit 照記 0c024c7。
