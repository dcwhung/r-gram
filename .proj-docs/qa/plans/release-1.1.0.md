# Test Plan — release-1.1.0（S3）

- Chain: 播放端 v1.1.0 發佈（T-168，`develop` → `main`）：Duo 三個姿勢（打開・橫、闔上・直、打開・直）＋ `develop` 上同期嘅 T-161–T-165
- AC（L1）:
    - AC-1 版本（CLAUDE.md「播放端版本」；Plan T-168）：`apps/player/package.json` 同 `package-lock.json` 都係 `1.1.0`（MINOR）；右上版本號同 Preload 顯示 `v1.1.0`
    - AC-2 Automated full suite（`sw-validation-gate` §2 S3）：同一個 SHA 嘅 CI `Lint, type check & unit`（lint、typecheck、`npm run coverage`、播放端同管理端 build、Python 內容測試）全綠
    - AC-3 PWA vN → vN+1：同 origin 由 v1.0.1 換 v1.1.0 build，版本掣出現，㩒完 reload 顯示 `v1.1.0`
    - AC-4 Worker（B-104）：`origin/main..HEAD` 冇改 `apps/api/**`、`apps/admin/**`、`packages/catalog/**`、根 `package.json`；`package-lock.json` 淨播放端 version → 唔使升 `apps/api`，冇新 migration
- Scope files: `apps/player/package.json`、`package-lock.json`、`apps/player/src/app/HomeSceneMarkup.test.tsx`、`apps/player/src/app/__snapshots__/HomeSceneMarkup.test.tsx.snap`
- Commands: CI run（同 SHA）引用；未有就本機 `npm run lint`、`npm run typecheck`、`npm run coverage`、兩個 build、`python3 -m unittest discover -s _design_/tools`；PWA harness 喺 scratchpad
- Out of scope: S2 journey（`plans/duo-integration.md`）；各鏈 S1；真機（U-39，用戶）
- 2026-12-12（T-168，`d0d2263` → CUI-0003 `7ec9aca` → `8e0e686`）：AC-1–AC-4 pass；CI `48986251009` @`8e0e686` 464 files / 5998 tests；QA `2026-12-12_qa_T-168_release-1.1.0.md`
- 2026-12-12：由 `release-1.2.0`（T-169）取代；ledger 行已拎走
