# Batch Review — 2026-12-09 — v1.0.0 audit 修正（五條 lane）

- 審閱者：Code Reviewer（獨立）
- 範圍：`git diff 1340f81 0cc5d4c`（branch `chore/release-v1.0.0`）；對照 `.proj-docs/reports/2026-12-09_22-20_audit-report_v1.0.0.md`
- Tier：T2（跨模組 refactor + 一個 spec 違反修正 + 部署 header）
- 總評：五條 lane 都做到 audit 推薦方案，冇行為回歸證據；只有 🟢。

## 整體 verdict

| 項目 | 結果 |
| --- | --- |
| 涵蓋 merge | `6aec980`（B）、`bf45423`（D）、`9e2bdc9`（A）、`6030687`（F）、`0cc5d4c`（C） |
| Hard gates（臨時 worktree @ `0cc5d4c`） | all pass：`npm ci` 0、`npm run lint` 0、`npm run typecheck` 0、`npx vitest related <81 個改動檔> --run --project @r-gram/player` = 287 files／3254 tests 全綠；`npm run build -w apps/player` 0 |
| Tests 範圍 | Reviewer hook 擋 `npm test`（Hard Rule #7），改跑 diff 相關 unit；full suite 留 QA S3 |
| Coverage | n/a（冇跑 coverage；每個新模組都有對應 unit test：`hooks/*`、`utils/{pointer,storage,fetchWithTimeout}`、`mediaElement`、`CoverImg`、`useBrandFace`、`albumCoverUrls`） |
| Security scan | n/a（冇新增依賴） |
| Worker version bump | n/a（diff 冇 `apps/api/src`、`packages/catalog`） |
| 整體 score | 100／100（只有 🟢，唔扣分） |
| Status | ✅ pass |

## 評分結果（整體）

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 25 | 25 | 行為等價；A-001 修正有測試 |
| 安全性 | 20 | 20 | A-004 header 齊；CSP Report-Only |
| 可維護性 | 20 | 20 | S-733、S-734 只記錄 |
| 測試覆蓋 | 15 | 15 | S-737 只記錄 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | S-736 只記錄 |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## Section A — `fix/rotate-cover-failures`（A-001、A-002、A-012、A-020 播放端、A-024）— ✅ pass，100

- Commit：`6a02d5b` test → `9925821` fix → `b8ad9f6`、`12a594f` refactor；merge `9e2bdc9`
- `RotateCover` 改用 `useBrandFace`（同 `Disc` 共用 `useDiscLook` + `brandFaceFor`）同 `CoverImg`（`crossOrigin="anonymous"`、`useCoverFailed`、`markCoverFailed`）；`COVER_BRAND_LAYOUT` 搬入 `stage/layouts/rotateNotice.ts`；四個外觀數值入版面表，註明設計稿出處；`isVinyl`、`RotateNoticeLayout` 刪咗。
- **「一次只載一張」對照 D202（Functional Spec「D202 細項」）**：可以接受。失敗判斷同 `Disc` 一樣：`failureUrls = [thumbUrl, coverUrl]`，兩張都失敗先換圓標；`RotateCover.tsx:31-34` 喺大封面失敗之後改畫縮圖，符合「縮圖成功而大封面失敗 = 照用縮圖」。大封面載入期間正方圖係專輯色底（`RotateCover.tsx:50`），符合 D202「載入中照舊先見到專輯色」。唯一分別：大封面未到、縮圖已到時，碟顯示縮圖，正方圖仍然係專輯色。呢個只係載入期間嘅短暫差異，冇違反 D202，所以唔開 finding。
- 發現：S-737（見下）。

## Section B — `chore/player-security-headers`（A-004）— ✅ pass，100

- Commit：`89c7ce5` test → `5ed8af0` fix → `46c406a` docs；merge `6aec980`
- `apps/player/vercel.json` 放啱位（Vercel Root Directory = `apps/player`，CLAUDE.md 有記）；`vercelHeaders.node.test.ts` 由 `apps/api/wrangler.toml` 讀 `WORKER_ORIGIN`、`MEDIA_BASE` 嚟驗 CSP，origin 冇對錯。
- PWA 更新流程冇受影響：`/`、`/index.html`、`/sw.js`、`/manifest.webmanifest` 用 `no-cache`；`/assets/*` 用 `immutable`（Vite 檔名有 hash）。build 出嚟嘅 `workbox-<hash>.js` 用 Vercel 預設 `max-age=0, must-revalidate`，冇問題。
- CSP 相容（L2：build 產物）：`dist/index.html` 只有一個外部 `<script type="module" src="/assets/…">`，冇 inline script／`<style>`；bundle 入面淨係得 `r-gram-api.dcwhung.workers.dev` 一個外部 origin；src 冇 `eval`／`new Function`／`<style>`。React 嘅 `style` prop 經 CSSOM 設定，唔受 `style-src 'self'` 限制。
- 發現：S-735。

## Section C — `refactor/player-shared-hooks`（A-008、A-009、A-010、A-011、A-017、A-020、A-021）— ✅ pass，100

- Commit：`cd09191`…`12c35ef`（A-009：`7eccd94` test → `5dfa27a` fix）；merge `0cc5d4c`
- 逐個比對新舊行為：`usePulse` 同舊 `useRespread`／`useListEntrance` 一樣，都係 render 期間調整 state，第一次 render 唔算；`useDelayedAction` 同舊 `useBookletClosing`／`useListOpener` 一樣，單一計時、`durationFor` = 0 就即刻做、收埋就 cancel；`readJson` 對 `""`／`null` 回 fallback，同舊 try/catch 結果一樣；`fetchWithTimeout` 喺 `finally` 清計時同 listener，同舊 loader 一樣；`hitCircle` + `movedBeyond` 同舊嘅 `hypot`／`atan2` 等價（`useVeilTap` 用 `!movedBeyond(...)`，即係 `< slop`，冇變）。
- `useTvFocusReturn` 加咗 `isButtonNow` 守衛。`HomeScene.tsx` 嘅 `inert={tv !== null}` 同 `tvShown` 喺同一次 commit 變，effect 行嗰陣 `inert` 已經冇咗，所以收埋電視照樣會交返 focus（S-074 冇回歸）。
- `madge --circular`：5 個循環都係舊有（冇一個涉及今次新檔）。
- 發現：S-733。

## Section D — `refactor/media-engine-helpers`（A-007 方案 A）— ✅ pass，100

- Commit：`7bbd70b` → `0b2f261`；merge `bf45423`
- `errorReasonOf` 同兩個引擎舊嘅對照一樣（1 = 唔報、2/3/4、唔識嘅 code = unsupported）；`playGuarded` 照樣只喺同一世代嘅 `NotAllowedError` 先報；`createInternalPause` 同舊 flag 一樣；兩個引擎保留自己嘅 phase 狀態機，冇用 base class。
- 發現：S-736。

## Section E — `chore/remove-test-catalog`（A-003）— ✅ pass，100

- Commit：`c5d191b`；merge `6030687`
- `public/test-catalog/`、`scripts/dev/build-test-catalog.*` 已刪；CLAUDE.md 指令表同 chain 描述已更新；precache 測試改成驗「冇任何 `catalog.json`」；全 repo code 已冇 `test-catalog` 引用。
- 發現：S-734。

## 🟢 Suggestion（每條一行；唔 block、入 backlog）

- S-733 `apps/player/src/utils/pointer.ts:11-13`：新檔再定義一次 `FULL_TURN_DEG`／`HALF_TURN_DEG`／`RAD_TO_DEG`，但 `stage/geometry.ts:10` 已經 export `FULL_TURN_DEG`。建議改為 import `geometry` 嗰個，或者留待 A-015 嘅 `utils/math.ts` 一齊收。本身只影響一個檔；A-015 先係跨模組問題。
- S-734 `.proj-docs/specs/2026-11-24_16-50_technical-spec_r-gram.md:738,756,2279-2285`、Functional Spec `:2083,2161-2162`：仲寫住臨時 test catalog 存在、點用。建議加「⚠️ A-003：v1.0.x 已拎走」註記；只係文件修訂，唔使開 CR。只涉及文件。
- S-735 `apps/player/vercel.json:15-16`：CSP Report-Only 冇 `report-to`／`report-uri`，違規只會出喺用戶裝置嘅 console，冇地方收集；audit A-004「先 Report-Only 一個版本再強制」冇數據支持。建議喺 U-list 加一項真機 console 檢查（播放、MV、字體、封面、離線），或者喺 Worker 開一個 report endpoint。只涉及呢個檔。
- S-736 `apps/player/src/playback/mediaElement.ts:33-37`：`ERROR_REASONS` 嘅 key 寫數字 2/3/4，原本 audioEngine 用嘅 `MEDIA_ERR_NETWORK`／`MEDIA_ERR_DECODE` 常數冇咗（CLAUDE.md「唔用 magic number」）。videoEngine 之前已經係呢個寫法，有註解，影響細。建議定義 `MEDIA_ERR_NETWORK = 2` 等常數，用 `[MEDIA_ERR_NETWORK]: 'network'`。只涉及呢個檔。
- S-737 `9925821`（fix commit）：`CoverImg.test.tsx`、`useBrandFace.test.ts` 同實作喺同一個 `fix:` commit，冇跟 CLAUDE.md「先 `test:` 後 `fix:`」；不過主要嘅失敗測試（A-024）有喺 `6a02d5b` 先 commit。只係流程問題，唔使改 history，之後新模組嘅測試放入 `test:` commit 就得。只涉及呢個 commit。

## ✅ 做得好嘅地方

- 每個抽出嚟嘅共用 helper 都有自己嘅 unit test，註解都寫明 audit ID 同 spec 出處（D202、S-074、W-068）。
- A-004 測試直接由 `wrangler.toml` 讀 origin 嚟驗 CSP，Worker 換網域時會即刻 fail。
- A-009 順手補返電視 focus 守衛，有先 fail 嘅測試。

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
mode: batch
scope: 1340f81..0cc5d4c (lanes A, B, C, D, F)
status: pass
score: 100
per_fix: A=pass(100) B=pass(100) C=pass(100) D=pass(100) F=pass(100)
hard_gates: lint=pass typecheck=pass tests=pass(related unit, 287 files / 3254 tests) coverage=n/a security_scan=n/a(no new deps) no_critical=pass build=pass
findings: critical=0 warning=0 suggestion=5 (S-733..S-737)
next_action: proceed_to_qa
context: All five lanes pass; only 🟢 suggestions, backlog only, no re-review. QA REVERIFY chains per audit table: player-pwa, player-core, player-list, player-booklet, player-mv, player-holding, player-dial, player-catalog, player-favourites, player-playback, repo-scaffold. CSP Report-Only needs a real-device console check (S-735).
report: .proj-docs/reviews/2026-12-09_23-11_review_audit-fixes_batch.md
```
