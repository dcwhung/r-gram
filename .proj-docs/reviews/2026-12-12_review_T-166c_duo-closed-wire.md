# Code Review — T-166c（CR-030 D220）Duo 闔上・直接入 App

- 日期：2026-12-12（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/t-166c-duo-closed-wire` @ `8fefca1`；範圍：`git diff 1587796..HEAD`（`18958c2` test、`5ca227d` feat、`8fefca1` docs；`1587796` = `origin/develop` = merge-base）
- Tier：T2（播放端：App 揀舞台同版面、電視擺位、Preload 旗幟；Design Origin = `mockup:_mockups_/iphone-duo/src/template.html` 闔上・直 `DUO_CLOSED`、`tvFit()`；`realistic.js` `tvHit()`）
- 總評：改動同 Plan v1.37 T-166c 行（連 T-166b 交落嘅 W-171、B-174 ①②、tvFit／44pt）一致。`App` 由 `split` boolean 改跟 `StageMode`，`sceneLayout.ts` 只揀表、冇數字；手機同打開・橫嘅路徑輸出不變；電視擺位同設計稿 `tvFit()` 一樣。冇 🔴／🟡。W-171 會改打開・橫 Preload 旗幟嘅樣，等用戶睇過，唔 block。

## Hard Gates

全部 pass：
- `npm run lint`（ESLint + Prettier）：exit 0
- `npm run typecheck`：exit 0
- `npx vitest related --run`（10 個改動源檔）：157 files／2142 tests passed；另外直接跑新測試同 `AppSplit`、`AppPwa`、`HomeSceneMarkup`、`AppWarmup`、`AppMv`、`bleedClearance`、`fitSplitStage`：15 files／192 tests passed
- 覆蓋率：`tvPlacement` 有 tvFit 同冇 tvFit 兩條路；`sceneLayout`／`preloadLayout` 三種模式都有行；`useTvRisen` 三條分支都有測試
- 冇新依賴；冇改 Worker；入 `develop` 唔使升播放端版本

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-911 唔扣分 |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | S-913 唔扣分 |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）

## 核對過嘅位

- **TDD 次序**：`18958c2` 只改測試檔（9 個，連 `fitPaneStage.test` 併入 `fitStage.test`）；`5ca227d` 冇改測試檔。喺獨立 worktree checkout `18958c2` 跑新測試：18 fail／83 pass，fail 全部係新斷言（1552 舞台、closed 模式、tvFit、44pt、旗幟設計高度），紅燈係真。`useTvRisen.test` 喺舊實作都過（舊實作用 `!==` 比較，換成字串照樣分得出有冇變），只係型別唔啱，屬預期。
- **手機零改變**：`git diff origin/develop -- apps/player/src/app/__snapshots__ AppSplit.test.tsx AppPwa.test.tsx HomeSceneMarkup.test.tsx` 冇輸出，全部照過。`tvTransform` 冇縮放就淨係出 `translate(x y)`，同舊字串一樣；`TvScreen` 手機路徑 `place.x + picture.x × 1` = 舊 `tv.x + picture.x`；`FlagCanvas` 手機 `heightUnits − extraUnits` = 1920，同舊預設一樣（`FlagCanvasScene.test` 鎖住）。
- **打開・橫唔受電視改動影響**：`SPLIT_TV` 由 `PHONE_LAYOUT` 展開，冇 `tvFit`，所以 `tvPlacement` 行返舊路；`duoSplit.ts` 嘅 `SPLIT_BOOK.tvFit` 唔經 `<Tv>`。
- **tvFit 對設計稿**：`template.html` 765–769 行電視喺 (tv.x, 0) 畫，再 `translate(TV_FIT) scale`；`tvPlacement` = `(tvFit.x + tv.x × s, tvFit.y + extra, s)`，等價（extra 喺 scale 外面加，啱，因為 extra 係舞台單位）。升起距離 `rise` 1090 同設計稿 `@keyframes tvRise` 一樣，套喺縮放組外面，同設計稿 `<g class="tv-rise">${tvFit()}</g>` 一致。
- **44pt 感應範圍、會唔會重疊**：`hitSizeUnits(DUO_PANE)` = 44 × 1080 ÷ 426 ≈ 111.55，÷ 0.92 ≈ 121.25 電視單位；▶ ❚❚ ■ 掣距 122，即係唔重疊，淨低 0.75 單位。`TvFit.test` 有斷言 width ≤ 掣距。旋鈕 y 300／520 相距 220，hitR ≈ 60.6，唔重疊。466 × 678 嘅 unit 大啲，舞台上約 48pt。設計稿 `tvHit()` 有 `min(…, pitch)` 上限，App 冇，靠測試鎖住（見 S-912）。
- **轉機保留狀態**：`HomeStage` 喺 portrait／closed／rotate 都係同一個 `HomeScene`，只換 `layout` prop，唔會 remount；狀態全部喺 `useBoot`。`AppClosed.test` 行 闔上・直 → 闔上・橫（inert）→ 打開・橫 → 闔上・直，播放（plays 次數不變）、MV（`tv--risen`、冇重播）、歌書、歌單都保留。
- **Focus**：`shownStage` 只摺 `openPortrait`（B-174 ②）。portrait ⇄ closed 唔會 remount，所以 focus 唔會跌；`useModeFocus` 只喺 focus 喺 body 先郁，唔會誤搶。closed ⇄ split 有測試確認 focus 去返同一粒「觀看 MV」。
- **`Stage` 收 `mode`**：`rotate` 而家傳 `rotate` 入 `useStageFit`，`FIT_FOR.rotate` 都係 `fitStage`，同以前傳 `portrait` 一樣。`openPortrait` 喺 `useFocusedStageMode` 已摺成 `portrait`，所以唔會出現「1546 舞台配手機表」。
- **B-174 ①**：`designFit` export 咗，`fitSplitStage` 改用佢，數值同舊 `SPLIT_DESIGN_FIT` 一樣；註解補完。
- **規則**：`sceneLayout.ts` 只揀表冇數字；`UNSCALED = 1` 有名；函數長度、檔案長度過 ESLint；冇新介面文字；冇新過場時長。

## 🟢 Suggestion／Observation

- S-911 `stage/layouts/bleedClearance.test.ts:77` `tvToStage` 同新 `components/tv/tvPlacement.ts` 係同一條換算，各寫一次；建議測試改用 `tvPlacement`，以免日後兩邊唔同步。
- S-912 `components/tv/tvPlacement.ts` `tvHitUnits`：設計稿 `tvHit()` 有掣距上限，App 冇；而家淨 0.75 單位，靠 `TvFit.test` 鎖住。日後加更細嘅 `tvFit.scale`（例如打開・直機蓋電視）可能會撞，到時再決定加唔加上限。
- S-913（Observation，非今次引入）：`VinylLayerWarmup` 喺打開・橫仍然用手機表預砌（`sceneLayout('split')` = 手機）；如果打開・橫右屏碟嘅 raster 大細同手機唔同，預砌唔會命中，第一次轉碟可能頓。屬 T-091f 開始已經係咁，建議入 backlog，用效能量度確認先決定。
- Observation（W-171，等用戶決定）：打開・橫 Preload 旗幟透視中心由 960 改做舞台正中（755 ÷ 2 + extra ÷ 2），logo 位置同透視會變。設計上啱（設計稿每個舞台用自己嘅高度），但係肉眼睇得出，要用戶睇截圖確認。

## ✅ 做得好嘅地方

- 揀表集中喺 `sceneLayout.ts`，`App`、Preload、預砌黑膠共用，唔會三處各自判斷。
- `tvPlacement` 一個純函數管晒機身、片、感應範圍，手機路徑輸出逐字不變。
- 轉機來回嘅測試覆蓋播放、MV、歌書、歌單同 focus，正正係呢個任務最易出事嘅位。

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
findings:
  critical: 0
  warning: 0
  suggestion: [S-911, S-912, S-913]
pending_user_decisions: [W-171 (open-landscape Preload flag perspective centre)]
next_action: qa
context: "T-166c 冇 🔴／🟡；TDD 紅燈經 worktree 實測（18 fail）；手機快照、AppSplit、AppPwa 不變且照過；tvFit 同設計稿一致，44pt 感應範圍 121.25 < 掣距 122。W-171 等用戶睇打開・橫 Preload 截圖，唔 block。QA 鏈：player-core（App、sceneLayout、useModeFocus）、player-foundation（Stage、fitStage）、player-startup（FlagCanvas、Preload）、player-mv（tvPlacement、Tv、TvScreen、TvButtons、TvKnob、useTvRisen）"
```
