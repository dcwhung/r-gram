# Code Review — S-875 MV 電視靜音 icon「喇叭 + ×」（設計稿）

- 日期：2026-12-11（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/T-090-duo-mockup` @ `7a388bf`；範圍：`06583ce..7a388bf`（`36b3d70` Duo 稿、`7a388bf` 手機稿）
- Tier：T1（淨改 `_mockups_/` 設計稿；冇 app／Worker 程式碼，冇 bundle 改動）
- 總評：用戶 2026-12-11 決定（靜音 = 喇叭 + ×，× 取代聲波，所有版本一致）已經落晒兩份設計稿全部電視變體；路徑同 app 逐字一樣；靜音只跟 `st.mvMuted`；build 出嚟嘅 `index.html` 同 source 同步。冇 🔴／🟡。

## Hard Gates

all pass —— `prettier --check`（兩個 `src/`）exit 0；兩份稿 `python3 src/build.py` 重 build 後 `index.html` 冇 diff（已同步）；lint／type／unit：n/a（`_mockups_/` 唔入 workspace，冇 app 檔改動）。版本：淨改設計稿，播放端同 Worker 都唔使升。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 路徑核對見下表 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | S-877、S-878 唔扣分 |
| 測試覆蓋 | 15 | 15 | 設計稿；示範格「MV 電視（靜音）」覆蓋 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**

## 路徑核對（app = SSoT）

| 變體 | 位置 | 靜音畫法 | app |
|------|------|---------|-----|
| Duo 經典（闔上・直／打開・直／打開・橫共用 `tvSetClassic`，經 `tvFit`） | `iphone-duo/src/template.html:2432` | SPEAKER `M-15 -4h6l8 -6v20l-8 -6h-6z` + `M3 -6l12 12M15 -6l-12 12` 線 3 圓頭 | `TvGlyph` SPEAKER／CROSS width 3 ✅ |
| Duo 擬真・闔上（`tvSetRealPhone`） | `iphone-duo/src/realistic.js:683` | `TV_ICONS.speakerMuted`：SPEAKER `M1 4.2H3.2…` + `M8.4 3.8L12 8.2M12 3.8L8.4 8.2` 線 1.1 | `SideGlyph` CROSS／LINE_WIDTH ✅ |
| Duo 擬真・HomeView 凹板（`tvControlPlate(k, st)`） | `realistic.js:851`、`906` | 同上（`icon === 'speaker'` 先換，seek 唔受影響） | ✅ |
| Duo 擬真・打開・直側板（`tvSidePanel`） | `realistic.js:997` | 同上 | ✅ |
| 手機經典 | `home-turntable/src/template.html:2608` | 同 Duo 經典 | ✅ |
| 手機擬真（`tvSetReal`） | `home-turntable/src/realistic.js:671` | 聲波換 CROSS，線 1.1 | ✅ |

- 冇漏網：兩份 source 入面舊聲波路徑（`Q9.6 6`、`8 0 0 1 0 12`）只剩喺非靜音分支／`TV_ICONS.speaker`。
- 靜音只跟 `st.mvMuted`：live 狀態（`LIVE_START`、`live`）冇 `mvMuted` → `undefined` → 照舊聲波；淨係示範格設 `mvMuted: true`。
- 示範格：兩份都係 `[標題, 說明, state]` 三元素，同上下格格式一致；`mvFresh: false` 令預覽唔重播升起／天線過場（同已有 `mvFresh === false` 邏輯配合）。
- Lede：係設計稿說明（唔係介面文字），沿用全份稿嘅寫法；手機稿「第 29 版」接住第 28 版、日期同 S-875 正確；Duo lede 補一句指去示範格，正確。

## 🟢 Suggestion（backlog，唔 block）

- S-877 `home-turntable/src/realistic.js:671` 用 inline 三元揀 CROSS，Duo 用 `TV_ICONS` + `speakerIcon(st)`；兩份稿同一 icon 兩種寫法，日後再改要記住改兩處（手機稿冇 `TV_ICONS`，屬已有結構差異）。
- S-878 經典 TV（兩份 `template.html`）SPEAKER 路徑字串喺靜音／非靜音兩個分支各寫一次，可抽 `const SPEAKER` 再接聲波或 ×，同 app `TvGlyph` 結構一致。

## 做得好嘅地方

- Duo 用 `speakerIcon(st)` 一個 helper 統一三個擬真電視，`tvControlPlate` 只換 speaker、唔掂 seek。
- 註解寫明用戶決定日期同 S-875，可追溯。

## Handoff receipt

```
HANDOFF_RECEIPT
agent: code-reviewer
task: S-875 MV TV muted icon (mockups)
branch: feature/T-090-duo-mockup
commits: 36b3d70, 7a388bf
status: pass
score: 100
hard_gates: { lint: pass (prettier), type: n/a, tests: n/a, coverage: n/a, no_critical: pass, security: n/a, build_sync: pass }
findings: { critical: 0, warning: 0, suggestion: 2 (S-877, S-878) }
next_action: proceed
context: Mockup-only; all six TV variants match TvGlyph/SideGlyph; QA skip (T1 docs/mockup)
report: .proj-docs/reviews/2026-12-11_review_T-090_mv-muted-icon.md
```
