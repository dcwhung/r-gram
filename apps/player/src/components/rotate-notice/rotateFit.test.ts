import { PHONE_MAX_SHORT_SIDE_PX } from '../../stage/deviceClass';
import { ROTATE_NOTICE_LAYOUT } from '../../stage/layouts/rotateNotice';
import { rotateFit, screenScale } from './rotateFit';

const { frame } = ROTATE_NOTICE_LAYOUT;
const box = (width: number, height: number, x = 0, y = 0) => ({ x, y, width, height });

/** iPhone 打橫（約 852 × 393pt）：左右各 59pt（Dynamic Island 同對面），底部主畫面橫條 21pt */
const IPHONE_SAFE = box(734, 372, 59, 0);

describe('rotateFit (right-hand info)', () => {
    it('should keep the design size when the box is exactly the design frame', () => {
        expect(rotateFit(box(frame.width, frame.height), frame)).toEqual({ scale: 1, x: 0, y: 0 });
    });

    // 用戶 2026-12-09 真機：唔縮嘅話歌名出唔晒，右邊要好似之前咁按安全區縮細
    it('should shrink the info into the iPhone safe area', () => {
        const fit = rotateFit(IPHONE_SAFE, frame);
        expect(fit.scale).toBeCloseTo(IPHONE_SAFE.width / frame.width, 5);
        expect(fit.x).toBeCloseTo(IPHONE_SAFE.x, 5);
    });

    it('should scale down by the tighter side and centre the frame', () => {
        const fit = rotateFit(box(667, 375), frame);
        expect(fit.scale).toBeCloseTo(667 / frame.width, 5);
        expect(fit.y).toBeCloseTo((375 - frame.height * fit.scale) / 2, 5);
    });

    it('should centre sideways in a wider box and add the box offset', () => {
        const fit = rotateFit(box(932, 390, 47, 0), frame);
        expect(fit.scale).toBe(1);
        expect(fit.x).toBeCloseTo(47 + (932 - frame.width) / 2, 5);
    });

    /*
     * B-145（用戶 2026-12-14「放大填滿」）：電腦、平板出「請打直」時放大到放得入嘅最大，唔再停喺手機大細；
     * 手機高度（≤ PHONE_MAX_SHORT_SIDE_PX）照舊唔放大
     */
    it('should scale up to fill a desktop screen', () => {
        const fit = rotateFit(box(1280, 1024), frame);
        expect(fit.scale).toBeCloseTo(1280 / frame.width, 5);
        expect(fit.x).toBeCloseTo(0, 5);
        expect(fit.y).toBeCloseTo((1024 - frame.height * fit.scale) / 2, 5);
    });

    it('should not scale up in a phone-high box even when there is room', () => {
        expect(rotateFit(box(1000, PHONE_MAX_SHORT_SIDE_PX), frame).scale).toBe(1);
    });

    it('should fall back to the design frame for a box with no size', () => {
        expect(rotateFit(box(0, 0), frame)).toEqual({ scale: 1, x: 0, y: 0 });
    });
});

describe('screenScale (left-hand turntable)', () => {
    // 唱片機係裝飾，可以伸入安全區：只按成個畫面縮，iPhone 唔會因安全區縮細
    it('should keep the turntable at design size on an iPhone', () => {
        expect(screenScale({ width: 852, height: 393 }, frame)).toBe(1);
    });

    // B-145：電腦同右邊一齊放大
    it('should scale the turntable up with a desktop screen', () => {
        expect(screenScale({ width: 1280, height: 1024 }, frame)).toBeCloseTo(
            1280 / frame.width,
            5,
        );
    });

    it('should shrink with a smaller screen', () => {
        expect(screenScale({ width: 667, height: 375 }, frame)).toBeCloseTo(667 / frame.width, 5);
    });

    it('should fall back to the design size for a screen with no size', () => {
        expect(screenScale({ width: 0, height: 0 }, frame)).toBe(1);
    });
});
