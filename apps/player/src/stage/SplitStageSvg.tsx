import type { ReactNode } from 'react';
import { StageGradient } from '../components/metal/StageGradient';
import { SvgDefs } from '../components/metal/SvgDefs';
import { DEF, ref } from '../components/metal/defIds';
import { StageGrain } from '../components/textures/StageGrain';
import { bleedSpan, DESIGN_WIDTH } from './fitStage';
import { SPLIT } from './layouts/duoSplit';
import { useStageFitContext } from './StageContext';

/**
 * Duo 打開・橫嘅 SVG 畫布（CR-030 D220；設計稿 splitMarkup：viewBox 0 0 1080 755、成個舞台一塊底色）：
 * 1 個 SVG 單位 = 1 個舞台單位，上下延伸到螢幕邊（同 StageSvg，T-117）。冇貼頂貼底兩組：
 * 內容係兩屏（PaneFrame），中間摺位冇嘢（見到呢塊底色）
 */
export const SplitStageSvg = ({ children }: { children: ReactNode }) => {
    const fit = useStageFitContext();
    const span = bleedSpan({ ...fit, heightUnits: SPLIT.height });
    return (
        <svg
            className="stage-svg"
            viewBox={`0 ${span.y} ${DESIGN_WIDTH} ${span.height}`}
            preserveAspectRatio="xMidYMin meet"
        >
            <SvgDefs />
            <defs>
                <StageGradient id={DEF.stage} height={SPLIT.height} />
            </defs>
            <rect y={span.y} width={DESIGN_WIDTH} height={span.height} fill={ref(DEF.stage)} />
            <StageGrain y={span.y} height={span.height} />
            {children}
        </svg>
    );
};
