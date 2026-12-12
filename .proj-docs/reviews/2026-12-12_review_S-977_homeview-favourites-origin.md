# Review — 2026-12-12 — S-977 HomeView Favourites 一律有原本嗰隻碟（設計稿）

- 審閱者：Code Reviewer（subagent）
- 目標：`feature/T-092-homeview-mockup` commit `9a114c5`（對 `origin/develop` a9d2ae8）：`_mockups_/home-view/src/template.html`、`_mockups_/home-view/index.html`
- Tier：T0（只改設計稿）
- 依據（L1）：Functional Spec D203、D231；上一份 review `2026-12-12_review_T-093e_homeview-note-rows.md`（S-974、S-976、S-977 同主 agent 補註）；app（只讀）`origin/feature/t-093e-square-booklet`：`lyrics/rollPose.ts`、`lyrics/plainColumn.ts`、`app/bookletView.ts`、`components/info-block/SongLines.tsx`、`stage/layouts/square.ts`
- 總評：設計稿照 S-977 規則落實（Favourites 嘅歌一律畫原本嗰隻碟、弧線上面 3 行、直身欄頂 +49），S-974 封頂、S-976 格 tag 讀常數都做咗；build 一致、0 error、其他格冇變。**但 app（T-093e branch）其實冇跟呢個規則**：`creditsLowered` 要「有簡介 + 原本嗰隻碟」先係 true，所以 Favourites 冇簡介時 app 弧線照 4.8 行、直身欄頂照 330，會疊原本嗰隻碟一行（W-178，屬 app，唔 block 設計稿）。

## Hard Gates

all pass / n/a：lint、type、unit、coverage 唔適用（設計稿）；`python3 src/build.py` 重 build 後 `git diff --exit-code` 乾淨。

## 評分結果（9a114c5）

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | 量度同 lede／tag 一致（見下表）；W-178 係 app 嘅問題 |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | `songOrigin()` 一個地方決定，`infoParts`、`infoExtraDrop`、`bookAboveSteps` 共用；tag 數字讀常數 |
| 測試覆蓋 | 15 | 15 | n/a（設計稿）；2 格新格 |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**

## 實測（設計單位；掃成段捲動 t 0 → 結尾，步 0.05 秒，em box）

| 情況 | 字級 | 左上最低一行 | 弧線上面 | 弧線行對左上最細間距 | 直身欄頂（對左上底） |
|------|------|------|------|------|------|
| Favourites 冇簡介（新） | 建議 | 原本嗰隻碟 358 | 3 | 94.8 | 379（13） |
| Favourites 冇簡介（新） | 手機 | 原本嗰隻碟 345 | 3（< 3.9） | 68.6 | 379（26） |
| 同上，最長真碟名「終於好天氣（方皓玟 × RubberBand） · 2016」 | 建議／手機 | — | 3 | 52 ／ 20 | 379，唔疊 |
| 有簡介（S-974 封頂） | 手機 | 歌號 334 | 3.9（之前 4） | 0.3 | 378（36） |
| Favourites + 簡介（冇變） | 建議 | 406 | 3 | 46.8 | 427（13） |

## 🟡（屬 app，唔 block 呢個 commit）

**W-178 app T-093e：Favourites 冇簡介時弧線行同直身欄疊原本嗰隻碟一行** → CUI-0004
- L1：D203（Favourites 嘅歌左上有原本嗰隻碟）+ D231（HomeView 左上同歌書歌詞淨空，淨空測試鎖住）；HomeView Design Source（呢個 commit 嘅 lede「Review S-977」同兩格新格）；app `bookletClearance.test`「plain column below the lowest top-left line」嘅用意。
- L2：app 規則套返設計稿同一套幾何（`square.ts` `PLAIN.top` 330、`origin.belowTrack` 49 同設計稿一樣），scratchpad `probe/app-rule.html`：直身欄頂 330，原本嗰隻碟 em box y 330–366、x 74–228，欄 x 185 起 → 疊 36；碟名長（「RubberBand Ciao 2021 (Live) · 2022」）弧線行同原本嗰隻碟疊 41（建議字級）／35（手機字級）。
- L3：`bookletView.creditsLowered` = `track && origin && note`；`rollLayoutFor(layout, lowered, note)`／`plainForInfo(layout, note, lowered)` 喺冇簡介時都返原本版面（`aboveFor` 返 null；`if (!drop || !note) return layout`），但 `SongLines` 照畫 `origin`（`favouritesView` 每首 Favourites 歌都有）。上一份 review 主 agent 補註「`lowered` 已經用 `aboveLowered`」唔啱：`lowered` 只喺有簡介先成立。
- 建議：HomeView 用「有原本嗰隻碟」（唔係 `creditsLowered`）揀 `aboveLowered` 同 `infoDrop.origin`；淨空測試加 `(note=false, origin=true)` 一個 case。D203 曲詞編監移位（手機／Duo）照用 `creditsLowered`。

## 🟢 / Observation

- S-979 `infoParts()` 用 `st.noteAt !== 'below'` 先畫原本嗰隻碟，但 `infoExtraDrop`／`bookAboveSteps` 冇睇 `noteAt`；而家冇格係 `noteAt: 'below'` + 歌書，冇影響。以後加呢類格要對齊。
- S-976 部分處理：tag 數字已讀常數；`HV_INFO_EXTRA.noteDy` 48 仍然唔跟手機字級（`NOTE.pitch` 38），手機字級直身欄多 10 空位，唔疊。
- S-975 照舊（有簡介建議字級 −3.9，截圖字形唔疊），冇變。

## 做得好嘅地方

- 一個 `songOrigin()` 統一「幾時有原本嗰隻碟」，三個用法唔會分歧；`HV_FAVOURITES_SONG_FROM` 有名。
- S-974 用 `Math.min(ROLL.visibleSteps, …)`，手機字級「有簡介」由 4 收返 3.9，唔再多過冇簡介。
- 舊 Favourites + 簡介兩格 bytes 一樣（tag 改讀常數，字一樣）。

## Handoff receipt

```yaml
HANDOFF_RECEIPT:
  from: code-reviewer
  task: S-977 HomeView Favourites origin line always + S-974 cap + S-976 tags (mockup, 9a114c5)
  status: pass
  score: 100
  hard_gates: { lint: n/a, type: n/a, tests: n/a, coverage: n/a, no_critical: pass, security: n/a, build_reproducible: pass }
  blocking: []
  resolved: [S-974, S-977]
  non_blocking: [S-975, S-976, S-979]
  external: [W-178 → CUI-0004（app T-093e branch，player-booklet）]
  next_action: proceed（commit 設計稿 review／QA）；W-178 交 T-093e app session
  context: "設計稿跟 S-977；app creditsLowered 要有簡介，Favourites 冇簡介會疊原本嗰隻碟（W-178）"
```
