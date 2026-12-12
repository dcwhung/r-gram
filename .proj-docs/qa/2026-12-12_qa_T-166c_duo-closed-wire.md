# QA — T-166c Duo 闔上・直接入 App — 2026-12-12 — S1

- Tier: T2（S1）| Branch: `feature/t-166c-duo-closed-wire` | Commit: `c665caa`（code `5ca227d`）| Verdict: ✅ pass
- Ledger（base `1587796` = `git merge-base HEAD origin/develop`）: SKIP 28 / REVERIFY 4（player-core、player-foundation、player-mv、player-startup）/ UNCOVERED 6 → 入鏈：`app/sceneLayout.ts`、`app/AppClosed.test.tsx` → player-core；`components/tv/tvPlacement.ts`、`components/tv/TvFit.test.tsx`、`app/useTvRisen.test.ts` → player-mv；`components/flag/FlagCanvasScene.test.tsx` → player-startup / IGNORED 3。Freeze 之後 `impact` 淨低 `stage/fitPaneStage.test.ts` UNCOVERED：個檔已刪除（併入 `fitStage.test.ts`），ledger 冇呢行，屬 `impact` 將刪除檔當新檔，唔使處理
- Plans: `plans/player-core.md`、`plans/player-mv.md`（scope 加新檔）、`plans/player-foundation.md`、`plans/player-startup.md`（各加 2026-12-12 T-166c 一行）| Review: `reviews/2026-12-12_review_T-166c_duo-closed-wire.md` 100

## Runs

| Command | Result | Time |
| --- | --- | --- |
| `npm run lint` | exit 0（eslint + prettier） | ~1 min |
| `npm run typecheck` | exit 0 | ~1 min |
| `npx vitest run --project @r-gram/player` | 329 files / 3952 tests 全綠 | 105 s |
| `vitest --coverage`（改動源檔，相關 10 個測試檔／資料夾） | lines 100%、branches 92.6%（全部 ≥ 80%） | ~40 s |
| `npm run build -w apps/player`（HEAD 同 develop worktree，`VITE_CATALOG_URL` 指 stub） | exit 0；precache 17 項 | ~1 min |
| `git diff origin/develop HEAD -- apps/player/src/app/__snapshots__/` | 冇改 | — |
| Playwright（scratchpad `t166c-qa/`；Chromium `/opt/pw-browsers/chromium`；catalog stub 有「We Are RubberBand (Greatest Hits)」「RubberBand Concert #1 (Live)」；對外 request 全部 abort；每邊每格影 3 次搵 byte 一樣嘅一對） | 見下 | ~25 min |

### 瀏覽器結果

- 393×852 dpr 3（主頁、弧線歌單、播緊、歌書、MV 電視）同 Preload 載入中／失敗：develop 對 HEAD byte 一樣
- 876×612 dpr 3、1920×1080（同上五個狀態）：byte 一樣；Preload 淨係旗幟同 logo 區唔同（876：x 313–558、y 94–378），訊息、重試掣、底部文字不變 = W-171（用戶 2026-12-12 接受）
- 426×612、466×678 觸控 dpr 3，17 格逐格對設計稿闔上・直（`sbs-*.png`）：Preload 同失敗、主頁、弧線歌單、播緊、♥、歌書有時間標記／冇時間標記、向上撥預覽、MV 電視播緊／靜音、長歌名 + 泊位唱臂、拎住最長碟名兩隻（成個顯示、唔撞細唱片機）、播緊最長碟名、Favourites：版面同設計稿一致（只係 stub 資料唔同）
- 歌書播到第 11 行：上下各 3 行（426、466 都係），同設計稿一樣
- 長歌名第二行右邊 256.9 單位（≤ 400）；♥ 同唱臂唔重疊。電視感應範圍：426×612 ▶ ❚❚ ■ 43.98 px、旋鈕 51.5 px；466×678 48.1／56.4 px；五個冇重疊
- 減少動態：全部截圖用 `reduce`；電視最終位置同正常動態一樣。轉機 426×612 → 612×426（「請打直」、舞台 inert）→ 876×612（兩屏）→ 426×612：播放時間繼續行、歌書、歌單（3 首）、MV（片繼續播，`tv--risen tv--resumed` 唔再升起）都保留；focus 返歌書掣／歌單／「MV 電視」。console／pageerror：0

## Hard Gates

all pass（PWA gate：冇改 SW、manifest、更新邏輯、build 設定；Security／Performance：n/a）

## Findings

### 🟢 / Observation

- Observation：426×612 闔上・直 ▶ ❚❚ ■ 感應範圍 43.98 px，唔係 44.00：1080 × 1552 舞台喺 426×612 按高度縮（612 ÷ 1552 = 0.39433 < 426 ÷ 1080），舞台實闊 425.84 px。`hitSizeUnits` 用 `viewportPt` 426 計 44pt，符合 AC-5「以基準闊度計」嘅做法；設計稿同一格用同一條公式，所以都係 43.98。差 0.02 px，唔 block
- Observation（環境，同 T-166a／b）：同一個 build 重影會出兩款紋理像素，所以每邊影 3 次再搵 byte 一樣嗰對

## 建議補測

- none（`AppClosed.test`、`TvFit.test`、`FlagCanvasScene.test`、`useTvRisen.test` 已鎖住闔上・直舞台、電視擺位、44pt 同轉機保留）

```handoff-receipt
protocol: 1
status: pass
stage: S1
ledger: "freeze player-core S1, player-foundation S1, player-mv S1, player-startup S1 @ c665caa"
hard_gates:
  tests: pass
  coverage: pass
  no_blocking_finding: pass
  pwa_update: n/a
  security_data: n/a
  performance: n/a
next_action: commit_qa_docs
next_agent: main
branch: "feature/t-166c-duo-closed-wire"
blockers: none
context: "T-166c S1 pass。手機 393×852 同打開・橫 876×612／1920×1080 像素不變（打開・橫 Preload 旗幟 = W-171 已接受）；闔上・直 426×612、466×678 17 格對設計稿一致；轉機保留狀態同 focus。冇 CUI ticket；2 條 Observation。"
```
