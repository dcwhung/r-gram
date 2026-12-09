# Review — 2026-12-09 — 後端 backlog 批次（Worker 0.1.5）

- 日期：2026-12-09
- 審閱者：Code Reviewer（獨立；冇寫過呢啲 code）
- 目標：`claude/nice-fermi-oyw662` `23736bb..78ff7c9`（17 commits，merge `243202d`）+ `8d1bc88`（`npm audit fix`，淨 lockfile）
- 依據：backlog B-016、B-018、B-039、B-047、B-060 ⑤、B-066 ⑤、B-082 ①②、B-092 ④⑤、B-098 ④、B-117、B-123、B-126；Technical Spec API-035、API-017；CLAUDE.md
- Tier：T2（push = 部署 Worker；冇 migration）。QA 鏈：`api-sync`、`api-auth`、`api-assets`、`api-albums`、`catalog-core`、`catalog-song-text`、`admin-sync`
- 總評：**✅ pass（100）**。0 個 🔴、0 個 🟡。🟢 S-697 至 S-701。

## Hard Gates

all pass：`npm run lint` pass；`npm run typecheck` pass；`vitest related --run`（39 個改動檔，連帶到嘅 api／admin／catalog／repo-scripts／player 檔）361 files／4604 tests 全綠；`npm run build -w apps/admin` pass，`dist/_headers` 嘅 `connect-src 'self' https://pub-fd99….r2.dev`；`npm run check:deploy -w apps/api` OK；`wrangler deploy --dry-run` bundle 成功（catalog 嘅 `parsePng`／`parseJpeg` 有入 bundle）。冇新 production 依賴（security n/a）。
TDD 次序啱：每個 `fix:` 前面都有淨改測試嘅 `test:`（090d443→ff4b591、2becaea→67341cc、08f80eb→30dfd7d、73e0e7a→0bdb6a3、c0819a0→e637a60）；1489e00 係純搬檔 refactor。
註：`--project` 跑法被 `reviewer-test-scope` hook 擋（Hard Rule #7），改跑 `vitest related`。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 25 | 25 | 見「重點檢查」 |
| 安全性 | 20 | 20 | 413 前置、CSP 收窄、userinfo 擋 |
| 可維護性 | 20 | 20 | 常數有名、函數短 |
| 測試覆蓋 | 15 | 15 | S-697 唔扣分 |
| 性能 | 10 | 10 | S-698 唔扣分 |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## 重點檢查

- **B-047 ① `Content-Length` 前置**：`> maxChars × 3 + 3` 先擋。UTF-8 每個 UTF-16 單位最多 3 byte（4 byte 字 = 2 單位）；WHATWG decoder 一個 U+FFFD 最多食 3 byte；只有開頭一個 BOM 會去走（第二個 U+FEFF 照計字）→ 字元數 ≤ maxChars 嘅 body 一定 ≤ 3 × maxChars + 3 byte，**冇誤擋**。`Number('')`→0、`Number('lots')`→NaN → 照讀；Content-Length 講大咗只會令 client 自己收 413。冇 Content-Length（chunked）仍然讀晒先數（backlog 已接受）。
- **B-082 ② API-035**：上限 50 × 16 Ki + 1 Ki = 820 224 字元（≈ 801 KiB）。管理端而家**冇** call API-035（`apps/admin/src` 冇 `/removals`），所以冇現役 client 受 413 影響；413 `TOO_LARGE` 本身係 Spec 通用錯誤。測試有「50 項 × 1000 字 key × 最長歌名」照 200。
- **B-123**：`no` 改報改歌號之後（`temp` 再 `final`，Map 後者為準）。API-035 嘅守衛完全唔用 item 嘅 `no`（`removeTrack`／`clearFile` 由 D1 讀 track），所以只影響顯示；同下次同步報嘅一致。
- **B-092 ④**：`packages/catalog/src/image-size` 只用 `Uint8Array`／`Error`，冇 DOM／Worker API（純）；`index.ts` 新 export `InvalidImageError`、`ImageSize`、`parseJpeg`、`parsePng`、`PNG_SIGNATURE`；Worker 改 import，dry-run bundle OK。管理端 `headerSize`：只認 PNG／JPEG，`InvalidImageError` → undefined 交返 decode（同之前一樣），其他錯誤照 throw；JPEG parser 對截斷檔 throw `InvalidImageError`，唔會漏 RangeError。下載後再驗 `blob.size`。
- **B-092 ⑤ CSP plugin**：`apply: 'build'`，`writeBundle` 時改 `dist/_headers`（Vite 已抄 public）。MEDIA_BASE 搵唔到／唔係 https／`_headers` 冇 `connect-src 'self' https:` → throw = build 失敗（大聲，唔會出一個擋晒封面嘅 CSP）。`wrangler deploy` 用同一份 `wrangler.toml` 嘅 vars 覆蓋 dashboard，所以 CSP 同 Worker `MEDIA_BASE` 一致。本機 `.dev.vars.example` 嘅 MEDIA_BASE 係註解，本機同樣用 toml 值；註解有寫改咗要跟。
- **B-016**：`url.username`／`password` 唔係空就擋；`href !== value` 唔會擋到 userinfo，所以新條件有需要。
- **8d1bc88 lockfile**：冇 major：`wrangler` 4.168.0 → 4.172.1、`workerd` 1.20261123.1 → 1.20261207.1、`miniflare` 5.20261123.1-beta → 5.20261207.1（beta → 正式）、`@cloudflare/vitest-plugin` 1.9.2 → 1.11.1、`workers-types`、`cross-spawn` 7.0.6 → 7.1.2、`ws` 8.21 → 8.23.1、`minimatch` 11.0.9 → 11.0.12；新增 `@types/ws`、miniflare 私有 `zod`。全部 dev／deploy tooling；`package.json` range 冇改。Workers Builds 會用 4.172.1 部署（minor，dry-run 正常）。
- **Version**：`@r-gram/api` 0.1.4 → 0.1.5（lockfile 同步）；管理端隨 Worker 出，冇自己版本。

## 🟢 Suggestion / Observation

- S-697 — `apps/api/test/{png,jpeg}.test.ts`：parser 搬咗去 `packages/catalog/src/image-size`，測試仲喺 Worker project；catalog project 自己跑唔到佢哋。建議搬去 `packages/catalog/src/image-size/*.test.ts`，並喺 CLAUDE.md 鏈表寫明 `image-size` 屬 `catalog-core`（之前喺 `api-assets`）。
- S-698 — `apps/admin/src/covers/sourceSize.ts:27`：`headerSize` 讀成個 blob（最多 20 MB）再交 decode，多一份 copy；可以 `source.slice(0, N)` 先試，唔夠先讀全檔（同 Worker `IMAGE_HEADER_BYTES` 做法）。
- S-699 — Technical Spec API-035 一行未寫 413 `TOO_LARGE`／`SYNC_REMOVALS_BODY_MAX_CHARS`；「安全設計 → Header」未寫 build 時收窄 `connect-src`。下次 CR／Spec 同步補。
- S-700 — `.proj-docs/backlog.md`：今批 12 項嘅狀態未更新（✅／剩低部分，例如 B-092 ①②③⑥–⑧、B-060 ①–④、B-066 ③）。由 main agent 收尾時改。
- S-701 — 部署次序（既有，非今批引入）：Workers Builds 係 `migrate:remote && deploy`，admin build（今批加咗會 throw 嘅 CSP plugin）喺 deploy 先行；將來有 migration 嘅批次如果 admin build 失敗，會出現「migration 已套用、Worker 未更新」。今批冇 migration，唔受影響。

## ✅ 做得好嘅地方

- 前置上限嘅數學有寫清楚（UTF-8 每單位 3 byte + BOM），測試鎖住邊界兩邊同「唔讀 body」。
- CSP plugin 失敗即 build 失敗，加上直接讀已 commit 嘅 `_headers`／`wrangler.toml` 嘅測試，防止兩邊漂移。
- B-123 修正放喺純邏輯（`assemblePlan`），Worker 守衛唔靠 client 傳嘅 `no`。

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
task: review backend backlog batch (23736bb..78ff7c9 + 8d1bc88), Worker 0.1.5
status: pass
score: 100
hard_gates:
  lint: pass
  typecheck: pass
  tests: pass (vitest related, 361 files / 4604 tests)
  coverage: pass (new logic branches each tested; parser tests unchanged, relocated import)
  no_critical: pass
  security_scan: n/a (no new production dependency; lockfile dev/deploy tooling minor bumps only)
  build_admin: pass
  check_deploy: pass
findings: C=0 W=0 S=5 (S-697..S-701)
next_action: proceed_to_qa
context: T2 backend batch; QA chains api-sync, api-auth, api-assets, api-albums, catalog-core, catalog-song-text, admin-sync. Not pushed. Push = production deploy (no migration in batch). Backlog statuses still to update (S-700).
report: .proj-docs/reviews/2026-12-09_10-52_review_backend-backlog-batch.md
```
