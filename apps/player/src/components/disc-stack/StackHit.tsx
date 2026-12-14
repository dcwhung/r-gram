import { orbitCentre } from '../../stage/geometry';
import { DIAL_PART_PROPS } from '../knob/dialParts';
import { px } from '../svgNumber';
import { slotAngle, stackHitSlots } from './stackDrag';
import { STACK_INDEX, type StackDragOptions, useStackDrag } from './useStackDrag';

/**
 * 碟疊嘅揀碟範圍（CR-032 D233–D236；設計稿第 30 版 data-stack）：字母盤開住時，轉盤上嗰隻同弧線上見到嘅鄰碟
 *（前 showBefore、後 showAfter 隻，喺刻度頭尾截斷）每隻一個透明圓。拖 = 碟疊沿弧線跟手指；輕㩒鄰碟 = 轉去嗰隻。
 * 屬於字母盤（DIAL_PART：㩒佢唔收字母盤，D235）；讀屏唔讀（旋鈕嘅 slider 負責）。後面嘅碟畫喺上面（同碟疊一樣）。
 * 字母盤收住時唔存在
 */
export const StackHit = (props: StackDragOptions) => {
    const handlers = useStackDrag(props);
    const { layout, current, positions, open } = props;
    if (!open) return null;
    const r = px(layout.disc.r * layout.orbit.scale);
    return (
        <g data-part="stack-hit" aria-hidden="true" {...DIAL_PART_PROPS} {...handlers}>
            {stackHitSlots(current, positions, layout.orbit).map((index) => {
                const centre = orbitCentre(layout, slotAngle(layout, index - current));
                const at = { [STACK_INDEX]: index };
                return (
                    <circle
                        key={index}
                        {...at}
                        cx={px(centre.x)}
                        cy={px(centre.y)}
                        r={r}
                        fill="transparent"
                    />
                );
            })}
        </g>
    );
};
