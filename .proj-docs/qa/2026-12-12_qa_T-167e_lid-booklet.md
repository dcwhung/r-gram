# QA — T-167e 歌書喺機蓋（Duo 打開・直）— 2026-12-12 — S1

- Tier: T2 | Commit: b41787a（branch `feature/t-167e-lid-booklet`；base `git merge-base HEAD origin/develop` = bfd8283）| Verdict: ❌ fail（CUI-0002）
- Ledger: SKIP 30 / REVERIFY 4（`player-booklet`、`player-core`、`player-foundation`、`player-holding`）/ UNCOVERED 6（`app/{LidBooklet.tsx,LidFrame.tsx,lidView.ts,lidBooklet.css,OpenPortraitBooklet.test.tsx}`、`lyrics/rollLid.test.ts` → 全部屬 `player-booklet`，跟 CLAUDE.md 鏈表）/ IGNORED 3
- Plans：4 份各加一行 T-167e；凍結 `player-core`、`player-holding`、`player-foundation`；`player-booklet` 唔凍結（CUI-0002）

## Runs

| Command | Result |
|---------|--------|
| `npm run lint` | ✅ |
| `npm run typecheck` | ✅ |
| `npx vitest run --project @r-gram/player --coverage --coverage.include='src/**/*.{ts,tsx}'` | 343 files / 4247 tests ✅；All 98.69 / 94.29 / 98.69 / 99.42 |
| 改動檔覆蓋率 | lines 全部 100%；branch：`LidBooklet` 83.33（第 108 行 `updating`，S-944）、`BookletParts` 92.85（第 66 行，T-095 舊 code）、`rollLayout` 82.35（第 69–73 行，舊 code）；其餘 100% |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`（HEAD 同 develop worktree） | ✅ 兩邊 |
| 快照 `git diff origin/develop..HEAD -- '*.snap'` | 冇改 |

## 零改變（真 app，HEAD 對 develop build，Chromium `/opt/pw-browsers/chromium`，dpr 2，`reduce`，每邊 3 次；stub catalog：KOMOREBI 有時間標記、JUNTOS 冇時間標記、單曲第 4 首有簡介；收藏 = `singles-04`；`currentTime` 凍喺 10 秒）

- 手機 393×852：歌書有時間標記、冇時間標記、暫停直排、D203（♥ 碟單曲有簡介）：4 款 × 6 張同一 hash
- 打開・橫 876×612：歌書有時間標記、冇時間標記、暫停直排、D203：4 款 × 6 張同一 hash
- 0 page error；對外請求全部 stub，冇被擋

## 場景對設計稿（scratchpad harness：`HomeScene` + `DUO_OPEN_PORTRAIT` + 固定 `clock`、`OpenPortraitScene`；612×876 dpr 2；冇入 repo、已刪）

- 第 8／9／31／39／40／41 格同設計稿一致：漸變 7 個 stop（0/0.8 … 1/0）同 `LID_FADE` 一樣、`rect` 0–973 = 摺位 773 + 200、`pointer-events="none"`、stop 黑色；曲詞編監 x 618–853、y 278–409；弧線中心行 y 509（D203 549 = +40）、曲詞編監唔落；冇時間標記一欄由 y 432 開始（D203 都唔落，同設計稿）；冇歌單欄、冇左上黑字
- 長句：而家嗰句斷三行、最右 x 559；長句喺 −3…+3 各位置都冇 `<text>` 去到 x > 560，永遠唔到曲詞編監（x ≥ 618）
- 摺位：歌書開住、收返緊（Esc 後 80 ms）都冇；收埋先返嚟
- 過場（`no-preference`）：開 100 ms 漸變 opacity ≈ 0.5、`lid-fade-in`、`lid-info-in`、`booklet-line-fan` 跑緊；收 80 ms `lid-fade-out`、`lid-info-out`、`booklet-line-fold`。`reduce`：冇 animation，Esc 後 80 ms 已收埋
- Focus：開 = focus 入 dialog（「歌書：我永遠記得」）；Tab 兜：唱片夾 → i → MV → 播放模式 → 關閉歌書 → 收藏這首歌 → 唱片夾；Esc 收 → focus 返 i
- 㩒機蓋（lid 座標 900, 640）= 收歌書；㩒唱盤嗰截漸變（760, 880）唔收；MV 同播放模式掣照㩒得（`onMv`、`onMode`）；機蓋心形 → `onFavourite`；♥ 碟冇反應
- 已知差異（唔係 finding）：暫停直排中心 509 vs 設計稿 `columnRange` 約 540（Developer 決定 2，已交 T-167g 核對）；harness 資料（封面、簡介字、曲詞編監）同設計稿唔同

## Hard Gates

Tests ✅、Coverage ✅、Snapshot ✅、零改變 ✅；No blocking finding ❌（CUI-0002）。PWA gate no（冇改 SW、manifest、build、更新邏輯）；Security／Performance n/a

## Findings

### 🟡 CUI-0002 打開・直歌書開住時，旋鈕仍然接 pointer（㩒落 = 開揀碟、收歌書）
- L1：Plan T-167e「旋鈕同 ♥ 碟歌書開住時唔郁（跟手機，用戶 2026-12-12）」；`plans/player-booklet.md` AC-3（旋鈕喺暗層下面，㩒唔到）
- L2：harness `knob.cjs`：打開・直旋鈕中心 `elementFromPoint` = `circle / 選擇唱片`，滑鼠 click 同 touch tap 都出 `handler onTurnStart`；手機同一位置 = `booklet-veil`，淨係收歌書。♥ 碟打開・直冇 handler
- L3：機蓋漸變 `pointer-events="none"`、唱盤冇暗層；`Knob` 嘅 `covered` 淨係 `tabIndex -1` + `aria-hidden`，`useKnobGesture` 照掛 → `openDiscChange`（`stageReducer.ts:112-117`）`overlay: null`

## 建議補測

- `OpenPortraitBooklet.test`：歌書開住時 `pointerDown`／`pointerUp` 旋鈕 → `onTurnStart` 冇被叫（CUI-0002 一齊）

截圖：`/tmp/claude-0/s/224386282039/scratchpad/t167e-qa/shots/`（`zero-*`、`sbs-*`（左設計稿右 app）、`app-*`、`long-*`、`m-*`（過場）、`knob-*`）

```handoff-receipt
from: quality-assurance
stage: S1
status: fail
chains: player-booklet (REVERIFY + UNCOVERED, not frozen), player-core, player-holding, player-foundation (REVERIFY, frozen)
frozen: S1 @b41787a — player-core, player-holding, player-foundation
tickets: CUI-0002 (🟡, Frontend Developer)
next_action: invoke_developer
context: T-167e lid booklet matches mockup cells 8/9/31/39/40/41; phone + open landscape pixel-identical to develop; snapshots unchanged; full player suite green. Fail only on CUI-0002: knob still takes pointer while lid booklet open (user decision 2026-12-12 says inert). After fix, re-run S1 for player-booklet (and player-dial if Knob changes).
```
