# Code Review — T-167g Duo 打開・直接入 App、Preload、交接清理

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-167g-open-portrait-wire`（HEAD 13d0936），base `git merge-base HEAD origin/develop` = c5e17b2
- Commit：bc98129 `test:` → 0073cb6 `feat:`（接入 App）；7dde5be `refactor:`（S-946、S-930）；b987f05 `test:` → bc9351e `fix:`（S-945）；022615e `test:`（S-926）；f4a659a `test:`（S-944）；6ddde90 `test:` → 6d566ca `fix:`（S-938）；9ed10ac `refactor:`（S-947、S-948）；f03d73a `refactor:`（S-937）；c28f061 `test:` → 6aee99c `refactor:`（S-936、S-941）；8959f10 `docs:`；13d0936 `refactor:`（S-931–S-933）
- Tier：T2（App 舞台分支 + 交接重構）
- 總評：✅ pass — 冇 🔴／🟡；3 條 🟢

## Hard Gates

all pass — `npm run lint` ✅、`npm run typecheck` ✅；`vitest related`（50 個改動非 CSS 檔 + `HomeSceneMarkup`、`AppSplit`）152 檔 2359 測試 ✅（`HomeSceneMarkup` 快照冇改）；coverage（`App`、`useModeFocus`、`sceneLayout`、`SplitTrackGrid`、`TrackGrid`、`GridColumn`、`useKnobTurn`／`useKnobGesture`、`foldLine`、`LidFrame`）lines 98.6%（`CoverImage` 係原有碼搬位，由碟面測試覆蓋）；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分    | 滿分    | 備注                                                                        |
| -------- | ------- | ------- | --------------------------------------------------------------------------- |
| 正確性   | 25      | 25      | 舞台、Preload、轉機狀態、focus、`clock` 全部有 App 級測試；S-945 修得準     |
| 安全性   | 20      | 20      | 純畫面                                                                      |
| 可維護性 | 20      | 20      | `PORTRAIT_LAYOUTS` 表取代三元；交接重構拎走重複；🟢 只係細節                |
| 測試覆蓋 | 15      | 15      | 紅燈 worktree 實測；手機、闔上・直、打開・橫回歸照過                        |
| 性能     | 10      | 10      | S-950 屬 Observation（同手機一欄做法一樣）                                  |
| 代碼風格 | 10      | 10      | 長度合規；曲線抽 token、keyframes 共用                                      |
| **總分** | **100** | **100** |                                                                             |

**結果：✅ pass**

## 核對結果

- **TDD**：worktree 跑 bc98129：`AppOpenPortrait` 9 個、`useModeFocus` 2 個紅（1920 ≠ 1546、`portrait` ≠ `openPortrait`、冇 `fold`），係行為未有。b987f05 S-945 1 紅；6ddde90 3 紅（`floatTop` 未有、`.grid-col-float` 仲出）；c28f061 5 紅（token、共用 keyframes 未有）。`feat:`／`fix:`／`refactor:` commit 冇改測試檔（7dde5be 淨改 import 路徑同 `git mv`）。022615e、f4a659a 係鎖現有行為嘅 `test:`（本身綠），合理。
- **接入**：`HomeStage` 三分支；`sceneLayout` 用 `PORTRAIT_LAYOUTS`，`portrait`／`landscape` 照返 `PHONE_LAYOUT`、`closed` 照返 `DUO_PANE`；`preloadLayout` 經 `sceneLayout(...).preload` 攞 `DUO_OPEN_PORTRAIT.preload`。`VinylLayerWarmup` 打開・直改用打開・直表（預期）。`clock` 經 `...machine` 交落 `HomeScene`（OpenPortraitBooklet D203 測試改由 `OpenPortraitScene` 入，W-173 交接完成）。
- **重試掣 ≥ 44 pt**：測試用 `--u` × `hit` 高度，612 × 876 時過。
- **轉機**：打開・直 → 打開・橫 → 闔上・直 → 打開・直，`<audio>`／`<video>` 冇重播、snapshot 一樣、電視 `tv--risen`、歌書、弧線歌單保留；focus 兩個方向都返同一粒掣。`useModeFocus` 拎走 `shownStage` 摺疊（B-174 ②）。
- **S-945**：`useDropWhenCovered` 喺 `covered` 變 true 時 `dropUnmoved()`；已擰緊嘅照做完，未郁（連已 `held`）就 `end(false)`，唔會 toggle；之後 pointerup 冇 drag，冇反應。測試覆蓋「蓋住 → 到期 → 鬆手」。
- **S-938**：`floatTop` 喺 `HeldTracksGridLayout` 必填，打開・橫 `true`、打開・直 `false`，數值測試同設計稿一致；`useGridFloat` hook 次序冇變。
- **S-936／S-941**：`card-rise-in`／`card-sink-out` 同設計稿 `cardIn`／`cardOut` 一字不差（L184、L183）；`lid-info-*` 原本只有半邊 keyframe，改用完整一對同設計稿 `lid-info-in/out` 一致。`tokens.node.test` 掃全部 CSS 鎖住曲線只喺 token。
- **QA 鏈表**：`stage/foldLine`、`styles/cardMotion.css` → player-foundation；`lidBookletCss.node.test` → player-booklet；`components/cover-art` → player-home；`app/foldLine` 由 player-core 拎走。`AppOpenPortrait.test` 屬 player-core（`src/app`）。
- **版本**：日常入 `develop`，播放端唔使升；冇 Worker 改動。
- **Developer 延後**：S-934、S-935、S-943、S-949 照留 backlog（S-949 屬 U-39 真機）。

## 🟢 Suggestion / Observation（backlog，唔 block）

- S-950 `app/SplitTrackGrid.tsx`：S-937 之後打開・直直接用 `view.trackColumn`，`homeView` 每次播放更新都整新 `rows` 陣列，`TrackGrid` `useCells` 嘅 `useMemo` 每秒重新量字（拎住另一隻碟而播緊歌時）。同手機 `HeldTrackList` 一樣做法、影響細；要省就喺 `homeView` 記住 `trackColumn`（按 `albumId`／`accent`／`dialOpen`）或者 `useCells` 改用 `rows` 嘅 id 做 key。
- S-951 `components/disc/DiscCover.tsx`：本地 `CoverImage` 只係包一層 `SquareCover`（import 時改名），可以直接用 `<CoverImage href box={ART_BOX} />`，少一個同名元件。
- S-952 `app/AppOpenPortrait.test.tsx`「preload while loading」：`expect(logo.y).toBe(673)` 驗緊版面常數自己，唔係 render 出嚟嘅 logo；改為查 render 嘅 logo `y`（或者刪走）。

## ✅ 做得好嘅地方

- App 級轉機測試一次過覆蓋播放、MV、歌書、弧線歌單、focus，夠實。
- `PORTRAIT_LAYOUTS` 表令 `sceneLayout` 加姿勢唔使再加分支。
- `tokens.node.test` 掃全部 CSS 防止曲線再寫死，係系統性防線。

## 修訂代碼

冇 🔴／🟡，唔使修訂。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-167g
  branch: feature/t-167g-open-portrait-wire
  head: 13d0936
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 152 檔 2359 測試（連 HomeSceneMarkup 快照、AppSplit）
    coverage: pass  # 改動核心檔 lines 98.6%
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: [S-950, S-951, S-952]
  next_action: invoke_qa
  next_agent: quality-assurance
  context: "T-167g 冇 🔴／🟡。TDD 紅燈 worktree 實測（bc98129 11 紅、b987f05 1、6ddde90 3、c28f061 5）；實作 commit 冇改測試。手機 / 闔上・直 / 打開・橫：sceneLayout 照返原表，HomeSceneMarkup 快照、AppSplit 照過。S-926/930/931/932/933/936/937/938/941/944/945/946/947/948 做咗；S-934/935/943/949 延後。全格截圖對照設計稿（612 × 876 dpr 3）reviewer 冇重做，交 QA S1。QA 鏈：player-core（App、useModeFocus、sceneLayout、SplitTrackGrid、OpenPortrait*）、player-startup（Preload 表）、player-foundation（Stage、stage/foldLine、LidFrame、tokens.css、styles/cardMotion.css）、player-pwa（deviceClass 回歸）、player-dial（knob S-945）、player-holding（held-tracks、SplitTrackGrid）、player-home（components/cover-art、info-block）、player-booklet（LidBooklet、lidBooklet.css）、player-mv（LidTv、SideTvBody、mvDeck.css）、player-list（arcList.css）。"
```
