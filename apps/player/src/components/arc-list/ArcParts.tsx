import { t } from '../../i18n/t';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { spindleHitRadius } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { pressable } from '../pressable';
import { dimHoleRadius, type HubKind, hubKindFor } from '../spindle/hubKind';
import { px } from '../svgNumber';

/**
 * 暗層個窿嘅半徑（設計稿第 21 版補一 dimHoleRadius()；D124）：壓碟 + dimGap（CD 開關 = 透明膠圈）。
 * 唱片壓碟照睇得清、照㩒得；行嘅感應範圍右端亦喺呢度
 */
export const hubClearRadius = (layout: StageLayout, hubKind: HubKind = hubKindFor()): number =>
    dimHoleRadius(layout, hubKind);

/** 弧線歌單嘅左右兩端：右 = 暗層個窿嘅邊，左 = 弧線最左（中心位置嗰行嘅 x） */
export const arcEnds = (layout: StageLayout) => ({
    right: layout.disc.x - hubClearRadius(layout),
    left: layout.disc.x - layout.arc.r,
});

/** 弧線上每行嘅感應範圍右端：去到暗層個窿嘅邊，但唔入唱片壓碟／唱片夾嘅感應範圍（佢嘅感應範圍不變，D124） */
export const rowHitRight = (layout: StageLayout): number =>
    Math.min(arcEnds(layout).right, layout.disc.x - spindleHitRadius(layout));

/**
 * 暗層（設計稿 dimLayer()）：成個舞台 80% 黑，中間留返唱片夾個窿；㩒暗位 = 收返（D25）。
 * 喺碟嘅座標（貼底組）入面：向上伸返多出嚟嘅高度，蓋住成個舞台連上下延伸（`top`、`height` 由 bleedSpan 計；T-117）。
 * 延伸部分畫暗但㩒唔到（舞台嘅擋板接住），同以前一樣。
 * `left`：左邊由邊度起（手機 0；Duo 打開・橫右屏 = −摺位闊，暗層連摺位一齊蓋，設計稿 DIM_HINGE）
 */
export const ArcVeil = ({
    layout,
    top,
    height,
    onClose,
    left = 0,
}: {
    layout: StageLayout;
    top: number;
    height: number;
    onClose: () => void;
    left?: number;
}) => {
    const { disc } = layout;
    const clear = px(hubClearRadius(layout));
    const hole = `M${px(disc.x - clear)} ${disc.y}a${clear} ${clear} 0 1 0 ${px(clear * 2)} 0a${clear} ${clear} 0 1 0 ${px(-clear * 2)} 0z`;
    const x = px(left);
    return (
        <path
            data-part="arc-veil"
            className="arc-veil"
            fillRule="evenodd"
            d={`M${x} ${px(top)}H${DESIGN_WIDTH}V${px(top + height)}H${x}z${hole}`}
            fill="#000"
            opacity={layout.list.veil}
            aria-label={t('list.close')}
            {...pressable(onClose)}
        />
    );
};

/**
 * 鍵盤 focus 標示（Functional Spec D161；WCAG 2.4.7；U-31 owner 揀白色）：中心位置嗰首歌名下面一條白色短線
 *（顏色同歌名一樣，喺 arcList.css），固定喺中心位置（同以前個框一樣唔跟捲動）。平時透明，
 * 歌單 `:focus-visible` 先出（arcList.css）；㩒、拖唔會出
 */
export const ArcFocusLine = ({ layout }: { layout: StageLayout }) => {
    const { focusSize, number, focusLine } = layout.list;
    const x = arcEnds(layout).left + focusSize * number.scale * number.gapEm + number.pad;
    return (
        <path
            data-part="arc-focus-line"
            className="arc-focus-line"
            d={`M${px(x)} ${px(layout.disc.y + focusLine.dy)}h${focusLine.length}`}
            strokeWidth={focusLine.width}
            strokeLinecap="round"
            pointerEvents="none"
            aria-hidden="true"
        />
    );
};

/** 冇歌（D39）：中心位置一行（設計稿 listLayer() 嘅 st.empty：揀中嗰行嘅位、字級） */
export const ArcEmpty = ({ layout, text }: { layout: StageLayout; text: string }) => (
    <text
        data-part="arc-empty"
        className="arc-empty"
        dominantBaseline="central"
        x={px(arcEnds(layout).left)}
        y={layout.disc.y}
        fontSize={layout.list.focusSize}
    >
        {text}
    </text>
);
