/*
 * 暫停時歌書歌詞直排（純函數；T-141；Functional Spec D168；設計稿第 24 版補一 B columnRows()、columnRange()、
 * rollCurrentItem()）。版面同冇時間標記一樣（plainColumn、plainRows）；每項（句或者一段空白行）照 rollRows 合併，
 * 空白格 = 一個空列。打開時暫停嗰刻唱緊嗰句（幾列嘅中間）對正碟心高度（同弧線而家嗰句一樣高，交叉淡出時唔跳；
 * 用戶 2026-12-04「對正 play button 高度」），頭尾唔捲過界；未唱第一句 = 由頂開始。
 */
import type { StageLayout } from '../stage/layouts';
import { plainRows } from './plainColumn';
import { arcFocusPoint } from './rollPose';
import type { RollRow, RollSource } from './rollPosition';
import type { MeasureAt, WrappedRow } from './wrapLine';

export interface ColumnRow extends WrappedRow {
    /** 屬於第幾項（rollRows 嘅項號） */
    item: number;
}

/** 未唱第一句 */
export const BEFORE_FIRST_LINE = -1;

const HALF = 0.5;

/** 每項斷成幾列（同冇時間標記一樣嘅斷法同縮入）；空白格一列冇字 */
export const pausedRows = (
    items: readonly RollRow[],
    layout: StageLayout,
    measure: MeasureAt,
): ColumnRow[] =>
    items.flatMap((row, item) =>
        row.text === ''
            ? [{ text: '', indent: 0, item }]
            : plainRows([row], layout, measure).map((wrapped) => ({ ...wrapped, item })),
    );

/** 暫停嗰刻唱緊嘅句：最後一句已經開始唱嘅（空白格唔計）；未唱第一句 = BEFORE_FIRST_LINE */
export const pausedCurrent = (t: number, { rows }: RollSource): number =>
    rows.findLastIndex((row) => row.text !== '' && row.start !== null && row.start <= t);

/**
 * 唱緊嗰句對正嘅高度（舞台座標）：弧線而家嗰句嘅高度（手機 = 碟心 = play button；Duo 打開・直機蓋 = 中心行 510，
 * D203 跟歌詞落）。碟喺貼底組，高身手機跟住向下移 extraUnits
 */
export const pausedCentre = (layout: StageLayout, extraUnits: number): number =>
    arcFocusPoint(layout).y + extraUnits;

export interface ColumnBox {
    /** 列距 */
    pitch: number;
    /** 欄高 */
    room: number;
    /** 對正位喺欄頂下面幾多 */
    centre: number;
}

/** 打開時捲咗幾多（設計單位）：而家嗰句幾列嘅中間喺對正位，夾喺 0 同可以捲嘅最多之間 */
export const pausedOffset = (
    rows: readonly ColumnRow[],
    current: number,
    { pitch, room, centre }: ColumnBox,
): number => {
    const first = rows.findIndex((row) => row.item === current);
    if (first < 0) return 0;
    const count = rows.filter((row) => row.item === current).length;
    const most = Math.max(0, rows.length * pitch - room);
    return Math.min(most, Math.max(0, pitch * (first + count * HALF) - centre));
};
