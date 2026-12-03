import type { ReactNode } from 'react';
import { dimHoleRadius, hubKindFor } from '../spindle/hubKind';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { px } from '../svgNumber';

/** mask 嘅值：白 = 見到、黑 = 睇唔到（唔係畫面顏色） */
const MASK_SHOW = '#fff';
const MASK_HIDE = '#000';

const Fade = ({ id, from, to }: { id: string; from: number; to: number }) => (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={px(from)} x2={px(to)} y1={0} y2={0}>
        <stop offset={0} stopColor={MASK_SHOW} />
        <stop offset={1} stopColor={MASK_HIDE} />
    </linearGradient>
);

/**
 * 連續捲動嘅右邊淡出（T-135；設計稿第 23 版 rollMarkup() 嘅固定 mask）：唱片壓碟高度（碟心 ± roll.bandHalf）入面
 * 喺壓碟前面收（fadeBand），其他位置去到畫面右邊留 edgeGap（cutFade）。座標以碟心做 0（同句一樣）。
 * 組入面墊一個透明嘅全範圍長方形（roll-extent）：WebKit 畫有 mask 嘅組會剪到入面內容嘅框，
 * 而文字嘅框只有第一個字體（Latin）咁高（T-133），有佢就唔會剪到中文字頂
 */
export const RollMask = ({
    id,
    layout,
    children,
}: {
    id: string;
    layout: StageLayout;
    children: ReactNode;
}) => {
    const { disc, booklet } = layout;
    const { roll, rim, cutFade, edgeGap } = booklet.lyrics;
    const bandRight = -dimHoleRadius(layout, hubKindFor()) - rim;
    const edge = DESIGN_WIDTH - edgeGap - disc.x;
    const area = { x: -disc.x, y: -disc.y, width: DESIGN_WIDTH, height: DESIGN_HEIGHT };
    const band = { x: area.x, y: -roll.bandHalf, width: DESIGN_WIDTH, height: roll.bandHalf * 2 };
    return (
        <>
            <defs>
                <Fade id={`${id}-far`} from={edge - cutFade} to={edge} />
                <Fade id={`${id}-band`} from={bandRight - roll.fadeBand} to={bandRight} />
                <mask id={id} maskUnits="userSpaceOnUse" {...area}>
                    <rect {...area} fill={`url(#${id}-far)`} />
                    <rect {...band} fill={MASK_HIDE} />
                    <rect {...band} fill={`url(#${id}-band)`} />
                </mask>
            </defs>
            <g mask={`url(#${id})`}>
                <rect data-part="roll-extent" {...area} fill="transparent" />
                {children}
            </g>
        </>
    );
};
