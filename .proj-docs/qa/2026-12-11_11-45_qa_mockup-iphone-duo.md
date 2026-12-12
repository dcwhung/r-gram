# QA — mockup-iphone-duo（B-148 Preload 載入失敗）— 2026-12-11 — S1（REVERIFY）
- Tier: T1 | Commit: 483051e | Verdict: ✅ pass
- Ledger（`impact --since d127aa1`＝`merge-base HEAD origin/develop`）: SKIP 29 / REVERIFY 1（`mockup-iphone-duo`：`src/template.html`、`index.html` STALE）/ UNCOVERED 0 / IGNORED 2（review 報告、backlog）
- Plan：`.proj-docs/qa/plans/mockup-iphone-duo.md` 加 AC-11（Preload 載入失敗）同對應指令；上次 S1：`2026-12-11_08-04_qa_mockup-iphone-duo.md`（@9e152ba）
- Review：`.proj-docs/reviews/2026-12-11_review_B-148_duo-preload-failure.md`（100，pass；S-826–S-828 已入 backlog）

## Runs
| Command | Result |
|---------|--------|
| `git diff --name-only origin/develop...HEAD` | 4 個檔：`_mockups_/iphone-duo/{index.html,src/template.html}`、`.proj-docs/{backlog.md,reviews/…B-148…}`；`git diff --quiet … -- _mockups_/home-turntable apps packages` exit 0；`9e152ba..HEAD -- _mockups_` 都只係嗰兩個檔（AC-1） |
| `cd _mockups_/iphone-duo && python3 src/build.py && git diff --exit-code index.html` | 419 KB，exit 0（AC-2） |
| `duo-static.js`（Playwright 1100×1900，預裝 Chromium） | 闔上・直 426×612 `0 0 1080 1552`；打開・直 612×876 `0 0 1080 1546`；打開・橫 876×612 `0 0 1080 755`；闔上・橫 612×426「請打直」；0 console error／warning／pageerror／request fail（AC-3） |
| 「跳去畫面」× 3 姿勢 | 51 格 × 3（多咗「Preload（載入失敗）」）全部 render、0 error；grid closed 51／openPortrait 51／split 51／rotate 1（第 50、51 格 Preload 元素少過 50，同上次一樣係 script 門檻，唔係錯）（AC-4） |
| `duo-qa.js` 真 pointer × 3 姿勢（24 步） | 72/72 步落點正確、有反應；0 error；電視 ▶ ❚❚ ■ 44×44（AC-5、AC-8） |
| 過場 | 收歌單 `veilOut` + `lineFold`；轉返載入嘅碟 `machineGrow`；MV ❚❚／▶ 冇 `tvRise`／`antenna*`；心形、模式即時（AC-6） |
| `duo-qa.js … reduce` × 3 姿勢 | 72 步全部即時、0 animation、0 error（AC-6） |
| `#checkTable` | 20 符合 / 0 唔符合（AC-8） |
| `ac10.js`／`ac10.js rm`／`ac10nf.js rm`（打開・橫） | 旋鈕、模式、i、MV、歌單欄、心形位、碟名、歌名 8/8 落 `closelist`，歌單 開→收，掣冇反應；正常有 `veilOut` + `lineFold`、rm 0 animation；30 點每點 1 層暗層；歌名 y 109–148 < 歌單欄頂 177；白字組 `pointer-events none`；0 error（AC-10） |
| 畫面字掃口語字（`text.js`，三姿勢全部格） | 同上次一樣：只有 `轉去呢隻碟`（B-141）同示範資料；新加嘅字冇口語（AC-9） |
| `ac11.js`（三姿勢「Preload」同「Preload（載入失敗）」，scrollIntoView 後 `getBBox`／`getScreenCTM`） | 見下表；0 error（AC-11） |

### AC-11 量度（viewBox 單位；px/單位由 `getScreenCTM` 量）
| 姿勢 | `retry.y+hit/2` < `name.y−size` | `message.y` < `retry.y−hit/2` | 訊息頂 > tagline 底 + 11 | 感應高 × px/單位 | 進度線 |
|------|------|------|------|------|------|
| 打開・橫 | 616 < 635 | 522 < 560 | 503.5 > 461.4 | 56 × 0.811 = 45.4 ≥ 44 | 冇 |
| 闔上・直 | 1374 < 1400 | 1222 < 1250 | 1196.6 > 979.8 | 124 × 0.394 = 48.9 ≥ 44 | 冇 |
| 打開・直 | 1368 < 1394 | 1216 < 1244 | 1189.5 > 977.0 | 124 × 0.567 = 70.3 ≥ 44 | 冇 |

- 文字：三個姿勢訊息 `未能載入唱片資料`、掣字同 `aria-label` `重試`，同 `zh-Hant.ts` `preload.failed`／`preload.retry` 一致；掣 `role="button"`
- 打開・橫正常 Preload 都用縮細 logo（`width` 320，頂 123.8）；直身 logo 560 冇變

截圖同 script：`/tmp/claude-0/s/286883441450/scratchpad/qa3/`（`duo-static.js`、`duo-qa.js`、`ac10.js`、`ac10nf.js`、`text.js`、`ac11.js`；`{closed,openPortrait,split}[-rm]-NN.png`、`ac10*.png`、`ac11-{split,closed,openPortrait}-{ok,fail}.png`）。

## Hard Gates
all pass

## Findings
### 🟢 / Observation
- 冇新 finding。S-766（已接受）、B-141（backlog）、歌單欄即時跳位（W-116 代價）、摺位輔助線：同上次一樣
- S-826–S-828（review）已入 backlog（B-148 更新、B-159、B-160），唔重複

## 建議補測
- none（設計稿，冇 app code）

```handoff-receipt
agent: quality-assurance
stage: S1
chain: mockup-iphone-duo
commit: 483051e
status: pass
next_action: proceed（main agent commit QA 文件；B-148 可以入 develop）
blocking: []
non_blocking: [S-766（已接受）, B-141, Observation：歌單欄即時跳位（W-116 代價）, Observation：摺位輔助線]
ledger_freeze: mockup-iphone-duo S1 @ 483051e（plan + 4 個 scope 檔）
files_written:
  - .proj-docs/qa/plans/mockup-iphone-duo.md
  - .proj-docs/qa/2026-12-11_11-45_qa_mockup-iphone-duo.md
  - .proj-docs/qa/verification-ledger.tsv
context: "B-148 Duo Preload 載入失敗 S1 REVERIFY pass：AC-1–AC-11 全過；新 AC-11 三姿勢唔疊 logo／tagline／App 名，重試感應 45.4／48.9／70.3 px ≥ 44，文字同 zh-Hant 一致；三姿勢 24 步 × 2、153 格跳去畫面、版面檢查 20/0、AC-10 8/8，0 error。"
```
