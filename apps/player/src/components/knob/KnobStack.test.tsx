import { act, render } from '@testing-library/react';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { createLiveTurn } from '../disc-stack/liveTurn';
import { Knob } from './Knob';
import { angleOf, DEG_DIGITS, handlers, POSITIONS, pointerDeg } from './testing/knobTesting';

/** CR-032（D233）：拖碟疊時旋鈕指針跟碟疊（共用 liveTurn），鬆手吸附返而家隻碟 */
const setUp = () => {
    const liveTurn = createLiveTurn();
    const view = render(
        <svg>
            <Knob
                layout={LAYOUT}
                positions={POSITIONS}
                current={10}
                open
                accent="#c8442b"
                glow="#ffd0c0"
                valueText="KOMOREBI"
                liveTurn={liveTurn}
                {...handlers()}
            />
        </svg>,
    );
    const pointer = () => view.container.querySelector('[data-part="knob-pointer"]') as SVGElement;
    return { liveTurn, pointer };
};

describe('Knob following the disc stack', () => {
    it('should point at the stack position while the stack is dragged', () => {
        const { liveTurn, pointer } = setUp();
        act(() => liveTurn.write(11.6));
        expect(pointerDeg(pointer())).toBeCloseTo(angleOf(11.6), DEG_DIGITS);
        expect(pointer()).toHaveClass('knob-move--live');
    });

    it('should snap back to the current disc when the stack is let go', () => {
        const { liveTurn, pointer } = setUp();
        act(() => liveTurn.write(11.6));
        act(() => liveTurn.write(null));
        expect(pointerDeg(pointer())).toBeCloseTo(angleOf(10), DEG_DIGITS);
        expect(pointer()).not.toHaveClass('knob-move--live');
    });
});
