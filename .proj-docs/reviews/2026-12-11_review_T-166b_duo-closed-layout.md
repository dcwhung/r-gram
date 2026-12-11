# Code Review — T-166b（CR-030 D220）Duo 闔上・直版面表補齊同淨空

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/t-166b-duo-closed-layout` @ `9985f61`；範圍：`git diff 0eb8654..HEAD`（`21ae93b` test、`a28d76c` feat、`9985f61` docs；`0eb8654` = `origin/develop`）
- Tier：T2（播放端版面數值表同純函數；未接入 App；Design Origin = `mockup:_mockups_/iphone-duo/src/template.html` 闔上・直 `DUO_CLOSED`）
- 總評：改動同 Plan v1.37 T-166b 行一致。`PANE_BASE` 就係舊 `DUO_PANE`，只係改咗名，內容一樣；打開・橫三屏改由 `PANE_BASE` 展開，數值冇變。`DUO_PANE` 喺 `PANE_BASE` 上面加三項闔上・直專用嘅數，每項都寫成有名常數，並註明理由。`LAYOUTS` 加入 `DUO_PANE` 之後，淨空、歌書、延伸三組規則都套用到佢身上。開發者對三項數值嘅講法，我逐項對過設計稿，亦喺 worktree 實際跑過（見下面「核對過嘅位」），全部成立。三項數值等用戶決定，唔 block。冇 🔴／🟡。

## Hard Gates

全部 pass：
- `npm run lint`：exit 0
- `npm run typecheck`：exit 0
- `npx vitest related --run`（7 個改動檔）：130 files／1883 tests passed
- 覆蓋率：新代碼主要係數值表；`flagSceneFor` 用預設值同傳入值兩條路都有測試；`tvToStage` 有 `tvFit` 同冇 `tvFit` 兩條路都有行到
- 冇新依賴；冇改 Worker；入 `develop` 唔使升播放端版本

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-909 唔扣分 |
| 測試覆蓋 | 15 | 15 | S-906 唔扣分 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）

## 核對過嘅位

- **TDD 次序**：`21ae93b` 只改咗 6 個測試檔，`a28d76c` 冇改任何測試檔。我喺獨立 worktree checkout `21ae93b` 再跑相關測試，有 5 個 fail，全部係新加嘅斷言：minSize、secondRight、visibleSteps、`LAYOUTS` 包唔包 `DUO_PANE`、`flagSceneFor` 嘅設計高度。即係紅燈係真嘅。
- **三項數值係咪真係需要**：喺 `a28d76c` 逐項改返 `PANE_BASE`／手機嘅值，再跑淨空同歌書測試：
  - `SONG_SECOND_RIGHT` 改做 470：fail 兩個淨空規則，即第二行同心形都撞到泊位唱臂。我手計過：唱臂軸心 (935, 265)、泊位 170° 時，心形右邊 x ≈ 530 嗰度，臂管中線 y ≈ 336.4；心形底 ≈ 338.8；臂管半闊 7.4 × 1080／393 ÷ 2 × 0.81 ≈ 8.2。即係臂管中線直接穿過心形，所以設計稿用 470 喺闔上・直確實會疊住。過到淨空規則嘅上限大約係 409，揀 400 尚有約 1.6 單位位。
  - `LYRIC_ROWS_EACH_SIDE` 改做 6：fail `bookletClearance` 兩個規則，即會出舞台右邊、撞配重或者曲詞編監。設計稿 `booklet()` 冇定義 `LYRIC_ROWS`，所以行數用 `standard = { above: LYRIC_NOW 3, below: 7 − 1 − 3 = 3 }`（第 2195 行）。即係 3 行係設計稿實際畫出嚟嘅數，唔係開發者自己估。
  - `TITLE_MIN_SIZE` 改做 48：淨係 fail 自己嗰個常數測試，冇任何規則測試會 fail（見 S-906）。數值本身我用設計稿公式核過：第 1804 行 `size = (right − 70) ÷ textWidth(title, 1, 1/88)`。「We Are RubberBand (Greatest Hits)」有 33 個字元，`textWidth` ≈ 33 × (0.56 + 1/88) ≈ 18.86。拎住另一隻碟（右界 798）時字級 ≈ 38.6，播緊（右界 800）時 ≈ 38.7。手機右界 1010，字級 ≈ 49.9，高過 48，所以手機唔受影響。
- **tvFit 換算**：同設計稿第 765–769 行一致：電視喺 `(tv.x, 0)` 開始畫，之後 `translate(TV_FIT) scale`。`realistic.js` 第 568 行 `tvHit` 係「44pt ÷ 縮放，上限係掣距」；掣距 122 × 0.92 ≈ 112.2 單位，高過 44pt（≈ 111.5 單位），所以測試用 44pt 半闊冇問題。
- **`clearance.test` 嘅臂管半闊乘 `arm.scale`**：同 `realistic.js` 第 15 行 `ARM_RS = RS × MACHINE_K` 一致；手機冇 `scale`，當 1 計，手機斷言數值冇變。
- **手機零改變**：`git diff origin/develop..HEAD -- apps/player/src/app/__snapshots__/ apps/player/src/stage/layouts/phone*` 冇輸出。`clearance` 嘅手機路徑數值一樣。
- **打開・橫數值冇變**：`duoSplit.ts` 只係將 `DUO_PANE` 換做 `PANE_BASE`，而 `PANE_BASE` 嘅內容同舊 `DUO_PANE` 逐行一樣。新加嘅 `split panes from the shared pane base` 測試鎖住三屏用返手機嗰三個值。
- **`flagSceneFor`**：`flagGl.ts:97` 同 `flagRenderer.ts:196` 嘅透視中心都用 `scene.screen`，所以傳 1552 入去，中心就跟住變。`FlagCanvas` 仲未傳 `designHeight`，跟 Plan 留畀 T-166c 接入。
- **`isLowerHalf`**：Duo 嘅螺絲喺 y 62 同 1490，用手機分界 960 都分得啱，有測試鎖住。
- **規則**：冇 magic number（三個常數都有名，有註解講來源）；`.ts` 檔案冇函數超過 30 行；冇介面文字；`packages/catalog` 冇改。

## 🟢 Suggestion／Observation

- S-906 `duoPane.test.ts`「should let the album title shrink…」：測試只係寫死 `toBe(38)`，冇規則測試會因為 minSize 太大而 fail。建議改為用設計稿公式計最長碟名喺 `maxRight`／`rightWhenHeld` 嘅字級，再斷言 `minSize` ≤ 計出嚟嘅值。另外係 Observation（L3）：設計稿第 397 行註解講明真字型比估計闊，App 嘅 `fitText` 量真字型，即使 minSize 係 38，最長碟名都可能截短。T-166c 截圖對照時要特別睇呢三格。
- S-907（Observation，畀用戶決定 S-904 時參考）：`secondRight` 喺 400 至 409 之間都過淨空規則。第二行由手機 342 單位短到 272 單位，用最細字級 32 大約少兩個中文字。如果用戶想第二行長啲，最多只可以加到約 405，要留返安全位。
- S-908（Observation）：開發者提出嘅 S-905（打開・橫拎住另一隻碟時碟名 min 48，設計稿縮到 38.6）同 W-171（打開・橫 Preload 旗幟透視中心仍然當高 1920），都唔屬 T-166b 改動範圍：打開・橫數值刻意保持不變，`FlagCanvas` 亦未接入。同意唔 block。建議喺 Plan 寫明由邊個任務跟進（例如 T-166c 或者打開・橫嘅後續任務），以免漏咗。
- S-909 `bleedClearance.test.ts:15`：`DESIGN_HEIGHTS` 係 `Partial`，冇列出嘅版面會 fallback 去 1920。日後加打開・直（1546）時如果唔記得加入呢個表，貼底組就會用錯高度，而測試唔會提醒。建議將設計高度放入版面表（例如 `StageLayout.height`），或者改用完整嘅 `Record<LayoutId, number>`，等 typecheck 會提醒。

## ✅ 做得好嘅地方

- `PANE_BASE`／`DUO_PANE` 分開得乾淨：閉合專用嘅補充唔會帶入打開・橫，而且有測試鎖住。
- 臂管半闊乘 `arm.scale`、電視用 `tvFit` 換算，令淨空規則喺縮放之後嘅唱片機同電視上量得準，唔係為咗過測試放寬規則。
- 三項設計稿冇寫明嘅數值都喺註解同 Plan 寫清楚理由，亦標明要用戶確認。

## Handoff receipt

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
findings:
  critical: 0
  warning: 0
  suggestion: [S-906, S-907, S-908, S-909]
pending_user_decisions: [S-904 (title minSize 38), secondRight 400, booklet visibleSteps 3 (mockup-derived), S-905, W-171]
next_action: qa
context: "T-166b 冇 🔴／🟡；三項闔上・直專用數值經 worktree 實測確認係淨空規則要求（470 同 6 會 fail），38 同設計稿公式一致；等用戶決定，唔 block。QA 鏈：player-foundation、player-core（Turntable）、player-startup（flagScene）"
```

---

# Re-review — T-166b（S-905、S-906、S-909）

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/t-166b-duo-closed-layout` @ `c383707`；範圍：`git diff d7bc957..c383707`（`df0fc17` test、`0e9ddae` fix、`c383707` docs）
- 用戶決定（2026-12-11）：闔上・直嘅 secondRight 400、碟名 38、歌書上下各 3 行確認；S-905 決定打開・橫左屏同歌書碟名下限都用 38。上一輪嘅待決事項全部有答案。
- 範圍：只驗今輪修正同佢哋嘅 diff。

## Hard Gates

全部 pass：
- `npm run lint`：exit 0
- `npm run typecheck`：exit 0
- `npx vitest related --run`（`duoPane.ts`、`duoSplit.ts`、`testing/mockupTitle.ts`、`bleedClearance.test.ts`）：130 files／1885 tests passed

## 核對結果

- **TDD 次序**：`df0fc17` 只改測試同 `testing/` helper；`0e9ddae` 只改 `duoPane.ts`、`duoSplit.ts`，冇測試檔。喺獨立 worktree checkout `df0fc17`，跑 `duoPane`、`duoSplit`、`bleedClearance` 三個測試檔：2 個 fail，正正係 `splitControls`、`splitBook` 嘅「should let the longest album titles shrink as far as the mockup」，即 48 > 38.6；其餘 88 個過，即闔上・直嘅 38 喺修正前已經符合。紅燈係真嘅。
- **`mockupTitle.ts` 忠實抄設計稿**：對照 template.html 第 1683 行 `textWidth` 同第 1804 行碟名字級：
  - 公式：`min(88, (右界 − 70) ÷ textWidth(title, 1, 1/88))`
  - `textWidth`：碼位 > 0x2e7f 計 1 em，其他 0.56 em，每個字加字距
  - 右界：`st.away` 用 `MINI.x − MINI.r − 20`，否則用 `TITLE_RIGHT`
  - helper 嘅對應：`title.latin.size` 88、`title.x` 70（`phone.ts` `INFO_X`）、`rightWhenHeld`（= `MINI.x − MINI.r − MINI_TITLE_GAP`，798）、`maxRight`（闔上・直 800、打開・橫左屏 1010）、`CJK_FROM` 0x2e7f、`LATIN_EM` 0.56、`1/88`，全部同設計稿一樣。
  - 細節：設計稿用 `charCodeAt(0)`，helper 用 `codePointAt(0)`。因為兩邊都用 `[...text]` 逐個碼位行，BMP 字結果一樣；BMP 以外嘅字兩邊都會 > 0x2e7f，結果都一樣。
  - `LONGEST_ALBUM_TITLES` 三個名同第 2859 行一字不差。
  - 打開・橫左屏嘅右界：設計稿 `SPLIT_CONTROLS` 由 `DUO_CLOSED` 展開，`MINI` 相同，拎住另一隻碟時右界 798；App 嘅 `FULL_WIDTH_INFO` 由 `PANE_BASE.info` 展開，`rightWhenHeld` 一樣係 798。
  - helper 放喺 `stage/layouts/testing/`，同 `catalog/testing`、`playback/testing` 嘅慣例一致；淨係測試 import 佢，唔會入 production bundle。
- **手機零改變**：`git diff origin/develop..HEAD -- apps/player/src/app/__snapshots__/ apps/player/src/stage/layouts/phone.ts apps/player/src/stage/layouts/phone.test.ts` 冇輸出；`PHONE_LAYOUT.info.title.minSize` 仍然係 48，新測試有斷言。
- **打開・橫數值只改咗碟名下限**：`duoSplit.ts` 嘅 diff 只係 `FULL_WIDTH_INFO.title` 加咗 `minSize: PANE_TITLE_MIN_SIZE`（48 → 38），影響 `SPLIT_CONTROLS` 同 `SPLIT_BOOK`。`SPLIT_DECK` 用 `PANE_BASE.info`，冇變（右屏唔畫碟名）。secondRight 同歌書行數仍然用手機值，有測試鎖住。
- **S-909 已處理**：`DESIGN_HEIGHTS` 改為完整嘅 `Record<LayoutId, number>`，拎走 `?? DESIGN_HEIGHT` fallback。打開・橫三屏填 1552，`splitTv` 填 `SPLIT.height`。三屏同 `splitTv` 今日唔喺 `LAYOUTS`，呢幾格暫時冇用，但係型別要求填齊，所以合理。
- **S-906 已處理**：兩個測試改為用設計稿公式計出字級（≈ 38.6），再斷言 `minSize` ≤ 呢個值，唔再寫死 38。
- **Docs**：Plan T-166b、T-166c 行有更新，寫低咗用戶決定，W-171、B-174 ② 交畀 T-166c 跟進。上一輪 S-908 建議寫明由邊個任務跟進，已經做到。

## 評分

100/100（各維度同上一輪一樣，冇扣分）。冇 🔴／🟡。

## 🟢 Observation

- S-910（Observation）：`duoSplit.test.ts` 新測試喺 `it.each` 入面斷言 `PHONE_LAYOUT.info.title.minSize` 係 48，每塊屏重複行一次，同測試名（講緊打開・橫）唔太配合。可以搬去獨立嘅 `it`，唔 block。

## Handoff receipt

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
findings:
  critical: 0
  warning: 0
  suggestion: [S-910]
resolved: [S-905, S-906, S-908, S-909]
next_action: qa
context: "Re-review d7bc957..c383707：helper 忠實抄設計稿 info()／textWidth；df0fc17 紅燈真（split 兩格 48 > 38.6）；0e9ddae 冇測試；手機快照同 PHONE_LAYOUT 冇變；打開・橫只改左屏同歌書碟名下限 48 → 38。QA 鏈：player-foundation、player-core（Turntable）、player-startup（flagScene）"
```
