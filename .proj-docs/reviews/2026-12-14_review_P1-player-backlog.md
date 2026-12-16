# Code Review — P1 播放端 backlog 批次（B-138、B-137、B-127、B-026、B-096 ①、B-145、B-139、B-146、B-150、B-153、B-155、B-168 ①③、B-152、B-169 ②）

- 日期：2026-12-14
- 審閱者：Code Reviewer（subagent）
- 目標：`claude/festive-mayer-53f215`，`5662c8a..fab0415`（21 個 commit，淨改 `apps/player`）
- Tier：T2（行為修正 + 細 refactor）
- 總評：✅ pass（95）— 冇 🔴；1 條 🟡（B-145 仲有淺色帶：右邊幼紋只畫到 1080）；3 條 🟢

## Hard Gates

all pass：lint、typecheck、build 由 developer 跑（exit 0）；reviewer 重跑 diff 相關 unit（`useTvRisen`、`resume`、`labelWord`、`rotate-notice/**`、`tvCss`、`stageCss`、`spindle/**`、`metal-button/**`、`idleReload`、`HomeSceneMarkup`、`useNeedsPortrait`、`duoSplit`、`partsMarkup`）275 測試全綠；Coverage：每個行為改動都有新測試覆蓋新分支；Security n/a（冇新依賴）。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 20 | 25 | W-179：B-145 放大咗，但 backlog 講嘅淺色帶仲喺度 |
| 安全性 | 20 | 20 | 純畫面／本機儲存 |
| 可維護性 | 20 | 20 | `splitSize`、`columnFonts`、`mvLabel`、`FocusRing` 抽得乾淨 |
| 測試覆蓋 | 15 | 15 | 每個 fix 都係先 `test:` 後 `fix:`，新測試喺舊 code 會 fail（逐個按舊 code 推過） |
| 性能 | 10 | 10 | 圓標字快取兩層 WeakMap，冇洩漏 |
| 代碼風格 | 10 | 10 | 冇 magic number；命名合規 |
| **總分** | **95** | **100** | |

**結果：✅ pass**（W-179 要喺 B-145 關之前修）

## 🟡 Warning

### W-179 B-145：電腦「請打直」右邊仍然有淺色帶（幼紋只鋪到 x = 1080）

- 位置：`apps/player/src/components/rotate-notice/RotateSvg.tsx` `<StageGrain y={0} height={height} />`
- **L1**：backlog B-145 嘅症狀就係「電腦（1280 × 1024）出『請打直』時……右邊有一條淺色帶」；用戶 2026-12-14 揀「放大填滿」。今次只改咗 `rotateFit` 放大，症狀冇消失。
- **L2**：主 session 截圖 `p1-rotate-1280x1024.png`（P1 build 嘅 vite preview，1280 × 1024，滑鼠）：唱片機同右邊資訊已經放大、螺絲去到視窗四角，但 x ≈ 1080–1280 有一條明顯淺色直帶。
- **L3（原因）**：`StageGrain` 嘅 `width` 預設 `DESIGN_WIDTH`（1080，`components/textures/StageGrain.tsx`）。`RotateSvg` 嘅 viewBox 係 `0 0 <螢幕闊> <螢幕高>`（CSS px），紙底 `<rect width={width}>` 鋪滿，但幼紋（multiply、令底色暗少少）冇傳 `width`，只鋪到 x = 1080，所以 1080 以右係冇幼紋、較淺嘅紙色。手機打橫最闊約 956 px，所以手機一直睇唔到；B-145 前電腦版都有同一條帶（R1 截圖嗰條就係佢），同放唔放大無關。
- 方案 A（推薦）：`<StageGrain y={0} height={height} width={width} />`。一行；`StageGrain` 已經支援 `width`（B-166 ①）。測試：`RotateNotice.test` 或者新 `RotateSvg` 測試，畫 1280 × 1024，斷言 `rect[fill="url(#…grain…)"]`（或者 `StageGrain` 嗰個 rect）嘅 `width` = 1280。
- 方案 B：`StageGrain` 預設改為 `100%`。影響所有舞台用法（Duo 右屏有自己 `x`／`width`），範圍大，唔建議。

修訂代碼（方案 A）：

```tsx
<rect width={width} height={height} fill={`url(#${PAPER_ID})`} />
{/* 幼紋同紙底一樣鋪滿成個畫面（StageGrain 預設只係舞台闊 1080；W-179） */}
<StageGrain y={0} height={height} width={width} />
```

## 🟢 Suggestion / Observation（backlog，唔 block）

- S-993 改名之後文件未跟：`.claude/CLAUDE.md` player-pwa 鏈仲寫 `src/stage/{deviceClass,usePhoneLandscape}`；`.proj-docs/qa/plans/player-pwa.md`、`duo-integration.md` 列 `usePhoneLandscape.ts`／`.test.ts`；Technical Spec 有 `usePhoneLandscape`、`IDLE_RELOAD_MS`。QA S1 前更新（frozen plan 嘅檔案清單會搵唔到檔）。
- S-994 `apps/player/src/stage/stage.css` `.stage-frame` 註解「蓋成個舞台嘅 HTML 層（MV 模糊層、Preload 黑底）用呢個 inset」：MV 模糊層已經唔用 `--stage-bleed-inset`，改為淨講 Preload 黑底。
- S-995 `tv.css` `.tv-veil` 用 `position: fixed` 靠「祖先冇 transform／filter／will-change／contain」（而家核對屬實），但冇測試守住；將來任何祖先加 transform，模糊層會靜靜縮返入嗰個祖先。可以喺 `stageCss.node.test` 加一條：`.stage-frame`、`.stage`、`.home-layer` 冇 transform／filter（Observation）。

## 核對結果

- **B-096 ① 副作用（Duo 打開・橫、HomeView）**：`.tv-veil` 改 fixed 之後，模糊層 + 㩒落去熄機（`useVeilTap` 喺 `.tv`，veil 係 child，click bubble 上去）蓋成個視窗。Duo 打開・橫（`SplitTv`）視窗 = 兩屏，同舞台幾乎一樣；電腦闊屏打開・橫（T-095）兩邊而家都模糊，正正係 S-269 要嘅「唔留接縫」。HomeView（`SquareTv`）視窗 ≈ 正方舞台 + 延伸，分別只係邊位幾 px。D116／CR-020「㩒電視以外收電視」：舞台外面都係「電視以外」，一致。上下延伸位仍然由 `.stage-guard`（DOM 次序喺後）接住，同之前一樣唔觸發。Duo 打開・直（`LidTv`）`veil={false}`，唔受影響。祖先 CSS 已 grep：`stage.css`、`homeScene.css`、`global.css` 冇 transform／filter；`mvDeck.css` 嘅 transform 喺控制條，唔係電視祖先。**可以接受**。
- **B-026**：`partsMarkup` 快照淨加 8 個 focus-ring `<circle>`；`HomeSceneMarkup` 快照（b819b4a）用 token 級 diff 核對，淨係插入 4 款 focus-ring（唱片夾 r 82.6、3 粒細掣 r 60.92），冇其他改動。focus 圈半徑同感應圓一致（Spindle 用同一個 `px(spindleHitRadius)`；MetalButton 用 `hitRadius`）。`:not(a, b)` selector list 喺 Safari 9+ 支援。
- **B-152**：4daa18f 快照 token 級 diff 174 處，全部係 id（`arc-list-r1s-0` → `arc-list-id0-0` 等），token 數目不變。`useSvgId` 14 個前綴冇一個係另一個嘅前綴，`startsWith(prefix-)` 計數唔會串。
- **B-169 ②**：`useTvRisen` 加記 `tvOpen`；轉機時 `risen = 上次 tvOpen && 今次 tvOpen`，同一次 render 開嘅電視照升起；`tvOpen` 變而 mode 不變時 `risen && tvOpen`（開 = false、收 = false）。render 入面 setState 之後下一次 state 同 props 一致，唔會 loop。
- **B-138**：`PlaybackStatus` 只有 idle／playing／paused／ended／error；非 playing 冇連續 `timeupdate`，位置一變即寫唔會狂寫；位置冇變唔寫（測試有驗 `writes` 不變）。
- **B-145**：`containScale` 以安全區高（右邊）同螢幕高（左邊）> 500 先放大；手機打橫（≤ 430）照舊唔放大。`rotate-notice` import `deviceClass` 同屬 player-pwa。
- **B-127**：兩層 WeakMap（量字函數或版面 → 版面 → 字），冇 measure 時 owner = layout 自己，冇洩漏。
- **Refactor（B-139、B-146、B-150、B-153、B-155、B-168 ①③）**：純搬／改名，`RIGHT_TURN` = `{ side: 'right', turnDeg: 0 }` 同舊預設一樣；`SPLIT_SIZE` 數值同舊 `SPLIT` 一樣；repo 入面 code 冇殘留舊名（文件見 S-993）。
- **TDD**：每個 fix 都係 `test:` → `fix:`；B-137 淨加測試（補舊 code 覆蓋）；refactor 冇夾行為改動。
- **版本**：淨改 `apps/player`，唔使升 `apps/api`；日常入 `develop` 唔升播放端版本。

## ✅ 做得好嘅地方

- 快照兩次更新都有寫明「只係 focus-ring／id」，而且真係核對得到。
- `useTvRisen` 用「由 props 調整 state」記上一次 `tvOpen`，冇加 ref／effect，冇閃一格。
- `splitSize.ts` 斷咗 `deviceClass` → 成條打開・橫版面表嘅 import 鏈。

## Handoff receipt

```handoff-receipt
  from: code-reviewer
  task: P1-player-backlog
  branch: claude/festive-mayer-53f215
  head: fab0415
  status: pass
  score: 95
  hard_gates:
    lint: pass  # developer 報 exit 0
    typecheck: pass  # developer 報 exit 0
    tests: pass  # diff 相關 player unit 275 測試
    coverage: pass  # 每個行為改動都有新測試
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: [W-179]
    suggestion: [S-993, S-994, S-995]
  next_action: invoke_developer
  next_agent: developer
  context: "Score 95 = pass，但 W-179 係 B-145 嘅另一半（用戶揀咗『放大填滿』，淺色帶仍在）：RotateSvg 嘅 StageGrain 冇傳 width，預設 DESIGN_WIDTH 1080，螢幕闊過 1080 嗰段冇幼紋。修：<StageGrain y={0} height={height} width={width} />；先 test:（1280 × 1024 幼紋 rect width = 1280）再 fix: W-179。修完淨 re-review W-179。B-096 ① fixed 模糊層喺 Duo 打開・橫同 HomeView 蓋成個視窗：已核對，同 D116／S-269 一致，接受。S-993（CLAUDE.md、QA plan、Tech Spec 嘅 usePhoneLandscape／IDLE_RELOAD_MS）建議 QA S1 前更新。QA 鏈：player-pwa（rotate-notice、useNeedsPortrait、idleReload）、player-mv（tv.css、mvLabel、useTvRisen）、player-core（Spindle、MetalButton、FocusRing、HomeSceneMarkup）、player-playback（resume）、player-holding（columnFonts）、player-foundation（splitSize、duoSplit、phone）。報告未 commit。"
```
