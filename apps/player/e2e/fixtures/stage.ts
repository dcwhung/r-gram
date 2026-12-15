/*
 * 讀舞台嘅實際狀態（Stage.tsx 設喺外框嘅 CSS 變數同舞台嘅位置），同每個舞台模式「應該」點縮放。
 * 預期值直接 call 播放端嘅純函數（fitStage / fitPaneStage / fitSplitStage / fitDeskStage），用實際 viewport 計：
 * 設計高度或者縮放規則一改，smoke 跟住改，唔使靠揀嘅尺寸啱啱比設計比例闊（review S-1002）。
 * 呢個表同 `useStageFit` 嘅 `FIT_FOR` 一樣分模式；兩邊分歧 smoke 會 fail（useStageFit 冇 export 個表，
 * 佢連住 React 同 viewport 事件，唔適合喺 Node 入面 import）。
 */
import type { Page } from '@playwright/test';
import type { StageMode } from '../../src/stage/deviceClass';
import { fitDeskStage } from '../../src/stage/fitDeskStage';
import { fitSplitStage } from '../../src/stage/fitSplitStage';
import { DESIGN_WIDTH, fitPaneStage, fitStage, type StageFit } from '../../src/stage/fitStage';
import { DUO_OPEN_PORTRAIT_HEIGHT } from '../../src/stage/layouts/duoOpenPortrait';
import { DUO_PANE_HEIGHT } from '../../src/stage/layouts/duoPane';
import { SQUARE_DESIGN_HEIGHT } from '../../src/stage/layouts/square';

export { DESIGN_WIDTH };

type FitFor = (width: number, height: number) => StageFit;

/** 桌面 Chromium 冇安全區（`env(safe-area-inset-*)` = 0），所以唔傳 insets */
const FIT_FOR: Record<StageMode, FitFor> = {
    portrait: fitStage,
    rotate: fitStage,
    split: fitSplitStage,
    closed: (width, height) => fitPaneStage(width, height, DUO_PANE_HEIGHT),
    openPortrait: (width, height) => fitPaneStage(width, height, DUO_OPEN_PORTRAIT_HEIGHT),
    square: (width, height) => fitPaneStage(width, height, SQUARE_DESIGN_HEIGHT),
};

/** 呢個模式（電腦機身 = `split` + `desk`）喺呢個 viewport 應該攞到嘅縮放 */
export const expectedFit = (
    mode: StageMode,
    desk: boolean,
    viewport: { width: number; height: number },
): StageFit =>
    mode === 'split' && desk
        ? fitDeskStage(viewport.width, viewport.height)
        : FIT_FOR[mode](viewport.width, viewport.height);

export interface Box {
    left: number;
    top: number;
    width: number;
    height: number;
}

export interface StageState {
    /** `--u` 原文（例如 `0.3611px`） */
    unitText: string;
    heightUnits: number;
    /** 舞台（`data-testid="stage"`）喺 viewport 嘅位置 */
    stage: Box;
    viewport: { width: number; height: number };
}

export const readStage = (page: Page): Promise<StageState> =>
    page.evaluate(() => {
        const frame = document.querySelector<HTMLElement>('[data-testid="stage-frame"]');
        const stage = document.querySelector<HTMLElement>('[data-testid="stage"]');
        if (!frame || !stage) throw new Error('stage is not mounted');
        const style = getComputedStyle(frame);
        const { left, top, width, height } = stage.getBoundingClientRect();
        return {
            unitText: style.getPropertyValue('--u').trim(),
            heightUnits: Number(style.getPropertyValue('--stage-height-units')),
            stage: { left, top, width, height },
            viewport: { width: window.innerWidth, height: window.innerHeight },
        };
    });

/** 頁面有冇得捲：內容大過視窗，或者捲動之後位置唔係 0 */
export const readScroll = (page: Page) =>
    page.evaluate(() => {
        const root = document.scrollingElement ?? document.documentElement;
        const overflow = {
            x: root.scrollWidth - root.clientWidth,
            y: root.scrollHeight - root.clientHeight,
        };
        window.scrollTo(root.scrollWidth, root.scrollHeight);
        return { overflow, scrolled: { x: window.scrollX, y: window.scrollY } };
    });

/** 主要輸入（useStageMode 用嘅兩條 media query）喺呢個 project 嘅瀏覽器入面係乜 */
export const readPointer = (page: Page, queries: { coarse: string; fine: string }) =>
    page.evaluate(
        ({ coarse, fine }) => ({
            coarsePointer: window.matchMedia(coarse).matches,
            finePointer: window.matchMedia(fine).matches,
        }),
        queries,
    );
