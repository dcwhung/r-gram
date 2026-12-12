import { render } from '@testing-library/react';
import { DEF } from '../components/metal/defIds';
import { fitSplitStage } from './fitSplitStage';
import { DESIGN_WIDTH } from './fitStage';
import { SPLIT } from './layouts/duoSplit';
import { SplitStageSvg } from './SplitStageSvg';
import { StageContext } from './StageContext';

/** Duo 打開・橫，上下有少少延伸 */
const STAGE = fitSplitStage(876, 640, { top: 10, bottom: 8 });

const renderSvg = () => {
    const { container } = render(
        <StageContext.Provider value={STAGE}>
            <SplitStageSvg>
                <g data-part="content" />
            </SplitStageSvg>
        </StageContext.Provider>,
    );
    return container.querySelector('svg') as SVGSVGElement;
};

/* T-091c（CR-030）：打開・橫舞台 = 設計稿 splitMarkup 嘅 viewBox 0 0 1080 755，上下延伸同手機一樣 */
describe('SplitStageSvg', () => {
    it('should draw the 1080 × 755 split stage widened over the bleed', () => {
        const [x, y, width, height] = (renderSvg().getAttribute('viewBox') ?? '')
            .split(' ')
            .map(Number);
        expect(x).toBe(0);
        expect(width).toBe(DESIGN_WIDTH);
        expect(y).toBeCloseTo(-STAGE.bleedTop, 6);
        expect(height).toBeCloseTo(STAGE.bleedTop + SPLIT.height + STAGE.bleedBottom, 6);
    });

    it('should paint the stage background under the content', () => {
        const svg = renderSvg();
        const background = svg.querySelector(':scope > rect') as SVGRectElement;
        expect(background).toHaveAttribute('fill', `url(#${DEF.stage})`);
        expect(svg.querySelector(`radialGradient#${DEF.stage}`)).not.toBeNull();
        const content = svg.querySelector('[data-part="content"]');
        expect(
            background.compareDocumentPosition(content as Node) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(content?.parentElement).toBe(svg);
    });

    // B-151：設計稿 splitMarkup 嘅 wrap() 成個舞台淨係一塊底色；幼紋喺每屏自己嘅底色（PaneBackdrop）
    it('should not lay a grain over the whole split stage', () => {
        const svg = renderSvg();
        expect(svg.querySelector(`:scope > rect[fill="url(#${DEF.grain})"]`)).toBeNull();
    });
});
