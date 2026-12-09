# Backlog

Review 同 QA 留低、未有對應任務嘅項目。做完就刪走嗰行。

| # | 來源 | 項目 | 幾時做 |
| --- | --- | --- | --- |
| B-001 | Re-review T-001 / T-002（Observation） | Catalog validator 嘅 base URL 一定要 `https://`。播放端 E2E 嘅「假 catalog + 本機模擬媒體 server」唔可以用 `http://localhost`：用 Playwright 攔截 `https://` 請求，或者本機起 https | T-031、T-040 |
| B-008 | T-030（`npm audit`）；2026-12-09 已做（`2c9aa11`） | `vite-plugin-pwa` → `workbox-build` → `glob`／`minimatch` 嘅 4 個 moderate 警告已用根 `package.json` `overrides`（淨係 `workbox-build` 底下嘅 `glob` → `^15.0.3`）清走，`npm audit` 0。**剩低**（S-718）：上游 `workbox-build` 放寬 `glob` 版本之後拎走 override；升級 `vite-plugin-pwa`／`workbox-build` 時要重新檢查（`npm ls glob`、SW precache 清單） | 升級 `vite-plugin-pwa`／`workbox-build` 時 |
| B-019 | Review T-020 / T-021（Observation） | ①②③ 用戶 2026-12-09 決定刪走（已經係寫 code 常識）。**剩低**：④ `/auth/google/start` 同 callback 冇 rate limit；⑤ 自訂網域要加 HSTS；CI 未有 Worker bundle 檢查 | T-028 |
| B-023 | QA S1 player-foundation | 加 E2E 時，將 QA 嘅播放端 browser check（三個尺寸：舞台位置、`--u`、`lang`、robots、版本、manifest、冇 console error、頁面唔捲動）寫成 smoke spec | T-040 |
| B-026 | Review T-032 / T-033（S-040） | Focus 圈粗 3 單位 = 390pt 上約 1 px；唱片夾嗰個同唱片夾邊同一個半徑，一半被遮。另畫一個喺零件上面嘅圈，`vector-effect: non-scaling-stroke` + 2px | T-039（無障礙檢查） |

| B-068 | CR-006（PM 發現） | 統計項目（Functional Spec D35）。⚠️ CR-007：管理端設計稿第 4 版（commit `8fb28a7`）改為 hi-fi 機面板四個指針錶：歌曲已有音檔、已有歌詞、已有 MV、專輯已有封面（D80）。`info.txt` 列咗而冇音檔嘅歌而家都會算入歌曲數，所以「已有音檔」唔會永遠係滿；同第 4 版一齊確認 | U-8（第 4 版）；API-010 喺 T-104 |
| B-079 | Review T-105（S-166） | ① 用戶 2026-12-09 已確認（U-22 照現狀）。② 部署指引部分：Functional Spec「歌號跟檔名、可以跳號」已寫明「檔案改咗歌號 = 新歌（新 id；收藏唔會跟過去）」，用戶 2026-12-09 接受當做指引。**剩低**：管理端改歌號／重排 `info.txt` 時嘅提示 | T-053 |
| B-081 | Review T-106（S-185、S-190、S-191） | ①② 用戶 2026-12-09 已確認（U-22 照現狀）；③（S-185）用戶 2026-12-09 決定：`COVER_FAILED` 只喺瀏覽器顯示，唔加 endpoint。⑤ 2026-12-09 已做（`e8daece`，Worker 0.1.6）。**剩低**：⑥ 真 R2 驗 `If-None-Match: *` 覆蓋舊檔會換走原本嘅 metadata（同步頁唔寫返 bucket；第一次喺管理端改 `info.txt`／歌詞檔時驗） | ⑥ 第一次喺管理端寫返 bucket 時 |
| B-089 | 用戶 2026-11-26（app icon 任務說明；CR-009 決定 8） | 管理端頂條 icon：44 px，放喺「R Gram」左邊，用方案 D（`_mockups_/app-icon/export/d-black-disc/`；`icon.svg` 或者 `icon-48.png`，管理端開工時定）；管理端設計稿第 4 版（U-8）確認時一齊睇位置 | T-051（管理端開工）。⚠️ CR-012：管理端設計稿第 5 版（U-8）確認時關閉 |
| B-092 | Review／QA T-038、T-116（S-237、S-238；觀察） | ①④⑤ 已做（播放端 `f04ed1c`、後端 `0bdb6a3`、`e637a60`）；⑥⑨ 已寫入 Functional Spec D121。③⑧ 用戶 2026-12-09 決定關閉。② 2026-12-09 已做（`074844d`）。**剩低**：⑦ 第一次同步唔報 `COVER_NOT_SQUARE`，第二次先出：2026-12-09 查明 Worker 冇錯（API-017 已經寫入 D1 同回傳 `checks`，`albumCover.test.ts` 有測試），係管理端 `runSync.ts` 嘅 `syncOne` 喺封面工作之前已經用 API-034 嘅 `checks` 發 `folderDone`、計 `tally.checks`，而 `putCover` 冇讀回應；只需改 admin（`adminApi.putCover` 回傳 `{ album, checks }`、`coverPass` 交返最後嘅 `checks`、`syncOne` 用佢；點顯示要等同步頁設計） | ⑦ 做管理端同步頁設計時（用戶 2026-12-09：管理端未做） |
| B-096 | Review／QA T-117、T-115、isLatin（S-269、S-270、S-271、S-273） | ① S-269：闊畫面（電腦）開 MV 時，兩邊冇模糊同淡白，舞台邊有條接縫。② S-270：隨 app 嘅後備字款 Rokkitt subset 冇 Latin Extended 同部分標點；而家真資料 5 個非 ASCII 碟名全部有字。③ S-273：`isLatin` 唔再淨係 ASCII（U+00A0–U+024F、U+2010–U+2027 都當拉丁字；用戶 2026-11-27「Dedicated To…」），同設計稿 `template.html` 嘅 `isLatin` 唔同 → 下次 CR 寫入 spec（主 session 代決定接受）。~~④ S-271~~（2026-12-09 已做，`074844d`）：`useHome`、`useTv` 嘅 controller 後備（淨係測試用）保留，B-092 ② 原本寫「T-115 一齊拎走」→ 主 session 代決定保留 | ① ② 有空先做；~~③ 下次 CR~~ ⚠️ CR-012：③ 已寫入 Functional Spec D138；④ 已決定 |
| B-098 | Review／QA 歌曲文字標籤段修正（W-076 方案 A、S-290） | ④ 已做（`3ceb60a`）；②③⑥⑦ 已處理。**剩低**：① W-076 方案 A：`text_source_etag` 記埋 parser 規則版本，以後改規則唔使靠 migration（0002、0003）清 ETag。⑤ S-290 用戶 2026-12-09 決定維持現狀（已關閉） | 下次改 parser 規則之前 |
| B-103 | Review／QA T-130（S-325） | 管理端加一粒「重新產生 catalog」掣（API-061 `/api/catalog/rebuild` 已經有）：規則改咗而資料冇變時（例如 T-130）唔使用 console。等管理端設計稿第 5 版（U-8）一齊畫 | 管理端開工（T-051、T-055） |
| B-127 | Review CR-023（S-687） | `apps/player/src/components/disc/labelWord.ts`：有量字函數時圓標字快取 key 只係 `measure`，唔包 `layout`；而家得 `PHONE_LAYOUT` 冇事，加第二個裝置版面就會攞錯排版。key 加埋 layout（例如兩層 `Map<layout, …>`） | 加第二個裝置版面時 |
| B-133 | Review 後端 backlog 批次（S-698） | `apps/admin/src/covers/sourceSize.ts`：`headerSize` 讀成個 blob（最多 20 MB）再交 decode，多一份 copy；可以先 `source.slice(0, N)` 讀檔頭，唔夠先讀全檔（同 Worker `IMAGE_HEADER_BYTES` 做法）⚠️W | 下次改 `apps/admin/src/covers` |
| B-134 | Review 後端 backlog 批次（S-701） | 部署次序：Workers Builds 行 `migrate:remote && deploy`，`deploy` 先 build 管理端（CSP plugin 失敗會令 build 失敗）。有 migration 嘅批次如果 build 或者 deploy 失敗，會出現「migration 已套用、Worker 未更新」（Technical Spec v1.32「技術風險（S-701）」）。可以改做先 build 再 migrate，或者有 migration 嘅批次 push 前本機先跑 `npm run build -w apps/admin` | 下一個有 migration 嘅批次之前 |
| B-141 | Review B-003／B-062／B-135（S-711、S-713、S-715） | ① S-711：`refreshCatalog.test.ts`「should swallow a failed load」刪咗 `.catch` 都照過，驗唔到吞錯。② S-713：歌詞檔係被替換（唔係刪走）時，今次開 app 期間會一直顯示「未有歌詞」；重新攞 catalog 只喺下次開 app 60 秒內或者離線時有分別。③ S-715：B-135 嘅 build 檢查只驗 https 絕對網址，驗唔到同 Worker `WORKER_ORIGIN` 係咪同一個 origin | ① 下次改 `src/catalog`；②③ 有需要先做 |
| B-142 | Review B-003（S-714） | Vercel 只讀 Root Directory 入面嘅 `.vercelignore`：T-041 加 `vercel.json` 時確認 Root Directory 係 repo 根，否則根目錄嗰份唔生效 | T-041 |
| B-143 | Review backlog 第三類批次（S-717） | `apps/api/src/albums/info.ts:86-88`：變數改名之後出現 `folder.folder`，唔易讀；改名 | 下次改 `albums/info.ts` |
