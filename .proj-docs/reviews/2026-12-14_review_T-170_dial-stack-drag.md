# Code Review — T-170 / CR-032 字母盤開住時拖碟疊揀碟

- 日期：2026-12-14
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/dial-stack-drag`（HEAD 92f7556），base 48dce96（origin/develop）
- Commit：7f4524b `docs:`（CR-032、三份設計稿、T-170）→ 0c1249f `test:` → 92f7556 `feat:`
- Tier：T2（新手勢 + 共用 liveTurn）
- 總評：❌ fail — 1 條 🔴（手指拖碟疊即刻被放棄；只有滑鼠先拖到）；冇 🟡；3 條 🟢

## Hard Gates

| Gate | 結果 | 備注 |
| --- | --- | --- |
| Lint | pass | 改動檔 `eslint` 0；caller 報 `npm run lint` 0 |
| Type check | pass | caller 報 `npm run typecheck` 0 |
| Tests | pass | `vitest related`（6 個改動 source）177 檔 2717 測試全綠 |
| Coverage | pass | `useStackDrag.ts` lines 100%、branch 89%；`stackDrag.ts`、`StackHit.tsx` 全覆蓋 |
| No Critical | **fail** | C-006 |
| Security scan | n/a | 冇新依賴 |

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 10 | 25 | C-006：觸控拖碟疊無效（D233 喺手機主要輸入失效） |
| 安全性 | 20 | 20 | 純畫面 |
| 可維護性 | 20 | 20 | 純函數（`moveStack`、`slotAngle`、`stackHitSlots`、`pivotOnScreen`）同 hook 分得清楚 |
| 測試覆蓋 | 15 | 15 | 覆蓋夠，但「loses the capture」測試鎖住咗錯行為（併入 C-006 修） |
| 性能 | 10 | 10 | 手勢狀態喺 closure，拖緊唔 render；只係 `onTurn` 變先 render |
| 代碼風格 | 10 | 10 | 長度、常數、命名合規 |
| **總分** | **85** | **100** | |

**結果：❌ fail**（有 🔴）

## 🔴 Critical

### C-006 觸控拖碟疊：第一下拖動之後就被 `lostpointercapture` 放棄

- 位置：`apps/player/src/components/disc-stack/useStackDrag.ts`，`pointerHandlers` 嘅 `onLostPointerCapture: cancel`（同 `follow` 入面 `event.currentTarget.setPointerCapture`）
- **L1**：Functional Spec CR-032 D233「拖 = 碟疊沿弧線連續跟手指」、D236「適用全部版面」。呢個 app 係手機 PWA，主要輸入係手指。
- **L2**：喺 Chromium 開 dev app（390 × 844、`hasTouch`、本機 catalog 16 隻碟），打開字母盤，向同一方向各拖一次：
  - 滑鼠：指針 185° → 199.6°，`knob-move--live`，`aria-valuenow` 0 → 1 ✅
  - 手指（CDP `Input.dispatchTouchEvent`）：指針一直 185°，冇 `--live`，`aria-valuenow` 一直係 0 ❌
  - 事件次序：`pointerdown:circle gotpointercapture:circle lostpointercapture:circle gotpointercapture:g pointerup:g`
- **L3（原因）**：用手指時，瀏覽器喺 pointerdown 會隱含將 capture 交俾 hit target（感應圓 `<circle>`）。郁過門檻時 `follow` 將 capture 轉去 `<g>`，感應圓就收到 `lostpointercapture`。呢個 event 會 bubble 上去 `<g>`，`cancel` 冇分 target 就 `end(false)`。結果只寫咗一次 liveTurn，之後全部 move 都唔理。輕㩒唔受影響，因為冇轉 capture。repo 已經有同一個情況嘅處理：`components/scroll/useDragScroll.ts` 嘅 `useRelease`（「子元素收到 lostpointercapture（bubble 上嚟）：唔係拖完」）。設計稿冇聽 `lostpointercapture`，所以冇呢個問題。
- 測試：`StackHit.test.tsx`「loses the capture」喺 `disc(7)`（即係感應圓）fire `lostPointerCapture` 然後期望放棄，鎖住咗錯行為；jsdom 唔模擬隱含 capture，所以紅綠燈睇唔到。
- 方案 A（推薦）：同 `useDragScroll` 一樣，淨係 `<g>` 自己失去 capture 先算放棄。改動最少，保留「開始拖先 capture」嘅設計。
- 方案 B：好似旋鈕（`useKnobGesture.grab`）咁，喺 pointerdown 已經 `setPointerCapture` 去 `<g>`。pending override 喺第一次處理之前已經換咗，感應圓唔會攞到 capture，亦唔會有 lost（已用純 DOM 頁喺 Chromium 驗證：`pointerdown:c gotpointercapture:g …`）。代價：輕㩒都 capture，要再核對 tap 路徑。
- 兩個方案都要：將「loses the capture」測試改為喺 `[data-part="stack-hit"]` fire；另外加一個測試，喺感應圓 fire `lostPointerCapture` 之後，pointermove 仍然令 `liveTurn` 跟住行。

修訂代碼（方案 A）：

```ts
const pointerHandlers = (gestureRef: GestureRef, latest: Latest, end: (tapped: boolean) => void) => {
    const cancel = (event: PointerEvent) => {
        if (ownedBy(gestureRef, event)) end(false);
    };
    // 手指嘅隱含 capture 由感應圓轉去 <g> 時，感應圓收到 lostpointercapture（bubble 上嚟）：唔係放棄
    const onLostPointerCapture = (event: PointerEvent) => {
        if (event.target === event.currentTarget) cancel(event);
    };
    return {
        /* onPointerDown / onPointerMove / onPointerUp 不變 */
        onPointerCancel: cancel,
        onLostPointerCapture,
    };
};
```

## 🟢 Suggestion / Observation（backlog，唔 block）

- S-990 `app/TurntableHub.tsx` + `app/useHome.ts`：`StackHit` 同旋鈕共用 `onKnobGrab`（`keepHeartWhileHeld`）。一隻手指㩒住旋鈕、另一隻手指放開碟疊時，`onGrab(false)` 會提早解除 W-079 嘅「㩒住留 ♥」。屬多指 edge case，未重現（Observation）；要處理可以用計數或者分開兩個 flag。
- S-991 `components/disc-stack/StackHit.tsx`：感應圓擺喺**已定**嘅 `current` slot，唔係跟 `liveTurn` 嘅即時位置。拖緊有 capture 冇問題；但鬆手吸附過場期間再㩒，㩒中嘅圓同畫面上嘅碟可能差半格。現時可以接受，記低。
- S-992 `components/disc-stack/StackHit.test.tsx`：中文註解「由第 index 隻碟（current 5）中心㩒落」同 `pressAt(offset)` 嘅參數名唔夾，改返 offset。

## 核對結果

- **TDD**：`test:` commit 淨係三個測試檔；`feat:` 冇改測試（快照屬預期更新）。`StackHit`／`stackDrag` 未存在時 import 失敗，符合 CLAUDE.md 嘅例外。
- **Re-render 期間**：capture 喺 `<g>`（穩定節點），感應圓 key = index，`current` 變咗只係換圓。滑鼠實測連續拖過一隻碟冇斷。
- **Esc**：`useEscapeCancel` 喺 document 聽，會 `cancelDiscChange`（scene → home，字母盤收埋），之後 `useLetGoWhenClosed` drop，寫返 `liveTurn` null 同 `onGrab(false)`，冇殘留。
- **遮擋**：`StackHit` 喺 `SwapMachine` 入面、`DiscStack` 之後。手機實測感應圓收到 pointerdown（`pointerdown:circle`）。
- **設計稿**：三份 `src/build.py` 重跑之後 `index.html` 冇 diff。
- **QA 鏈**：`components/disc-stack/**`、`components/knob/**` 屬 player-dial；`app/TurntableHub` 屬 player-core；`stage/geometry` 屬 player-foundation。鏈表唔使改。
- **版本**：淨改 `apps/player`，冇 Worker 改動，唔使升 `apps/api`；播放端日常入 `develop` 唔升（下次發佈升 MINOR，spec 已寫）。

## ✅ 做得好嘅地方

- 角度增量（`turnDelta` 行短路過 ±180°）同夾位唔儲 overshoot，同旋鈕 D131 一致，而且有純函數測試。
- `pivotOnScreen` 用㩒中嘅圓量舞台去螢幕嘅比例，唔使知道 pane 嘅 transform，Duo 分屏都啱。
- 共用 `liveTurn` 令 Duo 打開・橫左屏旋鈕指針唔使另外接線（R-56）。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-170
  branch: feature/dial-stack-drag
  head: 92f7556
  status: fail
  score: 85
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 177 檔 2717 測試
    coverage: pass  # useStackDrag lines 100%
    no_critical: fail  # C-006
    security_scan: n/a  # 冇新依賴
  findings:
    critical: [C-006]
    warning: []
    suggestion: [S-990, S-991, S-992]
  next_action: invoke_developer
  next_agent: developer
  context: "C-006：手指拖碟疊時，隱含 capture 由 <circle> 轉去 <g>，感應圓收到 lostpointercapture，bubble 上嚟觸發 cancel，拖動即刻被放棄（Chromium CDP touch 實測：指針唔郁、aria-valuenow 不變；滑鼠就正常）。修：useStackDrag onLostPointerCapture 加 event.target === event.currentTarget（同 useDragScroll 做法，方案 A），或者 pointerdown 時已經 capture（方案 B）。StackHit.test『loses the capture』要改為喺 <g> fire，另外加一個測試：感應圓 lostpointercapture 之後仍然跟手指。commit：test: 然後 fix: C-006。修完要用觸控 re-verify（Playwright hasTouch + CDP Input.dispatchTouchEvent）。🟢 S-990–S-992 入 backlog。"
```

---

# Re-review — 2026-12-14（head `757e467`）

- 範圍：`git diff 92f7556..HEAD`（`0567d97` test、`757e467` fix），淨係驗 C-006 同 S-992。
- Tier：T2（行為修正）；結果：**✅ pass，100/100**（正確性 10 → 25）

## Hard Gates

all pass：`eslint` + `prettier --check`（`components/disc-stack/`）0；`tsc --noEmit -p apps/player` 0；`vitest related useStackDrag.ts StackHit.test.tsx` 32 檔 415 測試全綠；Coverage：新 `lost` 兩條 branch 都有測試覆蓋（`<g>` fire = 放棄、`<circle>` fire = 照跟）；Security n/a。

## C-006 — 已修

- `useStackDrag.ts`：`onLostPointerCapture` 改用 `lost`，只有 `event.target === event.currentTarget`（即 `<g>` 自己失 capture）先 `cancel`；同 `components/scroll/useDragScroll` 一致（方案 A）。`onPointerCancel` 照舊直接 `cancel`。
- TDD 紅綠：將 `useStackDrag.ts` 暫時換返 `92f7556` 版本跑 `StackHit.test.tsx`，新測試「pressed circle hands its capture over」fail（1/14），其餘 13 個過；換返 HEAD 全綠。`test:` commit 淨改測試檔。
- 「loses the capture」案例改為喺 `<g>`（`target.parentElement`）fire，仍然驗證真係失 capture 時放棄同寫返 `liveTurn` null。
- 邊界：未過門檻（未 `setPointerCapture` 落 `<g>`）時，觸控嘅隱含 capture 喺圓；鬆手後圓收到嘅 lostpointercapture 喺 `pointerup` 之後，手勢已經 `end`，`ownedBy` 為 null，冇副作用。
- 實機：caller 用 CDP touch 喺 phone 390×844、square 544×544、Duo 橫 1114×705 重驗：拖動 live、換碟、字母盤保持打開（L2，引用 caller 證據；reviewer 今輪冇再跑瀏覽器）。

## S-992 — 已修

`pressAt` 註解改為「由離轉盤 offset 隻嘅碟（current 5）中心㩒落」，同參數名一致。

## Backlog（🟢，唔 block）

- S-990 `app/TurntableHub.tsx` + `app/useHome.ts`：碟疊同旋鈕共用 `onKnobGrab`，多指時一邊放手會提早解除 W-079「㩒住留 ♥」。Observation，未重現。
- S-991 `components/disc-stack/StackHit.tsx`：感應圓喺已定 `current` slot，唔跟 `liveTurn`；吸附過場期間再㩒可能差半格。

## Handoff receipt

```handoff-receipt
  from: code-reviewer
  task: T-170
  branch: feature/dial-stack-drag
  head: 757e467
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 32 檔 415 測試
    coverage: pass  # lost() 兩條 branch 都有測試
    no_critical: pass  # C-006 已修
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: [S-990, S-991]
  resolved: [C-006, S-992]
  next_action: merge_develop
  next_agent: quality-assurance
  context: "Re-review pass：C-006 用方案 A 修（onLostPointerCapture 只喺 target === currentTarget 先 cancel），新測試喺舊 code fail、新 code 過；S-992 註解已改。S-990、S-991 入 backlog。QA S1 鏈：player-dial（components/disc-stack、components/knob）、player-core（app/TurntableHub）、player-foundation（stage/geometry）；觸控要用 CDP touch 驗。按 CLAUDE.md，開 PR → develop 之前先做 QA S1。Review 報告未 commit。"
```
