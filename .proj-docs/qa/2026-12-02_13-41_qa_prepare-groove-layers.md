# QA — 靜止坑紋層跟裝置大細、旗淡走之後預先砌（S-307、S-308、S-313）— 2026-12-02 — S1

- Tier: T1 | Commit: `ff553b0`（branch `fix/prepare-groove-layers`，未合併；base `92aa9b4` = main 減文件 commit，`apps/` 同 main 一樣）| Verdict: **✅ pass**
- 基準：review `reviews/2026-12-02_13-31_review_prepare-groove-layers.md`（100；主 session 決定：預先砌喺 `preload.exit === 'gone'` 之後）；FS NFR「動畫流暢度」；T-119／disc-render-cost QA 嘅 S-305、S-313；`plans/player-core.md`
- Ledger（`impact --since 92aa9b4`，worktree）: SKIP 25 / REVERIFY 1（`player-core`；`App.tsx` 屬佢，`player-startup` 冇 flag）/ UNCOVERED 4 → `player-core`（`app/AppWarmup.test.tsx`、`disc/VinylLayerWarmup.{tsx,test.tsx}`、`disc/useVinylLayerRequest.ts`）
- SKIP（frozen，冇驗）：其餘 25 條鏈 @ 上次 ledger
- Plan：`plans/player-core.md` 加 AC-21 同 4 個 scope 檔

## Runs（證據：`/tmp/claude-0/-home-user-r-gram/acff8cc1-40eb-514e-8a3f-b8e552922449/scratchpad/qa-pgl/`；只連 `127.0.0.1`，被擋 0，console error 0）
| Command | Result | Time |
| --- | --- | --- |
| `npm run lint` / `npm run typecheck`（worktree `ff553b0`） | exit 0 / exit 0 | 32 秒 |
| `npm run coverage` | exit 0；281 檔 3559 / 3559；98.54 / 93.83 / 98.47 / 99.36；`VinylLayerWarmup`、`vinylLayer` 100、`useVinylLayerRequest` 100 stmts／75 branch（非瀏覽器 dpr 後備）、`vinylLayerCache` 97.7、`App.tsx` 100 / 87.5 | 126 秒 |
| `npm run build -w apps/player` | exit 0；precache 16 項 | 10 秒 |
| QA build × 3（`ff553b0` 0.1.0、0.1.1、`92aa9b4`；21 張碟假 catalog，本機 https） | exit 0 × 3 | 1 分鐘 |
| `tools/pgl.cjs` × 5（393 × 852 dpr 2／3、1280 × 800 dpr 1／2、393 × 852 dpr 2 `reduce`；fix 對 base） | 全部 pass；`reduce` 嘅 Preload 時間重跑一次（第一次中位數差 48 ms，重跑 22 ms，範圍重疊） | 15 分鐘 |
| `tools/flows.cjs`（T-120、T-121）、`tools/pwa.cjs` | 6 / 6；PWA 11 / 11（第 12 項係 harness 嘅 404 server，同今次無關） | 3 分鐘 |

## 驗收（hook `canvas.toBlob` 記錄光柵大細同時間；`MutationObserver` 記 `vinyl-layer` 換圖；rAF 量格）
| 規則 | 結果 | 證據 |
| --- | --- | --- |
| 大細跟裝置 | ✅ | 兩張 PNG：393 dpr 2 = 1024、dpr 3 = 1536（1528 向上）、1280 × 800 dpr 1 = 768、dpr 2 = 1280，全部 = 碟直徑 1400 × 縮放 × dpr 向上取 256、上限 1536；base 一律 1536 |
| 旗淡走之後先砌、兩款都砌 | ✅ | fix：旗淡走（Preload 拆走）之後 85–250 ms 出兩張（圓標 + 圖案碟）；base：之後 87–205 ms 一張、圖案碟要等第一次見到（4.2–4.9 秒後） |
| 第一次拖去 EP 冇換圖、冇長格 | ✅ | 拖到 ♥（中途經過 EP）：fix 換圖 0 次、> 70 ms 嘅格 0 個（最慢一格 17–67 ms、56.9–60 fps）；base 換圖 1–3 次（`blob:`）、長格 83–167 ms |
| Preload 完成時間不變 | ✅ | 中位數（5 次，ms）fix 對 base：393 dpr 2 2399／2411、dpr 3 2147／2218、1280 dpr 1 1854／1835、dpr 2 2295／2324、`reduce` 518／496（範圍 404–549 對 442–554） |
| 碟面樣子不變 | ✅ | `reduce` 主頁截圖 fix 對 base：全畫面最大差 7 / 255（dpr 3 = 0），冇像素差 > 16 |
| 減少動態效果 | ✅ | 照樣預先砌兩張、拖動冇換圖冇長格 |
| T-120／T-121 | ✅ | 輕㩒開收、拖動轉碟鬆手留住、Esc 返開始嗰隻碟；播緊「第 01 首 · 0:02 / 5:00」+ 音量條郁；㩒碟面開歌單 |
| PWA（precache 改） | ✅ | precache 16 項；SW 下導航 fallback、`robots.txt` 真檔、離線重開；0.1.0 用緊出版本掣，㩒 → 0.1.1 |

## Findings
- 冇 🔴 / 🟡。冇 CUI ticket
### 🟢 / Observation
- S-314（review，大細只升唔降）：backlog（唔重複分析）
- Observation：Chromium 嘅 `requestIdleCallback` 旗淡走之後 85–250 ms 就到；iPhone Safari 冇呢個 API，用 1.5 秒後備，即係開 app 頭 1.5 秒內就轉去 EP 仍然會換一次圖（真機 U-24 睇）

## 建議補測
- none

```handoff-receipt
from: quality-assurance
stage: S1
tasks: [fix/prepare-groove-layers]
status: pass
hard_gates: { tests: pass (3559/3559), coverage: pass (98.54 stmts; new files 100 stmts), no_blocking_finding: pass, pwa_update: pass (precache 16, A->B update), security_data: n/a }
findings: { critical: [], warning: [], suggestion: [S-314 backlog], observation: 1 }
frozen: [player-core] @ff553b0
next_action: main agent merges fix/prepare-groove-layers, then commits .proj-docs/qa/**; owner re-checks the first disc change on the iPhone (U-24)
report: .proj-docs/qa/2026-12-02_13-41_qa_prepare-groove-layers.md
context: "Raster 1024/1536/768/1280 for dpr 2/3 (393) and 1/2 (1280); both PNGs 85-250 ms after the flag goes; first drag to the EPs: 0 swaps, 0 frames > 70 ms (base 1-3 swaps, 83-167 ms); Preload finish unchanged (median of 5); look unchanged (max diff 7/255). Local only."
```
