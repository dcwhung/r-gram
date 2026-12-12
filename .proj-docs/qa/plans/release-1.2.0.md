# Test Plan — release-1.2.0（S3）

- Chain: 播放端 v1.2.0 發佈（T-169，`develop` → `main`）：HomeView（CR-031，T-093a–T-093g）＋ `develop` 上同期嘅 CUI-0004、設計稿更新同文件
- AC（L1）:
    - AC-1 版本（CLAUDE.md「播放端版本」；Plan T-169）：`apps/player/package.json` 同 `package-lock.json` 都係 `1.2.0`（MINOR）；右上版本號同 Preload 顯示 `v1.2.0`；markup 快照唔鎖版本號（CUI-0003）
    - AC-2 Automated full suite（`sw-validation-gate` §2 S3）：同一個 SHA 嘅 CI `Lint, type check & unit`（lint、typecheck、`npm run coverage`、播放端同管理端 build、Python 內容測試）全綠
    - AC-3 PWA vN → vN+1：同 origin 由 `origin/main` 嘅 v1.1.0 build 換 v1.2.0 build，版本掣出現，㩒完 reload 顯示 `v1.2.0`
    - AC-4 Worker（B-104）：`origin/main..HEAD` 冇改 `apps/api/**`、`apps/admin/**`、`packages/catalog/**`、根 `package.json`；`package-lock.json` 淨播放端 version → 唔使升 `apps/api`，冇新 migration
- Scope files: `apps/player/package.json`、`package-lock.json`、`apps/player/src/app/HomeSceneMarkup.test.tsx`、`apps/player/src/app/__snapshots__/HomeSceneMarkup.test.tsx.snap`
- Commands: CI run（同 SHA）引用；本機 `npm run lint`、`npm run typecheck`、`npm run coverage`（= `npm test` 加 coverage）、`npm run build -w apps/player`、`python3 -m unittest discover -s _design_/tools`；PWA harness 喺 scratchpad（vN = `git archive origin/main` 再 build）
- Out of scope: S2 journey（`plans/duo-integration.md`）；各鏈 S1；真機（U-40，用戶）
- 取代 `release-1.1.0`（T-168）：嗰條鏈嘅 ledger 行今次拎走，plan 留做記錄
- 2026-12-12（T-169，`f7c5ebe`）：AC-1–AC-4 pass；CI `49027346770` @`f7c5ebe` 474 files；QA `2026-12-12_qa_T-169_release-1.2.0.md`
