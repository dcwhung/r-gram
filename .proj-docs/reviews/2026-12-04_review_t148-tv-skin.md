# Code Review — T-148 擬真 MV 電視（CR-019 D174）

- 日期：2026-12-04；審閱者：Code Reviewer（獨立）
- 範圍：`git diff f198522..e491e3b`（`fe9b5f4` test、`79a800d` feat、合併 `fb3f9c9`、docs `e491e3b`）
- Design Origin：`mockup:_mockups_/home-turntable/index.html` 第 25 版（`src/realistic.js` `TV_PX`、`TV_SHAPES`、`tvSetReal`、`tvKnobReal`、`barrel()`）
- Tier：T2（前端 UI）；QA 鏈：`player-mv`（連 `src/stage/layouts/skin/tv*`）
- 總評：**✅ pass（95）**。冇 🔴。1 個 🟡（W-089 旋鈕把手：指示坑冇畫出嚟，光暗方向唔跟設計稿）。🟢 S-661 至 S-666。開發者報告嘅 7 個偏離全部接受（第 1 個有附註，見 S-661）。S-651 關閉。

## Hard Gates

all pass：lint、typecheck、player vitest 2770 個（main session 喺 HEAD 跑）。Reviewer 另外跑咗相關嘅測試：`components/tv/**`、`skin/tv.node.test`、`tvLayout.test`，7 個檔 68 個測試，全部通過。Coverage、security：n/a（冇新依賴）。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 20 | 25 | W-089 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | 效能留 T-150（見最尾） |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：✅ pass**

## 🟡 W-089 `components/tv/TvDial.tsx` `Handle`、`skin/tvParts.ts` `dial.handle`：把手指示坑冇畫出嚟，光暗方向唔跟設計稿

- **L1**：Design Source `realistic.js` `tvKnobReal()` 嘅把手有三樣嘢。第一，一個深色指示坑（`<rect x="3.9" y="-.8" width="6.4" height="1.6">`）。第二，`rsTvHandle` 漸層，打橫穿過把手：上邊白，下邊深。第三，白色光線喺上邊（`M-11 -2.7H11`）。把手係 45° 時，光邊向右上，即係向光源（D172）。CR-019 寫明電視外觀跟設計稿（D174）。
- **L2**：
  - (a) `<rect {...handle.notch}>` 展開出嚟係 `w`、`h`，唔係 `width`、`height`。我喺 jsdom 渲染 `TvDialFace`，得出 `<rect x="-0.8" y="-10.3" w="1.6" h="6.4" color="#1b1c1e" …>`，冇闊高，所以瀏覽器唔會畫。截圖 `r3-t146-zoom-knobs.png` 確實冇深色坑，設計稿 `live-mv.png` 就有。TS 唔會捉到，因為 JSX spread 唔做多餘屬性檢查。
  - (b) 把手轉做直身之後，`TV_DEF.handle` 仍然係 `DOWN`，所以漸層變咗沿把手長度行，唔再係打橫穿過。結果成支把手係中灰色，冇咗上邊嗰條亮邊。
  - (c) 光線 `M2.7-11V11`：由設計稿轉 −90° 應該係 x = −2.7。指示坑同坑光（x 1.05）有跟住轉，得光線喺另一邊。音量預設 1 時，把手轉 135°，同設計稿嘅 45° 係同一條線，但係光線落咗喺左下（截圖可以見到），即係背光嗰邊。
- **L3**：用戶喺截圖見到嘅會係一支冇方向嘅灰色把手，分唔到扭咗去邊。音量鈕嘅指向就係靠個坑先睇得出。
- **方案 A**：照現時直身畫法改三樣：`notch` 改 `width`、`height`（或者經 `roundRect`）；`handle` 漸層改成打橫（左邊亮 → 右邊深）；光線改 x −2.7。
- **方案 B（推薦）**：把手照抄設計稿嘅打橫數值（`x -12.5 y -3.3 w 25 h 6.6`、`notch`、`shine` 原樣），元件用 `rotate(turn − 90)` 轉。用一個有名常數表示「設計稿 0° = 指向右」。數值可以逐個同 `realistic.js` 對，唔使人手轉座標，(a)(b)(c) 三樣一齊消失。
- 兩個方案都要加一個 DOM 測試：指示坑有 `width`、`height`，而且光線同指示坑喺同一個旋轉之下。

## 🟢 / Observation

- **S-661**（偏離 1，接受）：音量預設 1 → 135°，同設計稿 45° 一模一樣。快轉鈕 `seekRestDeg` −63 嘅把手軸係 27°，設計稿係 18°，而且 W-089 修好之後，指示坑會指去左上，設計稿係右下。C9 要求「旋鈕角度不變」，所以保留 −63 係啱嘅。如果用戶要同設計稿一樣，`seekRestDeg` 改 108 就得，但要用戶決定。TS「MV 電視」一行寫「角度 45／18」，要改做「跟狀態；音量 1 = 設計稿 45°」。
- **S-662**（偏離 5）：機身下面嗰行 `strip.textY` 804 係第 24 版留落嚟嘅數。設計稿係 `(rowY + 4.9) × k` ≈ 807.6，LED 中心係 794.1，app 係 791。成行（字同 LED）高咗約 3.6，唔係淨係 LED 高咗。LED 同字之間嘅距離同設計稿一樣。可以改 `textY: 808`。
- **S-663**（偏離 2，接受）：設計稿腳底係 `928 + 352.8 × k` ≈ 1899.1，所以離底 21 係啱嘅。但 `FLOOR_GAP = 30` 太鬆，建議改做 `toBeCloseTo(1899, 0)`。
- **S-664** 文件：TS「各零件 → MV 電視」一行嘅檔案寫 `stage/layouts/phoneTv.ts`、`tvShapes.ts`，要加 `skin/{tv,tvParts}`、`TvGlassOver`（玻璃喺第二個 SVG，片上面）、掃描線用 CSS、tokens 改咗（拎走 glare、vignette，scan 20%，加 `--color-tv-emboss`）。
- **S-665** `skin/tvParts.ts` `legs.at[1].floorDx: -1.1`：TV 落影資料入面得呢個係負數。數值啱（設計稿右腳貼地影喺腳右邊 1.1），但係同「dx 寫正數」嘅講法唔夾。加一句註解講明，免得有人當錯咗改走。
- **S-666** `#fff`、`#000` 直接寫喺 TSX 入面：`TvLegs` 5 處、`TvGlass` 2 處、`TvDial` 2 處、`TvPanel` 2 處、`TvAntenna` 1 處、`TvStripText` 1 處。其他顏色全部喺 skin 表。建議一齊搬入 `TV_SKIN`／`TV_PARTS`，唔阻。

### 上輪項目

- **S-651：關閉**。電視所有落影（機身兩層、貼地橢圓、邊框、控制板、天線、把手、旋鈕同掣嘅 `RealDrop`）都落左下。`TvSkin.test`「should cast every TV shadow to the bottom left」有覆蓋，同設計稿逐個數對過。
- **S-658：電視部分已跟**。TV 資料一律寫正 dx，畫嘅時候用 `shadowX`（`ShadowOf`、`TvLegs`），高光錯位（`front.lips`）唔反轉，同 `metalParts` 一致；唯一例外見 S-665。`skin/platter`、`skin/tonearm` 仍然寫負數，所以 S-658 保持打開。

### 偏離判斷

1. 旋鈕角度：接受，見 S-661。
2. 機腳離底 21：接受，同設計稿一樣，見 S-663。
3. `TvGlassOver` SVG `clipPath` + CSS 掃描線：接受。`.tv-svg--over` 有 `pointer-events: none`（繼承到子元素），拖旋鈕、㩒掣唔受影響。玻璃唔跟開機縮放，同設計稿 `crt-on` 嘅範圍一樣。filter 同 gradient 經 document id 跨 SVG 引用，Chromium 正常；Safari 交 T-150。
4. `TvLayout` 減欄：接受，typecheck 通過，冇人讀舊欄。
5. 凹刻虛線、`aria-hidden` 白字、LED：接受。虛線就係設計稿嘅 `dashY` 線。`.tv-emboss text` 嘅特異度蓋過 `.tv-title`。LED 見 S-662。
6. Tokens：接受。`rsScan` 係 `opacity .2`，pitch 2、line 0.7，同 skin 表一樣。glare、vignette 已經冇人引用。
7. 旋鈕 glyph 不變：接受。

### C9 同其他檢查

- 冇 CSS `clip-path: path()`：`tvCss.node.test` 同 DOM 測試都有檢查。外殼、機腳、玻璃全部用 SVG `clipPath`。
- 旋鈕拖、鍵盤：`TvKnob`、`TvVolumeKnob`、`TvSeekKnob`、`useKnobDrag`、`knobKeys`、`knobAngle` 冇改，`TvKnobs.test` 全部通過。
- 升起、開機、熄機：`tv.css` 嘅 keyframes 同 `prefers-reduced-motion: no-preference` 範圍冇改。`.tv-antenna` 仲喺底座原點。
- 重複 id：`SvgDefs` 測試涵蓋 `RealGradients`、`ArmDefs`、`TvSkinDefs`，冇重複，全部 `rg-tv-*`。`rg-tv-glass-clip` 喺 `TvGlassOver`，只有一部電視。
- `view.glow`：LED、生效中嘅掣（光圈、圈、icon）都用 glow，所以 D180 嘅綠色適用；進度線用 `accent`（D176）。
- 長度同 magic number：lint 通過。最長嘅 `.tsx` 係 138 行，數值全部喺 skin 表。

## ✅ 做得好嘅地方

- 預覽 px 加一層 `scale(k)`，數值可以逐個同 `realistic.js` 對，濾鏡同線粗唔使換算。
- `ShadowOf`、`Insets`、`Blurred` 三個小元件將設計稿嘅 `realBlur`、`realInset` 模式收埋，零件 code 好短。
- 玻璃拆成兩層（底：管面；面：遮罩同反光），避開 Safari 嘅 `clip-path: path()`，又唔使改 `<video>`。

## 修訂代碼（W-089 方案 B 示意）

```tsx
/** 設計稿把手打橫畫（0° = 指向右）；app 嘅 turn 以向上做 0° */
const MOCKUP_HANDLE_OFFSET_DEG = -90;
// tvParts.dial.handle：照抄設計稿 { x: -12.5, y: -3.3, w: 25, h: 6.6 }、notch { x: 3.9, y: -0.8, width: 6.4, height: 1.6 }、
// shine 'M-11-2.7H11'、notchShine 'M4.3 1.05H9.9'；TV_DEF.handle 漸層保持 DOWN（打橫把手 = 穿過把手）
const spin = `rotate(${ratio(turn + MOCKUP_HANDLE_OFFSET_DEG)}) scale(${k})`;
```

## 留俾 T-150（唔阻）

- `.tv-motion` 入面大約 37 個 filter（模糊、內陰影），升起過場時要量 fps 同 p95。
- `TvGlassOver` 喺 `<video>` 上面有模糊（玻璃邊暗影 std 6、四條反光），播片時每格都要合成。要量播 MV 時嘅 fps，同埋 iOS Safari 跨 SVG 引用 filter 同 gradient 嘅情況。

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
task: T-148 realistic MV TV (CR-019 D174)
status: pass
score: 95
hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: n/a, no_critical: pass, security: n/a }
findings: C 0 / W-089 / S-661, S-662, S-663, S-664, S-665, S-666
closed: S-651
next_action: invoke_developer_for_W-089_then_qa
report: .proj-docs/reviews/2026-12-04_review_t148-tv-skin.md
context: Fix W-089 in one commit ("fix: W-089 | ..."): the knob handle notch rect has w/h instead of width/height, so it is not drawn; the handle gradient runs lengthwise; the shine is mirrored. Option B is recommended: copy the mockup's horizontal handle and rotate it by turn - 90. Add a DOM test. Re-review covers W-089 only. Then QA S1 on player-mv (with skin/tv*). Accept all 7 departures. S-661 (seekRestDeg vs mockup 18°) needs a user decision only if they want the exact mockup look. S-658 stays open for skin/platter and skin/tonearm. T-150: about 37 filters in .tv-motion and the blur on TvGlassOver above the video.
```

---

## Re-review W-089（2026-12-04）

- 範圍：`6bc428e..2667942`（`ad867ee` test、`91eba92` fix、合併 `2667942`）。淨係驗 W-089。
- 做法：用咗方案 B。`tvParts.dial.handle` 照抄設計稿 `tvKnobReal()` 打橫嘅數，逐個對過：`body` −12.5 / −3.3 / 25 × 6.6 / rx 3.3，`notch` 3.9 / −0.8 / 6.4 × 1.6 / rx 0.8，`shine` `M-11-2.7H11`，`notchShine` `M4.3 1.05H9.9`；另外加咗 `zeroDeg: -90`。`Handle` 包一層 `rotate(zeroDeg)`，外面 grip 仍然係 `rotate(turn)`，所以旋鈕角度冇變（C9）。把手落影改用 `rotate(turn + zeroDeg)`，位移照舊喺畫面方向（設計稿 `translate(cx−0.6, cy+1.4) rotate(angle)`）。`TV_DEF.handle` 漸層由上到下，而家喺打橫嘅把手上面係橫跨把手，同 `rsTvHandle` 一樣。
- (a) 指示坑：而家有 `width`、`height`，冇咗 `w`、`h`。已修。
- (b) 漸層方向：而家橫跨把手，上邊白、下邊深。已修。
- (c) 光線：喺設計稿上邊。音量 1 轉 135°（總轉角 45°）時向右上。已修。
- 測試：`TvDialHandle.test.tsx` 有 4 個 DOM 測試，包括指示坑嘅闊高、總轉角 `turn − 90`、光線、外圈角度不變。Reviewer 跑咗 `TvDialHandle`、`TvKnobs`、`TvSkin` 三個測試檔，32 個測試全部通過。
- 截圖 `r3-t146-w089-knobs.png` 對設計稿 `rv-mock-knobs.png`：音量鈕嘅把手變亮咗，上邊有光，右下有深色指示坑，同設計稿 45° 一樣。快轉鈕嘅指示坑而家指去左上（`seekRestDeg` −63），設計稿係右下。呢個係 S-661 預計到嘅結果，C9 規定角度不變，所以要用戶決定先改。
- 結論：**W-089 關閉**。冇新嘅 🔴、🟡。分數 95 → 100。

```
HANDOFF_RECEIPT
agent: code-reviewer
task: T-148 realistic MV TV (CR-019 D174), re-review W-089
status: pass
score: 100
hard_gates: { lint: pass, typecheck: n/a (main agent ran lint + player vitest 2774), tests: pass, coverage: n/a, no_critical: pass, security: n/a }
findings: C 0 / W 0 / (open from round 3: S-661, S-662, S-663, S-664, S-665, S-666)
closed: W-089, S-651
next_action: proceed_to_qa
report: .proj-docs/reviews/2026-12-04_review_t148-tv-skin.md
context: W-089 fixed by option B (ad867ee, 91eba92, merge 2667942). The volume knob now matches the mockup's 45° handle. The seek notch points up-left at seekRestDeg -63 (S-661, user decision only). Run QA S1 on player-mv (with skin/tv*). T-150 perf notes unchanged.
```
