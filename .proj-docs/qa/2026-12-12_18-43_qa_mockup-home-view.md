# QA — mockup-home-view（T-093e 歌書行數同直身欄跟單曲簡介，42688a3 + f4cc1d4）— 2026-12-12 — S1
- Tier: T1 | Commit: f4cc1d4（42688a3 + 次序改返跟 app）| Verdict: ✅ pass
- 上一份：`.proj-docs/qa/2026-12-12_16-22_qa_mockup-home-view.md`（3f6e0d2，pass）
- Ledger（`impact --since c7e1866` = `merge-base HEAD origin/develop`）: SKIP 30 / REVERIFY 1（`mockup-home-view`：`src/template.html`、`index.html`）/ UNCOVERED 0
- Plan：沿用 `.proj-docs/qa/plans/mockup-home-view.md`，加 AC-11（用戶 2026-12-12 決定）同掃描做法
- Review：`.proj-docs/reviews/2026-12-12_review_T-093e_homeview-note-rows.md`（100）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only c7e1866 HEAD` | 2 個檔：`_mockups_/home-view/{index.html,src/template.html}`（AC-1） |
| `git diff --quiet c7e1866 HEAD -- _mockups_/home-turntable _mockups_/iphone-duo apps packages` | exit 0 |
| `(cd _mockups_/home-view && python3 src/build.py) && git diff --exit-code …/index.html` | 369 KB，exit 0（42688a3、f4cc1d4 都試過）（AC-2） |
| Playwright normal + `reducedMotion: reduce`（Chromium `/opt/pw-browsers/chromium`） | 0 console error／warning、0 pageerror、0 request fail（AC-8） |
| 格對比 base（`origin/develop` c7e1866）vs f4cc1d4，先移走 4 格新格 | 76 / 76：只有 #59 自動示範唔同；其餘 75 格 bytes 一樣 |
| #59 對照（base 對 base） | md5 唔同 → 自動示範本身唔穩定，同今次改動無關 |
| 42688a3 vs f4cc1d4（80 格） | 只有 #61、#62（兩格 Favourites 新格）唔同 = 次序改動，其他一樣 |
| 新格 | 「單曲簡介」組多 4 格：歌書弧線 + 簡介、直排 + 簡介（暫停）、Favourites + 簡介弧線、Favourites + 簡介直排 |

### AC-11 量度（設計單位；左上 y 已計 `HV_INFO_DY`）
| 情況 | 左上（簡介／歌號行／原本嗰隻碟） | 弧線上面行數 | 掃成段捲動最細間距（em box） | 直身欄頂 | 欄頂同左上間距 |
|------|------|------|------|------|------|
| 冇簡介（基準） | 歌號 309 | 4.8 | 7.9 | 330 | 13.9–52（各格） |
| 有簡介 | 309 / 357 / — | 4 | −3.9（t 39.4，截圖字形唔疊，約 5 px） | 378 | 24.4 |
| Favourites + 簡介 | 309 / 357 / 406 | 3 | 46.8（原本嗰隻碟短；歌號行喺上面） | 427 | 13 |
| 手機字級：有簡介 | 296 / 334 / — | 4（> 冇簡介嘅 3.9） | 0.3 | 378 | 42.5 |
| 手機字級：Favourites + 簡介 | 296 / 334 / 383 | 3 | 30.6 | 427 | 36 |

- 次序（f4cc1d4）：簡介 → 歌號行 → 原本嗰隻碟，同 Functional Spec D202／D203、app `SongLines.tsx`（`lineY + info.origin.belowTrack`）、`square.ts` `origin.belowTrack` = round(30 × 36 / 22) = 49 一致。
- 截圖：`/tmp/claude-0/s/224386282039/scratchpad/hv2-qa/noteGrid-{base,head,final}.png`、`worst-*.png`、`cells-{base,final1,head,final}/NNN.png`（唔入 repo）

AC-3／4／5／6／7／9／10：今次 diff 只掂 `infoParts()` 歌號行／原本嗰隻碟、歌書行數（`rollApply`、靜態弧線）、直身欄頂（`plainLayoutFor`）、2 個新 `HV_*` 常數（AC-7 守住）、4 格新格同 lede；其他格 bytes 一樣，引用上一份結果。

## Hard Gates
all pass

## Findings
冇 🔴／🟡。W-177（42688a3 次序同 D203 唔一致）已喺 f4cc1d4 改好，已驗。
- Observation：S-974–S-978（見 review），唔 block。

## 建議補測
- none（設計稿）；app 淨空測試跟 S-975、S-977、S-978 喺 T-093e 做

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-home-view
commit: f4cc1d4
status: pass
next_action: proceed（main agent commit QA 同 review 檔，PR 入 develop）
blocking: []
non_blocking: [S-974, S-975, S-976, S-977, S-978]
ledger_freeze: mockup-home-view S1 @ f4cc1d4（plan + 6 個 scope 檔）
files_written:
  - .proj-docs/qa/2026-12-12_18-43_qa_mockup-home-view.md
  - .proj-docs/qa/plans/mockup-home-view.md（加 AC-11 同掃描做法）
  - .proj-docs/qa/verification-ledger.tsv
context: "HomeView 歌書：有簡介弧線上面 4 行、Favourites + 簡介 3 行；直身欄頂 378／427；左上次序跟 app（簡介 → 歌號行 → 原本嗰隻碟）。build 可重現、0 error；76 格對比只有自動示範（本身唔穩定）唔同。"
```
