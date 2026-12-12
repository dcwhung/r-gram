# QA — T-167g Duo 打開・直接入 App — 2026-12-12 — S1

- Tier: T2 | Commit: e6b0945（branch `feature/t-167g-open-portrait-wire`；base `git merge-base HEAD origin/develop` = c5e17b2）| Verdict: ✅ pass
- Ledger: SKIP 20（連 `player-startup`、`player-playback`、`player-favourites`、`player-skin`：冇改）/ REVERIFY 9（`player-core`、`player-booklet`、`player-dial`、`player-foundation`、`player-holding`、`player-home`、`player-list`、`player-mv`、`player-pwa`）/ UNCOVERED 9 → 按 CLAUDE.md 鏈表入鏈：`app/AppOpenPortrait.test` → `player-core`；`stage/foldLine{,.test}`、`styles/cardMotion.css` → `player-foundation`；`components/cover-art/**`（4 個）→ `player-home`；`app/lidBookletCss.node.test` → `player-booklet` / IGNORED 3
- Plans：9 份各加一行 T-167g；舊路徑改正（`player-core` 拎走 `app/foldLine*`，`player-pwa` 拎走 `rotate-notice/{BrandSquare,useCoverArt}`，`player-home` scope 加 `cover-art/**`）；9 條鏈凍結 @e6b0945

## Runs

| Command | Result | Time |
|---------|--------|------|
| `npm run lint` | ✅ | 26 s |
| `npm run typecheck` | ✅ | 15 s |
| `npx vitest run --project @r-gram/player` | 349 files / 4309 tests ✅ | 107 s |
| 改動源檔覆蓋率（32 個 `--coverage.include`） | lines 100%、stmts 99.24、branch 93.35（最低 `NowCard` 72.72、`MvDeck` 75；lines 都 100） | — |
| `VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`（HEAD、`origin/develop` 3bf33be worktree） | ✅ 兩邊 | 11 s |

## 零改變（真 build HEAD 對 develop，Chromium `/opt/pw-browsers/chromium`，dpr 3，`reduce`，觸控，每邊 3 次，stub catalog／音檔／MV）

- 手機 393×852、合埋・直 426×612、打開・橫 876×612：主頁、歌單、播緊、歌書、電視 5 款 × 3 尺寸，每款 dev 同 head 有 byte-identical 一對（dev 自己亦有相同一對）
- 「請打直」852×393（`hasTouch`）：byte-identical；0 page error

## 打開・直 612×876 dpr 3 對設計稿 `_mockups_/iphone-duo` 打開・直格

- Preload 56／失敗 57：版面一致；「重試」感應 163 × 70 px（≥ 44 pt）
- 主頁 0、播緊 1、暫停 3、歌單 10、歌書 8／9／31、MV 11／12／13、字母盤 15／16／17、拎住 18、收藏 25／26、上掃預覽 29、Concert 49／52／53：舞台 `viewBox 0 0 1080 1546`、摺位、機蓋／唱盤兩半、卡、歌單欄、電視位置同設計稿一致；差異只係 stub 資料（碟名、封面、歌名）
- 暫停嘅機蓋歌詞欄現行 y≈510（用戶 2026-12-12 決定，唔係 finding）

## 轉姿勢保留（真 build 同一頁 612×876 → 876×612 → 426×612 → 612×876）

- 播緊：同一個 `<audio>`、一直播、`currentTime` 一直行；focus 留喺「暫停」
- 歌書開住 → 四個姿勢都開住、focus「歌書：發現號」；弧線歌單開住 → 都開住、focus listbox
- 電視升起：同一個 `<video>` 繼續播；`no-preference` 下開電視有 `tv-rise`、`tv-crt-on`、`mv-deck-in`，轉姿勢後 80 ms 冇任何電視 animation（冇再升起）；focus 留「MV 電視」
- 0 page error

## Hard Gates

all pass（PWA gate no：冇改 SW、manifest、build config、更新邏輯；Security／Performance n/a）

## Findings

### 🟢 / Observation
- `qa-ledger.sh status` 仲列 `api-auth`（`wrangler.toml`）、`repo-scaffold`（`ci.yml`、`package-lock.json`）STALE：改動喺 base 之前已入 develop，唔屬今次 diff（`impact` = SKIP），留畀下次 S2／S3
- 凍結後 `impact` 仍列 `app/foldLine{,.test}`、`rotate-notice/{BrandSquare,useCoverArt}` UNCOVERED：係已刪除嘅舊路徑（rename），冇檔可凍結
- 截圖同 harness：`/tmp/claude-0/s/224386282039/scratchpad/t167g-qa/`（冇入 repo）

## 建議補測
- none（改動檔 lines 100%；轉姿勢有 `AppOpenPortrait.test` 4 個 case）

```handoff-receipt
agent: quality-assurance
task: T-167g
stage: S1
status: pass
next_action: commit_and_merge
report: .proj-docs/qa/2026-12-12_qa_T-167g_open-portrait-wire.md
tickets: none
context: 9 chains re-frozen @e6b0945; 4309/4309 player tests; regressions byte-identical vs develop
```
