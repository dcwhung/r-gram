import { act, fireEvent } from '@testing-library/react';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import {
    angleOf,
    at,
    DEG_DIGITS,
    dialHoldMs,
    pointerDeg,
    RADIUS_PX,
    renderKnob,
    STEP_DEG,
    tap,
    TO_DEG,
} from './testing/knobTesting';

/** 字母盤圈上面一點：旋鈕感應圈 50 px = 旋鈕半徑，圈喺 186–288（設計單位）之間 */
const RING_PX = (RADIUS_PX * (LAYOUT.dial.inner + LAYOUT.dial.outer)) / 2 / LAYOUT.knob.r;
const onRing = (deg: number) => at(deg, RING_PX);
/** 字母盤圈（要有：冇就係失敗，唔係出錯） */
const present = (ring: Element | null): Element => {
    expect(ring).not.toBeNull();
    return ring as Element;
};

/* CR-013 D140（設計稿第 22 版 dialHit；補二：成個圓）：字母盤開住時成個圓都擰得；旋鈕以外輕㩒冇反應 */
describe('Knob with the letter-dial ring', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('should have no ring while the dial is closed', () => {
        expect(renderKnob({ open: false }).ring()).toBeNull();
    });

    // 第 22 版補二（T-128）：成個圓（旋鈕、刻度同字母圈之間嘅空位、字母圈）都係擰碟範圍，去到 DIAL.outer
    it('should cover the whole dial circle round the knob centre while open', () => {
        const circle = renderKnob({ open: true }).ring();
        expect(circle?.tagName).toBe('circle');
        expect(circle).toHaveAttribute('cx', String(LAYOUT.knob.x));
        expect(circle).toHaveAttribute('cy', String(LAYOUT.knob.y));
        expect(circle).toHaveAttribute('r', String(LAYOUT.dial.outer));
    });

    // 旋鈕本身喺圓上面（輕㩒照開收）；刻度線同光圈唔接 pointer
    it('should lie under the knob body and leave the ticks and the glow out of reach', () => {
        const { container, ring } = renderKnob({ open: true });
        const hit = container.querySelector('[data-part="knob-hit"]') as Element;
        const circle = present(ring());
        expect(circle.compareDocumentPosition(hit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(container.querySelector('[data-part="knob-scale"]')).toHaveAttribute(
            'pointer-events',
            'none',
        );
        expect(container.querySelector('[data-part="knob-glow"]')).toHaveAttribute(
            'pointer-events',
            'none',
        );
    });

    it('should turn the discs when dragged in the band between the knob and the letters', () => {
        const { ring, spies } = renderKnob({ open: true });
        const target = present(ring());
        const band = (deg: number) => at(deg, (RADIUS_PX * LAYOUT.scale.long) / LAYOUT.knob.r);
        fireEvent.pointerDown(target, band(0));
        fireEvent.pointerMove(target, band(STEP_DEG * 1.2));
        expect(spies.onTurn).toHaveBeenLastCalledWith(11);
    });

    it('should do nothing on a plain tap in the band', () => {
        const { ring, spies } = renderKnob({ open: true });
        const band = at(0, (RADIUS_PX * LAYOUT.scale.long) / LAYOUT.knob.r);
        tap(present(ring()), band);
        expect(spies.onEnd).not.toHaveBeenCalled();
        expect(spies.onStart).not.toHaveBeenCalled();
        expect(spies.onTurn).not.toHaveBeenCalled();
    });

    it('should turn the discs like the knob when dragged round the ring', () => {
        const { ring, spies, pointer } = renderKnob({ open: true });
        const target = present(ring());
        fireEvent.pointerDown(target, onRing(0));
        fireEvent.pointerMove(target, onRing(STEP_DEG * 0.4));
        expect(pointerDeg(pointer())).toBeCloseTo(angleOf(10.4), DEG_DIGITS);
        expect(pointer()).toHaveClass('knob-move--live');
        fireEvent.pointerMove(target, onRing(STEP_DEG * 1.2));
        fireEvent.pointerMove(target, onRing(STEP_DEG * 2));
        expect(spies.onTurn.mock.calls).toEqual([[11], [12]]);
        expect(spies.onStart).not.toHaveBeenCalled();
    });

    it('should snap and keep the dial open when the ring is let go after a drag', () => {
        const { ring, spies, pointer, rerender } = renderKnob({ open: true });
        const target = present(ring());
        fireEvent.pointerDown(target, onRing(0));
        fireEvent.pointerMove(target, onRing(STEP_DEG * 1.3));
        rerender({ current: 11, open: true });
        fireEvent.pointerUp(target, onRing(STEP_DEG * 1.3));
        expect(pointerDeg(pointer())).toBeCloseTo(angleOf(11), DEG_DIGITS);
        expect(pointer()).not.toHaveClass('knob-move--live');
        expect(spies.onEnd).not.toHaveBeenCalled();
        expect(spies.onCancel).not.toHaveBeenCalled();
    });

    it('should stop at the end of the scale like the knob', () => {
        const { ring, spies, pointer } = renderKnob({ current: 21, open: true });
        const target = present(ring());
        fireEvent.pointerDown(target, onRing(0));
        fireEvent.pointerMove(target, onRing(STEP_DEG * 3));
        expect(spies.onTurn).not.toHaveBeenCalled();
        expect(pointerDeg(pointer())).toBeCloseTo(TO_DEG, DEG_DIGITS);
    });

    it('should do nothing on a plain tap on the ring', () => {
        const { ring, spies } = renderKnob({ open: true });
        const target = present(ring());
        tap(target, onRing(0));
        fireEvent.click(target);
        expect(spies.onEnd).not.toHaveBeenCalled();
        expect(spies.onStart).not.toHaveBeenCalled();
        expect(spies.onTurn).not.toHaveBeenCalled();
        expect(spies.onCancel).not.toHaveBeenCalled();
    });

    it('should do nothing when the ring is held and let go without a drag', () => {
        const { ring, spies } = renderKnob({ open: true });
        const target = present(ring());
        fireEvent.pointerDown(target, onRing(0));
        act(() => vi.advanceTimersByTime(dialHoldMs * 2));
        fireEvent.pointerUp(target, onRing(0));
        expect(spies.onEnd).not.toHaveBeenCalled();
        expect(spies.onStart).not.toHaveBeenCalled();
    });

    // D102 保留：喺圈上擰緊都係 Esc = 取消
    it('should cancel a drag on the ring with Escape', () => {
        const { ring, spies, pointer } = renderKnob({ open: true });
        const target = present(ring());
        fireEvent.pointerDown(target, onRing(0));
        fireEvent.pointerMove(target, onRing(STEP_DEG * 0.4));
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(spies.onCancel).toHaveBeenCalledTimes(1);
        expect(pointer()).not.toHaveClass('knob-move--live');
        fireEvent.pointerMove(target, onRing(STEP_DEG * 2));
        expect(spies.onTurn).not.toHaveBeenCalled();
    });
});
