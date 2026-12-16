# Known Issues

QA 遇到已登記嘅 KI → 唔計 fail，報告寫一行引用 KI（`skills/sw-validation-gate/SKILL.md` §6）。

| KI | Test / 症狀 | 原因 | 狀態 | 首次記錄 |
|----|------------|------|------|---------|
| KI-001 | `[homeview] visual/cells.spec.ts › main cells` 喺 sandbox `--workers=4` 間中 fail（約 1/10）：home-idle 93、arc-list 130、home-playing 124、booklet 124、mv 197 點，淨喺唱片 ▶ 中軸一圈同 mv 左下旋鈕；actual 逐檔一樣 | 環境（4 核 sandbox 加壓時拉絲金屬類紋理第二種光柵化結果，同 CUI-0005 同類）；`--workers=2`（同 CI）同 CI 未見。詳情 CUI-0007（on-hold）、backlog B-183 ① | open（用戶 2026-12-15「記低、收貨」；驗收用 `--workers=2`） | 2026-12-15 |
