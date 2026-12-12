# Code Review — T-166a（CR-030 D20／D220；開放問題 v1.37 ②）Duo 直度判斷同縮放

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/t-166a-duo-portrait-detect` @ `7d01d04`；範圍：`git diff b83c875..HEAD`（`9557445` test、`f461357` feat、`7d01d04` docs；`b83c875` = `origin/develop` merge-base）
- Tier：T2（播放端：舞台模式判斷、縮放純函數；未接入 App；Design Origin = `mockup:_mockups_/iphone-duo/src/template.html` 闔上・直、打開・直，`DUO_PX`）
- 總評：改動完全跟 Plan v1.37 T-166a 行同開放問題 v1.37 ②（用戶 2026-12-11）。三個範圍都寫成有名常數，並註明來源同「未喺真機驗證（R-11、U-39）」；`fitPaneStage` 以設計高度做參數，`fitStage` 改為轉交佢（W-170，數值不變，有等值測試）；`useStageFit` 改收 `StageMode`（`Record<StageMode, …>`，日後加模式時 typecheck 會提醒）；App 冇接入，新模式經 `shownStage` 當 `portrait` 畫。TDD 次序啱：`9557445` 淨係改測試檔，`f461357` 冇測試檔。手機 `__snapshots__/` 同 `origin/develop` 一樣（`git diff origin/develop..HEAD -- apps/player/src/app/__snapshots__/` 冇輸出）。冇 🔴／🟡。

## Hard Gates

all pass —— `npm run lint`（eslint + prettier）exit 0；`npm run typecheck`（`tsc -b`）exit 0；`npx vitest related --run --project @r-gram/player`（6 個改動檔）：153 files／1987 tests passed（包括 `AppSplit`、`AppPwa`、`HomeSceneMarkup`）。覆蓋率：逐個分支核對，全部有測試行到，包括 `portraitMode` 三個出口、範圍例外入面同外面、`fitPaneStage` 嘅比設計高、比設計闊、用唔到嘅 viewport、`FIT_FOR` 五個模式，同埋 `shownStage` 嘅摺疊同唔摺疊。冇新依賴。版本：入 `develop`，播放端唔使升；冇改 Worker。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-901、S-902 唔扣分 |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）

## 核對過嘅位

- **數值對設計稿**：`template.html` 第 375 行 `DUO_PX = { closed: [426, 612], openPortrait: [612, 876], split: [876, 612] }`；第 392 行 `DUO_CLOSED.H` 1552（= `duoPane.ts` `DUO_PANE_HEIGHT`）；第 415–417 行 `DUO_OPEN_PORTRAIT.H` 1546（= 新 `duoOpenPortrait.ts`）。三個範圍都包住設計稿尺寸，數字同 Plan 一樣（420–470 × 590–690、600–640 × 860–900、860–900 × 600–640）。
- **兩個改咗嘅舊測試係合理嘅**：Plan 寫明 426 × 612 =`closed`，所以 `deviceClass.test` 刪走「闔上 Duo 用 portrait」嗰個 case，係跟規格改，覆蓋冇少：新 `closed` 測試有 426 × 612，`useFocusedStageMode` 新測試鎖住「闔上 Duo 喺 App 照用直度舞台」，即係舊 case 喺 App 層面嘅意思仍然有測試。`useStageMode.test` 第一個 case 測試嘅係轉 portrait → split → rotate，起點改做 393 × 852 冇改到測試意圖；闔上 → 打開另外加咗新 case。
- **手機零改變**：範圍外直度仍然係 `portrait`。闔上範圍入面嘅 viewport 由 `useFocusedStageMode` 摺返做 `portrait`，focus 唔會當轉舞台；`Stage` 傳 `'portrait'`／`'split'`，用嘅縮放同以前一樣。`fitStage(w, h, insets)` 同 `fitPaneStage(w, h, 1920, insets)` 喺手機、闊畫面、0 × 0 都相等（有測試）。
- **範圍例外**：只喺 `isNarrowLandscape` 豁免，`isPhoneLandscape`（短邊 ≤ 500）唔受影響（範圍高 ≥ 600）。876 × 613、890 × 626 去 `fitSplitStage`：`Math.min` 按闊度縮放，上下置中，再用 bleed 填滿（890 × 626 上下各約 2.5 px），冇露底。`usePhoneLandscape` 同 `stageMode` 用同一個 `needsPortrait`，「請打直」同 split 唔會出現矛盾。
- **規則**：函數 ≤ 30 行（`fitPaneStage` 約 19 行）；冇 magic number（範圍同高度都係有名常數）；冇介面文字；`packages/catalog` 冇改。

## 🟢 Suggestion／Observation

- S-901 `stage/fitStage.ts:39` —— `designFit` 註解只寫「用唔到嘅 viewport」，但比設計闊嗰條路都用佢做底（`{ ...designFit(h), unit, offsetX, ...bleed }`）。另外 `fitSplitStage.ts` 嘅 `SPLIT_DESIGN_FIT` 同佢一樣，可以 export `designFit` 再用 `designFit(SPLIT_DESIGN_HEIGHT)`，減少重複。測試檔叫 `fitPaneStage.test.ts`，但測試嘅函數喺 `fitStage.ts`；呢個名可以接受，T-166c 改 `Stage` 時一齊整理就得。
- S-902 `app/useModeFocus.ts:101` —— `shownStage` 係過渡用嘅摺疊。T-166c 只接入 `closed`，到時要改做只摺 `openPortrait`，T-167g 先拎走；如果 T-166c 成個拎走，打開・直就會喺未有版面時觸發轉舞台 focus。建議喺 T-166c 行「`useModeFocus` … 改為模式有冇變」後面加一句，寫明呢個次序。
- S-903（Observation，L3，補充 S-900）—— 範圍唔分輸入類型，受影響嘅唔止滑鼠電腦視窗：iPad Stage Manager 視窗可以任意拉大細，又係觸控（`pointer: coarse`），都可能跌入三個範圍。即係話，就算 S-900 揀「範圍只畀觸控用」，都擋唔到呢種情況。用戶決定 S-900 時一併考慮；U-39 真機量度之後收窄範圍可以減少誤判。開發者提出嘅 S-900 同意唔 block。

## ✅ 做得好嘅地方

- 範圍邊界兩頭都計，「啱啱喺範圍外」嘅 case（419、691、641、859、641、859）逐邊都有測試，例外 case 仲順手驗證比例真係低過門檻。
- `FIT_FOR: Record<StageMode, FitFor>` 取代 boolean，T-166c／T-167g 接入時唔使再改簽名。
- 文件同步：Plan T-166a 狀態，同埋 B-144 剩低嘅工作（U-39）寫得清楚。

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
next_action: invoke_qa
next_agent: quality-assurance
branch: "feature/t-166a-duo-portrait-detect"
blockers: none
context: "T-166a pass. 冇 🔴／🟡。S-901–S-903 只係建議，入 backlog；S-900（範圍唔分輸入類型）開發者已經提出，等用戶答，唔 block。QA 鏈：player-pwa（deviceClass、範圍例外，連「請打直」回歸）、player-foundation（fitStage／fitPaneStage、useStageFit、useStageMode、layouts/duoOpenPortrait、Stage）、player-core（useModeFocus）。"
```
