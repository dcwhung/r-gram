# QA — mockup-home-view（T-093b 版本掣上移，ec30503）— 2026-12-12 — S1
- Tier: T1 | Commit: 3f6e0d2（ec30503 + merge origin/develop）| Verdict: ✅ pass
- 上一份：`.proj-docs/qa/2026-12-11_01-09_qa_mockup-home-view.md`（b66ef08，pass）
- Ledger（`impact --since dca09e7` = `merge-base HEAD origin/develop`）: SKIP 30 / REVERIFY 1（`mockup-home-view`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 1
- Plan：沿用 `.proj-docs/qa/plans/mockup-home-view.md`，加 AC-10（用戶 2026-12-12 決定）同格對比做法
- Review：`.proj-docs/reviews/2026-12-12_review_T-093b_homeview-update-pill.md`（100）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only dca09e7 HEAD` | 2 個檔：`_mockups_/home-view/{index.html,src/template.html}`（AC-1） |
| `git diff --quiet dca09e7 HEAD -- _mockups_/home-turntable _mockups_/iphone-duo apps packages` | exit 0 |
| `(cd _mockups_/home-view && python3 src/build.py) && git diff --exit-code …/index.html` | 366 KB，exit 0（AC-2） |
| Playwright normal + `reducedMotion: reduce`（Chromium `/opt/pw-browsers/chromium`） | 0 console error／warning、0 pageerror、0 request fail |
| 格對比 base（`origin/main` = ec30503^ 嘅 home-view）vs head，76 / 76 格 | bytes 唔同：#71–#74（版本掣 4 格）+ #59 自動示範；其餘 71 格 bytes 一樣 |
| #59 對照（base 對 base、head 對 head 各載兩次） | 四次 md5 全部唔同 → 自動示範本身唔穩定，同今次改動無關（diff 冇掂 loopDemo；`update: true` 只喺 4 個 updateDemo） |

### AC-10 版本掣（頁內 `getScreenCTM` 換算設計單位 + `elementFromPoint`）
| 格 | 掣框 x / y | 感應範圍 | 命中測試 |
|----|-----------|---------|---------|
| A 主頁 | 883.6–1016 / 8–66 | x 883.6–1080，y −24–98（畫面內 0–98） | (950,37)、(950,96) = update；(950,100) 唔係 |
| B 拎住另一隻碟 | 同上 | 同上；細唱片機 `back` y 150–350 | (950,160)、(960,155) = back → 兩者隔 52，冇重疊 |
| C 歌單開住 | 同上（`pointer-events="none"`） | 冇 `data-hit="update"` | 全部點 = `closelist`（暗層） |
| D 字母盤開住 | 同上 | 同 A | 同 A |

- 掣右邊 1016，右上螺絲（1040, 40, r 11）左邊 1029 → 隔 13，同 lede／常數註解一致。版本掣閃動 `versionGlow`（normal），RM `none`（上一份 C4，今次冇改）。
- 截圖：`/tmp/claude-0/s/224386282039/scratchpad/hv-qa/update-cells-{base,head}.png`、`cells-{base,head}/NNN.png`、`cell059-base-head.png`、`loop-{b1,b2,h1,h2}.png`（唔入 repo）

AC-3／4／5／6／7／8／9：今次 diff 只掂 `updateButton()`、一個新 `HV_*` 常數（AC-7 守住）同 lede；其他格 bytes 一樣，引用上一份結果。

## Hard Gates
all pass

## Findings
冇新 finding。
- Observation：S-959（感應範圍蓋住右上螺絲，屬用戶決定）、S-960（lede 口語，同其他 lede 一致）、S-961（app `updateBox` square 版面跟進，T-093b）— review 已記，唔 block。

## 建議補測
- none（設計稿）；app 測試跟 S-961 喺 T-093b 做

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-home-view
commit: 3f6e0d2
status: pass
next_action: proceed（main agent commit QA 檔，PR 入 develop）
blocking: []
non_blocking: [S-959, S-960, S-961]
ledger_freeze: mockup-home-view S1 @ 3f6e0d2（plan + 6 個 scope 檔）
files_written:
  - .proj-docs/qa/2026-12-12_16-22_qa_mockup-home-view.md
  - .proj-docs/qa/plans/mockup-home-view.md（加 AC-10 同格對比做法）
  - .proj-docs/qa/verification-ledger.tsv
context: "HomeView 版本掣上移 72（掣框 y 8–66、右 1016，感應範圍 y ≤ 98，同細唱片機頂 150 隔 52）；歌單開住冇感應範圍；build 可重現、0 error；76 格對比只有 4 格版本掣變（另 #59 自動示範本身唔穩定）。"
```
