import { DESIGN_WIDTH } from '../../stage/fitStage';
import type { ColumnMetrics } from './columnLayout';
import { px, ratio } from '../svgNumber';

/** 撐闊範圍嘅填色：完全透明（淨係撐大有 mask 嗰層嘅範圍） */
const CLEAR = 'transparent';

/** mask 嘅值：白 = 見到、黑 = 睇唔到（唔係畫面顏色） */
const MASK_SHOW = '#fff';
const MASK_HIDE = '#000';

interface ColumnEdgesProps {
    /** clipPath 同 mask 嘅 id 開頭 */
    id: string;
    top: number;
    room: number;
    /** 頂底淡出高度 */
    fade: number;
    metrics: ColumnMetrics;
}

export const clipRef = (id: string) => `url(#${id}-clip)`;
export const fadeRef = (id: string) => `url(#${id}-mask)`;

/**
 * 欄嘅邊（設計稿第 18 版 trackPanel()）：clipPath 剪走欄外嘅行（連透明範圍；行唔係掣，剪走係等欄外睇唔到嘅行
 * 唔會擋住字母盤）；mask 做頂（捲咗先有）同底（下面仲有先有）淡出
 */
export const ColumnEdges = ({ id, top, room, fade, metrics }: ColumnEdgesProps) => {
    const edge = ratio(fade / room);
    return (
        <>
            <clipPath id={`${id}-clip`} data-part="held-clip">
                <rect x={0} y={top} width={DESIGN_WIDTH} height={px(room)} />
            </clipPath>
            <linearGradient
                id={`${id}-fade`}
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={top}
                x2={0}
                y2={px(top + room)}
            >
                <stop offset={0} stopColor={metrics.fadeTop ? MASK_HIDE : MASK_SHOW} />
                <stop offset={edge} stopColor={MASK_SHOW} />
                <stop offset={ratio(1 - edge)} stopColor={MASK_SHOW} />
                <stop offset={1} stopColor={metrics.fadeBottom ? MASK_HIDE : MASK_SHOW} />
            </linearGradient>
            <mask
                id={`${id}-mask`}
                maskUnits="userSpaceOnUse"
                x={0}
                y={top}
                width={DESIGN_WIDTH}
                height={px(room)}
            >
                <rect
                    x={0}
                    y={top}
                    width={DESIGN_WIDTH}
                    height={px(room)}
                    fill={`url(#${id}-fade)`}
                />
            </mask>
        </>
    );
};

/**
 * 有 mask 嗰層入面一個透明、唔接受 pointer 嘅長方形，橫跨成個舞台、同欄一樣高（U-34）：WebKit 將有 mask 嘅一層
 * 按內容範圍畫，範圍右邊本來係行嘅感應範圍右邊（喺碟上面），iPhone 上會露出一條淺色直線；撐到舞台邊就睇唔到。
 * 唔接受 pointer：㩒欄右邊照舊㩒到下面嘅碟
 */
export const ColumnSpan = ({ top, room }: { top: number; room: number }) => (
    <rect
        data-part="held-span"
        aria-hidden="true"
        pointerEvents="none"
        x={0}
        y={top}
        width={DESIGN_WIDTH}
        height={px(room)}
        fill={CLEAR}
    />
);
