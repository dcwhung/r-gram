# Code Review — Duo 打開・橫：分欄歌單欄逐欄飄落（B-154）、歌書頂部淡入淡出（S-831）、曲詞編監同歌詞位置（W-131）、歌詞上 4 下 3（W-130）

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/T-090-duo-mockup`，`git diff dfee73c 5c12a51 -- _mockups_`（dbc3d3f、6ca4724、5c12a51）；merge origin/develop 帶入嘅檔唔睇
- 範圍：`_mockups_/iphone-duo/src/template.html` + 生成嘅 `index.html`（Design Source，CR-030）
- Tier：設計稿改動（冇 app code）　Design Origin：mockup（本身就係 Design Source）
- 總評：用戶四項決定全部照做，打開・橫數值同用戶量嘅一致；閂埋・直（closed）同打開・直（openPortrait）原有畫面零改變有證據。1 條 🟡：新加嘅 D203「原本嗰隻碟」行喺打開・直機蓋撞歌詞。4 條 🟢

## Hard Gates

all pass —— lint / type / unit：n/a（`_mockups_/**` 喺 eslint `ignores` 同 `.prettierignore` 入面，唔屬任何 workspace）；`python3 src/build.py && git diff --exit-code index.html` 0（build 重現到）；`git diff --check` 乾淨；冇新依賴；Playwright 全部場景 0 pageerror / console error

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 20 | 25 | W-140 |
| 安全性 | 20 | 20 | 冇 I/O |
| 可維護性 | 20 | 20 | 常數有名（`MOTION.gridSlideMs`、`LYRIC_FADE`、`LYRIC_ROWS`、`ORIGIN_Y`） |
| 測試覆蓋 | 15 | 15 | 設計稿冇 unit test；Playwright 驗咗全部 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：✅ pass**

## L2 驗證（Playwright，預裝 Chromium，viewport 1100 × 1900，量之前 scrollIntoView；座標一律用 `getScreenCTM()` 換返 pane 座標，唔使除 0.4863）

**其他姿勢唔受影響**：dfee73c 同 5c12a51 嘅 `index.html` 逐個姿勢 × 逐個畫面（3 × 56 個舊畫面）dump `#device` markup 同每個 `<text>` 位置，等動畫停定（900 ms）先量：
- closed / openPortrait：markup 撇除自動 id 計數器（`e1-pcol-3-g` → `-7-`）之後 100% 一樣；文字位置一樣（得「封面載入唔到」KOMOREBI 1 px，markup 一樣，係渲染抖動）
- split：文字位置只係三個歌書畫面變（預期：曲詞編監／歌詞落一格）；其他 split 畫面 markup 只多咗 `gridcol-n` 包裝，文字位置一樣

**打開・橫淨空（pane 座標，glyph bbox；用戶用 group bbox 量，相差 2.5 px 屬正常）**：

| 畫面 | 量到 | 淨空 |
|------|------|------|
| 普通歌 | 「監」底 595.1；−4 行 622.6–658.2（o 0.1）、x 292.7–566.4 同「RubberBand」x 118–363.3 重疊 | 27.5 |
| D201 | 「第 04 首」底 413.6；曲詞編監頂 423.2 | 9.6（手機 4.6） |
| D203 | 「單曲」421.7–449.6；曲詞編監頂 471.2 | 21.6（手機 16.9） |
| D203 | 「監」底 643.1；上面只出 3 行，−3 行頂 707.3 | 64.2 |
| D203 冇時間標記 | 「監」底 643.1；plain 頂 691.5 | 48.4 |
| +3 行 | 底 1270.7；旋鈕感應頂 1333.8（x 205–382） | 63.1 |

- 「上下各 6」：−5 行 540.7–576.3 撞「編」行（519–547），+4 行 1319.8–1355.4 撞旋鈕 1333.8 —— 畫面說明啱；「上 6 下 3」上面撞曲詞編監，亦啱
- opacity：−4 = 0.1、−3/+3 = 0.3、±2 = 0.5、±1 = 0.7、0 = 1

**逐欄飄落**（`getAnimations()`，「歌單欄：32 首」開始）：開弧線歌單、收弧線歌單、揀歌、開字母盤、收字母盤 五個觸發都見到 `gridcol-0/1/2` 340 ms、delay 0 / 60 / 120 ms、`cubic-bezier(0.4, 0, 0.2, 1)`，translateY 0 ↔ 140 px（300 ↔ 440）。`reducedMotion: 'reduce'`：transform 照轉，0 個 animation（即跳）。panel-row-in 冇改

**S-831**：打開・橫開歌書頭部 class `book-info-in`（`veilIn` 300 ms）；打開・直照舊 `lid-info-in`，冇 `gridcol-*`（`slideTop` 淨係 SPLIT_CONTROLS 有）

## 🟡 Warning

### W-140　D203「原本嗰隻碟」行喺打開・直機蓋撞歌詞（`template.html` 第 1717、1849 行）
- **L1**：Functional Spec D203（✅ 已確認）：左上四行連原本嘅碟「照出」，曲詞編監讓位；設計稿係 Design Source（CR-030），新加嘅「歌書：Favourites 單曲有簡介（D203）」畫面喺三個姿勢都揀得
- **L2**：openPortrait 揀 D203 畫面：「單曲」bbox 422.6–449.1、x 74–約 122、字級 22；「歌詞第二行」416.6–443.0、x 126.8–342.5 —— 同一高度、橫向淨空約 5 px，截圖讀落似「單曲 歌詞第二行」一行。`ORIGIN_Y = 442` 同字級 22 寫死，冇跟 `L.NOTE`（機蓋縮細 25%：`NOTE: { y: 340, pitch: 28, size: 18 }`，即係應該喺 396、字級 18）。closed 同 split 正常
- **L3**：開發照設計稿做 openPortrait（T-091 之後嘅機蓋歌書）會將錯位抄過去
- 方案 A（推薦）：`const ORIGIN = { y: NOTE.y + 2 * NOTE.pitch, size: 22, ...L.ORIGIN }`（手機 368 + 2 × 38 = 444 ≈ 442，要對返 442 就用 `{ y: 442, ...L.ORIGIN }`），LID_PANEL 加 `ORIGIN: { y: 396, size: 18 }`；但機蓋歌詞第一行頂 376.7，四行左上點都會壓到弧線，要問用戶機蓋 D203 時歌詞弧線要唔要落一行（同 split 嘅 `creditsShifted` 做法一樣）
  - Trade-off：數值跟 layout 走，三個姿勢一致；要用戶揀機蓋位置
- 方案 B：機蓋（`PANEL_BARE`）唔出「原本嗰隻碟」，畫面說明寫明「打開・直另議」
  - Trade-off：改得少，但同 D203「照出」唔一致，要記入 backlog

```js
// 第 1716 行附近
const NOTE = { y: 368, pitch: 38, size: 24, ...L.NOTE };
const ORIGIN = { y: 442, size: 22, ...L.ORIGIN }; // D203：Favourites 單曲「原本嗰隻碟」；機蓋跟 25% 縮細
// 第 1849 行
if (st.songFrom) out += `<text x="74" y="${ORIGIN.y}" ... font-size="${ORIGIN.size}" ...>`;
// LID_PANEL：ORIGIN: { y: 396, size: 18 } —— 歌詞弧線要唔要讓位，問用戶
```

## 🟢 Suggestion / Observation

- S-840　`renderPreview`（第 3222 行）：`samePosture` 要求 `!preview.jump`，所以「跳去畫面」由一格跳去另一格（signature 一樣）以前會做 FLIP 過場，而家唔做。睇落係改好咗（跳畫面唔應該郁），但係冇講明嘅行為改動，建議 commit／註解寫低
- S-841　`LYRIC_FADE.floor` 0.18 經 `n()` 變 0.2（±6 比較畫面 +4 至 +6 行見到 o0.2），註解寫「再遠 0.18」；舊 code 一樣，上 4 下 3 唔會用到，只影響比較畫面
- S-842　「上下各 6」「上 6 下 3」兩格喺 closed / openPortrait 都揀得，但 `LYRIC_ROWS_DEMO` 只 split 有，所以喺嗰兩個姿勢同普通歌書一模一樣；說明有寫「只打開・橫」，可以考慮淨係 split 列出
- S-843　小整理：`ALWAYS_FLIP` 喺 `renderPreview` 每次建一次，可以搬出去同 `animStyles` 放埋；`TRACKLIST` 嗰行兩段 `//` 註解連埋；`gridSlide` 嘅 JSDoc 插咗喺 `trackGrid` 原本 JSDoc 同函數之間，原本嗰段而家似係講 `gridSlide`；`gridColumnStaggerMs: 60` 註解寫「同 PANEL_FLOAT.stagger」但冇引用

介面文字：新加 `lyricPlaceholder`「歌詞上n行（佔位）」係示範資料，書面語，冇廣東話口語字；其他新文字都喺畫面說明（設計稿註記），唔係介面文字

## ✅ 做得好嘅地方

- 行一律喺 `TRACKLIST.top` 畫，用 transform 做位移，令 FLIP 只比較 style 就得；`ALWAYS_FLIP` 令成格重畫都照樣滑，而且仍然受 `samePosture` 同 reduced motion 管住
- D203 上面限 3 行用 `standard.above` 推出嚟，唔係寫死；`LYRIC_ROWS_DEMO` 將比較格同正式數值分開
- `[infoIn, infoOut]` 按 `BOOK_NO_BG` 分流，機蓋行為冇郁

```handoff-receipt
protocol: 1
status: pass
score: 95/100
stage: n/a
ledger: n/a
hard_gates:
  lint: n/a
  type_check: n/a
  tests: n/a
  coverage: n/a
next_action: merge_develop
next_agent: null
branch: "feature/T-090-duo-mockup"
context: "Duo 設計稿 B-154/S-831/W-131/W-130 數值同動畫全部驗過，closed/openPortrait 零改變；W-140（D203 原本嗰隻碟喺打開・直機蓋撞歌詞第二行）建議 merge 前修或者問用戶機蓋位置；S-840–S-843 入 backlog"
```
