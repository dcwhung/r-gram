# Batch Review: 2026-12-04, CR-019 round 2（D175 A、T-145、T-146、T-147、D180）

- 日期：2026-12-04 10:20 UTC
- 審閱者：Code Reviewer（獨立；冇寫過呢啲 code）
- 目標：`claude/happy-maxwell-98i586` `992fdf8..8eba932`
  - D175 A：test `ba7f627` → fix `a571750` → docs `e34c465`
  - T-145：merge `3b9e092`（test `10c032d` → feat `2159c36`）
  - T-146：merge `2d3b20b`（test `79eac82` → feat `020a861`；test `8340111` → feat `73e2a68`）
  - T-147：merge `5eb5c0f`（test `26bbe7c` → feat `154ec27`；連 `SvgDefs` 合併處理）
  - D180：test `59e8664` → feat `ddf10c0` → docs `8eba932`（review 期間 main agent 加，範圍擴到 HEAD）
- 依據：FS §CR-019（D172–D179）；TS「CR-019 對技術設計的影響」；Plan T-145／T-146／T-147、C6–C8；設計稿第 25 版 `src/realistic.js`、`src/template.html`；round 1 報告
- Tier：T2（`player-core`、`player-dial`、`player-home`、`player-holding`、`player-foundation`）
- 總評：**✅ pass**。冇 🔴。1 個 🟡（W-088，用戶截圖嗰個問題，屬 T-145）已經由 D180 修好。另有 8 個 🟢（S-653 至 S-660）。lane 報告嘅 14 個偏離全部接受。S-649 已關；S-651 唱臂部分已關，電視留 T-148。

## Hard Gates

全部 pass。main agent 喺 `5eb5c0f` 跑過 lint、typecheck、player vitest（2741）；喺 `8eba932` 再跑 player vitest（2746）。D180 相關（`favourites`、`tokens`、`homeView`、`miniView`）Reviewer 重跑，224 / 224 過。Reviewer 重跑 diff 相關嘅測試：`knob`、`metal`、`metal-button`、`spindle`、`disc`、`platter`、`tonearm`、`mini-turntable`、`stage/layouts`、`tokens`，56 個檔、673 / 673 過。
另外用一個臨時 probe 測試 render `<SvgDefs>`，冇重複 id（`rs-sunk` 得一個）。probe 已經刪咗。
TDD：每對都係 `test:` 先；feat commit 冇改測試檔（B-114）。每對 commit 同一秒，應該係事後拆開；次序同檔案分得啱。Version bump：n/a。

## 整體 verdict

| 項目 | 分數 | Status | C / W / S |
| --- | --- | --- | --- |
| A：D175 A 灰字 | 100 | ✅ pass | 0 / 0 / S-653 |
| B：T-145 金屬零件 | 95 | ✅ pass | 0 / W-088 / S-654、S-655 |
| C：T-146 唱盤同黑膠 | 100 | ✅ pass | 0 / 0 / S-656 |
| D：T-147 唱臂同小燈（連合併處理） | 100 | ✅ pass | 0 / 0 / S-657、S-658、S-659 |
| E：D180 灰色專輯預設綠 | 100 | ✅ pass | 0 / 0 / S-660 |
| **整體** | — | **✅ pass** | 0 / 1（已修）/ 8 |

T-145 喺正確性扣 5 分（W-088，已由 D180 修好；分數記錄 review 時嘅狀態），其餘維度都係滿分。

## Section A：D175 A（`#67635b`）

- 對比 Reviewer 自己計過：`#67635b` 對 `#ece6d9` 4.81、對 `#f7f3ea` 5.40、對 `#fefcf7` 5.83。`--color-info-soft` 對最暗色標 6.26。新測試逐隻灰字 token 對最暗色標驗 4.5:1，**S-649 關閉**。
- grain 用 multiply 0.36 會再暗少少，4.81 有位頂住。交 QA 截圖確認。
- 🟢 S-653 TS「各零件」第一行寫「`--color-version` 跟設計稿」，但而家係 `#67635b`，設計稿係 `#6f6b63`。改做「同 faint 一樣（D175 A）」。

## Section B：T-145 金屬零件

- C6 ✅：
  - 著燈光圈、旋鈕指針（`accent`）、進度圈、歌號照舊用專輯色。
  - icon 凹刻有白色錯位。停用時蓋象牙色圓。
  - `metalParts` 嘅數同 `buttonReal`、`knobReal`、`tickReal`、`screwsReal`、`recordWeightReal` 逐個對過。`RealGradients` 同 `REAL_DEFS` 都對過。
- 偏離判斷：
  - (a) 高光唔用 `shadowX`：接受。設計稿四處（icon、刻度、指針、螺絲坑）都向右下，係高光，唔係落影。
  - (b) 每件零件用自己嘅 k：接受。設計稿本身係咁計（`BTN.r/16.3`、`r/28`、`r/28.5`、`11/4.3`），同 `PREVIEW_TO_DESIGN` 差約 1%，跟設計稿先啱。
  - (c) 壓碟落影搬入 `RecordWeight`，細唱片機都用新壓碟：接受（D178）。冇 CSS 或者 code 靠外層 `hub-shadow` 嘅位置。
  - (d) `weight.top`、`weight.turned`：係死資料，見 S-654。
- 🟡 **W-088** `metal-button/RealButtonFace.tsx`：專輯冇色相時，著燈 icon 喺銀色掣面差唔多睇唔到。
  - L1：FS「著燈」一行寫「邊個模式只靠 icon 分」，FS 細掣一行寫「著燈時外圈同 icon 一齊轉專輯色」。icon 睇唔到，就分唔到播放模式。
  - L2：用戶截圖 `r2-mode-btn.png`（Apollo 18）。Reviewer 計過對比：
    - `NEUTRAL_GLOW` `#eceef2` 對新拉絲鋁平均色 `#d6d7d7` 係 1.24；掣中心加埋 `rs-hi` 白光，大約 1.1。
    - 舊車床面平均色 `#c2c2c2` 係 1.53，暗嗰啲扇形 `#9c9c9c` 有 2.36。
    - 新加嘅白色錯位亦係近白，所以成個 icon 變咗一個白色凸字，冇深色芯。
  - L3：`glowColor()` 喺色度 < 0.05 時一律出 `NEUTRAL_GLOW`，所以所有灰色專輯都中。有色相嘅專輯靠色相仍然分得出，唔受影響。
  - 經典外觀有冇 fallback：冇。v16 起著燈 icon 已經係 `glow`，冇任何對比保護，只係車床面暗啲，所以未咁明顯。設計稿第 25 版 `buttonReal` 都係用 `glow`；D176 講明設計稿嘅灰色只係示意，冇試過近白。結論：銀色掣面令問題變差，算回歸。
  - 修正方案：
    - 方案 A：只改冇色相嘅情況，icon 改用 `accent`。灰色專輯係 `#6e6e6e`，對比 3.54；光圈照用 `glow`。改動最細，亦符合「專輯色」。
    - 方案 B：通用對比下限：`glow` 對掣面 < 3:1 就用 `accent`。會改到黃、綠、青色專輯嘅樣，要用戶拍板。
    - 方案 C：喺來源改，冇色相嘅專輯用預設著燈色。
  - **已修（D180）**：用戶揀咗方案 C，預設綠 `hsl(146 95% 52%)`（`ddf10c0`、`8eba932`）。審閱見 Section E。W-088 關閉。
- 🟢 S-654 `phone.ts` `WEIGHT.top`、`WEIGHT.turned`，連 `WeightLayout` 同 `phone.test`：已經冇 code 讀。經典外觀已經拎走（TS 總原則 1），應該一齊刪。同一個檔嘅 `ring`、`ringWidth`、`inlay` 仲有用，要留。
- 🟢 S-655（唔係今次嘅回歸）：冇色相嘅專輯，著燈光圈喺象牙底大約只有 1.05:1，經典白底都一樣睇唔到。D180 改咗用綠色光圈，已經順帶解決（綠色喺象牙底靠色相睇得清）；留低記錄，唔使再做。

## Section C：T-146 唱盤同黑膠

- C7 ✅：
  - 只有 `disc-cover` 轉（`disc.css`，同之前一樣）。`vinyl` 紋理同 `label-rim` 喺轉動組外面，所以反光唔轉，碟芯跟碟轉。
  - 坑紋、分軌、扇形反光全部喺 T-143 嘅 `vinyl` 靜止點陣入面，碟轉唔使逐格重畫。
- 偏離判斷：
  - (e) 反光同坑紋放喺同一張靜止紋理：接受。設計稿 `REAL_TEX.vinyl` 本身就係咁（`texConic(TEX_SHEEN)` 喺同一張 canvas）。兩樣都唔轉，分開兩層冇分別，C7 嘅意思成立。字眼要改，見 S-656。
  - (f) 圓標落影用放射漸變：接受。碟疊入面嘅碟唔可以有模糊濾鏡（T-131）。`blurredRing` 用 erf 計高斯橫切面，有 node 測試；位置、粗幼、σ 同設計稿一樣（`labelR + 1.2k`、`2k`、`1.5k`）。
  - (g) 唱盤落影預先砌成圖：接受。濾鏡範圍 15%，夠包住 3σ 加位移（大約 13%，Reviewer 計過）。開 app 預先砌，同碟落影一樣。
  - (h) 碟落影 blur 2.94（= 1.5 × 500 / 254.7）、不透明度 0.65，落影圖解像度由 ¼ 改 ½：接受。margin 20 ≥ 3σ 加位移（13.1）。
- Observation（交 T-150 / R-045）：dpr 3 時碟落影圖大約 2 × 768² 加唱盤落影圖約 500²，大約 6 MB，要計入記憶體量度。
- 🟢 S-656 文件：Plan T-146 一行同 C7 仲寫「坑紋入 T-131 碟面點陣、反光另一層唔轉」，TS「唱盤同黑膠」一行亦一樣。改做「坑紋同反光喺 T-143 `vinyl` 靜止紋理；圓標落影用放射漸變；唱盤落影預先砌圖」。

## Section D：T-147 唱臂同小燈

- C8 ✅：
  - 播放 99.2、泊位 176 不變。升針 `scale(1.018)`，影由 (−11, 8) 移去 (−18, 14)。
  - 小燈喺唱頭座標 (14, 0)：播緊用專輯色加光暈；停咗係 `#2a2b2e`；開場要等放低（`armLook` 嘅 `swing`／`drop` 都係 `lit: false`）。
- 轉動途中落影嘅推導：外層係 `R(θ)`，裏面係 `S(s)·R(−θ)·T(o)·R(θ)`。因為 s 係均勻縮放，所以等於 `S(s)·T(o)·R(θ)`。兩層 `tonearm-shadow-turn` 同 `.tonearm-arm` 用同一個 duration 同 easing，而且轉動函數列表一樣，CSS 會逐個 function 線性插值，所以每一格都抵銷，影一直喺左下。`instant` 時三層都冇過場。
- 偏離判斷：
  - (i) 用 SVG transform 換算座標：接受，同 TS 寫嘅 `scale(RS) rotate(-99.2) translate(-pivot)` 一樣。
  - (j) 落影分三層 group：接受。推導見上；設計稿用一個 transform 寫，效果一樣。
  - (k) 小燈第一次著只淡入光暈：接受做 Observation。舊 app（`992fdf8` 嘅 `tonearm.css`）已經係咁。設計稿係成組 `[data-swap="led"]` 延遲 0.81 s 淡入；分別只係個點早咗 120 ms 變色，C8 嘅「等放低先著」照樣成立。
  - (l) id 用 `rg-arm-*`：接受，同 `DEF` 嘅 `rg-*` 唔會撞。
  - (m) 刪 `armShape` 測試：接受。新形狀由 `skin/tonearm.node.test`（軸心、主管方向、落影、小燈）同 `Tonearm.test` 頂上。`clearance.test` 改用 J 位主管最粗嗰層計管粗，條件冇放鬆。
- 合併處理（`SvgDefs`）：
  - 冇問題。兩份 `rs-sunk` 嘅方向同色標逐個一樣，留 `RealGradients` 嗰份，`DEF.sunk` 照樣解析到。probe 確認 HEAD 冇重複 id。
  - 中間 commit `2d3b20b` 曾經有兩份，HEAD 已經冇，唔影響。
- **S-651**：唱臂部分已關（臂管、配重、唱頭、底座全部向左下）。`TvShell`、`TvDial` 未改，留 T-148 打勾時核對。
- 🟢 S-657 TS「唱臂」一行嘅檔案清單仲有 `armShape`。改做 `tonearm/{Tonearm,ArmTube,ArmBase,ArmShadow,ArmLed,ArmDefs,armFrame,armParts,armPaints,armDefIds}`、`stage/layouts/skin/tonearm`。
- 🟢 S-658 落影位移嘅寫法三個表唔一致：`metalParts` 寫正數，畫嘅時候先 `shadowX` 反轉；`skin/platter`、`skin/tonearm` 直接寫負數。統一做其中一種，免得之後有人加錯方向。
- 🟢 S-659 `rs-sunk` 有兩個常數：`DEF.sunk` 同 `REAL_DEF.sunk`。建議 `DEF.sunk = REAL_DEF.sunk` 直接引用，並且加一個「共用 defs 冇重複 id」嘅測試，今次合併就靠呢個保護。

## Section E：D180 灰色專輯預設綠（`59e8664`、`ddf10c0`、`8eba932`）

- 改動：`discGlow()` 喺 `glowColor()` 出 `NEUTRAL_GLOW` 時改用 `DEFAULT_GLOW`；`--color-glow` 預設值改綠；FS v1.27 加 D180。
- 正確：
  - 著燈色只有 `discGlow` 一個入口（`homeView`、`miniView`）。電視經 `useTv` 用 `view.glow`，所以掣、光圈、小燈、細唱片機、電視全部跟。
  - `glowColor()` 本身回傳 `NEUTRAL_GLOW` 呢個常數，所以用字串比較冇問題。`packages/catalog` 冇改，管理端同 catalog 唔受影響。
  - `glow` 由 hex 變做 `hsl()` 字串：Reviewer 搵唔到有 code 當 `#rrggbb` 解析 glow；SVG `fill`、`stroke` 同 CSS 都食 `hsl()`。`FAVOURITES_GLOW` 本身已經係 `hsl()`，有先例。
  - TDD 次序啱；Favourites 紅色同有色相嘅專輯各有測試。
- Observation：綠色對銀色掣面嘅亮度對比只有 1.02，係靠色相先睇得出，同其他綠色專輯一樣（設計稿 KOMOREBI 用戶睇過）。色盲用戶分唔分得到，歸 D176 嘅整體專輯色規則，唔算 D180 嘅問題。
- 🟢 S-660 FS D180 一行寫「旋鈕指針……一律跟」，但旋鈕指針用嘅係 `accent`（`KnobPointer`、設計稿 `knobReal` 都係），所以灰色專輯嘅指針仍然係灰色 `#6e6e6e`（對拉絲鋁 3.54:1，睇得清）。改 FS 字眼，將「旋鈕指針」拎走；唔使改 code。

## ✅ 做得好嘅地方

- 所有預覽 px 都入咗 `skin/*` 表，元件只係乘 k，同設計稿可以逐行對。
- `blurredRing` 用數學代替模糊濾鏡，保住 T-131 碟疊唔模糊嘅規則。
- 唱臂落影嘅抵銷用 CSS 測試鎖住同一個過場（`tonearmCss.node.test`）。

## 修訂代碼

W-088 已經由 D180（`ddf10c0`）修正，唔使另外改 code。

```
HANDOFF_RECEIPT
type: batch-review
batch: CR-019 round 2 (D175 A, T-145, T-146, T-147, D180)
commits: ba7f627, a571750, e34c465, 3b9e092, 2d3b20b, 5eb5c0f, 59e8664, ddf10c0, 8eba932 (base 992fdf8)
status: pass
score: D175 100, T-145 95, T-146 100, T-147 100, D180 100
hard_gates: lint=pass, type_check=pass, tests=pass (player 2746 at 8eba932; related 673/673 + 224/224), coverage=n/a (not re-run; every new module has unit tests), no_critical=pass, security_scan=n/a (no new deps)
items:
  D175: C 0 / W 0 / S-653
  T-145: C 0 / W-088 / S-654, S-655
  T-146: C 0 / W 0 / S-656
  T-147: C 0 / W 0 / S-657, S-658, S-659
  D180: C 0 / W 0 / S-660
next_action: invoke_qa
context: W-088 is fixed by D180 (ddf10c0) and closed. No re-review is needed. Run QA S1 on player-core (metal-button, metal, disc, platter, spindle), player-dial (knob), player-home and player-holding (tonearm, mini turntable), and player-foundation (stage/layouts/skin, phone.ts, types.ts, tokens), and player-favourites (favouritesAlbum discGlow, D180). S-649 is closed. S-651 is closed for the tonearm; the TV stays open until T-148. Add the T-146 shadow raster memory (about 6 MB at dpr 3) to T-150.
```
