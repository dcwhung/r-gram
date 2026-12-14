import { render } from '@testing-library/react';
import { DEF } from '../components/metal/defIds';
import { DeskContext } from './DeskContext';
import { fitDeskStage } from './fitDeskStage';
import { fitSplitStage } from './fitSplitStage';
import { DESK } from './layouts/desk';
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

/* CR-033 D241、D245（T-172）：電腦成部機一塊漸層；幼紋跟一個有名嘅開關（DESK.grain；用戶 2026-12-14 揀有紙紋） */
describe('SplitStageSvg on a desktop', () => {
    const renderDesk = () => {
        const { container } = render(
            <DeskContext.Provider value>
                <StageContext.Provider value={fitDeskStage(1440, 900)}>
                    <SplitStageSvg>
                        <g data-part="content" />
                    </SplitStageSvg>
                </StageContext.Provider>
            </DeskContext.Provider>,
        );
        return container.querySelector('svg') as SVGSVGElement;
    };

    it('should paint one gradient over the whole 1080 × 755 body', () => {
        const svg = renderDesk();
        expect(svg.getAttribute('viewBox')).toBe(`0 0 ${DESIGN_WIDTH} ${SPLIT.height}`);
        const background = svg.querySelectorAll(`:scope > rect[fill="url(#${DEF.stage})"]`);
        expect(background).toHaveLength(1);
        expect(background[0]).toHaveAttribute('height', String(SPLIT.height));
    });

    it('should lay the grain over the whole body only when DESK.grain is on', () => {
        const grain = renderDesk().querySelector(`:scope > rect[fill="url(#${DEF.grain})"]`);
        expect(grain !== null).toBe(DESK.grain);
    });

    // D245：一塊幼紋蓋成部機（1080 × 755），唔係每屏一塊
    it('should lay exactly one grain over the whole body', () => {
        const grains = renderDesk().querySelectorAll(`:scope > rect[fill="url(#${DEF.grain})"]`);
        expect(grains).toHaveLength(1);
        expect(grains[0]).toHaveAttribute('height', String(SPLIT.height));
    });
});
