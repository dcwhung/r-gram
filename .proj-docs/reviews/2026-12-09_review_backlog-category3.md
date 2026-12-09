# Code Review — 第三類 backlog 批次（B-140、B-136、B-138、B-092 ②／B-096 ④、B-064 ④、B-088 ③、B-137、B-065 ②、B-008、B-081 ⑤）

- 日期：2026-12-09（UTC）
- 審閱者：Code Reviewer（獨立 subagent）
- 目標：`claude/nice-fermi-oyw662`；`git diff e323d68..ca5e1ec`（`.proj-docs`、CLAUDE.md 只核對一致性）
- Tier：T2（播放端、根依賴、Worker）
- 總評：十項都做到 backlog 要求，重構冇改行為。唱片夾讀屏名（B-088 ③）喺「播完最後一首」（`ended`）呢個狀態，同 `pressSpindle` 實際會播嘅歌唔一致（W-097）；其他狀態都一致

## Hard Gates

全部通過：`npm run lint`、`npm run typecheck`；`npx vitest related --run`（播放端改動：4700 個 passed；`packages/catalog/src/{index,scan/classifyFile}`：1924 個 passed）；Worker 寫返 bucket 有關嘅 5 個檔（`albumInfo`、`tracksText`、`mediaWrite`、`mediaWritesLocked`、`syncSingle`）：120 個 passed；`npm run build -w apps/player`：成功，precache 17 項；`npm run check:deploy -w apps/api`：OK；`npm audit`：0 vulnerabilities。冇加新依賴（只加 override）。Worker 版本：`apps/api/package.json` 同 `package-lock.json` 都係 0.1.6（B-104）。TDD 次序啱（B-136、B-137、B-065、B-088、B-081 都係 `test:` commit 先），而且 `test:` commit 嘅檔過到 Prettier。

L2 額外驗證：
- `workbox-build@7.4.1` 只用 `require("glob").globSync(pattern, { cwd, follow, ignore })`（`build/lib/get-file-details.js:23`），glob 15 仍然有；`npm ls glob` 顯示 override 只作用喺 `workbox-build`；glob 15 要求 Node `20 || >=22`，repo `engines` 係 `>=22`，CI 用 22
- 臨時測試（跑完即刪）：`homeView(document, home(), { status: 'ended', trackId: 'apollo-18-03' }).spindleTarget` = `{ album: 'APOLLO-18', no: 3, … }`，見 W-097

## 評分結果

| 維度     | 得分   | 滿分    | 備注                                                    |
| -------- | ------ | ------- | ------------------------------------------------------- |
| 正確性   | 20     | 25      | W-097：`ended` 時讀屏名講錯會播邊首                     |
| 安全性   | 20     | 20      | B-008 清咗 4 個 glob／minimatch advisory                |
| 可維護性 | 20     | 20      | `writeBackAndSync` 共用；controller 一定要傳，唔會多開 element |
| 測試覆蓋 | 15     | 15      | 新行為都有測試；`ended` 冇（W-097 一齊補）              |
| 性能     | 10     | 10      | `spindleTarget` 每次 render 只搵一張碟嘅歌              |
| 代碼風格 | 10     | 10      | lint 通過；冇 magic number                              |
| **總分** | **95** | **100** |                                                         |

**結果：pass**（冇 🔴；W-097 建議喺關 B-088 之前修）

## 🔴 / 🟡

### W-097 🟡 唱片夾讀屏名喺「播完最後一首」時講錯歌（B-088 ③）

- 位置：`apps/player/src/app/homeView.ts:290-303`（`spindleTarget`）
- L1：B-088 ③（S-214）要求讀屏名講「㩒落會播邊首」；`spindleTarget` 嘅註解同 `homeView.test.ts:111` 都寫明要「同 useHome pressSpindle 一致」
- L2：`ended` 時，`spindleMode` = `paused`，`spindleTarget` 經 `listFocusTrackId` 攞 `playback.trackId`（啱啱播完嗰首，例如第 3 首）。但係 `pressSpindle` → `player.toggle()` → `resume()` 喺 `ended` 時行 `restart(firstTrack(this.queue))`（`playbackController.ts:309`），即係播第一首播得嘅歌。上面嘅臨時測試重現到：讀屏名講「第 3 首」
- L3：D99 嘅 3 秒（`endedReleaseMs`）入面，或者主頁以外（歌書、MV、拎住另一隻碟時唔計時）等得更耐，讀屏用戶會聽到「播放《X》第 N 首：最尾嗰首」，㩒落去播嘅卻係第 1 首。Favourites 碟都一樣
- 方案 A（推薦）：`spindleTarget` 遇到 `playback.status === 'ended'` 時，用呢隻碟第一首播得嘅歌（`albumTracks(...).find(isPlayable)`）。queue 嘅 `trackIds` 本身就係播得嘅歌、按 catalog 次序（`firstTrack` = `trackIds[0]`，隨機模式都係），所以兩邊會一致。再加一個 `ended` 測試
- 方案 B：controller 出一個 `resumeTarget()`，畫面直接讀。只有一個來源，但係要改 `player-playback` 嘅介面，改動大過今次需要
- 推薦 A

## 🟢 / Observation

- S-716 `apps/player/vite.config.ts:52-60`：`fontUrlRejection` 重新寫一次 `remoteFontUrl` 嘅規則（`HTTPS_PROTOCOL` 同 `fontSource.ts` 嘅 `ALLOWED_PROTOCOL` 重複），最後一個分支假設「其他都係反斜線」。建議將講原因嘅函數搬去 `fontSource.ts`，放喺 `remoteFontUrl` 隔籬，同一套檢查
- S-717 `apps/api/src/albums/info.ts:86-88`：`target` 改名做 `folder` 之後變成 `folder.folder`，唔易讀；用返 `target`，或者解構出嚟
- S-718 根 `package.json` `overrides.workbox-build.glob`：上游 `workbox-build` 放寬 glob 之後要拎走呢個 override；建議喺 B-008 記低「升 `vite-plugin-pwa`／`workbox-build` 時重新檢查」
- Observation：`backlog.md` 入面 B-008、B-065、B-088、B-136、B-137 仍然係未關，等 review／QA 完成之後再關

## ✅ 做得好嘅地方

- `useHome`／`useTv` 一定要傳 controller，參數次序一改，型別就會擋住（`MvController` 同 `() => number` 對唔上），唔會靜靜雞傳錯位
- `writeBackAndSync` 將寫檔同同步兩步抽出嚟，加咗「寫咗檔但同步拒絕」嘅 characterization 測試先做重構
- `nativeConfigLoader.node.test.ts` 直接用 Vite 嘅 `loadConfigFromFile(..., 'native')` 驗證，唔係淨係睇 import 字串

## 修訂代碼（W-097，方案 A）

```ts
const spindleTarget = (document, album, stage, playback): SpindleTarget | null => {
    const mode = spindleMode(stage, playback);
    if (!album || mode === 'playing') return null;
    const tracks = albumTracks(document, album.id);
    // ended：controller 由 queue 第一首重新開始（playbackController resume），唔係播完嗰首（W-097）
    const restartsFromFirst = mode === 'paused' && playback.status === 'ended';
    const id = mode === 'list' ? stage.selectedTrackId
        : restartsFromFirst ? (tracks.find(isPlayable)?.id ?? null)
        : listFocusTrackId(document, stage, playback);
    const track = tracks.find((candidate) => candidate.id === id);
    if (!track || !isPlayable(track)) return null;
    return { album: album.title, no: track.no, title: track.title };
};
```

## QA chain 範圍

- `player-core`：`src/components/spindle/**`（`Spindle`、`spindleMode`、`RecordWeight.test`、`partsMarkup.test`）、`src/app/{App,TurntableHub}`
- `player-home`：`homeView`、`useHome`（同 `useHome*.test`）、`HomeScene.test`
- `player-list`：`src/app/DiscFace`
- `player-holding`：`src/components/held-tracks/{clearFill,ColumnEdges,HeldTrackRow}`
- `player-foundation`：`src/i18n/zh-Hant`、`src/config/motion`、`src/styles/tokens.css`
- `player-booklet`：`src/lyrics/rollPosition.test`、`AppLyrics.test`
- `player-mv`：`src/app/useTv`、`src/mv/testing/testMv`、`AppMv.test`、`useHomeMv.test`
- `player-startup`：`src/app/startup/useBoot`、`AppWarmup.test`
- `player-pwa`：`vite.config.ts`、`tsconfig.{app,node}.json`、`src/pwa/nativeConfigLoader.node.test`、`AppPwa.test`
- `player-catalog`：`src/pwa/catalogCaching`（只改 import）
- `player-fonts`：`src/styles/{fontSource,fontUrlWarning.node.test}`、`src/utils/useFontsVersion.test`
- `api-writeback`：`apps/api/src/media/writeBack`、`albums/info`、`tracks/text`；`api-sync`：`packages/catalog/src/scan/classifyFile`、`syncSingle.test`；`catalog-core`：`packages/catalog/src/index`
- `repo-scaffold`：根 `package.json`、`package-lock.json`

## Handoff receipt

```yaml
handoff-receipt:
  agent: code-reviewer
  task: backlog-category3 (e323d68..ca5e1ec)
  status: pass
  score: 95
  hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass, no_critical: pass, security_scan: pass }
  findings: { critical: 0, warning: 1 (W-097), suggestion: 3 (S-716..S-718) }
  next_action: developer 修 W-097（fix: W-097 | ...）後 re-review，或者入 backlog；然後 QA S1（上面嘅 chain）
  context: "B-088 ③ ended 狀態讀屏名同 pressSpindle 唔一致；其餘十項 OK；Worker 0.1.6 已升"
```

## Re-review（`git diff 3ad9b80..19adf74`）

- 範圍：只核對 W-097 同 S-716 嘅修正（`cc9b9b7` test、`0d023a0` fix、`19adf74` refactor）
- Hard gates：全部通過。`npm run lint`、`npm run typecheck`；`npx vitest related --run`（`homeView.ts`、`fontSource.ts`、`vite.config.ts`）：367 個檔、4702 個測試通過；`npm run build -w apps/player`：成功，precache 17 項。TDD 次序正確：`test:` commit 只改 `homeView.test.ts`

### W-097：已修正

- `spindleTrackId`：歌單（`scene === 'list'`）照用框入面嗰首，同原本 `mode === 'list'` 等價；碟已載入而且係 `ended` 時，用 `albumTracks(...).find(isPlayable)`；其他情況照用 `listFocusTrackId`
- 同 controller 一致：`resume()` 喺 `ended` 時用 `firstTrack(queue)`，即係 `trackIds[0]`。queue 嘅來源 `playbackSource` 係 `playableTracks(album.tracks)`，次序同碟一樣；Favourites 碟用 `useFavouritesQueue` 加 `playbackSource(document, FAVOURITES_ALBUM_ID)`，次序同收藏一樣。所以兩邊攞到嘅都係同一首
- 新測試覆蓋普通碟（播完第 3 首之後，讀屏名講第 1 首）同 Favourites 碟（收藏第一首，`no` 係重新編號後嘅 1）

### S-716：已修正

- `remoteFontRejection` 放咗喺 `fontSource.ts`，同 `remoteFontUrl` 共用 `ALLOWED_PROTOCOL`、`BACKSLASH`；`remoteFontUrl` 收唔收完全由佢決定，反斜線都有明確嘅分支，唔再靠「其他情況就係反斜線」嚟推斷。`vite.config.ts` 只負責砌警告句子。`fontUrlWarning.node.test` 嘅 4 個原因同 4 個「唔警告」嘅值都通過，行為冇變

### 最終評分

| 維度     | 得分    | 滿分    |
| -------- | ------- | ------- |
| 正確性   | 25      | 25      |
| 安全性   | 20      | 20      |
| 可維護性 | 20      | 20      |
| 測試覆蓋 | 15      | 15      |
| 性能     | 10      | 10      |
| 代碼風格 | 10      | 10      |
| **總分** | **100** | **100** |

**結果：pass**。S-717、S-718 未處理，屬 🟢，入 backlog，唔阻擋今次合併

QA chain 範圍更新：`player-home`（`homeView`，連同 `homeView.test`）、`player-fonts`（`src/styles/fontSource`）、`player-pwa`（`vite.config.ts`）；其餘同第一輪一樣

```yaml
handoff-receipt:
  agent: code-reviewer
  task: backlog-category3 re-review (3ad9b80..19adf74)
  status: pass
  score: 100
  hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass, no_critical: pass, security_scan: pass }
  findings: { resolved: [W-097, S-716], open_suggestions: [S-717, S-718] }
  next_action: QA S1（第一輪列出嘅 chain；今次重改咗 player-home、player-fonts、player-pwa）
```
