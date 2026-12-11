# Code Review — T-091e Duo 打開・橫弧線歌單、左屏暗位（D221）、左屏歌書（CR-030 D220）

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/t-091e-list-booklet` @ c2ff308；範圍 develop d127aa1..HEAD；commit 167f11b（`test:`）→ c2ff308（`feat:`），TDD 次序啱
- Tier：T2（新元件 `app/{SplitDeck,SplitListCover,SplitBooklet}`；共用件加 optional prop：`ArcVeil.left`、`BookletVeil.shape`、`Booklet.veilHole`、`plain.right`；`focusTrap` 行到最外層 svg；冇接入 App）　QA 鏈：player-list（`arc-list/*`、`TopLists`、`SplitListCover`）、player-booklet（`booklet/*`、`lyrics/*`、`focusTrap`、`SplitBooklet`、`splitBookClearance`）、player-core（`SplitScene`、`SplitDeck`、`SplitControls`）
- Design Origin：`mockup:_mockups_/iphone-duo/src/template.html`（`SPLIT_DECK.DIM_HINGE` 第 516 行、`SPLIT_BOOK` 第 524–533 行、`dimLayer()` 第 2165–2177 行、`splitListCover()` 第 2207–2211 行、`scene()` layer 第 2657–2660 行、`splitPanel()` 第 2698–2706 行、`splitMarkup()` 第 2870–2886 行、`openList()` 第 2960–2968 行）
- 總評：層次、暗層形狀、D221、D127 處理、focus 交接都同設計稿／手機一致；手機零改變有證據。3 條 🟡：兩條係設計稿數值喺播放端條件下嘅淨空缺口（要用戶決定），一條係讀屏見到兩粒「關閉歌單」。7 條 🟢

## Hard Gates

all pass —— `npm run lint`（eslint + prettier）0；`npm run typecheck`（`tsc -b`）0；`npx vitest related --run --project @r-gram/player <20 個改動檔> HomeSceneMarkup.test.tsx` 34 檔 386 個測試全綠（冇跑 full suite / e2e）；coverage（related）：新檔 `SplitBooklet`、`SplitListCover`、`SplitDeck`、`SplitScene` lines 100%，`focusTrap.ts`、`rollLayout.ts` lines 100%、branch 81–89%；冇新依賴；冇改 Worker（唔使升版本）

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 15 | 25 | W-130、W-131 |
| 安全性 | 20 | 20 | 冇 I/O |
| 可維護性 | 20 | 20 | 共用件只加 optional prop，預設 = 舊行為 |
| 測試覆蓋 | 15 | 15 | 兩屏整合、Tab／Esc／focus 返、紅燈證據齊 |
| 性能 | 10 | 10 | |
| 代碼風格 | 5 | 10 | W-132（a11y） |
| **總分** | **85** | **100** | |

**結果：⚠️ warn**

## 手機零改變（L2 驗證）

- `git show --stat c2ff308`：14 個 production 檔，0 個 `*.test.*` / `*.snap`；`167f11b` 淨係 6 個測試檔
- scratch worktree checkout 167f11b（develop 嘅 production code + 新測試）：新測試 28 個 fail（紅燈啱）；`HomeSceneMarkup.test.tsx` 7/7 pass、`git status` 乾淨（冇寫快照）；HEAD 再跑 7/7 pass
- 共用件預設值：`ArcVeil left = 0` → `M0 …H0z`（`px(0)` = 0，同舊字串一樣）；`BookletVeil shape = {}` → `hole = true`、`focusable = true`、`aria-hidden` 冇屬性、`pressable(onClose, false, true)` = 舊 `pressable(onClose)`；`Booklet veilHole ?? true`；`ArcTrackList veilLeft` undefined → 0
- `focusTrap.stageOf`：手機舞台冇巢狀 svg，`ownerSVGElement.ownerSVGElement` = null，即係原本嘅 `ownerSVGElement`
- `plainColumn` / `rollTextWidth`：`plain.right` 只喺 `SPLIT_BOOK` 有（`phone.ts:198`、`duoPane.ts:135` 冇），手機走返 `??` 右邊嘅舊公式

## 設計稿核對

- 右屏暗層：設計稿 `left = −DIM_SPILL` 再 clip 去 `x = −DIM_HINGE`（歌書／歌單冇 spill 圓）＝ code 直接用 `left = −dim.hinge`；中間留唱片夾窿 —— 一樣
- 左屏層次：歌書 = 左屏底色 + 旋鈕（`bgKnob`）→ 右屏唱機（壓暗）→ 歌書（`BOOK_NO_BG`、`DIM_NO_HOLE`）+ 白字頭 + 三粒細掣（`book`）；歌單 = 控件（`all`）上面再蓋 `splitListCover` —— 同 `splitMarkup()` 一樣
- D221：左屏暗層 `pressable(onClose)` 用 `arc.list.onCloseList`（同右屏一樣行 T-163 收起過場）；`should fire nothing else` 證明其他 15 個 handler 冇被叫
- D127：設計稿 `openList()` 明寫 `preview.posture === 'split'` 直接開；code `useListOpener(..., { hasColumn: false })` —— 結果啱，左屏歌單欄喺歌單開住時照留（`controlsSt('all')`）
- SPLIT_BOOK 數值：credits (74, 430)、plain (230, 1000, 620–1250)、虛擬碟心 (1230, 900)、arc r 1000 / 5.1° —— 一樣

## a11y（L2：scratch probe 數 render 出嚟嘅 aria）

- 歌書開住：Tab 停 暫停（唱片夾，決定 5）→ 關閉歌書（左屏）→ ♥ → i → MV → 模式；右屏暗層 `aria-hidden` + `tabindex -1`；旋鈕、♥ 收藏碟、細唱片機都 `aria-hidden` —— 啱；Esc、focus 返 i 掣有測試
- 弧線歌單開住：Tab 只喺右屏（唱片夾、關閉歌單、listbox）；Esc 收、focus 返碟面有測試；**但讀屏見到兩粒「關閉歌單」**（見 W-132）

## 🟡 Warning

### W-130 `stage/layouts/duoSplit.ts SPLIT_BOOK`：有時間標記歌詞第 4–6 格撞曲詞編監／旋鈕刻度、伸出屏外

- **L1**：plan T-091e「SPLIT_BOOK 淨空測試」+ T-091b／B-140「淨空測試逐屏跑」；手機 `bookletClearance.test.ts` 第 100 行起驗「見到嘅每一列（離框 ≤ visibleSteps 格）」，`splitBookClearance.test.ts` 只驗 ±3（`MOCKUP_ROWS`）
- **L2**：`SPLIT_BOOK` 繼承手機 `roll.visibleSteps` 6；用測試自己嘅公式（`rollRowPoint`、`rollTextWidth` 770）：k = 4 → (293, 551 / 1249)，上面嗰列喺曲詞編監（430–574）入面；k = 5 → (327, 469 / 1330)，右邊 1097 > 1080、下面嗰列離旋鈕 (300, 1416) 69 < 刻度 112；k = 6 → (369, 391 / 1409)，右邊 1139、撞旋鈕。`SplitBooklet` 喺 spill PaneFrame，唔會裁走
- **L3**：長歌詞捲動時，淡色列會疊住曲詞編監同旋鈕刻度、伸過摺位
- 方案 A（推薦）：`SPLIT_BOOK.booklet.lyrics.roll.visibleSteps: 3`（設計稿畫 ±3），`MOCKUP_ROWS` 改讀表值；數據改動、手機唔郁。要用戶確認「Duo 打開・橫歌書淨係睇到上下各 3 句」
- 方案 B：維持 6 格，歌詞層加 mask（上 = 最後一行曲詞編監下面、下 = 旋鈕刻度上面、右 = `plain.right`），同直身一欄嘅 `columnMask` 一樣頂底淡出；睇到嘅句數多啲，但要新 mask 同測試
- 方案 C：改設計稿 `SPLIT_BOOK_ARC`（例如 stepDeg 細啲）再抄返；要用戶先改 `template.html`

### W-131 `SPLIT_BOOK` credits 430 / plain.top 620：D201、D203 情況下撞字

- **L1**：D201（歌書左上有簡介，「第 nn 首」行下移）、D203（Favourites 有簡介單曲：曲詞編監成組下移 48）都係用戶已確認；手機 `bookletClearance.test.ts` 第 69–98 行有對應淨空，`splitBookClearance.test.ts` 兩個 it 註明唔包呢兩個情況
- **L2**：D201：`track.y 368 + note.pitch 38 = 406` > 第一行曲詞編監字頂 `430 − 26 = 404`（掂 2）；D203：移低後最後一行 `430 + 48 + 3 × 48 = 622` > 直身欄字頂 `620 − 30 = 590`；弧線 k = −3 字頂 ≈ 614 < 622
- **L3**：Favourites 入面有簡介嘅歌開歌書，曲詞編監同第一行歌詞重疊
- 方案 A（推薦）：`SPLIT_BOOK` 曲詞編監上移（例如 y 430 → 446，同手機一樣），`plain.top` 同 `BOOK_ARC.centreY` 跟住下移一個 credits pitch；D203 由手機淨空測試抄過嚟做 split 版。要先改設計稿 `SPLIT_BOOK`（用戶確認）
- 方案 B：只喺 `creditsLowered` 時歌詞欄頂同弧線中心下移一個 pitch（split 專用欄位）；唔使改設計稿常數，但多一條分支
- 方案 C：用戶接受（罕見：要 Favourites + 有簡介），寫入 backlog

### W-132 `app/SplitListCover.tsx` 第 260–271 行：讀屏見到兩粒「關閉歌單」，同埋暗層下面嘅歌單欄

- **L1**：D221「同手機暗層一樣」（手機只有一粒「關閉歌單」）；同一個 commit 嘅 `VeilShape.focusable` 註解定咗規則：「讀屏亦唔讀（唔好有兩粒一樣嘅『關閉歌書』）」，右屏歌書暗層有跟，左屏歌單暗層冇
- **L2**：scratch probe（render `scene({ scene: 'list' })`）：`getAllByRole('button', { name: '關閉歌單' })` = 2（右屏 `arc-veil` tabindex 0；左屏 `split-list-cover-veil` tabindex −1、冇 `aria-hidden`）；另外左屏 `TrackGrid`「APOLLO-18 的歌曲」list 同 3 個 listitem 喺暗層下面但冇 `aria-hidden`，同右屏 listbox 同名
- **L3**：VoiceOver 掃畫面會讀兩次「關閉歌單，按鈕」同兩份歌單
- 方案 A（推薦）：`SplitListCover` 嘅 rect 加 `aria-hidden`（同 `BookletVeil focusable: false` 一樣，最好抽 `pressable` + `aria-hidden` 成同一個 helper）；`SplitControls` 喺 `view.listOpen` 時成組 `aria-hidden`（左屏全部壓暗、冇嘢可以讀）。測試：`getAllByRole('button', { name: '關閉歌單' })` 長度 1、`queryByRole('list', { name: /的歌曲/ })` null
- 方案 B：只加 rect 嘅 `aria-hidden`，歌單欄留畀讀屏（當「背景資料」）；改動最細，但兩份同名歌單仍然會混淆

## 🟢 Suggestion / Observation

- S-830 `lyrics/rollLayout.ts rollTextWidth`：用 `plain.right` 做框列（k = 0）嘅右邊，其他列起點右移、右邊會過 1000（k = 3 → 1035）。設計稿冇寫弧線行闊（佔位歌詞短），係開發者自己讀法；接受。採用 W-130 方案 A 之後 ±3 都喺 1080 入面；想更穩可以逐列 clamp 去 `plain.right`（設計稿 `longLyrics` 嘅 `limit` 做法）
- S-831 `app/SplitBooklet.tsx infoClass`：頭部用手機 `booklet-info--in/out`，設計稿係 `lid-info-in`（cardIn 0.4s、上移 24、delay 0.06s）/ `lid-info-out`（0.24s）。**要用戶決定**：A（推薦）維持手機過場（共同 token、已有 reduced-motion 路徑、跟「功能同手機一樣」）；B 跟設計稿加 `lid-info` class 同 motion token，下一個 QA 截圖比對
- S-832 歌書開住時左屏旋鈕旁邊嘅 ♥（收藏碟入口）喺暗層下面見到（設計稿 `knob(st)` 一樣畫）；已 `aria-hidden`、㩒唔到；接受
- S-833 弧線歌單 r 476：歌號 x = 305 − 476 = −171，過咗摺位 75 再入左屏約 96，被左屏暗層壓暗（設計稿同一個次序，照抄）；QA 真機睇，覺得礙眼先考慮縮 `SPLIT_DECK.arc.r` 或者左屏暗層喺歌單時唔蓋右邊嗰截
- S-834 摺位接縫：右屏暗層去到 `−hinge`、左屏暗層去到左屏右邊，兩塊 80% 喺同一條線相接；縮放後可能見到抗鋸齒細線（設計稿同樣做法，W-115）。QA 截圖（876 × 612、dpr 3）確認，有線先考慮重疊 1 單位或者摺位改由其中一塊蓋
- S-835 `app/SplitScene.tsx`：D127 喺分屏唔用係跟設計稿 `openList()`；建議喺 plan T-091e 行／Functional Spec D127 補一句「打開・橫：歌單欄喺左屏，㩒碟面直接開」，免得之後當漏咗
- S-836 `.claude/CLAUDE.md` QA 鏈表：`app/{SplitDeck,SplitListCover,SplitBooklet}`、`splitBookClearance.test.ts` 未列明；建議 `SplitListCover` 歸 player-list、`SplitBooklet` 同 `splitBookClearance` 歸 player-booklet、`SplitDeck` 歸 player-core

## ✅ 做得好嘅地方

- 共用件全部用 optional prop 擴展，預設值逐字等於舊 markup，快照前後都 7/7
- 兩屏 Tab 兜圈（`stageOf`）、Esc、focus 返 i 掣／碟面都有整合測試；歌書右屏暗層主動 `aria-hidden` 避免重複
- 開發者自己列出淨空缺口（W-130、W-131 嘅來源）而唔係偷偷改數

## 修訂代碼

W-132 方案 A（`apps/player/src/app/SplitListCover.tsx`）：

```tsx
<rect
    data-part="split-list-cover-veil"
    className="arc-veil"
    /* …x / y / width / height / fill / opacity 不變… */
    // 同一個歌單嘅第二塊暗層：淨係畀手指㩒，讀屏唔讀（右屏已有「關閉歌單」）
    aria-hidden
    {...pressable(onClose, false, false)}
/>
```

`apps/player/src/app/SplitScene.tsx` LeftPanes：

```tsx
<PaneFrame side="left">
    {/* 弧線歌單開住：左屏全部壓暗（D221），讀屏唔讀底下嘅控件 */}
    <g aria-hidden={view.listOpen || undefined}>
        <SplitControls … />
    </g>
</PaneFrame>
```

W-130 方案 A（`apps/player/src/stage/layouts/duoSplit.ts`，要用戶確認）：

```ts
booklet: {
    ...booklet,
    lyrics: {
        ...booklet.lyrics,
        plain: { … },
        // 設計稿打開・橫歌書畫框上下各 3 句；再遠會撞曲詞編監、旋鈕刻度、出屏（W-130）
        roll: { ...booklet.lyrics.roll, visibleSteps: 3 },
    },
},
```

## Handoff receipt

```handoff-receipt
protocol: 1
status: warn
score: 85/100
stage: T2
ledger: n/a
hard_gates:
  lint: pass
  type_check: pass
  tests: pass
  coverage: pass
  no_critical: pass
  security_scan: n/a
next_action: fix_warnings
next_agent: developer
branch: "feature/t-091e-list-booklet"
context: "T-091e arc list + D221 left cover + left-pane booklet. Layering, hinge dim, D221 (nothing else fires), D127 skip in split (mockup openList posture split), Tab/Esc/focus return all correct. Phone zero change proven (HomeSceneMarkup 7/7 at 167f11b pre-change code and at HEAD, no snapshot written; feat commit touches no tests; new props default to old markup; focusTrap identical without nested svg; plain.right only in SPLIT_BOOK). W-132 (two '關閉歌單' buttons for screen readers + left grid readable under dim) fix now, option A. W-130 (roll visibleSteps 6: rows 4-6 hit credits/knob scale, cross 1080) and W-131 (D201/D203 credits overlap) need user decision: recommend W-130 A visibleSteps 3 per mockup, W-131 A move credits/lyrics per mockup update. S-830..S-836 backlog/QA (S-831 head animation needs user pick, recommend keep phone)."
```
