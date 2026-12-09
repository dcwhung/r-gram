import { render, screen } from '@testing-library/react';
import { useTvFocusReturn } from './useTvFocusReturn';

interface LayerProps {
    tvShown: boolean;
    /** 細掣淡咗出（ChromeFade 嘅 aria-hidden） */
    buttonsHidden: boolean;
}

/** 背後唱片機嗰層：入面有三粒細掣嘅 MV 掣 */
const Layer = ({ tvShown, buttonsHidden }: LayerProps) => {
    const layer = useTvFocusReturn(tvShown);
    return (
        <div ref={layer}>
            <button type="button">其他</button>
            <svg>
                <g aria-hidden={buttonsHidden || undefined}>
                    <g data-part="small-buttons">
                        <g data-icon="mv" tabIndex={0} role="button" aria-label="MV" />
                    </g>
                </g>
            </svg>
        </div>
    );
};

const renderLayer = (buttonsHidden: boolean) => {
    const view = render(<Layer tvShown buttonsHidden={buttonsHidden} />);
    const other = screen.getByRole('button', { name: '其他' });
    other.focus();
    view.rerender(<Layer tvShown={false} buttonsHidden={buttonsHidden} />);
    return { other };
};

/* S-074、A-009：電視收埋之後 focus 交返 MV 掣；掣讀屏睇唔到（淡出、inert）就唔交 */
describe('useTvFocusReturn', () => {
    it('should give the focus back to the MV button when the TV is put away', () => {
        renderLayer(false);
        expect(document.activeElement?.getAttribute('data-icon')).toBe('mv');
    });

    it('should leave the focus alone when the MV button is hidden from screen readers', () => {
        const { other } = renderLayer(true);
        expect(document.activeElement).toBe(other);
    });
});
