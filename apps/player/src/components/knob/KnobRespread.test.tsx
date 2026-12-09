import { act, fireEvent } from '@testing-library/react';
import { MOTION } from '../../config/motion';
import { at, DEG_DIGITS, pointerDeg, renderKnob, TO_DEG } from './testing/knobTesting';

/** 冇收藏：21 隻真碟（冇 ♥ 格） */
const REAL_DISCS = 21;
const LAST_REAL = REAL_DISCS - 1;
const REAL_STEP_DEG = (TO_DEG - 185) / (REAL_DISCS - 1);

/* CR-013 D141（設計稿第 22 版補一 stAngle、scaleRespreadMs）：冇收藏時真碟鋪滿成條弧；格數變就重新分佈 */
describe('Knob without the Favourites disc', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('should point the last real disc at the end of the scale', () => {
        const { pointer } = renderKnob({ positions: REAL_DISCS, current: LAST_REAL });
        expect(pointerDeg(pointer())).toBeCloseTo(TO_DEG, DEG_DIGITS);
    });

    it('should stop End and the arrow keys at the last real disc', () => {
        const { knob, spies, rerender } = renderKnob({ positions: REAL_DISCS, open: true });
        fireEvent.keyDown(knob, { key: 'End' });
        expect(spies.onTurn).toHaveBeenLastCalledWith(LAST_REAL);
        rerender({ current: LAST_REAL });
        fireEvent.keyDown(knob, { key: 'ArrowRight' });
        expect(spies.onTurn).toHaveBeenCalledTimes(1);
    });

    it('should stop a drag at the last real disc', () => {
        const { knob, spies, pointer } = renderKnob({
            positions: REAL_DISCS,
            current: LAST_REAL,
            open: true,
        });
        fireEvent.pointerDown(knob, at(0));
        fireEvent.pointerMove(knob, at(REAL_STEP_DEG * 3));
        expect(spies.onTurn).not.toHaveBeenCalled();
        expect(pointerDeg(pointer())).toBeCloseTo(TO_DEG, DEG_DIGITS);
    });

    it('should not re-spread on the first render', () => {
        const { pointer } = renderKnob({ positions: REAL_DISCS });
        expect(pointer()).not.toHaveClass('knob-move--respread');
    });

    // 收藏第一首：指針用 scaleRespreadMs 轉去新位置；之後返返平時嘅過場
    it('should turn the pointer over the re-spread time when the scale gains the heart', () => {
        const { pointer, rerender } = renderKnob({ positions: REAL_DISCS, current: 10 });
        rerender({ positions: REAL_DISCS + 1 });
        expect(pointer()).toHaveClass('knob-move--respread');
        act(() => vi.advanceTimersByTime(MOTION.scene.scaleRespreadMs - 1));
        expect(pointer()).toHaveClass('knob-move--respread');
        act(() => vi.advanceTimersByTime(1));
        expect(pointer()).not.toHaveClass('knob-move--respread');
    });
});
