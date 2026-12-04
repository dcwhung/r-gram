# Review: 2026-12-04, MV 電視：㩒薄紗 = ■、薄紗先出

- 日期：2026-12-04
- 審閱者：Code Reviewer（獨立；冇寫過呢啲 code）
- 目標：`claude/happy-maxwell-98i586` `70e0444..3781952`（merge `fix/player/tv-latency-veil`）
  - 㩒薄紗 = ■：test `649f391` → feat `25ccd5e`（`useVeilTap.ts`、`Tv.tsx`）
  - 薄紗先出：test `71fb944` → fix `9fb736d`（`useTvRise.ts`、`tv.css`）
- 依據：用戶 U-34（iPhone：㩒觀看 MV 之後大約 0.5 秒冇反應；㩒電視以外要熄機、收埋，同 ■ 一樣）；FS US-007；`pressable`（■ 用 click）；`knob/useOutsideTap.ts`（D132：㩒外面「呢一下唔觸發其他嘢」，連跟住嚟嘅 click 都截）；`HomeScene` 電視背後 inert（D95）；CLAUDE.md 寫 code 規則
- Tier：T2（`player-mv`）
- 總評：**✅ pass（95）**。冇 🔴。1 個 🟡（W-091：減少動態效果時㩒薄紗，跟住嗰下 click 會㩒中背後嘅唱片機）。🟢 S-675、S-676，1 個 Observation。

## Hard Gates

全部 pass。main agent 跑過全套（332 個檔、4269 個測試）、lint、typecheck。Reviewer 重跑 diff 相關測試（`components/tv`、`AppMv`、`useHomeMv`）：11 個檔、112 / 112 過；改過嘅檔 `eslint` 過；`tsc -p apps/player --noEmit` 過。
TDD / B-114：兩對都係 `test:` 先；`25ccd5e`、`9fb736d` 冇改測試。Version bump：n/a（未發佈，同之前一樣）。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 20 | 25 | W-091 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | |
| 測試覆蓋 | 15 | 15 | S-675 唔扣分 |
| 性能 | 10 | 10 | 薄紗開始 166 → 119 ms；升起 166 → 208 ms（developer 量，Chromium 4 倍減速） |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：✅ pass**

Reviewer 逐項驗過：

- **同一隻手指、主掣**：`pressed` 記 pointerId，up 時要一樣先算；右掣（`button !== 0`）唔記。多手指：後嚟嗰隻 down 會覆寫，冇害。✅
- **㩒落同放手都要喺外面**：`closest('[data-part="tv-set"]')`。螢幕（`.tv-screen`）同上層玻璃（`.tv-svg--over`）係 `pointer-events: none`，㩒螢幕會穿落 `tv-set` 入面有 fill 嘅 `tv-glass`，所以算入面。✅
- **旋鈕 pointer capture**：down 喺旋鈕入面，所以 `pressed` 係 null；capture 之後 up 嘅 target 係旋鈕，都係入面。兩邊都擋住。✅
- **pointercancel、熄機中**：cancel 清 `pressed`；`locked`（closing）時唔叫 `onStop`；`mvController.stop()` 本身都有 phase 檢查。✅
- **iOS 觸控**：`.tv-veil` 冇 `pointer-events: none`。機身嗰層 SVG 鋪滿畫面，㩒空位 target 係 `<svg>`，算外面。✅
- **升起次序**：`AUTO_STEPS` 表（veil 1 格 → waiting 2 格 → rising）。每次換階段，effect cleanup 會 cancel 當時嗰個 rAF id（有 0、1、2 格 unmount 嘅測試）。`afterFrames` 11 行，冇 magic number。✅
- **減少動態效果**：`.tv--veil .tv-motion { display: none }` 喺 media query 外面，所以 reduce 時機身遲一格出，註解有寫。其餘動畫規則都喺 `no-preference` 入面。✅
- **薄紗淡入唔停**：`tv--veil`、`waiting`、`open` 三個階段嘅 `animation` 值一樣，換 class 唔會重頭開始；`waiting` 已經冇 pause 薄紗（有 node 測試）。✅

## 🟡 W-091 `useVeilTap.ts` `onPointerUp`：減少動態效果時，㩒薄紗之後嗰下 click 會落到背後嘅唱片機

- **L1**：(1) U-34 用戶決定：㩒電視以外 = ■，「同 ■、Esc 同一條路」。■ 經 `pressable` 喺 `click` 先做嘢，click 已經俾 ■ 用咗，唔會漏落其他嘢。(2) 項目慣例 D132（`knob/useOutsideTap.ts`）：㩒外面收嘢，「呢一下唔觸發其他嘢」，所以連「觸控 preventDefault 咗都照有」嘅 click 都要截。(3) `HomeScene`：電視開住時背後係 inert（D95）。
- **L2**：
  - Code path：減少動態效果時 `closeDelay()` 係 0，`after(0)` 即刻 `close()`（同一個 call stack）。所以 `pointerup` → `onStop` → phase `closed` → `tvView` 變 null → `Tv` unmount，`home-layer` 嘅 `inert` 亦即刻拎走。`pointerup` 係 discrete event，React 喺 event 完之前會 commit。
  - 瀏覽器行為：Reviewer 用 Playwright + Chromium（`/opt/pw-browsers/chromium`）寫咗一個最細嘅重現：一層 overlay 喺 `pointerup` 拎走自己，下面有個掣。`touchscreen.tap` 嘅 click 落咗喺下面個掣（1 次）；滑鼠就冇（0 次）。觸控嘅 click 喺 tap 完先重新 hit test，所以會㩒中當時喺手指下面嘅嘢。Script 喺 scratchpad，冇入 repo。
  - 一般動畫：熄機期間電視仲喺度（`tvCloseMs`），click 落喺電視 root，冇事。所以只有 reduce 先中。
- **L3**：iPhone（WebKit）tap 之後嘅 click 都係 tap 完先 hit test，預計一樣。中嘅會係手指下面嗰樣嘢，例如碟面（開歌單）、細掣、心形、版本掣。冇喺 app 入面 end-to-end 重現（要有 MV 嘅 catalog），所以 L2 只到機制同 code path。
- **方案 A（推薦）**：`pointerup` 只記「喺外面㩒落兼放手」（`armed`）。`onClick` 先叫 `onStop`，然後清 `armed`；`pointerdown` 同 `pointercancel` 都清 `armed`。咁 click 會由電視自己食咗，同 ■ 一樣。測試：加一個「up 之後要有 click 先熄」，另外一個「淨係有 pointerup 冇 click 唔熄」。好處：改動細，同 `pressable` 一致。壞處：觸控要等 click 先熄。click 喺 tap 完即刻到（app 冇 double-tap zoom），差別細。
- **方案 B**：保留 `pointerup` 做嘢，參考 `useOutsideTap`：喺 document capture 階段截住同一隻手指之後嗰下 click。好處：反應早少少。壞處：多一個 document listener；電視 unmount 之後都要截到嗰下 click，所以 listener 唔可以跟住 `Tv` 一齊拆走，要擺上一層，複雜好多。

```ts
// 方案 A 草稿（useVeilTap.ts）
export const useVeilTap = (locked: boolean, onStop: () => void) => {
    const pressed = useRef<number | null>(null);
    // 喺外面㩒落兼喺外面放手：等跟住嗰下 click 先熄（click 由電視食咗，唔會落去背後；同 ■ 一樣）
    const armed = useRef(false);
    return {
        onPointerDown: (event: PointerEvent) => {
            armed.current = false;
            const outside = event.button === MAIN_BUTTON && outsideSet(event.target);
            pressed.current = outside ? event.pointerId : null;
        },
        onPointerUp: (event: PointerEvent) => {
            armed.current = pressed.current === event.pointerId && outsideSet(event.target);
            pressed.current = null;
        },
        onPointerCancel: () => {
            pressed.current = null;
            armed.current = false;
        },
        onClick: () => {
            const fire = armed.current && !locked;
            armed.current = false;
            if (fire) onStop();
        },
    };
};
```

## 🟢 / Observation

- 🟢 S-675 `TvVeilTap.test.tsx` 有兩個情況冇測：(1) 㩒螢幕位唔熄（實際靠 `.tv-screen` 嘅 `pointer-events: none` 加 `tv-glass` 有 fill；可以 press `[data-part="tv-glass"]`）；(2) 一隻手指喺外面㩒落，另一隻（唔同 pointerId）喺外面放手，唔熄。
- 🟢 S-676 頭幾格就熄機會閃一下（developer 提出）。Reviewer 判斷：而家唔使修，入 backlog。原因：`tv--closing` 會取代 `tv--veil` / `tv--waiting`，`tv-drop` 由 `translateY(0)` 開始，`both` 喺 drop delay 期間頂住喺停定位置。所以未升起嘅機身會喺停定位置出現、熄機，然後先跌落去。要喺升起之前熄先會中：Esc 喺 `waiting` 本身已經有呢個情況（唔係新問題）；新增嘅只係 `veil` / `waiting` 期間㩒薄紗。正常要喺 60 Hz 大約 3 格（約 50 ms）之內 down 兼 up，實際上只有喺觀看 MV 連㩒兩下先會中。要修嘅話：`rise` 未到 `rising` 就熄，直接收（跳過熄機動畫），或者 drop 由 `--tv-rise` 開始。
- Observation（L3，交 U-34 覆檢）：(1) 㩒薄紗冇移動門檻，喺薄紗上面掃一下（冇 pointercancel）都會熄。(2) 觀看 MV 嗰粒掣如果唔喺機身範圍入面，iPhone 上㩒觀看 MV 連㩒兩下，第二下會落喺薄紗，電視開完即刻熄。用戶覆檢時睇吓會唔會誤觸。

## ✅ 做得好嘅地方

- `useVeilTap` 只係 down 同 up 都喺外面先算，旋鈕 capture、拖入拖出、右掣、cancel 全部有測試。
- `AUTO_STEPS` 將「階段 → 下一階段、等幾格」寫成表，`tvClassName` 改用 `OPEN_CLASS` 表，比 if 鏈清楚，亦易加階段。
- 先出薄紗只係多一個 class，同一套淡入動畫冇改；`waiting` 嘅 pause 唔再包薄紗，有 node 測試鎖住。

## 修訂代碼

見 W-091 方案 A 草稿。Developer 修正 commit：`fix: W-091 | 㩒薄紗喺 click 先熄機（click 唔會落去背後）`。按 TDD，先 commit 測試（`test:`）。

```
HANDOFF_RECEIPT
type: review
scope: fix/player/tv-latency-veil (merge 3781952; base 70e0444)
commits: 649f391, 25ccd5e, 71fb944, 9fb736d, 3781952
status: pass
score: 95/100
hard_gates: lint=pass, type_check=pass, tests=pass (full 332 files / 4269 by main agent; related 11 files / 112 by reviewer), coverage=n/a (not re-run; new hook and stages have unit tests), no_critical=pass, security_scan=n/a (no new deps)
items: C 0 / W-091 / S-675, S-676
next_action: invoke_developer
context: Fix W-091 before QA S1 on player-mv. With reduced motion, a veil tap closes and unmounts the TV synchronously on pointerup, so the touch click that follows lands on the home layer, which is no longer inert. Mechanism reproduced in Chromium touch emulation. Recommended fix: do the stop on click (plan A draft in the report), test commit first. Re-review only W-091. S-675 can go in the same test commit. S-676 (flash if closed before the rise starts) goes to backlog, no fix now. For the U-34 recheck on iPhone: veil appears at once, outside tap closes, no accidental close on a swipe or a double tap of 觀看 MV.
```

---

## W-091 re-review（2026-12-04）

- 範圍：`git diff 206da46 fix/player/w091-veil-click -- apps`（cabe8ee `test:`、2015153 `fix:`；merge b1a2c48 入 `claude/happy-maxwell-98i586`）。只驗 W-091 同 S-675，冇搵新 🟢。
- Hard gates：all pass（eslint + prettier 改動 5 個檔、`tsc --noEmit` player、相關 test `components/tv` + `AppMv` + `useHomeMv` 122/122）。
- B-114：fix commit 2015153 只改 `Tv.tsx`、`useVeilTap.ts`、`config/motion.ts`，冇掂測試。TDD：將三個檔還原做 206da46 版本再跑新測試 → 5 個 fail（click 先熄、掃一下、開機 400 ms、AppMv 唔穿落唱片機、連㩒兩下）；套返 fix 全綠。
- 正確性：
  - W-091 已修：pointerup 只記 `tapped`，熄機喺 root 嘅 `onClick` 做；click 由電視 root 食咗先 unmount，減少動態效果時唔會落去 `home-layer`（`AppMv` 測試模擬放手後重新 hit test）。
  - Click target：down / up 喺薄紗或者機身外嘅 `tv-svg` 畫布 → 共同祖先都喺 `tv-set` 外面，`outsideSet` 啱；down 喺機身、up 喺外面 → click 落 root / 共同祖先，但 `tapped` 已係 false。`tv-svg--over` 同 `.tv-screen` 係 `pointer-events: none`，㩒螢幕落去 `tv-glass`（S-675 (1) 有測）。
  - Timer：`useArmed` 喺 mount 開 timer，unmount `clearTimeout`；`HomeScene` 每次開電視先 mount `Tv`，所以每次開都重新計。
  - Keyboard：薄紗唔可 focus；Enter 喺電視掣產生嘅 click 冇 pointerdown，`tapped` 係 false 兼 target 喺 `tv-set` 入面 → 唔熄。n/a。
  - 殘留 `tapped`（放手後瀏覽器冇出 click）：下一下 pointerdown 會清，唔會誤熄。
- 400 ms arm：比一般連㩒兩下間隔（約 300 ms）長少少，又短過用戶看完電視升起再㩒薄紗嘅時間，合理；放喺 `MOTION.input`，冇 magic number。
- 門檻用 `layout.tv.knobs.dragThresholdPx`（6 CSS px，同旋鈕「過門檻先當拖」同一個意思、同一單位）：合理，唔使另開常數。
- S-675：兩個情況已加測試，關閉。
- Observation：呢次 fix 冇 bump version；屬同一 session 未入 `main` 嘅 review 修正，交 main agent 喺 merge 去 `main` 時一齊 bump。

| 項目 | 結果 |
| ---- | ---- |
| W-091 | ✅ 已修（+5） |
| S-675 | ✅ 已補測試 |
| 總分 | **100 / 100**（95 → 100） |
| Status | ✅ pass |

```
HANDOFF_RECEIPT
type: re-review
scope: W-091 (fix/player/w091-veil-click: cabe8ee, 2015153; merge b1a2c48 on claude/happy-maxwell-98i586; base 206da46)
status: pass
score: 100/100
hard_gates: lint=pass, type_check=pass, tests=pass (related 122/122; new tests red on pre-fix code: 5 fail), coverage=n/a (new branches covered by unit tests), no_critical=pass, security_scan=n/a (no new deps)
items: W-091 resolved, S-675 resolved; S-676 stays in backlog
next_action: proceed_to_qa
context: Veil tap now stops on click, so the click is consumed by the TV and cannot land on the turntable with reduced motion. Swipe (>= 6 CSS px, knob drag threshold) and a tap within 400 ms of the TV mounting are ignored. B-114 ok (fix commit touches no tests). QA S1 player-mv can run; U-34 iPhone recheck still applies.
```
