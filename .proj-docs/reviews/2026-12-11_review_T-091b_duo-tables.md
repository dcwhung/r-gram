# Code Review — T-091b Duo 版面資料表（CR-030）

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/t-091b-duo-tables` @ 0081d27；範圍 `git merge-base HEAD origin/develop`（d45aad5）..HEAD；任務 commit 0772aab（`test:`）→ 8d02ae0（`feat:`），TDD 次序啱
- Tier：T2（純資料表 + 型別 + 兩個細 refactor；冇接入 App）　QA 鏈：player-foundation
- Design Origin：`mockup:_mockups_/iphone-duo/src/template.html`（DUO_CLOSED 第 389–410 行、SPLIT 第 470–477 行、SPLIT_PANEL / DECK / BOOK / CONTROLS / STAGE 第 486–547 行）
- 總評：數值逐個對過設計稿，全部對得上；手機表冇變；型別只加 optional 欄位；冇 import cycle。得一個 🟡：打開・橫 Preload 嘅「載入失敗」位係由手機搬過嚟，會疊住 App 名（設計稿冇畫呢個狀態）

## Hard Gates

all pass —— lint（`eslint apps/player/src/stage` + `prettier --check`）0；`npm run typecheck`（`tsc -b`）0；相關 unit：`layouts/**`、`deviceClass`、`fitStage`、`fitSplitStage`、`useStageMode`、`usePhoneLandscape`、`Stage`、`StageSvg` 共 19 檔 437 個測試全綠（冇跑 full suite / e2e）；coverage：新檔全部係 module-level 資料，import 時全行；`preloadFrom` 有直接測試（冇另外量 %）；冇新依賴

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 20 | 25 | W-121 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | |
| 測試覆蓋 | 15 | 15 | 每個數有設計稿行號註；淨空逐屏跑 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：✅ pass**（hard gates 全 pass、≥ 90、冇 Critical；W-121 建議喺同一個 PR 處理，最遲 T-091f 接入 Preload 之前）

## 數值核對（設計稿 → 表）

esbuild 打包 `duoPane` / `duoSplit` / `phone` 再 dump 出嚟逐項比：
- DUO_PANE：DISC 967/966/567、PLATTER 580、ARM 935/265/75/170（play 99.2 = 引擎預設）、`arm.scale` 0.81（realistic.js `ARM_SCALE ?? MACHINE_K`；len 518 = 640 × 0.81）、ORBIT 810、TITLE_RIGHT 800 = 935 − 75 − 60、SONG_FIT 772、held title 798 = 908 − 90 − 20（設計稿第 1768 行）、MINI 908/292/90/−32/16、MINI_ARM pivot 1508/412、KNOB_Y 1416、BUTTON_Y 1056/1186/1316、TRACKLIST 966/1102、ARC 450/11.4、PLAIN bottom 1282、PRELOAD logo 676/560、bar 1272、name 1434、notice 1478、TV_FIT (43.2, 639.36, 0.92)、viewportPt 426 —— 全對
- SPLIT：PANE_SCALE 426/876、pane 525.2 × 754.7、right.x 554.8、hinge 29.59、HINGE_PX 24 —— 全對
- SPLIT_DECK：DISC 305/805/600、PLATTER 612、ARM 934/362/79/139.2/99.2/turn 39.2/scale 0.857（len 549 ≈ 640 × 0.857）、ORBIT 1572/−90/29.5、MINI y 190、pivot 877/219、SCREWS 右邊兩粒、LIST 476/15.4、DIM_SPILL 400、DIM_HINGE 60.85 —— 全對
- SPLIT_CONTROLS：KNOB_X 300、左邊兩粒螺絲、TITLE_RIGHT 1010、SONG_FIT 1000、TRACKLIST 全部 14 個值 —— 全對
- SPLIT_BOOK：DISC (1230, 900, 567)、ARC/LIST 1000/5.1、TRACKLIST（SPLIT_PANEL）74/1000/140/1430、CREDITS 74/430、PLAIN 230/1000/620/1250、TV_FIT y 476.08、PANEL_INFO / DIM_NO_HOLE / BOOK_NO_BG —— 全對
- SPLIT_PRELOAD：logo 280/380、bar 605、name 669、notice 707 —— 全對

Developer 嘅 10 點：(1) DIM_HINGE 用公式啱：24 px ÷ (426 px / 1080) = 60.85，設計稿註「≈ 75」錯咗（S-800）；(2) KNOB_X 300 跟設計稿明寫嘅值啱，差 1 單位有測試包住；(3)(4)(8)(9)(10) 合理，設計稿引擎行為一致（SPLIT_BOOK 覆寫返 ARC_BASE 180 / ARC_DIR −1，同手機一樣）；(5)(6) 用唔到嘅欄位，設計稿引擎一樣係用預設值，冇問題；(7) 見 W-121。

手機零改變：`phone.ts` 只係將 `SCREW_INSET` 加 `export`（值 62 冇變）；`types.ts` / `bookletTypes.ts` 只加 optional 欄位，`LayoutId` 加 union 成員（`LAYOUTS` 係 array，冇 `Record<LayoutId>`）；`phone.test`、`clearance.test`、`bookletClearance.test`、`Stage` / `StageSvg` 全綠。
Import：`deviceClass` / `fitSplitStage` → `layouts/duoSplit` → `duoPane` → `phone` → `fitStage`、`geometry`（`geometry` 對 `layouts/types` 只係 type import）—— 冇 cycle。

## 🟡 Warning

### W-121 打開・橫 Preload 嘅載入失敗訊息同重試掣疊住 App 名
- 位置：`apps/player/src/stage/layouts/duoPane.ts` `preloadFrom()`（failure 跟進度線相對位置）；用喺 `duoSplit.ts` `SPLIT_PRELOAD`
- L1：手機已有嘅淨空規則 `phone.test.ts` 第 234–241 行「should keep the retry button clear of the app name」（`retry.y + hit/2 < name.y − name.size`，`message.y < retry.y − hit/2`）；Functional Spec CR-002 淨空
- L2：`SPLIT_PRELOAD.failure.retry` y 645、hit 124 → 感應範圍 583–707；`name.y − name.size` = 669 − 34 = 635 → 疊 72 單位，連 notice（707）都掂到；`PreloadScreen.tsx` 失敗時照畫 `AppIdentity`，所以會真係疊。DUO_PANE 版本冇事（1374 < 1400）
- L3：T-091f 接入後，打開・橫載入失敗時「重試」掣蓋住「R Gram」字，㩒落去分唔清
- 方案 A：喺 `duoSplit.ts` 為打開・橫自己定 failure 位，hit 按 876 px 舞台計（44pt ≈ 54 單位，唔使 124），例如 message 約 545、retry 約 595、hit 60；再加一條同手機一樣嘅淨空測試。Trade-off：設計稿冇畫呢個狀態，數字要請用戶確認（logo 底 + tagline 去到約 522，位好窄）
- 方案 B：先喺設計稿 `SPLIT_STAGE.PRELOAD` 畫埋失敗狀態（Design Source 改動，要用戶確認），再抄入表；今個 PR 加一條 `it.todo` / backlog 記住。Trade-off：慢，但數字有設計來源
- 推薦：B（數字要有設計稿做準係 project rule）；如果用戶唔想改設計稿就用 A。無論點揀，T-091f 接入 Preload 之前要有淨空測試包住

## 🟢 Suggestion / Observation

- S-800 `_mockups_/iphone-duo/src/template.html` 第 507、516 行：註「摺位 75 + 伸入左屏 232」「≈ 75」同公式（60.85、246）唔對，改註（只改註，唔改數）
- S-801 `deviceClass.ts` 為咗一個比例 import 成條版面表鏈（duoSplit → duoPane → phone → phoneTv、typography）；可以將 SPLIT 闊高抽去一個細檔（例如 `layouts/splitStage.ts`），裝置判斷同版面資料分開
- S-802 `duoClearance.test.ts` 可加一條：`SPLIT_CONTROLS` grid `topSong + rows × pitch ≤ bottomIdle`（440 + 11 × 50 = 990，啱啱好，將來改 pitch 會靜靜雞出界）

## ✅ 做得好嘅地方

- 每個測試都寫明設計稿行號同原式，數字可以逐個追返
- 用 `preloadFrom` / `FULL_WIDTH_INFO` / `BOOK_ARC` 表達設計稿嘅推導，唔係抄死數；B-140（1552、62）同 S-791 / S-793 一齊清咗
- 淨空測試照設計稿 checks() 嘅範圍逐屏跑，冇濫用手機規則

## 修訂代碼

W-121 方案視乎用戶揀；測試骨架（放 `duoSplit.test.ts`）：

```ts
// W-121：同 phone.test 一樣，重試掣唔可以疊 App 名
it('should keep the retry button clear of the app name', () => {
    const { failure, name } = SPLIT_PRELOAD;
    expect(failure.retry.y + failure.retry.hit / 2).toBeLessThan(name.y - name.size);
    expect(failure.message.y).toBeLessThan(failure.retry.y - failure.retry.hit / 2);
});
```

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
  coverage: n/a
next_action: merge_develop
next_agent: quality-assurance
branch: "feature/t-091b-duo-tables"
context: "T-091b Duo tables: every value matches the mockup, phone table unchanged, no cycles. W-121 (split preload retry overlaps app name) needs a user/design decision before T-091f wires the preload; S-800–S-802 to backlog."
```
