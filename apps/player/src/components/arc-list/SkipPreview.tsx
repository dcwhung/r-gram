import { useLayoutEffect, useMemo, useRef } from 'react';
import type { SkipView } from '../../app/homeView';
import { t } from '../../i18n/t';
import type { StageLayout } from '../../stage/layouts';
import type { TextMeasure } from '../../utils/textMeasure';
import { ringPath } from '../disc/ringPath';
import { Icon, ICON_GRID } from '../icons/Icon';
import { dimHoleRadius, hubKindFor } from '../spindle/hubKind';
import type { SkipDrag, SkipMotion } from './skipMotion';
import { applySkipPreview, collectSkipNodes } from './skipPreviewDom';
import { type SkipRowLabel, skipRowLabel, skipSide } from './skipPreviewRows';
import { useArcTitles } from './useArcTitles';
import './arcList.css';

interface SkipPreviewProps {
    layout: StageLayout;
    skip: SkipView;
    drag: SkipDrag;
    motion: SkipMotion;
    measure: TextMeasure;
}

/** 一行：（目標行先有）icon、歌號（重頭播起冇）、歌名；位置同光暗由 applySkipPreview 每格改 */
const SkipRow = ({
    j,
    label,
    accent,
    icon,
}: {
    j: number;
    label: SkipRowLabel;
    accent: string;
    icon: 'skipNext' | 'skipBack' | null;
}) => (
    <g data-skip-row={j} visibility="hidden">
        {icon && (
            <g data-skip="icon" data-icon={icon}>
                <Icon name={icon} cx={0} cy={0} size={ICON_GRID} color={accent} />
            </g>
        )}
        {label.number !== null && (
            <text
                data-skip="number"
                className="arc-number"
                dominantBaseline="central"
                fill={accent}
            >
                {label.number}
            </text>
        )}
        <text data-skip="title" className="arc-title" dominantBaseline="central">
            {label.title}
        </text>
    </g>
);

/** 而家嗰首上下 rows + 1 行（撥到一行時，另一邊會多見一行） */
const rowRange = (layout: StageLayout) => {
    const reach = layout.skipPreview.rows + 1;
    return Array.from({ length: reach * 2 + 1 }, (_, at) => at - reach);
};

/**
 * 碟面上下撥嘅弧線預覽（T-140；Functional Spec D163；設計稿第 24 版 B2 swipeArcPreview()）：碟面淡淡哋壓暗，
 * 出弧線歌單嘅幾行（同歌單一樣嘅字款同排法），跟手指移一行；目標行（下一首、上一首、重頭播起）前面有實心雙三角
 *（專輯色）。純畫面：aria-hidden、唔入 Tab、唔接 pointer。行嘅字只喺方向／目標變先 render；撥嘅進度由
 * motion 直接改屬性（唔經 React render）
 */
export const SkipPreview = ({ layout, skip, drag, motion, measure }: SkipPreviewProps) => {
    const root = useRef<SVGGElement>(null);
    const titles = useArcTitles(skip.rows, layout, measure);
    const side = skipSide(drag.step);
    const icon = drag.step === 1 ? 'skipNext' : 'skipBack';
    const rows = useMemo(() => {
        const labels = { ...skip, titles, drag, restartText: t('track.restart') };
        return rowRange(layout).map((j) => ({ j, label: skipRowLabel(labels, j) }));
    }, [skip, titles, drag, layout]);
    useLayoutEffect(() => {
        const element = root.current;
        if (!element) return undefined;
        const nodes = collectSkipNodes(element);
        const apply = () => applySkipPreview(nodes, layout, motion, side);
        apply();
        return motion.subscribe(apply);
    }, [rows, layout, motion, side]);
    const { disc } = layout;
    return (
        <g ref={root} data-part="skip-preview" aria-hidden="true" pointerEvents="none">
            <path
                data-skip="wash"
                className="skip-wash"
                fillRule="evenodd"
                d={ringPath(disc.r, dimHoleRadius(layout, hubKindFor()))}
                transform={`translate(${disc.x} ${disc.y})`}
                fillOpacity={0}
            />
            {rows.map(({ j, label }) =>
                label ? (
                    <SkipRow
                        key={j}
                        j={j}
                        label={label}
                        accent={skip.accent}
                        icon={j === side ? icon : null}
                    />
                ) : null,
            )}
        </g>
    );
};
