# Code Review — T-167f 機蓋側板電視、唱盤 MV 資訊（Duo 打開・直）

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-167f-lid-tv`（HEAD ae11a19），base `git merge-base HEAD origin/develop` = 05e8015
- Commit：a661cea `refactor:`（`LidFrame` 搬去 `src/stage/`、export `lidFit`，S-942）、ed6397b `test:`（`bleedClearance.test` 用 `tvPlacement`，B-175 ①）、01dd195 `test:`（紅燈）、5c7eeb7 `feat:`、ca6ac62 merge develop、ae11a19 `docs:`（CLAUDE.md 鏈表）
- Tier：T2（新元件 + 側板電視外觀按高度一般化 + `Tv` 拆層）
- 總評：✅ pass — 冇 🔴／🟡；4 條 🟢

## Hard Gates

all pass — `npm run lint` ✅、`npm run typecheck` ✅；`vitest related`（24 個改動非測試檔）113 檔 1593 測試 ✅；另外指定跑 `AppMv`、`HomeSceneMarkup`（快照冇改）、`splitTv`、`lidTv`、`AppSplit` ✅；coverage（改動核心檔：`LidTv`、`TvMotion`、`Tv`、`Side*`、`MvDeck`、`OpenPortraitScene`、`mvDeckView`、`tvSide`、`LidFrame`）lines 98.3%、branch 95.2%；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                                                               |
| -------- | ------ | ------- | ---------------------------------------------------------------------------------- |
| 正確性   | 25     | 25      | 次序、時長、落差同設計稿 `openPortraitInner()` MV 分支 / `mvDeck()` 一致；S-928 處理 |
| 安全性   | 20     | 20      | 純畫面                                                                             |
| 可維護性 | 20     | 20      | `TvMotion` / `TvClip` 拆得乾淨；`sideSkinOf` 唔抄外觀表；🟢 只係層次同小重複       |
| 測試覆蓋 | 15     | 15      | 新行為全部有測試；手機 / 打開・橫零改變已逐 byte 核對                              |
| 性能     | 10     | 10      | `sideSkinOf` 同高度只生成一次；`lidFit` 有 `useMemo`                               |
| 代碼風格 | 10     | 10      | 長度合規（最長 `SideScreenInfo` 135 行）；常數有名                                 |
| **總分** | **100**| **100** |                                                                                    |

**結果：✅ pass**

## 核對結果

- **TDD**：worktree 跑 01dd195，7 檔 15 個測試 + 3 檔 import 失敗，原因全部係行為未有（`./LidTv`、`./mvDeckView`、`mvDeck.css` 未存在；`sideSkinOf is not a function`；`mv-deck` 未出；token 未有），唔係打錯字。`feat:` commit 冇改測試檔；ed6397b 淨改測試（換 helper），本身綠。
- **手機零改變**：自己寫臨時測試，喺 base（05e8015）同 HEAD 各 render 手機 `Tv`（`PHONE_LAYOUT`）同 `SplitTv`，`innerHTML` 逐 byte 一樣（53 027 bytes）。`TvClip` 冇 `bottom` 時用 Fragment，`veil` 預設 `true`，所以 DOM 一樣。`AppMv.test`、`HomeSceneMarkup` 快照照過。
- **打開・橫**：`sideSkinOf(755)` 返原本嘅 `SIDE_TV_SKIN`（同一個物件），`splitTv.test`、`SplitTv.test` 照過。
- **設計稿**：MV 分支 = machine → `mv-deck`（`stageBg` + `screws` + `translate(0 FOLD_Y)` 嘅 `info`）→ 機蓋 `<svg>`（1080 × 773 側板電視）→ `lidLook()`；app = 唱片機（inert）+ `MvDeck`（StageSvg `over`）→ `LidTv`（機蓋底色 → 電視 → 摺位）。摺位喺電視上面而且只畫一次（`Over` 開 MV 時唔畫摺位，交 `LidTv`）。`mvDeckIn .5s cubic-bezier(.2,.8,.3,1) .3s`、`mvDeckOut .45s ease .17s`、落差 60 一致。截圖 `dev-mv` 同 `mock-11` 版面一致。
- **a11y**：電視開住 `home-layer` inert（HomeScene 原有），`MvDeck` `aria-hidden`；機蓋底色、摺位 `aria-hidden` + `pointer-events: none`，㩒落去交返 `.tv` 根（`useVeilTap`）。focus 入電視、Esc = ■、focus 交返同手機一樣。
- **Motion**：時長全部經 `MOTION.scene.mvDeck*` + `tokens.css`（node test 鎖住一致）；out 兩個同 `tvDrop*` 共用常數；170 + 450 = 620 < `tvCloseMs` 630，淡出做完先 unmount。動畫只喺 `prefers-reduced-motion: no-preference` 入面；減少動態效果時 `mvController` 收埋係 0 ms，所以資訊即刻走。
- **i18n**：冇新介面文字；狀態沿用 `miniTurntable.playing/paused`、`track.failed`。
- **B-175 ②**：機蓋縮放 1，44 pt = 77.6 單位 < 掣距 79.6，測試鎖住 ≥ 44 pt；唔加上限合理。

### Developer 決定

1. **㩒唱盤嗰半 = ■**：同意。跟手機 U-34「㩒電視以外 = ■」；設計稿冇講觸控。
2. **高畫面電視貼頂、中間係機蓋底色**：同意，同 `LidFrame`／歌書（T-167e）做法一致；記入 U-39 真機確認。
3. **卡嘅總長用 MV 嘅**：同意。設計稿係靜態數字（`MV.time` 0:07，總長借咗唱片嘅 4:31）；進度線用 MV progress，總長用 MV 先一致。記入 U-39。
4. **熄機淡出期間顯示「播放中」**：同意。設計稿 `mvDeck` 用 `paused: st.mvPaused`，熄機時都係 false，即係同樣顯示播放中。
5. **版本號唔喺唱盤嗰半**（有更新時）：同意。冇更新時照出版本號（同設計稿 `info()` 一樣）；有更新時更新掣喺機蓋（電視後面），同手機電視開住時更新掣 inert 一樣。
6. **拎住另一隻碟時：卡跟載入嘅歌，大字跟顯示緊嘅碟**：同意，同機蓋歌資訊卡（T-167c）規則一致。

## 🟢 Suggestion（backlog，唔 block）

- S-946 `stage/LidFrame.tsx` import `../app/foldLine`，係 `src/stage` 第一個 import `app` 嘅檔；`components/tv/LidTv.tsx` 亦 import `app/foldLine` 同 `app/OpenPortraitFold`（元件 import app 元件）。`foldLine` 係純幾何，建議搬去 `src/stage/`（player-foundation），`OpenPortraitFold` 可以考慮搬去 `stage` 或 `components`。
- S-947 `LidTv` 自己 `useMemo(() => lidFit(stage, fold.y))`，同 `LidFrame` 重複；可以喺 `stage/LidFrame.tsx` export 一個 `useLidFit(foldY)` 兩邊共用。
- S-948 `SideTvBody.tsx` 新 `interface Box { x; y; w; h }` 同 `stage/layouts` 嘅 `TvBox` 一樣（`roundRect` 本身收 `TvBox`）；用返 `TvBox`。
- S-949 U-39 真機時一齊確認：高畫面電視同摺位中間嗰截機蓋底色、卡總長用 MV 長度（設計稿寫唱片長度）、㩒唱盤嗰半 = ■。

## ✅ 做得好嘅地方

- `TvMotion`／`TvClip` 拆層冇改手機 DOM（逐 byte 核對過），`TvLayer` 注入令 `HomeScene` 唔使知機蓋電視。
- `sideSkinOf` 用快取 + 755 返原物件，打開・橫零風險。
- `mvDeckOut*` 同 `tvDrop*` 共用常數，淡出同電視收埋唔會甩。

## 修訂代碼

冇 🔴／🟡，唔使修訂。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-167f
  branch: feature/t-167f-lid-tv
  head: ae11a19
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 113 檔 1593 測試；AppMv、HomeSceneMarkup 快照、splitTv、lidTv、AppSplit 指定跑
    coverage: pass  # 改動核心檔 lines 98.3%、branch 95.2%
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: [S-946, S-947, S-948, S-949]
  next_action: invoke_qa
  next_agent: quality-assurance
  context: "T-167f 冇 🔴／🟡。TDD 紅燈 worktree 實測（模組未有、sideSkinOf 未有、token 未有）；feat commit 冇改測試。手機 Tv 同 SplitTv markup base vs HEAD 逐 byte 一樣；AppMv、HomeSceneMarkup、splitTv 照過。六個 developer 決定同意（2、3、㩒唱盤 = ■ 記入 U-39：S-949）。S-946–S-948 係層次／小重複 backlog。QA 鏈：player-mv（components/tv/**：LidTv、TvMotion、Tv、Side*、TvSets、tv.css；skin/tvSide；app/{MvDeck,mvDeck.css,mvDeckView,OpenPortraitMv.test}）、player-core（OpenPortraitScene）、player-home（HomeScene、homeView）、player-foundation（stage/LidFrame、config/motion、tokens.css）、player-booklet（LidBooklet import）。"
```
