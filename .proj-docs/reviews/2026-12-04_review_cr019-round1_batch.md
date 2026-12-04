# Batch Review: 2026-12-04, CR-019 round 1 (T-143, T-144, T-149)

- 日期：2026-12-04 09:40 UTC
- 審閱者：Code Reviewer（獨立；冇寫過呢啲 code）
- 目標：`claude/happy-maxwell-98i586` `07ecb64..bc1a9a8`
  - T-143：merge `86e2fc7`（test `654e3c4` → feat `d4742e1` → docs `dd5ed91`）
  - T-144：merge `36906f9`（test `ac543c4` → feat `6da486f`）
  - T-149：merge `bc1a9a8`（test `caa983f`、`3ad909e` → feat `83a9757`）
- 依據：Functional Spec §CR-019 D172–D179；Technical Spec「CR-019 對技術設計的影響」；Plan T-143／T-144／T-149、C1–C11；設計稿第 25 版 `src/realistic.js`、`src/template.html`
- Tier：T2（`player-skin` 新鏈、`player-core`、`player-foundation`、`player-mv`、`player-holding`）
- 總評：**三個任務都係 100 / 100，✅ pass**。冇 🔴，冇 🟡。lane 報告嘅 6 個偏離全部接受，或者記做 Observation。另有 5 個 🟢（S-648 至 S-652）入 backlog。

## Hard Gates

全部 pass。lint、typecheck、player vitest（2692）由 main agent 喺 merged HEAD 跑過。Reviewer 重跑咗 diff 相關嘅 unit test：`textures`、`held-tracks`、`metal`、`tokens`、`tvCss`，共 219 / 219 過。

TDD：三個任務都係 `test:` commit 先，feat commit 冇改任何測試檔（B-114）。T-144 嘅 `partsMarkup` snapshot 喺 `test:` commit 入面更新。
Version bump：n/a（呢個 project 唔係每個任務 bump）。

## 整體 verdict

| 任務 | 分數 | Status | C / W / S |
| --- | --- | --- | --- |
| T-143 紋理基建 | 100 | ✅ pass | 0 / 0 / S-648、S-650 |
| T-144 象牙底、光源、灰字 | 100 | ✅ pass | 0 / 0 / S-649、S-651 |
| T-149 歌名白邊 | 100 | ✅ pass | 0 / 0 / S-652 |
| **整體** | — | **✅ pass** | 0 / 0 / 5 |

三個任務都係：正確性 25、安全性 20、可維護性 20、測試覆蓋 15、性能 10、代碼風格 10。

## Section A：T-143 紋理基建

- 改動：`textures/**`（色標表、`repeatStops`、`premulStops`、`recipes`、注入式 `paintTexture`、`textureCache`、`TextureDefs`、`TextureWarmup`、`StageGrain`、`grainTile`、`realFilters`），`metal/SvgDefs`、`defIds`，`StageSvg` 加一行，`App.tsx` 加一行，CLAUDE.md 加 `player-skin` 鏈。
- C4 ✅：`premulStops` 同 `repeatStops` 有 node 測試。紋理每款 × dpr 只畫一次（`started` set）。共用 defs 有 `<image id="rt-…">`，`RealTex` 用 `<use href="#rt-…">`，DOM 冇 data URL。未畫好時有平色圓頂住。jsdom 用注入嘅假 painter。
- 色標同 `realistic.js` `TEX_*` 逐個對過，`TEX_PLATTER_FINE` 0.8° 都係設計稿嘅數。`conicStartRad` 嘅 CSS 12 點 → canvas 3 點換算啱。grain 嘅 `feTurbulence` 參數同 `rsGrain` 一樣。
- 偏離判斷：
  - (a) 改 `App.tsx`：接受。Plan T-143 寫明「Preload 之後預先砌」，做法同 `VinylLayerWarmup` 一樣，只加一行。QA 要留意 `player-core` 鏈因此郁咗（`App.tsx`、`StageSvg.tsx`）。
  - (b) 用 object URL，唔用 data URL：接受。tech spec 要防嘅係 DOM 入面有長字串，object URL 做得更徹底，亦同 T-131 `rasterizeSvg` 一致。全部係 app 一世嘅快取：7 款 × 1 個 dpr，唔 revoke 係刻意，唔算 leak。要改 spec 字眼，見 S-650。
  - (c) `ceil(px·dpr/3)`，dpr 夾喺 1–3：接受。spec 寫明「每款 × 裝置像素比」；點陣 px 對畫面 px 嘅比例喺每個 dpr 都同設計稿一樣（約 0.9×）。dpr 3 解碼後大約 20 MB（2 × 1400² + 4 × 512² + grain），呢個數交 T-150 / R-045 實機量。
  - (d) 用平色，唔用平色漸變：接受。C4 寫嘅係「平色頂住」。
- SSR / jsdom：呢個 app 冇 SSR（冇用 `react-dom/server`）。`screenDpr()` 有防 `window` 唔存在。`onIdle` 有 Safari fallback，unmount 會取消。冇 canvas 時 painter reject，就照用平色。
- 🟢 S-648 `textureCache.ts` / `TextureDefs.tsx`：dpr 只喺 warmup mount 嗰陣讀一次。之後 dpr 變咗（桌面瀏覽器 zoom、拖去另一個 mon），`href(key, 新 dpr)` 永遠係 null，冇人再 `prepare`，紋理會一直停喺平色，幼紋亦會冇咗。Reviewer 用臨時 probe 測試重現過（`prepare('alu', 2)` 之後 `href('alu', 1.1) === null`）。手機 PWA 唔受影響。建議：搵唔到就用已經畫好嘅任何一個 dpr，或者喺 `TextureDefs` 搵唔到時叫 `prepare`。
- 🟢 S-650 Technical Spec「紋理」表：`Promise<string>` → data URL 改做 object URL；「平色漸變」改做「平色」；補 `ceil(px·dpr/3)` 同 dpr 1–3 夾位。
- Observation：`StageGrain` 用 `mix-blend-mode: multiply` 鋪成個舞台（同設計稿一樣）。WebKit 會唔會因此每格重新合成，交 T-150 嘅 4× CPU 量度（R-037、R-043）。

## Section B：T-144 象牙底、光源、灰字

- 改動：`metal/{paper,light}.ts`、`StageGradient`、Metal `Shadow`（`shadowX`）、`discArt` `DISC_SHADOW_TRANSFORM`（向量落影同 T-131 共用落影圖用同一個）、`tokens.css`、`tv.css` 薄紗。
- C5 ✅：三個色標、光心 (0.64, 0.16)、橢圓 1.3 × 0.85，`gradientTransform` 組合等於設計稿 `applySkinDefs`。幼紋（T-143 tile）冇逐格跑 `feTurbulence`。`--color-stage` = 中間色標；`--color-stage-dimmed` = × 0.2，有測試計。落影向左下：`Shadow` 預設值同 `shadowReal` 一樣（dx 5 → −5）；碟影 (−1.2, 2.2) × ART / 254.7 = `translate(-2.4 4.3)`。MV：模糊 30 加象牙薄紗 80%，CSS `130% 85% at 64% 16%` 同 SVG 橢圓一樣。舊 `--color-tv-veil` 已經拎走，冇其他地方用。
- (e) 灰字對比（D175，用戶決定，唔阻）：見 S-649。
- 🟢 S-649 `tokens.node.test.ts`：對比測試只計舞台色同頂兩角（4.79、5.09）。`#6f6b63` 對最暗色標 `#ece6d9` 係 4.27:1，所以 spec「象牙底 4.5:1」喺漸變邊位唔成立。Reviewer 按版面估計實際有灰字嘅位置：左上資訊 4.79；細唱片機 5.1；歌單欄 y 1200 約 4.55；1920 高嘅舞台 y 1470（`bottomOpen`）約 4.42，未計 scrim。歌單欄底下有舞台色 scrim（0.62）托住，所以實際應該過 4.5，但 grain multiply 會再暗少少。建議：測試加歌單欄底嘅位置；D175 交 PM／用戶決定（`faint` 再深少少，或者接受）。
- 🟢 S-651：光源喺過渡期唔一致。`ArmTube`、`TvShell`、`TvDial` 嘅落影仲係向右下，但唱臂底座（`Shadow`）已經向左下，所以同一隻唱臂入面兩個方向（snapshot `905 → 895`）。tech spec 將呢啲零件分咗去 T-147 / T-148，所以唔扣分。要確保呢條 branch 喺 T-147、T-148 完成之前唔出街，並喺 T-147 / T-148 AC 打勾時核對。

## Section C：T-149 歌名白邊（D179）

- 改動：`TitleHalo.tsx`（`linearGradient` objectBoundingBox，0 → alpha 0，1 → alpha 0.5）；`haloProps`（`stroke`、闊 6、`round`、`paint-order: stroke`）；用喺歌單欄嘅行同淡出嘅行（`ColumnBack`）；`phone.ts` `halo`；`heldTracks.css` `stroke-opacity`。
- C10 ✅：歌名有白邊同漸變，歌號冇。長名 `…` 嘅行一樣有，淡出嘅行亦有（ghost 共用同一欄嘅 id）。id 用 `useSvgId`，唔會撞。同設計稿 `TITLE_HALO.fade50`、`gTitleHalo50` 一樣。
- (f) `stroke-opacity` 0.9 / 0.32：接受。設計稿係成個 `<text>` 用 `opacity`；app 因為 T-118（WebKit 半透明 `<text>` 剪字頂）一定要分開 `fill-opacity`。白邊跟同一個值，先會同設計稿一齊淡。
- 🟢 S-652 `heldTracks.css`：
  - ① `stroke-opacity` 抄 `fill-opacity` 嘅字面值，兩處要一齊改。可以改用一個 custom property，例如 `--held-title-alpha`。
  - ② 分開 alpha 同成個 `opacity` 有少少分別：字入面會透出白邊嘅內半。象牙底上面睇唔出；疊住黑膠、冇音檔嘅行（0.32）最右邊，字會白咗大約 11%。用 C1 截圖確認就得。

## ✅ 做得好嘅地方

- 注入 painter、快取、`useSyncExternalStore` 只 re-render defs，同 T-131 一套；冇 canvas 都可以測試。
- 色標同幾何數全部入表，有出處註解；`premulStops` 透明色標借鄰居 RGB 嘅邊界有測試。
- 碟落影共用 `DISC_SHADOW_TRANSFORM`，向量落影同點陣落影唔會分家。

## 修訂代碼

冇 🔴 / 🟡，唔使改。

```
HANDOFF_RECEIPT
type: batch-review
batch: CR-019 round 1 (T-143, T-144, T-149)
commits: 86e2fc7, 36906f9, bc1a9a8 (base 07ecb64)
status: pass
score: T-143 100, T-144 100, T-149 100
hard_gates: lint=pass, typecheck=pass, tests=pass (player 2692; related 219/219), coverage=n/a (not re-run; all new modules have unit tests), no_critical=pass, security_scan=n/a (no new deps)
items:
  T-143: C 0 / W 0 / S-648, S-650
  T-144: C 0 / W 0 / S-649, S-651
  T-149: C 0 / W 0 / S-652
next_action: proceed_to_qa
context: QA S1 on player-skin (new), player-foundation, player-mv, player-holding, and player-core (App.tsx, StageSvg.tsx touched by T-143). D175 contrast (S-649) goes to PM/user and does not block. S-651 must be closed by T-147/T-148 before release.
```
