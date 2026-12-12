# Code Review — T-093b HomeView 版面表同淨空（`SQUARE`）

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-093b-square-layout`（HEAD ce57016），base `origin/feature/t-093a-square-detect`（stacked；`develop` 暫時唔喺 remote）
- Commit：764d173 `test:` → fb00159 `feat:` → ce57016 `refactor:`（S-953）
- Tier：T2（幾何表 + 淨空規則；未接入 App）
- 總評：✅ pass（95）— 1 條 🟡（W-175，建議入 `develop` 前修）；3 條 🟢

## Hard Gates

all pass — `npm run lint` ✅（連 Prettier）、`npm run typecheck` ✅；`vitest related`（diff 15 檔）165 檔 2551 測試 ✅；`HomeSceneMarkup.test` 7 測試 ✅（快照冇改，diff 冇 `__snapshots__`）；coverage：`square.ts` 全部係常數，`armScreenDeg` 兩個分支、`updatePillBox` 嘅 `update.y ?? version.y` 兩邊都有測試行到；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                                         |
| -------- | ------ | ------- | ------------------------------------------------------------ |
| 正確性   | 20     | 25      | W-175：細唱片機唱臂縮放 0.6 ≠ 設計稿 0.5                      |
| 安全性   | 20     | 20      | 純版面數字                                                   |
| 可維護性 | 20     | 20      | 常數有名、逐個註明 `HV_*` 出處；🟢 只係可見度                 |
| 測試覆蓋 | 15     | 15      | 期望值由設計稿公式計（S-906）；`Record` 完整（S-909）          |
| 性能     | 10     | 10      | —                                                            |
| 代碼風格 | 10     | 10      | 函數長度合規；冇 magic number                                |
| **總分** | **95** | **100** |                                                              |

**結果：✅ pass**

## 核對結果

- **數值對設計稿**（`_mockups_/home-view/src/template.html` 第 381–469 行 `HV_*`、`HV_TYPE` 建議一欄、第 2694 行 `applyType()`）：碟、轉盤、唱臂（`side: 'left'`、`turnDeg` 39.2、泊位 131.5、播放 99.2、`scale` 0.6）、碟疊 r 500（`startDeg` −48／`stepDeg` 56 同設計稿 `ORBIT` 一致）、旋鈕、刻度 245°–380°、細掣、螺絲、左上資訊上移 72、歌名右界 900、細唱片機 (900, 250, r 100) 同反向臂軸心 (909, 298)、歌單欄同位置條 178、弧線 r 378、Preload 全部對。以公式計：歌名 `lift` 28、`pitch` 48；歌號行 y 309（318 + round(40 × 50/32) − 72）；簡介 `pitch` 48；歌單欄 `pitch` 66；弧線 `stepDeg` 11、見 4.8 行 → 歌單 4.3、歌詞 4.8；字母盤 52／34；Preload App 名 40、說明 30（`meta`）、副題 32。
- **版本號／版本掣**：設計稿 `versionMark()` 喺 `infoParts()` 嘅碟名部分，跟住 `info()` 嘅 `translate(0, HV_INFO_DY)` 上移 → 46；`updateButton()` 喺唱片機嗰層，冇上移 → 118。`update.y` optional，手機 `undefined`，`updatePillBox` 用 `update.y ?? version.y`，手機結果不變。
- **原本嗰隻碟**：`belowTrack` = round(30 × 36/22) = **49**（交接講 41，以代碼同測試公式為準）。
- **碟名 `minSize` 37**：設計稿冇下限；`smallestLongestTitleSize` 驗最長碟名縮到約 37.7，37 ≤ 37.7（S-905 做法）✅。
- **螺絲 `zoneIndex` 0**：`screwGap` 只驗一粒；`square.test` 逐粒驗三粒都 ≥ `screwZone`，並鎖住 0 係最近嗰粒 ✅。
- **淨空測試改動**：
  - 旋鈕喺角（`KNOB_IN_CORNER`）：同打開・直一樣驗左右都有位、離轉盤邊 ≥ 40（左 28、右 144）✅。
  - 反向唱臂（`side === 'left'`）嘅第二行／心形：兩條測試都喺 `layout.fold` 之後先分支，Duo 打開・直（`side: 'left'` 但有 `fold`）冇受影響；改做「泊位向下（sin > 0）+ 歌名／心形喺底座左邊（≤ 925）」，同設計稿 `HV_SONG_RIGHT` 註解（歌名喺軸心上面）一致 ✅。
  - 歌單欄 `bar.x ≥ 細掣感應範圍右邊`：實測只得 `square`（178 ≥ 143.7）入分支；手機、闔上・直、打開・直（44）照舊 ✅。
  - 歌書（T-093e）、電視（T-093f）pending：只限 `square`，理由寫喺測試（見 S-956）。
- **手機／Duo 零改變**：`PHONE_LAYOUT`、`DUO_PANE`、`DUO_OPEN_PORTRAIT`、`SPLIT_*` 檔冇改；佢哋嘅數值測試冇改；手機快照照過。
- **1920 核對**（Plan 要求）：`isLowerHalf`（960 分界對 1080 啱）、`flagSceneFor(…, 1080)`、歌書淨空、刻度弧經過 0°（`polar`、`moveTurn`）都有測試 ✅。
- **TDD**：worktree 跑 764d173：7 檔紅，6 檔係 `./square` 未存在（CLAUDE.md 容許），1 個係 `armScreenDeg is not a function`；`feat:` commit 冇改測試檔。`refactor:`（S-953）只搬常數，`useStageFit.test` 喺 `test:` commit 已改 import ✅。
- **版本**：日常入 `develop`，播放端唔使升；冇 Worker 改動。

## 🟡 Warning

### W-175 細唱片機嘅反向唱臂用咗大唱片機嘅 `arm.scale` 0.6，設計稿用 `HV_SCALE` 0.5

- **L1**：設計稿第 1313 行 `miniArm()`：`tonearm({ ..., armScale: HV_SCALE, ... })`（0.5）；大唱片機先用 `HV_ARM.scale` 0.6（第 394 行註解：「唱臂 × 0.6 比碟（× 0.5）長」）。Plan T-093b：「細唱片機 (900, 250, r 100)、反向唱臂（P-7 #5）」。
- **L2**：臨時測試：`sideArm(SQUARE.arm, SQUARE.miniTurntable.arm).scale` = **0.6**（`MiniTurntable.tsx` 第 38 行就係咁傳俾 `Tonearm`）。臨時檔已刪。
- **L3**：`sideArm` 展開 `layout.arm`，手機（`scale` 冇）、Duo（`MACHINE_K` = 碟嘅比例）啱數；HomeView 係第一個「唱臂比例 ≠ 碟比例」嘅版面，所以細唱片機唱臂長咗 20%，軸心 (909, 298) 係照 0.5 計，針頭會落錯位。`square.test` 只驗 `miniTurntable.arm` 本身，冇驗實際畫出嚟嘅比例，所以冇捉到。
- **方案 A（推薦）**：`SideArmLayout` 加 optional `scale`；`SQUARE.miniTurntable.arm.scale = MACHINE_SCALE`；`sideArm` 用 `scale ?? arm.scale`。`square.test` 驗 `sideArm(SQUARE.arm, SQUARE.miniTurntable.arm).scale` = 350/700；手機、Duo 冇呢個欄，結果不變。
- **方案 B**：表唔郁，喺 T-093c 行寫明「細唱片機唱臂 × `HV_SCALE`」，`square.test` 加 `it.todo`。改動細，但數值跟表走嘅原則（版面數字放喺 `stage/layouts`）就破咗。

修訂代碼（方案 A）：

```ts
// components/tonearm/armFrame.ts
export const sideArm = (
    arm: StageLayout['arm'],
    { pivot, parkDeg, scale }: SideArmLayout,
): StageLayout['arm'] => ({
    ...arm,
    x: pivot.x,
    y: pivot.y,
    parkDeg,
    scale: scale ?? arm.scale, // W-175：HomeView 細唱片機唱臂跟碟嘅比例（HV_SCALE），唔跟大唱臂 0.6
});

// stage/layouts/square.ts（MINI.arm）
arm: { ...phoneMini.arm, pivot: { /* 不變 */ }, scale: MACHINE_SCALE },
```

## 🟢 Suggestion / Observation（backlog，唔 block）

- S-956 `bookletClearance.test`、`bleedClearance.test`：pending 用 `if (pending(layout)) return;`／回空陣列，報告入面係綠燈。改 `it.skipIf(pending(layout))`（或 `it.todo`）令 T-093e／T-093f 前見到有幾多條未驗，做完嗰步拎走 `BOOKLET_PENDING`／`TV_PENDING`。
- S-957 Plan T-093b QA 鏈只寫 player-foundation；`components/update-button/updateBox.ts` 係 player-pwa 嘅產品碼（另外 `Turntable.test` 屬 player-core、`flagScene.test` 屬 player-startup），QA 要加 player-pwa。
- S-958 兩個開放問題係設計稿本身嘅（唔係實作錯）：① 版本掣感應範圍 y 48–170 同細唱片機感應範圍（頂 150）重疊 20 單位（`updateBox.test` 嘅「唔疊細唱片機」只驗手機）；② 直身一欄 x 185 離細掣光圈 28.5（< `controlGap` 40）、底 1040 喺旋鈕刻度旁邊。要用戶確認係咪例外（或改設計稿），結果寫入 T-093c／T-093e。

## ✅ 做得好嘅地方

- 測試期望值逐個由設計稿常數同 `applyType()` 公式計，連設計稿行號（S-906）。
- `armScreenDeg` 抽出唱臂外層轉角，令反向唱臂嘅淨空可以講清楚；分支全部喺 `fold` 之後，冇削弱 Duo。
- 主動驗晒三粒螺絲（`screwGap` 只驗一粒），同 1920 寫死嘅地方逐個加 1080 個案。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093b
  branch: feature/t-093b-square-layout
  head: ce57016
  status: pass
  score: 95
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 165 檔 2551 + HomeSceneMarkup 7（快照冇改）
    coverage: pass  # square.ts 係常數；armScreenDeg、update.y 兩邊分支有測試
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: [W-175]
    suggestion: [S-956, S-957, S-958]
  next_action: merge_develop
  next_agent: quality-assurance
  context: "T-093b 95 分。W-175（細唱片機反向唱臂經 sideArm 用咗 SQUARE.arm.scale 0.6，設計稿 miniArm() 用 HV_SCALE 0.5；L2 臨時測試實測 0.6）建議入 develop 前修：test: + fix: 各一 commit，方案 A（SideArmLayout 加 optional scale，SQUARE 填 MACHINE_SCALE）；修完只驗 W-175。其餘數值逐個對設計稿同 applyType() 公式；手機／Duo 表同數值測試冇改，快照照過；TDD 紅燈 = square 未存在 + armScreenDeg 未有。S-958 兩個設計稿層面嘅開放問題要問用戶。QA 鏈：player-foundation（layouts、geometry、useStageFit）、player-pwa（updateBox，S-957）。"
```

## Re-review W-175、S-956、S-958 嘅決定（2026-12-12）

- Commit（喺 ae6a24e 上面）：70ac3ae `test:` → e859c0f `fix:`（W-175；版本掣跟版本號上移、右邊 1016；S-956）→ 44b343c `test:` → c93ed5e `fix:`（S-959：感應範圍喺舞台頂切走；螺絲例外；直身一欄例外）
- 設計稿：`origin/feature/T-092-homeview-mockup` ec30503（用戶 2026-12-12 決定）：`updateButton()` 跟 `HV_INFO_DY` 上移（y 118 → 46）、`HV_UPDATE_PILL_RIGHT` 1016（螺絲 x 1040、半徑 11，留 13）；直身一欄維持 x 185、底 1040。
- **TDD**：worktree 跑 70ac3ae：7 紅，全部係行為（`sideArm().scale` 0.6 ≠ 0.5、版本掣 118 ≠ 46、`right` 1034、感應範圍 170 > 細唱片機頂 150、細唱片機表冇 `scale`）；44b343c：2 紅，都係行為（`h` 122 ≠ 98、相隔 28 ≠ 52：e859c0f 嘅做法係將感應範圍推落，c93ed5e 改做切走）。兩個 `fix:` 都冇改測試檔。
- **W-175 ✅**：`SideArmLayout.scale` optional；`SQUARE.miniTurntable.arm.scale = MACHINE_SCALE`（0.5）；`sideArm` 用 `scale ?? arm.scale`。`armFrame.test`：HomeView 0.5、手機 `undefined`、闔上・直 0.81。
- **版本掣**：`update.y` 欄拎走，`updatePillBox` 返返用 `version.y`（同手機一樣嘅代碼路徑）；HomeView 膠囊中線 37、右邊 1016，同設計稿 ec30503 一致。
- **S-959 感應範圍**：`updateHitBox` 頂 = `max(0, mid − hit/2)`，高 = 底 − 頂：HomeView y 0–98（設計稿 rect −24 至 98，舞台外嗰截本來就㩒唔到），98 ≥ 44 CSS px（87.4 單位）、離細唱片機感應範圍 52。臨時測試逐份版面計：手機、闔上・直、打開・直、`splitDeck`／`splitControls`／`splitBook` 全部照舊 y 48、h 122，**唔變**。
- **螺絲例外**：感應範圍伸到畫面邊、蓋住右上螺絲（裝飾，唔係控件）；膠囊本身離螺絲 13。寫成明文例外測試，合理（同 `BELOW_44PT_EXCEPTIONS` 做法一樣）。
- **直身一欄例外**：`it.skipIf` 跳過「留 `controlGap`」同「旋鈕刻度上面」兩條，另加「唔掂細掣光圈」（185 > 156.5）做下限；理由（歌書暗層蓋住細掣同旋鈕、用戶接受）寫喺測試。
- **S-956 ✅**：曲詞編監相關 4 條改 `it.skipIf`、另加 2 條 `it.todo`（歌詞行喺曲詞編監下面 → T-093e；電視感應範圍 → T-093f）；報告見到 6 skipped、2 todo。
- **Hard gates**：lint ✅、typecheck ✅；`vitest related`（9 個改動檔）124 檔 1939 passed／6 skipped／2 todo ✅；`HomeSceneMarkup`、`AppPwa` 17 測試 ✅（diff 冇快照）。
- 冇新 finding（`square.test` `MOCKUP` 註解嘅設計稿行號喺 ec30503 之後差 3 行，唔影響）。
- **W-175 ✅ 已修**；S-956 已做；S-958 已由用戶決定並落實（S-959 係 developer 實作時開嘅號）；S-957 留 backlog（QA 範圍加 player-pwa，`updateBox.ts`）。分數 95 → **100**。

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093b
  branch: feature/t-093b-square-layout
  head: c93ed5e
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 124 檔 1939 passed / 6 skipped / 2 todo + HomeSceneMarkup/AppPwa 17
    coverage: pass  # sideArm scale 兩邊、updateHitBox 切同唔切兩邊都有測試
    no_critical: pass
    security_scan: n/a
  findings:
    critical: []
    warning: []  # W-175 fixed
    suggestion: [S-957]
  next_action: merge_develop
  next_agent: quality-assurance
  context: "T-093b re-review 100。W-175 已修（細唱片機唱臂 0.5）；版本掣跟版本號上移、右邊 1016（設計稿 ec30503，用戶決定）；感應範圍喺舞台頂切走 → y 0–98、離細唱片機 52，手機同 Duo 全部版面照舊 y 48 h 122；螺絲同直身一欄係明文例外；S-956 改 skipIf/todo。TDD：70ac3ae 7 紅、44b343c 2 紅，全部行為。QA 鏈：player-foundation（layouts）、player-pwa（updateBox，S-957）、player-core（tonearm/armFrame）。"
```
