# QA — T-095（電腦／平板橫向用 Duo 打開・橫分屏）— 2026-12-11 — S1
- Tier: T2 | Branch `feature/t-095-desktop-split` | Commit: d8d7a87 | Base: 06583ce（`git merge-base HEAD origin/develop`，develop 837c50e）| Verdict: ✅ pass
- Review: `reviews/2026-12-11_review_T-095_desktop-split.md`（100）
- Ledger: SKIP 24 / REVERIFY 5（player-core、player-list、player-booklet、player-foundation、player-skin）/ UNCOVERED 5（`SplitArcList` → player-list；`useModeFocus*` → player-core；`BookletVeil.test` → player-booklet；`PaneBackdrop.test` → player-foundation）
- player-pwa SKIP（`deviceClass`、SW、manifest、build 設定冇改）；其餘 SKIP 鏈 frozen @ ledger，冇重驗

## Runs
| Command | Result | Time |
|---------|--------|------|
| npm run lint | 綠 | — |
| npm run typecheck | 綠 | — |
| npx vitest run --project @r-gram/player | 324 files / 3747 tests 綠 | 146s |
| vitest --coverage（淨計 14 個改咗嘅 src 檔） | lines / stmts / funcs 100%；branches 最低 `SplitBooklet` 80% | — |
| npm run build -w apps/player | 綠 | — |
| `git diff origin/develop HEAD -- apps/player/src/app/__snapshots__/` | 0 行 | — |
| Browser `scratchpad/t095-qa/qa.cjs`（HEAD 同 develop worktree 各 build 一份，假 catalog，媒體 abort，SW block） | 見下 | ~8 min |

## Browser 結果（Chromium `/opt/pw-browsers/chromium`）
- 手機零改變：393 × 852 dpr 2 主畫面、歌單、歌書三格，HEAD 同 develop **逐像素一樣**（diff bbox = None）
- 六個闊度（1920×1080、1440×900、1180×820 touch、2560×1440 dpr2、3440×1440、876×612 touch dpr3）全部用 Duo 打開・橫分屏（有 `data-part="pane"`）；全部 context 冇 page error／console error
- 摺位：develop 3440 寬見到淺色帶，HEAD 填咗機面（`cmp-3440-hinge-dev-vs-head.png`）；歌單、歌書開住時摺位逐欄亮度「髮絲線」指標 ≤ 0.70／255（冇線），各得一塊 `arc-veil`／`booklet-veil`
- D221：㩒左屏 → 歌單收；喺左屏按住向上拖 240 px，第一行歌名位置不變（冇捲），放手收歌單
- 歌書：㩒暗咗嘅唱機（`booklet-veil`）→ 歌書收、focus 返 i 掣；Tab：播放掣 →「關閉歌書」（一次）→ ♥ → i → 觀看 MV
- 歌單 Tab：揀中嗰首 →「關閉歌單」（一次）→ 歌單 listbox，循環；左屏 cover 唔入 Tab
- 減少動態效果（1440×900）：開／收歌單、開／收歌書 80 ms 已完成，running 動畫 0
- 1280×1024、1080×810 顯示「請將裝置轉回直向」（pane 0）
- Focus：1080×1500 →1280×1024 →返、1920×1080 →1280×1024 →返，「觀看 MV」同「開啟歌單」兩粒都係 掣 → body（蓋住）→ 同一粒掣；用戶 blur 去 body 再轉兩次，留喺 body

## Hard Gates
all pass（PWA gate n/a：冇改 SW／manifest／build 設定；Security／Performance n/a）

## Findings
### 🟢 / Observation
- O-1 主畫面左屏右邊同摺位之間有一級好淡嘅漸層接位（每屏各自光心，3440 寬約 8／255；暗層下約 1／255），唔係淺色帶亦唔係髮絲線；D218 要求嘅「唔好見到淺色帶」已滿足，唔 block
- O-2 S-897（歌號伸過摺位唔壓暗）用戶 2026-12-11 已接受，冇再驗
- O-3 㩒舞台以外（左右黑邊）唔收歌書：同改動前一樣，唔屬今次範圍

## 建議補測
- none（focus 交接已有 `useModeFocus.test.tsx` 覆蓋 blur／inert／對應掣；其餘係接線同畫法）

截圖（唔 commit）：`/tmp/claude-0/s/224386282039/scratchpad/t095-qa/`

```handoff-receipt
from: quality-assurance
task: T-095
stage: S1
status: pass
commit: d8d7a87
next_action: main_agent_commit_qa_docs
context: lint/typecheck/3747 tests/build 綠；快照 0 改；手機三格同 develop 逐像素一樣；六個闊度摺位填色、歌單／歌書冇髮絲線、D221、拖左屏唔捲、㩒暗唱機收歌書、Tab、reduced-motion、請打直、focus 來回全過；freeze player-core/list/booklet/foundation/skin S1
tickets: none
```
