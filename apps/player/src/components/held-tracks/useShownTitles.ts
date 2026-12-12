import { useMemo } from 'react';
import type { HeldTrackRow } from '../../app/heldTracksView';
import type { StageLayout } from '../../stage/layouts';
import type { TextFont, TextMeasure } from '../../utils/textMeasure';
import { truncateLine } from '../../utils/truncateLine';
import { fitNote } from '../info-block/noteLine';

/** 歌名由歌號之後開始 */
export const heldTitleX = ({ heldTracks: column }: StageLayout): number =>
    column.x + column.number.width;

/** 歌名後面嘅簡介（T-159）：截好嘅字同 x */
export interface ShownNote {
    text: string;
    x: number;
}

/** 一行顯示嘅字：歌名（已截短）同簡介（冇 = null） */
export interface ShownRow {
    title: string;
    note: ShownNote | null;
}

/** 設計稿 trackPanel()：歌名 MIXED 500；簡介 MIXED 正常字重（同左上一樣）。分欄歌單欄（TrackGrid）共用 */
export const fontsOf = ({ heldTracks: column, typography: { weights } }: StageLayout) => ({
    title: { family: 'mixed', size: column.size, weight: weights.medium, spacing: 0 } as TextFont,
    note: {
        family: 'mixed',
        size: column.note.size,
        weight: weights.regular,
        spacing: column.note.fitSpacing,
    } as TextFont,
});

/**
 * 一行：歌名放唔落用「…」；單曲簡介跟喺歌名後面（D201；設計稿第 26 版補一 trackPanel()），
 * 剩位唔夠 `minChars` 個字就唔出，放唔落截斷
 */
const shownRow = (row: HeldTrackRow, layout: StageLayout, measure: TextMeasure): ShownRow => {
    const { right, note } = layout.heldTracks;
    const fonts = fontsOf(layout);
    const x = heldTitleX(layout);
    const title = truncateLine(row.title, right - x, (text) => measure(text, fonts.title));
    const noteX = x + measure(title, fonts.title) + note.gap;
    const room = right - noteX;
    if (!row.note || room <= note.size * note.minChars) return { title, note: null };
    const text = fitNote(row.note, room, (line) => measure(line, fonts.note));
    return { title, note: { text, x: noteX } };
};

/**
 * 每行顯示嘅歌名同簡介（設計稿第 18 版 trackPanel()）。只喺行、版面（闊度）或者量字函數變先計
 *（review W-043：之前每捲一格就重新量晒所有行，一下滾輪幾百次量字）
 */
export const useShownTitles = (
    rows: readonly HeldTrackRow[],
    layout: StageLayout,
    measure: TextMeasure,
): readonly ShownRow[] =>
    useMemo(() => rows.map((row) => shownRow(row, layout, measure)), [rows, layout, measure]);
