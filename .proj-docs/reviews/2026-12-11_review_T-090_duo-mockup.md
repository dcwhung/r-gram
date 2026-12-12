# Code Review — T-090 iPhone Duo 版面設計稿（PR #16）

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/T-090-duo-mockup` → `develop`；範圍：`git diff origin/develop...HEAD`（merge-base `8984e08`，HEAD `172c090`，38 個 `docs:`／`fix:` commit）
- 改動：只有 `_mockups_/iphone-duo/{src/template.html,src/realistic.js,src/build.py,index.html}`（+8861 行）；冇 `apps/`、`packages/`、Worker 改動，唔使升版本（B-104 唔觸發）
- Tier：T1（純設計稿）。Design Fidelity 唔適用（冇 `*.tsx`／`*.css` app 改動）
- 總評：三個姿勢、D20 建議、實際 CSS px 預覽、CR-028 過場都齊，build 可重現，0 console error。三個 🟡：打開・直／打開・橫歌書入面心形㩒唔到（功能少咗）；頁面上打開・橫嘅說明同版面表、檢查表仲係舊方案；手機稿搬過嚟嘅死碼未清。

## Hard Gates

all pass／n/a —— lint、type check：n/a（`_mockups_/**` 喺 `eslint.config.js` 同 `.prettierignore` 排除）；tests：n/a（設計稿冇 unit test），代替做咗下面嘅 L2 檢查；coverage：n/a；冇新依賴。

| 檢查（L2） | 結果 |
| --- | --- |
| `cd _mockups_/iphone-duo && python3 src/build.py && git diff --exit-code index.html` | built 416 KB，exit 0（同 commit 一模一樣） |
| `git diff --name-only origin/develop...HEAD`（`git fetch` 後，develop = `1b76d27`，已含 PR #17 CR-028） | 只有 4 個 `_mockups_/iphone-duo/` 檔；`home-turntable`、`home-view`、`apps`、`packages`、`.proj-docs` 0 改動；同 develop 試 merge 冇衝突 |
| `build.py` 讀取 | 只讀 `home-turntable/src/{fonts.css,logo-full.png}`；兩個檔喺 develop 冇改，merge 後 build 結果不變 |
| `gridScrim`／`SPILL_FADE`／`DECK_SPILL` | 0 個殘留 |
| 動畫 token、CSS 時長對手機稿第 28 版（`origin/develop`） | `*Ms`、`SWIPE`、`ARM_IN`、`PREVIOUS_RESTART_S` 一樣；冇抄 `seekGlideMs`（Duo 用 `SWIPE.settleMs` 300，同值）；多咗 `.4s`（打開・直機蓋歌資訊卡 `cardIn`，新版面專用）；`prefers-reduced-motion` 8 處 |
| D20 | `deviceClass.ts` `PHONE_MAX_SHORT_SIDE_PX = 500`、`isPhoneLandscape` = 手指 + 闊 > 高 + 短邊 ≤ 500：闔上・橫 426 → 「請打直」；打開・橫 612 → 唔誤判。旋轉提示文字同 `zh-Hant.ts` `rotate` 一字不差 |
| Playwright（normal + `reducedMotion: reduce`） | 0 console error／warning、0 pageerror；每個姿勢 50 格（闔上・橫 1 格）；預覽 426×612／612×876／876×612／612×426 CSS px，viewBox 1080×1552／1546／755；檢查表 16 符合 / 0 唔符合 |
| 真 pointer 行 flow（三個姿勢 × 兩種動態設定） | 播放、開弧線歌單、連㩒兩下收歌單（`listClosing` 擋第二下）、開字母盤、㩒旁邊碟、收字母盤後即刻㩒細唱片機（`startGoingMini` 未完時 `returnToMachine`）、歌書開收、MV ❚❚ ■：全部有反應，之後 svg 冇殘留 `data-going`／`data-returning`／`data-arm-instant` |

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 20 | 25 | W-112 |
| 安全性 | 20 | 20 | |
| 可維護性 | 10 | 20 | W-113、W-114 |
| 測試覆蓋 | 15 | 15 | 設計稿；L2 檢查見上 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **85** | **100** | |

**結果：⚠️ warn**（hard gates 全 pass／n/a、冇 Critical、75–89）

## 🟡 Warning

### W-112 打開・直、打開・橫：歌書開住時左上心形見到但㩒唔到（闔上・直／手機㩒得）
- L1：共用決定「功能同手機一樣：唔加、唔減功能」；同一份稿闔上・直（= 手機）歌書入面心形㩒得
- L2：Playwright 播歌 → 主頁㩒心形（三個姿勢都會轉）→ 㩒 i 開歌書 → `page.mouse.click` 心形中心：闔上・直 `aria-pressed` false → true；打開・直 false → false；打開・橫 true → true。`elementFromPoint` 打中：打開・直 = 舞台底 `rect fill=url(#gStage)`，打開・橫 = `.book-dim` 暗層 path。截圖見白色心形喺機蓋／左屏清楚見到
- L3：`src/template.html:2721` `splitPanel` 嘅 `head`（`L.PANEL_INFO`）成組 `pointer-events="none"`；打開・直歌書（`LID_PANEL`）同打開・橫歌書（`SPLIT_BOOK`）都經呢度畫左上資訊，所以入面嘅 `data-act="heart"` 失效，底下唱機嗰份又已經 `hideInfo`／被暗層蓋住
- 方案 A（推薦）：`head` 保留 `pointer-events="none"`，但心形嗰組加 `pointer-events="visiblePainted"`（或者 head 唔再成組關，只喺過場 `lid-info-in`／`lid-info-out` 期間關）。改動細、同手機行為一致
- 方案 B：歌書入面心形設 `aria-disabled` 兼變灰 —— 等於減功能，要行 CR 先問用戶，唔建議

### W-113 頁面上打開・橫嘅說明、版面表、檢查表仲係「左唱片機、右第二層」舊方案
- L1：用戶喺 session 確認咗打開・橫 = 右屏成部唱機（可跨摺位）、左屏資訊／細掣／旋鈕／分欄歌單、歌書喺左屏、MV 佔滿兩屏；任務要求「版面數字用有名常數，方便之後搬去 `stage/layouts/duo*.ts`」——呢份稿係 T-091 實作嘅 Design Source
- L2（`src/template.html`）：`:239`「左欄用闔上・直嘅版面原封不動，右欄係第二層。內容唔過摺位」；`:240`「右欄平時放歌單欄」；`:241`「電視開住時唔模糊（兩邊同時睇得清）」；`:266`「左欄唱片機、右欄歌單欄／弧線歌單／歌書／電視」；`:270`、`:3329` 版面表第 4 欄係 `SPLIT_PANEL`（`engines.splitPanel` 已冇人用，見 W-114），`SPLIT_DECK`／`SPLIT_CONTROLS`／`SPLIT_BOOK`／`SPLIT_TV`／`LID_PANEL` 嘅數字唔喺表；`:3315`「分欄：左唱片機、右第二層」；`:274`、`:3336` 檢查表「打開・橫左欄 = 闔上・直」，冇計打開・橫（右屏唱機跨摺位、左屏 `KNOB_X` 300）。註解 `:1538`、`:2682`、`:2714-2715` 同樣過時。畫出嚟嘅格同預覽係新方案，同文字互相矛盾
- 方案 A（推薦）：改寫三段說明同「要你揀／確認」1–3 項做定案；版面表換做 `SPLIT_CONTROLS`（左屏）、`SPLIT_DECK`（右屏）、`SPLIT_BOOK`、`SPLIT_TV`、`LID_PANEL` 幾欄；檢查表加一欄打開・橫（`engines.splitControls` + `engines.splitDeck`）
- 方案 B：淨係改文字，表加一句「打開・橫數字見 source 常數」—— 實作時要自己對 source，易抄錯

### W-114 手機稿搬過嚟嘅死碼未清
- L1：共用決定 #1「畫圖用到嘅程式碼只抄需要嘅部分，刪走冇用到嘅」；先例 W-106（HomeView 同類死碼 = 🟡）
- L2：template + realistic.js 合併後只出現一次（宣告本身）：`DIAL_HOLD_MS`（`:624`）、`buildLathe`（`:877`）、`LIST_NOTE`（`:1712`）、`plainStats`（`:2039`）；`engines.splitPanel = makeEngine(SPLIT_PANEL)`（`:2822`）冇人讀；`ui.halo` 固定 `'fade50'`、冇開關，`TITLE_HALO` 嘅 `none`／`thin`／`fade`／`fade75`／`thick` 同 `<linearGradient id="gTitleHalo">`、`gTitleHalo75`（`:324-325`）用唔到；`ui.plainText` 永遠係 `[]`；`:2772` 說明「見下面『試排版』」但 Duo 冇呢節
- 方案 A（推薦）：刪走以上宣告同 defs；`SPLIT_BOOK` 改為直接 spread `DUO_CLOSED` + 原本 `SPLIT_PANEL` 用到嘅鍵（或者保留 `SPLIT_PANEL` 常數、淨刪 engine）；說明拎走「試排版」。重 build，格同預覽應該唔變
- 方案 B：保留但加註「示範／對照用」—— 違反 #1，唔建議

## 🟢 Suggestion／Observation

- S-765 `src/template.html:396-546` —— 姿勢高度寫死重複（`1546` × 4、`1552` × 5、螺絲內距 `62` × 12）；用 `DUO_CLOSED.H`／`DUO_OPEN_PORTRAIT.H`／`SCREW_INSET` 等名。預覽計時器 `oneShot('panelFresh', 50)`（× 3）、`oneShot('bookFresh', 500)`、`oneShot('mvFresh', 1000)`、`+ 60` 都可以抽常數。`NOW_CARD` 嗰行縮排多咗 8 格。
- S-766 打開・橫弧線歌單（`SPLIT_DECK.LIST r 476`）有幾行（例如「太平門」「一杯」）頭一兩隻字落喺 24 px 摺位入面；真機摺位冇像素會睇唔到。用戶批准咗唱機跨摺位，但共用決定 #3「內容避開正中嘅摺位」——建議問用戶歌名行係咪都接受，或者弧線半徑／圓心移開。
- S-767 `src/template.html:1348` `aria-label="轉去呢隻碟"` 口語（同 S-751 一樣由手機稿照抄；Duo 稿自己嗰份可以改，例如「轉到這張唱片」）。其餘介面文字（`T`、`BUTTON_LABEL`、`MODE_LABEL`、旋轉提示）全部書面語。
- S-768 `.proj-docs/plans/2026-12-10_01-56_p7-shared-decisions.md` 決定 #3 寫「Duo 打開・橫：左邊唱片機、右邊歌單／歌書／電視」，用戶喺 T-090 session 改咗（右屏唱機、MV 佔滿兩屏）。Duo session 唔可以改呢份檔；確認 T-090 後由 main agent／PM 更新決定 #3（或者 Functional Spec P-7／FR-027），T-091 先唔會跟錯。
- S-769 `src/template.html:3154,3159` `renderPreview` 計兩次 `preview.jump ?? liveView()`（`st` 同 `view`）；`st` 只用嚟計 `away` 同 `mix`，可以統一用 `view`（`startGoingMini` 之後計）。
- Observation：`returnToMachine` 減少動態效果分支冇清 `booklet`，但拎住另一隻碟時 i 掣已 disabled、`setWheel` 亦會清 `booklet`，實際去唔到，唔使改。

## ✅ 做得好嘅地方

- 版面數字全部集中喺檔頭幾個姿勢表，每個值都註明手機值同用戶確認日期，好易搬去 `stage/layouts/duo*.ts`。
- 預覽 FLIP（`animStyles`／`flipAnims`）+ signature 分「成格重畫」同「做動畫」，加 `liveFlags` 帶過場記號，race（收緊歌單再㩒、縮去細唱片機途中返去）都冇殘留狀態。
- `build.py` 唔另存字型同 logo，`replace_once` 擋重複／漏咗 marker。

```handoff-receipt
protocol: 1
status: warn
score: 85/100
stage: T1
ledger: n/a
hard_gates:
  lint: n/a
  type_check: n/a
  tests: n/a
  coverage: n/a
next_action: invoke_developer
next_agent: frontend-developer
branch: "feature/T-090-duo-mockup"
context: "T-090 Duo 設計稿：build 可重現、範圍乾淨、0 error、過場齊；修 W-112（打開・直／橫歌書心形 pointer-events）、W-113（打開・橫說明／版面表／檢查表過時）、W-114（死碼），只改 _mockups_/iphone-duo/，重 build 後 re-review"
blockers:
  - "W-112 打開・直、打開・橫歌書入面心形㩒唔到（template.html:2721 head pointer-events none）"
  - "W-113 頁面打開・橫說明、版面表、檢查表仲係舊方案（:239-241, :266, :270, :274, :3315, :3329, :3336）"
  - "W-114 死碼：DIAL_HOLD_MS、buildLathe、LIST_NOTE、plainStats、engines.splitPanel、TITLE_HALO 未用款 + gTitleHalo/gTitleHalo75、ui.plainText、「試排版」引用"
```

## Re-review（2026-12-11，commit `28e845e`）

- 範圍：`git diff 8a65524 28e845e`，只改咗 `_mockups_/iphone-duo/{src/template.html,index.html}`（+76／−136）。`git diff origin/develop...28e845e` 除咗 `_mockups_/iphone-duo/` 同本報告，冇其他檔。只驗 W-112 至 W-114 同佢哋嘅 diff。
- Hard gates：all pass／n/a。`python3 src/build.py && git diff --exit-code index.html` 結果係 414 KB、exit 0。Playwright 喺 normal 同 `reducedMotion: reduce` 兩種設定都係 0 console error 同 0 pageerror。每個姿勢 50 格；預覽尺寸冇變。版面檢查表 20 項符合、0 項唔符合。

| 項目 | 結論（L2） |
| --- | --- |
| ✅ W-112 | `splitPanel` 嘅 `head` 照舊係 `pointer-events="none"`，入面 `data-act="heart"` 加咗 `pointer-events="visiblePainted"`。我用真 pointer 試：播歌 → 開歌書 → 㩒心形，三個姿勢嘅 `aria-pressed` 都由 false 變 true（打開・直同打開・橫上次唔郁）。打開・直同打開・橫用 i 開、收歌書照舊得，頭部冇遮住底下嘅掣 |
| ✅ W-113 | 以下幾處已改做定案，同畫出嚟嘅格一致：<br>· 「要你揀」1、2 條<br>· 打開・橫 section 說明<br>· 版面數字說明<br>· 姿勢表（「右屏唱片機（跨摺位）、左屏資訊同控件；歌書喺左屏，MV 佔滿兩屏」）<br>· 打開・直「電視全畫面」嘅舊講法<br>· 相關註解<br>版面表而家有 9 欄：常數、手機、闔上・直、打開・直、打開・直機蓋、打開・橫右屏、打開・橫左屏、打開・橫歌書、打開・橫電視；`HINGE_PX` 嗰行對齊 9 格。檢查表加咗「打開・橫左屏」（`engines.splitControls`），同轉盤、碟邊有關嘅 5 項顯示「—」，其餘全部符合 |
| ✅ W-114 | 已刪 `DIAL_HOLD_MS`、`buildLathe`、`LIST_NOTE`、`plainStats`、`plainSource`、`ui.plainText`、`ui.halo`、`engines.splitPanel`、`gTitleHalo`、`gTitleHalo75` 同「試排版」引用。`TITLE_HALO` 只留 fade50（D179）。template + realistic.js 再掃一次，冇剩只宣告冇用嘅名 |

🟢（唔阻，入 backlog）：
- S-770 `src/template.html:549` `ui.plainScroll` 冇人讀（`plainLyrics` 讀嘅係 `st.plainScroll`），可以一齊刪。
- S-771 `src/template.html:2780` 說明重複咗「用返全闊，用返全闊」。

S-765 至 S-769 照第一輪建議入 backlog。

**Re-review 結果：✅ pass（100/100）**：上一輪 3 個 🟡 全部修正，冇新嘅 🔴／🟡。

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
context: "T-090 Duo 設計稿 re-review @28e845e：W-112（歌書心形）、W-113（打開・橫說明／表）、W-114（死碼）已修正並驗證；build 可重現，0 error，檢查表 0 唔符合；S-765 至 S-769 入 backlog（S-766 用戶已接受）、S-770、S-771 已修"
```

## 跟進（2026-12-11）

| 項目 | 處理 |
| --- | --- |
| S-766 | 用戶 2026-12-11 接受：打開・橫弧線歌單落入摺位嘅字唔使改，唔入 backlog |
| S-770、S-771 | 已即刻修（刪 `ui.plainScroll`、說明重複字），唔入 backlog |
| S-765、S-767、S-768、S-769 | 入 backlog B-140 至 B-143 |
