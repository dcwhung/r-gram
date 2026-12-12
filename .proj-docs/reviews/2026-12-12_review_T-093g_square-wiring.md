# Review — 2026-12-12 — T-093g HomeView 接入 App、Preload、全格截圖

- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-093g-square-wiring` commit `1410b30`（`test:`）+ `d638323`（`feat:`），base `4978ec1`（origin/develop）；13 檔，+452 / −60
- Tier：T2（播放端 App 接線 + 舞台判斷）
- 依據（L1）：Implementation Plan T-093g 行（連交接 S-963、S-964、S-966）；Functional Spec CR-031 D222、D223、D230；Technical Spec「CR-031 對技術設計的影響」；設計稿 `_mockups_/home-view/src/template.html`（`HV_PRELOAD`）
- 總評：改動細、針對性強。`needsPortrait` 同 `stageMode` 而家用同一個 `SQUARE_RANGE` 判斷，唔會出現「`square` 但又蓋住」嘅組合，所以 T-093a 嘅 `shownStage` 對應可以安全拎走。HomeView 同手機、闔上・直共用同一個 `HomeScene` element（只換 `layout` 同 `TvLayer`），轉模式時狀態保留。冇 🔴 / 🟡。

## Hard Gates

all pass：`npm run lint` exit 0（連 Prettier）；`npm run typecheck` exit 0；相關 unit（`apps/player` 嘅 `src/app`（連 `startup`）、`src/stage`、`src/pwa`、`src/components/{flag,rotate-notice,tv}`）169 檔 2462 passed / 6 skipped，exit 0；覆蓋率：改咗嘅邏輯（`needsPortrait`、`sceneLayout`／`preloadLayout`、`useFocusedStageMode`、`HomeStage` 揀 `TvLayer`、`SQUARE.preload.failure`）每條分支都有直接測試；冇新依賴。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | `needsPortrait` 同 `stageMode` 一致；轉模式保留播放、MV、歌書、歌單同 focus |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | 拎走 T-093a 臨時對應同 `usePhoneLandscape` 依賴；`PORTRAIT_LAYOUTS` 加一行就接到 |
| 測試覆蓋 | 15 | 15 | `AppSquare.test` 包 3 個尺寸 × 觸控／滑鼠、Preload、失敗、轉模式來回 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | `FAILURE_MESSAGE_ABOVE_BAR` 有名常數；冇新介面文字 |
| **總分** | **100** | **100** | |

**結果：pass**

## 核對

- **TDD**：喺 `1410b30` 開獨立 worktree 跑 8 份改動／新增測試：25 個個案 fail（`AppSquare` 14、`sceneLayout` 2、`deviceClass`／`usePhoneLandscape`／`useModeFocus` 7、`square` 失敗位 2），`AppWarmup`、`AppPwa` 新個案都 fail；`d638323` 冇改測試檔。
- **`shownStage` 拎走冇回歸**：舊對應只為「範圍入面仲會出『請打直』」而設；而家 `needsPortrait` 先排除 `SQUARE_RANGE`，`usePhoneLandscape` 同 `useStageMode` 都讀 `currentViewport()`，`mode === 'square'` 時 `covered` 一定係 false。舊 W-174 個案（544 × 544 →「請打直」544 × 530 → 返嚟）嘅前提已經唔存在（544 × 530 而家係 `square`），換成「拉入範圍再拉出」重建場景嘅最壞情況個案；真 App 嘅 focus 由 `AppSquare`「square ⇄ split 同一粒掣」個案覆蓋。範圍外嘅「請打直」（W-160）個案照舊喺 `useModeFocus.test` 過。
- **轉模式狀態**：`HomeStage` 對 `portrait`／`closed`／`square` 回傳同一個 `HomeScene` 類型，React 唔重建；只有開住嘅電視因為 `Tv` → `SquareTv` 換類型而重新 mount，`<video>` 屬 `videoEngine`、mount 時搬入，播放唔斷（`AppSquare`「MV playing and TV up through the round trip」）；`useTvRisen` 跟「模式有冇變」，唔使改。
- **Preload**：`preloadLayout('square')` = `SQUARE.preload`；`Stage`（`fitPaneStage(SQUARE_DESIGN_HEIGHT)`）同 `flagSceneFor`（W-171）喺 develop 已經有，今次只係經 `sceneLayout` 接通。失敗狀態：重試掣中心 830（= 進度線）、提示 750；`square.test` 驗重試框唔掂「R Gram」、提示喺副題同重試框中間、感應 124 單位 × 544/1080 ≈ 62 CSS px ≥ 44。截圖 `preload-failed` 睇落三行分得開。設計稿冇畫失敗狀態，按 D230 跟建議、用戶睇截圖。
- **介面文字**：冇新字串（「未能載入唱片資料」「重試」沿用語言檔）。
- **版本**：日常入 `develop`，播放端唔使升；冇掂 Worker。
- **手機零改變**：`HomeSceneMarkup` 快照、`AppClosed`、`AppOpenPortrait`、`AppSplit`、`AppPwa` 冇改都過（截圖逐 pixel 一樣係開發者自報，冇重做）。

## 🟢 / Observation

- S-988 截圖格同設計稿嘅差異（開發者自報，全部屬 T-093c／T-093d／T-093f 已 review 嘅程式，今次冇改）：弧線歌名 36 字級顯示 7 字 + 「…」（S-966 交接寫「截 8 字」）；冇時間標記嘅直身歌詞一欄約 11 字斷行；電視畫面冇疊「MV」角標同歌名（設計稿嘅示意，手機同樣冇畫）。按 D230 交用戶睇截圖決定，要改就開新任務，唔 block T-093g。
- S-989 `square.test.ts` 失敗位個案自己寫 `525 / 640`（logo-full.png 高闊）；`phone.ts` 已經有 `LOGO_PNG_WIDTH` 同高闊比，可以 export 一個共用常數畀測試讀（S-963 抽設計稿數字測試檔時一齊做）。
- Observation：MV 開住時轉模式，focus 落電視組第一粒掣（同手機 ⇄ 打開・橫一樣，`useModeFocus` 用 `aria-label` 搵唔到原本掣就揀第一粒 Tab 位），屬既有行為。
- Observation：Preload logo 傾斜同漂移同手機一樣（設計稿靜止），開發者自報。

## 做得好嘅地方

- 判斷收窄到一個源頭（`SQUARE_RANGE` 喺 `needsPortrait` 同 `stageMode` 都排第一），刪咗暫時對應而唔係再疊一層。
- 失敗位調整有幾何測試（重試框、App 名、副題、44 CSS px），唔係淨改數字。
- 轉模式來回測試包埋播放、MV、歌書、歌單同 focus 五樣狀態。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093g HomeView Preload + wire square into App (1410b30 test + d638323 feat)
  status: pass
  score: 100
  hard_gates: { lint: pass, type: pass, tests: pass, coverage: pass, no_critical: pass, security: n/a }
  blocking: []
  non_blocking: [S-988, S-989]
  next_action: proceed（main agent commit review 檔，行 QA S1：player-core、player-startup、player-foundation、player-pwa、player-mv）
  context: "needsPortrait 排除 SQUARE_RANGE，同 stageMode 一致，shownStage 拎走冇回歸；HomeScene 同一 element 轉模式保留狀態；Preload 失敗位（重試 830、提示 750）有幾何測試，設計稿冇畫，D230 交用戶睇截圖；S-988 列截圖差異（屬之前任務嘅程式）"
```
