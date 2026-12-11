# Code Review — T-164（CR-028）♥ 碟換碟先淡出再換

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`fix/t-164-fav-swap-order`；範圍：`git diff 63648ce..HEAD`（`fa0ab8f` test、`3e612d5` fix）
- Tier：T2（播放端過場次序；冇新 className／版面，Design Fidelity 只核對同設計稿 `swapAlbum` 嘅次序）
- 總評：主路徑（播緊／暫停、字母盤收埋、去 ♥ 碟或者由 ♥ 碟返去）同設計稿一致，減少動態效果即時，重用 `useDelayedAction` 乾淨。有一個 🟡：淡出期間其他動作冇擋，而換碟喺計時完先用「當時」嘅狀態 toggle，㩒 ♥ 再㩒細唱片機會返錯碟（W-109，已重現）。

## Hard Gates

all pass —— `eslint` + `prettier --check`（4 個改動檔）exit 0；`npm run typecheck`（`tsc -b`）exit 0；`npx vitest related --run HomeScene.tsx useFavouritesSwap.ts`：13 files／142 tests passed。新 hook 兩個分支（等／即刻、減少動態效果）同 `fadingView` 真／假都有測試行到。冇新依賴。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 20 | 25 | W-109 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | |
| 測試覆蓋 | 15 | 15 | W-109 嘅互動未有測試（同一個 finding，唔重複扣） |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）。按規則係 pass；W-109 改動細（幾行），建議入 PR 之前一齊修。

## 🟡 W-109 淡出期間其他動作冇擋，換碟用計時完嗰刻嘅狀態 toggle

- 位置：`apps/player/src/app/useFavouritesSwap.ts:20-23`、`apps/player/src/app/HomeScene.tsx:47-59, 86, 101`
- L1：設計稿 `ACTIONS.favourites`（`template.html` 約 3453）喺㩒 ♥ 嗰刻就計好目標碟，`swapAlbum` 期間 `live.swapping` 擋住 `list` 同 `back`（細唱片機）；T-164 驗收「淡出完先換碟」、「期間再㩒唔理」。
- L2：臨時測試（真 `stageReducer` + `homeView` + `HomeScene`，跑完已刪）：拎住 ♥ 碟（載入 apollo-18、播緊）→ 㩒 ♥ → 320 ms 內㩒細唱片機 → 即刻返 apollo-18 → 計時完 `toggleFavourites` 見到唔係 ♥ 碟 → **又換返去 ♥ 碟**。`develop` 上面同一串㩒法嘅結果係 apollo-18（♥ 即刻返去，細唱片機冇嘢做），所以係今次引入嘅 regression。
- L3：同一原因，淡出期間㩒碟面（開弧線歌單）會令 `toggleFavourites` 喺 `list` 場景被 reducer 吞咗，♥ 冇咗；設計稿就係擋住歌單。
- 影響：兩下快㩒（320 ms 內）最後停喺用戶冇揀嘅碟；細唱片機淡出、focus 交咗畀唱片夾，之後又縮去細唱片機。
- 方案 A（推薦，跟設計稿）：`fading` 期間擋住細唱片機（`onReturnToLoaded`）同開歌單（`opener.openList`），例如 `useSwap` 回傳 `fading`，`Machine` 包一層「淡出緊就唔理」。改動細，`HomeScene.tsx` 而家 139 行，有位；加一條 HomeScene 測試（㩒 ♥ 再㩒細唱片機，計時完只叫一次 `onFavourites`、冇叫 `onReturnToLoaded`）。
- 方案 B：㩒 ♥ 嗰刻計目標碟，計時完 dispatch「去指定碟」而唔係 toggle；或者其他舞台動作發生時 `cancel()` 等緊嘅換碟。更穩陣，但要加 action 或者將 `cancel` 接去多個 handler，改動大過 A，而且同設計稿「期間唔理」唔同。

## 🟢 Suggestion／Observation

- S-759 `apps/player/src/app/HomeScene.test.tsx:129-144` —— 只測咗「冇拎住、去 ♥ 碟」；由 ♥ 碟返去（拎住、`machine-grow` 方向）同暫停狀態冇 HomeScene 層測試，hook 層已覆蓋，可補一條。
- S-760 `apps/player/src/app/useFavouritesSwap.ts` —— 新檔唔喺 CLAUDE.md 任何 chain 列明（預設落 `player-core`）；Plan 寫 QA 鏈 `player-favourites`、`player-holding`，建議加入 `player-favourites` 嘅檔案清單同 frozen plan。
- S-761 `apps/player/src/app/stageReducer.ts:93-100`（舊有）—— 喺 ♥ 碟而 `previousAlbumId` 係 `null` 時 `toggleFavourites` 冇嘢做；而家會白白淡出 320 再淡入（設計稿有後備碟）。好罕見，入 backlog。
- Observation：淡出期間㩒住旋鈕開字母盤，換碟會喺字母盤開住時先發生；設計稿 `wheel` 都冇擋，一致，唔使改。

## 核對項目

| 項目 | 結論 |
| --- | --- |
| 先淡出後換 | `fadingView` 將 `armHidden`／`buttonsHidden`／`songHidden` 設 true（ChromeFade 320，`MOTION.scene.chromeFadeMs`，冇寫死毫秒），計時完同一個 callback 入面 `setPending(false)` + dispatch，React 批次 → 同一格開始 `useMachineSwap` 縮／放；細掣隨即淡入，同設計稿（換完 60 ms 淡入）一致 |
| 期間再㩒 ♥ | `useDelayedAction` 一次一個計時，有測試 |
| 冇碟載入／字母盤開住 | `fadesFirst = loadedAlbumId !== null && !dial.open` → 即刻；字母盤開住唱臂細掣本身已收，符合 Spec「字母盤收埋」 |
| 減少動態效果 | `durationFor` = 0 → 即刻，有測試 |
| Focus | ♥ 掣唔喺 ChromeFade 入面，淡出期間 focus 留喺 ♥；隱藏嘅細掣 `pointer-events: none`、`aria-hidden` |
| 鎖屏／播放 | `toggleFavourites` 只改舞台（`viewAlbumId`），Media Session、隊列跟 playback store，唔靠即時 dispatch；慢 320 ms 冇影響 |
| Unmount | `useDelayedAction` unmount 時清計時 |
| TDD 次序 | `fa0ab8f` 只有測試檔，`3e612d5` 冇掂測試檔 |
| 寫 code 規則 | 函數長度、檔案 ≤ 150 行（139）、motion token、冇新介面文字；ESLint 過 |
| 版本 | 只改播放端、入 `develop`，唔使升版本 |

## 做得好嘅地方

- 重用 `useDelayedAction`（同歌書、歌單收起同一套），冇自己再寫計時。
- `fadingView` 純函數疊喺 `swapView` 之後，次序清楚。

## 修訂代碼（W-109 方案 A 示意）

```tsx
// HomeScene.tsx — useSwap 回傳 fading；Machine 入面：
const { swap, view, onFavourites, fading } = useSwap(shown, handlers.onFavourites);
// W-109：♥ 淡出緊（換碟之前）唔接受返細唱片機、開歌單（設計稿 live.swapping）
const unlessFading = (action: () => void) => () => {
    if (!fading) action();
};
// onReturnToLoaded={focusSpindleAfter(unlessFading(handlers.onReturnToLoaded))}
// handlers={{ ...handlers, onOpenList: unlessFading(opener.openList), onFavourites }}
```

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
branch: "fix/t-164-fav-swap-order"
context: "T-164 main path matches mockup swapAlbum; W-109 (press ♥ then mini turntable within 320 ms ends on Favourites, reproduced) should be fixed before PR (small, plan A); QA chains player-favourites, player-holding; S-759..S-761 to backlog"
```
