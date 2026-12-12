# QA — mockup-home-view（S-977 Favourites 一律有原本嗰隻碟、S-974、S-976，9a114c5）— 2026-12-12 — S1
- Tier: T1 | Commit: 9a114c5 | Verdict: ✅ pass（設計稿）
- 上一份：`.proj-docs/qa/2026-12-12_18-43_qa_mockup-home-view.md`（f4cc1d4，pass）
- Ledger（`impact --since a9d2ae8` = `origin/develop`）: SKIP 30 / REVERIFY 1（`mockup-home-view`：`src/template.html`、`index.html`）/ UNCOVERED 0
- Plan：沿用 `.proj-docs/qa/plans/mockup-home-view.md`，加 AC-12（S-974／S-976／S-977）
- Review：`.proj-docs/reviews/2026-12-12_review_S-977_homeview-favourites-origin.md`（100）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only a9d2ae8 HEAD` | 2 個檔：`_mockups_/home-view/{index.html,src/template.html}`（AC-1） |
| `git diff --quiet a9d2ae8 HEAD -- _mockups_/home-turntable _mockups_/iphone-duo apps packages` | exit 0 |
| `(cd _mockups_/home-view && python3 src/build.py) && git diff --exit-code …/index.html` | 370 KB，exit 0（AC-2） |
| Playwright normal + `reducedMotion: reduce`（Chromium `/opt/pw-browsers/chromium`），兩個字級 | 0 console error／warning、0 pageerror、0 request fail；`ul.facts` 冇「唔符合」（AC-8） |
| 格對比 base a9d2ae8 vs 9a114c5，先移走 tag 有 `S-977` 嘅 2 格新格 | 80 / 80：只有 #63 自動示範唔同（上一份已證 base 對 base 都唔穩定）；其餘 79 格 bytes 一樣（連兩格 Favourites + 簡介） |
| 掃成段捲動（`fillBookletRoll` t 0 → 結尾，步 0.05）+ 直身欄頂，4 個情況 × 2 字級 | 見下表 |

### AC-12 量度（設計單位，em box；左上 y 已計 `HV_INFO_DY`）
| 情況 | 字級 | 左上（歌號／原本嗰隻碟） | 弧線上面 | 弧線最細間距 | 直身欄頂（間距） |
|------|------|------|------|------|------|
| Favourites 冇簡介（新） | 建議 | 309 / 358 | 3 | 94.8 | 379（13） |
| Favourites 冇簡介（新） | 手機 | 296 / 345 | 3 | 68.6 | 379（26） |
| 同上，最長真碟名 | 建議／手機 | — | 3 | 52 ／ 20 | 379，唔疊 |
| 有簡介 | 手機 | 334 / — | 3.9（S-974：之前 4） | 0.3 | 378（36） |
| 冇簡介／有簡介／Favourites + 簡介 | 建議 | 冇變 | 4.8 / 4 / 3 | 7.9 / −3.9 / 46.8（同上一份） | 330 / 378 / 427 |

- lede「歌號 y 309 → 原本嗰隻碟 y 358」、tag「落 49」「3 行」同量度一致；tag 數字由 `HV_INFO_EXTRA`／`HV_BOOK_ABOVE` 讀（S-976 tag 部分）。
- 截圖：`/tmp/claude-0/s/224386282039/scratchpad/hv3-qa/{noteGrid-head.png,s977-card0.png,s977-card1.png,app-rule-fav-paused.png}`、`cells-base/`、`cells-head/`（唔入 repo）

AC-3／4／5／6／7／9／10／11：今次 diff 只掂 `infoParts()` 原本嗰隻碟條件、`infoExtraDrop`、`bookAboveSteps`、1 個新常數（`HV_FAVOURITES_SONG_FROM`）、2 格新格、tag 同 lede；其他格 bytes 一樣，引用上一份結果。

## Hard Gates
all pass

## Findings
設計稿冇 🔴／🟡。
### 🟡 W-178 app T-093e：Favourites 冇簡介，歌詞疊原本嗰隻碟 → CUI-0004（屬 `player-booklet`，唔 block 呢個 commit）
- L1: D203、D231；Design Source 9a114c5 兩格新格
- L2: app 規則套設計稿幾何（`probe/app-rule.html`）：直身欄頂 330 對原本嗰隻碟 y 330–366（x 74–228，欄 x 185 起）疊 36；長碟名弧線行疊 41（手機 35）
- L3: `creditsLowered` 要有簡介；`aboveFor`／`plainForInfo` 冇簡介即返原本版面，但 `SongLines` 照畫 origin
### 🟢 / Observation
- S-979 `noteAt: 'below'` 只喺 `infoParts()` 睇；而家冇相關格（backlog）
- S-975、S-976（`noteDy` 唔跟字級）照舊，唔 block

## 建議補測
- none（設計稿）；app：`bookletClearance.test` 加 `(note=false, origin=true)`（CUI-0004）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-home-view
commit: 9a114c5
status: pass
next_action: proceed（main agent commit QA／review／ticket 檔）；CUI-0004 交 T-093e app session（invoke_developer），T-093e PR 入 develop 前要修
blocking: []
non_blocking: [S-975, S-976, S-979]
external_blocking: [W-178 / CUI-0004（player-booklet，origin/feature/t-093e-square-booklet）]
ledger_freeze: mockup-home-view S1 @ 9a114c5（plan + 6 個 scope 檔）
files_written:
  - .proj-docs/qa/2026-12-12_19-15_qa_mockup-home-view.md
  - .proj-docs/reviews/2026-12-12_review_S-977_homeview-favourites-origin.md
  - .proj-docs/qa/tickets/pending/0001-0200/CUI-0004.md
  - .proj-docs/qa/plans/mockup-home-view.md（加 AC-12）
  - .proj-docs/qa/verification-ledger.tsv
context: "設計稿：Favourites 冇簡介 原本嗰隻碟 358、弧線 3 行、欄頂 379，唔疊；build 可重現、0 error、其他格冇變。app T-093e 嘅 creditsLowered 要有簡介，Favourites 冇簡介會疊（CUI-0004）。"
```
