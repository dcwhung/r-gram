# Code Review — T-163（CR-028，D216）收弧線歌單過場

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/cr-028-list-close`；範圍：`git diff 802f9ed..HEAD`（`a993f5e` test、`ac5038a` feat）
- Tier：T2（播放端過場行為；有 `*.tsx`／`*.css` 改動，Design Origin = `mockup:_mockups_/home-turntable`（第 28 版，用戶 2026-12-11 確認））
- 總評：同設計稿第 28 版 `closelist`／`list-closing`／`list-info-out` 逐點一致；重用 `useDelayedAction`，寫法同 `useBookletClosing` 對稱；減少動態效果即時收、收完先交 focus 都有測試。一個 🟡：▶（㩒唱片夾）收緊期間唔播冇測試。

## Hard Gates

all pass —— `npm run lint`（eslint + prettier）exit 0；`npm run typecheck`（`tsc -b`）exit 0；diff 相關 11 個測試檔 288 passed（`HomeScene`、`useListClosing`、`arc-list/*`、`motion`、`tokens`、`TopGroup`、`AppList`）。Coverage（`HomeScene.test` + `useListClosing.test`）：`useListClosing.ts`、`useArcListHandlers.ts` 100％（full，報告略去）；`ArcTrackList.tsx` 行 100％；`TopGroup.tsx` 行 91.7％。冇新依賴。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | |
| 測試覆蓋 | 10 | 15 | W-108 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical；W-108 建議喺同一 branch 補測試）

## 核對項目（L2 證據）

| 項目 | 結論 |
| --- | --- |
| 時長 token | `MOTION.scene.listVeilOutMs` 240／`listLineFoldMs` 220／`listCloseMs` 240 = 設計稿 `template.html:744-746`；`tokens.css` 加 `--motion-scene-list-veil-out`／`-line-fold`，`tokens.node.test` 對數；`listCloseMs` = 兩者最大值有測試 |
| Keyframe | `arc-fade-out`、`arc-line-fold`（`to { rotate(var(--spread)); opacity: 0 }`）= 設計稿 `veilOut`／`lineFold`（`template.html:321,329`）；`ease`／`ease-in` 同設計稿 296-297 行一致；app 用 `forwards`、設計稿 `both`，冇 delay 時效果一樣 |
| 減少動態效果 | 收起 CSS 全部喺 `@media (prefers-reduced-motion: no-preference)` 入面；`useDelayedAction` 經 `durationFor` = 0 即刻收，`closing` 唔會變 true（hook 測試 + HomeScene 測試）；`list-info-ghost` 照舊 `display: none` |
| 收緊期間 | 再㩒暗層／Esc：`useDelayedAction.run` 等緊唔理（測試）；listbox Enter：`unlessClosing` 擋（測試）；㩒唱片夾：`unlessClosing(handlers.onSpindle)` 擋（**冇測試，W-108**）；= 設計稿 `closelist` 同 `playpause` 嘅 `live.listClosing` 檢查（`template.html:3475,3481`） |
| 收完先收 + focus | `finish` = `opener.closeList(handlers.onCloseList)`，計時完先叫，所以 S-074 focus 交返碟面喺真正收之後；舊測試加 `advanceTimersByTime(listCloseMs)` 係行為改動所需，合理 |
| 外因收埋 | `open` 變 false → `cancel()`，唔會遲咗再叫 `onCloseList`（hook 測試）；`closing = open && pending` 避免收埋嗰格仲當收緊 |
| 左上資訊 | 收緊時 `list-info-out` + 黑字 ghost 墊底 = 設計稿 `template.html:2953-2955`（`listOpen \|\| listClosing` 都出 ghost） |
| TDD 次序 | `a993f5e` 只改測試檔；`ac5038a` 冇掂測試檔；test commit 時 `useListClosing` 未存在，typecheck fail 屬 CLAUDE.md 容許 |
| 寫 code 規則 | `.ts` 函數 ≤ 30 行、`.tsx` 檔 ≤ 150 行（HomeScene 133、TopGroup 108）；冇 magic number；冇新介面文字（i18n 唔適用） |
| 版本 | 冇掂 `apps/api`、`packages/catalog`；PR 去 `develop`，播放端唔使升 |
| Design Fidelity | className `arc-list--out`、`list-info-out` 跟設計稿意思（設計稿用 `list-closing`／`list-dim`／`list-line`，app 早已有自己對應名 `arc-list--in`／`arc-veil`／`arc-line`，屬既有對應，唔係改名）；冇 hex、冇 inline SVG |

## 🟡 Warning

### W-108 ▶（㩒唱片夾）收緊期間唔播冇測試

- 位置：`apps/player/src/app/useArcListHandlers.ts:35`（`onSpindle: unlessClosing(handlers.onSpindle)`）；`apps/player/src/app/HomeScene.test.tsx`「HomeScene arc list closing」
- L1：Plan T-163 驗收「期間再㩒、▶ 冇反應」；Functional Spec D216「期間唔接受再㩒同 ▶」。
- L2：`HomeScene.test.tsx` 入面 `onSpindle` 只喺 289-301 行（舊有、同收緊無關）出現；新 describe 只測 Enter。拎走 `unlessClosing` 包裝，diff 入面冇一個 assertion 會變（`unlessClosing` 嘅分支由 `onPlayListTrack` 已經行晒，所以 coverage 100％ 都睇唔到）。
- L3：㩒唱片夾係觸控用戶播揀中嗰首嘅主要途徑（Enter 只係鍵盤），將來重構 `HomeScene` 嘅 handler 接駁好容易漏咗包裝而冇測試發現。
- 方案 A（推薦）：喺「should ignore a second close and playing while the list closes」加一步：㩒暗層後 `fireEvent.click` 唱片夾（`data-part` 同 289-301 行一樣），`expect(handlers.onSpindle).not.toHaveBeenCalled()`；收完後再㩒一次應該叫到（證明只係暫時擋）。成本最低，鎖住接駁。
- 方案 B：為 `useArcListHandlers` 加獨立 `renderHook` 測試（closing 時 `onSpindle`／`onPlayListTrack` 唔叫、唔 closing 時叫）。隔離較好，但測唔到 `HomeScene` 有冇真係用 `arc.onSpindle`。

## 🟢 Suggestion／Observation

- S-756 `apps/player/src/app/TopGroup.tsx:35`、`components/arc-list/ArcTrackList.tsx:31` —— `listClosing?`／`closing?` 係 optional，但同層嘅 `entering`、`collapsing` 係必填；改必填可防將來漏傳（漏傳 = 冇收起動畫但仍然等 240ms）。
- S-757 `apps/player/src/app/HomeScene.test.tsx:657,677` —— 呢條測試自己 `vi.useFakeTimers()`／`vi.useRealTimers()`；assertion fail 時唔會還原 real timers，會拖累同 describe 後面嘅測試。可搬去 `afterEach` 或者用 `try/finally`。
- S-758 （Observation）收緊 240ms 期間拖動／滾輪仍然捲歌單（`onFocusListTrack` 冇擋），設計稿亦冇擋；行嘅位置變同 fold 動畫重疊，視覺影響細，唔使改。

## 做得好嘅地方

- `useListClosing` 同 `useBookletClosing` 結構一致，連「收埋咗嗰格唔算收緊」嘅細節都對齊；重用 `useDelayedAction` 冇重複計時邏輯。
- `listMotion: 'in' | 'out' | null` 一個值驅動 ghost、白字 class、歌單 class，冇兩個 boolean 撞埋。
- CSS 測試逐條核 selector 喺 reduced-motion query 入面兼用 token。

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
  coverage: "100%"
next_action: invoke_developer
next_agent: frontend-developer
branch: "feature/cr-028-list-close"
context: "T-163 pass 95; fix W-108 as one test-only commit (spindle tap ignored while arc list closes), then QA S1 chain player-list; S-756..S-758 to backlog"
```
