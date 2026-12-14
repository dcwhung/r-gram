# Code Review — P2 設計稿整理批次（B-176、B-170、B-140、B-143、B-160、B-162、B-164 ①、B-158 ③）

- 日期：2026-12-14
- 審閱者：Code Reviewer（subagent）
- 目標：`claude/festive-mayer-53f215`，`a4c6902..a6415f8`（10 個 commit；淨改 `_mockups_/{iphone-duo,home-turntable,home-view}`、`.proj-docs/backlog.md`、Plan「剩餘任務」）
- Tier：T1（設計稿 + 文件；冇 app、Worker code）
- 總評：✅ pass（100）— 冇 🔴、冇 🟡；2 條 🟢

## Hard Gates

all pass／n/a：三份 `python3 src/build.py` 重 build 之後 `git diff --exit-code` 乾淨（`index.html` 同 source 一致）；Chromium 開三份 `index.html` 冇 console error。Lint／typecheck／unit n/a（`_mockups_` 喺 ESLint、Prettier ignore 入面，冇 unit test）；`backlog.md`、Plan `prettier --check` pass。Security n/a（冇新依賴）。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 25 | 25 | 8 項逐項對 backlog 字眼同 app 行為 |
| 安全性 | 20 | 20 | 純設計稿 |
| 可維護性 | 20 | 20 | 舊常數、clipPath、`deskBookDim` 刪得乾淨；註解尾巴見 S-999 |
| 測試覆蓋 | 15 | 15 | 設計稿冇 unit；用 render 對比代替（見下面） |
| 性能 | 10 | 10 | `renderPreview` 少計一次 `liveView()` |
| 代碼風格 | 10 | 10 | 冇新 magic number |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## 核對方法（L2）

每個 commit 嘅 `index.html` 用 Chromium 開，dump 晒所有 `.grid` 嘅 innerHTML 逐 commit 比：

- **Pixel-identical 嘅 refactor**：Duo 擬真 `a4c6902 = fbad7d5 = bc69245 = 6ea112d = dd63ac5 = 6910bd7`（md5 一樣）；Duo 原本材質 `a4c6902 = fbad7d5`；手機稿擬真同原本材質 `a4c6902 = fbad7d5`。即係 B-170、B-140、B-143、B-160（感應範圍預設關）、S-840／S-843 全部冇改到輸出。靜音 path 喺比對範圍入面（手機原本材質 1 個、Duo 3 個 `M3 -6l12 12`）。
- **B-162（7898fbe）**：「歌書：上下各 6 行」「上 6 下 3」兩格由 3 個姿勢各一格變做只喺打開・橫；`ALL_VIEWS` index 保留，其他格 id 唔郁。打開・橫 +4 至 +6 行 opacity 0.2 → 0.18（3 處）。
- **B-164（e35b4e2）**：grid 同 7898fbe 一樣（只改互動格）；`panelFresh` 只喺開字母盤（50 ms）同換碟停定嗰一格為 true，關字母盤、揀歌、開弧線歌單照加 `col-float`。冇 `col-float` 時新 DOM 直接喺新位，冇 transition，淨係逐行飄落，同 T-091f 一致。截圖 `b164/split-dial-open-150ms-before-left-after-right.png` 啱。
- **B-158（5e84d1a）**：grid diff 淨係 10 格歌書 + 7 格弧線歌單（連電腦格）：舊 `dimspill` clipPath、左屏 `list-dim` rect、`M-400 0` 暗層冇咗；新暗層 `M-1148.8 -8H1088V1560…`，連唱片夾窿。打開・橫 live：開歌單之後 `elementFromPoint` 左屏下（旋鈕位）、左屏中、摺位右邊都係 `data-act="closelist"`，㩒左屏收到歌單（`data-swap="list"` 1 → 0）。截圖 `b158-*/iphone-duo-views/r-split-10.png`：伸入左屏嘅歌號唔再壓暗（S-897），屏邊嗰條光線冇咗。
- **B-176（d6e703e）**：HomeView 新「MV 電視（靜音）」格有 `M8.4 3.8L12 8.2`；之後嘅格 id 因為 index 推後而變，屬預期。

## 🟢 Suggestion / Observation（backlog，唔 block）

- S-999 `_mockups_/iphone-duo/src/template.html`：B-158 之後有兩句註解過時。L2768 `splitListCover` 嗰行「左屏成塊壓暗」（而家淨係接㩒，壓暗嘅係右屏嗰塊全舞台暗層）；L2997「左屏底色同旋鈕 → 唱機 → 左屏暗層同歌書字 → 三粒細掣」（左屏已經冇暗層，暗層喺唱機嗰層）。下次改 Duo 稿時順手改。
- S-1000 兩份 `template.html` 嘅 `tvSetClassic`：`TV.knobY[i] + TV.dialR + 26` 寫咗 3 次（`26` = icon 離旋鈕距離），B-170 改到呢幾行都冇抽。屬原有問題，唔係今次引入；下次改電視 icon 時抽做 `TV.glyphGap` 之類。

Observation（唔使跟）：

- 打開・橫歌書：app 嘅全舞台暗層由左屏歌書畫（`SplitBooklet` `STAGE_VEIL`），設計稿由右屏唱機畫（`DIM_BY_DECK`）。兩者都喺唱機之上、歌書字之下，畫面一樣；只係結構唔同。
- `DIM_BLEED: 8` 係固定值，app 用 `bleedSpan(fit)` 按 viewport 計；設計稿冇 viewport 延伸，固定值夠用，有註解。
- 主 session 講嘅證據路徑 `b158-after/r-split-10-before-top-after-bottom.png`、`home-view/plate-0.png` 唔存在；實際檔案喺 `b158-{before,after}/iphone-duo-views/`。唔影響結論（reviewer 自己重做咗 render 對比）。
- `TV_GLYPH`、`TV_ICONS` 喺兩三份稿各抄一份：每份稿係獨立 build，冇共用 module，可以接受。

## 其他核對

- **B-140**：Duo 稿而家冇 `1552`、`1546`、`62`（螺絲）數字字面值，只剩註解同說明文字；名同 app `duoPane.ts`、`duoOpenPortrait.ts`、`phone.ts` 一樣。預覽 50／500／1000 ms → `PANEL_FRESH_MS`、`BOOK_OPEN_MS`、`TV_RISE_MS`。
- **B-143**：`startGoingMini` 只改 `goingMini`／`goingFrom`／`growingBack`，唔改 `paused`、`album`、`song`；所以喺佢之前計 `liveIsAway()`、之後計一次 `view`，同舊 `st.away`／`st.paused` 結果一樣。
- **B-160**：`showHit` 關嘅時候重試掣仍然係 `fill="transparent"`（同舊一樣）；粉紅 `#e5007d` 嗰兩個係「顯示淨空」示意，唔係感應範圍，唔使改。手機、HomeView 稿冇 `#e0457b`。
- **B-158 冇殘留**：`DIM_SPILL`、`DIM_HINGE`、`DIM_NO_HOLE`、`deskBookDim`、`DESK_DIM_OPACITY`、`.desk-dim`、`svg.stage.desk .book-dim` 全部冇咗；`list-dim` class 仲有用（`listLayer` 開收動畫，CSS L150／L153）；闔上・直、打開・直 `dimLayer` 輸出不變（`DIM_LEFT`、`DIM_BLEED` undefined → `M0 0…`）。
- **Backlog／Plan**：B-140、B-143、B-160、B-162、B-164、B-170、B-176 整行刪；B-164 ② 已喺 12-14 核對寫明做咗，一齊刪啱。B-158 改寫做淨剩 ②（U-39），①③ 標已關。Plan「Backlog（播放端）」列返而家 backlog 仲有嘅播放端項目，同 `backlog.md` 一致。

## ✅ 做得好嘅地方

- 每個 refactor commit 都講「輸出不變」，而且 render 對比真係一樣。
- B-158 照抄 app `STAGE_LEFT = -rightPaneX` 嘅做法（`DIM_LEFT = -SPLIT.right.x / PANE_SCALE`），刪咗 regex 抽窿嘅 `deskBookDim`，電腦格自然一塊。
- B-162 S-842 用 `splitOnlyView` 隱藏格但保留 index，其他格嘅 fid 唔郁。

## Handoff receipt

```handoff-receipt
  from: code-reviewer
  task: P2-mockup-cleanups
  branch: claude/festive-mayer-53f215
  head: a6415f8
  status: pass
  score: 100
  hard_gates:
    lint: n/a  # _mockups_ 喺 ESLint／Prettier ignore；backlog、Plan prettier --check pass
    typecheck: n/a  # 冇 TS 改動
    tests: pass  # 冇 unit；三份 build.py 重 build 後 git diff 乾淨，Chromium 冇 console error，逐 commit render 對比
    coverage: n/a
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: [S-999, S-1000]
  next_action: invoke_qa
  next_agent: quality-assurance
  context: "設計稿批次，冇 app／Worker 改動（唔使升版本）。Refactor（B-140、B-143、B-160、B-170、S-840／S-843）逐 commit render 對比 pixel-identical。行為改動：B-176 HomeView 靜音格；B-162 lyric floor 0.18 同兩格只喺打開・橫；B-164 開字母盤唔加 col-float；B-158 打開・橫歌單同歌書一塊全舞台暗層，左屏㩒位照收歌單（已用 Chromium 驗）。QA 可以睇 mockup-iphone-duo 互動格（打開・橫開字母盤、開／收弧線歌單、歌書、電腦格）同 home-view 靜音格。S-999（兩句過時註解）、S-1000（tvSetClassic 嘅 +26）入 backlog。"
```
