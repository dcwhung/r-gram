# Code Review — T-165（CR-029）電腦、平板打橫唔夠闊出「請打直」

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/cr-029-landscape-desktop` @ `e4f5955`；範圍：`git merge-base HEAD origin/develop..HEAD`（`3f1fa4c` docs、`f332695` test、`e4f5955` feat）
- Tier：T2（播放端判斷邏輯 + 測試 setup；冇新 className／版面，Design Fidelity n/a：冇 `.tsx`／`.css` 改動）
- 總評：實作細、啱 spec（D218、D219），邊界（比例剛好相等、Duo 876 × 612、正方、直度、手機打橫）全部有測試，兩個改動檔 100% 覆蓋。TDD 次序啱（`test:` 先）。冇 🔴／🟡；有幾條 🟢 入 backlog，最值得留意係 Duo 打開・橫只係險險過門檻（S-772）同桌面見到嘅提示頁好細（S-773）。

## Hard Gates

all pass —— `eslint`（`apps/player/src/stage`、`tests/setup.ts`）+ `prettier --check`（連 spec、plan）exit 0；`npm run typecheck`（`tsc -b`）exit 0；相關 unit test（`deviceClass`、`usePhoneLandscape`、`App`、`AppPwa`、`Stage`、`useStageFit`、`viewportHeight`、`useRotateBox`、`PreloadScreen`，即係改動檔同所有讀 `innerWidth`／`innerHeight` 嘅測試）：9 files／98 tests passed；覆蓋率 `deviceClass.ts`、`usePhoneLandscape.ts` statements／branches 100%。冇新依賴。版本：入 `develop`，播放端唔使升；冇 Worker 改動。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 邊界全部核對過（見下） |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-774、S-775 唔扣分 |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）。

## 核對過嘅邊界（spec D218／D219）

| 視窗 | 闊 ÷ 高 | `needsPortrait` | Spec |
|------|---------|-----------------|------|
| 1080 × 755（剛好相等） | 1.43046 | false（`<` 唔包相等；2160 × 1510 等整數倍除出嚟係同一個 double） | D218「≥」 ✅ |
| Duo 打開・橫 876 × 612 | 1.43137 | false | D20／D218 ✅ |
| 1280 × 1024、1080 × 810、1366 × 1024 | 1.25–1.33 | true | D219、R-50、R-51 ✅ |
| 1180 × 820、1920 × 1080 | 1.44、1.78 | false | ✅ |
| 544 × 544、直度 | ≤ 1 | false（`width > height`） | ✅ |
| 手機打橫 852 × 393（手指） | — | true（`isPhoneLandscape` 照舊） | ✅ |
| 高 = 0 | ∞ | false | 合理 |

`App.tsx` gating：`landscape` 為真時舞台 `inert`、`UpdateNotice` 唔讀、版本掣被蓋；拉闊視窗後 `useSyncExternalStore` 即時轉返 false，舞台同更新通知恢復（`usePhoneLandscape.test` 新 case 驗咗 1280 × 1024 → 1920 × 1080）。對桌面嚟講行為合理，同手機一致。

`tests/setup.ts`：`beforeEach` 將 jsdom 1024 × 768 改做 393 × 852。grep 過全部讀 viewport 嘅測試：冇一個靠 1024 × 768 嘅數值；`vi.spyOn(window, 'innerWidth', 'get')`（`useStageFit`、`viewportHeight`）喺 data property 上照樣行到（已跑）。副作用係正面嘅：以前 `PreloadScreen.test`、`App.test` 改咗 viewport 冇還原會漏去下一個測試，而家每個測試都重設。其餘 player 測試會間接用到新預設，full suite 留 QA／CI。

## 🟢 Suggestion／Observation

- S-772 `apps/player/src/stage/deviceClass.ts:19-20` —— 門檻 1080 ÷ 755 本身係由 Duo 876 × 612 四捨五入（754.5 → 755）得嚟，Duo 只係贏 0.06%：視窗高 ≥ 613（例如主畫面 app 冇咗瀏覽器列、高度量度唔同）就會變「請打直」。L3（未見過真機 > 612），建議真機覆檢 Duo 打開・橫（獨立 app 同瀏覽器兩款），或者比較時加細容差／測試加 876 × 613 記錄現況。
- S-773 `apps/player/src/components/rotate-notice/rotateFit.ts:22-23`（舊有）—— `containScale` 上限 1，桌面 1280 × 1024 見到嘅提示頁係 844 × 390 嘅手機尺寸置中，唱片機亦唔放大；spec 冇講尺寸（D219「文字唔改」），R-50 已接受，入 backlog 由用戶睇過先決定要唔要放大。
- S-774 `apps/player/src/stage/usePhoneLandscape.ts:27`、`app/App.tsx:46`、`stage/viewportEvents.ts:2` —— hook 而家回傳「要唔要出請打直」，名仍然係 `usePhoneLandscape`、變數叫 `landscape`（寬桌面打橫會係 false）。可以接受（註解已更新、範圍細），建議之後改名 `useNeedsPortrait`／`needsPortrait`，順手改 `viewportEvents` 註解。
- S-775 `apps/player/src/stage/deviceClass.ts:19` —— 1080／755 抄自設計稿 `SPLIT`；T-091 加 Duo 版面表之後，門檻應該由嗰張表計（`stage/layouts/` 唯一來源），唔好兩份數。
- S-776 `apps/player/tests/setup.ts` —— 唔喺 CLAUDE.md 任何 QA chain 嘅檔案清單；建議歸入 `player-foundation`（或者列明全部播放端鏈共用），QA 凍結時唔會漏。
- S-777 Functional Spec 約 4659 行（FR-029「要先出 mockup」）、約 4935 行（Design Origin 表仍列 `_mockups_/desktop/`）、約 4800 行（D20「平板用最接近嘅版面置中」）—— 由 §CR-029 嘅「本節修訂」蓋過，但 Design Origin 表同 D20 唔喺嗰句列明嘅修訂清單；建議補落清單或者喺嗰兩行加 ⚠️ CR-029 註。

## ✅ 做得好嘅地方

- 判斷係純函數、放喺 `deviceClass`，hook 只換一個 import；`OPEN_LANDSCAPE_MIN_RATIO` 有名、有出處，測試鎖住佢等於 1080 ÷ 755。
- 測試 case 直接對應 spec 嘅例子（R-50、R-51、Duo），連「剛好相等」都有。
- `setup.ts` 重設 viewport 修正咗舊測試漏 viewport 嘅隱患，node 環境有 guard。

## 修訂代碼

冇 🔴／🟡，唔使。

```handoff-receipt
protocol: 1
status: pass
score: 100/100
stage: T2
ledger: n/a
hard_gates:
  lint: pass
  type_check: pass
  tests: pass
  coverage: pass
  no_critical: pass
  security_scan: n/a
next_action: merge_develop
next_agent: quality-assurance
branch: "feature/cr-029-landscape-desktop"
context: "T-165 needsPortrait matches CR-029 D218/D219 at all edges (equal ratio, Duo 876x612, square, portrait, phone landscape); related tests 9 files/98 pass, changed files 100% covered; no C/W. Backlog S-772..S-777 (S-772 Duo margin only 0.06%: real-device check of Duo open-landscape recommended in QA). QA chain player-pwa; tests/setup.ts touches all player tests -> full suite at QA/CI."
```
