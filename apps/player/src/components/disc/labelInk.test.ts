import { inkOn, LABEL_INK, relativeLuminance } from './labelInk';

/* T-158（Functional Spec D199；設計稿第 26 版 luminance()、inkOn()）：專輯色圓標上嘅 logo 同字揀黑或白 */
describe('relativeLuminance', () => {
    it('should give 0 for black and 1 for white', () => {
        expect(relativeLuminance('#000000')).toBe(0);
        expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 10);
    });

    // WCAG 2.x 例子：#777777 ≈ 0.1845（線性化 0.03928 ／ 12.92 ／ 2.4 次方）
    it('should linearise sRGB the WCAG way', () => {
        expect(relativeLuminance('#777777')).toBeCloseTo(0.1845, 3);
        expect(relativeLuminance('#0a0a0a')).toBeCloseTo(10 / 255 / 12.92, 6);
    });
});

describe('inkOn', () => {
    it('should print black on white and white on black', () => {
        expect(inkOn('#ffffff')).toBe(LABEL_INK.BLACK);
        expect(inkOn('#000000')).toBe(LABEL_INK.WHITE);
    });

    // 設計稿示範：Apollo 18（淺色 #e9bb3c）→ 黑字黑 logo；KOMOREBI 綠、紫 → 對比較高嗰個
    it.each([
        ['#e9bb3c', LABEL_INK.BLACK],
        ['#2f8f57', LABEL_INK.BLACK],
        ['#8c7fc4', LABEL_INK.BLACK],
        ['#c98a5e', LABEL_INK.BLACK],
        ['#1f3a8a', LABEL_INK.WHITE],
        ['#b3192f', LABEL_INK.WHITE],
    ] as const)('should print %s labels in %s', (accent, ink) => {
        expect(inkOn(accent)).toBe(ink);
    });

    // 兩邊對比一樣（L ≈ 0.1791）時用黑；灰 #77777a 喺附近，對黑稍高
    it('should prefer black when both contrasts are about equal', () => {
        expect(inkOn('#76767a')).toBe(LABEL_INK.BLACK);
        expect(inkOn('#757575')).toBe(LABEL_INK.WHITE);
    });
});
