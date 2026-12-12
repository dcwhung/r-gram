# QA — T-093d HomeView 弧線歌單同上下撥預覽 — 2026-12-12 — S1

- Tier: T1 | Commit: 28ef674（branch `feature/t-093d-square-list`；base `git merge-base HEAD origin/develop` = 250acf3）| Verdict: ✅ pass
- Ledger: SKIP 29 / REVERIFY 4（`player-list`、`player-foundation`、`player-home` 行 S1；`duo-integration` 係 S2 journey，因 `HomeScene.tsx` STALE，留 UAT／S3）/ UNCOVERED 5（`app/{skipOver.tsx,HomeSceneSquareList.test.tsx}`、`arc-list/{SkipWash.tsx,veilPath.ts,SkipPreviewSquare.test.tsx}` → 按 CLAUDE.md 入 `player-list`）/ IGNORED 3
- Plans：3 份各加一行 T-093d（沿用）；3 條鏈凍結 @28ef674

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | ✅（ESLint + Prettier） | — |
| `npm run typecheck` | ✅ | — |
| `npx vitest run --project @r-gram/player --coverage --coverage.include='src/**/*.{ts,tsx}'` | 353 files / 4500 passed、6 skipped、2 todo（T-093e／f 未做，明文） | 141 s |
| 改動源檔覆蓋率 | `SkipWash`、`veilPath`、`skipOver`、`ArcParts`、`SkipLayer`、layouts 100%（skipFull 冇列）；`SkipPreview.tsx` lines 100／branch 91.7；`HomeScene.tsx` lines 100 | — |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`（HEAD、`origin/develop` 250acf3 worktree） | ✅ 兩邊 | — |

## 零改變（真 build HEAD 對 develop；Chromium `/opt/pw-browsers/chromium`，dpr 2，觸控，`reduce`，stub catalog，每邊 3 次）

- 狀態：home、弧線歌單開住、撥緊（播第 1 首 → 碟面向上拖 40 px、按住截圖；預覽 3 行出咗）
- 393×852、426×612、612×876、876×612、544×544 × 3 狀態 = 14 組（393×852 swipe 先跑一次做 harness 驗證）：每組 dev／head 有 byte-identical 一對，兩邊自己亦有相同一對；DOM：冇 `skip-over` 層、壓暗原位（`inplace`）；0 page error
- 544×544 照出手機版（square 未接入 App，T-093g）

## 臨時接入 SQUARE（scratch worktree 改 `sceneLayout` + `useModeFocus`；唔 commit，已刪 worktree）

- 544×544：歌單開住 listbox 1；撥緊 `data-skip="wash"` 喺 `skip-over` 入面、`fill-opacity` 0.62、d `M0 0H1080V1080H0z` + 壓碟窿 (575, 640) r 41.2；畫面 box 0–544 × 0–544 → 蓋住三粒細掣（x 25–78）、左上資訊、旋鈕（y 440–517）；`skip-over` 喺 `data-anchor="top"` 後面
- 530×544：`skip-over` `translate(0 28.53)`、d 由 `M0 -28.5` 起 → 畫面 0–544 全高壓暗（S-966 嘅延伸高度實機核對咗）
- 對設計稿 `_mockups_/home-view/index.html` 格「歌單（㩒碟面）」「上下首：喺碟面上下撥」（`#prevNextGrid` 向上撥兩格）：成個舞台壓暗、細掣／資訊／旋鈕／唱臂一齊暗、碟心留窿、預覽行喺碟左邊，一致；行數差異係 stub catalog（3 首）

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/t093d-qa/`（`shots/`；冇入 repo）
- `duo-integration`（S2）STALE（`HomeScene.tsx`；`deviceClass.ts` 承接 T-093a）：S1 唔做 journey；手機／Duo 尺寸已 byte-identical，下次 UAT／S3 重新 freeze

## 建議補測
- none（改動源檔 lines 100%；S-966 已由今次 530×544 實機核對，整格測試可喺 T-093g 截圖格跟）

```handoff-receipt
agent: quality-assurance
task: T-093d
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_T-093d_square-list.md
tickets: none
context: player-list / player-foundation / player-home re-frozen @28ef674 (skipOver, SkipWash, veilPath, HomeSceneSquareList.test, SkipPreviewSquare.test join player-list); 4500 player tests green (6 skip/2 todo by design); real builds byte-identical vs develop for home/list/mid-swipe on 5 viewports; temp SQUARE wiring 544x544 + 530x544 shows stage-wide 0.62 wash over buttons/info/knob incl. extra height, matches mockup; duo-integration S2 left for UAT
```
