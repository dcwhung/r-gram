import { StageGradient } from '../components/metal/StageGradient';
import { useSvgId } from '../components/svgId';
import { StageGrain } from '../components/textures/StageGrain';
import { DESIGN_WIDTH } from './fitStage';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';

/**
 * 一屏嘅底色（Duo 打開・橫，CR-030；設計稿 stageBg() 喺 pane 入面畫）：同舞台一樣嘅漸層同幼紋，
 * 排喺屏自己嘅 1080 × 1552 上面（光心喺每屏右上）。純裝飾：唔接觸控、唔讀出
 */
export const PaneBackdrop = () => {
    const id = useSvgId('pane-stage');
    return (
        <g data-part="pane-backdrop" aria-hidden="true" pointerEvents="none">
            <StageGradient id={id} height={DUO_PANE_HEIGHT} />
            <rect width={DESIGN_WIDTH} height={DUO_PANE_HEIGHT} fill={`url(#${id})`} />
            <StageGrain y={0} height={DUO_PANE_HEIGHT} />
        </g>
    );
};
