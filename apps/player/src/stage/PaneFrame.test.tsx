import { render } from '@testing-library/react';
import { fitSplitStage } from './fitSplitStage';
import { DESIGN_WIDTH, type StageFit } from './fitStage';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { HINGE_PX, PANE_SCALE } from './layouts/duoSplit';
import { PaneFrame } from './PaneFrame';
import { paneFit } from './paneFit';
import { StageContext, useStageFitContext } from './StageContext';

const STAGE = fitSplitStage(876, 612);

/** 讀屏入面嘅 StageContext（寫入 data-fit） */
const Probe = () => <g data-part="probe" data-fit={JSON.stringify(useStageFitContext())} />;

const renderPane = (side: 'left' | 'right', spill?: boolean) => {
    const { container } = render(
        <StageContext.Provider value={STAGE}>
            <svg>
                <PaneFrame side={side} spill={spill}>
                    <Probe />
                </PaneFrame>
            </svg>
        </StageContext.Provider>,
    );
    return container.querySelector('[data-part="pane"]') as SVGSVGElement;
};

/** 設計稿：DUO_PX.closed 426、DUO_PX.split 876 → 一屏 = 1080 × 426 ÷ 876 闊，右屏由 1080 − 一屏闊開始 */
const MOCKUP_PANE_WIDTH = (DESIGN_WIDTH * 426) / 876;
const MOCKUP_PANE_HEIGHT = (DUO_PANE_HEIGHT * 426) / 876;

/* T-091c（CR-030）：一屏 = 設計稿 pane(x, content, spill) */
describe('PaneFrame', () => {
    it('should place the left pane at the stage edge, shrunk to one closed screen', () => {
        const pane = renderPane('left');
        expect(pane).toHaveAttribute('data-pane', 'left');
        expect(Number(pane.getAttribute('x'))).toBe(0);
        expect(Number(pane.getAttribute('y'))).toBe(0);
        expect(Number(pane.getAttribute('width'))).toBeCloseTo(MOCKUP_PANE_WIDTH, 6);
        expect(Number(pane.getAttribute('height'))).toBeCloseTo(MOCKUP_PANE_HEIGHT, 6);
        expect(pane).toHaveAttribute('viewBox', `0 0 ${DESIGN_WIDTH} ${DUO_PANE_HEIGHT}`);
    });

    it('should place the right pane after the 24 px hinge', () => {
        const pane = renderPane('right');
        expect(HINGE_PX).toBe(24);
        expect(Number(pane.getAttribute('x'))).toBeCloseTo(DESIGN_WIDTH - MOCKUP_PANE_WIDTH, 6);
        expect(Number(pane.getAttribute('width'))).toBeCloseTo(DESIGN_WIDTH * PANE_SCALE, 6);
    });

    // 設計稿 overflow：一般屏裁走屏邊；右屏唱機（spill）可以跨摺位伸入左屏
    it('should clip a pane at its edges unless it spills', () => {
        expect(renderPane('left')).toHaveAttribute('overflow', 'hidden');
        expect(renderPane('right', true)).toHaveAttribute('overflow', 'visible');
    });

    it('should give its children the geometry of the pane, not of the whole stage', () => {
        const probe = renderPane('right', true).querySelector('[data-part="probe"]');
        const seen = JSON.parse(probe?.getAttribute('data-fit') ?? 'null') as StageFit;
        expect(seen).toEqual(paneFit(STAGE, 'right'));
    });
});
