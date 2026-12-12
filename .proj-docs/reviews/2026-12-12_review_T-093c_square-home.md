# Code Review — T-093c HomeView 主頁唱片機同控件

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`feature/t-093c-square-home`（HEAD ce60ae2），base `git merge-base HEAD origin/develop` = 833e76f
- Commit：a496c12 `test:` → ce60ae2 `fix:`（歌單欄行感應範圍由位置條起）
- Tier：T2（播放端版面表 + 共用元件細改）
- 總評：✅ pass — 冇 🔴／🟡；3 條 🟢

## Hard Gates

all pass — 改動檔 ESLint ✅、Prettier ✅；`apps/player` `tsc --noEmit` ✅；`vitest related`（5 個改動源檔）167 檔 2585 測試 ✅（`HomeSceneMarkup` 快照冇改）；`heldRowHitLeft` 同 `hitLeft` 兩條路徑（有／冇）都有直接測試；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分    | 滿分    | 備注                                                                                  |
| -------- | ------- | ------- | ------------------------------------------------------------------------------------- |
| 正確性   | 25      | 25      | `hitLeft` = 設計稿 `TRACKLIST.barX`（第 1416、2718 行）；右邊 `right + rowPad` 照舊   |
| 安全性   | 20      | 20      | 純畫面                                                                                |
| 可維護性 | 20      | 20      | 可選欄位 + `?? 0`，手機、Duo 零改動；`PANEL_BAR_X` 拎走重複                           |
| 測試覆蓋 | 15      | 15      | 17 個逐格測試，期望值由設計稿常數計；淨空規則加落每個 layout                          |
| 性能     | 10      | 10      | 冇影響                                                                                |
| 代碼風格 | 10      | 10      | 冇 magic number；長度合規                                                             |
| **總分** | **100** | **100** |                                                                                       |

**結果：✅ pass**

## 核對結果

- **TDD**：將 5 個源檔還原到 a496c12 再跑：6 個紅（`clearance` square、`geometry`、`HeldTrackList`、`square.test` ×2、`HomeSceneSquare` 歌單欄），全部係「透明範圍由 0 起」，即係要修嘅 bug；其餘 `HomeSceneSquare` 測試本身綠。T-093c 嘅工作本質係核對 T-093b 已畫好嘅格，鎖現有行為嘅 characterisation test 冇 red 屬合理（同 T-167g 嘅 022615e 一樣處理）。`fix:` commit 冇改測試檔。
- **對設計稿**：`hitLeft` 178 = `HV_PANEL.x − HV_PANEL_BAR_GAP`；細掣 x 100 + 感應半邊 43.7（44 pt ÷ 544 × 1080 ÷ 2）= 143.7 ≤ 178，比設計稿自己用 `BTN_OUTER` 做嘅檢查更嚴。focus 框（`ColumnFrame`）同行範圍一齊由 178 起，同 S-179「同行嘅範圍一樣闊」一致。
- **手機零改變**：`PHONE_LAYOUT` 冇 `hitLeft` → x 0、width 不變；`HomeSceneMarkup` 快照冇改，照過。
- **Duo 不變**：Duo 各 layout 冇 `hitLeft`；Duo 歌單欄格（`GridRow`）唔用 `held-hit`；`AppSplit`、`AppOpenPortrait`、`AppClosed` 等相關測試喺 `vitest related` 入面全綠。
- **其他 x 0 嘅 rect**：`ColumnEdges`（mask／clip）、`HeldTrackRow` 光暈層係 `pointerEvents="none"`，唔擋細掣。
- **版本**：日常 PR 去 `develop`，播放端唔升；冇改 Worker。

## 🟢 Suggestion

- S-962 `.claude/CLAUDE.md` QA 鏈：`src/app/HomeSceneSquare.test.tsx` 未有歸屬（預設會落 `player-core`）。建議明列喺 `player-home`（測 `HomeScene` 整格；`HomeSceneBooklet.test` 都係按主題明列），frozen plan 同步加。
- S-963 `HomeSceneSquare.test.tsx` 同 `square.test.ts` 各有一份 `MOCKUP`（arm、knob、panel、infoDy…）同字級表，日後設計稿改數要改兩處；可抽一個測試用 `layouts/squareMockup.ts`（淨係設計稿數，唔 import app 值，S-906 照守）。
- S-964 計劃行列明但未有自動測試嘅格：鄰碟唔遮而家隻碟嘅圓標、長歌單（30 首）位置條同捲動、Favourites／冇收藏 ♥ 碟、歌單欄飄落。而家淨係靠 scratch 截圖（唔持久）。建議 T-093g 全格截圖時逐格補，或者喺呢度補鄰碟圓標淨空同長歌單位置條 x 兩個測試。

## Observation

- 細掣感應範圍右邊（143.7）同行範圍左邊（178）之間有一條 34 單位嘅縫，㩒落去會落到碟面（開弧線歌單）；設計稿 W-107 做法一樣，唔當問題。

## ✅ 做得好嘅地方

- 淨空規則寫成「同欄同高嘅細掣」嘅通用條件，加落每個 layout，唔係淨係 hardcode square。
- 期望值全部由設計稿常數同公式計（S-906），註明設計稿行號。
- 改動最細：一個可選欄位 + 一個 geometry helper，兩個元件共用。

## Handoff receipt

```
HANDOFF_RECEIPT
from: code-reviewer
task: T-093c
branch: feature/t-093c-square-home
status: pass
score: 100
hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass, no_critical: pass, security_scan: n/a }
findings: { critical: 0, warning: 0, suggestion: 3 (S-962, S-963, S-964) }
next_action: proceed_to_qa
context: 冇 🔴／🟡；S-962（QA 鏈加 HomeSceneSquare.test → player-home）建議同 QA 前一齊做；S-963、S-964 入 backlog 或者 T-093g 跟
```
