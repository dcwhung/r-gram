import { PHONE_LAYOUT } from '../../stage/layouts';
import {
    cachedLabelWordLines,
    estimateLabelEm,
    labelWordLines,
    measuredLabelEm,
} from './labelWord';

const LAYOUT = PHONE_LAYOUT.brandLabel;
const EM = estimateLabelEm(LAYOUT.word.charWidth);

/* T-158（Functional Spec D200；設計稿第 26 版 wordSize()、wordLines()）：圓標下面嘅字，以圓標半徑做 1 */
describe('labelWordLines', () => {
    it('should print a short word on one line at the largest size', () => {
        expect(labelWordLines('Single', LAYOUT, EM)).toEqual({ lines: ['Single'], size: 0.2 });
    });

    // 設計稿：KOMOREBI 8 個字 × 0.66 = 5.28 em → 1.05 ÷ 5.28 ≈ 0.199（未縮到 0.7 倍，一行）
    it('should shrink a longer title to fit the width and keep it on one line', () => {
        const fit = labelWordLines('KOMOREBI', LAYOUT, EM);
        expect(fit.lines).toEqual(['KOMOREBI']);
        expect(fit.size).toBeCloseTo(1.05 / (8 * 0.66), 6);
    });

    // 設計稿示範：We Are RubberBand 一行要縮到 0.094 < 0.14 → 喺最近中間嘅空格分兩行
    it('should wrap a long title at the space nearest the middle', () => {
        const fit = labelWordLines('We Are RubberBand', LAYOUT, EM);
        expect(fit.lines).toEqual(['We Are', 'RubberBand']);
        expect(fit.size).toBeCloseTo(Math.min(1.05 / (6 * 0.66), 0.85 / (10 * 0.66)), 6);
    });

    it('should keep a long title without spaces on one line and shrink it', () => {
        const fit = labelWordLines('電影《逆流大叔》原聲大碟', LAYOUT, EM);
        expect(fit.lines).toHaveLength(1);
        expect(fit.size).toBeCloseTo(1.05 / 12, 6);
        expect(fit.size).toBeLessThan(0.2 * 0.7);
    });

    it('should not wrap at a leading space', () => {
        expect(labelWordLines(' Abcdefghijklmnopqrstuvwxyz', LAYOUT, EM).lines).toHaveLength(1);
    });

    // 剛好 0.7 倍唔分行（設計稿用 >=）
    it('should keep one line when the shrink is exactly the minimum scale', () => {
        const fit = labelWordLines('ab cd', LAYOUT, () => 7.5);
        expect(fit.lines).toEqual(['ab cd']);
    });
});

describe('measuredLabelEm', () => {
    it('should measure the slab face at a large size and return em', () => {
        const measure = vi.fn(() => 330);
        expect(measuredLabelEm(measure)('Single')).toBeCloseTo(3.3, 6);
        expect(measure).toHaveBeenCalledWith('Single', {
            family: 'slab',
            size: 100,
            weight: 400,
            spacing: 0,
        });
    });
});

describe('cachedLabelWordLines', () => {
    it('should measure each word once per measure', () => {
        const measure = vi.fn(() => 300);
        const first = cachedLabelWordLines('Hours', LAYOUT, measure);
        expect(cachedLabelWordLines('Hours', LAYOUT, measure)).toBe(first);
        expect(measure).toHaveBeenCalledTimes(1);
    });

    // B-127：同一個量字函數、唔同裝置版面（字高上限唔同）唔可以攞返另一個版面嘅結果
    it('should keep separate results per layout for the same measure', () => {
        const measure = vi.fn(() => 300);
        const smaller: typeof LAYOUT = {
            ...LAYOUT,
            word: { ...LAYOUT.word, size: LAYOUT.word.size / 2 },
        };
        const phone = cachedLabelWordLines('Sky', LAYOUT, measure);
        const other = cachedLabelWordLines('Sky', smaller, measure);
        expect(other.size).toBe(smaller.word.size);
        expect(other.size).not.toBe(phone.size);
    });

    it('should use the mockup estimate when there is no measure', () => {
        expect(cachedLabelWordLines('Single', LAYOUT, null)).toEqual({
            lines: ['Single'],
            size: 0.2,
        });
    });
});
