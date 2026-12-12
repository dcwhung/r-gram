# Test Plan — duo-integration（S2 journey）

- Chain: 跨功能 journey：播放端四種舞台（手機直、Duo 闔上・直、打開・橫、打開・直）＋電腦／平板打橫＋「請打直」，轉姿勢時播放、MV、歌書、弧線歌單、focus 保留。首次：T-168（v1.1.0 發佈，2026-12-12）
- AC（L1）:
    - AC-1 姿勢判斷（CR-029 D218–D219、CR-030、T-166a、T-167g）：393×852 手機、426×612／466×678 闔上・直、876×612 打開・橫、612×876 打開・直、1280×800／1180×820 打橫各自出對應舞台；852×393（觸控）出「請打直」
    - AC-2 轉姿勢保留（Plan T-167g「轉姿勢」；T-091f）：612×876 → 876×612 → 426×612 → 466×678 → 876×612 → 612×876：同一個 `<audio>` 一直播、`currentTime` 一直行；歌書、弧線歌單開住就保持開住；MV 同一個 `<video>` 繼續播、冇再升起；focus 留喺原本嘅掣／歌書／listbox／電視
    - AC-3 版本（CLAUDE.md 播放端版本）：右上版本號同 Preload 顯示 `apps/player/package.json` 嘅 `version`
- Scope files（呢啲改咗先要重做 journey；各畫面細節屬各自嘅鏈）:
    - `apps/player/src/app/App.tsx`、`apps/player/src/app/sceneLayout.ts`、`apps/player/src/app/useSceneSwap.ts`
    - `apps/player/src/app/{HomeScene,SplitScene,SplitHome,MachineDeck,OpenPortraitScene}.tsx`
    - `apps/player/src/stage/{deviceClass,usePhoneLandscape}.ts`
- Commands（真 build，`VITE_CATALOG_URL=https://api.example/catalog/v1/catalog.json npm run build -w apps/player`；Chromium `/opt/pw-browsers/chromium`；stub catalog／音檔／MV；harness 喺 scratchpad，唔入 repo）:
    - 對照 build（上一個 S1 凍結嘅 develop build）同今次 build：每個尺寸 × 主頁／歌單／播緊／歌書／電視，每邊 3 張；Chromium 紋理像素隨機，揀 byte-identical 一對；只准差喺版本號
    - 轉姿勢 tour（`reduce` 同 `no-preference` 各一次）：讀 `<audio>`／`<video>` 物件、`currentTime`、`activeElement`、`viewBox`
    - 「請打直」852×393 `hasTouch` 3 + 3 張 byte-identical
- PWA gate: S3 時做 vN → vN+1（同 origin 換 build，`registration.update()` → 版本掣 →㩒 → 新版本號）
- Out of scope: 各鏈自己嘅版面數值（已由 S1 凍結）；真機量 viewport（U-39，用戶）
- 2026-12-12（T-168，`d0d2263`）：AC-1–AC-3 pass；QA `2026-12-12_qa_T-168_release-1.1.0.md`
