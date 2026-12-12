# Code Review — Duo 設計稿跟 T-166b（歌名第二行 400、碟名下限 38、歌詞上下 3 行）

- 日期：2026-12-12（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/T-090-duo-mockup` @ `6200127`；範圍：`1587796..6200127`（淨改 `_mockups_/iphone-duo/src/template.html` 同 build 出嚟嘅 `index.html`）
- Tier：T1（淨改 `_mockups_/` 設計稿；冇 app／Worker 程式碼）
- 總評：四點同 app（`duoPane.ts`、`duoSplit.ts`）對齊：`SONG_SECOND_RIGHT` 400、`PANE_TITLE_MIN_SIZE` 38、`visibleSteps` 3。舊有 173 格（三個姿勢 + 請打直）render 出嚟嘅 markup 逐格一樣（id 正規化後），淨係多咗新示範格（3 個姿勢各 1）。冇 🔴／🟡；3 條 🟢 係註解／lede 嘅準確度。
- ID 備註：派工指定 S-910–S-919，但 S-910 已經喺 `2026-12-11_review_T-166b_duo-closed-layout.md` 用咗，所以由 S-914 開始。

## Hard Gates

all pass。`npx prettier --check _mockups_/iphone-duo/src/` exit 0；`python3 _mockups_/iphone-duo/src/build.py` 重 build 之後 `index.html` 冇 diff（`git status` 乾淨）。lint／type／unit 係 n/a（`_mockups_/` 唔屬任何 workspace）。版本：淨改設計稿，播放端同 Worker 都唔使升。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 前後 render 對比見下面 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-914–S-916 唔扣分 |
| 測試覆蓋 | 15 | 15 | 設計稿；新示範格覆蓋第二行 + 「…」+ 泊位唱臂 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**

## 驗證（L2）

- **前後 render 對比**：用 headless Chromium（`/opt/pw-browsers`）將 `HEAD~1` 同 `HEAD` 嘅 `index.html` dump DOM，再按 `aria-label` 逐格比較成個 `<article class="card">`（`id`／`url(#…)`／`href="#…"` 正規化）。結果：舊有 173 格 0 格有分別；淨係多咗 `闔上・直／打開・直／打開・橫：歌名好長（第二行都長）+ 唱臂喺泊位` 3 格。
- **繼承 `...DUO_CLOSED` 嘅表**：
  - `secondRight` 400：`DUO_OPEN_PORTRAIT`（連 `LID_PANEL`、`SPLIT_TV`）、`SPLIT_BOOK`、`SPLIT_CONTROLS` 都自己蓋咗 `SONG_FIT`，所以用返預設 470。打開・橫左屏用 470，同 app 一樣（`FULL_WIDTH_INFO` 由 `PANE_BASE` 嚟，唔係 `DUO_PANE`）。`SPLIT_DECK`、`SPLIT_PANEL`、`SPLIT_STAGE` 有繼承 400，但係呢三個都冇畫左上歌名（上面嘅對比 0 diff）。
  - `LYRIC_ROWS {3,3}`：同 `standard`（`LYRICS` 7 行、`LYRIC_NOW` 3 → 上 3 下 3）一樣；`creditsShifted` 時 `min(3, 3)` = 3，所以有冇呢個 key 結果都一樣。`SPLIT_BOOK` 自己蓋咗做 {4,3}。`DUO_OPEN_PORTRAIT`、`LID_PANEL` 有繼承，但係畫出嚟冇分別（見 S-915）。
- **碟名下限 38**：所有格最細嘅碟名字號：38.6（闔上・直同打開・橫拎住另一隻碟，`We Are RubberBand (Greatest Hits)`）、38.7（闔上・直播緊）、39.4（打開・直）。全部 > 38，所以下限一格都冇觸發。結果同 app 一樣（`duoPane.test` 斷言 `minSize ≤ 最細`）。
- **新格嘅幾何**（闔上・直，viewBox 單位，放大截圖確認）：第二行「二行都仲係好長…」右邊約 384（≤ 400；「…」預留咗 `secondRoom − size`）；心形約 x 401–428、y 310–336；泊位唱頭最高嘅位（提臂）約 y 352–356。兩者冇疊，唱臂管喺心形嗰個高度要去到 x ≈ 510 先出現。舊格「歌名好長 + 唱臂喺泊位」第二行短，冇郁。
- **Magic number**：新加嘅數字只有 `ALBUM_TITLE_MIN`／`ALBUM_TITLE_MAX`，兩個都有名。`1 / ALBUM_TITLE_MAX` 等於將 letter-spacing 1 喺最大字號下換算，數學上同舊嘅 `1 / 88` 一樣。`70`、`20`、`192` 係本來已經有嘅數字。

## 🟢 Suggestion（唔 block）

- **S-914**：`template.html:1793` 嘅 JSDoc 同 lede 寫明碟名下限 38 係「闔上・直、打開・橫拎住另一隻碟」，但係 `infoParts` 其實全部引擎都用（連打開・直、機蓋）。打開・直嘅 app 版面表（T-167a）未寫，日後睇稿嘅人可能唔知打開・直係咪都要 38。建議喺註解加一句「全部姿勢共用；打開・直而家最細 39.4，未觸發」。
- **S-915**：`template.html:403` `LYRIC_ROWS` 註解寫「同手機一樣」。手機設計稿嘅靜態歌書的確係上下各 3 行，但手機 app 嘅連續捲動係 `visibleSteps: 6`（`phone.ts:208`）；`duoPane.ts` 嘅註解亦講明「手機 6 行會出畫面右邊」，即係 T-166b 正正係同手機 app **唔一樣**。建議改做「同手機設計稿靜態歌書一樣；手機 app 捲動 6 行，Duo 用 3」。另外 `DUO_OPEN_PORTRAIT`／`LID_PANEL` 經 spread 繼承咗呢個 key：而家同 `standard` 一樣所以冇分別，但係日後改闔上・直嘅值，機蓋歌書會無聲咁跟住變。可以喺註解寫明，或者喺 `DUO_OPEN_PORTRAIT` 明確設返。
- **S-916**：lede 寫「見『歌名好長 + 唱臂喺泊位』」，但係嗰格第二行短，示範唔到 400；示範 400 嘅係新格「歌名好長（第二行都長）+ 唱臂喺泊位」。另外「未喺真機驗證。 2026-12-12 補」中間多咗一個半形空格。

## ✅ 做得好嘅地方

- 數值同 app 嘅 SSoT（`duoPane.ts` 嘅 `SONG_SECOND_RIGHT`、`PANE_TITLE_MIN_SIZE`、`LYRIC_ROWS_EACH_SIDE`）逐個一樣，註解有寫用戶決定嘅日期。
- 新示範格用嘅歌名夠長，觸發到「…」，即係最壞情況，有覆蓋到。
- source 同 build 一齊 commit，重 build 冇 diff。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  agent: code-reviewer
  task: T-090 Duo mockup — T-166b alignment (6200127)
  status: pass
  score: 100
  hard_gates:
    lint: pass        # prettier --check _mockups_/iphone-duo/src/
    type_check: n/a   # _mockups_ not in a workspace
    tests: n/a
    coverage: n/a
    no_critical: pass
    security_scan: n/a
    build_sync: pass  # build.py leaves index.html unchanged
  findings:
    critical: []
    warning: []
    suggestion: [S-914, S-915, S-916]
  backlog: []
  next_action: proceed_to_qa
  context: "Mockup-only; 173 existing cards render byte-identical (ids normalised), +3 new cards. S-910 already used in the T-166b review, so IDs start at S-914. QA may skip/T1-light."
  report: .proj-docs/reviews/2026-12-12_review_T-090_duo-t166b-align.md
```
