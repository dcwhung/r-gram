import type { TvLayout } from './tvTypes';
import { PHONE_TYPOGRAPHY } from './typography';

/*
 * MV 電視（T-060）照設計稿 TV（尺寸沿用 v16 anim.js）：位置、感應範圍、片同字嘅版面。
 * ▶ ❚❚ ■ 搬去機身下面嗰條（D26），每粒 44pt 感應範圍唔重疊。
 * 擺位（Functional Spec「覆蓋層」：T-060 定，建議跟畫面底）：喺貼底組，高身手機跟畫面底。
 * 擬真外觀（CR-019 D174，T-148）喺 `skin/tv.ts`、`skin/tvParts.ts`：設計稿第 25 版喺預覽 px 畫（闊 366.2），
 * 乘 k = w ÷ 366.2；旋鈕、掣、片嘅位置同呢度一致（差唔過 1 單位）。
 */
export const PHONE_TV: TvLayout = {
    typography: PHONE_TYPOGRAPHY,
    x: 36,
    y: 928,
    w: 1008,
    h: 900,
    rise: 1090,
    glass: { x: 88, y: 86, w: 658, h: 560 },
    /*
     * 兩粒旋鈕（T-061）：設計稿只畫咗樣，點扭由呢度定（US-007「點樣扭要先出 mockup 確認」；🅰️）：
     * 音量把手掃 270°（真收音機旋鈕常見嘅掃角，最細喺左下、最大喺右下）；快轉／倒轉每扭 30°（刻度兩格）一格；
     * 拖動門檻同其他旋鈕一樣 6 px。第 25 版畫嘅把手角度（45°、18°）只係示意，旋鈕角度照舊（D174「旋鈕操作不變」）
     */
    knobs: {
        x: 885,
        volumeY: 300,
        seekY: 520,
        dialR: 64,
        rim: 7,
        ticks: 24,
        glyphGap: 26,
        // 設計稿 template.html tvSetClassic() 嘅 glyph()：旋鈕下面嘅 icon `fill="#fff" opacity=".78"`
        glyphOpacity: 0.78,
        sweepDeg: 270,
        seekStepDeg: 30,
        seekRestDeg: -63,
        dragThresholdPx: 6,
    },
    strip: {
        lineX: 70,
        lineY: 729,
        lineW: 530,
        textY: 804,
        led: { x: 86, dy: -13 },
        mv: { x: 114, size: 34 },
        title: { x: 194, size: 40, gap: 24 },
        time: { size: 30, spacing: 3 },
    },
    buttons: { y: 800, xs: [700, 822, 944] },
};
