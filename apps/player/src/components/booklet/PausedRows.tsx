import type { CSSProperties } from 'react';
import { BEFORE_FIRST_LINE, type ColumnRow } from '../../lyrics/pausedColumn';
import type { PlainColumn } from '../../lyrics/plainColumn';
import { px } from '../svgNumber';

/** 列中心 = 列頂 + 半列 */
const HALF_ROW = 0.5;

export interface RowsProps {
    column: PlainColumn;
    rows: readonly ColumnRow[];
    current: number;
    /** 每列嘅 fill-opacity：唱緊嗰句、其他 */
    alpha: { now: number; other: number };
}

interface Placed {
    row: ColumnRow;
    /** 第幾列（排位） */
    index: number;
}

/** 連續屬於同一項嘅列放埋一組（長句幾列 = 一項） */
const byItem = (rows: readonly ColumnRow[]): Placed[][] =>
    rows.reduce<Placed[][]>((groups, row, index) => {
        const last = groups.at(-1);
        if (last?.[0]?.row.item === row.item) last.push({ row, index });
        else groups.push([{ row, index }]);
        return groups;
    }, []);

/** 一列字（data-column-row = 第幾列）；空行冇字 */
const RowText = ({
    column,
    placed,
    now,
    style,
}: {
    column: PlainColumn;
    placed: Placed;
    now: boolean;
    style: CSSProperties;
}) =>
    placed.row.text ? (
        <text
            data-column-row={placed.index}
            className={now ? 'booklet-paused-text booklet-paused-text--now' : 'booklet-paused-text'}
            x={column.x + placed.row.indent}
            y={px(column.top + column.pitch * (placed.index + HALF_ROW))}
            dominantBaseline="central"
            fontSize={column.size}
            style={style}
        >
            {placed.row.text}
        </text>
    ) : (
        <g data-column-row={placed.index} />
    );

/**
 * 每項一組（data-column-item = 第幾項）：有字嘅句 = listitem（Plan T-141 A10），空行讀屏唔讀；
 * 唱緊嗰句 aria-current、粗、最光
 */
export const ColumnRows = ({ column, rows, current, alpha }: RowsProps) =>
    byItem(rows).map((group) => {
        const item = group[0]?.row.item ?? BEFORE_FIRST_LINE;
        const now = item === current;
        const blank = group.every(({ row }) => !row.text);
        const style: CSSProperties = { fillOpacity: now ? alpha.now : alpha.other };
        return (
            <g
                key={item}
                data-column-item={item}
                role={blank ? undefined : 'listitem'}
                aria-hidden={blank || undefined}
                aria-current={now || undefined}
            >
                {group.map((placed) => (
                    <RowText key={placed.index} {...{ column, placed, now, style }} />
                ))}
            </g>
        );
    });
