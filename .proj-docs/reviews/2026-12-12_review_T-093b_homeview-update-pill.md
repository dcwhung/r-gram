# Review — 2026-12-12 — T-093b HomeView 更新掣上移（設計稿）

- 審閱者：Code Reviewer（subagent）
- 目標：`origin/feature/T-093b-homeview-mockup` commit `ec30503`（對 `origin/develop`）：`_mockups_/home-view/src/template.html`、`_mockups_/home-view/index.html`
- Tier：T0（只改設計稿，冇 app / build / test 讀嘅檔）
- 依據：用戶決定 2026-12-12（T-093b review S-958 ②，implementation plan T-093b 行）
- 總評：照用戶決定落實，數值有名、build 一致、感應範圍實測唔再疊細唱片機。冇 🔴 / 🟡。

## Hard Gates

all pass / n/a：lint、type、unit、coverage 唔適用（設計稿 HTML，唔入 build、唔入 ESLint）；`python3 src/build.py` 輸出同 commit 入面嘅 `index.html` 一樣（重 build 之後 `git status` 乾淨）。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | Playwright 實測 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | 新常數 `HV_UPDATE_PILL_RIGHT`，位移重用 `HV_INFO_DY` |
| 測試覆蓋 | 15 | 15 | n/a（設計稿） |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**

## 實測（Playwright，Chromium `/opt/pw-browsers/chromium`，四個 `updateDemo*` 格，設計單位）

| 項目 | 數值 |
|------|------|
| 掣框（膠囊） | x 883.6–1016、y 8–66（中線 37） |
| 感應範圍 `data-hit="update"` | x 883.6–1080、y −24–98（畫面內 0–98，高 98 ≥ 44 CSS px = 87.4） |
| 細唱片機頂 | y 150（`HV_MINI` 250 − 100）→ 同感應範圍隔 52（改之前重疊 20） |
| 右上螺絲 | (1040, 40) r 11 → 掣框右端半圓同螺絲邊相距 13.1 |
| `elementFromPoint` | (950, 97) = update；(950, 99) 唔係；(900, 155) 唔係 update；歌單開住（demo C）冇 hit、`pointer-events="none"` |
| Console error | 冇 |

## 改動範圍

淨係：lede 加一段 2026-12-12 決定、新常數 `HV_UPDATE_PILL_RIGHT = 1016`（附註解）、`UPDATE_PILL.right` 改用常數、`updateButton()` 外層 `<g>` 加 `translate(0 ${HV_INFO_DY})`。冇其他改動；`HV_PLAIN`／歌書直身一欄維持（用戶接受例外 ①）。

## 🟢 / Observation

- S-959 `template.html` `updateButton()`：感應範圍照手機做法伸到畫面右邊（x 1080），所以蓋住右上螺絲（螺絲唔係控件，冇功能影響；改之前 y 48–170 都包到螺絲底 3 單位）；掣框離螺絲 13、離畫面頂 8，喺 `SCREW_ZONE` 120 入面，`screwGap()` 冇計版本掣。屬用戶決定（同版本號同高）嘅結果，記低畀 app 淨空測試寫明例外。
- S-960 lede 新段用口語（嘅、唔、同、喺），唔係書面語；`.claude/CLAUDE.md` 書面語規則管介面文字（i18n），設計稿說明文字同頁內其他 lede 一致，唔 block。
- S-961 app 跟進：`apps/player` 嘅 `updateBox`（player-pwa）要跟：square 版面右邊 1016、y 跟 `HV_INFO_DY` 上移；現有 `updateBox.test`「唔疊細唱片機」只驗手機，square 要加（同埋螺絲例外，見 S-959）。

## 做得好嘅地方

- 位移重用 `HV_INFO_DY`，版本號同掣唔會分開走位。
- 新常數註解寫明計法（1040 − 11 − 13 = 1016）。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093b HomeView update pill mockup (ec30503)
  status: pass
  score: 100
  hard_gates: { lint: n/a, type: n/a, tests: n/a, coverage: n/a, no_critical: pass, security: n/a, build_equal: pass }
  findings:
    critical: []
    warning: []
    suggestion: [S-959, S-960, S-961]
  next_action: proceed_to_qa_or_merge
  context: "T0 light review（設計稿）。index.html = build.py 輸出；掣框 x 883.6–1016 y 8–66，感應範圍 y 0–98，同細唱片機（頂 150）隔 52，掣框離螺絲 13。S-961：app updateBox square 版面要跟（右 1016、上移 72）同加測試。QA skip（設計稿）。"
```
