# Code Review — T-167b Duo 打開・直畫布、唱盤同機蓋分區

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-167b-open-portrait-scene`（HEAD 8bd5d62），base `git merge-base HEAD origin/develop` = e2d57e0
- Commit：13c2dba `test:`、c5bb270 `feat:`、0b69362 merge develop、8bd5d62 `docs:`（CLAUDE.md 鏈表；word-diff 確認淨係加 `src/app/{OpenPortraitScene,OpenPortraitFold,foldLine}`，其餘係 Prettier 重排）
- Tier：T2（新元件 + 兩個共用元件加可選 prop）
- 總評：✅ pass — 冇 🔴／🟡；5 條 🟢（多數係交接畀 T-167e／T-167f／U-39）

## Hard Gates

all pass — lint（eslint + prettier）✅；typecheck（`tsc -b`）✅；相關 unit test 15 個檔 199 個測試 ✅（`OpenPortraitScene`、`foldLine`、`HomeScene*`（連 `HomeSceneMarkup` 快照）、`StageSvg`、`SplitScene`、`SplitDeck`）；coverage：新邏輯 `foldLine` 嘅三條路（中間、下限、上限）同 `OpenPortraitFold` 都有測試直接行到（冇跑 coverage 報表）；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分    | 滿分    | 備注                                                      |
| -------- | ------- | ------- | --------------------------------------------------------- |
| 正確性   | 25      | 25      | 摺位數值同 `lidLook()` 一致；夾位邏輯啱                   |
| 安全性   | 20      | 20      | 純畫面                                                    |
| 可維護性 | 20      | 20      | 重用 `HomeScene`，冇抄一份；`over` 係可選、預設冇嘢       |
| 測試覆蓋 | 15      | 15      | 21 + 4 個測試；S-925 逐 0.5° 量；S-926 建議收緊門檻       |
| 性能     | 10      | 10      | —                                                         |
| 代碼風格 | 10      | 10      | 函數同檔案長度合規；常數有名                              |
| **總分** | **100** | **100** |                                                           |

**結果：✅ pass**

## 核對結果

- **TDD**：worktree 跑 13c2dba，兩個測試檔都係「Failed to resolve import `./OpenPortraitScene`／`./foldLine`」紅燈（被測模組未有，CLAUDE.md 容許）；`feat:` commit 冇改測試檔。
- **手機零改變**：`over` 冇畀時 `StageSvg` 多 render 一個 `undefined`（冇 DOM）；`HomeSceneMarkup` 快照冇改、照過。`Machine` 只係多傳一個 prop。
- **打開・橫唔變**：`SplitScene`／`SplitDeck` 測試照過；兩者冇用 `over`。
- **設計稿對照**：`lidLook()` = 陰影 rect y = foldY、高 28、#000 0.10 → 0；線 y = foldY − 1、高 2、0.14 — app 讀 `DUO_OPEN_PORTRAIT.fold`，測試鎖住 772／2／773／28／0.1→0。粉紅 `foldLine()` 輔助線冇畫 ✅。摺位喺 SVG 最後一個 child（設計稿 `lidLook` 喺 body 之後），所以弧線歌單上面都有摺位，同設計稿 list 格一致。
- **夾位 `foldLineY`**：螢幕範圍係 `[−bleedTop, heightUnits + bleedBottom]`，正中 = `(heightUnits + bleedBottom − bleedTop) ÷ 2` ✅。機蓋貼頂、唱盤貼底移 `extraUnits`，所以 `[foldY, foldY + extraUnits]` 正正係「唔會更貼近機蓋／唱盤」嘅範圍 ✅。`fitPaneStage` 嘅 `extraUnits` 永遠 ≥ 0（闊畫面 = 0），所以上限唔會細過下限。四個測試行晒中間、平均、唔對稱同兩邊夾位。
- **S-925**：我喺 worktree 量咗 99.2°–131.5° 每 0.5°：配重頂最高 820.8（約 114.2°），播放 823.7、泊位附近 823.0，即係離摺位約 48（設計稿註解寫 60）。全部喺摺位下面 ✅。
- **無障礙**：`<g data-part="fold" aria-hidden="true" pointer-events="none">`，有測試 ✅。
- **截圖**：`sbs-0-idle`、`sbs-18-holding` 對過：摺位線同陰影位置、唱盤、細掣、旋鈕、螺絲一致；歌單欄、歌資訊卡同旋鈕刻度格數唔同，係 T-167c／T-167d 未做或者 fixture 唔同，唔關今次事。

## 🔴 / 🟡

冇。

## 🟢 / Observation

- **S-926** `OpenPortraitScene.test.tsx` S-925 測試：門檻只係 `> fold.y`（773），實際 820.8；唱臂上移 40 單位都照過。建議用量到嘅數鎖一個下限（例如 `≥ fold.y + 45`），並喺計劃 / T-167a review 記低「設計稿嘅 60 實際約 48」。
- **S-927**（交接 T-167e）：歌書而家喺貼頂組，所以 `over` 嘅摺位會畫喺歌書上面；設計稿 `openPortraitInner` 嘅歌書分支冇 `lidLook()`（用 `lidFade`）。接機蓋歌書嗰陣，開歌書時要收起摺位。
- **S-928**（交接 T-167f）：設計稿 MV 分支喺機蓋電視之後再畫 `lidLook()`（摺位喺電視上面）；app 嘅 `Tv` 喺 `home-layer` 外面，摺位會喺電視下面。接機蓋電視時要決定摺位放邊層。
- **S-929** `foldLine.ts`：夾位（下限 foldY、上限 foldY + extraUnits）係 developer 加嘅，PM 喺開放問題 v1.37 ④ 冇講。邏輯啱，但請喺 ④／U-39 記低：如果安全區好唔對稱，畫出嚟嘅摺位會同實體摺位錯開。
- **S-930** `foldLine.ts` 同 `OpenPortraitFold.tsx` 各自定義 `HALF = 2`；`fitStage.ts` 已經有 `centreOffset`（÷ 2）。可以考慮重用或者共用一個常數（唔阻）。

## ✅ 做得好嘅地方

- `OpenPortraitScene` 只係 `HomeScene` 加版面表同 `over`，冇抄一份唱片機；之後 T-167c–f 喺同一個地方接。
- 測試自己沿 transform 計出舞台座標，量 render 出嚟嘅唱臂，唔係重算版面表。
- `foldLineY` 係純函數，同元件分開，方便 U-39 真機量完再調。

## 修訂代碼

冇（冇 🔴／🟡）。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  agent: code-reviewer
  task: T-167b
  branch: feature/t-167b-open-portrait-scene
  head: 8bd5d62
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass
    coverage: pass
    no_critical: pass
    security_scan: n/a
  findings:
    critical: []
    warning: []
    suggestion: [S-926, S-927, S-928, S-929, S-930]
  pending_user_decisions: []
  next_action: qa
  context: "T-167b 冇 🔴／🟡。TDD 紅燈喺 worktree 實測（import 唔到）；feat commit 冇改測試。摺位數值同 lidLook() 一致；foldLineY 夾位邏輯啱（extraUnits ≥ 0），四個測試行晒所有路。手機 markup 快照、SplitScene/SplitDeck 照過。S-925 實測配重頂最高 820.8（離摺位 48）。S-927（T-167e 歌書收摺位）、S-928（T-167f 摺位同電視層次）、S-929（夾位記入開放問題 ④／U-39）係交接。QA 鏈：player-core（OpenPortraitScene、OpenPortraitFold、foldLine、HomeScene、StageSvg）、player-dial、player-holding（plan 列明）"
```
