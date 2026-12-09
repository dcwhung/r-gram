import { ROTATE_NOTICE_LAYOUT } from '../../stage/layouts/rotateNotice';
import { rotateFit } from './rotateFit';

const { frame } = ROTATE_NOTICE_LAYOUT;
const box = (width: number, height: number, x = 0, y = 0) => ({ x, y, width, height });

describe('rotateFit', () => {
    it('should keep the design size when the box is exactly the design frame', () => {
        expect(rotateFit(box(frame.width, frame.height), frame)).toEqual({ scale: 1, x: 0, y: 0 });
    });

    it('should scale down by the tighter side and centre the frame', () => {
        const fit = rotateFit(box(667, 375), frame);
        expect(fit.scale).toBeCloseTo(667 / frame.width, 5);
        expect(fit.x).toBeCloseTo(0, 5);
        expect(fit.y).toBeCloseTo((375 - frame.height * fit.scale) / 2, 5);
    });

    it('should centre sideways in a wider box and add the box offset', () => {
        const fit = rotateFit(box(932, 390, 47, 0), frame);
        expect(fit.scale).toBe(1);
        expect(fit.x).toBeCloseTo(47 + (932 - frame.width) / 2, 5);
    });

    it('should fall back to the design frame for a box with no size', () => {
        expect(rotateFit(box(0, 0), frame)).toEqual({ scale: 1, x: 0, y: 0 });
    });
});
