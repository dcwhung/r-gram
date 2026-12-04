import { render } from '@testing-library/react';
import { DEF } from '../metal/defIds';
import { StageGrain } from './StageGrain';

/* 設計稿 stageBg()：底色上面一層幼紋（multiply，REAL_PAPER.grain 0.36）；app 用預先畫好嘅 tile */
describe('StageGrain', () => {
    const renderGrain = () =>
        render(
            <svg>
                <StageGrain y={-120} height={2200} />
            </svg>,
        ).container.querySelector('rect');

    it('should cover the stage with the grain pattern, multiplied at 0.36', () => {
        const rect = renderGrain();
        expect(rect).toHaveAttribute('fill', `url(#${DEF.grain})`);
        expect(rect).toHaveAttribute('opacity', '0.36');
        expect(rect).toHaveStyle({ mixBlendMode: 'multiply' });
        expect(rect).toHaveAttribute('y', '-120');
        expect(rect).toHaveAttribute('width', '1080');
        expect(rect).toHaveAttribute('height', '2200');
    });

    it('should not take touches or be read out', () => {
        const rect = renderGrain();
        expect(rect).toHaveAttribute('pointer-events', 'none');
        expect(rect).toHaveAttribute('aria-hidden', 'true');
    });

    it('should not run a filter every frame', () => {
        expect(renderGrain()).not.toHaveAttribute('filter');
    });
});
