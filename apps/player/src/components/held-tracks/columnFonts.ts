import type { StageLayout } from '../../stage/layouts';
import type { TextFont } from '../../utils/textMeasure';

/**
 * 設計稿 trackPanel()：歌名 MIXED 500；簡介 MIXED 正常字重（同左上一樣）。
 * 歌單欄（useShownTitles）同分欄歌單欄（TrackGrid）共用；純函數（B-155）
 */
export const fontsOf = ({ heldTracks: column, typography: { weights } }: StageLayout) => ({
    title: { family: 'mixed', size: column.size, weight: weights.medium, spacing: 0 } as TextFont,
    note: {
        family: 'mixed',
        size: column.note.size,
        weight: weights.regular,
        spacing: column.note.fitSpacing,
    } as TextFont,
});
