# QA — T-121 左上資訊同㩒碟面（D127–D130）＋ 黑膠碟靜止層共用一張圖（disc-render-cost）— 2026-12-02 — S1（兩條合併驗）

- Tier: T2 + T1 | Commit: A `feature/t121-info-list` `e044679`、B `fix/disc-render-cost` `d3e8566`（base 都係 `27d963d`）；喺 scratch clone 由 main `bd5d138` `merge --no-commit` 兩條（自動合併、冇 conflict），ledger `verified_commit` 記 `e044679+d3e8566`，hash 用合併後嘅檔 | Verdict: **✅ pass**
- 基準：FS v1.14 D127–D130；TS v1.12「左上資訊與按碟面」；Plan v1.11 T-121；設計稿 `_mockups_/home-turntable/src/template.html` 第 21 版補二（`openList()`、`panel-collapse`、`EQ`、`T.noLyrics`、`T.elapsedTotal`）；主 session 決定：歌書開住、新嗰首冇歌詞，ⓘ 照㩒得收返；用戶 iPhone「轉碟有少少頓」；review `reviews/2026-12-02_12-22_review_T-121.md`（連覆核 100；W-077、S-310、S-311 closed）、`reviews/2026-12-02_12-23_review_disc-render-cost.md`（100；S-307、S-308 backlog）
- Ledger（合併 tree，`impact --since bd5d138`）: REVERIFY 7（`player-home`、`-list`、`-holding`、`-core`、`-dial`、`-foundation`、`-booklet`）/ UNCOVERED 15 → home 3、list 6、holding 1、core 5（見 plans）；6 個刪走嘅檔（`useListFloating*`、`ArcColumnGhosts`、`arcFloat*`、`useArcFloat`）由 ledger 拎走。freeze 後 `status` 淨係 `player-pwa`（`bf5c8ec` 起已經 STALE，同今次無關）。Plans：7 份各加一行（list AC-13 取代 AC-7 飄落；home AC-20；holding AC-17；core AC-20；dial、foundation、booklet 註明改動）；`player-home`、`player-core` 已經超過 40 行，建議下次整理

## Runs（證據：`/tmp/claude-0/-home-user-r-gram/acff8cc1-40eb-514e-8a3f-b8e552922449/scratchpad/qa-t121/`；只連 `127.0.0.1`／本機 `file:`，被擋 0、page error 0）
| Command | Result | Time |
| --- | --- | --- |
| 合併 tree：`npm run lint` / `typecheck` / `coverage` / `build -w apps/player` | exit 0 / 0 / 0 / 0；279 檔 3547 / 3547；98.54 / 93.82 / 98.46 / 99.36；新檔 100 % stmts；precache 16 | 5 分鐘 |
| QA build × 3（合併 0.1.0／0.1.1、main）+ PWA gate `pwa.cjs` | exit 0 × 3；precache 名單同 main 一樣；SW、precache 16、離線重開、版本掣 → 0.1.1：11 / 11（最後一項係 T-115 專用 fixture，唔適用） | 2 分鐘 |
| `t121.cjs` × 4（393 × 852 59／34、1280 × 800；normal + `reduce`） | 52 / 52 | 6 分鐘 |
| `strip.cjs`、`look.cjs`、`bench.cjs` × 2（3 輪）、`drag2.cjs` × 2、`hub.cjs` | 見下 | 20 分鐘 |

## 驗收
| 項目 | 結果 | 證據 |
| --- | --- | --- |
| D127 㩒碟面 | ✅ | 有歌單欄：`held-collapse` → 約 240 ms 後先有 listbox（量到 267 ms，連 click）；淺色層收起期間 1 → 0.59 → 0.20（W-077）；開場 `arc-fade-in` 300、`arc-frame-out` 300、`arc-line-fan` 340 遲 60（同設計稿）；focus 入 listbox。`reduce`：17 ms 開、冇動畫。逐格對設計稿 `#live`：`shots/tap-disc-strip.png`（393 同 1280） |
| D128 ⓘ | ✅ | 冇歌詞嘅歌：`aria-disabled="true"`、名「歌書：歌詞及創作人員（此曲沒有歌詞）」、㩒唔開；有歌詞 = 照用。例外：歌書開住（第 9 首）自動下一首去冇歌詞嘅第 10 首 → 歌書跟住、ⓘ `aria-disabled="false"`、㩒 = 收返，收咗先變灰 |
| D129 音量條 | ✅ | 播緊 3 條 `eq-bounce` running；未播、暫停、字母盤開住 = 0；`reduce` 播緊都 0 |
| D130 時間 | ✅ | 續播（未播）「第 07 首 · 0:41 / 4:31」（記錄嘅長度）；播緊「第 07 首 · 0:42 / 5:00」（真長度）；記錄冇長度 =「第 07 首 · 0:41」 |
| T-062 續播 | ✅ | 重開：`play()` 0 次、`mediaSession.metadata` null，第一下先播 |
| T-120 | ✅ | 字母盤開住㩒碟面 = 只收字母盤，冇歌單、歌單欄仲喺度 |
| T-118／T-119 壓碟副本（`SpindleUnder` 搬咗檔） | ✅ | 轉碟、字母盤開住時有 `spindle-under`、真壓碟 `data-concealed`；收埋後兩樣都冇（normal、`reduce`） |
| 樣冇變（main 對合併，動畫停喺 0） | ✅ | 黑膠（KOMOREBI）、圖案碟（FRANK EP）、Favourites、細唱片機 × 393／1280：碟範圍平均差 ≤ 0.38 / 255、> 8 嘅像素 ≤ 0.16 %、最大 27；細唱片機 ≤ 48（縮細）；全圖最大 135 = 左上時間字（D130，應該變）。`shots/look/`、`look-diff.json` |

## fps（rAF，Chromium dpr 2，每格 3 輪；min–max fps／最差 p95／最慢一格 ms）
| Viewport | 場景 | main `bd5d138` | 合併 |
| --- | --- | --- | --- |
| 393 × 852 | 字母盤開住連換 6 隻碟 | 42.6–48.3 / 50 / 66.7 | 56.9–58.2 / 33.3 / 50 |
| 393 × 852 | 字母盤開、拖、收 | 52.0–54.5 / 33.4 / 66.7 | 56.5–56.7 / 16.8 / 133.3 |
| 393 × 852 | 播緊 | 59.7–60 / 16.8 / 33.4 | 59.7–60 / 16.8 / 33.4 |
| 1280 × 800 | 連換 6 隻碟 | 34.0–37.4 / 50.1 / 83.4 | 55.2–56.0 / 33.3 / 66.6 |
| 1280 × 800 | 開、拖、收 | 42.7–46.5 / 50 / 83.3 | 52.0–55.4 / 33.4 / 133.3 |
| 1280 × 800 | 播緊 | 59.3–60 / 16.8 / 49.9 | 60 / 16.7 / 16.8 |

`drag2.cjs`（同一頁拖兩次）：合併版第一次拖去到圖案碟嗰陣有**一格** 117 ms（之後 ~450 ms `vinyl-layer` 轉做 `blob:`），第二次 0 格 > 60 ms；main 每次都有 3–13 格 67–167 ms。

## Findings
- 冇 🔴 / 🟡。冇 CUI ticket。🟢 / Observation：
- S-313（🟢，backlog；編號撞咗請改）圖案碟嘅靜止層要第一次出現先光柵化：第一次轉去 EP 嗰下有一格約 117 ms（Chromium）。建議 Preload 期間兩款碟都 `prepare()`，咁第一次轉碟都唔頓。真機睇（U-24）
- Observation：`ArcLine` 嘅 `transform-origin` 要高身 iPhone（WebKit）真機睇（review 已提）；歌書開住而首歌冇歌詞，ⓘ 名講「（此曲沒有歌詞）」但照㩒得（主 session 決定）。S-307、S-308、S-312：review backlog
- 建議補測：none（S-313 如果改，加「Preload 後兩款碟都已經係 PNG」）

## CLAUDE.md 鏈表要改（main session 改）
- `player-list`：`src/app/{listView,DiscFace,discFace.css,useListOpener,useListEntrance,TopLists}`，描述「由歌單欄飄落 LIST_FLOAT」→「㩒碟面先收歌單欄再打開（D127）」；`player-home` 加 `app/SpindleUnder`、`info-block/EqBars`
- `player-dial`：`useDiscSliding` → `useHubLayer`；`player-holding`（`ColumnParts`）、`player-core`（`vinylLayer*`、`VinylLayer`）路徑已涵蓋

```handoff-receipt
from: quality-assurance
stage: S1
tasks: [T-121, disc-render-cost]
status: pass
hard_gates: { tests: pass (merged 3547/3547), coverage: pass (98.54 stmts; new files 100), no_blocking_finding: pass, pwa_update: pass (precache names unchanged; SW A->B update 11/11), security_data: n/a }
findings: { critical: [], warning: [], suggestion: [S-313 backlog], observation: 2 }
frozen: [player-home, player-list, player-holding, player-core, player-dial, player-foundation, player-booklet] @e044679+d3e8566 (hashes of main bd5d138 + both branches)
next_action: main agent commits .proj-docs/qa/** (7 plans + ledger + report), updates the CLAUDE.md chain table, merges both branches (clean octopus merge in scratch). Owner checks on the iPhone (U-24): disc changes no longer stutter, list fan on a tall iPhone. No push before the owner wants a deploy
report: .proj-docs/qa/2026-12-02_12-56_qa_T-121_disc-render-cost.md
context: "Merged build, 393x852 + 1280x800, normal/reduce: D127 collapse 240 ms with the scrim, booklet-style opening, D128-D130, T-062/T-120 intact, look unchanged (disc mean diff <= 0.38/255); fps 6 changes 45 -> 58 (393), 36 -> 56 (1280); one 117 ms frame the first time the picture-disc layer is drawn (S-313)."
```
