import {
    distanceBetween,
    hitCircle,
    MAIN_BUTTON,
    movedBeyond,
    pointerAngle,
    pointOf,
    turnDelta,
} from './pointer';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** 一個量出嚟係正方形 box 嘅元素 */
const boxed = (left: number, top: number, size: number): Element => {
    const element = document.createElementNS(SVG_NS, 'g');
    element.getBoundingClientRect = () => new DOMRect(left, top, size, size);
    return element;
};

/* A-008：字母盤旋鈕同電視旋鈕共用嘅 pointer 純函數 */
describe('pointer', () => {
    it('should treat the main (left / touch / pen) button as 0', () => {
        expect(MAIN_BUTTON).toBe(0);
    });

    it.each([
        [10, 30, 20],
        [30, 10, -20],
        [-90, 0, 90],
        [170, -170, 20],
        [-170, 170, -20],
        [0, 180, 180],
    ])('should turn from %d° to %d° by the short way (%d°)', (from, to, delta) => {
        expect(turnDelta(from, to)).toBeCloseTo(delta);
    });

    it('should measure the angle of a pointer around the centre', () => {
        const centre = { x: 50, y: 50 };
        expect(pointerAngle(centre, { x: 100, y: 50 })).toBeCloseTo(0);
        expect(pointerAngle(centre, { x: 50, y: 100 })).toBeCloseTo(90);
        expect(pointerAngle(centre, { x: 50, y: 0 })).toBeCloseTo(-90);
    });

    it('should read the screen point of a pointer event', () => {
        expect(pointOf({ clientX: 3, clientY: 4 })).toEqual({ x: 3, y: 4 });
    });

    it('should count a move as beyond the threshold only when it reaches it', () => {
        const start = { x: 0, y: 0 };
        expect(distanceBetween(start, { x: 3, y: 4 })).toBe(5);
        expect(movedBeyond(start, { x: 3, y: 4 }, 5)).toBe(true);
        expect(movedBeyond(start, { x: 3, y: 4 }, 6)).toBe(false);
    });

    it('should measure the element itself when there is no selector', () => {
        expect(hitCircle(boxed(10, 20, 40))).toEqual({ centre: { x: 30, y: 40 }, radius: 20 });
    });

    it('should measure the matching child, or the element itself when none matches', () => {
        const knob = boxed(0, 0, 100);
        expect(hitCircle(knob, '[data-knob-hit]').centre).toEqual({ x: 50, y: 50 });
        const hit = boxed(20, 20, 10);
        hit.setAttribute('data-knob-hit', '');
        knob.appendChild(hit);
        expect(hitCircle(knob, '[data-knob-hit]')).toEqual({ centre: { x: 25, y: 25 }, radius: 5 });
    });
});
