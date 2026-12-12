# Code Review — T-167e 歌書喺機蓋（Duo 打開・直）

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-167e-lid-booklet`（HEAD ebdf24a），base `git merge-base HEAD origin/develop` = bfd8283
- Commit：0ae0cb7 `test:`、c4790fa `feat:`、7c6e12e merge develop、ebdf24a `docs:`（CLAUDE.md 鏈表；word-diff 確認淨係 `player-booklet` 加 `LidBooklet.tsx,lidBooklet.css,lidView.ts,LidFrame.tsx,OpenPortraitBooklet.test.tsx`，其餘係 Prettier 重排）
- Tier：T2（新元件 + 共用歌書／歌詞幾何一般化）
- 總評：✅ pass — 冇 🔴；1 條 🟡（測試缺口，唔改產品 code）；4 條 🟢

## Hard Gates

all pass — lint（eslint + prettier）✅；typecheck ✅；`vitest related`（全部改動嘅非測試檔）1772 個測試 ✅，另外指定跑 `OpenPortraitBooklet`、`rollLid`、`components/booklet/**`、`lyrics/**`、`HomeSceneBooklet`、`HomeSceneMarkup`（快照冇改）、`SplitSceneBooklet`、`OpenPortraitScene`、`AppLyrics`、`duoLid` 共 26 檔 348 個 ✅；coverage（改動嘅核心檔）lines 100%、branch 95%（`LidBooklet` 第 108 行 `updating` 分支冇行到）；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                                                          |
| -------- | ------ | ------- | ----------------------------------------------------------------------------- |
| 正確性   | 25     | 25      | 數值同 `LID_PANEL`／`LID_FADE`／`arcDeg`／`arcSpread` 一致；S-923 ①–④、S-927 全部處理 |
| 安全性   | 20     | 20      | 純畫面                                                                        |
| 可維護性 | 20     | 20      | `arcFocus` 一般化冇抄一份；`LidFrame` 跟 `PaneFrame` 做法                     |
| 測試覆蓋 | 10     | 15      | W-173：D203 歌詞落一行冇 render 層測試                                        |
| 性能     | 10     | 10      | `useMemo` 包住 `lidFit`、`dropLyrics`；0 落差回原物件                         |
| 代碼風格 | 10     | 10      | 長度合規；常數有名（`LEFT_COLUMN_RIGHT`、`LID_VEIL`）                         |
| **總分** | **95** | **100** |                                                                               |

**結果：✅ pass**

## 核對結果

- **TDD**：worktree 跑 0ae0cb7，28 個新測試紅燈，原因全部係行為未有（`arcFocusPoint is not a function`、`lid` 係 null、摺位仲喺度、`creditRight` 負數、`roll.right` undefined），唔係打錯字；`feat:` commit 冇改測試檔。
- **手機零改變**：`rollRowPoint` 由 `180 − k·step` 變 `180 + (−1)·k·step`、`rollSpread` 由 `k·step` 變 `−(−1)·k·step`，IEEE 運算結果逐 bit 一樣；`arcFocusPoint` 冇 `arcFocus` 時照直接 `disc.x − arc.r`（唔經 `polar`），`rollTextWidth`／`pausedCentre`／`LyricsNotice` 數值同之前完全相同；`creditRight` 新 early return 要 `disc.x < credits.x`，手機同 `SPLIT_BOOK` 都唔中；`roll.right` 手機冇。`HomeSceneBooklet`、markup 快照照過，快照冇更新。
- **打開・橫**：`SplitSceneBooklet` 照過；`SplitBooklet` 冇傳 `lyricDrop`／`clear`，行舊路。
- **設計稿**：`openPortraitInner()` 歌書分支 = machine（`noColumn`、`hideInfo`）→ `lidFade`（`pointer-events="none"`）→ 機蓋 `<svg>`；實作次序、漸變 stop、`foldY + 200` 一致（漸變由 0 開始、上面延伸用第一格 0.8 補，同設計稿 bbox 結果一樣）。`lid-info-in` = `cardIn .4s` + `.06s` delay，`lid-info-out` = `.24s`，同 token 值一致。
- **a11y／motion**：dialog 攞 focus、Esc 收、focus 交返 i 掣、Tab 困喺舞台（有測試）；透明暗層照 Tab 得、`:focus-visible` 虛線照畫（`fill: transparent` 仍然接觸控）；動畫全部喺 `prefers-reduced-motion: no-preference` 入面，時長用 token；冇新介面文字。

### Developer 決定

1. **機蓋透明「關閉歌書」**：同意。設計稿係靜態圖冇講觸控；D25「㩒暗位收返」同手機一致，而且可以 Tab、有 focus ring。唱盤嗰截（摺位下面漸變區）㩒唔收，同設計稿 `pointer-events="none"` 一致，可接受。
2. **暫停直排以弧線中心行（510，D203 +40）做中心**：同意。截圖 `sbs-31-paused` 同設計稿位置一樣；歌詞好長時同設計稿 `columnRange()`（框中間 555）會差少少，但跟手機「唱緊嗰句對正弧線中心」規則，T-167g 全格截圖時再核對就得。
3. **旋鈕同 ♥ 碟歌書開住時唔郁（`covered`）**：同意，跟手機狀態規則；視覺上冇蓋住係設計稿本身嘅樣。可以喺 U-39 真機試時留意用戶會唔會以為壞咗（記錄，唔 block）。

## 🟡 Warning

### W-173 D203 機蓋歌詞「成組落一行」冇 render 層測試
- **L1**：plan T-167e「D203 照 B-161 A」（歌詞落 `lyricDrop`，曲詞編監唔落）。
- **L2**：worktree 將 `LidBooklet.tsx` 嘅 `lyricDrop={lowering.lyrics}` 改做 `lyricDrop={0}`，`src/app` 802 個測試全部照過。`dropLyrics` 淨係有純函數測試；`OpenPortraitBooklet.test` 嘅 D203 只驗曲詞編監 y = 296。
- **L3**：之後有人改 `Booklet`／`LidBooklet` 嘅接線，D203 歌詞撞「原本嗰隻碟」行（396）都唔會有測試發現。
- 位置：`apps/player/src/app/OpenPortraitBooklet.test.tsx`（D203 describe）。
- 方案 A（推薦）：同一個 `favouriteView()` 加一個測試：歌詞根（`[data-roll-line]` 嘅祖先 transform，或者 `lyrics-notice` 嘅 y）比冇 origin 時多 `DUO_LID.lyricDrop`；再加一個暫停直排嘅 `data-column-now` y 跟住落。
- 方案 B：喺 `Booklet` 層測 `lyricDrop` prop（共用元件測試）；冇 cover `LidBooklet` → `lidLowering` 接線，次選。
- Commit：`test: W-173 | lid booklet D203 lyrics drop render test`（淨改測試，唔使 re-review）。

## 🟢 Suggestion

- S-941 `app/lidBooklet.css` `@keyframes lid-info-in`／`lid-info-out` 同 `nowCard.css` 嘅 `now-card-in`／`now-card-out` 一樣（24 單位上移 + 淡），而 `cubic-bezier(0.2, 0.8, 0.3, 1)` 第四處寫死；同 S-936（easing token）一齊抽。
- S-942 `LidFrame` 係機蓋容器，T-167f 電視都會用；而家喺 `player-booklet` 鏈，建議搬去 `src/stage/`（同 `PaneFrame` 一樣屬 `player-foundation`）並更新 CLAUDE.md 鏈表。
- S-943 `creditRight` 用「`disc.x < credits.x`」隱含判斷機蓋；`LidFade` 自己計 `0 − bleedTop` 而唔用 `bleedSpan(fit).y`；`lidLowering` 直接讀 `DUO_LID` 而唔係傳入 layout。可以改用明確 layout 欄位（例如 `credits.ignorePlatter`）同 `bleedSpan`，等規則喺表度睇得到。
- S-944 `LidBooklet` `updating` 分支（有新版本時唔寫版本號）冇測試（branch coverage 83%）；T-167g 接 App 時補。

## ✅ 做得好嘅地方

- `arcFocus` 一般化將五個寫死 180°／−1 嘅位收埋一個 `focusOf`／`arcFocusPoint`，手機路徑刻意唔經三角函數，保證逐 bit 相等。
- S-923 第 ④ 點用同歌名一樣嘅 `LEFT_COLUMN_RIGHT` 常數解決，並加咗 `130 + width < credits.x` 淨空測試。
- `InfoLayer` 收埋時照 mount（`useNowCard` 記得上一次係歌書），收歌書後卡入場正確。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-167e
  branch: feature/t-167e-lid-booklet
  head: ebdf24a
  status: pass
  score: 95
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 1772 測試；指定 26 檔 348 測試（連 HomeSceneBooklet、HomeSceneMarkup 快照、SplitSceneBooklet）
    coverage: pass  # 改動核心檔 lines 100%、branch 95%
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: [W-173]
    suggestion: [S-941, S-942, S-943, S-944]
  next_action: invoke_qa
  next_agent: quality-assurance
  context: "T-167e 冇 🔴。W-173 係淨測試缺口（D203 lyricDrop 接線 mutation 後全綠），建議 QA 前 developer 補一個 test: commit，唔使 re-review。TDD 紅燈 worktree 實測 28 個（行為未有）。手機 roll 函數逐 bit 相等、快照冇改；SplitSceneBooklet 照過。三個 developer 決定（透明關閉層、暫停直排中心 510/+40、旋鈕 covered）同意。QA 鏈：player-booklet（LidBooklet、lidBooklet.css、lidView、LidFrame、Booklet、BookletParts、LyricsNotice、RollLineView、creditRows、lyrics/{rollPose,rollLayout,pausedColumn}、bookletTypes）、player-booklet 亦包 BookletLayer；player-core（OpenPortraitScene）、player-holding（TopGroup）、player-foundation（duoLid、types、splitTypes、index）。"
```

---

## Re-review（CUI-0002）

- **日期**：2026-12-12　**審閱者**：Code Reviewer　**範圍**：`f3b9370`（test）、`f0caf9e`（fix）、`e5bf684`（docs）；另驗 W-173 `8cd50c4`（淨測試）
- **Ticket**：`.proj-docs/qa/tickets/in-progress/0001-0200/CUI-0002.md`（打開・直機蓋歌書開住，旋鈕照接 pointer → `onTurnStart` 收歌書開揀碟）
- **Hard Gates**：all pass（`npm run lint`、`npm run typecheck` exit 0；`vitest related Knob.tsx knob.css` 29 檔 389 測試全綠；另 knob 目錄 + `OpenPortraitBooklet`／`SplitSceneBooklet`／`HomeSceneBooklet` 12 檔 173 測試全綠）

### 評分（更新）

| 維度     | 得分    | 滿分    | 備注                                                                 |
| -------- | ------- | ------- | -------------------------------------------------------------------- |
| 正確性   | 25      | 25      | CUI-0002 修正；擰緊中嘅手勢照做完                                    |
| 安全性   | 20      | 20      |                                                                      |
| 可維護性 | 20      | 20      | 改一行 + 一條 CSS，JSDoc 寫明「唔接新 pointer、已㩒住照做完」        |
| 測試覆蓋 | 15      | 15      | W-173 已補（mutation 驗過）；CUI-0002 有元件層 + 場景層測試          |
| 性能     | 10      | 10      |                                                                      |
| 代碼風格 | 10      | 10      |                                                                      |
| **總分** | **100** | **100** |                                                                      |

**結果：✅ pass**（95 → 100）

### 核對結果

- **TDD 紅燈原因正確**：將 `Knob.tsx` 還原做 `f3b9370` 版本跑新測試，3 個紅：`Knob.test` 蓋住時輕㩒／㩒住（`onStart` 被叫 2 次）、`OpenPortraitBooklet.test` 滑鼠同手指㩒旋鈕（`onTurnStart` 被叫 1 次）——全部係行為未有，唔係 import／打錯字。另外兩個（「蓋住之前開始嘅擰照做完」、「收咗歌書旋鈕照用得」）修正前已經綠，屬護欄測試，合理。`fix:` commit 冇改測試檔。
- **修正最小**：`Knob.tsx` 淨係 `onPointerDown={covered ? undefined : handlers.onPointerDown}`（喺 `{...handlers}` 之後，覆蓋生效）；`onPointerMove`／`Up`／`Cancel`／`LostPointerCapture` 照掛，所以 pointer capture 期間蓋住嘅手勢照吸附、照 `onGrab(false)`，唔會卡喺「㩒住」。如果改做成組 handler 唔掛，「finish a turn begun before it was covered」會紅（rerender 後 `pointerUp` 冇 handler），護欄有效。
- **鍵盤**：`tabIndex={covered ? -1 : 0}`、`aria-hidden` 冇改；歌書開住時 focus 喺歌書（focus trap），旋鈕 Tab 唔到，行為同修正前一樣。
- **手機、闔上・直、打開・橫冇 regression**：`covered` 只由 `DialControls`（`listOpen || bookletOpen`）傳入；手機歌書暗層（QA L2：旋鈕中心 = `booklet-veil`）、弧線歌單暗層（`ArcVeil` 淨係喺碟軸開洞，旋鈕唔喺洞入面）、打開・橫全舞台暗層都本身蓋住旋鈕，pointer 從來去唔到旋鈕，拎走 `onPointerDown` 冇可觀察分別。`SplitSceneBooklet`、`HomeSceneBooklet` 照過。
- **收歌書後恢復**：`OpenPortraitBooklet.test`「should take the knob again once the booklet is closed」用 `Live`（i 掣真改 overlay）驗 `onTurnStart` 叫 1 次。
- **CSS**：`.knob[aria-hidden='true']` 同 `.knob:active` 特異度一樣（0,2,0），寫喺後面所以蓋住時連 `:active` 都係 `default`；`knobCss.node.test` 照過。
- **W-173（`8cd50c4`）**：臨時喺工作目錄將 `LidBooklet.tsx` `lyricDrop={lowering.lyrics}` 改做 `{0}`，兩個新測試（中心位提示 y、暫停直排唱緊嗰句 y）即刻紅，還原後綠——之前「mutation 後全綠」嘅缺口已補。`vi.stubGlobal('fetch')` 有 `afterEach` `vi.unstubAllGlobals()` 清理。W-173 關閉。
- **版本**：日常入 `develop`，播放端唔使升版；冇改 Worker。

### 🟢 Suggestion

- S-945 `useKnobGesture`：蓋住之前已㩒落、蓋住之後先鬆手嘅**輕㩒**（`toggle` → `onStart`），或者㩒住計時器喺蓋住後到期（`markHeld` → `openOnce`），照會叫 `onTurnStart`，真 reducer 會收歌書開揀碟。要兩隻手指（一隻㩒住旋鈕、一隻㩒 i）先觸發，同手機暗層下 pointer capture 嘅行為一致，唔 block；如果想完全唔郁，可以喺 `covered` 由 false 變 true 時 `drop()` 未郁過嘅手勢（擰緊嘅照做完）。

### Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-167e（CUI-0002 re-review）
  branch: feature/t-167e-lid-booklet
  head: e5bf684
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related Knob.tsx／knob.css 29 檔 389 測試；knob + 三個歌書場景 12 檔 173 測試
    coverage: pass  # 改動係一個條件 + 一條 CSS，兩個分支都有測試
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: [S-945]
  resolved: [W-173]
  next_action: invoke_qa
  next_agent: quality-assurance
  context: "CUI-0002 修正通過：covered 時旋鈕唔掛 onPointerDown，其餘 handler 照掛，擰緊嘅手勢照吸附。TDD 紅燈 3 個（行為未有）；手機、打開・橫旋鈕本身喺暗層下，冇分別；收歌書後旋鈕照用得；鍵盤路徑不變。W-173 測試 mutation 驗過有效，關閉。QA：重跑 S1 player-dial（Knob.tsx、knob.css）同 player-booklet（OpenPortraitBooklet.test），harness knob.cjs 驗打開・直 click／tap 冇 handler、手機照舊 booklet-veil；驗完將 CUI-0002 移去 done。S-945 入 backlog。"
```
