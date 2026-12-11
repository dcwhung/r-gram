# Code Review — T-091c Duo 打開・橫兩屏砌法、右屏唱機（CR-030 D220）

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/t-091c-split-panes` @ d2cbeba；範圍 develop 4253c83..HEAD；commit 7375b07（`test:`）→ 6f0e06a（`test:` 型別修正）→ d2cbeba（`feat:`），TDD 次序啱
- Tier：T2（新元件 + 拆 `Turntable` + 唱臂讀版面；冇接入 App）　QA 鏈：player-foundation（`stage/*`）、player-core（`app/{MachineDeck,SplitScene,Turntable}`、`HomeSceneMarkup.test`）、player-home（唱臂）
- Design Origin：`mockup:_mockups_/iphone-duo/src/template.html`（SPLIT 第 471–478 行、SPLIT_DECK 第 502–520 行、`pane()` 第 2866 行、`splitMarkup` 第 2870 行、`bigArm` 第 2591 行、`scene()` part = 'deck' 第 2632 行）+ `src/realistic.js`（`ARM_RS` 第 15 行、`stageBg` 第 269 行）
- 總評：數值同砌法逐個對過設計稿，全部對得上；手機零改變有真憑據（快照喺 refactor 之前嘅 code 錄、feat commit 冇掂任何測試）。冇 🔴 / 🟡；6 條 🟢

## Hard Gates

all pass —— `npm run lint`（eslint + prettier）0；`npm run typecheck`（`tsc -b`）0；`npx vitest related --run --project @r-gram/player <9 個改動檔>` 22 檔 253 個測試全綠（冇跑 full suite / e2e）；coverage（同一批 related，`--coverage.include` 9 個改動檔）：lines 100%、branch 97.7%（`MachineDeck.tsx` 第 36 行 `?? null` 一邊）；冇新依賴

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 數值、次序、transform 全對 |
| 安全性 | 20 | 20 | 冇 I/O |
| 可維護性 | 20 | 20 | S-811、S-815 屬改善機會 |
| 測試覆蓋 | 15 | 15 | 手機 7 個狀態 markup 快照 + 每個新元件有測試 |
| 性能 | 10 | 10 | S-813 |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## 手機零改變（L2 驗證）

- `git show --stat d2cbeba`：9 個 production 檔，0 個 `*.test.*` / `*.snap`；`git diff --stat 4253c83 7375b07` 冇 production 檔
- 喺 scratch worktree checkout 7375b07（即 develop 嘅 production code + 新測試），淨跑 `HomeSceneMarkup.test.tsx`：7/7 pass、冇寫新快照 → 快照確實係 refactor 之前錄；HEAD 再跑亦 7/7 pass → markup 逐字冇變（連 useId 生成嘅 `held-scrim-r6`、`disc-clip-r0` 等 id）
- `Tonearm`：手機 `arm` 冇 `side` / `turnDeg` / `scale` → `sideFrame` 仍然係 `null`，冇外層；`MiniTurntable`、`RotateMachine` 照舊用 props 傳方向（props 贏版面，有測試）

## 數值核對（設計稿 → code）

- Pane：`x` 0 / 554.8、闊 525.2（1080 × 426 ÷ 876）、高 754.7、`viewBox 0 0 1080 1552`、`overflow` hidden / 右屏 visible —— 同 `pane(x, content, spill)` 一樣
- 次序：左屏底色 → 右屏唱機（spill）→ 左屏內容 —— 同 `splitMarkup` 一樣；右屏入面：螺絲 → 轉盤、碟 → 替身 → 唱臂 → 撥碟預覽，同 `scene()` part = 'deck' 一樣（細唱片機見 S-810）
- `paneFit`：unit × PANE_SCALE；offsetX = stage.offsetX + x × unit；bleedTop ÷ PANE_SCALE；bleedBottom =（stage.bleedBottom + 755 − 754.75）÷ PANE_SCALE —— 換算啱（舞台單位 → px → 屏單位）
- 唱臂：設計稿 `translate(934 362) rotate(39.2) scale(-1 1) translate(-934 -362)` 包住 `translate(x y) scale(ARM_RS) …`（ARM_RS = RS × 0.857）＝ code 嘅 `translate(934 362) rotate(39.2) scale(-0.857 0.857)` 包住原點畫嘅手機唱臂；落影位移喺 scale 入面一齊縮，同 `realistic.js` 第 415 行 `sx * ARM_RS` 一致；park 139.2、play 99.2 有測試。`arm.base` 79 淨係用嚟計字嘅右界，唔會雙重縮放
- 碟心 / 唱片夾 (305, 805)、轉盤 612；螺絲 (1018, 62)、(1018, 1490)（SCREW_INSET 62）；右屏冇 scrim、冇字母盤 / 旋鈕 —— 全對

Developer 嘅 open items：
1. 細唱片機冇砌入 SplitScene → S-810（屬 T-091d，要寫入 plan）
2. 細唱片機唱臂都縮 0.857 → **啱**：設計稿 `miniTurntable` 同大唱臂用同一個 `tonearm()`（第 1450 行），即係同一個 `ARM_RS`；code 經 `sideArm` 展開 `arm.scale` 得出同樣結果
3. 摺位冇畫嘢 → **啱**：設計稿 `hinge` 係 `.fold-guide`，`body:not(.show-fold) .fold-guide { display: none }`（第 216–217 行），只係設計頁嘅輔助線

## 🟢 Suggestion / Observation

- S-810 `app/SplitScene.tsx`：設計稿 part = 'deck' 包埋細唱片機（`miniTurntable`）同 `heldGhost`，而家 SplitScene 冇；手機喺 `TopGroup`。建議喺 plan T-091d 一行寫明「右屏細唱片機、heldGhost 由 T-091d 砌」（拎住另一隻碟由左屏字母盤觸發），免得 T-091f 接入時漏咗
- S-811 `stage/SplitStageSvg.tsx` 同 `StageSvg.tsx`：`<svg className viewBox preserveAspectRatio>` + `SvgDefs` + `StageGradient` + 底色 rect + `StageGrain` 約 12 行重複；可抽 `StageCanvas({ heightUnits, children })` 兩邊共用（改 StageSvg 有 HomeSceneMarkup 快照包住）
- S-812 `app/HomeSceneMarkup.test.tsx`：快照含 React 19 useId 計數器 id（`-r6`、`-r1s`…，跨測試累加），將來喺手機樹任何位置加一個 `useId`（唔改畫面）都會令 7 個快照全部失敗，容易逼人 `vitest -u` 而令守門失效；可以喺 `markupOf` 將 `-r[0-9a-z]+` 按出現次序換做 `-id0`、`-id1`…（保留引用一致）。快照 547 KB，diff 亦難讀
- S-813 `stage/SplitStageSvg.tsx`：成個舞台嘅 `StageGrain`（mix-blend multiply）除咗摺位 29.6 單位之外全部俾兩屏底色蓋住；設計稿 `wrap()` 淨係畫 `gStage`、冇幼紋。可以唔畫，慳一塊全畫面 blend 層（Duo 上面摺位本身唔係螢幕）
- S-814 `PaneFrame.tsx`：plan T-091c 寫「`PaneFrame`（transform + 專屬 StageContext）」，實作用 nested `<svg x y width height viewBox overflow>`，同設計稿 `pane()` 一樣而且做到裁邊；建議順手更新 plan 字眼
- S-815 `components/tonearm/Tonearm.tsx`：`arm.side ?? 'right'`、`arm.turnDeg ?? 0` 嘅預設可以用返 `armFrame.ts` 已有嘅 `RIGHT_TURN.side` / `RIGHT_TURN.turnDeg`，同 `FULL_SIZE` 一樣有名

## ✅ 做得好嘅地方

- 先喺 develop code 錄 7 個狀態嘅完整 markup 快照再 refactor，「手機零改變」有可重現嘅證據
- `paneFit` 令屏入面元件直接用版面表數字，唔使理舞台；bleed 換算連屏底同舞台底之間 0.25 單位都計埋
- `sideFrame` 加 `scale` 用預設參數，手機 / 細唱片機 / 提示頁 DOM 完全唔變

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
next_action: merge_develop
next_agent: quality-assurance
branch: "feature/t-091c-split-panes"
context: "T-091c split panes: pane geometry, paint order, arm transform (translate(934 362) rotate(39.2) scale(-0.857 0.857)), disc (305,805) and screws match the mockup. Phone zero change proven: snapshot passes 7/7 against pre-refactor code at 7375b07 and feat commit touches no tests. Developer open items: mini arm 0.857 and empty hinge are correct per mockup; mini turntable/heldGhost ownership to be written into plan T-091d (S-810). S-810–S-815 to backlog."
```
