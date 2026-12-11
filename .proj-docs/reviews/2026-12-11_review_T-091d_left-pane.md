# Code Review — T-091d Duo 打開・橫左屏控件、分欄歌單欄、右屏細唱片機（CR-030 D220）

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/t-091d-left-pane` @ fc1141f；範圍 develop 222b3ad..HEAD；commit 1e524c7（`test:`）→ fc1141f（`feat:`），TDD 次序啱
- Tier：T2（新元件 + 由 HomeScene／BookletLayer 搬出 `useSwap`、三粒細掣；冇接入 App）　QA 鏈：player-holding（`held-tracks/*`、細唱片機）、player-dial（旋鈕 → liveTurn）、player-home（細掣）、player-core（`app/Split*`、`HomeSceneMarkup.test`）
- Design Origin：`mockup:_mockups_/iphone-duo/src/template.html`（SPLIT_CONTROLS 第 534–542 行、`gridHalo` 第 1505–1509 行、`showsColumn` 第 1517 行、`trackGrid()` 第 1531–1556 行、`panelMetrics()` 第 1557–1564 行、`scene()` part = 'deck' 第 2632–2645 行、part = 'controls' 第 2651–2659 行；DUO_CLOSED `KNOB_Y` / `BUTTON_Y` 第 399–400 行、`VERSION` 第 825 行）
- 總評：數值、砌法、次序逐個對過設計稿，全部對得上；手機零改變有證據（快照喺 refactor 前嘅 code 同 HEAD 都 7/7 pass、冇寫新快照；feat commit 冇掂測試）。搬動係逐字搬。1 條 🟡（左屏版本掣冇測試），6 條 🟢

## Hard Gates

all pass —— `npm run lint`（eslint + prettier）0；`npm run typecheck`（`tsc -b`）0；`npx vitest related --run <13 個改動檔>` 21 檔 252 個測試全綠，另外明確跑 `HomeSceneMarkup.test.tsx`、`duoSplit.test.ts` 等 7 檔 83 個全綠（冇跑 full suite / e2e）；coverage（related，`--coverage.include` 10 個新／改檔）：lines 100%、statements 98%、branch 81%（見 W-125）；冇新依賴

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 數值、次序、gridTop 條件同設計稿一致 |
| 安全性 | 20 | 20 | 冇 I/O |
| 可維護性 | 20 | 20 | 搬動抽得乾淨（MachineButtons、useSceneSwap） |
| 測試覆蓋 | 10 | 15 | W-125 |
| 性能 | 10 | 10 | 行同截字有 memo；播放時間更新唔重新量字 |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：✅ pass**

## 手機零改變同搬動（L2 驗證）

- `git show --stat fc1141f`：13 個 production 檔，0 個 `*.test.*` / `*.snap`；`git show --stat 1e524c7`：淨係測試
- scratch worktree checkout 1e524c7（develop 嘅 production code + 新測試）：新測試 15 個 fail（紅燈啱）；`HomeSceneMarkup.test.tsx` 7/7 pass、`git status` 乾淨（冇寫快照）；HEAD 再跑 7/7 pass → 手機 markup 逐字冇變
- `useSceneSwap` = 原 `HomeScene.useSwap` 逐字搬（`useFavouritesSwap`、`useMachineSwap` 參數、`fadingView(swapView(...))`、回傳一樣）；`MachineButtons` = 原 `BookletLayer` 嘅 `ChromeFade` + `SmallButtons` 13 個 prop 逐個一樣（`covered={view.listOpen || view.buttonsHidden}`、`onBooklet={booklet.press}`）；`fontsOf` 淨係加 `export`

## 數值核對（設計稿 → code）

- 旋鈕 (300, 1416)；三粒細掣 y 1056 / 1186 / 1316（x 同闔上・直）；螺絲淨係 (62, 62)、(62, 1490)；版本號 (1008, 118) —— 全部有測試
- 左屏次序：螺絲 → 版本掣 → 字母盤、感應、旋鈕、♥ → 細掣 → 歌單欄 → 資訊 —— 同 part = 'controls' 一樣
- 右屏：MachineDeck（heldGhost / 替身 / 唱臂）之後先畫細唱片機 —— 同 part = 'deck'（heldghost → machine → machineghost → armfade → mini）一樣；`covered`、`instant`、`onReturn`（`unlessFading` + `focusSpindleAfter`）同手機 TopGroup 一樣
- 分欄：x 74、right 820、size 26、pitch 50、numberW 52、11 × 3、widthCols 2、colGap 16、solidHaloFrom 1；`cols = ceil(shown / rows)`、`perCol = ceil(shown / cols)`、`colW = (right − x) / max(cols, widthCols)`、`y = top + pitch × (i % perCol + 0.5)`、`titleRoom = colW − numberW − colGap` —— 同 `trackGrid()` 逐條一樣；3 首歌 y 325 / 375 / 425、播緊 465 有測試
- `gridTop`：`(track || listOpen) && !holding && !dial.open ? 440 : 300` ＝ 設計稿 `(st.song || st.listShown) && !st.away && !(st.wheel > 0)`；B-150 ② 440 + 11 × 50 = 990 有測試
- 實色白邊：`SolidHalo` 用 `halo.colour` / `opacity`（#fff、0.5）＝ `GRID_SOLID_HALO`；歌號都有白邊（第一欄漸變）同設計稿一樣
- 飄落：stagger `min(60, 560 / n)` ＝ `PANEL_FLOAT`；token 嚟自 `MOTION.scene`；CSS 已有 `prefers-reduced-motion` 即時路徑

## 🟡 Warning

### W-125 `app/SplitControls.tsx` 第 41–49、64 行：左屏「版本號 ↔ 更新掣」冇測試

- **L1**：ai-dev-team PWA 檢查「update handler + 版本組件有 unit test」；plan T-091d 左屏包括版本號（設計稿 `updateButton(st)` 喺 part = 'controls'）。手機有 `HomeSceneUpdate.test.tsx`，左屏係新嘅 render 位，冇對應測試
- **L2**：coverage `SplitControls.tsx` branch 28.57%，未覆蓋第 41–64 行（`update &&` 同 `update ? null : <VersionText>` 嘅有更新嗰邊）；`SplitSceneControls.test.tsx` 冇一個測試傳 `update`
- **L3**：T-091f 接入 App 之後，Duo 打開・橫係更新嘅唯一入口；呢度壞咗（例如版本號同掣一齊出、`covered` 漏咗 booklet）冇測試會捉到
- 方案 A（推薦）：`SplitSceneControls.test.tsx` 加兩個測試：傳 `update={{ onApply }}` → 左屏有 `update-button`、冇 `version`，㩒掣 `onApply` 一次；冇 `update` → 冇掣（現有測試已有 version）。成本低
- 方案 B：抽 `VersionOrUpdate` 元件畀 TopGroup 同 SplitControls 共用，測一次；改動大啲，要再對手機快照

## 🟢 Suggestion / Observation

- S-820 `app/splitColumn.ts gridTop`：揀歌之後欄頂由 300 跳去 440 冇過場（同設計稿一樣，Duo QA 見到）。**要用戶決定**：A 維持設計稿（即跳）；B（推薦）欄整體 `translateY` 滑落，時長用 `config/motion.ts` token，`prefers-reduced-motion` 即跳，要先改 `template.html` 再 build；C 欄頂變就換 key 重新逐行飄落（用現有飄落，唔使新 token，但每次揀歌都飄會較嘈）
- S-821 `app/SplitScene.tsx`：左屏歌書／弧線歌單嘅層（設計稿 `layer` = 'book' / 'list' / 'bgKnob'、`splitListCover`），同手機 `useListOpener`（D127 先收歌單欄）／`useArcListHandlers`（`onSpindle`、收返過場、交 focus）喺分屏未接；`useBookletClosing` 已建但冇 BookletLayer。建議喺 plan T-091e 一行寫明要接嘅呢幾樣，同埋 D127 喺分屏要唔要（設計稿左屏係蓋層，唔係收欄）
- S-822 `components/held-tracks/GridRow.tsx`：冇單曲簡介（D201），同設計稿 `trackGrid()` 一樣；接受，唔使改
- S-823 `TrackGrid.tsx useCells`：`truncateLine` 留「…」實際量度嘅闊度，設計稿 `breakAt(title, size, titleRoom − size)` 留成個 1 em，所以可能多留約半個英文字；結果仍然喺 `titleRoom` 之內（有 colGap 16），同手機歌單欄（T-049）一致；接受
- S-824 `.claude/CLAUDE.md` QA 鏈表：新檔 `app/{SplitControls,SplitTrackGrid,splitColumn,MachineButtons,useSceneSwap}` 冇列明，預設落 player-core；plan 寫 player-holding / dial / home。建議 `splitColumn`、`SplitTrackGrid`、`useSceneSwap` 歸 player-holding，`MachineButtons` 歸 player-home，`SplitControls` 歸 player-core
- S-825 `useShownTitles.ts fontsOf`：而家畀 TrackGrid 由 hook 檔 import 一個純函數；將來可以搬去 `held-tracks/columnFonts.ts` 之類嘅純模組

## ✅ 做得好嘅地方

- 搬動前後用同一份手機 markup 快照守住，搬法逐字一樣，冇夾帶改動
- 左旋鈕驅動右碟疊、細唱片機返去、heldGhost、替身縮細都有跨屏整合測試
- `splitColumnView` 用 `useMemo` 隔開播放時間嘅更新，唔會每秒重新量字

## 修訂代碼

W-125 方案 A（`apps/player/src/app/SplitSceneControls.test.tsx`，`SplitScene` 要加 `update` prop 入 `scene()`）：

```tsx
// 有新版本（T-109）：左屏右上版本號變成更新掣（設計稿 updateButton(st)）
it('should turn the version into the update button when an update waits', () => {
    const onApply = vi.fn();
    const { container } = render(
        <StageContext.Provider value={fitSplitStage(876, 612)}>
            <SplitScene view={viewOf()} handlers={handlersOf()} measure={estimateTextWidth} update={{ onApply }} />
        </StageContext.Provider>,
    );
    const left = container.querySelectorAll('[data-part="pane"]')[2] as Element;
    expect(left.querySelector('[data-part="version"]')).toBeNull();
    fireEvent.click(left.querySelector('[data-part="update-button"]') as Element);
    expect(onApply).toHaveBeenCalledTimes(1);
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
  coverage: pass
  no_critical: pass
  security_scan: n/a
next_action: merge_develop
next_agent: quality-assurance
branch: "feature/t-091d-left-pane"
context: "T-091d left pane + right-pane mini turntable: knob (300,1416), buttons 1056/1186/1316, screws, version (1008,118), grid geometry/halo/gridTop 300/440 all match the mockup. Phone zero change proven (snapshot 7/7 at 1e524c7 pre-refactor code and at HEAD, no snapshot written; feat commit touches no tests); useSceneSwap/MachineButtons are verbatim moves. W-125 (left-pane update button untested) to fix as a test-only commit before QA or carry to backlog. S-820 grid top jump needs user decision (A keep / B slide with motion token, recommended / C re-float). S-821 layering + D127/arc handlers into plan T-091e. S-822..S-825 backlog."
```
