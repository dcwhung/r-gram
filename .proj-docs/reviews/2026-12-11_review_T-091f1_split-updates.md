# Code Review — T-091f part 1 Duo 打開・橫設計稿決定抄入播放端（W-130、W-131、B-148、B-154）

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/t-091f1-split-updates` @ 7bb2842；範圍 develop b2e1276..HEAD；commit 154963e（`test:`）→ 7bb2842（`feat:`），TDD 次序啱
- Tier：T2（版面表數值、`bookletTypes` 加 optional 欄位、`rollPose` 加 `rollLayoutFor`、新元件 `held-tracks/GridColumn`、motion token；SplitScene 仍未接入 App）　QA 鏈：player-booklet（`booklet/*`、`lyrics/rollPose`、`bookletTypes`、`splitBookClearance`）、player-holding（`held-tracks/*`、`SplitTrackGrid`）、player-foundation（`config/motion`、`tokens.css`）、player-core（`duoSplit` 表）
- Design Origin：`mockup:_mockups_/iphone-duo/src/template.html`（PR #29：`SPLIT_BOOK_ARC` / `SPLIT_BOOK` 第 528–539 行、`SPLIT_STAGE.PRELOAD` 第 552–564 行、`MOTION.gridFloatMs` / `gridColumnStaggerMs` 第 629–630 行、`.col-float` 第 86 行、`colFloatIn` 第 180 行、`gridFloat()` / `trackGrid()` 第 1559–1585 行、`LYRIC_FADE` / `lyricOpacity()` 第 2020–2021 行、`booklet()` rows 第 2186–2188 行）
- 總評：數值同設計稿逐項對得上；easing、起點偏移、時長、stagger、reduced-motion 都啱；手機零改變有證據。冇 🔴 / 🟡，5 條 🟢

## Hard Gates

all pass —— `npm run lint`（eslint + prettier）0；`npm run typecheck`（`tsc -b`）0；`npx vitest related --run --project @r-gram/player <21 個改動檔> HomeSceneMarkup.test.tsx` 155 檔 2099 個測試全綠（冇跑 full suite / e2e）；coverage（改動檔，related 測試）：lines 100%、branch ≥ 85%（`TrackGrid.tsx` 85.7、`rollDom.ts` 88.9）；冇新依賴；冇改 Worker（唔使升 `apps/api`）；入 `develop` 唔升播放端版本

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | 冇 I/O |
| 可維護性 | 20 | 20 | optional 欄位，預設 = 舊行為 |
| 測試覆蓋 | 15 | 15 | 紅燈證據齊（30 個 fail） |
| 性能 | 10 | 10 | `rollLayoutFor` useMemo；手機返同一個物件 |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | 🟢 唔扣分 |

**結果：✅ pass**

## 手機零改變（L2 驗證）

- `git show --stat 7bb2842`：11 個 production 檔，0 個 `*.test.*` / `*.snap`；`phone.ts`、`duoPane.ts`、`__snapshots__/`、`HomeSceneMarkup.test.tsx` 冇改
- scratch（`git archive 154963e`，即 develop production code + 新測試）：`HomeSceneMarkup.test.tsx` 7/7 pass；新測試 30 個 fail（紅燈啱，10 個檔）；HEAD 再跑 7/7 pass
- `PHONE_LAYOUT` / `DUO_PANE` 冇 `roll.rows`、冇 `fade.farAbove`（`duoSplit.test` 有斷言）；`rollLayoutFor(phone, true|false)` `toBe(phone)`（同一個物件，`Booklet` useMemo 唔會換 layout）；`rollAlpha` 冇 `farAbove` → floor = `min`，`rollLook(4, phone, true)` 等於 `rollLook(4, phone)`；`rollRowPoint` 冇 `rows` → 上下各 `visibleSteps`，同舊 `Math.abs(offset) > visibleSteps` 一樣
- `TrackGrid` / `GridColumn` 只畀 `SplitTrackGrid` 用（手機用 `HeldTracks`）

## 設計稿核對

- W-131：credits (74, 446)、D203 +48 → 494；`BOOK_ARC.centreY` 989；`plain.top` 690 —— 一樣。淨空測試補咗 D201（`track.y + note.pitch` < 第一行曲詞編監字頂）、D203（原本嗰隻碟行 < 移低咗嘅第一行；直身欄頂 > 移低咗嘅最後一行 638；弧線 −3 > 638，而 −4 < 638 證明要封頂）
- W-130：`rows { above 4, below 3 }`、`farAbove 0.1`。`lyricOpacity(k)` 照抄做 oracle，k = −4…3 全部 `toBeCloseTo`；整合測試 `BookletSplitRows` 證明 DOM 見到 8 行（1–8）、−4 嗰行 `fill-opacity 0.1`、D203 見到 7 行（2–8）
- B-154：`.grid-col-float` 用 `held-row-in`（`translate(var(--enter-dx), var(--enter-dy))` = 170, −62 = `colFloatIn`）、`var(--motion-scene-grid-float)` 460ms、`cubic-bezier(0.22, 0.75, 0.25, 1)`（同設計稿第 86 行逐字一樣）、`--col-delay` = col × 460；只喺 `prefers-reduced-motion: no-preference` 入面（reduce = 即跳）；`backwards` 代替設計稿 `both`（U-37，delay 期間第 2、3 欄一樣隱身，完咗唔留效果）。設計稿外層 translateY + 內層飄；app 行直接畫喺新位、成欄由偏移飄返 0 —— 視覺一樣。冇歌嘅灰字都飄（設計稿 `gridFloat(gridTop, <text>)`）
- 轉碟：`useSettledColumn` 140ms（`columnSettleMs` = `PANEL_FLOAT.settle`），即收、停定先逐行飄；B-163 冇抄（同一隻碟再郁唔重開，`toBe(shown)` 測試）
- B-148：logo 320 @ 255；failure message (540, 522, 22, 2)、retry (540, 588, 22, 4, 176 × 56, stroke 2, hit 56) —— 一樣；淨空：616 < 635（App 名頂）、522 < 560、hit 56 ≥ 44pt（876 px）

## 開發者決定評估

1. 播緊時開字母盤用逐行飄、唔逐欄飄 —— **推薦接受**。B-164 ① 明寫「T-091 實作時揀一種」；`useColumnEntrance` 令打開字母盤 = 新一次出現（重新 mount，`useGridFloat` 由 0 起），同手機「打開字母盤 = 逐行飄落」一致，唔使特別分支。見 S-862
2. 明寫 `aboveLowered: 3` —— **接受**。設計稿 `Math.min(LYRIC_ROWS.above, standard.above)` 得 3 只因示範 `LYRIC_NOW = 3`；表值明寫唔靠示範資料，淨空測試 `rowBox(-4).top < last(true)` 守住點解要封頂
3. 按句淡、唔按行淡 —— **接受**。同手機 T-133 一樣（一句全部列同一個 look）；設計稿每句一行，冇分別。`above = index < q` 同 distance 用同一個 q
4. 重試 hit 56 = 掣高 —— 照抄設計稿可以，但 B-159 仍然開住，見 S-861

## 🟢 Suggestion / Observation

- S-860 `lyrics/rollPose.ts rollRowPoint`（W-130 邊界）：連續捲動時，+3（同 D203 嘅 −3）以外即 `hidden`，但嗰格光暗仲係 0.3（`max(0.18, 0.7 − 2 × 0.2)`），所以新一句由下面入嚟會由 0 突然變 0.3；設計稿係靜態示範，冇寫邊界點處理（L3，冇 L1）。手機 ±6 都係硬切（0.18）。QA 真機睇；礙眼就喺最後一格加淡到 0 嘅斜坡（要用戶揀）
- S-861 `stage/layouts/duoSplit.ts SPLIT_PRELOAD.failure.retry.hit` 56：B-159（感應範圍同外框重疊，`:focus-visible` 虛線疊喺同色外框上）期限「T-091f 之前」，Preload 未接入所以暫時睇唔到；**接入 Preload（T-091f 下一部分）之前要用戶揀** hit 64 定另定 focus 樣式
- S-862 B-164 ①：決定 1 喺 backlog B-164 記低「揀逐行飄（打開字母盤 = 重新出現）」，順手改設計稿（播緊時開字母盤唔加 `col-float`），免得 QA 比對時當差異
- S-863 `duoSplit.test` B-148 淨空只驗訊息同重試掣、App 名；訊息基線 522 同「來自香港的樂隊」底（約 445 ± 11 飄動）冇測試。可以加 `message.y − message.size > logo 組底 + 飄動`，設計稿已經量過，唔急
- S-864 `held-tracks/GridColumn.tsx`：`key={floats}` 放喺元件自己 return 嘅根元素，靠 React 單子元素 key 比對重新 mount（啱，測試 `should float again from the start` 證明）；寫法少見，註解已講，接受

## ✅ 做得好嘅地方

- 設計稿 `lyricOpacity` 照抄做 oracle，逐格比對，唔係抄數字
- 所有新欄位 optional，手機走返原本嗰條路（同一個物件），快照前後 7/7
- 轉碟同 B-163 嘅行為用測試寫低（之前冇）

## 修訂代碼

冇 🔴 / 🟡，唔使改。

## Handoff receipt

```handoff-receipt
protocol: 1
status: pass
score: 100/100
stage: T2
ledger: n/a
hard_gates:
  lint: pass
  type_check: pass
  tests: pass
  coverage: pass
  no_critical: pass
  security_scan: n/a
next_action: proceed_to_qa
next_agent: quality-assurance
branch: "feature/t-091f1-split-updates"
context: "T-091f part 1: W-131 (credits 446, arc centre 989, plain top 690, D201/D203 clearance), W-130 (rows 4/3, aboveLowered 3, farAbove 0.1 via rollLayoutFor), B-154 (GridColumn float, 460/460 tokens, easing cubic-bezier(0.22,0.75,0.25,1) = mockup, reduced-motion instant), disc turn settle 140 (B-163 not copied), B-148 SPLIT_PRELOAD all match mockup. Phone zero change proven: HomeSceneMarkup 7/7 at 154963e (git archive) and HEAD, snapshot untouched, feat commit has no tests, rollLayoutFor returns same object for phone, phone tables have no rows/farAbove. 30 red tests at 154963e. Decisions: (1) row float on dial open accepted (B-164 ①), (2) explicit aboveLowered accepted, (3) fade by sentence accepted, (4) hit 56 OK but B-159 must be decided before Preload is wired (S-861). S-860..S-864 backlog/QA."
```
