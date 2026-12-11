# Code Review — T-090 Duo 設計稿確認（打開・橫弧線歌單蓋埋左屏）

- 日期：2026-12-11
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/T-090-duo-mockup` commit `ae52b90`（base `origin/develop` `facc123`）
- 範圍：`_mockups_/iphone-duo/src/template.html`、生成嘅 `_mockups_/iphone-duo/index.html`
- 依據：用戶 2026-12-11 決定（主 session 轉達）：Duo 稿確認做 Design Source；打開・橫弧線歌單開住時左屏跟手機（暗層、感應層蓋埋左屏，㩒任何位 = 先收歌單，行 D216）
- Tier：設計稿（唔入 app build，唔經 lint / typecheck）
- 總評：互動部分做得啱（落點、收起過場、減少動態效果、其他姿勢都冇受影響），但畫面有兩處新嘅視覺缺陷，喺 Design Source 入面應該先修。

## Hard Gates

| Gate | 結果 | 備註 |
| --- | --- | --- |
| Lint | n/a | `_mockups_/**` 喺 `eslint.config.js` 同 `.prettierignore` 排除 |
| Type check | n/a | 設計稿唔入 tsconfig |
| Tests | pass | 冇 unit test；改用 Playwright 驗：載入同三個姿勢切換冇 pageerror |
| Coverage | n/a | — |
| No Critical | pass | 0 個 🔴 |
| Security scan | n/a | 冇新依賴 |
| Build 重現 | pass | `python3 src/build.py && git diff --exit-code index.html` → 冇 diff |

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 15 | 25 | W-115、W-116 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-778、S-779 只記錄 |
| 測試覆蓋 | 15 | 15 | 設計稿；用 Playwright 驗互動 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **90** | **100** | |

**結果：⚠️ warn**（分數夠 90，但有兩個三層收斂嘅 🟡 視覺缺陷，Design Source 確認之前要修）

## 我自己驗過嘅嘢（Playwright，Chromium 1600×1400）

- 打開・橫 → 㩒碟面開弧線歌單 → 左屏 20 個取樣點（x 5%–49%，y 10%–70%）`elementFromPoint` 全部係 `closelist`。
- 㩒左屏旋鈕位置：落點 `closelist`，即刻有 `.list-closing`，收完 `closelist` 消失，冇開字母盤。
- 減少動態效果：㩒左屏即時收（50 ms 內 `closelist` 消失）。
- 闔上・直、打開・直切換冇 error；`dimLayer` 嘅 `LIST_DIM_OPACITY`（0.8）同原本 `.8` 數值一樣，其他姿勢畫面冇變。
- 介面文字：今次冇加新介面文字（冇新 `aria-label` / 畫面字）；檔頭同 lede 係設計稿說明，唔屬介面文字。
- Magic number：新暗層透明度已抽 `LIST_DIM_OPACITY`；冇新嘅寫死數值。

## 🟡 Warning

### W-115 打開・橫：伸過摺位嗰截轉盤被壓暗兩次（0.96），喺摺位見到明暗接縫

- 位置：`template.html` `dimLayer`（約 2171–2176 行，`spill`）+ `splitMarkup` 嘅 `listCover`（約 2884 行）
- L1：用戶決定「左屏一齊壓暗，同 dimLayer 一樣（opacity 0.8）」；同一個函數嘅註解已經寫明「歌書時左屏有自己嘅暗層，唔使再蓋伸過去嗰截轉盤」，弧線歌單而家左屏都有自己嘅暗層，但冇跟呢條規則。
- L2：截圖取樣（開歌單前 → 開歌單後）：左屏入面轉盤邊 (400,460) 136 → 5，即係 0.2 × 0.2 ≈ 0.04 嘅透光（兩層 0.8）；右屏對稱點 (766,200) 100 → 20，即係 0.2（一層）。
- L3：轉盤喺摺位兩邊光暗唔同，摺位變成一條接縫；左屏嘅轉盤比右屏暗好多。
- 方案 A（推薦）：`dimLayer` 嘅 `spill` 喺 `st.list` 時都唔畫（`st.booklet || st.list`），交俾左屏 `listCover` 壓暗。改動最少，同歌書一致。Trade-off：`spill` 圓形之後可能只剩 MV 以外冇用途，可以順手確認係咪要保留。
- 方案 B：`splitListCover` 嘅暗層用 evenodd 挖走轉盤伸入左屏嗰個圓。Trade-off：要喺左屏座標重算轉盤圓心同半徑，複雜而且易錯。

### W-116 打開・橫：未播歌時，白色「揀中嗰首」同壓暗咗嘅歌單欄第一行重疊

- 位置：`splitListCover`（約 2207–2212 行）畫 `info(st)`；`splitMarkup` `layer === 'all'` 嘅 `trackPanel(plain)`
- L1：用戶決定「碟名歌名照手機用白字畫喺暗層上面」；手機稿開弧線歌單時歌單欄會收埋（`showsColumn` 有 `!st.list`、D127），所以手機冇呢個碰撞。Duo 左屏歌單欄一直顯示（`COLUMN_ALWAYS`），未播歌時欄頂移到歌名位置。
- L2：未播歌 → 開弧線歌單，白字「01 下一位參賽者」（y ≈ 133）壓喺壓暗咗嘅欄第 1 行「01 下一位參賽者」（y ≈ 141）上面，兩行字交疊。facc123 同一步驟冇白字，冇重疊；播緊歌時欄已經向下移，冇重疊。
- L3：Design Source 入面嘅文字重疊，實作會照抄。
- 方案 A（推薦）：歌單開住時，左屏歌單欄跟「有歌名」嘅位置排（預留歌名嗰格），白字落喺空位。Trade-off：開歌單時欄會向下移，不過喺暗層淡入下面，同用戶「碟名歌名照手機」嘅決定一致。
- 方案 B：未播歌時，`splitListCover` 只畫碟名（`info` 嘅 album 部分），唔畫揀中嗰首。Trade-off：同手機唔一致（手機一定有左上揀中嗰行），要用戶再確認。

## 🟢 Suggestion

- S-778 `template.html` 2164：`LIST_DIM_OPACITY` 註解寫「弧線歌單、歌書」都用，但名叫 LIST；可改 `DIM_LAYER_OPACITY`。
- S-779 `template.html` 2203–2212：`splitListCover` 插咗喺 `listMotion` 嘅 JSDoc（「手機稿第 28 版：打開…各有自己嘅 class」）同 `listMotion` 中間，令嗰段註解錯配咗；搬 `splitListCover` 去 `listMotion` 後面。

## ✅ 做得好嘅地方

- 感應層用一塊全屏 `rect`，配 `pointer-events="none"` 嘅白字，㩒左屏任何位都穩定落 `closelist`，唔會漏到底下嘅掣。
- 用返 `list-open` / `list-closing` 同 `listMotion`，收起過場同減少動態效果直接跟現有規則，冇新動畫時長。
- 只喺 `splitControls` 新加 `layer === 'list'` 分支，其他姿勢零影響。

## 修訂代碼（W-115 方案 A）

```js
// dimLayer：左屏有自己嘅暗層（歌書、弧線歌單）時，唔再蓋伸過去嗰截轉盤（W-115）
const spill = st.booklet || st.list ? '' : `<circle cx="${DISC.x}" cy="${DISC.y}" r="${PLATTER.r}"/>`;
```

（W-116 方案 A 要睇 `trackPanel` 嘅欄位置計法，交由 developer 按設計決定。）

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
task: T-090 Duo 設計稿確認（ae52b90）
status: warn
score: 90
hard_gates: lint=n/a, typecheck=n/a, tests=pass(Playwright 互動驗證), coverage=n/a, no_critical=pass, security=n/a, build_repro=pass
findings: W-115, W-116 (warning); S-778, S-779 (suggestion)
next_action: invoke developer 修 W-115、W-116（每項一個 commit：fix: W-115 | …），之後 re-review 只驗呢兩項
report: .proj-docs/reviews/2026-12-11_review_T-090_duo-confirm.md
context: 互動（closelist 落點、D216 收起、減少動態效果）已驗通過；兩個都係畫面缺陷
```

## Re-review（2026-12-11，`4399d1e..1341177`）

範圍：只驗 W-115、W-116 嘅修正，連 S-778、S-779 一齊睇；冇重新 review 成條 branch。

| 項目 | 結果 | 證據 |
| --- | --- | --- |
| Build 重現 | pass | `python3 src/build.py && git diff --exit-code index.html` 冇 diff |
| W-115 壓暗兩次 | ✅ 已修 | `spill` 改成 `st.booklet \|\| st.list ? '' : circle`。同一點重新取樣：左屏轉盤邊 (400,460) 136 → 27（透光 0.2，一層）；右屏 (766,200) 100 → 20，兩邊一致，摺位冇接縫 |
| W-116 白字重疊 | ✅ 已修 | `plain.listShown = st.list`，`panelMetrics` 用 `topSong`（440）。未播歌時開弧線歌單：白字「01 下一位參賽者」喺年份下面，歌單欄由 440 開始，冇重疊。`listShown` 只喺 `part === 'controls'` 設定，`topSong` 只係打開・橫 `TRACKLIST` 有，其他姿勢唔受影響 |
| S-778 | ✅ | 改名 `DIM_LAYER_OPACITY`，數值仍然係 0.8 |
| S-779 | ✅ | JSDoc 返咗 `listMotion` 上面 |
| 落點 / 過場 | pass | 左屏 16 個取樣點全部係 `closelist`；㩒左屏有 `.list-closing`，240 ms（`listCloseMs`）後收；三個姿勢冇 pageerror |

Observation（唔 block，唔扣分）：
- 歌單欄由 440 返去 300 係即時跳，冇過場，喺收起過場完咗嗰一刻發生（Playwright 量到左屏第 2 行 y 970 → 915 px）。開歌單時亦係即時跳，但嗰陣暗層由 0 開始淡入，所以會見到欄向下跳。呢個係 W-116 方案 A 本身嘅 trade-off。如果用戶介意，可以喺之後實作 Duo 時加過場，或者請用戶再決定。
- 修正規範要求每個 review item 一個 commit，今次 4 項合埋喺 `1341177` 一個 commit。改動本身冇問題，只係記錄低流程上嘅偏差。

結果：✅ pass（W-115、W-116 已修；冇新嘅 🔴 / 🟡）

```
HANDOFF_RECEIPT
agent: code-reviewer
task: T-090 Duo 設計稿確認 re-review（4399d1e..1341177）
status: pass
score: 100
hard_gates: lint=n/a, typecheck=n/a, tests=pass(Playwright 互動驗證), coverage=n/a, no_critical=pass, security=n/a, build_repro=pass
findings: W-115 fixed, W-116 fixed, S-778 fixed, S-779 fixed; observations: 歌單欄開收時即時跳位（W-116 trade-off）、4 項合一個 commit
next_action: proceed（按 sw-post-review-handoff 交 QA / 開 PR → develop）
report: .proj-docs/reviews/2026-12-11_review_T-090_duo-confirm.md
context: 設計稿改動；互動同畫面已用 Playwright 驗
```
