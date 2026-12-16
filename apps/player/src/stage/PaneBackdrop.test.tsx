import { render } from '@testing-library/react';
import { DeskContext } from './DeskContext';
import { DESIGN_WIDTH } from './fitStage';
import { PaneBackdrop } from './PaneBackdrop';

const fills = (left?: number) => {
    const { container } = render(
        <svg>
            <PaneBackdrop left={left} />
        </svg>,
    );
    return [...container.querySelectorAll('[data-part="pane-backdrop"] rect')];
};

/* B-166 ①（T-095）：底色只會向左伸（摺位），唔會縮入屏（S-896） */
describe('PaneBackdrop', () => {
    it('should cover the pane and reach left when asked', () => {
        fills(-61).forEach((fill) => {
            expect(fill).toHaveAttribute('x', '-61');
            expect(fill).toHaveAttribute('width', String(DESIGN_WIDTH + 61));
        });
    });

    it('should never start inside the pane', () => {
        fills(40).forEach((fill) => {
            expect(fill).toHaveAttribute('x', '0');
            expect(fill).toHaveAttribute('width', String(DESIGN_WIDTH));
        });
    });
});

/* CR-033 D241（T-172）：電腦成部機一塊底色（StageCanvas 嗰塊），每屏唔再畫自己嘅底色 */
describe('PaneBackdrop on a desktop', () => {
    it('should draw nothing inside the machine body', () => {
        const { container } = render(
            <DeskContext.Provider value>
                <svg>
                    <PaneBackdrop left={-61} />
                </svg>
            </DeskContext.Provider>,
        );
        expect(container.querySelector('[data-part="pane-backdrop"]')).toBeNull();
    });
});
