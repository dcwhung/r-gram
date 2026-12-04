// @vitest-environment node
import { barrel, tvPicture } from '../../../components/tv/tvShapes';
import { PHONE_LAYOUT } from '../phone';
import { TV_SKIN, tvSkinK } from './tv';
import { TV_PARTS } from './tvParts';

const { tv } = PHONE_LAYOUT;
const K = tvSkinK(tv.w);
/** 設計稿換算之後同幾何表差唔過 1 單位 */
const WITHIN = 1.5;

/** 設計稿第 25 版 barrel(TV_SHAPES.glass) 嘅輸出（n3） */
const MOCKUP_GLASS =
    'M26 5.5C85.1 -1.833 163.9 -1.833 223 5.5C235.98 5.5 246.6 16.3 246.6 29.5' +
    'C249.8 77.29 249.8 141.01 246.6 188.8C246.6 202 235.98 212.8 223 212.8' +
    'C163.9 220.133 85.1 220.133 26 212.8C13.02 212.8 2.4 202 2.4 188.8' +
    'C-0.8 141.01 -0.8 77.29 2.4 29.5C2.4 16.3 13.02 5.5 26 5.5z';

const numbers = (d: string): number[] => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

/* CR-019 D169：顯像管弧面（設計稿 barrel） */
describe('barrel', () => {
    it('should draw the glass of the mockup', () => {
        const got = numbers(barrel(TV_SKIN.glass.shape));
        const want = numbers(MOCKUP_GLASS);
        expect(got).toHaveLength(want.length);
        got.forEach((value, i) => expect(value).toBeCloseTo(want[i] ?? Number.NaN, 2));
    });

    it('should bow every side outwards', () => {
        const { w, h } = TV_SKIN.glass.shape;
        const values = numbers(barrel(TV_SKIN.glass.shape));
        const xs = values.filter((_, i) => i % 2 === 0);
        const ys = values.filter((_, i) => i % 2 === 1);
        expect(Math.min(...ys)).toBeLessThan(0);
        expect(Math.max(...ys)).toBeGreaterThan(h);
        expect(Math.min(...xs)).toBeLessThan(0);
        expect(Math.max(...xs)).toBeGreaterThan(w);
    });

    it('should be one closed shape of eight curves', () => {
        const d = barrel(TV_SKIN.bezel.shape);
        expect(d.startsWith('M')).toBe(true);
        expect(d.endsWith('z')).toBe(true);
        expect(d.match(/C/g)).toHaveLength(8);
    });
});

/* 設計稿第 25 版嘅預覽 px × k 同幾何表（位置、感應範圍）一致 */
describe('TV_SKIN against the layout', () => {
    it('should scale the preview TV to the layout body', () => {
        expect(TV_SKIN.w * K).toBeCloseTo(tv.w);
        expect(Math.abs(TV_SKIN.h * K - tv.h)).toBeLessThan(WITHIN);
    });

    it('should put the 16:9 picture inside the new glass', () => {
        const picture = tvPicture(tv);
        const { at, shape } = TV_SKIN.glass;
        expect(picture.x).toBeGreaterThanOrEqual(at.x * K);
        expect(picture.x + picture.w).toBeLessThanOrEqual((at.x + shape.w) * K);
        expect(picture.y).toBeGreaterThan(at.y * K);
        expect(picture.y + picture.h).toBeLessThan((at.y + shape.h) * K);
    });

    it('should put the dial knobs where the layout turns them', () => {
        const { panel } = TV_PARTS;
        const dialR = (tv.knobs.dialR + tv.knobs.rim) / K;
        expect(Math.abs(TV_PARTS.dial.r - dialR)).toBeLessThan(WITHIN / K + 1);
        expect(tv.knobs.x / K).toBeGreaterThan(panel.at.x);
        expect(tv.knobs.x / K).toBeLessThan(panel.at.x + panel.w);
    });

    // 光喺右上（D167）：落影 dx 一律寫正數（畫嘅時候 shadowX 反轉，影落左下）、dy 向下
    it('should write every shadow offset towards the bottom right before the light flips it', () => {
        const shadows = [
            TV_SKIN.ground,
            ...TV_SKIN.shell.shadows,
            TV_SKIN.bezel.shadow,
            TV_PARTS.antenna.shadow,
            TV_PARTS.panel.shadow,
            TV_PARTS.dial.drop,
            ...TV_PARTS.dial.cap.drops,
            TV_PARTS.dial.handle.shadow,
            TV_PARTS.button.litDrop,
            ...TV_PARTS.button.drops,
        ];
        shadows.forEach((shadow) => expect(shadow.dx).toBeGreaterThan(0));
        shadows
            .filter((shadow) => 'dy' in shadow)
            .forEach((shadow) => {
                expect((shadow as { dy: number }).dy).toBeGreaterThan(0);
            });
    });

    // R7：圓錐腳外撇 11°（左腳向左、右腳向右）
    it('should splay the conic feet outwards by 11 degrees', () => {
        const [left, right] = TV_PARTS.legs.at;
        expect(left.skew).toBe(-11);
        expect(right.skew).toBe(11);
        expect(left.x + right.x).toBeCloseTo(TV_SKIN.w, 0);
    });

    // 三節伸縮天線：每支 = 幼嗰節（成支）+ 粗嗰節（暗邊、身、反光三條線）+ 兩個接位環
    it('should extend each antenna rod in three sections', () => {
        const LOWER_STROKES = 3;
        const JOINTS = 2;
        TV_PARTS.antenna.rods.forEach(({ segments }) => {
            expect(segments).toHaveLength(LOWER_STROKES + JOINTS);
        });
    });
});
