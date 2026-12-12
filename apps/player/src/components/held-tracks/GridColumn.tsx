import { type ReactNode, useState } from 'react';
import { MOTION } from '../../config/motion';
import { cssVars } from '../../utils/cssVars';

/**
 * 欄頂由出現至今轉過幾多次位（B-154）：0 = 未轉過（第一次出現唔飄）。「render 期間調整 state」：
 * 轉位嗰次 render 就換，唔使等 effect 閃一格。歌單欄重新 mount（換碟、打開字母盤）就由 0 再數。
 * `floatTop` false（打開・直，S-938）= 永遠 0：即時跳位
 */
export const useGridFloat = (top: number, floatTop: boolean): number => {
    const [shownTop, setShownTop] = useState(top);
    const [floats, setFloats] = useState(0);
    if (shownTop !== top) {
        setShownTop(top);
        setFloats(floats + 1);
    }
    return floatTop ? floats : 0;
};

interface GridColumnProps {
    /** 第幾欄（由 0 起；左 → 中 → 右） */
    col: number;
    /** useGridFloat：0 = 唔飄 */
    floats: number;
    children: ReactNode;
}

/**
 * 分欄歌單欄一欄（B-154；Duo 設計稿 gridFloat()、col-float）：欄頂轉咗位，成欄由右上淡入飄去新位
 *（heldTracks.css grid-col-float），一欄遲 gridColumnStaggerMs。行已經喺新位畫，呢層只做過場。
 * 每轉一次位以次數做 key 重新 mount，等 CSS 動畫由頭行
 */
export const GridColumn = ({ col, floats, children }: GridColumnProps) => {
    const floating = floats > 0;
    return (
        <g
            key={floats}
            data-part="grid-col"
            data-col={col}
            className={floating ? 'grid-col-float' : undefined}
            style={
                floating
                    ? cssVars({ '--col-delay': `${col * MOTION.scene.gridColumnStaggerMs}ms` })
                    : undefined
            }
        >
            {children}
        </g>
    );
};
