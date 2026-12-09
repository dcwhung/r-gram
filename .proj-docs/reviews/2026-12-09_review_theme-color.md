# Code Review — theme-color 跟場景底色（B-094 ④）

- 日期：2026-12-09（UTC）
- 審閱者：Code Reviewer（獨立 subagent）
- 目標：`claude/nice-fermi-oyw662` 5dbfbf2（test）、1ee0b37（feat）；`git diff 864c2ac..1ee0b37`
- Tier：T2（播放端 UI，`player-home` 鏈）
- 總評：改動細、邏輯正確；唯一 caller（`App.tsx`）傳入嘅值類型由 `string` 收窄做 `BackdropToken`，型別保證唔會漏改；冇回歸

## Hard Gates

all pass（`npm run lint`、`npm run typecheck`、`npx vitest related --run` 改動檔連 `manifest.node.test`：8 個檔、82 passed）。
播放端成套（`--project @r-gram/player`）被 reviewer-test-scope hook 擋（Hard Rule #7，full suite 屬 QA S3），冇 bypass。Coverage：新路徑（跟場景、還原、冇 meta、token 對數）全部有測試。冇新依賴。

## 評分結果

| 維度     | 得分    | 滿分    | 備注                                         |
| -------- | ------- | ------- | -------------------------------------------- |
| 正確性   | 25      | 25      | 換值、拆走、StrictMode 雙跑都還原到啟動色    |
| 安全性   | 20      | 20      |                                              |
| 可維護性 | 20      | 20      | 實色表有 node 測試對住 tokens.css            |
| 測試覆蓋 | 15      | 15      | 四個場景色 + 還原 + 冇 meta                  |
| 性能     | 10      | 10      | 每次換場景兩次 attribute 寫入，可忽略        |
| 代碼風格 | 10      | 10      | 函數 ≤ 30 行；冇 magic number；lint 過       |
| **總分** | **100** | **100** |                                              |

**結果：pass**

## 逐項判斷

- **還原語義**：每次 effect 讀當時嘅 `meta.content` 做 `original`。換 token：cleanup 先還原（啟動色）再由新 effect 讀返啟動色、設新色，同一個 task 內完成，唔會閃；拆走：還原啟動色。StrictMode 雙跑（set → cleanup → set）結果相同。
- **Callers**：`backdropFor` / `useStageBackdrop` 只有 `App.tsx:40-44` 同 `useStageBackdrop.test.ts`；`App.tsx` 直接傳 `backdropFor(...)` 結果，回傳型別改做 `BackdropToken` 之後無需改。`--stage-backdrop` 仍然係 `var(--token)`，`global.css`／`pageBackdrop.node.test` 不受影響。
- **index.html**：初始仍係 `#0a0a0a`；`manifest.node.test` 用 `toContain` 對 meta 行，新加嘅註解喺上一行，照過。
- **規則**：`applyThemeColor` 9 行、hook 11 行；色值只喺 `backdropColors.ts`，並由 node 測試對 `tokens.css`（改 token 唔改表會 fail）。
- **TDD**：5dbfbf2 只有測試；`backdropColors.ts` 喺嗰個 commit 未存在，node 測試必然 fail，`backdropFor` 舊回傳 `var(...)` 亦令斷言 fail。
- **Version**：淨改播放端，唔屬 B-104（Worker）範圍，唔使升。

## 🟢 / Observation

- S-708 — `useStageBackdrop.ts:28-36`：還原用 effect 開始時讀到嘅值；而家淨係 `App` 一個 caller，正確。日後如果有第二個同時掛住嘅 caller，拆走次序唔同會還原到舊色（同現有 `removeProperty` 一樣嘅限制），屆時要改做單一擁有者。
- S-709 — `backdropColors.ts`、`backdropColors.node.test.ts` 未列入任何 frozen plan；QA 應加入 `player-home`（同 `useStageBackdrop` 同鏈）。
- S-710 — 真機未驗（L2 缺）：工具列色只喺舊 iOS Safari／Android Chrome 生效，jsdom 驗唔到；要用戶真機睇主頁（米色）、歌單／歌書（深灰）、開 app（黑）。

## 做得好嘅地方

- 實色表獨立一個唔掂 DOM 嘅檔，等 node 測試可以 import，對數方法同 `manifest.node.test` 一致。
- 冇 meta 時返 no-op 函數，測試有覆蓋。

## Handoff receipt

```handoff-receipt
agent: code-reviewer
task: B-094 ④ theme-color follows stage backdrop — 5dbfbf2, 1ee0b37
status: pass
score: 100
hard_gates:
  lint: pass
  type_check: pass
  tests: pass
  coverage: pass
  no_critical: pass
  security_scan: n/a
findings:
  critical: []
  warning: []
  suggestion: [S-708, S-709, S-710]
next_action: proceed_to_qa
context: "player-home 鏈；QA 加 backdropColors.* 入 frozen plan；真機確認工具列色"
```
