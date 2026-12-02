import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MOTION } from '../../config/motion';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { DIAL_PART } from './dialParts';
import { Knob } from './Knob';

const POSITIONS = 22;
const FROM_DEG = 185;
const TO_DEG = 376.25;
const STEP_DEG = (TO_DEG - FROM_DEG) / (POSITIONS - 1);
/** 第 pos 格（可以有小數）嘅刻度角度 */
const angleOf = (pos: number) => FROM_DEG + pos * STEP_DEG;
/** 旋鈕感應圈喺螢幕上嘅位置：圓心 (200, 600)、半徑 50 px */
const CENTRE = { x: 200, y: 600 };
const RADIUS_PX = 50;

const handlers = () => ({ onStart: vi.fn(), onTurn: vi.fn(), onEnd: vi.fn(), onCancel: vi.fn() });

interface KnobSetUp {
    current?: number;
    open?: boolean;
    covered?: boolean;
}

/** 旋鈕（連外面一個掣同一個屬於字母盤嘅掣，睇「㩒外面」） */
const knobTree = (props: KnobSetUp, spies: ReturnType<typeof handlers>, extra?: ReactNode) => (
    <svg>
        <Knob
            layout={LAYOUT}
            positions={POSITIONS}
            current={props.current ?? 10}
            open={props.open ?? false}
            accent="#c8442b"
            glow="#ffd0c0"
            valueText="KOMOREBI"
            covered={props.covered}
            {...spies}
        />
        {extra}
    </svg>
);

const placeHit = (container: Element) => {
    const hit = container.querySelector('[data-part="knob-hit"]') as Element;
    hit.getBoundingClientRect = () =>
        ({
            left: CENTRE.x - RADIUS_PX,
            top: CENTRE.y - RADIUS_PX,
            width: RADIUS_PX * 2,
            height: RADIUS_PX * 2,
        }) as DOMRect;
};

const renderKnob = (props: KnobSetUp = {}, extra?: ReactNode) => {
    const spies = handlers();
    const view = render(knobTree(props, spies, extra));
    placeHit(view.container);
    const rerender = (next: KnobSetUp) => {
        view.rerender(knobTree({ ...props, ...next }, spies, extra));
        placeHit(view.container);
    };
    const pointer = () => view.container.querySelector('[data-part="knob-pointer"]') as SVGElement;
    return {
        ...view,
        rerender,
        spies,
        pointer,
        knob: screen.getByRole('slider', { hidden: true }),
    };
};

/** 指針嘅角度（inline transform 入面嘅 rotate） */
const pointerDeg = (pointer: SVGElement) =>
    Number(/rotate\(([-\d.]+)deg\)/.exec(pointer.style.transform)?.[1]);

/** 螢幕上離旋鈕中心 distance px、角度 deg 嘅一點 */
const at = (deg: number, distance = RADIUS_PX * 2, pointerId = 1) => ({
    clientX: CENTRE.x + distance * Math.cos((deg * Math.PI) / 180),
    clientY: CENTRE.y + distance * Math.sin((deg * Math.PI) / 180),
    pointerId,
});
/** 第二隻手指（另一個 pointerId） */
const SECOND = 2;
/** 滑鼠右掣 */
const SECONDARY_BUTTON = 2;
const { dialHoldMs } = MOTION.input;
/** 輕㩒：㩒落放手之間嘅時間（短過 dialHoldMs） */
const TAP_MS = 80;
/** 指針角度比較：px() 留一位小數（四捨五入），比較到半度 */
const DEG_DIGITS = 0;

/** 㩒住旋鈕夠時間 */
const hold = (knob: Element, point = at(0)) => {
    fireEvent.pointerDown(knob, point);
    act(() => vi.advanceTimersByTime(dialHoldMs));
};

/** 輕㩒旋鈕一下 */
const tap = (knob: Element) => {
    fireEvent.pointerDown(knob, at(0));
    act(() => vi.advanceTimersByTime(TAP_MS));
    fireEvent.pointerUp(knob, at(0));
};

describe('Knob', () => {
    // Technical Spec 實現注意事項 14：旋鈕 = role="slider" + aria-valuenow
    it('should be a slider that reads out the disc it points at', () => {
        const { knob } = renderKnob();
        expect(knob).toHaveAttribute('aria-label', '選擇唱片');
        expect(knob).toHaveAttribute('aria-valuemin', '0');
        expect(knob).toHaveAttribute('aria-valuemax', String(POSITIONS - 1));
        expect(knob).toHaveAttribute('aria-valuenow', '10');
        expect(knob).toHaveAttribute('aria-valuetext', 'KOMOREBI');
        expect(knob).toHaveAttribute('tabindex', '0');
    });

    // S-074：歌單嘅暗層蓋住時 Tab 唔到、讀屏唔讀
    it('should leave the Tab order and screen readers while covered', () => {
        const { knob } = renderKnob({ covered: true });
        expect(knob).toHaveAttribute('tabindex', '-1');
        expect(knob).toHaveAttribute('aria-hidden', 'true');
    });

    it('should turn the pointer to the angle of the current position', () => {
        const { pointer } = renderKnob({ current: 0 });
        expect(pointer().style.transform).toContain('rotate(185deg)');
    });

    it('should glow only while the dial is open', () => {
        const glowOf = (open: boolean) =>
            renderKnob({ open }).container.querySelector('[data-part="knob-glow"]');
        expect(glowOf(false)).toHaveAttribute('data-on', 'false');
        cleanup();
        expect(glowOf(true)).toHaveAttribute('data-on', 'true');
    });

    // 字母盤以外嘅地方靠呢個記認分（㩒旋鈕本身唔算「㩒外面」）
    it('should mark itself as a part of the dial', () => {
        expect(renderKnob().knob).toHaveAttribute(DIAL_PART);
    });

    /* CR-012 D132（設計稿第 21 版補一）：輕㩒開收；㩒住或者郁 6 px 照開；擰完鬆手字母盤留住 */
    describe('opening and closing with the pointer', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });
        afterEach(() => {
            vi.useRealTimers();
        });

        it('should open the dial with a tap on the knob', () => {
            const { knob, spies } = renderKnob();
            tap(knob);
            act(() => vi.advanceTimersByTime(dialHoldMs));
            expect(spies.onStart).toHaveBeenCalledTimes(1);
            expect(spies.onEnd).not.toHaveBeenCalled();
            expect(spies.onTurn).not.toHaveBeenCalled();
        });

        it('should close the dial on the disc it points at with a tap while it is open', () => {
            const { knob, spies } = renderKnob({ open: true });
            tap(knob);
            expect(spies.onEnd).toHaveBeenCalledTimes(1);
            expect(spies.onStart).not.toHaveBeenCalled();
            expect(spies.onCancel).not.toHaveBeenCalled();
        });

        it('should open the dial once the knob has been held for the hold time', () => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerDown(knob, at(0));
            act(() => vi.advanceTimersByTime(dialHoldMs - 1));
            expect(spies.onStart).not.toHaveBeenCalled();
            act(() => vi.advanceTimersByTime(1));
            expect(spies.onStart).toHaveBeenCalledTimes(1);
            expect(spies.onTurn).not.toHaveBeenCalled();
        });

        it('should keep the dial open when the knob is let go after a hold', () => {
            const { knob, spies, rerender } = renderKnob();
            hold(knob);
            rerender({ open: true });
            fireEvent.pointerUp(knob, at(0));
            expect(spies.onStart).toHaveBeenCalledTimes(1);
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        it('should keep an open dial open while the knob is held', () => {
            const { knob, spies } = renderKnob({ open: true });
            hold(knob);
            fireEvent.pointerUp(knob, at(0));
            expect(spies.onStart).not.toHaveBeenCalled();
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        it('should open the dial at once when the pointer starts turning', () => {
            const { knob, spies } = renderKnob();
            const order: string[] = [];
            spies.onStart.mockImplementation(() => order.push('start'));
            spies.onTurn.mockImplementation(() => order.push('turn'));
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG));
            expect(order).toEqual(['start', 'turn']);
            act(() => vi.advanceTimersByTime(dialHoldMs));
            expect(spies.onStart).toHaveBeenCalledTimes(1);
        });

        it('should keep the dial open when the knob is let go after turning', () => {
            const { knob, spies } = renderKnob({ open: true });
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG * 2));
            fireEvent.pointerUp(knob, at(STEP_DEG * 2));
            expect(spies.onTurn).toHaveBeenLastCalledWith(12);
            expect(spies.onEnd).not.toHaveBeenCalled();
            expect(spies.onCancel).not.toHaveBeenCalled();
        });

        it('should not start turning for a wobble below the turn threshold', () => {
            const { knob, spies } = renderKnob();
            const start = at(0);
            fireEvent.pointerDown(knob, start);
            const wobble = LAYOUT.knob.turnThresholdPx - 1;
            fireEvent.pointerMove(knob, { ...start, clientY: start.clientY + wobble });
            expect(spies.onStart).not.toHaveBeenCalled();
            expect(spies.onTurn).not.toHaveBeenCalled();
        });

        it.each([
            ['cancelled', (knob: Element) => fireEvent.pointerCancel(knob, at(0))],
            ['left', (knob: Element) => fireEvent.pointerLeave(knob, at(0))],
            ['loses the capture', (knob: Element) => fireEvent.lostPointerCapture(knob, at(0))],
        ])('should neither open nor close when the press is %s early', (_, end) => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerDown(knob, at(0));
            end(knob);
            act(() => vi.advanceTimersByTime(dialHoldMs));
            expect(spies.onStart).not.toHaveBeenCalled();
            expect(spies.onEnd).not.toHaveBeenCalled();
            // 之後可以再㩒
            hold(knob);
            expect(spies.onStart).toHaveBeenCalledTimes(1);
        });

        it('should drop a pending open when it is removed', () => {
            const { knob, spies, unmount } = renderKnob();
            fireEvent.pointerDown(knob, at(0));
            unmount();
            act(() => vi.advanceTimersByTime(dialHoldMs));
            expect(spies.onStart).not.toHaveBeenCalled();
        });

        it('should not start with a button other than the primary one', () => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerDown(knob, { ...at(0), button: SECONDARY_BUTTON });
            fireEvent.pointerMove(knob, at(STEP_DEG * 2));
            fireEvent.pointerUp(knob, at(STEP_DEG * 2));
            expect(spies.onStart).not.toHaveBeenCalled();
            expect(spies.onTurn).not.toHaveBeenCalled();
        });
    });

    /* CR-012 D131（設計稿第 21 版 knobDrag）：指針連續跟手指；碟疊同碟名跟最近嗰隻碟；鬆手吸附；到頭就停 */
    describe('turning', () => {
        // 手指離開旋鈕都照轉：㩒落嗰陣攞 pointer capture
        it('should capture the pointer that grabs the knob', () => {
            const { knob } = renderKnob();
            const capture = vi.fn();
            knob.setPointerCapture = capture;
            fireEvent.pointerDown(knob, at(0));
            expect(capture).toHaveBeenCalledWith(1);
        });

        it('should report the nearest disc while the pointer turns round the knob', () => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG * 0.4));
            fireEvent.pointerMove(knob, at(STEP_DEG * 0.6));
            fireEvent.pointerMove(knob, at(STEP_DEG * 1.2));
            fireEvent.pointerMove(knob, at(STEP_DEG * 3));
            expect(spies.onTurn.mock.calls).toEqual([[11], [13]]);
        });

        it('should move the pointer with the finger by any angle, without a transition', () => {
            const { knob, pointer } = renderKnob();
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG * 0.4));
            expect(pointerDeg(pointer())).toBeCloseTo(angleOf(10.4), DEG_DIGITS);
            expect(pointer()).toHaveClass('knob-move--live');
            fireEvent.pointerMove(knob, at(STEP_DEG * 1.3));
            expect(pointerDeg(pointer())).toBeCloseTo(angleOf(11.3), DEG_DIGITS);
        });

        it('should snap the pointer to the disc it points at when let go', () => {
            const { knob, pointer, rerender } = renderKnob({ open: true });
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG * 1.3));
            rerender({ current: 11 });
            fireEvent.pointerUp(knob, at(STEP_DEG * 1.3));
            expect(pointerDeg(pointer())).toBeCloseTo(angleOf(11), DEG_DIGITS);
            expect(pointer()).not.toHaveClass('knob-move--live');
        });

        it('should turn back to earlier discs anticlockwise', () => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerDown(knob, at(90));
            fireEvent.pointerMove(knob, at(90 - 2 * STEP_DEG));
            expect(spies.onTurn).toHaveBeenLastCalledWith(8);
        });

        it('should stop at ♥ and follow back at once', () => {
            const { knob, spies, pointer } = renderKnob({ current: POSITIONS - 1, open: true });
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG * 3));
            expect(spies.onTurn).not.toHaveBeenCalled();
            expect(pointerDeg(pointer())).toBeCloseTo(TO_DEG, DEG_DIGITS);
            fireEvent.pointerMove(knob, at(STEP_DEG * 2));
            expect(spies.onTurn).toHaveBeenLastCalledWith(POSITIONS - 2);
        });

        it('should stop at the first disc', () => {
            const { knob, spies, pointer } = renderKnob({ current: 0, open: true });
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(-STEP_DEG * 3));
            expect(spies.onTurn).not.toHaveBeenCalled();
            expect(pointerDeg(pointer())).toBeCloseTo(FROM_DEG, DEG_DIGITS);
        });

        it('should ignore the pointer over the centre of the knob', () => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerDown(knob, at(0, 2));
            fireEvent.pointerMove(knob, at(120, 2));
            expect(spies.onTurn).not.toHaveBeenCalled();
        });

        // S-150：手勢跟住㩒落嗰個 pointer；第二隻手指唔可以搶、唔可以令指針跳
        it('should ignore a second finger while the first one turns the knob', () => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG));
            fireEvent.pointerDown(knob, at(150, RADIUS_PX, SECOND));
            fireEvent.pointerMove(knob, at(150 + 4 * STEP_DEG, RADIUS_PX * 2, SECOND));
            fireEvent.pointerUp(knob, at(150 + 4 * STEP_DEG, RADIUS_PX * 2, SECOND));
            expect(spies.onStart).toHaveBeenCalledTimes(1);
            expect(spies.onTurn.mock.calls).toEqual([[11]]);
            fireEvent.pointerMove(knob, at(STEP_DEG * 2));
            fireEvent.pointerUp(knob, at(STEP_DEG * 2));
            expect(spies.onTurn.mock.calls).toEqual([[11], [12]]);
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        // 冇咗 capture（例如系統搶咗手勢）= 擰完：指針吸附，字母盤留住，之後嘅 move 唔理
        it('should snap without closing when the knob loses the pointer capture', () => {
            const { knob, spies, pointer } = renderKnob({ open: true });
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG * 0.4));
            fireEvent.lostPointerCapture(knob, { pointerId: 1 });
            expect(pointer()).not.toHaveClass('knob-move--live');
            expect(spies.onEnd).not.toHaveBeenCalled();
            fireEvent.pointerMove(knob, at(STEP_DEG * 2));
            expect(spies.onTurn).not.toHaveBeenCalled();
        });

        it('should not react to moves without a grab', () => {
            const { knob, spies } = renderKnob();
            fireEvent.pointerMove(knob, at(90));
            fireEvent.pointerUp(knob, at(90));
            expect(spies.onTurn).not.toHaveBeenCalled();
            expect(spies.onEnd).not.toHaveBeenCalled();
            expect(spies.onStart).not.toHaveBeenCalled();
        });
    });

    /* CR-012 D132：字母盤開住時㩒外面 = 只收字母盤，嗰一下唔觸發其他嘢（Technical Spec「㩒字母盤以外」） */
    describe('pressing outside the dial', () => {
        const outsideSpies = () => ({ down: vi.fn(), click: vi.fn(), partClick: vi.fn() });
        const setUp = (props: KnobSetUp) => {
            const spies = outsideSpies();
            const extra = (
                <>
                    <rect data-testid="outside" onPointerDown={spies.down} onClick={spies.click} />
                    <g {...{ [DIAL_PART]: '' }}>
                        <rect data-testid="part" onClick={spies.partClick} />
                    </g>
                </>
            );
            return { ...renderKnob(props, extra), outside: spies };
        };
        const press = (testId: string, pointerId = 1) => {
            const target = screen.getByTestId(testId);
            fireEvent.pointerDown(target, { pointerId });
            fireEvent.pointerUp(target, { pointerId });
            fireEvent.click(target);
        };

        it('should only close the dial on the disc it points at', () => {
            const { spies, outside } = setUp({ open: true });
            press('outside');
            expect(spies.onEnd).toHaveBeenCalledTimes(1);
            expect(spies.onCancel).not.toHaveBeenCalled();
            expect(outside.down).not.toHaveBeenCalled();
            expect(outside.click).not.toHaveBeenCalled();
        });

        it('should let the next press through once the dial has closed', () => {
            const { rerender, outside } = setUp({ open: true });
            press('outside');
            rerender({ open: false });
            press('outside');
            expect(outside.down).toHaveBeenCalledTimes(1);
            expect(outside.click).toHaveBeenCalledTimes(1);
        });

        it('should leave the parts of the dial alone', () => {
            const { spies, outside } = setUp({ open: true });
            press('part');
            expect(outside.partClick).toHaveBeenCalledTimes(1);
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        it('should leave presses alone while the dial is closed', () => {
            const { spies, outside } = setUp({ open: false });
            press('outside');
            expect(outside.down).toHaveBeenCalledTimes(1);
            expect(outside.click).toHaveBeenCalledTimes(1);
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        // 擰緊時另一隻手指㩒外面：唔收（手勢照擰），但嗰一下都唔觸發其他嘢
        it('should swallow another finger outside without closing while the knob turns', () => {
            const { knob, spies, outside } = setUp({ open: true });
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG));
            press('outside', SECOND);
            expect(spies.onEnd).not.toHaveBeenCalled();
            expect(outside.down).not.toHaveBeenCalled();
            expect(outside.click).not.toHaveBeenCalled();
            fireEvent.pointerMove(knob, at(STEP_DEG * 2));
            expect(spies.onTurn).toHaveBeenLastCalledWith(12);
        });
    });

    // US-012：鍵盤可以操作（方向鍵逐格、Home / End、Enter / Space 開收、Esc 取消）
    describe('keyboard', () => {
        it('should open the dial and move one disc with an arrow key', () => {
            const { knob, spies } = renderKnob();
            fireEvent.keyDown(knob, { key: 'ArrowRight' });
            expect(spies.onStart).toHaveBeenCalledTimes(1);
            expect(spies.onTurn).toHaveBeenCalledWith(11);
        });

        // D131：唔再頭尾相接：右鍵喺 ♥ 停、左鍵喺第一隻碟停
        it('should stop the arrow keys at the ends of the scale', () => {
            const last = renderKnob({ current: POSITIONS - 1, open: true });
            fireEvent.keyDown(last.knob, { key: 'ArrowRight' });
            expect(last.spies.onTurn).not.toHaveBeenCalled();
            cleanup();
            const first = renderKnob({ current: 0, open: true });
            fireEvent.keyDown(first.knob, { key: 'ArrowLeft' });
            expect(first.spies.onTurn).not.toHaveBeenCalled();
        });

        it('should not reopen an open dial', () => {
            const { knob, spies } = renderKnob({ open: true });
            fireEvent.keyDown(knob, { key: 'End' });
            expect(spies.onStart).not.toHaveBeenCalled();
            expect(spies.onTurn).toHaveBeenCalledWith(POSITIONS - 1);
        });

        it.each([['Enter'], [' ']])('should open and close the dial with %j', (key) => {
            const closed = renderKnob();
            fireEvent.keyDown(closed.knob, { key });
            expect(closed.spies.onStart).toHaveBeenCalledTimes(1);
            cleanup();
            const open = renderKnob({ open: true });
            fireEvent.keyDown(open.knob, { key });
            expect(open.spies.onEnd).toHaveBeenCalledTimes(1);
            expect(open.spies.onCancel).not.toHaveBeenCalled();
        });

        it('should count a held-down Enter once', () => {
            const { knob, spies } = renderKnob();
            fireEvent.keyDown(knob, { key: 'Enter', repeat: true });
            expect(spies.onStart).not.toHaveBeenCalled();
        });

        // D102（用戶 2026-12-02 保留）：Esc = 取消（返去開始嗰隻碟），唔係完成
        it('should cancel choosing with Escape', () => {
            const { knob, spies } = renderKnob({ open: true });
            fireEvent.keyDown(knob, { key: 'Escape' });
            expect(spies.onCancel).toHaveBeenCalledTimes(1);
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        // 擰完 focus 未必喺旋鈕（例如㩒咗 ♥）：Esc 喺邊度都取消
        it('should cancel with Escape wherever the focus is', () => {
            const { spies } = renderKnob({ open: true });
            fireEvent.keyDown(document.body, { key: 'Escape' });
            expect(spies.onCancel).toHaveBeenCalledTimes(1);
        });

        it('should drop a drag cancelled with Escape and stop following the finger', () => {
            const { knob, spies, pointer } = renderKnob({ open: true });
            fireEvent.pointerDown(knob, at(0));
            fireEvent.pointerMove(knob, at(STEP_DEG * 0.4));
            fireEvent.keyDown(knob, { key: 'Escape' });
            expect(pointer()).not.toHaveClass('knob-move--live');
            fireEvent.pointerMove(knob, at(STEP_DEG * 2));
            fireEvent.pointerUp(knob, at(STEP_DEG * 2));
            expect(spies.onCancel).toHaveBeenCalledTimes(1);
            expect(spies.onTurn).not.toHaveBeenCalled();
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        // D132：鬆手、focus 離開都唔收；收 = 輕㩒、㩒外面、Enter／Space、Esc
        it('should keep the dial open when the focus leaves the knob', () => {
            const { knob, spies } = renderKnob({ open: true });
            fireEvent.blur(knob);
            expect(spies.onEnd).not.toHaveBeenCalled();
        });

        it('should ignore Escape when the dial is closed', () => {
            const { knob, spies } = renderKnob();
            fireEvent.keyDown(knob, { key: 'Escape' });
            expect(spies.onCancel).not.toHaveBeenCalled();
            expect(spies.onEnd).not.toHaveBeenCalled();
            expect(spies.onStart).not.toHaveBeenCalled();
        });
    });
});
