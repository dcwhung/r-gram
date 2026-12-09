import { act, fireEvent } from '@testing-library/react';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import {
    angleOf,
    at,
    dialHoldMs,
    RADIUS_PX,
    renderKnob,
    STEP_DEG,
    tap,
} from './testing/knobTesting';

/** 字母盤圈上面一點（同 KnobRing.test） */
const RING_PX = (RADIUS_PX * (LAYOUT.dial.inner + LAYOUT.dial.outer)) / 2 / LAYOUT.knob.r;
const onRing = (deg: number) => at(deg, RING_PX);
const present = (ring: Element | null): Element => {
    expect(ring).not.toBeNull();
    return ring as Element;
};

/*
 * W-079（主 session 揀 B）：擰緊（旋鈕或者字母盤圈㩒住未放）期間，留住嘅空 ♥ 碟唔收，鬆手先收同重新分佈：
 * 手指下面嗰隻碟唔會因為刻度變闊而跳。旋鈕話畀外面知幾時㩒住（onGrab）；鍵盤唔算
 */
describe('Knob grab', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('should tell when the knob is grabbed and let go', () => {
        const { knob, spies } = renderKnob({ open: true });
        fireEvent.pointerDown(knob, at(0));
        expect(spies.onGrab.mock.calls).toEqual([[true]]);
        fireEvent.pointerMove(knob, at(STEP_DEG * 2));
        fireEvent.pointerUp(knob, at(STEP_DEG * 2));
        expect(spies.onGrab.mock.calls).toEqual([[true], [false]]);
    });

    it('should tell when the ring is grabbed and let go, a tap included', () => {
        const { ring, spies } = renderKnob({ open: true });
        tap(present(ring()), onRing(0));
        expect(spies.onGrab.mock.calls).toEqual([[true], [false]]);
    });

    it.each([
        ['is cancelled', (knob: Element) => fireEvent.pointerCancel(knob, at(0))],
        ['loses the capture', (knob: Element) => fireEvent.lostPointerCapture(knob, at(0))],
        ['is dropped with Escape', () => fireEvent.keyDown(document.body, { key: 'Escape' })],
    ])('should let go when the gesture %s', (_, end) => {
        const { knob, spies } = renderKnob({ open: true });
        fireEvent.pointerDown(knob, at(0));
        act(() => vi.advanceTimersByTime(dialHoldMs));
        end(knob);
        expect(spies.onGrab).toHaveBeenLastCalledWith(false);
    });

    it('should not grab with the keyboard', () => {
        const { knob, spies } = renderKnob({ open: true });
        fireEvent.keyDown(knob, { key: 'ArrowLeft' });
        fireEvent.keyDown(knob, { key: 'Enter' });
        expect(spies.onGrab).not.toHaveBeenCalled();
    });

    // 審閱嘅 probe：由第 21 格（♥，22 格）擰去第 20 格；app 喺擰緊期間留住 ♥（22 格），所以唔會再跳去第 19 格
    it('should keep the disc under the finger while the kept heart stays during the turn', () => {
        const { knob, spies, rerender } = renderKnob({ current: 21, positions: 22, open: true });
        fireEvent.pointerDown(knob, at(0));
        fireEvent.pointerMove(knob, at(-STEP_DEG * 0.7));
        expect(spies.onTurn.mock.calls).toEqual([[20]]);
        rerender({ current: 20, positions: 22, open: true });
        fireEvent.pointerMove(knob, at(-STEP_DEG * 0.8));
        fireEvent.pointerMove(knob, at(-STEP_DEG * 0.9));
        expect(spies.onTurn.mock.calls).toEqual([[20]]);
        fireEvent.pointerUp(knob, at(-STEP_DEG * 0.9));
        expect(spies.onGrab).toHaveBeenLastCalledWith(false);
    });
});

/* 第 22 版補三（T-129）：擰緊時旋鈕話畀外面知指針角度（碟疊連續跟手指）；放手、取消 = null（碟疊吸附） */
describe('Knob live turn', () => {
    it('should report the pointer angle while turning and nothing before the threshold', () => {
        const { knob, spies } = renderKnob({ open: true });
        fireEvent.pointerDown(knob, at(0));
        expect(spies.onLiveTurn).not.toHaveBeenCalled();
        fireEvent.pointerMove(knob, at(STEP_DEG * 0.4));
        expect(spies.onLiveTurn).toHaveBeenLastCalledWith(expect.closeTo(angleOf(10.4), 1));
    });

    it.each([
        ['let go', (knob: Element) => fireEvent.pointerUp(knob, at(STEP_DEG))],
        ['dropped with Escape', () => fireEvent.keyDown(document.body, { key: 'Escape' })],
    ])('should stop reporting when %s', (_, end) => {
        const { knob, spies } = renderKnob({ open: true });
        fireEvent.pointerDown(knob, at(0));
        fireEvent.pointerMove(knob, at(STEP_DEG));
        end(knob);
        expect(spies.onLiveTurn).toHaveBeenLastCalledWith(null);
    });

    it('should report nothing for the keyboard', () => {
        const { knob, spies } = renderKnob({ open: true });
        fireEvent.keyDown(knob, { key: 'ArrowRight' });
        expect(spies.onLiveTurn).not.toHaveBeenCalled();
    });
});
