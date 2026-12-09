# Batch Review — 2026-12-09 23:18 UTC — audit v1.0.0 修正（第 2 批）

- 審閱者：Code Reviewer（獨立，冇參與實作）
- 範圍：`git diff 0cc5d4c 1f8cd70`（branch `chore/release-v1.0.0`），76 個檔，+1263 / −537
- 來源：`.proj-docs/reports/2026-12-09_22-20_audit-report_v1.0.0.md`
- Tier：T2（跨 Worker、`packages/catalog`、管理端、播放端；Worker 行為有改）

## 整體 verdict

- 涵蓋 commit：Lane G merge `4454b97`（`7232366`、`a5bb1b8`、`4b79f91`）；Lane E merge `1f8cd70`（`0f6c7fa`、`c9a01ed`、`79687c1`、`8480635`、`d1346cd`、`4d8bb0e`、`0053e23`、`5960c40`、`e05f4ef`）
- Hard gates（臨時 worktree @ `1f8cd70`，跑完已移除）：all pass
  - `npm ci` 0、`npm run lint` 0、`npm run typecheck` 0
  - `vitest --project @r-gram/api` 50 files / 693 tests；`@r-gram/catalog` 46 / 833；`@r-gram/admin` 16 / 110
  - 播放端只跑改到嘅範圍：`--project @r-gram/player src/lyrics src/i18n src/catalog` 25 / 260
  - Coverage：新邏輯（`edgeCache.ts`、`isCheck`、`createTranslator`、`creditsOf`、`rowsOf`、`isHexColour`）都有直接 unit test；security scan n/a（冇新依賴）
- 🔴 0、🟡 0、🟢 3、Observation 1
- 整體 score：100/100 — Status：✅ pass

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 304 / HEAD / 404 / catalog.json 唔入 cache 都有 test |
| 安全性 | 20 | 20 | cache key 唔跟 Origin；CORS 喺出口逐個請求加 |
| 可維護性 | 20 | 20 | 契約、translator、isRecord 收返一份 |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | 見 O-1（效益要部署後核實，唔扣分） |
| 代碼風格 | 10 | 10 | lint 全過 |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## Section A — Lane G `feat/worker-edge-cache`（A-023）— ✅ pass

核對項（全部成立）：
- cache key：`edgeCacheKey()`（`apps/api/src/catalog/edgeCache.ts:40`）只由網址砌、GET、去 query／fragment；唔帶 Origin / If-None-Match → 唔會因 Origin 分裂，亦唔會一個 origin 嘅 ACAO 畀另一個攞到。cache 只存 `content-type`、`cache-control`、`etag`（`ContentHeaders`），CORS 由 `catalog/routes.ts` 嘅 `cors()` middleware 喺出口加（test「should add CORS per request on a cache hit…」）。
- 「去 query 安全」嘅講法成立：圖檔名 = 內容 sha256 頭 16 hex（`apps/api/src/assets/imageName.ts:2,19`）；歌詞檔名同樣（`apps/api/src/tracks/songText.ts:73`）；`.plain.json` 係另一個網址 = 另一個 key，ETag 加 `-plain`。`formatOfImageName` / `parseLyricsName` 擋晒唔啱格式嘅名（404 唔入 cache），所以 query 同路徑變體最多造成同內容嘅重複 entry，唔會 poison。
- 只 cache 200 GET 完整 body：`serve.ts:92` `fullBody` 排除 HEAD（`head()` 冇 body）同 304；404 喺 `served.missing` 先返；`isEdgeCacheable`（`immutable` 而冇 private/no-cache/no-store）令 `catalog.json`（`max-age=60`）永遠唔入（test 有）。
- cache 命中嘅 304 / HEAD 經 `respond()` cancel 未讀 body；`store()` 用 `tee()`，一條畀回應、一條經 `ctx.waitUntil` 寫 cache，`put` 失敗只 warn。冇 ExecutionContext 時 `edgeCacheFor` catch 返 null。

## Section B — Lane E `refactor/shared-contracts`（A-005/006/013/014/018/019/020）— ✅ pass

- 回應 JSON 形狀：Worker runtime 只係加型別註解（`toAlbum(): ApiAlbum`、`siteStats(): SiteStats`、`satisfies CoverResponse / SyncOverview`、`FolderSyncResult`）；object literal 有 excess-property 檢查，所以形狀同舊版一樣；api / admin test 全綠 → 同已部署管理端、播放端相容。
- `packages/catalog` 仍然純：新加檔（`api-contract/*`、`i18n/*`、`lrc/lyricsJson`、`schema/isRecord`、`sync/isCheck`、`color/hexColour`）冇 DOM / Vite / Worker API。
- `t()` 型別安全：`createTranslator.test.ts` 用 `@ts-expect-error` 鎖住錯 key、漏參數、參數名錯、多餘參數、非葉 key；typecheck 過。
- `isRecord` 每個替換位：`http.ts isJsonObject`、`catalogStore` 原本已排除 array → 一樣；播放端 `lyricsJson` 同 `google.ts` 原本收 array —— 對 `JSON.parse` 出嚟嘅值，array 冇 `lines` / `text` / `id_token`，結果一樣；唯一可見分別係 `google.ts` 錯誤訊息（S-739）。
- `COLLOQUIAL`：同播放端／管理端舊表一樣；Worker 舊表係子集，而家更嚴而 test 照過。
- A-019：`checksOf` 用 `isCheck` 過濾（`apps/api/src/albums/rows.ts`）；現有寫入點全部經 `checkOf()`（一定有 `params`、冇 `null` 欄），所以合法記錄唔會被濾走；未知 code 之前去到 `withCheckMessages` 會冇句子，而家喺讀入時丟走，之後同步／封面寫返 D1 時自然清走。`recordFailure` 冇 row 改為 throw（`catalog/state.ts`）比 `as StateRow` 安全。

### Version bump（B-104）

一次 patch（1.0.0 → 1.0.1）夠：部署 branch `origin/claude/charming-cannon-8yulp0` 而家係 `0.1.8`，1.0.0 從未部署；兩條 lane 一齊 push，`/api/health` 見到 `1.0.1` 就分得出新 Worker。前提：只 push release tip，唔好單獨 push `4454b97`（Lane G 改咗 Worker 但仍係 1.0.0）去部署 branch。

## 🟢 Suggestion（入 backlog，唔 block）

- S-738 `apps/api/src/catalog/serve.ts:82` — `edge?.match()` 冇 try/catch（`put` 有）；Cache API 出錯會變 500 而唔係退返 R2。改：`match` 失敗當 miss。
- S-739 `apps/api/src/auth/google.ts:101` — claims 係 JSON array 時訊息講「not base64url JSON」唔準確（回應同樣 401，可接受）。改：`'id_token payload is not a JSON object'`。
- S-740 `apps/api/src/catalog/edgeCache.ts:1-9`、`apps/api/src/tracks/lyricsCleanup.ts:39` — R2 刪咗嘅歌詞／圖喺 edge cache 仍然可以讀到最多一年（內容同 hash 一致，同瀏覽器 immutable cache 一樣）；喺註解或 Technical Spec 寫明係刻意。

## Observation

- O-1 `apps/api/wrangler.toml:41`（`WORKER_ORIGIN = https://r-gram-api.dcwhung.workers.dev`，冇 route / custom domain）— Cloudflare 文件（記憶，今次網絡擋咗 developers.cloudflare.com，冇 L2）指 `*.workers.dev` 上 Cache API 操作冇效果；如屬實 A-023 喺正式環境冇效益（亦冇害）。部署後核實：同一張圖連續 GET 兩次，睇 R2 Class B 次數有冇增加；冇效就要 custom domain。

## ✅ 做得好嘅地方

- edge cache test 逐項鎖住安全性質（CORS 唔入 cache、Origin 唔分裂、catalog.json / 404 / HEAD / 304 唔寫 cache）。
- 兩份逐字一樣嘅 `t()` 收成 `createTranslator`，型別保證連 `@ts-expect-error` test 一齊搬。
- `as unknown as TrackCredits`、散落嘅 `as AlbumRow[]` 收返去 `creditsOf`、`rowsOf`。

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
mode: batch
scope: git diff 0cc5d4c 1f8cd70 (Lane G 4454b97 A-023; Lane E 1f8cd70 A-005/006/013/014/018/019/020)
report: .proj-docs/reviews/2026-12-09_23-18_review_audit-fixes_batch-2.md
status: pass
score: 100
per_fix: {lane-G-edge-cache: pass, lane-E-shared-contracts: pass}
hard_gates: {lint: pass, typecheck: pass, tests: pass (api 693, catalog 833, admin 110, player scoped 260), coverage: pass, no_critical: pass, security_scan: n/a}
findings: {critical: 0, warning: 0, suggestion: [S-738, S-739, S-740], observation: [O-1]}
version_bump: ok (apps/api 1.0.1 covers both lanes; push tip only)
next_action: proceed_to_qa
context: S1 for api-catalog, api-albums, api-auth, api-sync, catalog-core, admin-sync, player-foundation, player-catalog, player-booklet (REVERIFY via impact). Suggestions to backlog. O-1 verify after deploy.
```
