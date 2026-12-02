# Review：黑膠碟靜止層共用一張圖（S-305、S-306 跟進；用戶 iPhone「轉碟有少少頓」）

- **日期**：2026-12-02 12:23（UTC）　**審閱者**：Code Reviewer（獨立）　**Tier**：T1（效能、單一模組）
- **目標**：branch `fix/disc-render-cost`（worktree `.claude/worktrees/agent-a472e135fb15d3ca5`），`git diff 27d963d d3e8566`（13 檔 +446 / −99；`ced60cb` test → `d3e8566` perf）
- **總評**：**pass（100 / 100）**。冇 🔴、冇 🟡。fps 我自己重量過，結果同 developer 一致；樣同改之前幾乎一樣（平均差 < 0.25 / 255）。10 個 mutant 殺咗 9 個，走甩嗰個係光柵大細（S-308）
- **範圍**：冇改 source、冇 commit；冇連外部 host（bench 只連 127.0.0.1，`blocked: 0`）。Scratch 喺 `/tmp/claude-0/-home-user-r-gram/acff8cc1-40eb-514e-8a3f-b8e552922449/scratchpad/review-perf-src/`（`git archive d3e8566`）同 `…/scratchpad/rv-perf/`

## Hard Gates

all pass（worktree `d3e8566`，真 exit code）：`npm run lint` 0、`npm run typecheck` 0，相關 11 個測試檔 163 / 163（exit 0），player build 0（scratch）。Coverage 引用 developer 嘅 exit 0（3494 tests）。冇新依賴。TDD：`ced60cb`（test）先於 `d3e8566`（perf）。`DiscStack.test` 嘅 selector 收窄到 `[data-part="cover"] image`：因為每隻碟多咗一個 `<image>`，係必要嘅改動，冇放鬆斷言。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 25 | 25 | 樣同 T-119 一致；有向量圖後備 |
| 安全性 | 20 | 20 | 只用本機產生嘅 SVG / blob；冇 CSP 要改 |
| 可維護性 | 20 | 20 | `vinylLayer`（純字串）、`vinylLayerCache`（可以注入）、`VinylLayer`（元件）三層分開 |
| 測試覆蓋 | 15 | 15 | S-306 已關閉；S-308 屬細缺口 |
| 性能 | 10 | 10 | 見下面 fps |
| 代碼風格 | 10 | 10 | 常數入 `VINYL_LAYER`、`VINYL_SHAPE.sheen.blur` |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## fps 抽查（QA T-119 嘅方法：rAF、Chromium、dpr 2，本機 server）

我用 HEAD 自己 build 咗一次，build 出嚟嘅 hash 同 developer 嘅 `dist-fix`（`index-BUbJ6OrQ.js`）一樣。用 developer 嘅 `bench.cjs` 重跑，每個 viewport 跑兩次：

| Viewport | 場景 | main `27d963d` | fix `d3e8566` |
| --- | --- | --- | --- |
| 393 × 852 | 字母盤開住連換 6 隻碟 | 47.1 / 52.0 fps（p95 33.4） | 57.8 / 58.4 fps（p95 16.8） |
| 393 × 852 | 拖旋鈕 | 53.2 / 55.8 | 56.9 / 57.5 |
| 1280 × 800 | 連換 6 隻碟 | 43.4 / 38.8 | 58.2 / 52.0 |
| 1280 × 800 | 拖旋鈕 | 50.6 / 45.3 | 56.9 / 49.4 |
| 兩個 | 播緊 | 59.7–60 | 60 |

結果同 developer 一致。拖旋鈕嘅最慢一格兩個版本都有 83–166 ms。我喺同一頁連續拖三次（`drag3.cjs`），最慢一格依次係：main 116.7 → 66.7 → 33.2、fix 83.3 → 33.4 → 16.8。即係第一次開字母盤先有呢個尖峰（第一次 mount 其他碟），唔係今次修改帶嚟。Chromium 嘅數字唔等於 iPhone，真機結果要 U-24 確認。

## 樣（對設計稿第 21 版補二）

T-119 review 已經對過 main 同 template 一致，所以今次對 fix 同 main。我自己重計 developer 截圖（`t124-perf/raw/`）嘅灰階差：平均 0.08–0.23 / 255，> 8 嘅像素 ≤ 0.11 %，最大 48 喺細唱片機（細碟由 1536 px 縮細，同直接畫向量有少少分別）。圖層次序同 template 一樣：坑紋 → 碟邊 → 圓標 → 反光（反光喺圓標上面、唔跟轉）。坑紋由 0.37 開始、圓標半徑 0.333，兩樣唔重疊。mutant P10（將呢層放去圓標下面）會被測試捉到。

## 指定要查嘅項目

| 項目 | 結果 |
| --- | --- |
| object URL 幾時釋放 | 冇 revoke。不過成個 app 共用一個 cache，每款碟一張（最多 2 個 URL），一直用到 app 關。只有版面表物件變咗（而家只有 `phone`）先會漏，唔開 finding |
| iOS WebKit 嘅 canvas taint | `data:` SVG（冇 `foreignObject`，只有 filter / clipPath）畫落 canvas，WebKit 唔會 taint。就算 taint，`toBlob` 會 throw，`.catch` 之後會一直用向量圖（測試「keep the vector image when rasterising fails」，P2 死）。後備路安全 |
| 解碼後記憶體 | 1536² × 4 ≈ 9.4 MB 一款，兩款 ≈ 19 MB。393 pt × dpr 3：舞台 1080 單位 = 1179 px，主頁碟直徑 1400 單位 ≈ **1528 px**，所以 iPhone 3x 上 1536 啱啱好，再細坑紋會模糊。dpr 2 或者桌面可以細啲（S-307） |
| 後備路 | 未光柵化好之前、冇 canvas 都用同一份 SVG 做 `data:` 向量圖，樣一樣。即使係後備，佢都係一張獨立嘅 image，唔再係每隻碟 61 個 DOM 圈 |
| SSR / 測試環境 | jsdom 冇 `Image.decode` → reject → 向量圖；測試注入假 cache。app 係 SPA，冇 SSR，`useSyncExternalStore` 唔需要 server snapshot |
| 減少動態效果 | 呢層係靜止圖，唔受影響 |

Observation：
- 光柵化喺 mount 時（Preload 期間）喺 main thread 做一次 `decode` + `drawImage`（1536 px，有模糊）。真機上可能有一下停頓，但喺 Preload 畫面入面。建議 U-24 順手留意，唔開 finding

## 🔴 Critical / 🟡 Warnings

冇。

## 🟢 Suggestions（唔阻）

- **S-307** 光柵大細跟裝置：`rasterPx = min(1536, ceil(碟直徑單位 × unit × devicePixelRatio))`。dpr 2 嘅手機同桌面可以慳大約一半記憶體（約 19 MB → 9 MB）；iPhone 3x 照用 1536
- **S-308** 測試缺口：mutant P7（`rasterPx` 1536 → 1024）走甩。建議測試鎖住「iPhone 3x 主頁碟直徑 ≤ rasterPx」（由版面表計），咁將來改細都唔會靜靜雞令 3x 變模糊

## 上一輪 findings

| ID | 結果 |
| --- | --- |
| S-305 | ✅ 關閉（Chromium 量到改善；iPhone 要 U-24 確認） |
| S-306 | ✅ 關閉（`vinylLayer.test.ts` 鎖住坑紋條數、範圍、強度、反光、碟邊；P4–P8 死） |

## Mutants（scratch，11 個測試檔）

| ID | 變異 | 結果 | 捉到嘅測試 |
| --- | --- | --- | --- |
| P1 | 每次都重新光柵化 | 死 | `vinylLayerCache` |
| P2 | 冇向量圖後備 | 死 | `VinylDisc`、`vinylLayerCache` |
| P3 | 唔通知 subscriber | 死 | `vinylLayerCache` |
| P4 | 反光唔模糊 | 死 | `vinylLayer` |
| P5 | 圖案碟坑紋全強度 | 死 | `vinylLayer` |
| P6 | 圖案碟加碟邊 | 死 | `vinylLayer` |
| P7 | 光柵 1024 | **走甩** | — （S-308） |
| P8 | 圖案碟裁到全半徑 | 死 | `vinylLayer` |
| P9 | 唔檢查 PNG | 死 | `vinylLayerCache` |
| P10 | 呢層放喺圓標下面 | 死 | `VinylDisc` |

## ✅ 做得好嘅地方

- 呢個做法正正係 S-305 建議嘅 (a)：每款碟一張靜止圖，所有碟共用，冇濾鏡跟住動畫重畫
- 後備路設計得穩陣：未好、失敗、冇 canvas 都係同一份 SVG，樣一樣
- 量度有前後對照（pre / main / fix），重跑得到；樣有逐像素比對

```
HANDOFF_RECEIPT
from: code-reviewer
task: fix/disc-render-cost (S-305, S-306 follow-up)
status: pass
score: 100
hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass (developer 3494 tests exit 0), no_critical: pass, security_scan: n/a }
closed: [S-305, S-306]
findings: { critical: [], warning: [], suggestion: [S-307, S-308] }
next_action: proceed to QA S1 (player-core disc); owner re-checks dial disc changes on the iPhone (U-24); S-307/S-308 to backlog
report: .proj-docs/reviews/2026-12-02_12-23_review_disc-render-cost.md
context: fps spot-check reproduced (393: 47–52 → 58; 1280: 39–43 → 52–58); look diff mean ≤ 0.23/255; 9/10 mutants killed (P7 raster size survives).
```
