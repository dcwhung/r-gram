import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { TV_DEF, TV_LINEARS } from './tvDefIds';
import { TvDialFace } from './TvDial';

const TURN = 135;

const renderDial = (turn = TURN) => {
    const { container } = render(
        <svg>
            <TvDialFace tv={PHONE_LAYOUT.tv} y={PHONE_LAYOUT.tv.knobs.volumeY} turn={turn} />
        </svg>,
    );
    const grip = container.querySelector('[data-part="tv-dial-grip"]') as Element;
    return { container, grip };
};

/** 把手（設計稿 tvKnobReal 打橫畫，指示坑喺 +x）喺把手組入面嘅總轉角 */
const handleDeg = (grip: Element): number => {
    const outer = /rotate\((-?[\d.]+)\)/.exec(grip.getAttribute('transform') ?? '')?.[1];
    const inner = grip
        .querySelector('[data-part="tv-dial-handle"]')
        ?.getAttribute('transform')
        ?.match(/rotate\((-?[\d.]+)\)/)?.[1];
    return Number(outer) + Number(inner);
};

/* W-089：把手照設計稿打橫嘅數畫，轉 turn − 90（0° = 指示坑向上） */
describe('TvDialFace handle', () => {
    it('should give the notch a real width and height', () => {
        const { grip } = renderDial();
        const notch = grip.querySelector('[data-part="tv-dial-notch"]');
        expect(notch).toHaveAttribute('width', '6.4');
        expect(notch).toHaveAttribute('height', '1.6');
        expect(notch).not.toHaveAttribute('w');
        expect(notch).not.toHaveAttribute('h');
    });

    it('should draw the mockup handle across, turned by turn − 90', () => {
        const { grip } = renderDial();
        expect(handleDeg(grip)).toBe(TURN - 90);
        const body = grip.querySelector(`[fill="url(#${TV_DEF.handle})"] rect`);
        expect(body).toHaveAttribute('width', '25');
        expect(body).toHaveAttribute('height', '6.6');
        // 漸層由上到下 = 橫跨打橫嘅把手
        expect(TV_LINEARS.find(({ id }) => id === TV_DEF.handle)?.to).toEqual([0, 1]);
    });

    it('should put the shine on the top edge of the mockup handle', () => {
        const { grip } = renderDial();
        expect(grip.querySelector('[data-part="tv-dial-shine"]')).toHaveAttribute(
            'd',
            'M-11-2.7H11',
        );
    });

    it('should keep the outer grip turned by turn (angles unchanged)', () => {
        const { grip } = renderDial(-63);
        expect(grip.getAttribute('transform')).toContain('rotate(-63)');
        expect(handleDeg(grip)).toBe(-63 - 90);
    });
});
