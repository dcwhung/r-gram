import { render } from '@testing-library/react';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { PAPER } from './paper';
import { StageGradient } from './StageGradient';

const renderGradient = (top?: number) =>
    render(
        <svg>
            <defs>
                <StageGradient id="g" top={top} height={2000} />
            </defs>
        </svg>,
    ).container.querySelector('radialGradient');

/* T-142（CR-019 D167；設計稿第 25 版 REAL_PAPER、applySkinDefs）：暖象牙色放射漸變，光心喺右上 */
describe('StageGradient', () => {
    it('should draw the three ivory stops of the paper', () => {
        const stops = [...(renderGradient()?.querySelectorAll('stop') ?? [])].map((stop) => [
            stop.getAttribute('stop-color'),
            Number(stop.getAttribute('offset')),
        ]);
        expect(stops).toEqual(PAPER.stops.map(([colour, at]) => [colour, at]));
    });

    it('should centre the light at the top right of the stage', () => {
        const gradient = renderGradient();
        expect(gradient).toHaveAttribute('cx', String(PAPER.at.x));
        expect(gradient).toHaveAttribute('cy', String(PAPER.at.y));
        expect(gradient).toHaveAttribute('r', '1');
        expect(PAPER.at.x).toBeGreaterThan(0.5);
        expect(PAPER.at.y).toBeLessThan(0.5);
    });

    it('should stretch the circle into the paper ellipse around the light, over the stage box', () => {
        const { at, size } = PAPER;
        expect(renderGradient(-120)).toHaveAttribute(
            'gradientTransform',
            `translate(0 -120) scale(${DESIGN_WIDTH} 2000) ` +
                `translate(${at.x} ${at.y}) scale(${size.x} ${size.y}) translate(${-at.x} ${-at.y})`,
        );
    });
});
