# Code Review — B-148 Duo 打開・橫 Preload 載入失敗（W-121 方案 B）＋ B-149 註解

- 日期：2026-12-11　審閱者：code-reviewer（subagent）
- 目標：`feature/T-090-duo-mockup` @ ff992f3；範圍 d45aad5（origin/develop merge 位）..ff992f3：d1b91dc、cf9f4ad、ff992f3（三個 `docs:`）
- 改動：只有 `_mockups_/iphone-duo/src/template.html` 同生成嘅 `index.html`（各 +49 / −9）
- Tier：T1（設計稿；Design Source，CR-030）　QA 鏈：n/a（設計稿唔入 app bundle）
- 依據：用戶 2026-12-11 揀 W-121 方案 B（B-148），之後再要求成組縮細、分行、logo 組縮細；B-149 = S-800 淨改註解
- 總評：數值同用戶最終定嘅一致，打開・橫淨空條件（`phone.test` 第 234–241 行）全部成立，44pt 夠；闔上・直／打開・直沿用手機相對位置冇疊；文字同 `zh-Hant.ts` 一致；build 可重現，三個姿勢全部畫面 0 error。冇 🔴 / 🟡

## Hard Gates

all pass／n/a —— build 重現：`python3 src/build.py && git diff --exit-code index.html` exit 0；lint / type / unit：n/a（`_mockups_` 喺 `eslint.config.js` ignores 同 `.prettierignore` 入面，冇 app code、冇測試）；冇新依賴；冇版本要升（淨設計稿）

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 淨空、44pt、文字逐項量過 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-827 |
| 測試覆蓋 | 15 | 15 | 設計稿冇測試框架；用 Playwright 量 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## 量度（Playwright，預裝 Chromium，viewport 1100 × 1900，量之前 scrollIntoView，getBBox，設計單位）

| 姿勢 | logo | tagline | 訊息 | 重試感應 | 重試框 | App 名 | 淨空 `retry.y + hit/2 < name.y − size` |
|------|------|---------|------|----------|--------|--------|------|
| 打開・橫（1080 × 755） | 123.8–386.3（闊 320） | 418.3–450.4 | 503.5–529.4 | 560–616 | 560–616 | 640.6–680.1 | 616 < 635 ✓ |
| 闔上・直（1080 × 1552） | 446.3–905.7 | 938.3–968.8 | 1196.6–1232.1 | 1250–1374 | 1274–1350 | 1406.1–1444.1 | 1374 < 1432 ✓ |
| 打開・直（1080 × 1546） | 443.3–902.7 | 936.0–966.0 | 1189.5–1224.8 | 1244–1368 | 1268–1344 | 1399.8–1438.6 | 1368 < 1426 ✓ |

- 打開・橫間距：tagline → 訊息 53（連飄動 ±11 最少 42）；訊息 → 感應範圍 30.6；感應範圍 → App 名字頂 24.6。冇重疊，三段由上而下收窄，合理
- logo 頂 123.75 = 舊版 280 − 380 × 0.8203 / 2 = 124.1，同註解「頂照舊喺 124」一致；縮放 0.733：字 30 → 22、掣 240 × 76 → 176 × 56、stroke 3 → 2、spacing 3 / 6 → 2 / 4，同手機比例一致；訊息同掣心距 66 = 90 × 0.733
- 44pt：打開・橫 `getScreenCTM` 每單位 0.8106 px（= 876 / 1080），hit 56 → 45.4 px ≥ 44 ✓（`phone.test` 公式 44 × 1080 / 876 = 54.2 ≤ 56）；闔上・直 124 × 0.394 = 48.9 px、打開・直 124 × 0.567 = 70.3 px ✓
- `message.y < retry.y − hit/2`：522 < 560、1222 < 1250、1216 < 1244 ✓
- 闔上・直／打開・直：`PHONE_FAILURE` 同 `phone.ts` `preload.failure`（訊息 1590 = 進度線 1640 − 50、掣 1680 = + 40、size 30、6 / 240 / 76 / 3 / 124、spacing 3）逐項一致，亦同 `duoPane.ts` `preloadFrom()` 嘅相對算法一致
- 畫法同 `LoadFailure.tsx` + `preload.css` 一致：訊息 text-anchor middle、基線；掣字 `dominant-baseline: central`；`hitW = width + hit − height`
- 文字：「未能載入唱片資料」「重試」= `zh-Hant.ts` 第 18、19 行 `preload.failed` / `preload.retry`，書面語，經 `T` 表
- 其他畫面：三個姿勢逐格揀晒全部選項（包括 Preload 同新格），pageerror / console error = 0
- B-149：第 506、516 行只改註解（61 + 246 = 307 ✓；29.6 ÷ 0.4863 = 60.9 ✓），數值冇郁
- 死碼：`PRELOAD_FAILED_VIEW`、`preloadFailure`（打開・橫用 `PRELOAD.failure`，直身用 `PHONE_FAILURE`）、`failed` 參數全部有用；冇殘留舊數。magic number：數字都喺具名表（`SPLIT_STAGE.PRELOAD.failure`、`PHONE_FAILURE`），每個有註解來源

## 🟢 Suggestion / Observation

- S-826 `template.html` `SPLIT_STAGE.PRELOAD.failure.retry`（第 556 行）：hit 56 = height 56、width 176 → 感應範圍同外框完全重疊（量到兩個 rect 都係 452–628 × 560–616）。設計稿冇問題，但 T-091f 抄入 `duoSplit.ts` 之後，`preload.css` 第 111 行嘅 `:focus-visible` 虛線圈（paper 色）會畫正喺 paper 色外框上面，鍵盤 focus 睇唔出。可以 hit 改 64（感應 556–620，仍然 < 635、> 522），或者接入時另定 focus 樣式；連埋 44pt 只多 1.4 px 嘅餘裕，建議 T-091f 接入前請用戶揀
- S-827 `template.html` 第 2452 行：重試感應範圍嘅示意用新嘅粉紅 `#e0457b` 虛線（8 6、2），而「顯示感應範圍」其他地方用藍 `#0a84ff` 半透明填色（10 7、2.5，第 2553 行）；兩套示意樣式、顏色寫死。可以抽一個 hit 示意樣式常數共用
- S-828 `apps/player/src/stage/layouts/duoSplit.ts` `SPLIT_PRELOAD`（origin/develop）：仍然係 logoY 280 / logoWidth 380，failure 跟 `preloadFrom()` 由手機搬（會疊 App 名）。方案 B 後半（抄入表：logoW 320、logoY 255、message 540/522/22/2、retry 540/588/22/4/176/56/2/56，加 W-121 嘅淨空測試）要喺 T-091f 接入 Preload 之前做；B-148 條目可更新最終數值

## ✅ 做得好嘅地方

- 註解寫齊推導（縮放倍數、各段間距、44pt 換算），數字可以逐個追返
- 直身版面唔改，用 `PHONE_FAILURE` 表達「同手機一樣嘅相對位置」，冇抄死數
- 加咗獨立預覽格，同正常 Preload 對照方便

## Handoff receipt

```handoff-receipt
protocol: 1
status: pass
score: 100/100
stage: T1
ledger: n/a
hard_gates:
  lint: n/a
  type_check: n/a
  tests: n/a
  coverage: n/a
next_action: merge_develop
next_agent: null
branch: "feature/T-090-duo-mockup"
context: "B-148（W-121 方案 B）Duo 打開・橫 Preload 載入失敗 + B-149 註解：build 可重現；三個姿勢 getBBox 量過冇重疊，打開・橫 616 < 635、hit 56 ≈ 45.4 px ≥ 44pt；文字同 zh-Hant preload.failed / retry 一致；全部畫面 0 error。S-826（hit = 外框，接入後 focus 圈睇唔出）、S-827、S-828（duoSplit.ts 要喺 T-091f 前抄入新數同加淨空測試）入 backlog"
```

## Re-review（B-159）

- 日期：2026-12-11　範圍：`git diff c38608b 0c877ae -- _mockups_`（中間 10b123f merge develop）；0c877ae 只改 `SPLIT_STAGE.PRELOAD.failure.retry.hit` 56 → 64 同註解，`index.html` 由 build 生成；backlog 刪 B-159（= S-826），合理
- Build 重現：`python3 src/build.py && git diff --exit-code index.html` exit 0
- 打開・橫（Playwright getBBox）：感應範圍 448–632 × 556–620，外框 452–628 × 560–616 → 左右上下各大 4 ✓；`hitW = 176 + 64 − 56 = 184`
- 淨空：`retry.y + hit/2` = 620 < `name.y − name.size` = 635 ✓（App 名字頂 640.6）；`message.y` 522 < `retry.y − hit/2` 556 ✓（訊息字底 529.4，隔 26.6）
- 44pt：每單位 0.8106 px → 64 × 0.8106 ≈ 51.9 px ≥ 44 ✓（`phone.test` 公式 54.2 ≤ 64）
- 其他姿勢冇變：闔上・直感應 1250–1374、打開・直 1244–1368，同上一輪一樣；三個姿勢全部畫面 pageerror / console error = 0
- 註解：「感應範圍 64（≈ 52 px）」「556–620 < 635」同量度一致；「同重試掣隔約 30」指外框（560 − 529.4），仍然啱
- S-826 已解決；冇新 finding，冇開新號

```handoff-receipt
protocol: 1
status: pass
score: 100/100
stage: T1
ledger: n/a
hard_gates:
  lint: n/a
  type_check: n/a
  tests: n/a
  coverage: n/a
next_action: merge_develop
next_agent: null
branch: "feature/T-090-duo-mockup"
context: "Re-review B-159（S-826 方案 A）@0c877ae：hit 56 → 64；build 可重現；打開・橫感應 556–620 < 635、522 < 556、比外框四邊各大 4、64 × 0.811 ≈ 52 px ≥ 44pt；其他姿勢冇變、0 error；冇新 finding"
```
