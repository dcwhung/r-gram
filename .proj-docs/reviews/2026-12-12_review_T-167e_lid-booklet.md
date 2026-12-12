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
