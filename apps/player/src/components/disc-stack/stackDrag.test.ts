import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { moveStack, pivotOnScreen, slotAngle, stackHitSlots } from './stackDrag';

const LAST = 21;
const STEP = LAYOUT.orbit.stepDeg;

describe('moveStack', () => {
    it('should move the stack back one disc when a disc is dragged one step forward on the arc', () => {
        const drag = { position: 5, lastDeg: 10 };
        expect(moveStack(drag, 10 + STEP, STEP, LAST)).toEqual({ position: 4, lastDeg: 10 + STEP });
    });

    it('should follow the finger in fractions of a disc', () => {
        const drag = { position: 5, lastDeg: 10 };
        expect(moveStack(drag, 10 - STEP / 2, STEP, LAST).position).toBeCloseTo(5.5);
    });

    it('should take the short way across ±180°', () => {
        const drag = { position: 5, lastDeg: 179 };
        expect(moveStack(drag, -179, STEP, LAST).position).toBeCloseTo(5 - 2 / STEP);
    });

    it.each([
        ['first disc', 0, STEP * 3, 0],
        ['last place', LAST, -STEP * 3, LAST],
    ])('should stop at the %s without storing the overshoot', (_, from, turn, stop) => {
        const past = moveStack({ position: from, lastDeg: 0 }, turn, STEP, LAST);
        expect(past.position).toBe(stop);
        const back = moveStack(past, turn - Math.sign(turn) * (STEP / 2), STEP, LAST);
        expect(Math.abs(back.position - stop)).toBeCloseTo(0.5);
    });
});

describe('stackHitSlots', () => {
    const { orbit } = LAYOUT;

    it('should cover the discs shown around the current one', () => {
        expect(stackHitSlots(5, 22, orbit)).toEqual([4, 5, 6, 7]);
    });

    it('should stop at both ends of the scale', () => {
        expect(stackHitSlots(0, 22, orbit)).toEqual([0, 1, 2]);
        expect(stackHitSlots(21, 22, orbit)).toEqual([20, 21]);
    });

    it('should leave out places past the scale (the absent heart disc)', () => {
        expect(stackHitSlots(20, 21, orbit)).toEqual([19, 20]);
    });
});

describe('slotAngle', () => {
    it('should put the current disc on the platter and the others a step apart along the arc', () => {
        expect(slotAngle(LAYOUT, 0)).toBe(LAYOUT.orbit.startDeg);
        expect(slotAngle(LAYOUT, 2)).toBe(LAYOUT.orbit.startDeg + 2 * STEP);
        expect(slotAngle(LAYOUT, -1)).toBe(LAYOUT.orbit.startDeg - STEP);
    });
});

describe('pivotOnScreen', () => {
    it('should scale the stage pivot by the measured disc', () => {
        const screen = { centre: { x: 150, y: 250 }, radius: 50 };
        const stage = { centre: { x: 300, y: 500 }, r: 100 };
        expect(pivotOnScreen(screen, stage, { x: 100, y: 900 })).toEqual({ x: 50, y: 450 });
    });
});
