/*
 * MV 電視嘅幾何表型別（設計稿 TV 同 tvSet()；T-060）。除咗 `x`、`y`、`rise`，全部係機身入面嘅座標（機身左上 = 0, 0）。
 * 機身、面板、邊框、玻璃、天線、腳嘅畫法（CR-019 擬真外觀）喺 `skin/tv.ts`、`skin/tvParts.ts`（預覽 px × k，k = w ÷ 預覽闊）；
 * 呢度只留位置、感應範圍、片同字嘅版面。
 */
import type { TypographyLayout } from './types';

export interface TvBox {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface TvLayout {
    /** 字重表（同主版面一樣，`typography.ts`） */
    typography: TypographyLayout;
    /** 機身左上（貼底組：高身手機跟畫面底，FR-039）、闊、高 */
    x: number;
    y: number;
    w: number;
    h: number;
    /** 升起之前喺最後位置下面幾遠（設計稿 tvRise 嘅 translateY）；收埋時落返去 */
    rise: number;
    /** 片嘅位置：16:9 嘅片同呢個框一樣闊、上下置中（`tvPicture`） */
    glass: TvBox;
    /** 兩粒大旋鈕：音量（上）、快轉／倒轉（下）；`dialR + rim` = 刻度盤半徑（感應範圍最少咁大）；icon 喺刻度圈下面幾遠 */
    knobs: {
        x: number;
        /** 快轉／倒轉旋鈕嘅 x（HomeView 正面控制板款：兩粒並排，T-093f）；冇 = 同音量一樣（上下疊） */
        seekX?: number;
        volumeY: number;
        seekY: number;
        dialR: number;
        rim: number;
        ticks: number;
        glyphGap: number;
        /** 旋鈕下面 icon（白色）嘅不透明度 */
        glyphOpacity: number;
        /** 音量把手由靜（左下）到最大（右下）扭幾多度（T-061） */
        sweepDeg: number;
        /** 快轉／倒轉：每扭幾多度算一格；把手開始時嘅角度（設計稿 −63°） */
        seekStepDeg: number;
        seekRestDeg: number;
        /** pointer 郁過幾多 CSS px 先算扭（之下 = 㩒一下） */
        dragThresholdPx: number;
        /** 旋鈕嘅樣再縮幾多（Duo 打開・橫側板電視 0.72；冇 = 1） */
        faceScale?: number;
    };
    /** 機身下面：進度線、指示燈（中心 x、比字基線高幾多）、`MV` + 歌名、時間 */
    strip: {
        lineX: number;
        lineY: number;
        lineW: number;
        textY: number;
        led: { x: number; dy: number };
        mv: { x: number; size: number };
        title: { x: number; size: number; gap: number };
        time: { size: number; spacing: number };
    };
    /** ▶ ❚❚ ■（D26：搬去機身下面；中心距 122） */
    buttons: {
        y: number;
        xs: readonly number[];
        /** 掣嘅樣再縮幾多（Duo 打開・橫側板電視 0.8；冇 = 1） */
        faceScale?: number;
    };
}
