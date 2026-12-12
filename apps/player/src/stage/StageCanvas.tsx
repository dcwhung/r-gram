import type { ReactNode } from 'react';
import { StageGradient } from '../components/metal/StageGradient';
import { SvgDefs } from '../components/metal/SvgDefs';
import { DEF, ref } from '../components/metal/defIds';
import { StageGrain } from '../components/textures/StageGrain';
import { bleedSpan, DESIGN_WIDTH } from './fitStage';
import { useStageFitContext } from './StageContext';

interface StageCanvasProps {
    /** 舞台高度（設計單位）：手機跟舞台（最少 1920）；Duo 打開・橫 755 */
    heightUnits: number;
    /** 底色上面鋪幼紋（手機）；Duo 打開・橫每屏自己有（PaneBackdrop），成個舞台唔使（B-151） */
    grain?: boolean;
    children: ReactNode;
}

/**
 * 舞台嘅 SVG 畫布（StageSvg、SplitStageSvg 共用；B-151）：1 個 SVG 單位 = 1 個設計單位；
 * 上下延伸到螢幕邊（T-117：viewBox 由 −bleedTop 開始，舞台座標不變），底色畫滿成個螢幕
 */
export const StageCanvas = ({ heightUnits, grain = false, children }: StageCanvasProps) => {
    const fit = useStageFitContext();
    const span = bleedSpan({ ...fit, heightUnits });
    return (
        <svg
            className="stage-svg"
            viewBox={`0 ${span.y} ${DESIGN_WIDTH} ${span.height}`}
            preserveAspectRatio="xMidYMin meet"
        >
            <SvgDefs />
            <defs>
                <StageGradient id={DEF.stage} height={heightUnits} />
            </defs>
            <rect y={span.y} width={DESIGN_WIDTH} height={span.height} fill={ref(DEF.stage)} />
            {grain && <StageGrain y={span.y} height={span.height} />}
            {children}
        </svg>
    );
};
