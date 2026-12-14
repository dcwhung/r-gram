# QA — P1 播放端 backlog 批次 — 2026-12-14 — S1
- Tier: T1（行為修正 + refactor，淨改 `apps/player`）| Commit: `c2d9347`（ledger @`f9f98a4`：淨加 re-review 報告，code 同 `c2d9347` 一樣；base `5662c8a` = origin/develop）| Verdict: ✅ pass
- Items: B-138、B-137、B-127、B-026、B-096 ①、B-145（+ W-179）、B-139、B-146、B-150、B-153、B-155、B-168 ①③、B-152、B-169 ②
- Ledger: SKIP 22 / REVERIFY 9（player-pwa、player-mv、player-core、player-playback、player-holding、player-foundation、player-catalog、duo-integration、release-1.3.0）/ UNCOVERED 8（全部歸入現有鏈，見 Ledger）
- `duo-integration`（S2）、`release-1.3.0`（S3）STALE 留低：下次 UAT／發佈處理，唔喺 S1 重驗
- L1：backlog 舊版（`5662c8a:.proj-docs/backlog.md`）B-026、B-096 ①、B-138、B-145（用戶 2026-12-14「放大填滿」）；review `reviews/2026-12-14_review_P1-player-backlog.md`（95）＋ `…_re-review.md`（100，W-179）

## Runs
| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | pass（Prettier 乾淨） | 25s |
| `npm run typecheck` | pass | 15s |
| `npx vitest run --project @r-gram/player`（連 coverage） | 364 files / 4642 passed、6 skipped | 161s |
| 改動 25 個源檔嘅 coverage | 99.29 / 96.36 / 100 / 100（最低 `TrackGrid.tsx` branch 81.25%） | — |
| `npm run build -w apps/player` | pass（`dist/sw.js` 照出） | 12s |
| Browser（`vite preview`、localStorage seed catalog、DSF 1、滑鼠） | 0 pageerror／console error | ~3 min |

Browser 結果：

| 驗收 | 結果 |
|------|------|
| 「請打直」1280×1024、1600×1200（W-179／B-145） | SVG viewBox = 視窗，紙底同 `rs-grain` 幼紋 `width` = 1280／1600；底部 80px 帶亮度右邊 7 段 235.8–237.4，冇淺色帶；唱片機同資訊放大填滿 |
| 「請打直」1920×1080 | 唔出（闊 ÷ 高 1.78 ≥ `OPEN_LANDSCAPE_MIN_RATIO` 1.43 → `split`，跟 `deviceClass.ts`，正確） |
| MV 模糊層（B-096 ①）：手機 390×844、平板直 1024×1366、Duo 闔上 426×612、打開・橫 876×612、電腦 1920×1080、HomeView 544×544 | 6/6 `.tv-veil` `position: fixed`、rect = `[0,0,視窗闊,視窗高]`；1024×1366（舞台 x 128–896）同 1920×1080（舞台 x 188–1733）四角 `elementFromPoint` = `tv-veil`，兩邊模糊、冇接縫 |
| Duo 打開・直 612×876 | 冇 veil（`LidTv` `veil={false}`，設計如此） |
| Focus 圈（B-026）Tab：手機 390×844、電腦 1280×800 | 唱片夾 + 3 粒細掣 8/8：`:focus-visible`、`focus-ring` 係最後一個 child（畫喺上面）、`vector-effect: non-scaling-stroke`、`stroke-width: 2px`、`6px, 4px` 虛線 |

## Hard Gates
all pass（Tests、Coverage ≥ 80%、No blocking finding；PWA gate n/a：冇改 SW／manifest／build 設定，`idleReload` 淨改名同補測試；Security／Performance n/a）

## Findings
### Observation
- O-1 唱片夾 focus 圈係淺色（`rgb(245,243,238)`）虛線，同銀色唱片夾邊、米色圓標對比低（截圖 `focus-montage-x4.png`）；顏色係 B-026 之前已有，今次只改粗幼同位置，B-026 嘅 AC（2px、non-scaling、畫喺上面）已達。如要加強對比可另開 backlog
- O-2 B-138（暫停即寫續播位置）只以 unit（`resume.test.ts`）驗，冇做瀏覽器重開 app 核對
- O-3 S-995（review）：`.tv-veil` fixed 靠祖先冇 transform／filter，今次瀏覽器量度屬實，但冇 CSS 測試守住（backlog）

## 建議補測
- none（B-138、B-127 純邏輯已各有新 test；B-145 `rotateFit.test`、W-179 `RotateSvg.test` 已覆蓋）

## Ledger
- freeze S1：`player-pwa`、`player-mv`、`player-core`、`player-playback`、`player-holding`、`player-foundation`、`player-catalog`（plan 各加一行 2026-12-14 記錄；新檔 `FocusRing.tsx`、`metalButtonCss.node.test.ts` → core；`columnFonts.ts` → holding；`mvLabel.ts` → mv；`splitSize.ts` → foundation；`RotateSvg.test.tsx`、`useNeedsPortrait*` → pwa）
- 截圖（唔 commit）：`/tmp/claude-0/s/032881947908/scratchpad/qa-p1/`

```handoff-receipt
agent: quality-assurance
task: P1-player-backlog
stage: S1
status: pass
next_action: main_agent_commit_then_pr_to_develop
blocking_findings: 0
observations: O-1 (spindle focus ring low contrast, pre-existing colour), O-2, O-3
tickets: none
ledger: freeze player-pwa, player-mv, player-core, player-playback, player-holding, player-foundation, player-catalog @c2d9347; duo-integration S2 / release-1.3.0 S3 stale until UAT / release
context: lint/typecheck/player 4642 tests/build green; rotate notice 1280x1024 & 1600x1200 fills screen, grain width = viewport, no light band; MV veil fixed = full viewport on 6 layouts; Tab focus ring 2px non-scaling on top for spindle + 3 metal buttons
```
