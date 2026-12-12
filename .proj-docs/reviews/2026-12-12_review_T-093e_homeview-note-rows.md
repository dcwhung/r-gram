# Review — 2026-12-12 — T-093e HomeView 歌書行數同直身欄跟單曲簡介（設計稿）

- 審閱者：Code Reviewer（subagent）
- 目標：`feature/T-092-homeview-mockup` commit `42688a3` + `f4cc1d4`（對 `origin/develop` c7e1866）：`_mockups_/home-view/src/template.html`、`_mockups_/home-view/index.html`
- Tier：T0（只改設計稿，冇 app / build / test 讀嘅檔）
- 依據（L1）：用戶決定 2026-12-12（T-093e；lede）；Functional Spec D202、D203、D231；app `apps/player/src/components/info-block/SongLines.tsx`、`stage/layouts/square.ts`（只讀）
- 總評：照用戶決定落實；新數值有名（`HV_BOOK_ABOVE`、`HV_INFO_EXTRA`）、build 一致、0 error、其他格冇變。42688a3 嘅左上次序同 D203 唔一致（W-177），f4cc1d4 已改返跟 app，已驗。最終 HEAD 冇 🔴 / 🟡。

## Hard Gates

all pass / n/a：lint、type、unit、coverage 唔適用（設計稿 HTML）；`python3 src/build.py` 重 build 之後 `git status` 乾淨（兩個 commit 都試過）。

## 評分結果（最終 HEAD f4cc1d4）

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | W-177 已喺 f4cc1d4 修正 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | `bookAboveSteps`、`plainLayoutFor` 單一來源；`columnRange`／`pausedColumn` 加 `layout` 參數，預設值保持舊行為 |
| 測試覆蓋 | 15 | 15 | n/a（設計稿）；4 格新格 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**

## 實測（Playwright，Chromium `/opt/pw-browsers/chromium`，設計單位）

| 情況（建議字級） | 左上 y（簡介 / 歌號行 / 原本嗰隻碟） | 弧線上面 | 掃成段捲動最細間距（em box） | 直身欄頂 |
|------|------|------|------|------|
| 冇簡介 | — / 309 / — | 4.8 | 7.9 | 330 |
| 有簡介 | 309 / 357 / — | 4 | −3.9（截圖字形唔疊，約 5 px） | 378（+48） |
| Favourites + 簡介 | 309 / 357 / 406 | 3 | 46.8 | 427（+97） |

- 格對比：base（c7e1866）對 f4cc1d4，移走 4 格新格後 76 格只有 #59 自動示範唔同（base 對 base 都唔同，本身唔穩定）。
- 0 console／page error（normal、減少動態效果）。

## 🟡（已修正）

**W-177 `template.html` `infoParts()`（42688a3）：Favourites 單曲有簡介嘅左上次序 = 簡介 → 原本嗰隻碟 → 歌號行**
- L1：Functional Spec D202「主頁左上次序 = 歌名、簡介、『第 NN 首 · 時間』、原本的碟」、D203（✅ 用戶 2026-12-09）；app `SongLines.tsx` 將 `SongOrigin` 放喺歌號行下面（`lineY + info.origin.belowTrack`），`square.ts` `origin.belowTrack` = round(30 × 36 / 22) = 49（即係 `HV_INFO_EXTRA.originDy`）。
- L2：42688a3 量到「單曲 · 2015」y 357、歌號行 y 406。
- 處理：用戶決定跟 app；f4cc1d4 改做 簡介 309 → 歌號行 357 → 原本嗰隻碟 406（最低一行同 y 唔變），lede 加註。已驗：只有兩格 Favourites 新格變，掃描間距由 2.1 變 46.8（原本嗰隻碟短）。
- 註：弧線歌單（`ListSongLines`）次序係 原本嗰隻碟 → 簡介，同主頁唔同；設計稿 `st.list` 分支本身冇改。

## 🟢 / Observation

- S-974 `bookAboveSteps()`：4／3 固定，冇同 `ROLL.visibleSteps` 取細；手機字級時 `visibleSteps` = 3.9，有簡介反而見 4 行（多過冇簡介），掃描最細間距 0.3。用戶揀咗建議字級，唔 block；可以改 `Math.min(ROLL.visibleSteps, …)`。
- S-975 有簡介（建議字級）：第 4 行喺上邊界（t ≈ 39.4）時 em box 同歌號行相交 3.9，字形實際隔約 5 px，比冇簡介（7.9）緊。屬用戶「整行 4 行」決定；app 淨空測試（D231「淨空測試鎖住」）要寫明呢個容差，或者用字形高度量。
- S-976 `HV_INFO_EXTRA`：`noteDy` 48 = 建議字級下 `NOTE.pitch`（round(30 × 38 / 24)），`originDy` 49 = `square.ts` `origin.belowTrack`；兩者冇由字級計，手機字級時左上落 38 但欄頂落 48（多咗空位，唔疊）。可以改用 `NOTE.pitch` 同 `typeSize('meta') × 36 / 22`；格 tag 文字「48」「49（共 97）」亦係寫死。
- S-977 Favourites 冇簡介：app `favouritesView.ts` 每首 Favourites 歌都有 `origin`（唔理有冇簡介），square 會喺歌號行下面 49（y ≈ 358）出原本嗰隻碟；設計稿淨係有簡介先畫，冇格、冇規則。冇簡介時弧線上面 4.8 行頂約 326，會同 y 358 呢行疊。T-093e app 實作前要問用戶（例如同樣 4 行、欄頂 +49）。
- S-978 原本嗰隻碟（y 406，字底約 414）入咗 i 掣感應範圍頂（y 405）約 9；文字唔係控件，冇功能影響，app 淨空測試記低。

## 做得好嘅地方

- `bookAboveSteps`／`plainLayoutFor` 一個地方決定，`rollApply`、靜態弧線、直排欄、`fillBookletRoll` 共用。
- `columnRange`／`pausedColumn` 用預設參數加 `layout`，舊格輸出 bytes 一樣。
- 次序問題一提出即改返跟 app 同 spec。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: T-093e HomeView booklet rows / plain column follow single notes (mockup, 42688a3 + f4cc1d4)
  status: pass
  score: 100
  hard_gates: { lint: n/a, type: n/a, tests: n/a, coverage: n/a, no_critical: pass, security: n/a, build_reproducible: pass }
  blocking: []
  resolved: [W-177]
  non_blocking: [S-974, S-975, S-976, S-977, S-978]
  next_action: proceed（main agent commit review / QA 檔，PR 入 develop）
  context: "用戶 2026-12-12 T-093e 決定已落實；W-177（次序）已喺 f4cc1d4 改返跟 app D203；S-977 要喺 app 實作前問用戶"
```

## 主 agent 補註（2026-12-12）

- 編號順延：原稿 S-972–S-976 同 app T-093e review（S-972、S-973）撞號，改為 S-974–S-978。
- S-977（Favourites 冇簡介）唔使用戶決定：app `rollPose.aboveFor` 嘅 `lowered`（D203，Favourites 一定有原碟行）已經用 `aboveLowered` 3 格，唔撞原碟行；設計稿跟 app 補返（Favourites 一律畫原碟行、框上面 3 格），交 HomeView session 跟進。
