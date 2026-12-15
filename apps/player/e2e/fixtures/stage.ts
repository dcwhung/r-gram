/*
 * 讀舞台嘅實際狀態（Stage.tsx 設喺外框嘅 CSS 變數同舞台嘅位置），同每個舞台模式嘅設計高度。
 */
import type { Page } from '@playwright/test';
import type { StageMode } from '../../src/stage/deviceClass';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../src/stage/fitStage';
import { DUO_OPEN_PORTRAIT_HEIGHT } from '../../src/stage/layouts/duoOpenPortrait';
import { DUO_PANE_HEIGHT } from '../../src/stage/layouts/duoPane';
import { SPLIT_SIZE } from '../../src/stage/layouts/splitSize';
import { SQUARE_DESIGN_HEIGHT } from '../../src/stage/layouts/square';

export { DESIGN_WIDTH };

/**
 * 每個模式嘅設計高度（單位）。直度（同「請打直」底下嘅舞台）係最少值：高身手機會再高；
 * 其他模式喺 projects.ts 揀嘅尺寸都比設計比例闊（按高度縮放），所以啱啱等於設計高度
 */
export const DESIGN_HEIGHT_FOR: Record<StageMode, number> = {
    portrait: DESIGN_HEIGHT,
    rotate: DESIGN_HEIGHT,
    split: SPLIT_SIZE.height,
    closed: DUO_PANE_HEIGHT,
    openPortrait: DUO_OPEN_PORTRAIT_HEIGHT,
    square: SQUARE_DESIGN_HEIGHT,
};

/** 高度可以大過設計高度嘅模式（闊度填滿，高出嘅記做 `--stage-extra`） */
export const GROWS_TALLER: ReadonlySet<StageMode> = new Set(['portrait', 'rotate']);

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
