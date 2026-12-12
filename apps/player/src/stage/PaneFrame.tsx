import { type ReactNode, useMemo } from 'react';
import { DESIGN_WIDTH } from './fitStage';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { SPLIT } from './layouts/duoSplit';
import { type PaneSide, paneFit } from './paneFit';
import { StageContext, useStageFitContext } from './StageContext';

interface PaneFrameProps {
    side: PaneSide;
    /** 唔裁走屏邊：右屏唱片機可以跨摺位伸入左屏（設計稿 pane(x, content, spill)） */
    spill?: boolean;
    children: ReactNode;
}

/**
 * Duo 打開・橫嘅一屏（CR-030 D220；設計稿 pane()）：一個闔上・直畫面（1080 × 1552）縮 PANE_SCALE，
 * 擺喺 SPLIT.left／SPLIT.right。入面嘅元件用屏自己嘅座標同 StageContext（`paneFit`）：
 * 版面表（SPLIT_DECK、SPLIT_CONTROLS）嘅數字直接用得，唔使理舞台
 */
export const PaneFrame = ({ side, spill = false, children }: PaneFrameProps) => {
    const stage = useStageFitContext();
    const fit = useMemo(() => paneFit(stage, side), [stage, side]);
    return (
        <StageContext.Provider value={fit}>
            <svg
                data-part="pane"
                data-pane={side}
                x={SPLIT[side].x}
                y={0}
                width={SPLIT.pane.width}
                height={SPLIT.pane.height}
                viewBox={`0 0 ${DESIGN_WIDTH} ${DUO_PANE_HEIGHT}`}
                overflow={spill ? 'visible' : 'hidden'}
            >
                {children}
            </svg>
        </StageContext.Provider>
    );
};
