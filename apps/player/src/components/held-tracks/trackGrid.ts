/*
 * 分欄歌單欄嘅幾何（純函數；CR-030 T-091d；Duo 設計稿 trackGrid()）：每欄最多 `grid.rows` 行、最多 `grid.cols` 欄；
 * 欄數 = 歌數 ÷ rows 向上取整，每欄行數平均；欄闊 = (right − x) ÷ max(欄數, widthCols)（歌少用闊欄）。
 * 純睇、唔捲：放唔落嘅歌唔畫
 */
import type { HeldTracksGridLayout, HeldTracksLayout } from '../../stage/layouts';
import type { EntranceTiming } from './columnLayout';

/** 一行嘅位置：第幾首（由 0 起）、第幾欄、歌號 x、中線 y */
export interface GridCell {
    index: number;
    col: number;
    x: number;
    y: number;
}

export interface TrackGridShape {
    cells: GridCell[];
    /** 一欄幾闊（設計單位） */
    colWidth: number;
    /** 歌名可用嘅闊度：欄闊減歌號同欄距 */
    titleRoom: number;
}

/** 行喺欄入面嘅中線（設計稿 pitch × (行 + 0.5)） */
const HALF_ROW = 0.5;

export const trackGrid = (
    count: number,
    column: HeldTracksLayout,
    grid: HeldTracksGridLayout,
    top: number,
): TrackGridShape => {
    const shown = Math.min(count, grid.rows * grid.cols);
    const cols = Math.ceil(shown / grid.rows);
    const perCol = Math.ceil(shown / Math.max(1, cols));
    const colWidth = (column.right - column.x) / Math.max(cols, grid.widthCols);
    const cells = Array.from({ length: shown }, (_, index) => {
        const col = Math.floor(index / perCol);
        const y = top + column.pitch * ((index % perCol) + HALF_ROW);
        return { index, col, x: column.x + col * colWidth, y };
    });
    return { cells, colWidth, titleRoom: colWidth - column.number.width - grid.colGap };
};

/**
 * 出現時每行遲幾耐（設計稿 PANEL_FLOAT、panelFresh）：逐行遲 stagger；行多就縮短，成欄攤開唔超過 spread。
 * 唔捲，所以全部行都飄
 */
export const gridEntranceDelays = (
    count: number,
    { staggerMs, spreadMs }: EntranceTiming,
): number[] => {
    const stagger = Math.min(staggerMs, spreadMs / Math.max(1, count));
    return Array.from({ length: count }, (_, index) => index * stagger);
};
