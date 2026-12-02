import type { StageLayout } from '../../stage/layouts';
import { ringPath } from '../disc/ringPath';
import { DIAL_HIT_PART } from '../knob/dialParts';

interface DialHitProps {
    layout: StageLayout;
    /** 字母盤開住先有 */
    open: boolean;
}

/**
 * 字母盤圈嘅感應範圍（Functional Spec D140；設計稿第 22 版 dialHit）：字母盤開住時，以旋鈕中心為圓心、
 * 底盤內半徑至外半徑嘅環。畫喺旋鈕嘅 slider 入面：喺圈上拖 = 擰旋鈕（同一個手勢），輕㩒冇反應（useKnobGesture）。
 * 透明；字母盤收住時唔存在。
 */
export const DialHit = ({ layout, open }: DialHitProps) => {
    const { dial, knob } = layout;
    if (!open) return null;
    return (
        <path
            data-part={DIAL_HIT_PART}
            fillRule="evenodd"
            d={ringPath(dial.outer, dial.inner)}
            transform={`translate(${knob.x} ${knob.y})`}
            fill="transparent"
        />
    );
};
