# Test Plan — release-1.3.0（S3）

- Chain: 播放端 v1.3.0 發佈（T-171，`develop` → `main`）：字母盤開住時拖碟疊揀碟（CR-032，T-170）＋ `develop` 上同期嘅設計稿同文件；`main` 上嘅 hotfix 1.2.1（播放端唔再送 `X-Frame-Options`）已 merge 返入 `develop`
- AC（L1）:
    - AC-1 版本（CLAUDE.md「播放端版本」；Plan T-171）：`apps/player/package.json` 同 `package-lock.json` 都係 `1.3.0`（MINOR，新功能）；右上版本號同 Preload 顯示 `v1.3.0`；markup 快照唔鎖版本號（CUI-0003）
    - AC-2 Automated full suite（`sw-validation-gate` §2 S3）：同一個 SHA 嘅 CI `Lint, type check & unit`（lint、typecheck、`npm run coverage`、播放端同管理端 build、Python 內容測試）全綠
    - AC-3 PWA vN → vN+1：同 origin 由 `origin/main` 嘅 v1.2.1 build 換 v1.3.0 build，版本掣出現，㩒完 reload 顯示 `v1.3.0`
    - AC-4 Worker（B-104）：`origin/main..HEAD` 冇改 `apps/api/**`、`apps/admin/**`、`packages/catalog/**`、根 `package.json`；`package-lock.json` 淨播放端 version → 唔使升 `apps/api`，冇新 migration
    - AC-5 S2（字母盤收住嘅畫面唔變）：同 `origin/main` build 比較，主頁同字母盤開住兩格淨版本號唔同；轉姿勢時字母盤同揀咗嘅碟保留
- Scope files: `apps/player/package.json`、`package-lock.json`、`apps/player/src/app/HomeSceneMarkup.test.tsx`、`apps/player/src/app/__snapshots__/HomeSceneMarkup.test.tsx.snap`
- Commands: CI run（同 SHA）引用；本機 `npm run lint`、`npm run typecheck`、`npm run coverage`、`python3 -m unittest discover -s _design_/tools`；scratchpad harness：`git archive origin/main`／`HEAD` 各自 build，比較截圖（sharp 逐 pixel）、T-170 嘅 `check.cjs`／`mouse.cjs` 改指 build、轉姿勢 tour、PWA 換 build
- Out of scope: 各鏈 S1（T-170 已凍結）；`duo-integration` S2（冇改）；真機（用戶）
- 取代 `release-1.2.0`（T-169）：嗰條鏈嘅 ledger 行今次拎走，plan 留做記錄
- 2026-12-14（T-171，`9b058cd`）：AC-1–AC-5 pass；CI `49285065946` @`9b058cd` 477 files；QA `2026-12-14_qa_T-171_release-1.3.0.md`
