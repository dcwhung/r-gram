# QA — 三個 backlog 批次（後端 Worker 0.1.5、播放端、docs／repo）— 2026-12-09 — S1

- Tier: T2 | Commit: `114ecdd`（`claude/nice-fermi-oyw662`；`23736bb..114ecdd`：`8d1bc88` audit fix、merge `243202d` 後端、merge `26f01b8` 播放端、merge `114ecdd` docs／repo）| Verdict: **✅ pass**
- 基準：review `reviews/2026-12-09_10-52_review_backend-backlog-batch.md`（100）、`reviews/2026-12-09_10-59_review_player-backlog-batch.md`（100）；TS v1.32 API-035、API-050、「安全設計 → Header」；FS FR-042、D137、US-001；Plan v1.29；CLAUDE.md 鏈表（`image-size` 屬 `catalog-core`）
- Ledger（`impact --since 23736bb`）: SKIP 6（`api-catalog`、`api-writeback`、`player-home`、`player-skin`、`seed-tools`；`api-tracks` 見下）/ REVERIFY 21 / UNCOVERED 16 / IGNORED 8
- UNCOVERED 歸屬：`image-size/**`（連測試、`testing/imageBytes.ts`）→ `catalog-core`（`png`／`jpeg` 由 `api-assets` 移除）；`admin/src/build/mediaCsp*`、`covers/sourceSize.ts` → `admin-sync`；`test/boundedBody` → `api-auth`；`test/syncTrackStore` → `api-sync`；`test/insertNumbered` → `api-tracks`（淨加測試，重新 freeze）；`flag/{LoadFailure,useFocusOnMount}` → `player-startup`；`icons/__snapshots__` → `player-core`；`utils/escapeRegExp` → `player-catalog`
- Freeze 之後：`status` 全部 FROZEN（exit 0）；`impact --since 23736bb` 淨剩 5 個已刪除嘅舊路徑（`apps/api/src/assets/{png,jpeg,invalidImage}.ts`、`test/{png,jpeg}.test.ts`）列做 UNCOVERED，係 diff 嘅刪除，唔使驗
- Plans：22 份（21 + `api-tracks`）各加一行 2026-12-09；`catalog-core` 加 AC-21（圖檔頭 parser）；`api-assets` scope 拎走 `png`／`jpeg`

## Runs（證據 scratchpad `qa-bb/`；瀏覽器 route 擋晒非本機）
| Command | Result | Time |
| --- | --- | --- |
| `npm run lint` / `npm run typecheck` | exit 0 / 0 | 19 s / 12 s |
| `npm run coverage` | 361 檔 4662 / 4662；98.7 / 94.12 / 98.73 / 99.45；新檔 lines 最低 `sourceSize.ts` 92.85（line 33 非 `InvalidImageError` 再 throw） | 116 s |
| `npm run build -w apps/admin` | 成功；`dist/_headers` `connect-src 'self' https://pub-fd99bea8c79a485b8a7eb3847cea696c.r2.dev`（= `wrangler.toml` `MEDIA_BASE` origin），其他 directive 同 `public/_headers` 一樣 | — |
| `npm run build -w apps/player`（`VITE_CATALOG_URL` = Worker） | precache 17；`sw.js` CacheFirst `^https://r-gram-api\.dcwhung\.workers\.dev/catalog/v1/img/`（200 項）、`…/lyrics/`（400 項），`ignoreVary`、淨 200；live `catalog.json` 嘅 `imageBase`／`lyricsBase` 同一個 origin。`catalog.json` 唔入 SW（設計：max-age 60 + ETag，離線靠 loader 副本） | — |
| `npm run build -w apps/player`（`/test-catalog/catalog.json`） | 成功；0 條 catalog 規則（相對網址，設計如此，S-702 已記） | — |
| `npm run check:deploy -w apps/api`；`wrangler deploy --dry-run`（4.172.1） | OK；bundle 成功 | — |
| `python3 -m unittest discover -s _design_/tools` | 18 OK | 0.06 s |
| `detect-code-changes.sh` | repo（冇 `origin/main`）→ `code=true`（後備）；scratch repo：`_design_/notes.md` false、`_design_/tools/x.py` true、`_design_/rubberband-a.html` true、`_design_/toolsX/a.py` false、`_mockups_/…` false | — |
| `fuzz.ts`（esbuild，`@r-gram/catalog`） | `parsePng`／`parseJpeg` 各 20 萬次隨機／截短檔頭：34 602 ok、365 398 `InvalidImageError`、其他錯誤 0 | 3 s |
| `smoke.cjs`（preview，390 × 844 @2x，SW block） | 15 / 15（見下）；console 淨一個 `ERR_FAILED` = 音檔網址被 route 擋（環境） | ~1 min |
| `npm audit` / `--omit=dev` | 4 moderate（`vite-plugin-pwa` → `workbox-build` → `glob`／`minimatch`，B-008 已記）/ 0 | — |

## 驗收
| 項目 | 結果 | 證據 |
| --- | --- | --- |
| 主畫面、歌單 | ✅ | 入主畫面冇失敗；「開啟歌單」→ listbox →「關閉歌單」 |
| 轉碟 | ✅ | slider「選擇唱片」→ 方向鍵 Apollo 18 → Beaming → 返 Apollo 18（`aria-valuenow` 0 → 1 → 0） |
| 歌書 | ✅ | 注入一首歌詞（route）：㩒播放之後 i 掣可用 → dialog、曲詞編監 4 行、歌詞 group 2 行；Esc 收 |
| Preload 重試焦點（B-075 ④） | ✅ | catalog abort：第一次失敗唔搶焦點、`alert`「未能載入唱片資料」；Enter 重試 → 焦點喺 `progressbar`（`tabindex -1`）；再失敗 → 返重試掣；放行 → 主畫面（catalog 請求 3 次） |
| 主畫面 app 高度（B-099 ②，D137） | ✅ | 分頁冇 `data-standalone`；假 `navigator.standalone` → `"true"`；CSSOM 兩條 100lvh 規則 |
| Icon（B-085 ①） | ✅ | 5 個調色盤 PNG 尺寸不變；192／512 有 tRNS，alpha 範圍同舊檔一樣（0–255）；manifest 4 個 icon |

## Hard Gates
all pass（PWA gate 部分：`vite.config.ts`、icon、`main.tsx` 有改 → precache、manifest、`sw.js` 規則已驗；更新邏輯冇改，vN → vN+1 唔使做。Security：413 前置、CSP 收窄、userinfo 擋由 unit test + build 產物驗；production 依賴 0 vulnerability）

## Findings
- 冇 🔴 / 🟡。冇 CUI ticket
- Observation：`npm run coverage` 出 Vite「`configLoader: 'native'` 唔支援冇副檔名 import」警告，今批多咗 `apps/admin/vite.config.ts` 嘅 `./src/build/mediaCsp`（播放端 `zh-Hant` 等之前已經有）；而家冇影響，Vite 將來預設 native loader 先要處理
- SKIP `api-catalog`、`api-writeback`、`player-home`、`player-skin`、`seed-tools` frozen（冇改）

## 建議補測
- none

```handoff-receipt
from: quality-assurance
stage: S1
status: pass
scope: 23736bb..114ecdd（audit fix + backend batch Worker 0.1.5 + player batch + docs/repo batch）
frozen: [admin-sync, api-albums, api-assets, api-auth, api-sync, api-tracks, catalog-core, catalog-song-text, player-booklet, player-catalog, player-core, player-dial, player-favourites, player-fonts, player-foundation, player-holding, player-list, player-mv, player-playback, player-pwa, player-startup, repo-scaffold] S1 @114ecdd
skipped: api-catalog, api-writeback, player-home, player-skin, seed-tools (frozen, untouched)
tickets: none
blocking_deploy: none（push = Worker 0.1.5 部署；冇 migration）
next_action: main agent commits .proj-docs/** ; push when ready (Workers Builds deploys Worker 0.1.5) ; player deploy (Vercel) then iPhone check of standalone height / offline covers+lyrics
report: .proj-docs/qa/2026-12-09_11-15_qa_backlog-batches.md
```
