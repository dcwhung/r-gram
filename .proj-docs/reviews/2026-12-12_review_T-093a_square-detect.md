# Code Review — T-093a HomeView 判斷同縮放（`square`）

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-093a-square-detect`（HEAD 892c955），base `origin/docs/t-093-homeview-split`（5d4e486；`develop` 暫時唔喺 remote）
- Commit：24e3559 `test:` → 892c955 `feat:`
- Tier：T2（舞台判斷 + 縮放；未接入 App）
- 總評：✅ pass（95）— 1 條 🟡（W-174，建議入 `develop` 前修）；3 條 🟢

## Hard Gates

all pass — `npm run lint` ✅（連 Prettier）、`npm run typecheck` ✅；`vitest related`（`deviceClass`、`useStageFit`、`useModeFocus`）17 檔 219 測試 ✅，另跑 `AppPwa`、`AppSplit`、`HomeSceneMarkup`、`usePhoneLandscape` 4 檔 34 測試 ✅（手機快照冇改）；coverage：新分支（`SQUARE_RANGE` 判斷、`FIT_FOR.square`、`shownStage`）全部有測試行到；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                                                 |
| -------- | ------ | ------- | -------------------------------------------------------------------- |
| 正確性   | 20     | 25      | W-174：544 × 530 一類「請打直」嘅 focus 交返（W-160）唔再發生           |
| 安全性   | 20     | 20      | 純畫面判斷                                                           |
| 可維護性 | 20     | 20      | 常數有名、註明來源同未經真機驗證；🟢 只係擺位                          |
| 測試覆蓋 | 15     | 15      | 紅燈 worktree 實測；範圍邊界、Duo、手機、電腦個案齊                    |
| 性能     | 10     | 10      | —                                                                    |
| 代碼風格 | 10     | 10      | 長度合規                                                             |
| **總分** | **95** | **100** |                                                                      |

**結果：✅ pass**

## 核對結果

- **TDD**：worktree 跑 24e3559：9 個紅，全部係行為未有（`'rotate'`／`'portrait'` ≠ `'square'`、`FIT_FOR[mode] is not a function`、`useFocusedStageMode` 544 × 530 = `'rotate'`；`SQUARE_RANGE` undefined 係未 export）。`feat:` commit 冇改測試檔。
- **判斷**：`stageMode()` 第一步 `inRange(viewport, SQUARE_RANGE)`，排喺 `needsPortrait` 之前，唔睇 `coarsePointer`（D223）；範圍 520–568 × 520–568 同 Technical Spec 一致。範圍同 Duo 三個範圍冇重疊；Duo 三姿勢、844 × 390 觸控 `rotate`、1280 × 1024 `rotate`、1280 × 800 `split` 照舊。
- **刪咗兩行舊測試**（544 × 544 = `portrait`）：同 CR-031 新規則（= `square`）直接矛盾，要刪，合理。
- **`needsPortrait`**：冇改（T-093g 先排除範圍），測試鎖住 544 × 530 = `true`。
- **縮放**：`FIT_FOR.square` = `fitPaneStage(..., 1080)`；App 未用到（見下）。
- **`useModeFocus` 加 `shownStage`**：需要 —— 冇佢 App 會收 `'square'`，`Stage` 用 1080 × 1080 縮放畫手機版面，手機零改變就破咗。但映射做 `'portrait'` 唔完全等於舊行為（W-174）。
- **QA 鏈**：`useModeFocus.ts` 屬 player-core（ledger L1169），Plan 行只寫 player-pwa、player-foundation（S-954）。
- **版本**：日常入 `develop`，播放端唔使升；冇 Worker 改動。

## 🟡 Warning

### W-174 `app/useModeFocus.ts` `shownStage`：範圍入面打橫（例如 544 × 530）唔再係 `rotate`，「請打直」拎走後 focus 唔交返

- **L1**：Technical Spec「CR-031 對技術設計的影響」→ 先後：「T-093a 至 T-093f 期間 … App 照手機畫、`RotateNotice` 照舊，任何裝置見到嘅畫面唔變」；Plan T-093a「手機零改變」；W-160 / WCAG 2.4.3（直度 →「請打直」→ 直度 focus 交返同一粒掣）。
- **L2**：臨時測試（`useFocusedStageMode` + `usePhoneLandscape` 做 `inert`，觸控，544 × 544 → 544 × 530 → 544 × 544，focus 喺掣）：base 5d4e486 ✅ focus 返掣；HEAD ❌ focus 留喺 body（兩邊 mode 都係 `portrait`，`useModeFocus` 唔郁）。臨時檔已刪。
- **L3**：舊 `stageMode` 喺範圍入面 = `needsPortrait ? 'rotate' : 'portrait'`（範圍同 Duo、`OPEN_LANDSCAPE_RANGE` 冇重疊；範圍入面打橫比例必定 < `OPEN_LANDSCAPE_MIN_RATIO`）。`shownStage` 一律 `portrait`，令 520–568 闊、高略細過闊嘅視窗（電腦視窗、HomeView 有工具列）`portrait ⇄ rotate` 嘅轉換消失；`useTvRisen` 同樣唔再當轉舞台（同一場景，影響細）。`useModeFocus.test` 新加嘅 544 × 530 = `portrait` 個案正正鎖住呢個改變。只影響 `develop`（T-169 先發佈），但違反「T-093a–f 唔改任何裝置行為」。
- **方案 A（推薦）**：`shownStage(mode, covered)`，`square` → `covered ? 'rotate' : 'portrait'`；`useFocusedStageMode` 用 `usePhoneLandscape()` 做 `covered`。完全等於舊行為；T-093g 接入時連 `shownStage` 一齊拎走。
- **方案 B**：`useStageMode` 保持舊值，另加 `useSquareMode()` 俾之後嘅任務用。改動大，同 Spec「`stageMode` 已回 `square`」唔一致。
- 測試：544 × 530 期望改 `'rotate'`；加「544 × 544 → 544 × 530 → 544 × 544 focus 交返同一粒掣」。

修訂代碼（方案 A）：

```ts
/** App 畫得出嘅舞台：`square` 未接入 App（T-093g），照舊行為：「請打直」蓋住 = rotate，否則直度 */
const shownStage = (mode: StageMode, covered: boolean): StageMode =>
    mode === 'square' ? (covered ? 'rotate' : 'portrait') : mode; // W-174：保留 W-160 嘅 focus 交返

export const useFocusedStageMode = (): StageMode => {
    const mode = shownStage(useStageMode(), usePhoneLandscape());
    useModeFocus(mode);
    return mode;
};
```

## 🟢 Suggestion / Observation（backlog，唔 block）

- S-953 `stage/useStageFit.ts`：`SQUARE_DESIGN_HEIGHT` 係版面數字，Duo 嘅高度喺 `layouts/duoPane`、`layouts/duoOpenPortrait`；T-093b 開 `layouts/square.ts` 時搬過去，`useStageFit.test` 改 import 常數唔寫 1080。
- S-954 Plan T-093a 行 QA 鏈：`app/useModeFocus.ts`（同 `.test.tsx`）屬 player-core，要加入 QA 範圍。
- S-955 `deviceClass.test.ts`「should not change when the rotate notice shows yet」：名唔通順，544 × 544 = `false` 本來就係；改名例如「should keep the rotate notice for a wide square screen until T-093g」。

## ✅ 做得好嘅地方

- 範圍常數註明來源（903-player `SQUARE_QUERY`）同未經真機驗證（R-11、U-40）。
- 主動發現 App 會收 `'square'` 而加映射，守住手機畫面。
- 測試覆蓋範圍邊界兩邊、觸控同滑鼠、Duo 三姿勢、電腦。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093a
  branch: feature/t-093a-square-detect
  head: 892c955
  status: pass
  score: 95
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 17 檔 219 + AppPwa/AppSplit/HomeSceneMarkup/usePhoneLandscape 34
    coverage: pass  # 新分支全部有測試行到
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: [W-174]
    suggestion: [S-953, S-954, S-955]
  next_action: merge_develop
  next_agent: quality-assurance
  context: "T-093a 95 分。W-174（shownStage 令 544×530 一類由 rotate 變 portrait，「請打直」拎走後 focus 唔交返，L2 base/HEAD 實測）建議入 develop 前修：test: + fix: 各一 commit，方案 A（square → covered ? rotate : portrait）；修完只驗 W-174。TDD 紅燈 worktree 實測 9 紅屬行為。手機快照、Duo、電腦個案照過；needsPortrait 冇改。QA 鏈：player-pwa（deviceClass）、player-foundation（useStageFit、useStageMode）、player-core（useModeFocus，S-954）。"
```

## Re-review W-174（2026-12-12）

- Commit：1021c1c `test:`（544 × 530 期望 `rotate`；544 × 544 → 544 × 530 → 544 × 544 focus 交返；S-955 改測試名）→ 72e7e45 `fix:`（只改 `app/useModeFocus.ts`）
- **TDD**：worktree 跑 1021c1c：2 個紅，都係行為（`'portrait'` ≠ `'rotate'`；focus 留喺 body）；S-955 改名嘅測試本身綠（只改名）。
- **修正**：`shownStage(mode, covered)`：`square` → `covered ? 'rotate' : 'portrait'`，`covered` = `usePhoneLandscape()`（即 `needsPortrait`），同舊 `stageMode` 喺範圍入面嘅結果一樣；其他模式原樣返。同 App 嘅 `landscape` 同一個 store，冇不同步。
- **Hard gates**：lint ✅、typecheck ✅；`vitest related`（`useModeFocus`、`deviceClass`）12 檔 181 測試 ✅；`AppPwa`、`AppSplit`、`HomeSceneMarkup` 29 測試 ✅。
- 冇其他改動（`deviceClass.test` 只改一個測試名）。
- **W-174 ✅ 已修**。分數 95 → **100**（正確性 25／25）。S-953、S-954 照留 backlog；S-955 已做。

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093a
  branch: feature/t-093a-square-detect
  head: 72e7e45
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 12 檔 181 + AppPwa/AppSplit/HomeSceneMarkup 29
    coverage: pass
    no_critical: pass
    security_scan: n/a
  findings:
    critical: []
    warning: []  # W-174 fixed
    suggestion: [S-953, S-954]
  next_action: merge_develop
  next_agent: quality-assurance
  context: "T-093a re-review：W-174 已修（1021c1c 2 紅屬行為 → 72e7e45 shownStage(mode, covered)），100 分。S-955 已做；S-953、S-954 backlog。QA 鏈：player-pwa（deviceClass）、player-foundation（useStageFit、useStageMode）、player-core（useModeFocus）。"
```
