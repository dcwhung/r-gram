import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { Platter } from './Platter';

const renderPlatter = () =>
    render(
        <svg>
            <Platter layout={PHONE_LAYOUT} />
        </svg>,
    ).container;

/*
 * T-119（Functional Spec D124；設計稿第 21 版補一 platter()、spindlePin()）：轉盤正中一支鋼中軸，
 * 剛好穿過黑膠嘅細孔；壓碟淡出（字母盤開住）就見到
 */
describe('Platter', () => {
    it('should stand a steel spindle pin at the centre of the platter', () => {
        const pin = renderPlatter().querySelector('[data-part="spindle-pin"]');
        const steel = pin?.querySelector('[data-part="pin-steel"]');
        expect(steel).toHaveAttribute('cx', '940');
        expect(steel).toHaveAttribute('cy', '1196');
        expect(steel).toHaveAttribute('r', String(PHONE_LAYOUT.spindlePin * 0.85));
        expect(steel).toHaveAttribute('fill', 'url(#rg-ball)');
        expect(steel).toHaveAttribute('stroke', '#4d4f55');
    });

    it('should light the pin from the top left', () => {
        const glint = renderPlatter().querySelector('[data-part="pin-glint"]');
        expect(Number(glint?.getAttribute('cx'))).toBeLessThan(940);
        expect(Number(glint?.getAttribute('cy'))).toBeLessThan(1196);
        expect(glint).toHaveAttribute('fill', '#fff');
    });
});
