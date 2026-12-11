import { memo } from 'react';
import type { HeldTrackRow } from '../../app/heldTracksView';
import { t } from '../../i18n/t';
import type { StageLayout } from '../../stage/layouts';
import { cssVars } from '../../utils/cssVars';
import { px } from '../svgNumber';
import { haloProps } from './TitleHalo';
import type { GridCell } from './trackGrid';

interface GridRowProps {
    layout: StageLayout;
    row: HeldTrackRow;
    cell: GridCell;
    /** 已經截短嘅歌名 */
    title: string;
    accent: string;
    /** 呢行用嘅白邊漸層 id 開頭（第一欄漸變、之後實色；TrackGrid 揀） */
    haloId: string;
    /** 出現時飄落要遲幾耐（毫秒）；null = 唔飄 */
    enterDelayMs: number | null;
}

/**
 * 分欄歌單欄一行（Duo 設計稿 trackGrid()）：歌號（專輯色）同歌名，兩樣都有白邊（solidHaloFrom 有值時歌號都有）。
 * 純睇：唔係掣、唔入 Tab 次序；讀屏讀歌號同全名，未有音檔 = 灰色，讀「未有音檔」（同手機歌單欄一樣）
 */
export const GridRow = memo(function GridRow(props: GridRowProps) {
    const { layout, row, cell, title, accent, haloId, enterDelayMs } = props;
    const column = layout.heldTracks;
    const entering = enterDelayMs !== null;
    const classes = [
        'held-row',
        row.playable ? '' : 'held-row--off',
        entering ? 'held-row-in' : '',
    ];
    const halo = haloProps(column.halo, haloId);
    return (
        <g
            role="listitem"
            data-part="grid-row"
            data-col={cell.col}
            className={classes.filter(Boolean).join(' ')}
            style={entering ? cssVars({ '--enter-delay': `${enterDelayMs}ms` }) : undefined}
            aria-label={t(row.playable ? 'list.track' : 'list.unavailable', {
                no: row.no,
                title: row.title,
            })}
        >
            <g aria-hidden="true">
                <text
                    data-part="held-number"
                    className="held-number"
                    dominantBaseline="central"
                    x={px(cell.x)}
                    y={px(cell.y)}
                    fontSize={px(column.size * column.number.scale)}
                    fill={row.playable ? accent : undefined}
                    {...halo}
                >
                    {row.number}
                </text>
                <text
                    data-part="held-title"
                    className="held-title"
                    dominantBaseline="central"
                    x={px(cell.x + column.number.width)}
                    y={px(cell.y)}
                    fontSize={column.size}
                    {...halo}
                >
                    {title}
                </text>
            </g>
        </g>
    );
});
