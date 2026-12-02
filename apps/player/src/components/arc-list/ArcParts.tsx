import { t } from '../../i18n/t';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { spindleHitRadius } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { pressable } from '../pressable';
import { dimHoleRadius, type HubKind, hubKindFor } from '../spindle/hubKind';
import { px } from '../svgNumber';

/**
 * 暗層個窿嘅半徑（設計稿第 21 版補一 dimHoleRadius()；D124）：壓碟 + dimGap（CD 開關 = 透明膠圈）。
 * 唱片壓碟照睇得清、照㩒得，框嘅右端亦喺呢度
 */
export const hubClearRadius = (layout: StageLayout, hubKind: HubKind = hubKindFor()): number =>
    dimHoleRadius(layout, hubKind);

/** 框嘅右端（接住暗層個窿）同弧線最左（揀中嗰行嘅 x） */
export const frameEnds = (layout: StageLayout) => ({
    right: layout.disc.x - hubClearRadius(layout),
    left: layout.disc.x - layout.arc.r,
});

/** 弧線上每行嘅感應範圍右端：去到框嘅右端，但唔入唱片壓碟／唱片夾嘅感應範圍（佢嘅感應範圍不變，D124） */
export const rowHitRight = (layout: StageLayout): number =>
    Math.min(frameEnds(layout).right, layout.disc.x - spindleHitRadius(layout));

/**
 * 暗層（設計稿 dimLayer()）：成個舞台 80% 黑，中間留返唱片夾個窿；㩒暗位 = 收返（D25）。
 * 喺碟嘅座標（貼底組）入面：向上伸返多出嚟嘅高度，蓋住成個舞台連上下延伸（`top`、`height` 由 bleedSpan 計；T-117）。
 * 延伸部分畫暗但㩒唔到（舞台嘅擋板接住），同以前一樣
 */
export const ArcVeil = ({
    layout,
    top,
    height,
    onClose,
    entering = false,
}: {
    layout: StageLayout;
    top: number;
    height: number;
    onClose: () => void;
    /** 由歌單欄開：淡入（設計稿第 19 版 list-dim-in） */
    entering?: boolean;
}) => {
    const { disc } = layout;
    const clear = px(hubClearRadius(layout));
    const hole = `M${px(disc.x - clear)} ${disc.y}a${clear} ${clear} 0 1 0 ${px(clear * 2)} 0a${clear} ${clear} 0 1 0 ${px(-clear * 2)} 0z`;
    return (
        <path
            data-part="arc-veil"
            className={entering ? 'arc-veil arc-veil--in' : 'arc-veil'}
            fillRule="evenodd"
            d={`M0 ${px(top)}H${DESIGN_WIDTH}V${px(top + height)}H0z${hole}`}
            fill="#000"
            opacity={layout.list.veil}
            aria-label={t('list.close')}
            {...pressable(onClose)}
        />
    );
};

/**
 * 白色框線（設計稿 focusFrame()）：右端接住唱片夾，左邊圓頭喺弧線左邊 gap 之外；線粗唔跟縮放。
 * 由歌單欄開：等一陣先由唱片夾向左伸出（設計稿第 19 版 list-frame-in）
 */
export const ArcFrame = ({
    layout,
    entering = false,
}: {
    layout: StageLayout;
    entering?: boolean;
}) => {
    const { frame } = layout.list;
    const { right, left } = frameEnds(layout);
    const half = frame.height / 2;
    const d = `M0 ${-half}H${px(left - frame.gap - right)}a${half} ${half} 0 0 0 0 ${frame.height}H0`;
    return (
        <g transform={`translate(${px(right)} ${layout.disc.y})`} aria-hidden="true">
            {entering ? (
                <g className="arc-frame-in">
                    <path
                        data-part="arc-frame"
                        className="arc-frame"
                        d={d}
                        fill="none"
                        strokeWidth={frame.stroke}
                        vectorEffect="non-scaling-stroke"
                        pointerEvents="none"
                    />
                </g>
            ) : (
                <path
                    data-part="arc-frame"
                    className="arc-frame"
                    d={d}
                    fill="none"
                    strokeWidth={frame.stroke}
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                />
            )}
        </g>
    );
};

/** 冇歌（D39）：框入面一行（設計稿 listLayer() 嘅 st.empty：揀中嗰行嘅位、字級） */
export const ArcEmpty = ({ layout, text }: { layout: StageLayout; text: string }) => (
    <text
        data-part="arc-empty"
        className="arc-empty"
        dominantBaseline="central"
        x={px(frameEnds(layout).left)}
        y={layout.disc.y}
        fontSize={layout.list.focusSize}
    >
        {text}
    </text>
);
