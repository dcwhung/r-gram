# Review：靜止坑紋層跟裝置大細、開 app 預先砌（S-307、S-308、S-313）

- **日期**：2026-12-02 13:31（UTC）　**審閱者**：Code Reviewer（獨立）　**Tier**：T1
- **目標**：branch `fix/prepare-groove-layers`（worktree `.claude/worktrees/agent-a472e135fb15d3ca5`），`git diff 92aa9b4 ff553b0`（14 檔 +366 / −38；`8758bc4` test → `345ca4d` perf，`92a81e7` test → `ff553b0` fix）
- **總評**：**pass（100 / 100）**。冇 🔴、冇 🟡。11 個 mutant 全部死；developer 嘅 drag2 數字我重跑得返
- **範圍**：冇改 source、冇 commit；冇連外部 host（bench 只連 127.0.0.1，`blocked 0`）。Scratch：`/tmp/claude-0/-home-user-r-gram/acff8cc1-40eb-514e-8a3f-b8e552922449/scratchpad/review-pgl/`（`git archive ff553b0`）
- **主 session 已決定（唔再提）**：預先砌喺旗淡走（`preload.exit === 'gone'`）之後先做，唔喺 Preload 期間做

## Hard Gates

all pass（worktree `ff553b0`，真 exit code）：`npm run lint` 0、`npm run typecheck` 0，相關 14 個測試檔 187 / 187（exit 0），player build 0（scratch）。Coverage 引用 developer 嘅 exit 0（3559 tests）。
TDD：兩組都係 `test:` 先。`345ca4d` 入面改咗 `VinylLayerWarmup.test.tsx`：只係 `cleanup()` 嘅次序同 mock 型別，冇改斷言，接受。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 25 | 25 | 碟面同預先砌用同一個計法，攞到同一張圖（Q11 死） |
| 安全性 | 20 | 20 | 冇新輸入 |
| 可維護性 | 20 | 20 | `rasterPxFor` 純函數；request 將 SVG 同大細綁埋一齊 |
| 測試覆蓋 | 15 | 15 | 11 / 11 mutant 死 |
| 性能 | 10 | 10 | 第一次轉碟冇再換圖、冇再出長格 |
| 代碼風格 | 10 | 10 | 常數入 `VINYL_LAYER`；閒置時間用現有 `IDLE_*` |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## 數字抽查（developer 嘅 `drag2.cjs`，Chromium，393 × 852，dpr 2）

我用 HEAD 自己 build，hash `index-D2W_xNKe.js`，同 developer 嘅 `dist-after` 一樣。重跑兩次：

| 版本 | 第一次拖 | 第二次拖 |
| --- | --- | --- |
| before | 53.8 / 56.1 fps；長格 116.7 + 66.7 ms／100 ms；靜止層換圖 2 次（`blob:`） | 57.9 / 57.8 fps，冇長格 |
| after | 57.1 / 56.0 fps，**冇長格、冇換圖** | 57.0 / 58.3 fps，冇長格 |

同 developer 講嘅一致：換圖 2 → 0，第一次拖嘅長格冇咗。真機要 U-24 確認。

## 指定要查嘅項目

| 項目 | 結果 |
| --- | --- |
| 2x / 3x 清唔清 | 大細 = 碟直徑 1400 單位 × 縮放 × dpr，向上取到 256 嘅倍數（Q1 死）。iPhone 393 寬：3x ≈ 1528 → 1536；2x ≈ 1019 → 1024。即係圖永遠唔細過螢幕像素，坑紋同模糊同向量圖一樣清。模糊用 viewBox 單位，跟大細縮放；坑紋線粗 2.25 單位，喺 1024 時約 1.6 px，喺 2x 照見到 |
| 轉方向、改視窗大細 | `fitStage` 喺高身畫面用闊度計縮放，所以 iPhone 打直時 Safari 工具列收放唔會變大細。打橫（「請打直」蓋住，但舞台照畫）或者桌面改視窗高度就會變，會多砌一套。因為向上取到 256 嘅倍數，最多 6 個大細 × 2 款 = 12 張；冇 revoke，但有上限，唔開 🟡（見 S-314） |
| 冇 `requestIdleCallback`（iOS Safari） | `utils/idle.ts` 用 `setTimeout(IDLE_FALLBACK_MS = 1500)` 代替，已經用咗喺 T-046；喺旗淡走之後先開始計 |
| 拆走時清理 | `useEffect` 回傳 `onIdle` 嘅取消函數（`cancelIdleCallback` / `clearTimeout`；Q7 死）。已經開始砌嘅會砌完，結果放入共用 cache，冇壞處 |
| 碟面同預先砌係咪共用同一張 | cache key = SVG 文字，入面有 `width` / `height` = 大細（Q4 死）。兩邊都用 `vinylLayerRequest(layout, style, unit, dpr)`，`unit` 都由同一個 `StageFitContext` 嚟，layout 都係 `PHONE_LAYOUT`（`LAYOUTS` 只得一個）。碟疊同細唱片機都用主頁碟直徑計，所以都係同一張（Q10、Q11 死） |
| 減少動態效果 | 唔相關（靜止圖） |

## 🔴 Critical / 🟡 Warnings

冇。

## 🟢 Suggestions（唔阻）

- **S-314** 大細「只升唔降」：如果 cache 已經有一張大過或者等於需要嘅圖，就直接用佢，唔好再砌細嘅。咁打橫（舞台被蓋住）、桌面拉細視窗都唔使喺 main thread 再光柵化一次，亦唔會留低多咗嘅 blob。只有真係需要更大先砌（例如桌面拉大視窗）。大約 10 行，`createVinylLayerCache` 用 style 做 key、記住最大嗰張

Observation：
- dpr 喺 render 時讀，冇聽 `devicePixelRatio` 變（例如桌面縮放）。下一次 `unit` 變先會跟上，影響細，唔開 finding

## Mutants（scratch，14 個測試檔）

| ID | 變異 | 結果 | 捉到嘅測試 |
| --- | --- | --- | --- |
| Q1 | 向下取（細過螢幕） | 死 | `VinylDisc`、`vinylLayer` |
| Q2 | 冇上限 | 死 | `vinylLayer` |
| Q3 | 唔計 dpr | 死 | `VinylDisc`、`vinylLayer` |
| Q4 | SVG 唔寫大細（cache key 撞） | 死 | `VinylDisc`、`vinylLayer` |
| Q5 | 光柵化唔理大細 | 死 | `vinylLayerCache` |
| Q6 | 只預先砌一款 | 死 | `VinylLayerWarmup` |
| Q7 | 拆走唔取消 | 死 | `VinylLayerWarmup` |
| Q8 | 唔等閒置即刻砌 | 死 | `VinylLayerWarmup` |
| Q9 | Preload 期間就砌 | 死 | `AppWarmup` |
| Q10 | 碟面唔理縮放 | 死 | `VinylDisc` |
| Q11 | 預先砌用另一個直徑（同碟面唔同張） | 死 | `VinylLayerWarmup` |

## 上一輪 findings

| ID | 結果 |
| --- | --- |
| S-307 | ✅ 關閉（`rasterPxFor`；iPhone 2x 用 1024，記憶體約 4.2 MB × 2） |
| S-308 | ✅ 關閉（3x 主頁碟直徑 ≤ 光柵大細有測試；Q1–Q3 死） |
| S-313 | ✅ 關閉（旗淡走之後預先砌兩款；第一次轉碟冇換圖） |

## ✅ 做得好嘅地方

- 將 SVG 同大細綁成一個 request，cache key 自然就啱；碟面同預先砌用同一個 hook 計，唔會各自計錯
- 預先砌放喺旗淡走之後、瀏覽器有空先做，冇拖慢 Preload；Safari 有後備
- 量度有前後對照，而且數埋「換圖次數」，直接證明第一次轉碟嗰下頓係由佢嚟

```
HANDOFF_RECEIPT
from: code-reviewer
task: fix/prepare-groove-layers (S-307, S-308, S-313)
status: pass
score: 100
hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass (developer 3559 tests exit 0), no_critical: pass, security_scan: n/a }
closed: [S-307, S-308, S-313]
findings: { critical: [], warning: [], suggestion: [S-314] }
next_action: proceed to QA S1 (player-core disc, player-startup App warm-up); owner re-checks the first disc change on the iPhone (U-24); S-314 to backlog
report: .proj-docs/reviews/2026-12-02_13-31_review_prepare-groove-layers.md
context: 11/11 mutants killed; drag2 reproduced (first drag: 2 layer swaps + 100–117 ms frames → none); same bundle hash as the developer's dist-after.
```
