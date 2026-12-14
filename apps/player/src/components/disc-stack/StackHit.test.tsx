import { fireEvent, render } from '@testing-library/react';
import { orbitCentre, orbitPivot, polar } from '../../stage/geometry';
import { PHONE_LAYOUT as LAYOUT, type Point } from '../../stage/layouts';
import { DIAL_PART } from '../knob/dialParts';
import { createLiveTurn } from './liveTurn';
import { slotAngle } from './stackDrag';
import { StackHit } from './StackHit';

/** 舞台 1 單位 = 螢幕 0.5 px */
const SCREEN = 0.5;
const POSITIONS = 22;
const STEP = LAYOUT.orbit.stepDeg;
const PIVOT = orbitPivot(LAYOUT);
const toScreen = ({ x, y }: Point) => ({ clientX: x * SCREEN, clientY: y * SCREEN });
/** 手指喺弧上 angle 度、離弧心 radius 嘅位置 */
const onArc = (angle: number, radius = LAYOUT.orbit.r) => toScreen(polar(PIVOT, radius, angle));

/** 每個感應圓喺螢幕上嘅位置跟佢嘅 cx、cy、r */
const placeCircles = (container: Element) =>
    container.querySelectorAll('circle').forEach((circle) => {
        const [cx = 0, cy = 0, r = 0] = ['cx', 'cy', 'r'].map((name) =>
            Number(circle.getAttribute(name)),
        );
        circle.getBoundingClientRect = () =>
            ({
                left: (cx - r) * SCREEN,
                top: (cy - r) * SCREEN,
                width: 2 * r * SCREEN,
                height: 2 * r * SCREEN,
            }) as DOMRect;
    });

const setUp = (props: { current?: number; open?: boolean; positions?: number } = {}) => {
    const spies = { onTurn: vi.fn(), onGrab: vi.fn() };
    const liveTurn = createLiveTurn();
    const write = vi.spyOn(liveTurn, 'write');
    const tree = (next: typeof props) => (
        <svg>
            <StackHit
                layout={LAYOUT}
                positions={next.positions ?? POSITIONS}
                current={next.current ?? 5}
                open={next.open ?? true}
                liveTurn={liveTurn}
                {...spies}
            />
        </svg>
    );
    const view = render(tree(props));
    placeCircles(view.container);
    const disc = (index: number) =>
        view.container.querySelector(`[data-part="stack-hit"] [data-index="${index}"]`) as Element;
    const rerender = (next: typeof props) => {
        view.rerender(tree({ ...props, ...next }));
        placeCircles(view.container);
    };
    return { ...view, spies, liveTurn, write, disc, rerender };
};

/** 由離轉盤 offset 隻嘅碟（current 5）中心㩒落 */
const pressAt = (offset: number) => onArc(slotAngle(LAYOUT, offset));

describe('StackHit', () => {
    it('should not exist while the dial is closed', () => {
        const { container } = setUp({ open: false });
        expect(container.querySelector('[data-part="stack-hit"]')).toBeNull();
    });

    it('should cover each shown disc on the arc as part of the dial', () => {
        const { container } = setUp({ current: 5 });
        const layer = container.querySelector('[data-part="stack-hit"]') as Element;
        expect(layer.hasAttribute(DIAL_PART)).toBe(true);
        expect(layer.getAttribute('aria-hidden')).toBe('true');
        const circles = [...layer.querySelectorAll('circle')];
        expect(circles.map((circle) => circle.dataset.index)).toEqual(['4', '5', '6', '7']);
        const centre = orbitCentre(LAYOUT, slotAngle(LAYOUT, 2));
        expect(Number(circles[3]?.getAttribute('cx'))).toBeCloseTo(centre.x, 0);
        expect(Number(circles[3]?.getAttribute('cy'))).toBeCloseTo(centre.y, 0);
        expect(Number(circles[3]?.getAttribute('r'))).toBe(LAYOUT.disc.r * LAYOUT.orbit.scale);
    });

    it('should turn to a neighbouring disc when it is tapped', () => {
        const { disc, spies, write } = setUp();
        fireEvent.pointerDown(disc(7), pressAt(2));
        fireEvent.pointerUp(disc(7), pressAt(2));
        expect(spies.onTurn.mock.calls).toEqual([[7]]);
        expect(spies.onGrab.mock.calls).toEqual([[true], [false]]);
        expect(write).toHaveBeenLastCalledWith(null);
    });

    it('should do nothing when the disc on the platter is tapped', () => {
        const { disc, spies } = setUp();
        fireEvent.pointerDown(disc(5), pressAt(0));
        fireEvent.pointerUp(disc(5), pressAt(0));
        expect(spies.onTurn).not.toHaveBeenCalled();
    });

    it('should move the stack with the finger along the arc and snap on release', () => {
        const { disc, spies, liveTurn, write } = setUp();
        const start = slotAngle(LAYOUT, 0);
        fireEvent.pointerDown(disc(5), onArc(start));
        fireEvent.pointerMove(disc(5), onArc(start - STEP * 0.4));
        expect(liveTurn.read()).toBeCloseTo(5.4);
        expect(spies.onTurn).not.toHaveBeenCalled();
        fireEvent.pointerMove(disc(5), onArc(start - STEP));
        fireEvent.pointerMove(disc(5), onArc(start - STEP * 1.7));
        expect(liveTurn.read()).toBeCloseTo(6.7);
        expect(spies.onTurn.mock.calls).toEqual([[6], [7]]);
        fireEvent.pointerUp(disc(5), onArc(start - STEP * 1.7));
        expect(write).toHaveBeenLastCalledWith(null);
        expect(spies.onTurn.mock.calls).toEqual([[6], [7]]);
    });

    it('should follow the turned angle, not the distance from the pivot', () => {
        const { disc, liveTurn } = setUp();
        const start = slotAngle(LAYOUT, 1);
        fireEvent.pointerDown(disc(6), onArc(start));
        fireEvent.pointerMove(disc(6), onArc(start + STEP, LAYOUT.orbit.r * 0.8));
        expect(liveTurn.read()).toBeCloseTo(4);
    });

    it('should not start a drag before the finger moves past the threshold', () => {
        const { disc, spies, liveTurn } = setUp();
        const start = slotAngle(LAYOUT, 2);
        fireEvent.pointerDown(disc(7), onArc(start));
        fireEvent.pointerMove(disc(7), onArc(start + 0.1));
        expect(liveTurn.read()).toBeNull();
        fireEvent.pointerUp(disc(7), onArc(start + 0.1));
        expect(spies.onTurn.mock.calls).toEqual([[7]]);
    });

    it('should stop at the last place on the scale', () => {
        const { disc, liveTurn, spies } = setUp({ current: 20 });
        const start = slotAngle(LAYOUT, 0);
        fireEvent.pointerDown(disc(20), onArc(start));
        fireEvent.pointerMove(disc(20), onArc(start - STEP * 3));
        expect(liveTurn.read()).toBe(POSITIONS - 1);
        expect(spies.onTurn.mock.calls).toEqual([[21]]);
    });

    it.each([
        ['cancelled', (target: Element) => fireEvent.pointerCancel(target, pressAt(2))],
        [
            'loses the capture',
            (target: Element) =>
                fireEvent.lostPointerCapture(target.parentElement as Element, pressAt(2)),
        ],
    ])('should neither turn nor keep following when the gesture is %s', (_, end) => {
        const { disc, spies, write } = setUp();
        fireEvent.pointerDown(disc(7), pressAt(2));
        end(disc(7));
        fireEvent.pointerUp(disc(7), pressAt(2));
        expect(spies.onTurn).not.toHaveBeenCalled();
        expect(spies.onGrab).toHaveBeenLastCalledWith(false);
        expect(write).toHaveBeenLastCalledWith(null);
    });

    // C-006：手指㩒落時瀏覽器將 capture 交畀㩒中嘅圓；開始拖搬去 <g>，圓收到嘅 lostpointercapture 會冒泡上嚟
    it('should keep following when the pressed circle hands its capture over to the layer', () => {
        const { disc, liveTurn, spies } = setUp();
        const start = slotAngle(LAYOUT, 0);
        fireEvent.pointerDown(disc(5), onArc(start));
        fireEvent.pointerMove(disc(5), onArc(start - STEP * 0.4));
        fireEvent.lostPointerCapture(disc(5), onArc(start - STEP * 0.4));
        fireEvent.pointerMove(disc(5), onArc(start - STEP * 1.2));
        expect(liveTurn.read()).toBeCloseTo(6.2);
        expect(spies.onGrab).not.toHaveBeenCalledWith(false);
    });

    it('should only follow the finger that pressed', () => {
        const { disc, liveTurn } = setUp();
        const start = slotAngle(LAYOUT, 0);
        fireEvent.pointerDown(disc(5), { ...onArc(start), pointerId: 1 });
        fireEvent.pointerMove(disc(5), { ...onArc(start - STEP), pointerId: 2 });
        expect(liveTurn.read()).toBeNull();
    });

    it('should ignore other mouse buttons', () => {
        const { disc, spies } = setUp();
        fireEvent.pointerDown(disc(7), { ...pressAt(2), button: 2 });
        fireEvent.pointerUp(disc(7), pressAt(2));
        expect(spies.onTurn).not.toHaveBeenCalled();
    });

    it('should let go when the dial closes mid-drag', () => {
        const { disc, spies, write, rerender } = setUp();
        const start = slotAngle(LAYOUT, 0);
        fireEvent.pointerDown(disc(5), onArc(start));
        fireEvent.pointerMove(disc(5), onArc(start - STEP));
        rerender({ open: false });
        expect(write).toHaveBeenLastCalledWith(null);
        expect(spies.onGrab).toHaveBeenLastCalledWith(false);
    });
});
