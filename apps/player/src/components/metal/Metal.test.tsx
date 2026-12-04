import { render } from '@testing-library/react';
import { LIGHT } from './light';
import { Shadow } from './Metal';

const renderShadow = (props: { dx?: number; dy?: number }) =>
    render(
        <svg>
            <Shadow cx={100} cy={200} r={30} {...props} />
        </svg>,
    ).container.querySelector('circle');

/* T-144（CR-019 D172、R8；設計稿第 25 版 shadowReal）：光源喺右上，落影落左下（x 位移反轉） */
describe('Shadow', () => {
    it('should put the light at the top right', () => {
        expect(LIGHT.shadowSignX).toBe(-1);
    });

    it('should fall to the bottom left by default', () => {
        const circle = renderShadow({});
        expect(circle).toHaveAttribute('cx', '95');
        expect(circle).toHaveAttribute('cy', '209');
    });

    it('should mirror the mockup x offset and keep the y offset', () => {
        const circle = renderShadow({ dx: 7, dy: 13 });
        expect(circle).toHaveAttribute('cx', '93');
        expect(circle).toHaveAttribute('cy', '213');
    });

    it('should keep a straight-down shadow straight down', () => {
        expect(renderShadow({ dx: 0, dy: 14 })).toHaveAttribute('cx', '100');
    });
});
