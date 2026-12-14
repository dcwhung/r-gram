# Re-review — T-172 / CR-033 跟進（D245、W-180、S-996–S-998）

- 日期：2026-12-14（UTC）
- 審閱者：Code Reviewer（獨立 subagent）
- 目標：`claude/festive-mayer-53f215`，`4bf2dba..5045ead`（11 commit）；上一份：`2026-12-14_review_T-172.md`（pass 95 / 100，W-180 待修，S-996–S-998）
- 範圍：只驗 W-180 嘅修正、D245 用戶決定嘅落實、S-996–S-998 同佢哋嘅 diff；冇再搵新 🟢。
- 總評：**✅ pass（100 / 100）**。W-180 已關閉，冇新 Critical／Warning。

## Hard Gates

all pass：`npm run lint`（ESLint + Prettier）exit 0、`npm run typecheck` exit 0；`vitest related`（改動嘅 12 個 `apps/` 檔）49 檔 590 測試全綠；快照檔（`partsMarkup`、`HomeSceneMarkup`）連 `AppSplit`、`AppMv` 4 檔 38 測試全綠，冇寫任何快照、working tree 冇變；冇新依賴。冇跑 full suite。

TDD 次序（喺 scratchpad worktree 逐個 commit checkout 跑，跑完已移除）：

| `test:` | 冇修正時 | 加修正 | 結果 |
| --- | --- | --- | --- |
| `fa354db`（W-180） | 5 fail：`missing [data-part="tv-hit"]` × 3、`missing tv-hit`（AppDesk）、`expected '' to contain 'position:fixed;'`（stageCss） | `7c99242`：3 檔 50 passed | ✅ |
| `f909c8c`（S-998） | 1 fail：`.stage-frame--desk` 冇 `box-shadow … var(--color-desk-shadow-fallback)` | `9fae4a7`：22 passed | ✅ |
| `fa54a64`（D245） | 3 fail（`DESK.grain` 唔係 true、冇一塊全機幼紋） | `d89f92d` | ✅ |

`6086fdc`（S-996 測試改經 `DESK.cornerUnits`）喺 `547007c`（`refactor:`）之前已經綠，refactor 唔使 red。`37d6071`（S-997）只改測試名同註解。`fix:`／`feat:`／`refactor:` commit 冇夾測試檔。淨改播放端、入 `develop`：唔使升版本。

## 逐項核對

| ID | 結果 | 證據 |
| --- | --- | --- |
| W-180 | 已關閉 | 跟上一輪方案 A：`Tv.tsx` `TvVeil` 喺 `useDesk()` 先出 `<div className="tv-hit" data-part="tv-hit" aria-hidden="true">`，喺 `.tv-veil` 之前；`tv.css` `.stage-frame--desk .tv-hit { position: fixed; inset: 0; }`。`DeskContext` 值同外框 `stage-frame--desk` 同一個 `body`（`Stage.tsx`），兩者唔會唔夾。**L2（Chromium 1440 × 900，真 `tokens.css` + `stage.css` + `tv.css` 砌 `.stage-frame--desk > .stage > .tv > .tv-hit + .tv-veil`）**：`elementFromPoint` 枱面 (40, 450)、機身下面 (720, 880)、圓角外 (172, 67) → `tv-hit`（上一輪係 `#root`）；機身中間 → `tv-veil`（機身入面照舊由模糊層接）；舞台外面嘅 fixed 掣（版本掣位置）→ 掣本身（感應層喺 `.stage` 嘅 `isolation` 入面，唔蓋舞台外嘅層）。感應層 rect = 0, 0, 1440 × 900，背景透明、冇 `backdrop-filter`（枱面唔模糊）。`SplitTv` 由 `SplitHome` 直接放喺 `.stage` 入面，`.tv`、`.stage`、外框都冇 transform／filter／contain，fixed 以視窗計；`stageCss.node.test` 有測試鎖住呢點。 |
| W-180 鍵盤／讀屏 | ✅ | 感應層冇 `tabIndex`、冇 role、`aria-hidden="true"`；Chromium Tab 次序只經過真掣，唔停喺感應層。`useVeilTap` 掛喺 `.tv` 根冇改，Esc（`useTvKeys`）照舊。 |
| W-180 收電視 | ✅ | 感應層喺 `veil && <TvVeil />` 入面，係 `Tv` 嘅 child：`Tv` 卸走就冇。`AppDesk.test` 㩒感應層之後 `MV 電視` group 消失；熄機期間（`closing`）㩒感應層唔再 ■（`TvVeilTap.test`）；`LidTv`（`veil = false`）同非電腦唔出（測試鎖住）。 |
| D245 | ✅ | `DESK.grain = true`；`SplitStageSvg.test` 鎖「一塊、高 = `SPLIT.height`」，`AppDesk.test` 鎖全畫面只有一塊 `DEF.grain`。重用 `StageGrain`，冇掂 `player-skin`。 |
| S-996 | 已處理 | `deskCornerPx` 刪走，repo（`apps/`、specs、plans）冇殘留引用；測試改用 `DESK.cornerUnits × fit.unit`，同 `stage.css` 計法一致；`fitDeskStage.ts` 仍用 `DESK.marginRatio`，import 冇變死。 |
| S-997 | 已處理 | 改名做「should show the table colour from the Preload on」，註解寫明歌書由截圖驗。 |
| S-998 | 已處理 | `stage.css` 先寫 `box-shadow … var(--color-desk-shadow-fallback)`，後面 `color-mix()` 嗰句蓋過；`tokens.css` `--color-desk-shadow-fallback: rgba(0, 0, 0, 0.55)`，測試同 `DESK.shadow.opacity` 對數。 |
| 非電腦不變 | ✅ | `tv-hit` 只喺 `useDesk()` 出；非電腦 `Tv` DOM 冇變（`TvVeilTap.test` 鎖住）；快照測試全綠、冇更新快照檔。 |
| 文件 | ✅ | Functional Spec v1.46（D245 行、§CR-033 建議方案、狀態、修訂記錄）、Tech Spec v1.38（關聯 FS v1.46、「一塊底色」、「MV 電視」加 `.tv-hit`、修訂記錄）、Plan（開放問題 ③、T-172 兩行）、index 三行互相一致。 |

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
| --- | --- | --- | --- |
| 正確性 | 25 | 25 | W-180 已修（㩒枱面 = ■，D181／D242） |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | 畫面同感應分開，註解講清點解用 fixed |
| 測試覆蓋 | 15 | 15 | 元件、CSS 合約、App 整合三層；全部喺舊 code fail |
| 性能 | 10 | 10 | 透明層、冇濾鏡 |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：✅ pass**

## 🟢 Observation（唔觸發 re-review）

- O-1：Tech Spec §CR-033「QA 鏈」行仍寫 `player-mv`（`SplitTv`，只回歸）；W-180 改咗 `components/tv/Tv.tsx`、`tv.css`，QA S1 `player-mv` 要當有改動驗（唔止回歸）。
- O-2：W-180 嘅 L2 係 Chromium 砌嘅 CSS 結構 + jsdom 事件；真 app 電腦 1440 × 900 開 MV 㩒枱面熄機，留 QA S1 實機／Playwright 確認（連 D245 紙紋截圖）。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-172 re-review (D245, W-180, S-996, S-997, S-998)
  branch: claude/festive-mayer-53f215
  head: 5045ead
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # vitest related 49 檔 590 測試；快照 4 檔 38 測試冇更新；fa354db／f909c8c／fa54a64 喺冇修正時 fail
    coverage: pass  # 新 tv-hit 分支、fallback 句都有測試直接覆蓋
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: []
    observation: [O-1, O-2]
  next_action: invoke_qa
  next_agent: quality-assurance
  context: "W-180 已關閉：desk 專用透明 fixed .tv-hit 喺 .tv-veil 之前，Chromium elementFromPoint 枱面／圓角外 → tv-hit、機身 → tv-veil；aria-hidden、唔入 Tab；Tv 卸走就冇。D245 DESK.grain = true（一塊全機幼紋）。S-996–S-998 已處理。TDD 次序核實（test: 喺冇 fix 時 fail）。非電腦 DOM／快照冇變。QA S1：player-foundation、player-core、player-mv（Tv.tsx／tv.css 有改，唔止回歸）、player-pwa；電腦 1440×900 實測㩒枱面熄 MV、紙紋截圖。報告未 commit。"
```
