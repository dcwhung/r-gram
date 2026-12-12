# QA — T-093b HomeView 版面表（square）— 2026-12-12 — S1

- Tier: T2 | Commit: 7fb14b5（branch `feature/t-093b-square-layout`，已 merge `origin/develop`；base `git merge-base HEAD origin/develop` = dca09e7）| Verdict: ✅ pass
- Ledger: SKIP 26 / REVERIFY 6（`player-foundation`、`player-pwa`、`player-core`、`player-booklet`、`player-home`、`player-startup`；後三條淨改測試檔）/ UNCOVERED 2（`stage/layouts/square{,.test}.ts` → 按 CLAUDE.md 入 `player-foundation`）/ IGNORED 2
- Plans：6 份各加一行 T-093b（沿用，冇重寫）；6 條鏈凍結 @7fb14b5

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | ✅ | — |
| `npm run typecheck` | ✅ | — |
| `npx vitest run --project @r-gram/player --coverage` | 350 files / 4458 passed、6 skipped、2 todo（T-093d／e／f 未做嘅檢查，明文） | 132 s |
| 改動源檔覆蓋率（`square`、`index`、`types`、`geometry`、`useStageFit`、`armFrame`、`updateBox`） | lines 100%（`geometry.ts` branch 89.28，未覆蓋分支喺舊函數 109／187／258，唔係今次改動） | — |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`（HEAD、`origin/develop` dca09e7 worktree） | ✅ 兩邊 | — |

## 零改變（真 build HEAD 對 develop，Chromium `/opt/pw-browsers/chromium`，dpr 2，`reduce`，stub catalog，每邊 3 次）

- 主頁：393×852、544×544（觸控、滑鼠）、426×612、876×612、612×876：每款 dev／head 有 byte-identical 一對（兩邊自己亦有相同一對）；544×544 照出手機版（square 未接入 App）
- 「請打直」852×393（觸控）：byte-identical；0 page error
- 有新版本嘅版本掣（真 SW：v1 裝好 → 換 `sw.js` v2 → `registration.update()` → waiting）：393×852、544×544、426×612、876×612、612×876 byte-identical；膠囊、感應範圍位置兩邊一樣
- `updateHitBox`：phone、duoPane、duoOpenPortrait、duoLid、split* 全部版面（兩個字闊）同 develop 數值一樣（頂 48、高 122）；只有 `square` 切頂（y 0、高 98）

## 對設計稿抽查（`_mockups_/home-view/src/template.html` @`ec30503`）

- `HV_DISC` 575／640／350、`HV_PLATTER_R` 358、`HV_ARM`（980／330／55、park 131.5、play 99.2、turn 39.2、0.6、左右反轉）、`HV_ORBIT_R` 500、`HV_KNOB` 140／950、`HV_SCALE_ARC` 245→380、`HV_COLUMN_X` 100、`HV_BUTTON_Y` 460／580／700、`HV_SCREW_INSET` 40、`HV_INFO_DY` −72、`HV_UPDATE_PILL_RIGHT` 1016、`HV_SONG_RIGHT` 900、`HV_MINI` 900／250／100、`HV_PRELOAD`、`HV_ARC`、`HV_PLAIN`、`HV_PLAIN_HUB_GAP` 12、`HV_PANEL`、`HV_PANEL_BAR_GAP` 22：全部一致
- `FAR_TYPE` = `HV_TYPE`「建議」一欄（18 項，曲詞編監兩項留 T-093e）；`applyType()` 公式：歌名 pitch 48／lift 28、`NOTE.y` 309（= 246 + round(40 × 50/32)）、弧線 step／行數同公式一致
- 設計稿 hit 喺 `translate(0 -72)` 之後係 y −24 → 98，畫面切到 0–98 = `updateHitBox` square 結果

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- 設計稿 `applyType()` 亦改 `LONG`（長句卡字級 26、行距 36）；App 版面表冇對應欄，`square` 冇帶 —— 屬歌書（T-093e）範圍，記低畀嗰步核對
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/t093b-qa/`（冇入 repo）

## 建議補測
- none（改動源檔 lines 100%；square 版面有 `square.test.ts` 同淨空測試）

```handoff-receipt
agent: quality-assurance
task: T-093b
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_T-093b_square-layout.md
tickets: none
context: 6 chains re-frozen @7fb14b5 (square.ts joins player-foundation); 4458 player tests green (6 skip/2 todo by design); real builds byte-identical vs develop incl. update-button state
```
