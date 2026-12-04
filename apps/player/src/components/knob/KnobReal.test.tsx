import { render } from '@testing-library/react';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { px, ratio } from '../svgNumber';
import { KnobBody } from './KnobBody';
import { KnobPointer } from './KnobPointer';

const { knob } = LAYOUT;
/** 設計稿 knobReal：k = r / 28 */
const K = knob.r / 28;

const body = () =>
    render(
        <svg>
            <KnobBody knob={knob} />
        </svg>,
    ).container;

const pointer = (accent = '#c8442b') =>
    render(
        <svg>
            <KnobPointer knob={knob} angle={200} accent={accent} live={false} respread={false} />
        </svg>,
    ).container;

/* CR-019 T-143（D167、D171；設計稿第 25 版 knobReal()） */
describe('Knob, realistic skin', () => {
    it('should wrap a knurled ring round a bevel and a brushed face', () => {
        const container = body();
        expect(container.querySelector('[data-part="knob-knurl"] use')).toHaveAttribute(
            'href',
            '#rt-knurl',
        );
        const bevel = container.querySelector('[fill="url(#rs-bevel-knob)"]');
        expect(bevel).toHaveAttribute('r', String(px(24.3 * K)));
        const alu = [...container.querySelectorAll('use')].find(
            (use) => use.getAttribute('href') === '#rt-alu',
        );
        expect(alu?.getAttribute('transform')).toContain(`scale(${ratio(22.7 * K)})`);
        expect(container.innerHTML).not.toContain('data:');
    });

    it('should drop its shadows to the bottom left', () => {
        const drops = [...body().querySelectorAll('[data-part="real-drop"]')];
        expect(drops.length).toBeGreaterThanOrEqual(2);
        const [outer] = drops;
        expect(Number(outer?.getAttribute('cx'))).toBeLessThan(knob.x);
        expect(Number(outer?.getAttribute('cy'))).toBeGreaterThan(knob.y);
    });

    it('should cut the pointer in the album colour with a white highlight under it', () => {
        const container = pointer();
        const line = container.querySelector('[data-part="pointer-line"]');
        const highlight = container.querySelector('[data-part="pointer-highlight"]');
        expect(line).toHaveAttribute('stroke', '#c8442b');
        expect(line).toHaveAttribute('d', `M${px(9.3 * K)} 0H${px(20.7 * K)}`);
        expect(line).toHaveAttribute('stroke-width', String(px(2.2 * K)));
        expect(highlight).toHaveAttribute('stroke', '#fff');
        expect(highlight).toHaveAttribute('d', `M${px(9.3 * K)} ${px(0.6 * K)}H${px(20.7 * K)}`);
        // 指針喺 highlight 上面
        expect(highlight?.nextElementSibling).toBe(line);
    });

    it('should follow the album colour (D171)', () => {
        expect(pointer('#2f8f57').querySelector('[data-part="pointer-line"]')).toHaveAttribute(
            'stroke',
            '#2f8f57',
        );
    });
});
