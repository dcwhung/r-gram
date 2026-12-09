import { ROTATE_NOTICE_LAYOUT } from '../../stage/layouts/rotateNotice';
import { CONTENT, rotateFit } from './rotateFit';

const { frame } = ROTATE_NOTICE_LAYOUT;
const size = (width: number, height: number) => ({ width, height });
const box = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
const full = (width: number, height: number) => ({
    screen: size(width, height),
    safe: box(0, 0, width, height),
});

/** iPhone 打橫（約 852 × 393pt）：左右各 59pt（Dynamic Island 同對面），底部主畫面橫條 21pt */
const IPHONE = { screen: size(852, 393), safe: box(59, 0, 734, 372) };

describe('rotateFit', () => {
    it('should keep the design size when the screen is exactly the design frame', () => {
        expect(rotateFit(full(frame.width, frame.height), frame)).toEqual({ scale: 1, x: 0, y: 0 });
    });

    // 用戶 2026-12-09 真機截圖：成個設計框塞入安全區會縮到 0.87；唱機係裝飾，可以伸入安全區
    it('should not shrink on an iPhone just because of the side and bottom safe areas', () => {
        expect(rotateFit(IPHONE, frame).scale).toBe(1);
    });

    it('should keep the info and the hint inside the safe area', () => {
        const { scale, x, y } = rotateFit(IPHONE, frame);
        const { safe } = IPHONE;
        expect(x + CONTENT.left * scale).toBeGreaterThanOrEqual(safe.x);
        expect(x + CONTENT.right * scale).toBeLessThanOrEqual(safe.x + safe.width);
        expect(y + CONTENT.top * scale).toBeGreaterThanOrEqual(safe.y);
        expect(y + CONTENT.bottom * scale).toBeLessThanOrEqual(safe.y + safe.height);
    });

    it('should scale down by the tighter screen side and centre the frame on a small phone', () => {
        const fit = rotateFit(full(667, 375), frame);
        expect(fit.scale).toBeCloseTo(667 / frame.width, 5);
        expect(fit.x).toBeCloseTo(0, 5);
        expect(fit.y).toBeCloseTo((375 - frame.height * fit.scale) / 2, 5);
    });

    it('should centre sideways on a wider screen', () => {
        const fit = rotateFit(full(932, 430), frame);
        expect(fit.scale).toBe(1);
        expect(fit.x).toBeCloseTo((932 - frame.width) / 2, 5);
    });

    it('should shrink when the safe area is too narrow for the info itself', () => {
        const narrow = { screen: size(844, 390), safe: box(300, 0, 300, 390) };
        const fit = rotateFit(narrow, frame);
        expect(fit.scale).toBeCloseTo(300 / (CONTENT.right - CONTENT.left), 5);
    });

    it('should fall back to the design frame for a screen with no size', () => {
        expect(rotateFit(full(0, 0), frame)).toEqual({ scale: 1, x: 0, y: 0 });
    });
});
