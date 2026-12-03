import type { StageLayout } from '../../stage/layouts';
import { DIAL_HIT_PART } from '../knob/dialParts';

interface DialHitProps {
    layout: StageLayout;
    /** 字母盤開住先有 */
    open: boolean;
}

/**
 * 字母盤嘅擰碟範圍（Functional Spec D140；設計稿第 22 版 dialHit，補二：成個圓）：字母盤開住時，以旋鈕中心為圓心、
 * 半徑 = 字母盤外半徑嘅圓（旋鈕、刻度同字母圈之間嘅空位、字母圈）。畫喺旋鈕嘅 slider 入面、旋鈕身下面：
 * 喺圓入面拖 = 擰旋鈕（同一個手勢），旋鈕以外輕㩒冇反應（useKnobGesture）；㩒旋鈕本身照開收。
 * 透明；字母盤收住時唔存在。
 */
export const DialHit = ({ layout, open }: DialHitProps) => {
    const { dial, knob } = layout;
    if (!open) return null;
    return (
        <circle
            data-part={DIAL_HIT_PART}
            cx={knob.x}
            cy={knob.y}
            r={dial.outer}
            fill="transparent"
        />
    );
};
