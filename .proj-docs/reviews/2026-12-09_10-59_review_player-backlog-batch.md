# Review — 2026-12-09 — 播放端 backlog 批次

- 日期：2026-12-09
- 審閱者：Code Reviewer（獨立；冇寫過呢啲 code）
- 目標：`claude/nice-fermi-oyw662` `23736bb..8fe7ac9`（7 commits：1e2e69d、8cda8a1、f04ed1c、949d5db、ee1a475、2dc7112、8fe7ac9；merge `26f01b8`）；只改 `apps/player`
- 依據：backlog B-025、B-027／B-056 ⑤、B-037、B-056 ②、B-064 ①②③、B-072 ⑤、B-075 ①③④⑤、B-085 ①、B-088 ⑤、B-092 ①、B-093 ①、B-095 ①、B-099 ①②、B-109、B-110 ①、B-115、B-128、B-132；Functional Spec FR-042（離線）、D137（主畫面 app 100lvh）；CLAUDE.md
- Tier：T2（播放端；冇 Worker／migration）。QA 鏈：`player-pwa`、`player-startup`、`player-fonts`、`player-catalog`、`player-playback`、`player-favourites`、`player-dial`、`player-holding`、`player-home`、`player-core`、`player-foundation`、`player-booklet`、`player-mv`
- 總評：**✅ pass（100）**。0 個 🔴、0 個 🟡。🟢 S-702 至 S-705。

## Hard Gates

all pass：`npm run lint` pass；`npm run typecheck` pass；`vitest related --run`（54 個改動 ts／tsx）361 files／4660 tests 全綠；`npm run build -w apps/player` 三種設定都 pass（precache 17 項 899.93 KiB）。冇新依賴（security n/a）。
TDD 次序啱：8cda8a1 → f04ed1c、949d5db → ee1a475、2dc7112 → 8fe7ac9（逐條睇過，修正前會 fail）；1e2e69d 係淨補測試（B-025／B-072 ⑤／B-095 ①／B-109／B-115／B-128）。

## 重點檢查

- **SW 規則（B-075 ③）**：`dist/sw.js` 實際產物——
  - `VITE_CATALOG_URL=https://r-gram-api.dcwhung.workers.dev/catalog/v1/catalog.json`（Vercel 而家用嘅值，plan T-041）：`^https:\/\/r-gram-api\.dcwhung\.workers\.dev\/catalog\/v1\/img\/` 同 `…\/lyrics\/` 兩條 CacheFirst，`ignoreVary`、`statuses:[200]`、maxEntries 照舊；同 Worker `WORKER_ORIGIN`（`wrangler.toml:41`）→ `imageBase`／`lyricsBase` 同一個 origin，**封面同歌詞照樣離線 cache**。`.evil.example` 後綴同其他主機唔中。
  - 冇設定：0 條 catalog 規則，build 正常；loader 走 `notConfigured` 用本機副本，唔會壞。
  - `/test-catalog/catalog.json`（相對）：0 條規則；測試 catalog 冇封面、冇歌詞（imageBase 指 Worker，`cover`／`lyrics` 全部 0），所以冇實際影響（見 S-702）。
  - 遠端字體：`^https:\/\/…\.otf$`，`ExpirationPlugin({maxEntries:1})`；CSS 有換入 `url(…) format("opentype")`；冇設定時 CSS 冇殘留標記。
- **主畫面高度（B-099 ②）**：`markStandalone()` 喺第一次 render 前設 `data-standalone`；`global.css` 新規則同 `@media (display-mode: standalone)` 一樣（100vh → 100lvh），只係多咗 `navigator.standalone` 嗰種情況，同 `readStageHeight` 用嘅 `isStandalone()` 一致。分頁唔設屬性，照用 100dvh。iOS 15.4+ 已經中 media query，冇行為改變。
- **Icon（B-085 ①）**：五個檔改做調色盤 PNG（250–253 色，透明嗰兩個有 tRNS）。我疊白底同黑底同舊檔比：PSNR 52–55 dB，最大差 26／255；放大 5 倍睇圓角同螺絲，睇唔到分別。總大小 791 KB → 287 KB；尺寸測試同 128 KiB 上限測試都 pass。
- **焦點（B-075 ④）**：只有㩒過重試先搶 focus（`useFocusOnMount` 只睇 mount 嗰次）；載入中 focus 去 `progressbar`（`tabIndex -1`、唔入 Tab 次序、唔畫框），再失敗就返去重試掣；第一次自己失敗唔搶 focus。有測試。
- **Pressable（B-088 ⑤）**：停用時㩒落嘅 pointer click（`detail ≥ 1`）照擋；`detail 0` 嘅 click（讀屏、程式觸發）照計；`pointercancel` 會清。鍵盤路徑冇改。
- **其他**：`settleWith` 加 fallback，三個 loader reject 都唔會卡住 Preload；`readCached` 包 try；`setPositionState()` 只喺冇歌時叫，`TargetPort` 亦清埋記住嘅位置；favourites store 唔再喺 constructor 開始聽，`useFavourites` effect 本身已經會叫 `listen()`／`dispose()`；`instant` 用同 `data-growing` 一樣嘅 `growsInPlace(swap)`，CSS specificity（0,2,0）高過預設過場，而且放喺 media query 外面，減少動態效果唔受影響。
- **大細**：`LoadFailure.tsx` 79 行、`PreloadInfo.tsx` 92 行、`StackDisc.tsx` 101 行，都 ≤ 150；ESLint 嘅函數長度規則 pass。
- **Version**：`@r-gram/player` 仲係 0.1.0。之前嘅播放端 review 都冇 bump（未出正式版），PWA 更新靠 `sw.js` 內容變；呢度跟返項目做法，唔當 finding。

## 評分結果

| 維度     | 得分    | 滿分    | 備注                                     |
| -------- | ------- | ------- | ---------------------------------------- |
| 正確性   | 25      | 25      | SW 三種設定都驗咗                        |
| 安全性   | 20      | 20      | userinfo／反斜線擋；cache 收窄到單一主機 |
| 可維護性 | 20      | 20      | `escapeRegExp` 抽出共用；S-703 唔扣分    |
| 測試覆蓋 | 15      | 15      | 補咗 8 個測試空位                        |
| 性能     | 10      | 10      | icon 少咗約 492 KiB                      |
| 代碼風格 | 10      | 10      |                                          |
| **總分** | **100** | **100** |                                          |

**結果：✅ pass**

## 🟢 Suggestion / Observation

- S-702：`apps/player/src/pwa/catalogCaching.ts:19`。cache 規則用 `VITE_CATALOG_URL` 嘅 origin，但 catalog 嘅 `imageBase`／`lyricsBase` 係 Worker 嘅 `WORKER_ORIGIN`。兩個而家係同一個值，但冇測試或者 build 檢查鎖住佢哋一致；將來 Worker 轉自訂網域，只要其中一邊未改，離線封面同歌詞就會靜靜冇咗。相對網址（測試 catalog）亦會變成 0 條規則。建議 T-041 時喺 `.env.example`／部署指引寫明兩個值要一致，或者 `vite.config.ts` 喺有設定但唔係 https 絕對網址時 warn。
- S-703：`apps/player/src/app/DiscFace.tsx:44`。`onPointerCancel: skip.onPointerCancel` 蓋咗 `pressable` 新加嘅 `onPointerCancel`。而家冇影響（碟面嘅 `pressable` 從來唔停用，`blockedPresses` 唔會有佢），但將來加停用就會漏咗 B-088 ⑤ 嘅清除；可以兩個都叫（同 `onPointerDown` 一樣）。
- S-704：`apps/player/vite.config.ts:60`。`VITE_FONT_URL` 帶 userinfo 或者反斜線而被拒時，warning 仍然係「is not an https URL」，字眼會令人誤會；可以改做「is not a usable https URL」之類。
- S-705：`.proj-docs/backlog.md` 今批各項嘅狀態（✅／剩低部分，例如 B-056 ①③④⑥、B-064 ④⑤、B-075 ②⑥⑦、B-085 ②、B-088 ①③④⑥⑦、B-092 ②③⑦⑧、B-099 ③④、B-110 ②）未更新；由 main agent 收尾時改。

## ✅ 做得好嘅地方

- cache 收窄做得穩陣：origin 經 `URL` 解析，再整段 escape，唔會中後綴主機；冇設定就乾脆唔加規則。
- 字體標記唔見咗會令 build 失敗，唔會靜靜冇咗遠端字體。
- icon 細咗 64%，睇落冇分別，又有 128 KiB 上限測試防止再大返。

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
task: review player backlog batch (23736bb..8fe7ac9, merge 26f01b8)
status: pass
score: 100
hard_gates:
  lint: pass
  typecheck: pass
  tests: pass (vitest related, 361 files / 4660 tests)
  coverage: pass (every new branch has a test: catalogCaching null/invalid, fontSource userinfo/backslash/throw, readCached, settleWith fallback, pressable detail/pointercancel, clearPosition, TargetPort reset, markStandalone both ways)
  no_critical: pass
  security_scan: n/a (no new dependency)
  build_player: pass (catalog URL set / unset / relative; sw.js routes inspected)
findings: C=0 W=0 S=4 (S-702..S-705)
next_action: proceed_to_qa
context: T2 player batch; QA chains player-pwa, player-startup, player-fonts, player-catalog, player-playback, player-favourites, player-dial, player-holding, player-home, player-core, player-foundation, player-booklet, player-mv. Player version stays 0.1.0 per project practice. iPhone checks worth doing in QA: standalone height unchanged, offline covers/lyrics with the real VITE_CATALOG_URL. Not pushed.
report: .proj-docs/reviews/2026-12-09_10-59_review_player-backlog-batch.md
```
