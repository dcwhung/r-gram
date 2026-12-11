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
| B-096 | Review／QA T-117、T-115、isLatin（S-269、S-270、S-271、S-273） | ① S-269：闊畫面（電腦）開 MV 時，兩邊冇模糊同淡白，舞台邊有條接縫。② S-270 用戶 2026-12-09 決定關閉（同 B-064 ⑤）。③ S-273：`isLatin` 唔再淨係 ASCII（U+00A0–U+024F、U+2010–U+2027 都當拉丁字；用戶 2026-11-27「Dedicated To…」），同設計稿 `template.html` 嘅 `isLatin` 唔同 → 下次 CR 寫入 spec（主 session 代決定接受）。~~④ S-271~~（2026-12-09 已做，`074844d`）：`useHome`、`useTv` 嘅 controller 後備（淨係測試用）保留，B-092 ② 原本寫「T-115 一齊拎走」→ 主 session 代決定保留 | ① ② 有空先做；~~③ 下次 CR~~ ⚠️ CR-012：③ 已寫入 Functional Spec D138；④ 已決定 |
| B-103 | Review／QA T-130（S-325） | 管理端加一粒「重新產生 catalog」掣（API-061 `/api/catalog/rebuild` 已經有）：規則改咗而資料冇變時（例如 T-130）唔使用 console。等管理端設計稿第 5 版（U-8）一齊畫 | 管理端開工（T-051、T-055） |
| B-127 | Review CR-023（S-687） | `apps/player/src/components/disc/labelWord.ts`：有量字函數時圓標字快取 key 只係 `measure`，唔包 `layout`；而家得 `PHONE_LAYOUT` 冇事，加第二個裝置版面就會攞錯排版。key 加埋 layout（例如兩層 `Map<layout, …>`）。⚠️ S-741（2026-12-09）：同時將 `labelWord`、`flagTagline`、`noteLine`、`songFit`、`AlbumLines` 直接讀 `PHONE_TYPOGRAPHY` 改做經版面 `layout.typography` 讀 | 加第二個裝置版面時 |
| B-133 | Review 後端 backlog 批次（S-698） | `apps/admin/src/covers/sourceSize.ts`：`headerSize` 讀成個 blob（最多 20 MB）再交 decode，多一份 copy；可以先 `source.slice(0, N)` 讀檔頭，唔夠先讀全檔（同 Worker `IMAGE_HEADER_BYTES` 做法）⚠️W | 下次改 `apps/admin/src/covers` |
| B-134 | Review 後端 backlog 批次（S-701） | 部署次序：Workers Builds 行 `migrate:remote && deploy`，`deploy` 先 build 管理端（CSP plugin 失敗會令 build 失敗）。有 migration 嘅批次如果 build 或者 deploy 失敗，會出現「migration 已套用、Worker 未更新」（Technical Spec v1.32「技術風險（S-701）」）。可以改做先 build 再 migrate，或者有 migration 嘅批次 push 前本機先跑 `npm run build -w apps/admin` | 下一個有 migration 嘅批次之前 |
| B-135 | Review audit fixes 批次（S-735） | `apps/player/vercel.json` 嘅 CSP 係 Report-Only，冇 `report-to`／`report-uri`，違規只出喺 console。部署後要喺 iPhone 同桌面開 console 驗：播歌、MV（Web Audio）、WebGL 旗幟、遠端字體、封面、歌詞、離線 cache；冇報錯先改做強制執行（或者喺 Worker 開 report endpoint 收集）。⏸️ 用戶 2026-12-10：跳過真機檢查；CSP 維持 Report-Only（唔會擋嘢），要改強制執行之前先再做 | v1.0.x 部署後、改強制 CSP 之前 |
| B-136 | Review audit fixes 批次 2（O-1） | A-023 edge cache（`apps/api/src/catalog/edgeCache.ts`）用 `caches.default`；Worker 而家只喺 `*.workers.dev`，Cloudflare 文件話 Cache API 喺 `workers.dev` 冇效（未能喺 sandbox 確認）。部署後連續 GET 同一張圖兩次，睇 R2 Class B 讀取有冇加；有加就要幫 Worker 綁自訂網域先生效（冇害，只係冇效果）。⏸️ 用戶 2026-12-10：跳過驗證；edge cache 保留（冇效都冇害），綁自訂網域時再驗 | Worker 1.0.1 部署後 |
| B-137 | Review T-162（S-752） | `apps/player/src/pwa/idleReload.ts`：`playbackSource`／`mvSource` 嘅 `subscribe` 轉接冇單元測試，`main.tsx` 嘅接駁亦冇測試（QA 喺 production build 用真 controller 驗過 R1–R7） | 下次改 `src/pwa/idleReload.ts` |
| B-138 | Review T-162（S-753）、QA T-162 | `apps/player/src/playback/resume.ts`：暫停時拖少過 `RESUME_SAVE_INTERVAL_S`（5 秒）唔會寫；QA 另見暫停位置早約 0.5 秒（4.14 vs 4.70 s）。閒置重新載入（CR-027）同普通重開 app 一樣受影響，最多差幾秒 | 下次改 `player-playback` 續播 |
| B-139 | Review T-162（S-755） | `apps/player/src/config/limits.ts`：`IDLE_RELOAD_MS` 同 `IDLE_TIMEOUT_MS`、`IDLE_FALLBACK_MS`（`requestIdleCallback`）嘅「idle」意思唔同；可以改名（例如 `INACTIVE_RELOAD_MS`）或者加註解分清楚 | 下次改 `config/limits.ts` |
| B-140 | Review T-090（S-765） | `_mockups_/iphone-duo/src/template.html`：`1546`、`1552`、`62`（螺絲邊距）喺幾張版面表重複寫死；預覽計時器嘅 50、500、1000 ms 冇抽常數 | T-091 搬版面數字去 `stage/layouts/duo*.ts` 時一齊整理 |
| B-141 | Review T-090（S-767） | Duo、HomeView、手機稿字母盤碟嘅 `aria-label="轉去呢隻碟"` 係口語；`apps/player` 實作以 `src/i18n/zh-Hant.ts` 書面語為準（同 S-751） | T-091／T-093 實作時 |
| B-143 | Review T-090（S-769） | `_mockups_/iphone-duo/src/template.html` `renderPreview` 計咗兩次 `liveView()`（`st` 同 `view`），可以合併 | 下次改 Duo 設計稿 |
| B-144 | Review／QA T-165（S-772） | Duo 打開・橫只係啱啱過門檻（876 ÷ 612 = 1.4314，門檻 1080 ÷ 755 = 1.4305）；876 × 613 已經會出「請打直」。真機（主畫面 App 同瀏覽器）量打開・橫 viewport；如果高過 612 就改門檻 | 有 Duo 真機時，或者 T-091 |
| B-145 | Review／QA T-165（S-773） | 電腦（例如 1280 × 1024）出「請打直」時，橫向提示頁用手機大細（844 × 390，`rotateFit` 唔放大）擺正中，右邊有一條淺色帶（QA 截圖 R1）。等用戶睇過決定要唔要放大或者另外設計 | 用戶睇完截圖 |
| B-146 | Review T-165（S-774） | `usePhoneLandscape`／`App.tsx` 嘅 `landscape` 而家代表「要出請打直」，可以改名做 `useNeedsPortrait`，連 `viewportEvents.ts` 註解 | 下次改 `stage/` 時 |
| B-147 | Review T-165（S-775） | `deviceClass.ts` 嘅 `OPEN_LANDSCAPE_MIN_RATIO` 抄咗設計稿 1080 × 755；T-091 加 Duo 版面表之後改由表計出嚟，數字只放一處 | T-091 |
| B-148 | Review T-091b（W-121）、Review B-148（S-828） | 用戶揀 B，Duo 設計稿已畫好（2026-12-11）：打開・橫 Preload logo 組縮細 `logoW` 320、`logoY` 255（正常載入都用）；失敗 `message` { x 540, y 522（基線）, size 22, spacing 2 }、`retry` { x 540, y 588, size 22, spacing 4, width 176, height 56, stroke 2, hit 56 }。淨剩 app：抄入 `apps/player/src/stage/layouts/duoSplit.ts` `SPLIT_PRELOAD`，加 `retry.y + hit/2 < name.y − name.size` 同 `message.y < retry.y − hit/2` 淨空測試 | T-091f 接入 Preload 之前 |
| B-150 | Review T-091b（S-801、S-802） | ① `deviceClass.ts` 為一個比例 import 成條版面表鏈，可以抽 `SPLIT` 闊高去細檔；② 加測試鎖 `SPLIT_CONTROLS` `topSong + rows × pitch` = `bottomIdle` 990 | T-091d |
| B-151 | Review T-091c（S-811、S-813） | ① `StageSvg` 同 `SplitStageSvg` 重複約 12 行，可以抽共用 `StageCanvas`；② 分屏舞台全幅幼紋幾乎俾兩屏底色遮晒（設計稿 `wrap()` 冇畫），可以拎走省一層全幅混合 | T-091f |
| B-152 | Review T-091c（S-812） | 手機 markup 快照靠 React 19 `useId` 計數，手機樹任何位加 `useId` 會令 7 個快照全部失效；`markupOf` 可以將 id 換成穩定 token；快照 547 KB 難睇 diff | 下次改 `HomeSceneMarkup.test.tsx` |
| B-153 | Review T-091c（S-815） | `Tonearm` 預設值用現有 `RIGHT_TURN` 常數代替 `'right'` 同 `0` | 下次改 Tonearm |
| B-154 | Review T-091d（S-820） | Duo 打開・橫左屏分欄歌單欄頂揀歌／開弧線歌單時由 300 即跳去 440（設計稿一樣，Duo QA 見到）。等用戶揀：A 維持即跳；B（reviewer 建議）成欄 `translateY` 滑落，時長用 `config/motion.ts` token，reduced-motion 即跳，先改設計稿；C 欄頂變就重新逐行飄落 | T-091f 之前 |
| B-155 | Review T-091d（S-825） | `useShownTitles.ts` 嘅純函數 `fontsOf` 搬去純模組（例如 `held-tracks/columnFonts.ts`） | 下次改 held-tracks |
| B-156 | Review T-091e（W-130） | Duo 打開・橫歌書有時間標記歌詞繼承手機 `roll.visibleSteps` 6：第 4 行入曲詞編監、第 5–6 行疊旋鈕刻度兼出 1080。選項 A `SPLIT_BOOK` 設 3（跟設計稿 ±3）；B 保留 6 加遮罩；C 先改設計稿弧線。用戶要睇 preview 先決定 | T-091f 之前 |
| B-157 | Review T-091e（W-131） | `SPLIT_BOOK` 曲詞編監淨空：D201 有備註「第 nn 首」行底 406 壓第一行曲詞編監頂 404；D203 曲詞編監下移時最後一行 622 掂歌詞欄頂。選項 A 先改設計稿（曲詞編監 446、歌詞落一格）再補 D201／D203 淨空測試；B 淨係 D203 時歌詞再落；C 接受。用戶要睇 preview 先決定 | T-091f 之前 |
| B-158 | Review T-091e（S-830、S-833、S-834） | ① 分屏 `rollTextWidth` 用 `plain.right` 1000 封頂（自己理解，接受；可以逐行再 clamp）；② 弧線歌單歌號過咗摺位約 96 入左屏（照設計稿），QA 實機睇；③ 兩邊暗層喺摺位相接（525.2）有髮絲線，QA 用 dpr 3 截圖睇 | T-091f QA |
| B-159 | Review B-148（S-826） | Duo 打開・橫重試掣 hit 56 = 掣高，感應範圍同外框完全重疊：接入 app 後 `preload.css` `:focus-visible` 虛線圈畫正喺同色外框上面，鍵盤 focus 睇唔出；44pt 只多 1.4 px。請用戶揀：hit 改 64（感應 556–620，仍然唔疊 App 名），或者另定 focus 樣式 | T-091f 之前 |
| B-160 | Review B-148（S-827） | `_mockups_/iphone-duo/src/template.html`：重試掣感應範圍示意用粉紅虛線 `#e0457b`，其他感應範圍示意用藍 `#0a84ff`，兩套樣式兼寫死顏色；統一用同一個常數 | 下次改 Duo 設計稿 |
| B-161 | Review B-154（W-140） | Duo 打開・直機蓋歌書：D203（Favourites 單曲有簡介）嘅「原本嗰隻碟」行（手機 y 442、字 22）喺機蓋縮細 25% 之後會撞歌詞第二行；設計稿暫時唔出（`LID_PANEL.NO_ORIGIN_LINE`，同之前一樣）。要用戶揀：A 機蓋用 y 約 396、字 18，兼且歌詞落一行；B 機蓋唔出呢行 | T-091 實作打開・直歌書之前 |
| B-162 | Review B-154（S-840 至 S-843） | `_mockups_/iphone-duo/src/template.html` 細整理：「跳去畫面」之間唔做 FLIP（`samePosture` 要 `!preview.jump`）要寫明；`LYRIC_FADE.floor` 0.18 經 `n()` 變 0.2；兩格「上下各 6」比較只喺打開・橫列出；`gridSlide` JSDoc 位置、`TRACKLIST` 行兩段註解 | 下次改 Duo 設計稿 |
| B-163 | Review B-154（S-844） | Duo／手機設計稿預覽：旋鈕拖住喺同一隻碟停超過 140 ms 再郁，已經開始嘅逐行飄落會俾下一下 pointermove 重畫截斷（手機稿一樣）；app 實作唔好抄，飄落開始後唔好因為指針移動重新開始 | T-091 實作轉碟時 |
| B-164 | QA mockup-iphone-duo（S-847、S-848） | ① Duo 打開・橫播緊時開字母盤：第一欄 `colFloatIn` 同行嘅 `panelRowIn` 同時行，起點偏移疊埋（約兩倍 170, −62）；T-091 實作時揀一種。② 打開・直機蓋 D201／D203「第 02 首」底 375.1 同歌詞第一行頂 376.7 只差 1.6 單位（原本排位，冇重疊），實作時留意 | T-091 實作時 |
