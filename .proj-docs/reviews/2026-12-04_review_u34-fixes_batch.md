# Batch Review: 2026-12-04, U-34 iPhone 檢查三個修正

- 日期：2026-12-04 16:40 UTC
- 審閱者：Code Reviewer（獨立；冇寫過呢啲 code）
- 目標：`claude/happy-maxwell-98i586` `27b802a..56e75d3`（`apps`、`.claude`）
  - A：`fix/player/texture-preload`：merge `4032ba8`（test `fae86f5` → fix `1f45631`），docs `1f8e5aa`
  - B：`fix/player/dial-disc-line`：merge `431069c`（test `29519d8` → fix `03712b9`）
  - C：`fix/player/tv-rise-focus`：merge `56e75d3`（test `f09e5d3` → fix `1e703e7`；test `78dbbdf` → fix `8a93c14`）
- 依據：用戶 U-34 回報；FS US-001（Preload）、US-007（MV 電視）；T-150 效能報告 §2.2；`mvController` 開機時間線；CLAUDE.md 寫 code 規則
- Tier：T2（`player-startup`、`player-skin`、`player-holding`、`player-mv`）
- 總評：**✅ pass**。冇 🔴、冇 🟡。有 5 個 🟢（S-670 至 S-674）同 3 個 Observation。B 嘅修正係按假設做（Chromium 重現唔到），要等 iPhone 再睇先可以關。

## Hard Gates

全部 pass。main agent 跑過全套（331 個檔、4252 個測試）、lint 同 typecheck。
Reviewer 重跑 diff 相關嘅測試：`components/tv`、`textureCache`、`app/startup`、`AppWarmup`、`held-tracks`、`VinylLayerWarmup`、`AppMv`、`useHomeMv`，208 / 208 過。改過嘅 `.ts` / `.tsx` 跑 `eslint` 過；`tsc -p apps/player --noEmit` 過。
TDD：每對都係 `test:` 先。`1f45631` 刪 `TextureWarmup.test.tsx` 係喺 test commit `fae86f5` 做嘅，啱。`1e703e7` 改咗一行測試，見 S-672。Version bump：n/a（未發佈，同之前一樣）。

## 整體 verdict

| 項目 | 分數 | Status | C / W / S |
| --- | --- | --- | --- |
| A：Preload 期間畫紋理 | 100 | ✅ pass | 0 / 0 / S-670、S-671 |
| B：歌單欄 mask 層撐闊 | 100 | ✅ pass | 0 / 0 / 0 |
| C：電視升起等兩格、focus 圈 | 100 | ✅ pass | 0 / 0 / S-672、S-673、S-674 |
| **整體** | — | **✅ pass** | 0 / 0 / 5 |

## Section A：Preload 期間畫紋理（`fae86f5`、`1f45631`、`1f8e5aa`）

Reviewer 逐項驗過：

- **Preload 唔會卡死**：`warmTextures` 包咗 `withTimeout(…, 3000)`，一定會 resolve。`prepare` 會 `.catch`，所以 `Promise.all` 唔會 reject。背景分頁冇 rAF 嘅話，3 秒 timer 照樣到期（背景 throttle 最多 1 秒）。逾時之後 loop 照住畫落去，畫好由 `subscribe` 換圖，同之前一樣。
- **Timer 清理**：完成時 `withTimeout` 會 `clearTimeout`。`settleWith` 喺 unmount 之後唔會再 set state。
- **重複 prepare**：`started` 由 `Set` 改做 `Map<id, Promise>`，同一款 × dpr 會拎返同一個 promise（有測試）。StrictMode 喺 dev 會行兩次 effect，`warmTextures` 會被叫兩次，但唔會畫兩次。`main.tsx` 嘅 `startup` 喺 module 層建立，所以 `deps.warmTextures` 唔會變，effect 唔會重新行。
- **離開 Preload 嘅時間**：紋理未畫好當 `barMoving`。`usePreloadExit` 由 `readyAt` 計，所以進度線早已行完嘅話，只會再停 `preloadHoldMs`（有測試）。減少動態效果：hold 係 0，但仍然會等紋理，最多 3 秒，可以接受。
- **規則**：`TEXTURE_PRELOAD_TIMEOUT_MS` 入咗 `limits.ts`，有註明理由同「Spec 冇定數值」；函數長度、i18n 冇問題。

發現：

- 🟢 S-670 死碼：`utils/idle.ts` 嘅 `onIdleEach` 同 `config/limits.ts` 嘅 `IDLE_STEP_FALLBACK_MS` 而家只有 `idle.test.ts` 用（`TextureWarmup` 係唯一嘅 caller）。建議連測試一齊刪，或者喺註解寫明留低嘅原因。
- 🟢 S-671 `startupDeps.test.ts` 新測試喺 test 入面最尾先 `vi.unstubAllGlobals()`。assertion 一 fail，`devicePixelRatio` stub 就會漏落後面嘅測試。改放 `afterEach`。`Tv.test.tsx` 嘅新測試有同一個問題。
- Observation（L3，冇裝置）：紋理而家喺 Preload 期間畫，每格一款。T-150 量到最長一款大約 340 ms（冇減速），係一個 long task。進度線係 `stroke-dashoffset` 過場，要喺主線程畫，所以 iPhone 上進度線可能頓一頓。第一款喺 mount 嘅 effect 入面同步畫，可能拖慢旗第一格。原本放喺 Preload 之後就係為咗避開呢樣（`App.tsx` 嘅註解仲講緊 VinylLayerWarmup 點解咁做）。交 U-34 覆檢時睇吓 Preload 順唔順。
- Observation（交 QA）：`.proj-docs/qa/plans/player-skin.md` 同 `player-core.md` 仲提 `TextureWarmup`，S1 前要更新。

## Section B：歌單欄 mask 層撐闊（`29519d8`、`03712b9`）

- `ColumnSpan` 係透明 `rect`，`x=0`、闊 `DESIGN_WIDTH`、高同欄一樣，放喺 `mask` group 入面最前，喺 `held-scroll` 之前。mask 同 clipPath 本身都係 `userSpaceOnUse`，闊 `DESIGN_WIDTH`，所以畫面冇分別。
- **Hit testing**：`fill="transparent"` 喺 SVG 都算有畫（`visiblePainted`），所以一定要有 `pointerEvents="none"`。有寫，亦有測試鎖住，所以欄右邊照樣㩒到下面嘅碟。`held-tracks` 冇 code 用 `getBBox` 或者 `getBoundingClientRect`，撐闊之後唔會影響度位。
- `aria-hidden`、命名常數 `CLEAR`、data-part 都啱。
- Observation：WebKit「有 mask 嘅一層按內容範圍畫」係假設。Chromium 重現唔到，L2 只有 DOM 結構。U-34 呢項要用戶喺 iPhone 再睇先可以關。睇唔好嘅話，下一步可以試將 mask 改成 clipPath 加漸變 overlay。

## Section C：電視升起等兩格、focus 圈（`f09e5d3`、`1e703e7`、`78dbbdf`、`8a93c14`）

- **等兩格**：兩次 rAF，cleanup 會 cancel 當時嗰個 id（第二次會覆寫 `frame`，有測試）。`tv--waiting` 同 `tv--open` 嘅 `animation` 值一樣，轉 class 只係 unpause，唔會重頭開始。延遲咗嘅天線同 CRT 喺 paused 期間由 `both` 頂住起點。
- **animationend 過濾**：要 `target === currentTarget` 而且名係 `tv-rise`，所以天線同 CRT 冒上嚟嘅 event 唔會當升完（有測試）。電視熄咗 `tvView` 係 null，`Tv` 會 unmount，下次開會重新由 `waiting` 開始。
- **減少動態效果**：`tv--waiting`、`will-change`、`animation-play-state` 全部只喺 `no-preference` 入面（有 node 測試鎖住）。reduce 時兩格冇分別。
- **will-change**：升起期間同收埋期間先有，升完就除，啱。
- **Focus**：`outline: none`，`:focus-visible` 時喺 `[data-focus-ring]` 畫 `stroke-width: 3; stroke-dasharray: 8 6`，同 `metalButton.css`、`knob.css` 等 9 處一樣，係現有慣例，唔算 magic number。每個掣同旋鈕得一個 ring shape（有測試）。

發現：

- 🟢 S-672 B-114：fix commit `1e703e7` 改咗 `tvCss.node.test.ts` 一行（`replace` 先剝走 CSS 註解）。原因係 fix 喺 `@media` 外面嘅檔頭註解寫咗 `tv--waiting`。改法冇放鬆斷言，但係違反「feat/fix commit 唔改測試」（Plan 通用一行、backlog B-114）。同 S-344 一樣記 🟢，唔使重寫歷史；之後喺 test commit 預先處理註解。
- 🟢 S-673 開機出聲時間：`mvController.open()` 一開就計 `crtOnDelayMs + crtOnMs`（920 ms）然後 `reveal`。CSS 動畫而家遲兩格先開始，所以出聲會比開機動畫完早大約兩格（60 Hz 約 33 ms）。如果第一格要 raster 好耐（正正係今次要處理嘅情況），會再早啲。註解寫「開機（crtOn 完）先出聲」，而家只係大約成立。可以接受；想準嘅話，由 `useTvRise` 開始升起嗰刻通知 controller 再計。
- 🟢 S-674 `tv.css` 新加嘅 `.tv-button` 註解只寫「SVG 元素嘅 outline 喺 Safari 唔可靠」，冇講用戶實際回報嘅係桌面 Chrome 出藍框。字眼改做「用戶回報桌面 Chrome 㩒完出藍框；SVG outline 各瀏覽器唔一致（Safari 尤其）」，日後先知點解唔可以加返 outline。

## ✅ 做得好嘅地方

- `prepare` 回傳同一個 promise，Preload 等待同畫圖用同一份工作，冇重複畫。
- `tv--waiting` 用同一套動畫暫停，而唔係另外寫一套起點樣式，所以起點同動畫第 0 格一定一樣。
- 三個修正都有先 fail 嘅測試，而且鎖住咗 reduce motion 同 pointer 嘅邊界。

## 修訂代碼

冇 🔴 / 🟡，唔使改 code。

```
HANDOFF_RECEIPT
type: batch-review
batch: U-34 fixes (texture-preload, dial-disc-line, tv-rise-focus)
commits: fae86f5, 1f45631, 4032ba8, 1f8e5aa, 29519d8, 03712b9, 431069c, f09e5d3, 1e703e7, 78dbbdf, 8a93c14, 56e75d3 (base 27b802a)
status: pass
score: A 100, B 100, C 100
hard_gates: lint=pass, type_check=pass, tests=pass (full 4252 by main agent; related 208/208 by reviewer), coverage=n/a (not re-run; every new function has unit tests), no_critical=pass, security_scan=n/a (no new deps)
items:
  A texture-preload: C 0 / W 0 / S-670, S-671
  B dial-disc-line: C 0 / W 0 / S 0
  C tv-rise-focus: C 0 / W 0 / S-672, S-673, S-674
next_action: invoke_qa
context: No re-review needed. QA S1 on player-startup and player-skin (Preload warmTextures, TEXTURE_PRELOAD_TIMEOUT_MS; update qa/plans/player-skin.md and player-core.md, which still name TextureWarmup), player-holding (ColumnSpan) and player-mv (useTvRise, tv.css focus ring). B is hypothesis-based (not reproducible in Chromium): keep the U-34 disc-line item open until the user rechecks on iPhone; in the same recheck, watch whether the Preload bar stutters while the textures are painted.
```
