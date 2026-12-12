# Code Review — T-091a（CR-030）Duo 打開・橫：判斷同縮放

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/t-091a-split-detection` @ `7647526`；範圍：`git merge-base HEAD origin/develop..HEAD`（`e7ca8d1` docs、`c5fc127` test、`7647526` feat）
- Tier：T2（播放端判斷同純縮放邏輯；未接入 App；冇 `.tsx`／`.css` 改動，Design Fidelity n/a，只核對數值同設計稿 `SPLIT`）
- 總評：改動細、純函數為主，同設計稿 `SPLIT`（`W: UNIT_W` 1080、`H: 755`）一致；`OPEN_LANDSCAPE_MIN_RATIO` 改由 `DESIGN_WIDTH / SPLIT_DESIGN_HEIGHT` 計，數值同舊 `1080 / 755` 完全一樣（同一條算式），`needsPortrait`／`usePhoneLandscape` 行為零改變（subscribe／snapshot 只係搬位，邏輯逐行相同）。TDD 次序啱（`test:` 先）。冇 🔴／🟡；幾條 🟢 入 backlog，主要係文件同命名。

## Hard Gates

all pass —— `npm run lint`（eslint + prettier，連 spec、plan、CLAUDE.md）exit 0；`npm run typecheck`（`tsc -b`）exit 0；`npx vitest related --run` 五個改動檔（`fitStage` 被廣泛 import，所以牽涉 128 個 test file）：128 files／1557 tests passed；覆蓋率 `fitSplitStage`、`useStageMode`、`deviceClass`、`usePhoneLandscape`、`fitStage`：statements／branches／functions／lines 100%。冇新依賴。版本：入 `develop`，播放端唔使升；冇 Worker 改動。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 邊界核對見下 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-791、S-792、S-793 唔扣分 |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）。

## 核對過嘅位（冇問題）

- 設計稿：`_mockups_/iphone-duo/src/template.html` `SPLIT = { W: UNIT_W, H: 755, PX_W/PX_H = DUO_PX.split }`；Duo 876 × 612 → `unit = min(876/1080, 612/755) = 0.8106`（高度決定），`offsetX ≈ 0.2 px`，同設計稿「876 × 612 → 1080 × 755」一致。
- `stageMode`：`rotate` 優先（同 `needsPortrait` 一致，D219）；`width > height` 先 `split`（D218），正方同直度 `portrait`。NaN 視窗：比較全部 false → `portrait`（同舊路徑一樣唔出提示）。剛好等於比例 → `split`（`<` 門檻，同 T-165 一致）。
- `fitSplitStage`：0／負數／NaN → 設計尺寸；inset NaN、負數、食晒成個畫面 → 沿用 `usableInsets`；上下 bleed = `offsetY` 同底部剩餘 ÷ `unit`，`(bleedTop + 755 + bleedBottom) × unit = viewportHeight`（測試有驗）。`heightUnits` 固定 755、`extraUnits` 0：打開・橫冇加高，啱。
- Import：`deviceClass → fitSplitStage → fitStage`，`fitStage` 冇 import，冇循環；`usePhoneLandscape → useStageMode → deviceClass`，冇循環。
- 文件：Functional Spec v1.42 §CR-030（D220、D221、R-52）、Design Source 表、Plan v1.35 T-091a–f 同依賴鏈、CLAUDE.md Duo 一行，同用戶 2026-12-11 嘅決定一致；T-091a 冇接入 App，同「T-091f 先接入」一致。

## 🔴 / 🟡

冇。

## 🟢 / Observation（入 backlog，唔扣分）

- S-790 `plans/…implementation-plan_r-gram.md` T-091a 行：寫「`fitStage` 加 1080 × 755 舞台縮放」，實作係新檔 `fitSplitStage.ts`；同埋「手機零改變（markup 快照）」對 T-091a 唔適用（冇 markup）。改返行文。
- S-791 `fitSplitStage.ts` `HALF = 2`：名叫 half 但值係 2（除數），易誤讀；`fitStage` 同一件事用字面 `/ 2`，兩檔唔一致。建議抽 `centreOffset(free) => free / 2` 喺 `fitStage` 共用，或者改名 `SIDES = 2`。
- S-792 `subscribeViewport`／`currentViewport` 放喺 `useStageMode.ts`：`usePhoneLandscape` 要 import 另一個 hook 檔先攞到 viewport 工具；搬去 `viewportEvents.ts` 或者新 `viewportInfo.ts` 職責較清楚（T-091f 接入後 `usePhoneLandscape` 可能直接由 `stageMode === 'rotate'` 取代，屆時一齊處理）。
- S-793 依賴方向：`deviceClass`（裝置分類）而家 import `fitSplitStage`（縮放）攞 `SPLIT_DESIGN_HEIGHT`；T-091b 加 `layouts/duoSplit.ts` 時，可以將 755 放入幾何表，兩邊都讀表。
- S-794 `fitSplitStage.test.ts` 「taller than the stage」測試第一段註解「比例啱啱過門檻：闊度決定縮放，上下有少少位」：1080 × 700 比例 1.54，其實係高度決定、左右有位；註解同數值唔夾（assert 本身啱）。
- S-795 Observation：`StageFit` 冇左右 bleed；1920 × 1080 時打開・橫舞台兩邊各約 188 px 只有頁面底色。T-091c／T-095 決定兩邊係咪要延伸（設計稿冇電腦闊畫面）。
- S-796 Observation：QA chain：`useStageMode*`、`fitSplitStage*` 按排除法屬 `player-foundation`，但 `usePhoneLandscape`（`player-pwa` AC-14）而家靠 `useStageMode.ts` 嘅 subscribe；QA 凍結時喺兩份 frozen plan 寫明。

## ✅ 做得好嘅地方

- 門檻比例改由同一對常數計，再加 `toBe(DESIGN_WIDTH / SPLIT_DESIGN_HEIGHT)` 測試鎖死，避免兩處數值走樣（B-147）。
- 重用 `isUsable`／`usableInsets`，NaN、零、inset 邊界行為同直度舞台一致。
- `useStageMode` 測試覆蓋轉機同主要輸入改變兩條通知路徑。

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
next_action: merge_develop
next_agent: quality-assurance
branch: "feature/t-091a-split-detection"
context: "T-091a stageMode + fitSplitStage match mockup SPLIT 1080x755 and CR-029/CR-030; OPEN_LANDSCAPE_MIN_RATIO value unchanged, usePhoneLandscape logic moved verbatim; vitest related 128 files/1557 pass, changed files 100% covered; no C/W. Backlog S-790..S-796 (docs wording, HALF naming, helper placement). Not wired into App. QA chains player-pwa, player-foundation."
```
