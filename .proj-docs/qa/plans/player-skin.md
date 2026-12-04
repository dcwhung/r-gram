# Test Plan — player-skin

- Chain: 擬真材質基建（CR-019，`apps/player/src/components/textures/**`）：色標表、`repeatStops`、`premulStops`、注入式 `paintTexture`（conic／radial → object URL）、`textureCache`（每款 × dpr 畫一次）、Preload 期間 `warmTextures`（U-34 起；之前係 Preload 之後 `TextureWarmup`，已刪）、共用 defs `<image id="rt-…">`（未畫好 = 平色圓）、`RealTex`（`<use href="#rt-…">`）、幼紋 256 tile `<pattern id="rs-grain">` + `StageGrain`（multiply）、懶建嘅模糊／內陰影濾鏡（`realFilters`、`RealFilterDefs`）。任務 T-143
- AC（L1：FS §CR-019 D172–D179；TS「CR-019 → 紋理」；Plan v1.23 T-143、C1–C4；設計稿第 25 版 `_mockups_/home-turntable/src/realistic.js` `TEX_*`、`premulStops`、`buildRealTextures`、`REAL_DEFS`、`rsGrain`）:
    - AC-1（C4）`premulStops`、`repeatStops` 有 unit test；色標同 `realistic.js` `TEX_*` 一樣（`recipes.node.test`）
    - AC-2（C4）每款 × dpr 只畫一次（dpr 夾 1–3，`ceil(px·dpr/3)`）；畫好後 `rt-*` = `<image href="blob:…">`；DOM 冇內嵌 `data:image`
    - AC-3（C4）未畫好 / 冇 canvas = 同一個 id 嘅平色圓（`TEXTURE_FALLBACK`）；jsdom 用注入嘅假 painter
    - AC-4（C5 一部分）幼紋 = 預先畫好嘅 tile `<pattern id="rs-grain">`，舞台一塊 `rect`（opacity `GRAIN.opacity`、multiply、`aria-hidden`、`pointer-events: none`）；DOM 冇 `feTurbulence`
    - AC-5（C2、C3）現有測試照過；數值喺 `textures/stops.ts`；冇重覆 id、冇指去唔存在 id 嘅 `url(#…)`
    - AC-6（T-150、C11 long task；**U-34 起由 AC-7 取代**，`TextureWarmup` 已刪）`TextureWarmup` 用 `onIdleEach`：每款一個 idle callback；仍然 Preload 走咗先開始（`App.tsx` `preload.exit === 'gone'`）、每款 × dpr 一次、unmount（連 StrictMode）就停；Safari 等 1.5 秒一次之後每款只讓一讓。Browser：6 個 `rt-*` 變 `blob:`；`longtask` 最長 ≈ 一款（黑膠，冇減速約 340 ms，只作參考）
    - AC-7（U-34 A，`27b802a` → `8999704`；review `reviews/2026-12-04_review_u34-fixes_batch.md`）：`textureCache.prepare(id, dpr)` 回傳 Promise，同一款 × dpr 拎返同一個 promise（`Map`）、失敗都 resolve；Preload 期間 `startupDeps.warmTextures` 每格（rAF）畫一款，`TEXTURE_PRELOAD_TIMEOUT_MS` 3000（`config/limits.ts`，屬 `player-catalog`）一到就唔再等、之後照畫。Browser（``qa/2026-12-04_16-40_qa_u34-fixes.md``）：6 個 `rt-*` 喺 Preload 走之前已經係 `blob:`；normal、reduce 都過
- Scope files:
    - `apps/player/src/components/textures/**`（實作 + `*.test.ts(x)`、`*.node.test.ts`）
    - 1-hop（屬其他鏈）：`metal/{SvgDefs,defIds}`、`stage/StageSvg`、`app/App.tsx`（`player-core`）；`stage/fitStage`（`player-foundation`）
- Commands:
    - `npm run lint`、`npm run typecheck`、`npx vitest run --project @r-gram/player`
    - 覆蓋率（只計 diff）：`npx vitest run --project @r-gram/player <diff 測試目錄> --coverage --coverage.include='src/components/textures/**'`
    - Browser：dev server `VITE_CATALOG_URL=http://localhost:5199/test-catalog/catalog.json`（port 5199），Chromium `/opt/pw-browsers/chromium`，393 × 852 dpr 1／2／3：`rt-*` 係 `blob:` `<image>`、`rs-grain` 有 `blob:` tile、`data:image` 0、`feTurbulence` 0、重覆 id 0、斷 `url(#…)` 0、console 冇 error、冇對外請求（script：scratchpad `qa-cr019/{skin,shadow}.cjs`）
- PWA gate: no（冇改 SW、manifest、build 設定）。Security / Data gate: no（冇外來輸入；object URL 由本機 canvas 生成）。Performance gate: no（冇 backend；fps／記憶體屬 T-150 C11）
- Out of scope：用紋理嘅零件（T-145 金屬、T-146 唱盤同黑膠、T-147 唱臂、T-148 電視：跟返原本嘅鏈）；fps、dpr 3 記憶體、Safari 摩爾紋（T-150、U-34）；dpr 中途改變（S-648 backlog）
