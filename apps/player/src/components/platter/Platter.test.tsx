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
/*
 * T-144（CR-019 D167；設計稿第 25 版 platterReal()）：唱盤邊係 T-141 嘅 `platter` 紋理（拉絲錐形漸變、幼紋、
 * 邊唇；共用 defs 一張點陣），下面兩層落影向左下（光源喺右上）：暖色好散一層、黑色細一層
 */
describe('Platter (realistic)', () => {
    const k = PHONE_LAYOUT.platter.r / 260.7;

    it('should lay the shared platter texture over the whole platter', () => {
        const container = renderPlatter();
        const texture = container.querySelector('use[href="#rt-platter"]');
        expect(texture).toHaveAttribute('transform', 'translate(940 1196) scale(716)');
        expect(container.querySelector('use[href="#rg-lathe"]')).toBeNull();
        expect(container.innerHTML).not.toContain('data:');
    });

    it('should drop two shadows to the bottom left, under the texture', () => {
        const container = renderPlatter();
        const drops = container.querySelectorAll('[data-part="platter-drop"]');
        expect(drops).toHaveLength(2);
        expect(Number(drops[0]?.getAttribute('cx'))).toBeCloseTo(940 - 12 * k, 1);
        expect(Number(drops[0]?.getAttribute('cy'))).toBeCloseTo(1196 + 18 * k, 1);
        expect(drops[0]).toHaveAttribute('fill', '#3c301c');
        expect(drops[0]).toHaveAttribute('opacity', '0.3');
        expect(drops[0]).toHaveAttribute('filter', 'url(#rsb-46_7)');
        expect(Number(drops[1]?.getAttribute('cx'))).toBeCloseTo(940 - 3 * k, 1);
        expect(Number(drops[1]?.getAttribute('cy'))).toBeCloseTo(1196 + 6 * k, 1);
        expect(drops[1]).toHaveAttribute('fill', '#000');
        expect(drops[1]).toHaveAttribute('opacity', '0.24');
        expect(drops[1]).toHaveAttribute('filter', 'url(#rsb-12_4)');
        const texture = container.querySelector('use[href="#rt-platter"]');
        expect(drops[1]?.compareDocumentPosition(texture as Node)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });
});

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
