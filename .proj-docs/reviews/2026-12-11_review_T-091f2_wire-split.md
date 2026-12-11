# Code Review — T-091f part 2 Duo 打開・橫接入 App（split 舞台、split Preload、split 電視、B-151、B-159、B-165 ②）

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/t-091f2-wire-split` @ 0fbaa11；範圍 develop 726f251..HEAD；commit 45c36f9（`test:`）→ 0fbaa11（`feat:`），TDD 次序啱
- Tier：T2（App 接 `useStageMode`、新 `SplitHome`、`SplitTv` / `splitTvFit` / `splitTv` 表、`StageCanvas` 抽出、`PreloadScreen` prop 改名、`Stage` / `useStageFit` 加 `split`）　QA 鏈：player-core（App、`SplitHome`、`StageSvg`、`SplitStageSvg`、`StageCanvas`、`duoSplit`）、player-mv（`SplitTv`、`splitTvFit`、`splitTv`、`tv.css`）、player-startup（`PreloadScreen`）、player-foundation（`Stage`、`useStageFit`）
- Design Origin：`mockup:_mockups_/iphone-duo/src/template.html`（`SPLIT_STAGE.PRELOAD` 第 552–564 行、`FLAG_WAVE` 第 2497 行、`SPLIT_TV` 第 490 行、說明第 243 行；`realistic.js tvSetRealSide` 第 1002 行）。開 PR 時第一行要寫
- 總評：接線乾淨：引擎同狀態全部喺 `useBoot`，轉機只換畫面；手機零改變有證據。1 條 🟡（W-150，開發者自己報嘅電視缺口，要用戶揀）；冇 🔴

## Hard Gates

all pass —— `npm run lint` 0；`npm run typecheck`（`tsc -b`）0；`npx vitest related --run --project @r-gram/player <20 個改動檔> HomeSceneMarkup.test.tsx` 45 檔 623 個測試全綠；`App*.test.tsx`（7 檔）+ `HomeSceneMarkup` + `StageSvg` 59/59；coverage（改動檔，related 測試）lines 100%、branch 85%（`App.tsx` 75%：`landscape` / `waiting` 分支由 AppPwa 覆蓋）；冇新依賴；冇改 Worker；入 `develop` 唔升播放端版本；冇新增介面文字（`zh-Hant.ts` 冇改）

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 20 | 25 | W-150（計劃行 T-091f 寫明「MV 側板電視」，交咗手機電視） |
| 安全性 | 20 | 20 | 冇 I/O |
| 可維護性 | 20 | 20 | `StageCanvas` 去咗兩份重複畫布 |
| 測試覆蓋 | 15 | 15 | 紅燈證據齊（12 個 fail + 2 個檔 import 唔到） |
| 性能 | 10 | 10 | `splitTvFit` useMemo；split 唔鋪全舞台幼紋 |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：✅ pass**（W-150 要用戶揀，見 blockers）

## 手機零改變（L2）

- `git show --stat 0fbaa11`：15 個 production 檔，0 個 `*.test.*` / `*.snap`；`__snapshots__/`、`HomeSceneMarkup.test.tsx`、`phone.ts` 冇改
- scratch（`git archive 45c36f9` = develop production + 新測試）：`HomeSceneMarkup` 7/7 pass、`StageSvg`（連新嘅手機幼紋斷言）pass；新測試 12 個 fail、`SplitTv.test` / `splitTv.test` import 唔到（紅燈啱）。HEAD 再跑 7/7
- `StageSvg` → `StageCanvas heightUnits={fit.heightUnits} grain`：同舊 markup 逐行一樣（`bleedSpan(fit)` 等於 `bleedSpan({ ...fit, heightUnits: fit.heightUnits })`）；快照冇變證實
- `PreloadScreen`：舊 `layout?: StageLayout` 冇任何 caller 傳（grep），預設 `PHONE_LAYOUT.preload` = 舊 `layout.preload`
- `split = false` 時 `useStageFit` 照行 `fitStage`；`HomeStage` 行 `HomeScene`，props 一樣

## 轉機 / focus / inert（L2 + 代碼核對）

- 引擎：`playback`、`mv` 由 `main.tsx` 建立、`useBoot` 喺 App 持有；`HomeStage` 換元件型別只重建畫面。`AppSplit` 測試：播緊轉 876×612 再轉返 393×852，`paused = false`、`plays` 數目不變、snapshot 相等
- `<video>`：`TvScreen` 喺 `useLayoutEffect` 搬入新 host（同一個 commit），HTML 規格「移除後 await stable state 先檢查」→ 唔會被暫停；冇額外 `play()`。冇測試，見 S-868
- 電視開住：`home-layer` inert、focus 入電視（`useTvKeys`）、收埋交返 MV 掣（`useTvFocusReturn` 同手機同一個 hook）——`AppSplit` 測試證明；模糊層 `.tv-frame .tv-veil` 左右伸返成個舞台，上下用 `--stage-bleed-inset`（喺 `stage.css` 宣告處已用舞台 `--u` 計好，框入面改 `--u` 唔受影響）
- 兩屏 Tab：左屏（MV 掣）同右屏（開啟歌單）都到得；split Preload 重試掣 Tab 得到、Enter 重試

## 設計稿核對

- Preload：`viewBox 0 0 1080 755`、`preload-bottom translate(0 0)`、訊息 y 522、重試 hit 64（B-159 用戶揀 A：556–620 < App 名頂 635，hit > 外框 56）；截圖 `duo-876x612-preload-failed-focus.png` 虛線圈喺外框外面
- B-165 ②：tagline 底 ≈ 445（logo 320 @ 255 + gap）+ 11 = 456 < 訊息字頂 500
- B-151：設計稿 `wrap()` 成個舞台冇幼紋；split 只鋪底色，手機照鋪（兩邊都有測試）
- 電視：`SPLIT_TV_SCALE = 755 / 1332`、框置中、天線頂貼框頂、腳企框底、起點喺框外；44pt 換算返舞台單位（`clearance.viewportPt = 876 × scale`）有測試。`splitTvFit` / `SplitTv` 冇 magic number（`CSS_PRECISION` 有名，見 S-870）

## 🟡 Warning

**W-150**（開發者報，保留 ID）`components/tv/SplitTv.tsx`、`stage/layouts/splitTv.ts`：打開・橫電視用手機電視縮到舞台高度，唔係設計稿嘅側板電視
- L1：計劃 T-091f 行標題「MV 側板電視、Preload、接入 App」；設計稿第 243 行「MV 用打開・直嗰部側板電視佔滿兩屏（`SPLIT_TV`，1080 × 755）」、`realistic.js tvSetRealSide`
- L2：`duo-876x612-tv.png`：手機電視（控件喺機身底、屏幕 4:3 細過設計稿），左右留大片模糊位
- L3：行為、感應範圍、focus、Esc、薄紗全部同手機一致，功能冇缺；差異係外觀同屏幕大細
- 方案 A（推薦）：接受過渡版，開 T-091g「打開・橫側板電視擬真零件」（新 `TvShell` 變體、控件直板、屏幕用盡高度，約 1 人日），計劃行 T-091f 改寫範圍。好處：Duo 接入（T-095 依賴）唔使等；壞處：QA 比對設計稿會見到差異，要喺 frozen plan 標明
- 方案 B：而家喺呢條 branch 做側板電視。好處：一次對齊設計稿；壞處：PR 大一倍，新擬真零件要再過一輪 review / QA
- 方案 C：打開・橫唔畀開電視（MV 掣停用）直到 T-091g。唔推薦：功能倒退
- 要用戶揀；揀 A 就喺 backlog / 計劃記低 T-091g，呢個 PR 可以照入 `develop`

## 開發者筆記評估

- **S-865** 電腦闊屏摺位見到一條淺色帶：設計稿 `wrap()` 一樣（摺位見到舞台底色，兩屏有 PaneBackdrop 幼紋）；真 Duo 摺位係實體，睇唔到。推薦：呢度接受，留畀 T-095（電腦、平板）決定摺位要唔要填同屏一樣嘅底色
- **S-866** 轉機時電視重新升起：`HomeStage` 換元件型別令 `Tv` 重新 mount，`useTvRise` 由 `veil` 開始。純外觀、冇重播放；推薦接受入 backlog（可以喺 mount 時 `tv.phase === 'open'` 且係轉機就直接 `risen`）
- **S-867** tagline 飄動幅度：測試用設計稿 `FLAG_WAVE.amplitude` 11；播放端係 WebGL 布料（`flagMesh` `cloth.amp`），唔係同一個量。淨空有 44 單位，夠穩；接受，見 S-871

## 🟢 Suggestion / Observation

- S-868 `AppSplit.test.tsx`：MV 播緊時轉機冇測試（`tv.video` 仍然喺新 `tv-screen` 入面、`mv` controller 冇多叫 `play`），補一個同 audio 一樣嘅測試
- S-869 `App.tsx HomeStage`：轉機時有 focus 嘅元件被拆走，focus 跌去 `body`（電視開住例外，`useTvKeys` 會搶返）；鍵盤用戶喺電腦拉闊視窗先會遇到，QA 睇，唔 block
- S-870 `SplitTv.tsx` 自己定 `CSS_PRECISION` / `px()`，`Stage.tsx` 有同一個常數；可以喺 `stage/` export 一個 `cssPx` 共用
- S-871 `duoSplit.test.ts`：`LOGO_PNG { 640, 525 }` 同 `FLAG_WAVE_AMPLITUDE` 喺測試寫死；`phone.ts` 已經有 `LOGO_PNG_WIDTH` 同高闊比，可以 export 嚟用
- S-872 `useStageMode`（`innerWidth/innerHeight`）同 `useStageFit`（`viewportKey`，主畫面 app 用全螢幕高）來源唔同；T-091a 已有，暫時冇見到兩者判斷唔一致嘅情況，T-095 平板真機留意

## ✅ 做得好嘅地方

- 引擎留喺 `useBoot`，轉機測試直接驗 `plays` 數目同 controller snapshot
- `splitTvFit` 用同 `PaneFrame` 一樣嘅「框入面用手機座標」做法，`Tv` 一行都唔使改
- `StageCanvas` 抽出之後兩個畫布都有斷言守住幼紋差異（B-151）

## 修訂代碼

W-150 視乎用戶揀；揀 A 唔使改 code。

## Handoff receipt

```handoff-receipt
protocol: 1
status: pass
score: 95/100
stage: T2
ledger: n/a
hard_gates:
  lint: pass
  type_check: pass
  tests: pass
  coverage: "100% lines / 85% branch (changed files)"
next_action: invoke_qa
next_agent: quality-assurance
branch: "feature/t-091f2-wire-split"
context: "T-091f part 2: split stage wired via useStageMode/HomeStage, engines stay in useBoot (resize test: no pause, no extra play); phone zero change (HomeSceneMarkup 7/7 at 45c36f9 archive and HEAD, snapshot untouched, feat has no tests, StageCanvas markup identical); split Preload hit 64 (B-159 A), B-165 ② clearance; B-151 no full-stage grain on split. W-150 interim phone TV (plan row says side TV) needs user choice A/B/C, recommend A + T-091g. S-865..S-867 assessed; S-868..S-872 backlog/QA. PR first line: Design Origin: mockup:_mockups_/iphone-duo/src/template.html"
blockers:
  - "W-150: user must choose A (accept interim + T-091g side TV), B (build side TV now) or C before merge to develop"
```
