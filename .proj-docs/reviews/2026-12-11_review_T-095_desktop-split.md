# Code Review — T-095（CR-029 D218／D219）電腦、平板打橫套用 Duo 打開・橫

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/t-095-desktop-split` @ `c07c6ed`；範圍：`git diff 06583ce..HEAD`（`3aa31e1` test、`8bfd79c` feat、`c07c6ed` docs；`06583ce` = `origin/develop` merge-base）
- Tier：T2（播放端：摺位底色、viewport 來源、轉舞台 focus；Design Origin = `mockup:_mockups_/iphone-duo/src/template.html` 打開・橫 D220，摺位底色係用戶 2026-12-11 決定）
- 總評：三個改動都細、清楚、啱 CLAUDE.md 規則（冇 magic number、冇介面文字、函數 ≤ 30 行、版面數字照讀 `SPLIT_DECK`）。TDD 次序啱：`8bfd79c` 冇測試檔，`3aa31e1` 淨係測試；手機 `__snapshots__/` 同 `origin/develop` 一樣（`git diff origin/develop..HEAD -- apps/player/src/app/__snapshots__/` 冇輸出）。有一條 🟡：`useModeFocus` 喺「直度 →『請打直』→ 直度」呢條路徑交唔返 focus（同模組自己寫明嘅合約唔一致），Chromium 同 jsdom 都重現到。

## Hard Gates

all pass —— `npm run lint`（eslint + prettier）exit 0；`npm run typecheck`（`tsc -b`）exit 0；相關 unit test（`useModeFocus`、`AppSplit`、`SplitScene`、`useStageMode`、`viewportHeight*`、`useStageFit`、`PaneBackdrop`、`components/textures`、`HomeSceneMarkup`、`App*`）：22 files／148 tests passed。覆蓋率：`useModeFocus.ts` 每個分支（同名、icon、part、第一個 Tab 位、inert、冇失 focus、冇轉舞台）都有測試行到；其餘改動係細分支（預設值）。冇新依賴。版本：入 `develop`，播放端唔使升；冇 Worker 改動。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 20 | 25 | W-160 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | |
| 測試覆蓋 | 15 | 15 | 測試模型同 App 唔同（W-160 一併處理） |
| 性能 | 10 | 10 | S-895 唔扣分 |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）；建議 W-160 喺 QA 之前修，唔修都唔 block。

## 🟡 W-160 `apps/player/src/app/useModeFocus.ts:63-71` —— 直度 →「請打直」→ 直度：focus 跌咗冇交返

- **L1**：模組頭註解（同 commit message）寫明「『請打直』蓋住（inert）時唔郁，等返轉返嚟先交」；B-167／S-869 目標係轉舞台之後鍵盤用戶唔好失 focus（WCAG 2.4.3）。
- **L2**：`App` 喺 `portrait` 同 `rotate` 都 render `HomeScene`（`HomeStage` 淨係睇 `split`），「請打直」只係 `Stage` 加 `inert`，掣冇被拆走。Chromium（`/opt/pw-browsers/chromium`）實測：focus 中嘅 `<g tabindex=0>`，祖先設 `inert` 之後即刻 `focusout`、`activeElement` = body，拎走 `inert` 之後唔會返去。之後轉返 `portrait`：`lost.element.isConnected` 係 true → 第 69 行 `return`，focus 留喺 body。臨時 jsdom 測試（跑完已刪）：同 App 一樣 portrait／rotate 共用場景、rotate 時模擬 Chromium 嘅 blur，轉返 portrait 之後 `activeElement` = body，fail。電腦嘅觸發方法好平常：直度視窗拉闊過正方但未夠 1.43（例如 900 × 1000 → 1200 × 1000 → 返去）。
- **L3**：`useModeFocus.test.tsx` 嘅 `Scene` 用 `key={mode}`，rotate 都重建場景，所以測試睇唔到呢條路徑；`AppSplit` 新測試只行 split → rotate → split（場景有重建）。
- 方案 A（推薦）：交 focus 時，舊掣仲喺度又用得返（`isConnected && isButtonNow`）就 focus 返佢本身，否則先 `equivalentOf`；測試 `Scene` 改做同 App 一樣（`key` 只分 split／phone，rotate 淨係 `inert`），加一個 portrait → rotate → portrait case（rotate 時手動 `blur()` 模擬 focus fixup）。要同 S-893 一齊處理，否則用戶自己 blur 咗嘅掣都會被搶返。
- 方案 B：rotate 時都重建場景（`HomeStage` 加 `key`），沿用而家嘅「被拆走」邏輯。代價：直度 ⇄「請打直」每次重建 HomeScene（動畫、量字、hook 狀態重來），唔建議。

```ts
// 方案 A 示意（useModeFocus 入面）
const lost = last.current;
if (!lost || !focusDropped()) return;
const back = lost.element.isConnected && isButtonNow(lost.element); // 「請打直」拎走後舊掣用得返
const target = back ? lost.element : equivalentOf(lost.identity);
(target as SVGElement | undefined)?.focus({ preventScroll: true });
```

## 🟢 Suggestion／Observation

- S-893 `useModeFocus.ts:47-57` —— `last` 只喺 `focusin` 更新，用戶 focus 過一粒掣之後㩒空白位（focus → body）再轉舞台，focus 會被放返落新舞台同名嘅掣（臨時 jsdom 測試重現：blur 後 portrait → split，`activeElement` 唔係 body）。影響細（滑鼠之後 programmatic focus 通常唔出 focus ring），但同「冇 focus 就唔搶」唔一致。Chromium 喺拆走掣時都會出 `focusout`（實測，當時仲 `isConnected`），所以唔可以單靠 `focusout` 判斷；可以喺 `focusout` 排一個 microtask：到時掣仍然 connected、`isButtonNow`、`activeElement` 係 body → 用戶自己 blur，清 `last`（拆走／inert 嘅情況唔清）。修 W-160 方案 A 時必須一齊做。
- S-894 Plan T-095 行「QA 鏈」寫 `player-pwa（useStageMode）`：ledger 入面 `stage/useStageMode.{ts,test.ts}` 屬 `player-foundation`；按 S-796 改佢要連 `player-pwa` AC-14／15 重驗。建議改做「player-foundation（`PaneBackdrop`、`viewportHeight`、`useStageMode`；連 player-pwa 回歸）」。`useModeFocus` 歸 `player-core`（`src/app` 預設）合理。
- S-895 `stage/useStageMode.ts:22` —— 主畫面 app 而家 `useStageMode`、`usePhoneLandscape`、`useStageFit` 三個 snapshot 每次 render 都讀 probe 嘅 `getBoundingClientRect`；冇 layout 變動時唔會強制重排，影響可忽略，記低。
- S-896 `stage/PaneBackdrop.tsx:12` —— `left` 註解寫「≤ 0」但冇守；而家只有 `SplitDeck` 傳 `-SPLIT_DECK.dim.hinge`，可接受。
- 開發者提出嘅設計問題：S-890（Tab 先右屏，B-172）、S-891（左屏右邊一級淡色差，B-173）、S-892（暗層相接淺線，已併入 B-158 ③）—— 同意唔 block，交用戶睇截圖決定；S-892 係 T-091e 已有嘅現象，摺位底色冇令佢變差。（backlog 編號後來由 B-170／B-171 改做 B-172／B-173，避開 Duo branch 撞號）

## 核對過嘅位

- 摺位：右屏 `PaneBackdrop` 底色同幼紋由 x = −hinge 畫到 1080（闊 1080 + hinge），左屏不變；`PaneFrame side="right" spill` 唔裁，漸層照排喺屏上（伸出去嗰截用 pad），同用戶決定一致；版面數字冇改。
- viewport：`readViewportSize()` 係 `useStageMode`／`usePhoneLandscape`／`viewportKey` 唯一來源；分頁照用 `innerHeight`（唔整 probe）；standalone 時 1200 × 800／860 跳動唔會轉舞台（新測試）。
- focus：listener 有 cleanup；`focus()` 引起嘅 `focusin` 只寫 ref，唔 re-render，冇 loop；冇轉舞台、舊掣仲喺度、focus 唔喺 body 都唔郁；淨係 effect 入面掂 `document`，jsdom／SSR 安全；`isButtonNow` 排除 `inert`／`aria-hidden`，「請打直」下面唔會 focus；電視開住時 `useTvKeys` 之後再搶 focus，次序冇衝突。

## ✅ 做得好嘅地方

- 一個 viewport 來源解決 B-166 ②，有 standalone 跳動嘅回歸測試。
- `useModeFocus` 認掣次序（aria-label → data-icon → data-part → 第一個 Tab 位）實用，`aria-label` 跟狀態變（播放／暫停）都有後備。
- 測試、實作、文件三個 commit 分得清楚；backlog 更新完整。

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
next_action: invoke_qa
next_agent: quality-assurance
branch: "feature/t-095-desktop-split"
context: "T-095 reviewed (06583ce..c07c6ed). Gates pass (lint, tsc -b, 22 related files / 148 tests). TDD order ok (8bfd79c has no test files); phone __snapshots__ unchanged vs origin/develop. W-160 (recommended fix before QA, not blocking at 95): useModeFocus does not restore focus on portrait -> rotate -> portrait because HomeScene is kept and only made inert (Chromium blurs on inert; element stays connected so the hook returns early); test Scene uses key={mode} so it misses this path. Fix together with S-893 (focus put back after the user blurred to body). Backlog: S-894 plan chain for useStageMode is player-foundation (+player-pwa regression), S-895 probe reads x3 in standalone, S-896 PaneBackdrop left not guarded. Developer design questions S-890/S-891/S-892 non-blocking (B-172, B-173, B-158 ③; backlog renumbered from B-170/B-171). PR first line: Design Origin: mockup:_mockups_/iphone-duo/src/template.html"
blockers: []
```

---

# Re-review — W-160、S-893、S-894、S-896 同 S-892（用戶決定：成個舞台一塊暗層）

- 日期：2026-12-11（UTC）；範圍：`5e7bb35..2ada34b`（`24436dd` test、`be46ebb` fix、`e36a76a` docs、`2ada34b` docs）
- 總評：W-160 用方案 A 修好，連 S-893 一齊做；S-892 改做成個舞台一塊暗層，D221 嘅行為全部保留。冇新 🔴／🟡。

## Hard Gates

all pass —— `npm run lint` exit 0；`npm run typecheck`（`tsc -b`）exit 0；`npx vitest related --run` 改動嘅 9 個 source（`useModeFocus`、`SplitArcList`、`SplitListCover`、`SplitDeck`、`SplitBooklet`、`BookletParts`、`Booklet`、`PaneBackdrop`、`duoSplit`）：53 files／724 tests passed。TDD：`be46ebb` 冇測試檔，`24436dd` 淨係測試。手機 `__snapshots__/` 同 `origin/develop` 一樣（`git diff origin/develop..HEAD -- apps/player/src/app/__snapshots__/` 冇輸出）。`SplitScene.tsx` 149 行（≤ 150）；冇 magic number（新數值經 `SPLIT_SPAN` 由 `SPLIT` 計，放喺 `stage/layouts/duoSplit.ts`）；冇新介面文字。

## 上一輪項目

| ID | 結果 |
|----|------|
| W-160 | ✅ `targetOf`：舊掣 `isConnected && isButtonNow` 就 focus 返佢，否則 `equivalentOf`。測試 `Scene` 改用 `key` 分 split／phone，「請打直」淨係 `inert`，同 App 一樣；`useModeFocus.test` 同 `AppSplit.test` 都加咗 portrait → rotate → portrait 嘅 case（模擬 Chromium blur 同 microtask） |
| S-893 | ✅ `focusout` 排一個 microtask：掣仲喺度、用得、focus 喺 body，即係用戶自己放走，清 `last`。被拆走（commit 之後先行 microtask，到時已經唔喺度）同「請打直」（`inert`，`isButtonNow` false）都唔會清。listener 有 cleanup，冇 loop。有新測試 |
| S-894 | ✅ Plan 行同 CLAUDE.md chain 已更新（`SplitArcList` 歸 player-list） |
| S-896 | ✅ `Math.min(0, wanted)` 守住 `left`，有 `PaneBackdrop.test` |
| S-895 | 記低，唔使改 |

## S-892：成個舞台一塊暗層（`SplitArcList`、`BookletVeil` 嘅 `right`／`holeFrom`）

- 弧線歌單：舞台得一塊 `arc-veil`（右屏座標由 `−SPLIT_SPAN.rightPaneX` 畫到 1080，留唱片夾個窿），喺左屏控件上面、歌名下面。opacity 照用 `layout.list.veil`，同以前左屏 cover 嘅值一樣（兩個 layout 都由 `DUO_PANE` 繼承）；淡入淡出照用 `arc-list--in／--out` 入面嘅 `arc-veil`。CSS 冇改，所以減少動態效果嘅即時路徑不變。
- D221：`SplitListCover` 照舊喺最上面，透明（`fill="none"`、`pointer-events="all"`）、`aria-hidden`、冇 tabindex；㩒落去 = `onCloseList`（有收起過場）。喺左屏拖唔會捲歌單（新測試：拖完 listbox 冇變、`onFocusListTrack` 冇叫）。白字喺 cover 入面，喺暗層上面。Tab 照舊只停暗層一次「關閉歌單」。
- 歌書：一塊暗層由左屏 0 畫到 `SPLIT_SPAN.width`，左屏碟心唔開窿，右屏唱片夾經 `holeFrom`（`SPLIT_DECK` 加 `dx`）開窿；evenodd 個窿唔接觸控，所以播／停照㩒得（決定 5）。淡入淡出照用 `booklet--in／--out`。手機路徑：`shape` 冇傳，預設 `hole = true`、`right = DESIGN_WIDTH`，同以前 `{ hole: true }` 一樣。`DeckBookletVeil` 拆咗之後，Tab 一樣只停一次「關閉歌書」。

## 🟢 Observation（re-review）

- S-897 `app/SplitArcList.tsx`：歌號伸過摺位入左屏嗰截而家喺暗層上面，唔再壓暗，同設計稿唔同（開發者已記入 B-158，亦正喺度問緊用戶）。屬 Design Fidelity 偏差，但係 S-892 用戶決定帶出嚟、已經交用戶揀，所以唔 block。如果用戶要壓暗：A）左屏 cover 只喺歌號位補一塊同 opacity 嘅 clip 暗層（又會有接縫，唔建議）；B）歌號喺左屏嗰截用 `fill-opacity` 跟 `list.veil` 調暗。
- S-898 `app/useModeFocus.ts:93`：`targetOf` 回 `Element` 再 cast 做 `SVGElement | HTMLElement`；可以將 `targetOf` 嘅回傳型別改做 `HTMLOrSVGElement & Element`，就唔使 cast。細整理。

## Handoff receipt（re-review，取代上面嗰個）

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
next_action: invoke_qa
next_agent: quality-assurance
branch: "feature/t-095-desktop-split"
context: "Re-review 5e7bb35..2ada34b. W-160 fixed (option A: refocus the old control if connected and not inert; test Scene now keys split/phone only, portrait->rotate->portrait covered in useModeFocus.test and AppSplit.test). S-893 fixed (focusout microtask clears last focus on user blur; removal and inert are kept). S-894 and S-896 done. S-892 user decision: one dim layer over the whole split stage for the arc list (SplitArcList) and the booklet (VeilShape right/holeFrom); D221 kept (left tap layer paint-free, pointer-events all, aria-hidden, not a Tab stop, tap closes with transition, drag does not scroll, white text on top); opacity values and fade/reduced-motion CSS unchanged; phone path same as before. Gates pass (lint, tsc -b, vitest related 53 files / 724 tests). TDD order ok (be46ebb has no tests); phone __snapshots__ unchanged vs origin/develop. Observations: S-897 arc numbers crossing the hinge no longer dimmed (mockup deviation, user being asked; not blocking), S-898 cast in useModeFocus. QA: player-core, player-list, player-booklet, player-foundation (+player-pwa regression), player-skin; check hinge seam at 876x612 dpr 3 and 1920x1080. PR first line: Design Origin: mockup:_mockups_/iphone-duo/src/template.html"
blockers: []
```
