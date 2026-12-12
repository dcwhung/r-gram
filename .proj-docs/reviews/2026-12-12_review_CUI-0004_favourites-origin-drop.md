# Code Review — CUI-0004 / W-178 HomeView 歌書歌詞讓開 Favourites 單曲（冇簡介）嘅原本嗰隻碟一行

- 日期：2026-12-12
- 審閱者：Code Reviewer（subagent）
- 目標：`fix/cui-0004-favourites-origin-drop`（HEAD 36e336c），base origin/develop ba98d67
- Commit：d547cd4 `test:` → 36e336c `fix:`
- 來源：QA `.proj-docs/reviews/2026-12-12_review_S-977_homeview-favourites-origin.md`（`origin/feature/T-092-homeview-mockup`）；設計稿同一 branch `_mockups_/home-view/src/template.html` S-977 兩格
- Tier：T1（播放端 bug fix，HomeView 歌書版面）
- 總評：✅ pass — 冇 🔴／🟡；3 條 🟢

## Hard Gates

all pass — `npm run lint` exit 0、`npm run typecheck` exit 0；相關 unit（`bookletClearance`、`bookletView`、`HomeSceneSquareBooklet`、`HomeSceneBooklet`、`OpenPortraitBooklet`、`src/lyrics/**`、`components/booklet/**`）24 檔 364 測試 ✅；coverage：新分支（`hasOriginLine` 兩邊、`plainForInfo` 淨 origin／淨 note／兩樣都冇、`Booklet` `originLine ?? lowered`）全部有測試行到；冇新依賴；冇 🔴。

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                                                   |
| -------- | ------ | ------- | ---------------------------------------------------------------------- |
| 正確性   | 25     | 25      | 弧線 3 行、直身欄頂 379、有簡介 427、非 Favourites 330／378 全部符合設計稿 |
| 安全性   | 20     | 20      | 純畫面                                                                 |
| 可維護性 | 20     | 20      | 改動細、`originLine` 可選，Split／Lid 自然 fallback                      |
| 測試覆蓋 | 15     | 15      | 紅燈 worktree 實測 7 紅；版面、純函數、render 三層都有                   |
| 性能     | 10     | 10      | `useMemo` 依賴改名，冇多計                                              |
| 代碼風格 | 10     | 10      | 長度合規；🟢 只係命名                                                   |
| **總分** | **100** | **100** |                                                                        |

**結果：✅ pass**

## 核對結果

- **TDD**：另開 worktree 跑 d547cd4：7 紅 —— `hasOriginLine is not a function`（4）、直身欄頂 `330 ≠ 379`、第 FOCUS−4 列冇 `visibility=hidden`、`bookletClearance`「330 > 358」唔成立。`fix:` commit 冇改測試檔。
- **設計稿對照（S-977）**：`SQUARE.roll.rows.aboveLowered = floor(4.8) − 1 = 3`；`PLAIN_INFO_DROP.origin = INFO.origin.belowTrack = 49` → 冇簡介 330 + 49 = 379；有簡介 330 + 48 + 49 = 427（原有測試照過）；非 Favourites（`origin` null）→ `originLine=false` 同 `creditsLowered=false`，330／378 唔變。
- **手機、Duo 唔變**：`originLine` 只由 `PhoneBooklet`（手機、闔上・直、HomeView）傳；手機／闔上・直冇 `roll.rows`、冇 `plain.infoDrop`，`rollLayoutFor`、`plainForInfo` 照返同一個物件。`SplitBooklet`、`LidBooklet` 冇傳 → `originLine ?? lowered` 等於舊行為。曲詞編監照舊用 `lowered`（`BookletCredits`）。
- **Developer 提問（bookletClearance 新 case）**：新 case 喺 `if (atBottomRight(layout))` 入面，只有 `square` 會行（測試名 `booklet of layout square`），手機／Duo 唔會跑嗰句 `toBe(origin.belowTrack)`，所以唔會錯。斷言唔係空轉：紅燈時 `plainTop > third` 以 330 vs 358 fail。`plainTop − base === origin.belowTrack` 對 square 近乎同義反覆（見 S-987），但有實際把關嘅係 `> third`。
- **`hasOriginLine` 同 `SongLines` 一致**：兩邊都睇 `origin` 真值（`SongLines` L90），track 為 null 時左上冇歌行，回 false 合理。
- **版本**：日常入 `develop`，播放端唔使升；冇 Worker 改動。

## 🟢 Suggestion / Observation（backlog，唔 block）

- S-985 `lyrics/rollPose.ts` `aboveFor` / `rollLayoutFor`：參數仲叫 `lowered`，但 HomeView 而家傳嘅係「有原本嗰隻碟一行」；註解有講，之後可改名 `origin`（同 `plainForInfo` 一致）。
- S-986 設計稿：S-977 兩格只喺 `origin/feature/T-092-homeview-mockup`，develop 嘅 `_mockups_/home-view` 未有；PR `Design Origin:` 要指去嗰條 branch 嘅 mockup，並盡快將 T-092 mockup 併入 develop，等 Design Source 同實作一致。
- S-987 `stage/layouts/bookletClearance.test.ts` 新 case：`plainTop − plainColumn(layout).top === origin.belowTrack` 喺 square 等於驗 `PLAIN_INFO_DROP.origin` 嘅定義；可以刪走或者改驗設計稿數字 379（render 測試已經驗咗）。

## ✅ 做得好嘅地方

- 用可選 prop + `??` fallback，手機／Duo 零行為改動，唔使碰 Split／Lid。
- 版面層（clearance）、純函數（bookletView）、render 層（HomeSceneSquareBooklet）各有一條測試，紅燈全部係行為未有。

## 修訂代碼

冇 🔴／🟡，唔使修訂。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: CUI-0004 / W-178
  branch: fix/cui-0004-favourites-origin-drop
  head: 36e336c
  status: pass
  score: 100
  hard_gates:
    lint: pass
    typecheck: pass
    tests: pass  # 相關 unit 24 檔 364 測試
    coverage: pass  # 新分支全部有測試行到
    no_critical: pass
    security_scan: n/a  # 冇新依賴
  findings:
    critical: []
    warning: []
    suggestion: [S-985, S-986, S-987]
  next_action: invoke_qa
  next_agent: quality-assurance
  context: "CUI-0004 冇 🔴／🟡。TDD 紅燈 worktree 實測 d547cd4 7 紅。HomeView Favourites 冇簡介：弧線上面 3 行、直身欄頂 379；有簡介 427；非 Favourites 330／378 唔變。手機／闔上・直冇 rows／infoDrop，Split／Lid 冇傳 originLine → 唔變。QA 鏈：player-booklet（Booklet、BookletLayer、bookletView、lyrics/plainColumn、lyrics/rollPose、bookletClearance、HomeSceneSquareBooklet）。截圖對照 S-977 兩格交 QA S1。"
```
