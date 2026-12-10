# Code Review — T-162（CR-027，D215）閒置返前台重新載入

- 日期：2026-12-10（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`claude/gallant-mccarthy-kyr6wi`；範圍：`git diff a03860e1..HEAD`（`0b97a686` docs、`242914c5` test、`620c4f72` feat）
- Tier：T2（播放端行為，冇畫面改動；冇 `*.tsx` 版面／className 改動，Design Fidelity 唔適用）
- 總評：做法同 D215 逐點一致；閒置起點、「暫停算閒置」、兩個來源重疊、bfcache、cleanup 都有測試；所有副作用注入，前台冇 timer。冇 🔴／🟡。

## Hard Gates

all pass —— `eslint` + `prettier --check`（4 個改動 code 檔 + 3 份文件）exit 0；`tsc --noEmit -p apps/player` exit 0；`idleReload.test.ts` 20 passed（播放端全部 3297 由 main agent 跑過，綠）。Coverage `idleReload.ts` 行 93.5％／分支 94.1％（未覆蓋：第 29、37 行，見 S-752）。冇新依賴。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | |
| 可維護性 | 20 | 20 | |
| 測試覆蓋 | 15 | 15 | S-752（🟢 唔扣分） |
| 性能 | 10 | 10 | `onChange` 每次 notify（約每秒 4 次）只係兩個 `some()`，可忽略 |
| 代碼風格 | 10 | 10 | |
| **總分** | **100** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）

## 核對項目（L2 證據）

| 項目 | 結論 |
| --- | --- |
| 「播緊」定義 | `PlaybackStatus` = idle／playing／paused／ended／error（`playbackState.ts:12`），只有 `playing` 算；MV `TvPhase` = closed／open／closing、`MvStatus` = loading／playing／paused／error（`mvController.ts:25-26`），`open` + loading／playing 算。測試逐個 status 列晒。唱片因 MV 暫停（`pauseReason: 'mv'`）時 MV 播緊，唔會誤計閒置 |
| 閒置起點 | 開 app = `now()`；播緊 → `null`；由播變停用 `??=` 只記第一刻，兩個來源重疊時唔會重設（有測試）。檢查時再問一次 `anyPlaying()`，漏咗通知都唔會誤 reload |
| 只喺返前台 | 只聽 `visibilitychange`（visible）同 `pageshow`（persisted）；冇 `setTimeout`／interval；前台開住唔會 reload（有測試）。兩個事件同時出 = `reload()` 叫兩次，冇害 |
| 防 loop | reload 後新頁起點 = 開 app，唔會再觸發；同 `reloadGuard`（新版 reload）互不干擾 |
| 續播即寫（用戶要求核實） | **屬實**：`createResumeWriter.note()` 喺 `dispatch()` 每次都叫（`playbackController.ts:558`），`needsWrite` 見到 `last.status !== status` 即寫，所以播 → 暫停嗰下即刻寫入暫停位置；`ended`／`idle` 即清走。唯一例外見 S-753（暫停中 seek < 5 秒唔寫，舊有） |
| TDD 次序 | `242914c5`（test，只有測試檔）先於 `620c4f72`（feat，冇改測試檔）；test commit 時 `IDLE_RELOAD_MS` 未存在，typecheck fail 屬 CLAUDE.md 容許 |
| 寫 code 規則 | 函數全部 ≤ 30 行；冇 magic number（`IDLE_RELOAD_MS = 30 * 60 * 1000` 同 `UPDATE_CHECK_INTERVAL_MS` 寫法一致）；冇介面文字，i18n 唔適用 |
| 版本 | 冇掂 `apps/api`、`packages/catalog`，B-104 唔觸發；播放端 `package.json` 歷來只喺發佈升，維持 |
| 文件 | CR-027、D215、R-47／R-48、T-162 全部新號，冇撞；Functional v1.39、Technical v1.34、Plan v1.32 同各自歷史表一致 |

## 🟢 Suggestion／Observation

- S-752 `apps/player/src/pwa/idleReload.ts:29,37` —— `playbackSource`／`mvSource` 嘅 `subscribe` 轉駁冇測試覆蓋（`main.tsx` 接駁亦冇）；加一條「adapter 轉駁 subscribe 同 unsubscribe」可鎖住接駁。
- S-753 `apps/player/src/playback/resume.ts:82-88`（舊有，唔係今次引入）—— 暫停中 seek 少過 `RESUME_SAVE_INTERVAL_S`（5 秒）唔寫；閒置 reload 之後回到 seek 之前嘅位置（最多差 5 秒）。Technical Spec「重新載入之前唔使另外 flush」照計成立，入 backlog 即可。
- S-754 `.proj-docs/index.md:9,10,16` —— 索引仍寫 Functional v1.35、Technical v1.32、Plan v1.29（CR-024 起已過時）；順手更新到 v1.39／v1.34／v1.32，並加本報告一行。
- S-755 `apps/player/src/config/limits.ts:95` —— `IDLE_RELOAD_MS` 同上面 `IDLE_TIMEOUT_MS`／`IDLE_FALLBACK_MS`（requestIdleCallback 嘅 idle）同字頭，意思唔同；可考慮註解點明或改名，非必要。

## 做得好嘅地方

- 背景唔靠 timer、只喺返前台用時間差計，啱 iOS 行為；全部副作用注入，測試唔使假 timer。
- 兩個來源重疊、bfcache `persisted` 真／假、cleanup 退訂都有針對性測試。

```
handoff-receipt:
  agent: code-reviewer
  scope: T-162 (CR-027, D215) claude/gallant-mccarthy-kyr6wi
  commits: [0b97a686, 242914c5, 620c4f72]
  status: pass
  score: 100
  hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass, no_critical: pass, security_scan: n/a }
  findings: { critical: [], warning: [], suggestion: [S-752, S-753, S-754, S-755] }
  qa_chains: [player-pwa (src/pwa/idleReload, src/main.tsx), config/limits.ts (constant appended only)]
  next_action: proceed to QA S1 for player-pwa (return to foreground after >= 30 idle min reloads once; playing record / playing MV / < 30 min / staying in foreground do not; paused counts as idle; resume position restored after reload). Suggestions go to backlog; S-754 can be done with the next docs commit.
  context: player-only; no Worker change, no api version bump (B-104 not triggered); resume-on-pause claim verified (resume.ts writes on every status change)
```
