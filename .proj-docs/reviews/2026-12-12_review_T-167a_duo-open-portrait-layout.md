# Code Review — T-167a（CR-030 D220）Duo 打開・直版面表同機蓋表

- 日期：2026-12-12（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/t-167a-duo-open-portrait-layout` @ `d513b5c`；範圍：`git diff 01855d3..HEAD`（`b8a4bd0` test、`4e058d3` feat、`063f955` merge develop、`d513b5c` docs；`01855d3` = merge-base）
- Tier：T2（淨係版面表、型別同測試；未接入 App）。Design Origin：`mockup:_mockups_/iphone-duo/src/template.html`（`DUO_OPEN_PORTRAIT` 第 417–445 行、`LID_PANEL` 452–477、`nowCard()` 1753、`LID_FADE`／`lidLook()` 2923–2926、`tvFit` 771）
- 總評：每個數逐個對過設計稿，全部一致（`DISC`、`PLATTER`、`ARM` 連 `turnDeg`／`ARM_SCALE`、`ORBIT`、`KNOB_X/Y`、`SCALE`、`SCREWS`、`BUTTON_Y`、`MINI`、`MINI_ARM`、`TRACKLIST`、`NOW_CARD` 同 `nowCard()` 寫死嘅數、`LID_FADE`、`lidLook()`、`PRELOAD`、`TV_FIT`；機蓋 `LID_ARC`、`DISC`、`LIST.visible`、`CREDITS`、`SONG_FIT`、`EQ`、`NOTE`、`ARC`、`PLAIN_LAYOUT`、`ORIGIN`、`ORIGIN_LYRIC_DROP` 40.1、`TV_FIT`）。手機、闔上・直、打開・橫經實際比對，數值一個都冇變。冇 🔴／🟡。

## Hard Gates

全部 pass：
- `eslint apps/player/src/stage/layouts`：exit 0；`prettier --check`（layouts、`.claude/CLAUDE.md`）：通過
- `npm run typecheck`（`tsc -b`）：exit 0
- 直接跑 14 個 layouts 測試檔（新 4 個 + clearance／bleed／booklet／splitBook／duo／splitTv／tvLayout／phone／duoPane／duoSplit）：606 passed；`vitest related --run`（`tvSide.ts`、`splitTv.ts`、`index.ts`、`types.ts`）：112 files／1623 passed；快照冇變，工作目錄乾淨
- 覆蓋率：新表全部數值有斷言；`sideTvSkin`／`sideTvLayout` 755 同 773 兩個高度都有行
- 冇新依賴；冇改 Worker；入 `develop` 唔使升播放端版本

## 驗證紀錄（L2）

- **TDD**：喺 `b8a4bd0` 開臨時 worktree 實測：`duoLid` 相關 4 個檔因為 import 唔到 `./duoLid` 而 fail，`duoOpenPortrait.test` 19 個 fail 全部係 `DUO_OPEN_PORTRAIT` undefined，原因啱。`clearance`、`bookletClearance` 喺 test commit 照過（187 passed），即係放寬嘅分支喺加新表之前唔會改到舊版面嘅結果。`4e058d3` 冇改任何測試檔。
- **零改變**：用 esbuild 將 merge-base 同 HEAD 嘅 `PHONE_LAYOUT`、`DUO_PANE`、`duoSplit` 全部 export、`SPLIT_TV`、`SIDE_TV_SKIN` 砌成 JSON 逐個 key 比較，差異係 0（`SIDE_TV_SKIN` 淨係 key 次序唔同）。`splitTv.test`、`phone/duoPane/duoSplit` 數值測試同快照都冇郁。
- **放寬咗嘅測試**：`clearance`／`bleedClearance`／`bookletClearance` 新加嘅分支全部用 `layout.fold` 或者 `heldTracks.topAway` 做條件，手機、闔上・直、打開・橫都冇呢兩個欄，所以佢哋照行原本嘅斷言（`?? column.top`、`fold?.y ?? 0` 都係原值）。對打開・直反而收緊咗：唱盤嘅感應範圍要喺摺位下面，機蓋嘅要喺摺位上面，電視改用 `DUO_LID` 驗。
- **B-164 ②**：`lidClearance` 由設計稿嘅數計出：「第 02 首」底 375.12，第一行頂 376.75，距離 1.63，鎖住 ≥ 1.6；S-849 入漸變 3.35，上限 3.5。
- **規則**：冇超過 30 行嘅函數（ESLint 會擋）；版面數字直接寫喺 `stage/layouts` 嘅表入面，跟 CLAUDE.md「版面數字係資料」嘅做法同 `duoPane`／`duoSplit` 一樣。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-921、S-922 唔扣分 |
| 測試覆蓋 | 15 | 15 | S-920 唔扣分 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）

## 🔴 Critical

冇。

## 🟡 Warning

冇。

## 🟢 Suggestion／Observation（唔 block，入 backlog）

- **S-920** `lidTv.test.ts` 「should build the split stage skin and tv exactly as before」：`SIDE_TV_SKIN` 同 `SPLIT_TV.tv` 而家本身就係 `sideTvSkin(755)`／`sideTvLayout(755)` 計出嚟，所以兩邊一定相等，呢個測試證明唔到乜。真正守住「打開・橫冇變」嘅係冇郁過嘅 `splitTv.test`，加埋今次 review 做嘅 JSON 比對。建議改用寫死嘅數做對照，或者喺註解講明。
- **S-921** `duoLid.ts` `plain.bottom: 680`：呢個就係設計稿嘅 `LID_FADE_Y`，`lidClearance.test` 嘅註解都係用呢個名，但程式入面冇呢個名嘅常數。建議抽出 `LID_FADE_Y` 常數，表同測試共用。
- **S-922** `DUO_OPEN_PORTRAIT` 由 `PANE_BASE` 展開，所以帶住闔上・直嘅 `booklet`、`tv`，另外有 `tvFit`；但打開・直嘅歌書同電視一定喺機蓋（`openPortraitInner`），呢啲欄用唔到。`bookletClearance` 同 `bleed` 嘅電視檢查對有 `fold` 嘅版面都跳過咗，所以萬一 T-167b／e 誤用咗呢啲欄，冇測試會擋。建議喺表加註解寫明「打開・直唔用」，或者到時加一條 guard。開發者講「TV_FIT 冇抄」唔準確：`tvFit` 其實有抄，亦有斷言。設計稿嘅 `ARC {233, 21.9}` 同 `PLAIN_LAYOUT.bottom 1500` 喺 `openPortraitInner` 嘅任何路徑都冇用到，唔抄係啱嘅。
- **S-923**（T-167e 接線 backlog）：機蓋表套落而家嘅歌書程式會有以下問題：① `rollRowPoint` 寫死 `FOCUS_DEG` 180、方向 −1，冇睇 `arcFocus`（0、+1）；② `rollTextWidth` = `plain.right − (disc.x − arc.r)` = 2870，正確應該係 `right − (disc.x + arc.r)` ≈ 870；③ `creditRight` 用虛擬碟心 (−870, 510) 同繼承落嚟嘅 `platter.r` 301 計，喺 y 296–404 會得出負數，曲詞編監嘅名會冇位；④ 第 −3 行（y ≈ 390）長歌詞向右伸到 x ≥ 620 會撞曲詞編監（296–404）。今次冇接入 App，所以而家唔算錯；T-167e 要處理，並且加淨空測試。
- **S-924**（T-167d backlog）：`solidHaloFrom: 4` 即係「冇一欄用實色邊」，等同設計稿冇呢個欄時嘅效果（歌名全部用漸變邊）。不過設計稿冇呢個欄時歌號係冇白邊嘅，而 App 嘅 `GridRow` 一定會畫歌號白邊。另外 `topAway` 而家只喺表入面，`splitColumn` 未讀，要喺 T-167d 接。
- **S-925**（T-167b backlog）：唱臂分區測試用底座圓（`arm.y − arm.base` = 858），計出離摺位 85；設計稿註解寫「底座頂離摺位 60」。差距可以用 `tonearmClassic` 解釋：配重向軸心後面伸 `base × 1.62` ≈ 74.5，旋轉之後頂會高過底座圓。兩個數都喺摺位下面，所以而家唔算錯；T-167b render 嗰陣應該按真實唱臂（連配重）量一次。
- **Observation**：機蓋 `nowMin` 24 係估嘅，但同手機一樣用「`nowMin` = `other`」（手機 32 = 32），合理。`NOW_CARD` 嘅 `label*` 喺 `nowCard()` 冇用；`progress` 只係示範預設值（`st.progress ?? C.progress`）；進度線 `rx = height ÷ 2` 可以由 `height` 推出。三樣都唔抄係啱嘅。

## ✅ 做得好嘅地方

- `sideTvSkin(height)`／`sideTvLayout(height)` 將寫死嘅 755 改成一個參數，打開・橫嘅輸出一個數都冇變，機蓋 773 直接重用。
- 每個測試都註明對應設計稿邊一行，B-164 ②、S-849 嘅數由量度換算出嚟再鎖住，之後改數一定會撞到測試。
- 淨空測試用「分區」做法：唱盤同機蓋各有自己嘅上下界，對打開・直反而比原本「成個設計框」更嚴。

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
  suggestion: [S-920, S-921, S-922, S-923, S-924, S-925]
pending_user_decisions: []
next_action: qa
context: "T-167a 冇 🔴／🟡。數值逐個對過 DUO_OPEN_PORTRAIT／LID_PANEL／nowCard()／LID_FADE／lidLook()／tvFit，全部一致。TDD 紅燈喺 worktree 實測過（原因係 import 唔到或者 undefined；feat commit 冇改測試檔）。PHONE/DUO_PANE/SPLIT_*/SIDE_TV_SKIN 經 esbuild JSON 比對，差異 0。放寬咗嘅測試只會作用於有 fold／topAway 嘅版面；B-164 ② 距離 1.63 ≥ 1.6。S-923（T-167e 歌書接線）、S-924（T-167d）、S-925（T-167b）係之後任務嘅 backlog。QA 鏈：player-foundation（duoOpenPortrait、duoLid、types、splitTypes、index、clearance 測試）、player-mv（splitTv、skin/tvSide、lidTv.test）"
```
