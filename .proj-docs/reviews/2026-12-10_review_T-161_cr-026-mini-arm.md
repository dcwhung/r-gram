# Code Review — T-161（CR-026）細唱片機唱臂跟橫向提示頁

- 日期：2026-12-10（UTC）；審閱者：Code Reviewer（獨立 subagent）
- Branch：`feature/cr-026-mini-arm`；範圍：`git diff 9614cde..b042b3b`（`9656903` test、`0cddf6c` feat、`b042b3b` docs／mockup）
- Tier：T2（播放端 UI 行為 + 版面數值）；Design Origin：mockup HT 第 27 版（用戶 2026-12-10 確認）
- 總評：做法正確，落影換算數學同設計稿 `armShadowOffset` 逐行一致；主畫面唱臂 DOM 不變；冇替身畫唱臂。一個細嘅 magic number。

## Hard Gates

all pass —— `eslint`（tonearm、types.ts）exit 0；相關 unit 24 檔 247 passed（tonearm、mini-turntable、rotate-notice、`phone.test`、`geometry.test`、`HomeSceneMini.test`）；lint／typecheck／播放端全部 3277 由 main agent 跑過，綠。Coverage：新分支（`sideFrame`、`sideOffset`、`sideArm`、`Tonearm` 左右兩路）都有測試。冇新依賴。

## 評分結果

| 維度 | 得分 | 滿分 | 備注 |
|------|------|------|------|
| 正確性 | 25 | 25 | |
| 安全性 | 20 | 20 | |
| 可維護性 | 15 | 20 | W-105 |
| 測試覆蓋 | 15 | 15 | |
| 性能 | 10 | 10 | |
| 代碼風格 | 10 | 10 | |
| **總分** | **95** | **100** | |

**結果：pass**（hard gates 全 pass、≥ 90、冇 Critical）

## 核對項目（L2 證據）

| 項目 | 結論 |
| --- | --- |
| 落影數學（D213） | 外層 `translate(p) rotate(T) scale(m 1)` 將內向量 v 映到 `R(T)·S·v`；要畫面位移 = d ⇒ `v = S·R(−T)·d`。`sideOffset` = 先轉 −T 再乘 `MIRROR[side]` 落 x，正確；同設計稿 `realistic.js` `armShadowOffset` 一致。測試反算返 (−11, 8)。底座 `screenFrame` 係等比 scale，同旋轉可交換，`Drop` 直接用換算後位移正確 |
| 臂落影喺轉動組入面 | `arm-shadow-unturn`（−deg）同 `arm-shadow-turn`（+deg）喺外層入面互相抵銷，位移落喺外層座標，再經 `sideFrame` 返畫面方向；鏡像令 `rotate(deg)` 喺畫面反向，但兩層一齊反，仍然抵銷 |
| 主畫面不變 | `side='right'`、`turnDeg=0` ⇒ `sideFrame` = null（冇外層）；`sideOffset` 係恒等（`sin(−0)` 項 = 0），`px` 結果一樣；`MachineChrome` 冇改 |
| CSS 過場 | 新 `arm-side` 外層只係靜態 `transform` attribute，冇 class、冇過場；`.tonearm-arm`／`.tonearm-lift`／`.tonearm-shadow*` 照舊喺入面，`translate(0px, 0px) rotate(…)` 以外層原點（軸心）轉，同之前 `RotateMachine` 已驗證嘅寫法一樣。細唱片機 `instant` ⇒ `data-instant` 關晒過場，不變 |
| 替身／大細機過場 | `MachineGhost`（縮細、放大）只畫 `MachineBody`（「冇唱臂」，設計稿 `machineGhost()` 一樣）；`SwapMachine` 嘅 `.machine` 放大組只包 `Platter` + 碟疊，唱臂喺 `MachineChrome`（組外，ChromeFade 淡入淡出）。冇任何替身假設細唱片機唱臂同大唱片機一樣；`--ghost-mini` 只跟 `MINI.x`，測試已更新 740.5 |
| 版面數值 | `MINI.x` 898、`arm` (1608, 512)／40／154 同 `template.html` 1563、1624 一致；`ROTATE_NOTICE_LAYOUT.arm` 引用同一份，冇重複 |
| TDD 次序 | `9656903`（test）先於 `0cddf6c`（feat）；feat commit 冇改測試檔 |
| Worker 版本 | 唔使升：diff 冇掂 `apps/api`、`packages/catalog`（B-104 唔觸發）。播放端 `package.json` 版本歷來冇逐批升，維持 |

## 🟡 Warning

### W-105 `sideOffset` 寫死 180（magic number），而共用常數已有

- L1：`.claude/CLAUDE.md`「唔用 magic number：用有名嘅常數」；A-015 已將角度常數集中喺 `apps/player/src/utils/math.ts`（`DEG_TO_RAD`）
- L2：`apps/player/src/components/tonearm/armFrame.ts:65` `const rad = (-turnDeg * Math.PI) / 180;`
- L3：影響細（可讀性、DRY），行為冇錯
- 方案 A（推薦）：`import { DEG_TO_RAD } from '../../utils/math'`，`const rad = -turnDeg * DEG_TO_RAD;` —— 一行、同全 codebase 一致
- 方案 B：本地 `const HALF_TURN = 180` —— 重複定義，唔建議

## 🟢 Suggestion / Observation

- S-744 `apps/player/src/stage/layouts/types.ts:149-156`：`ArmSide`／`SideArmLayout` 插咗喺 `MiniTurntableLayout` 嘅 JSDoc 同 interface 之間，嗰段「右上角細唱片機…」註解而家黐咗落 `ArmSide`（IDE hover 錯）；將兩個新型別搬去註解上面
- Observation：`RotateMachine` 外層 `<g data-part="rotate-arm">` 而家冇 transform，只剩測試掛鈎用；保留冇問題

## 做得好嘅地方

- `sideFrame` 對右邊回傳 null，主畫面 DOM 逐字不變，風險最低
- 落影換算放喺元件入面（D214），`RotateMachine` 同 mockup preview 都順手刪咗自己嘅鏡像包裝，單一來源
- 測試用反算驗證數學，唔只係貼死數字

## 修訂代碼（W-105）

```ts
import { DEG_TO_RAD } from '../../utils/math';
// …
export const sideOffset = ({ x, y }: Point, { side, turnDeg }: ArmTurn): Point => {
    const rad = -turnDeg * DEG_TO_RAD; // W-105：共用常數，唔寫死 180
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return { x: MIRROR[side] * (x * cos - y * sin), y: x * sin + y * cos };
};
```

```
handoff-receipt:
  agent: code-reviewer
  scope: T-161 (CR-026, D211–D214) feature/cr-026-mini-arm
  commits: [9656903, 0cddf6c, b042b3b]
  status: pass
  score: 95
  hard_gates: { lint: pass, typecheck: pass, tests: pass, coverage: pass, no_critical: pass, security_scan: n/a }
  findings: { critical: [], warning: [W-105], suggestion: [S-744] }
  qa_chains: [player-core (Tonearm), player-holding (mini-turntable), player-pwa (rotate-notice), player-foundation (phone.ts, types.ts)]
  next_action: developer fixes W-105 (one commit, "fix: W-105 | ..."), S-744 optional; then QA S1 for the chains above (big turntable zero change; mini playing/paused/ended vs mockup v27; rotate notice shadow only)
  context: no Worker change, no api version bump (B-104 not triggered); no ghost draws a tonearm
```
