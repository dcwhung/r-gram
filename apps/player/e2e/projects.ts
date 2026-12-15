/*
 * E2E 嘅裝置（Playwright project）：尺寸揀喺 `src/stage/deviceClass.ts` 各範圍入面，`stageMode` 係嗰個尺寸
 * 應該攞到嘅舞台（smoke 用 deviceClass 同畫面兩邊都驗）。Duo 嘅尺寸跟 deviceClass 註解（設計稿 POSTURES）同單元測試。
 */
import type { StageMode } from '../src/stage/deviceClass';

export interface E2eDevice {
    name: string;
    width: number;
    height: number;
    /** 手指（`(pointer: coarse)`）；false = 滑鼠／觸控板（`(hover: hover) and (pointer: fine)`） */
    touch: boolean;
    stageMode: StageMode;
    /** 電腦機身（`isDesk`，CR-033 / T-172） */
    desk: boolean;
}

/** project 設定（playwright.config.ts）用得嘅 option（fixtures/test.ts 嘅 `device`） */
export interface E2eOptions {
    /** 而家呢個 project 嘅裝置 */
    device: E2eDevice;
}

export const E2E_DEVICES: readonly E2eDevice[] = [
    // 高身手機：驗貼頂 / 貼底（T-040）
    {
        name: 'phone-tall',
        width: 390,
        height: 844,
        touch: true,
        stageMode: 'portrait',
        desk: false,
    },
    // 9:16 左右嘅手機（iPhone SE / 8）
    { name: 'phone', width: 375, height: 667, touch: true, stageMode: 'portrait', desk: false },
    // 手機打橫：「請打直」（T-039、FR-018）
    {
        name: 'phone-landscape',
        width: 844,
        height: 390,
        touch: true,
        stageMode: 'rotate',
        desk: false,
    },
    // iPhone Duo 三個姿勢（POSTURES：426 × 612、612 × 876、876 × 612）
    {
        name: 'duo-closed',
        width: 426,
        height: 612,
        touch: true,
        stageMode: 'closed',
        desk: false,
    },
    {
        name: 'duo-open-portrait',
        width: 612,
        height: 876,
        touch: true,
        stageMode: 'openPortrait',
        desk: false,
    },
    {
        name: 'duo-open-landscape',
        width: 876,
        height: 612,
        touch: true,
        stageMode: 'split',
        desk: false,
    },
    // HomeView 正方形（HV_SCREEN_PX）
    { name: 'homeview', width: 544, height: 544, touch: true, stageMode: 'square', desk: false },
    // 電腦：Duo 打開・橫舞台 + 機身同枱面
    { name: 'desktop', width: 1280, height: 800, touch: false, stageMode: 'split', desk: true },
];
