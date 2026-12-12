# Code Review — T-167c 機蓋歌資訊卡（Duo 打開・直）

- 日期：2026-12-12｜審閱者：Code Reviewer（獨立）｜Tier：T2（feature，播放端 UI）
- 目標：`feature/t-167c-lid-now-card` @ `fec8702`；base `61f0d58`（`git merge-base HEAD origin/develop`）
- Commit：`9430f1b` test → `7d1c0cf` feat → develop merge（25 檔，+1197 / −58，全部喺 `apps/player`）
- 設計來源：`_mockups_/iphone-duo/src/template.html` 打開・直 `nowCard()`、`NOW_CARD`、`cardOut` / `cardIn` / `veilIn`、`setWheel()`、閂歌書 `cardFresh`
- 總評：實作同設計稿數字、過場、狀態切換一致；手機、打開・橫、橫向提示頁零改變有測試證明。冇三層收斂嘅 🔴 / 🟡，只有 🟢 backlog。

## Hard Gates

all pass — `npm run lint` 0、`npm run typecheck` 0、`vitest related`（diff 相關，105 檔 / 1378 個測試）全綠；新檔覆蓋率 lines 100%（`NowCard` branch 72.7%、`NowCardCover` 87.5%）；冇新增依賴。

## TDD

`9430f1b` 只有測試（8 檔）。喺該 commit 跑：21 個 fail + 4 個 import 唔到（`nowCardView`、`nowCardFit`、`NowCardCover`、`nowCard.css` 未存在）、`statusLine is not a function`、token 未定義、`OpenPortraitCard` 搵唔到 `now-card` — 紅嘅原因全部係「未實作」，唔係寫錯測試。否定式守衛（手機冇卡、歌單／拎碟／歌書冇卡）喺紅階段已經綠，屬預期。`7d1c0cf` 之後全綠。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 模式／階段狀態機覆蓋開 app、開收字母盤、閂歌書、拎碟返嚟、歌單 |
| 安全性 | 20 | 20 | 純前端顯示；封面 `crossOrigin` 同失敗記錄跟 D202 |
| 可維護性 | 20 | 20 | 抽出 `BrandSquare`、`useCoverArt`、`statusLine` 共用；有少量重複（S-931、S-932） |
| 測試覆蓋 | 15 | 15 | 純函數 + 場景 + CSS node test + token 同步 |
| 性能 | 10 | 10 | `nowCardFit` 有 `useMemo`；冇 timer，階段由 render 衍生 |
| 代碼風格 | 10 | 10 | lint / Prettier 過；長度限制過 |
| **總分** | **100** | **100** | 🟢 唔扣分 |

**結果：✅ pass**

## 檢查重點逐項

- **手機零改變**：`useNowCard` 只喺 layout 有 `nowCard`（`DuoOpenPortraitLayout`）先出卡；`InfoBlock` 冇 `card` 時 DOM 同之前一樣（Fragment 唔出元素；`songHidden && undefined !== 'out'` 等同原本）。`HomeSceneMarkup.test.tsx` 快照冇改、照過；`OpenPortraitCard.test` 有「should not show a card on the phone」。
- **打開・橫**：`SPLIT_*` 冇 `nowCard` → 模式恆為 `off`，`TopInfo`（`SplitControls`、`SplitBooklet`、`SplitListCover`）冇傳 `card`。
- **橫向提示頁**：`RotateCover` / `RotateInfo` 淨係換成 import 共用零件，邏輯一字不改；rotate-notice 測試冇改照過。
- **版面數字**：位置、大細全部讀 `DUO_OPEN_PORTRAIT.nowCard`（同設計稿 `NOW_CARD` 逐項對過：x 74、right 1006、centreY 480、cover 280 / 6、gap 44、blockUp 52、songGap 86、66→44 step 2、eq 10/16/44/18、heart 46/80、meta 54/28/1、bar 40/5/0.07、落影 −8 18 0.28）。`eqPitch * 3` 用 `info.bars.levels.length`（= 3）。縮字 + `breakAt(…, room − 44)` + 「…」同設計稿一樣。
- **過場**：`cardOut` 0.3 s ease、`cardIn` 0.4 s `cubic-bezier(.2,.8,.3,1)` 延 0.06 s、碟名 `veilIn` 0.3 s，落差 24 — 同設計稿 `@keyframes` 一致；時長入 `config/motion.ts` + `tokens.css`，有同步測試。減少動態效果：animation 只喺 `no-preference`，`.now-card--out` 喺 media 外直接 `opacity: 0` → 即時。
- **a11y**：淡出緊嘅卡 `aria-hidden` + `pointer-events: none`，心形 `hidden` → `tabIndex -1`；卡唔係 live region；截咗「…」嘅歌名有 `aria-label` 讀全名；封面 `aria-hidden`。
- **i18n**：冇寫死介面文字；狀態行經 `statusLine` → `t('rotate.statusLine')`。
- **Magic number**：CSS `24px`、`#000`、`cubic-bezier` 同 codebase 現有寫法一致（`booklet.css`、`arcList.css`、`Disc.tsx` 等）。
- **Version bump**：入 `develop` 嘅 PR，唔使升播放端版本；冇改 Worker。

## 🟢 Suggestion / Observation（入 backlog，唔 block）

- **S-931** `components/info-block/NowCardCover.tsx` `CoverImage` 同 `components/disc/DiscCover.tsx` `CoverImage` 幾乎一樣（`useCoverFailed` + `<image crossOrigin>` + `markCoverFailed`），只差位置；可以抽一個收 box 嘅共用 SVG 封面圖。
- **S-932** `NowCardCover.tsx` 嘅 `square()` 同 `BrandSquare.tsx` 嘅 `boxAttributes()` 做同一個 `SquareBox → x/y/width/height` 轉換；由 `BrandSquare` export 一個用。
- **S-933** `BrandSquare`、`useCoverArt` 依家由 `info-block` 用，但仲放喺 `rotate-notice/`（跨元件 folder import）；之後可以搬去中立位置（例如 `components/cover-art/`），同時更新 CLAUDE.md QA 鏈表。
- **S-934** `DUO_OPEN_PORTRAIT.nowCard.cover.art`（0.72）同 `cover.shadow.blur`（26，實際用 `SHADOW_LARGE_BLUR`）冇人讀；等冇封面設計拍板後，用得著就接上，否則刪走或者加測試鎖 `shadow.blur === SHADOW_LARGE_BLUR`。
- **S-935** 設計稿 `card-in [data-swap="info"]` 包埋 `versionMark`（版本號跟碟名一齊 `veilIn`）；實作嘅版本號喺 `CardAlbum` 外面，唔會淡入。視覺差好細，跟設計稿要搬入 `CardAlbum`。
- **S-936** `cubic-bezier(0.2, 0.8, 0.3, 1)` 依家有 3 份（`booklet.css`、`arcList.css`、`nowCard.css`）；可以加一個 easing token。
- Observation：開發者已列嘅設計開放點（冇封面／封面失敗用提示頁圓標款、單曲碟進度線綠色 D180、拎碟／歌單之後用 chromeFade、開字母盤冇閃左上歌名、播完／失敗狀態文字）等用戶決定，今次唔評。

## ✅ 做得好嘅地方

- 階段狀態機（`lidCardMode` / `nextCardPhase`）係純函數，hook 用「由上一次 render 衍生」做法，冇 timer、冇 effect。
- 共用零件抽得乾淨：橫向提示頁 HTML 冇變，卡同提示頁用同一套揀圖、失敗、狀態行邏輯。
- 測試直接對設計稿數字（封面 (74, 340) 280、過場 class、token 同步、減少動態效果）。

## 修訂代碼

冇 🔴 / 🟡，唔使。

```
HANDOFF_RECEIPT
from: code-reviewer
to: main-agent
task: T-167c
branch: feature/t-167c-lid-now-card
commit: fec8702
status: pass
score: 100
hard_gates:
  lint: pass
  type_check: pass
  tests: pass (vitest related, 105 files / 1378 tests)
  coverage: pass (new files lines 100%)
  no_critical: pass
  security_scan: n/a (no new dependencies)
findings:
  critical: []
  warning: []
  suggestion: [S-931, S-932, S-933, S-934, S-935, S-936]
next_action: proceed_to_qa
qa_chains: player-home, player-pwa, player-favourites, player-core
context: "TDD order verified (9430f1b red for missing modules / behaviour, 7d1c0cf green). Phone snapshot, open landscape and rotate-notice unchanged. Suggestions go to backlog; design open points (no-cover art etc.) are with the user and not blocking."
```
