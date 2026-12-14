# Test Plan — mockup-home-turntable

- Chain: 手機唱盤設計稿 `_mockups_/home-turntable/`（Design Source；第 25 版擬真材質 + 原本材質對照）。`_mockups_/` 唔屬任何 app 鏈，`qa-ledger.sh impact` 預設 ignore；呢條鏈 2026-12-14 P2（B-170 共用電視 icon）開，淨係追蹤設計稿 refactor 冇改到輸出
- AC（L1：`.claude/CLAUDE.md`「播放端設計稿（已確認，Design Source）」；用戶已確認嘅版本 = 改動前 commit 嘅 render）:
    - AC-1 Build：重跑 `src/build.py` 之後 `index.html` `git diff --exit-code` 乾淨
    - AC-2 載入 0 console／page error
    - AC-3 Refactor 唔改輸出：MV 相關格（「MV 電視」「MV 電視（靜音）」「MV 收返之後」）喺擬真同原本材質兩款，`<svg>` outerHTML 同改動前 commit 一樣
- Scope files:
    - `_mockups_/home-turntable/src/{template.html,realistic.js,build.py,fonts.css,logo-full.png}`
    - `_mockups_/home-turntable/index.html`
- Commands（repo 根）:
    - `(cd _mockups_/home-turntable && python3 src/build.py) && git diff --exit-code _mockups_/home-turntable/index.html`
    - Playwright（`require('playwright')`，預裝 Chromium）：`git show <base>:_mockups_/home-turntable/index.html` 抄去 scratchpad；兩邊切 `input[name="skin"]` real／classic，比 MV 格 svg md5；收 console／pageerror
    - 截圖同 script 只存 scratchpad，唔入 repo
- PWA gate: no（設計稿，唔係 app code）
- Out of scope: 設計意見（用戶已確認）；其他格嘅版面（冇改動就唔驗）；`apps/player` 實作
- 2026-12-14（P2：B-170；QA `.proj-docs/qa/2026-12-14_qa_P2-mockup-cleanups.md`）：MV 3 格 × 2 款同 a4c6902 md5 一樣；載入 0 error（`qa-p2/pages.cjs`）
