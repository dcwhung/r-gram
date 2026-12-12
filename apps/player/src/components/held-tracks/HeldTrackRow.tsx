import { memo } from 'react';
import type { HeldTrackRow as Row } from '../../app/heldTracksView';
import { t } from '../../i18n/t';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { heldRowHitLeft, heldRowHitRight } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { cssVars } from '../../utils/cssVars';
import { px } from '../svgNumber';
import { CLEAR_FILL } from './clearFill';
import { haloProps } from './TitleHalo';
import { heldTitleX, type ShownNote, type ShownRow } from './useShownTitles';

interface HeldTrackRowProps {
    layout: StageLayout;
    row: Row;
    /** 呢行中線嘅 y（未捲；捲動喺成欄嘅 transform） */
    y: number;
    accent: string;
    /** 顯示嘅歌名同簡介（已經截短，useShownTitles） */
    shown: ShownRow;
    /** 歌名白邊漸層嘅 id 開頭（成欄共用；TitleHalo） */
    haloId: string;
    /** 出現時飄落要遲幾耐（毫秒；null = 唔飄）。只喺 mount 嗰陣定，之後唔變（捲動唔會重播） */
    enterDelayMs?: number | null;
}

type BodyProps = Omit<HeldTrackRowProps, 'enterDelayMs'>;

/** 單曲簡介（D201；設計稿第 26 版補一 COLUMN_NOTE）：歌名後面同一行，細啲、淡啲，同歌名一樣有白邊 */
const RowNote = ({
    layout,
    note,
    y,
    haloId,
}: {
    layout: StageLayout;
    note: ShownNote;
    y: number;
    haloId: string;
}) => {
    const column = layout.heldTracks;
    return (
        <text
            data-part="held-note"
            className="held-note"
            dominantBaseline="central"
            x={px(note.x)}
            y={px(y)}
            fontSize={column.note.size}
            fillOpacity={column.note.opacity}
            strokeOpacity={column.note.opacity}
            {...haloProps(column.halo, haloId)}
        >
            {note.text}
        </text>
    );
};

/**
 * 透明範圍（由畫面左邊（HomeView：位置條）到 right + rowReach）、歌號（專輯色）、歌名（放唔落用「…」；有白邊，歌號冇，D179）、
 * 單曲簡介（T-159）。
 * 範圍唔係掣：只係蓋住下面嘅碟面，㩒落歌單欄唔會開弧線歌單（B-086 ①）；喺度拖照捲
 */
export const RowBody = ({ layout, row, y, accent, shown, haloId }: BodyProps) => {
    const column = layout.heldTracks;
    return (
        <>
            {/* U-37：撐到舞台邊，iPhone 就冇行範圍右邊嘅直線；唔接受 pointer，㩒右邊照舊到下面嘅碟 */}
            <rect
                data-part="held-row-span"
                x={0}
                y={px(y - column.pitch / 2)}
                width={DESIGN_WIDTH}
                height={column.pitch}
                fill={CLEAR_FILL}
                pointerEvents="none"
            />
            <rect
                data-part="held-hit"
                x={heldRowHitLeft(layout)}
                y={px(y - column.pitch / 2)}
                width={heldRowHitRight(layout) - heldRowHitLeft(layout)}
                height={column.pitch}
                fill={CLEAR_FILL}
            />
            <text
                data-part="held-number"
                className="held-number"
                dominantBaseline="central"
                x={column.x}
                y={px(y)}
                fontSize={px(column.size * column.number.scale)}
                fill={row.playable ? accent : undefined}
            >
                {row.number}
            </text>
            <text
                data-part="held-title"
                className="held-title"
                dominantBaseline="central"
                x={heldTitleX(layout)}
                y={px(y)}
                fontSize={column.size}
                {...haloProps(column.halo, haloId)}
            >
                {shown.title}
            </text>
            {shown.note && <RowNote layout={layout} note={shown.note} y={y} haloId={haloId} />}
        </>
    );
};

/**
 * 歌單欄一行（設計稿第 19 版 trackPanel()；backlog B-086 ①）：純睇，唔係掣、唔入 Tab 次序。
 * 讀屏讀歌號同全名；未有音檔 = 灰色，讀「未有音檔」（D11、D70）。memo：props 冇變（例如捲動）就唔再 render（W-043）
 */
export const HeldTrackRow = memo(function HeldTrackRow({
    enterDelayMs,
    ...body
}: HeldTrackRowProps) {
    const { row } = body;
    const names = { no: row.no, title: row.title };
    const entering = enterDelayMs !== null && enterDelayMs !== undefined;
    const classes = [
        'held-row',
        row.playable ? '' : 'held-row--off',
        entering ? 'held-row-in' : '',
    ];
    const style = entering ? cssVars({ '--enter-delay': `${enterDelayMs}ms` }) : undefined;
    return (
        <g
            role="listitem"
            className={classes.filter(Boolean).join(' ')}
            style={style}
            data-playable={row.playable}
            aria-label={t(row.playable ? 'list.track' : 'list.unavailable', names)}
        >
            <g aria-hidden="true">
                <RowBody {...body} />
            </g>
        </g>
    );
});
