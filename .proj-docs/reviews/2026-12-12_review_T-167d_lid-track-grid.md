# Code Review — T-167d 機蓋分欄歌單欄、全畫面弧線歌單

- **日期**：2026-12-12
- **審閱者**：Code Reviewer（獨立 subagent）
- **目標**：branch `feature/t-167d-lid-track-grid`（HEAD `f3d1643`），base `git merge-base HEAD origin/develop` = `03141bb`；commit `c1bb094` test → `5ae0384` feat → develop merge `e237cf0` → `f3d1643` docs（CLAUDE.md 鏈表）
- **Tier**：T2（播放端行為改動，Duo 打開・直）
- **Design Origin**：`mockup:_mockups_/iphone-duo/src/template.html`（打開・直 `TRACKLIST`、`trackGrid()`、`showsColumn()`、`panelMetrics()`、`openList()`）
- **總評**：✅ **pass（100 / 100）**。冇 🔴、冇 🟡。4 條 🟢 入 backlog。

## Hard Gates

all pass：`npm run lint`（ESLint + Prettier）0；`npm run typecheck` 0；`npx vitest related --run <15 個改動檔>` 142 檔 / 2166 個測試全綠（包括 `HomeSceneMarkup` 手機快照、`AppSplit`、`splitColumn`、`TrackGrid`、`duoSplit`）；冇新依賴；冇改 Worker（唔使升 `apps/api` version）；入 `develop` 唔使升播放端 version。

## 評分結果

| 維度     | 得分    | 滿分    | 備注                                                                                          |
| -------- | ------- | ------- | --------------------------------------------------------------------------------------------- |
| 正確性   | 25      | 25      | `gridShown`／`gridTop`（topAway 360）同設計稿 `showsColumn()`／`panelMetrics()` 逐條對得上 |
| 安全性   | 20      | 20      | 純畫面                                                                                        |
| 可維護性 | 20      | 20      | 泛化細（`TrackColumn` 按 `heldTracks.grid` 分派）；S-937 屬改善                               |
| 測試覆蓋 | 15      | 15      | 13 個紅燈原因啱；手機、打開・橫有守住                                                         |
| 性能     | 10      | 10      | `useMemo` 加咗 `shown`，唔顯示唔計行                                                          |
| 代碼風格 | 10      | 10      | 長度、i18n、token 合規                                                                        |
| **總分** | **100** | **100** |                                                                                               |

**結果：✅ pass**

## 核對結果

- **TDD**：`c1bb094` 淨係改測試檔，`5ae0384` 冇改測試檔。喺 worktree 跑 `c1bb094`：13 個 fail，原因全部係行為未有，唔係寫錯：`gridShown` 未 export、欄頂 290≠360、`numberHalo` 未喺表入面（deep equal）、40 行≠32 格、y 2107≠635（用咗手機欄）、冇 `.held-collapse`、歌號有 stroke。
- **手機零改變**：`PHONE`／`DUO_PANE` 冇 `grid`，所以 `TrackColumn` 一定行 `PhoneColumn`（同舊 `TrackColumn` 內容一樣）。`gridTop` 只畀分欄用；`__snapshots__` 冇改，快照測試綠。
- **打開・橫唔變**：`SPLIT_CONTROLS` 冇 `topAway`，`gridTop` 結果同之前一樣；`columnAlways` 令 `gridShown` 一律係 true；`numberHalo: true` 保持歌號有白邊；`SplitControls` 冇傳 `collapsing`（default false），所以 `ColumnCollapse` 只係一層冇 class、冇 style 嘅 `<g>`。`heldTracks.css` 冇用到子選擇器，畫面同行為都冇影響。`TopGroup` 唔喺 split 用，唔會出兩個欄。
- **設計稿對照**：`showsColumn = (COLUMN_ALWAYS || wheel>0 || !song) && !list && !mv` = `columnAlways || trackColumn !== null`（手機 `showsColumn`）✅；`panelMetrics` 嘅 `away && topAway` 優先 ✅；`trackGrid()` 喺冇 `solidHaloFrom` 時歌號冇 halo（`numberHalo: false`）✅（S-924 已處理）；8 × 4、欄闊 (1006−74)/4 ✅。**`openList()` 只係 `preview.posture === 'split'` 先唔收**，打開・直設計稿本身都會先 `panelCollapse` 再開。所以開發者講嘅「設計稿冇 D127 收起」唔啱：呢度同設計稿一致，唔算偏差。
- **a11y**：分欄係 `role="list"` 加碟名 `aria-label`，行唔入 Tab 次序（同 T-091d 一樣）；欄唔捲，所以唔需要 focus 框。
- **Motion**：`.held-collapse` 用 `--motion-scene-column-collapse`，喺 no-preference 區塊入面；減少動態效果時 `useListOpener` 即刻開（有測試）。冇寫死毫秒。
- **i18n／magic number**：冇新介面文字；新數值（`numberHalo`）放咗喺版面表。
- **長度**：`TopLists.tsx` 88 行，`SplitTrackGrid.tsx` 57 行；ESLint 過。

## 🟢 Suggestion／Observation（入 backlog，唔扣分）

- **S-937** `apps/player/src/app/SplitTrackGrid.tsx`：打開・直顯唔顯示睇 `view.trackColumn`，但係行嘅內容就由 `splitColumnView(view.album…)` 再計一次。兩邊而家等價（都係 `viewAlbumId`，`dial.open` ≡ `scene==='discChange'`），但係有兩個來源。可以考慮 `columnAlways` 嗰陣先用 `splitColumnView`，否則直接用 `view.trackColumn`。
- **S-938** `components/held-tracks/GridColumn.tsx`：打開・直欄頂 290↔360 轉位時（例如拎住期間播完變 idle）會逐欄飄（B-154）。設計稿淨係 `floatTop`（打開・橫）先飄，打開・直會即時跳位。可以加 `grid.floatTop` 對齊設計稿，或者請用戶確認接受。換碟會 remount，所以實際好少出現。
- **S-939** 分欄歌名嘅「…」截法：App 用真量度（`truncateLine`），設計稿用估算 `breakAt(…, titleRoom − size)`，有時差一個字（例如「Be Right Back」App 放得落，設計稿會截）。同 T-091d 一樣，QA 對設計稿時當已知差異處理。
- **S-940** 弧線歌單歌名跟手機 D23 規則截到約 8 個中文字，Duo 打開・直設計稿冇截。Spec 規則優先，QA 對設計稿時當已知差異處理；如果要跟 Duo 設計稿，就要行 CR。

## ✅ 做得好嘅地方

- 用版面特性（`heldTracks.grid`、`columnAlways`、`topAway`、`numberHalo`）分派，元件冇寫 `if (Duo 打開・直)`，SOLID 處理得乾淨。
- 測試直接用真 `OpenPortraitScene`，加埋高螢幕（摺位上面）、32 格上限、D127 計時同減少動態效果路徑。
- `useMemo` 加咗 `shown`：欄唔出嘅時候唔量字。

## 修訂代碼

冇（冇 🔴／🟡）。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-167d
  branch: feature/t-167d-lid-track-grid
  head: f3d1643
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related（15 個改動檔）142 檔 / 2166 測試
    coverage: n/a  # 冇跑 coverage；新邏輯（gridShown、gridTop topAway、numberHalo、TrackColumn 分派）全部有直接測試
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: [S-937, S-938, S-939, S-940]
  next_action: proceed_to_qa
  context: "T-167d 冇 🔴／🟡。TDD 紅燈喺 worktree 實測過（13 個，原因係行為未有）。手機快照冇變；打開・橫只係多一層冇 attribute 嘅 <g>，SPLIT_CONTROLS 冇 topAway，gridTop 結果唔變。設計稿 openList() 打開・直本身都會先收起（只有 split 唔收），所以 D127 唔算偏差。QA 鏈：player-holding（splitColumn、SplitTrackGrid、GridRow、TrackGrid、OpenPortraitColumn.test）、player-list（TopLists）、player-foundation（duoOpenPortrait、duoSplit、types）、player-core（OpenPortraitScene、SplitControls）。QA 對設計稿嘅已知差異：S-938 轉位飄、S-939 截字、S-940 弧線歌名截 8 字。"
```
