import { blurredRingAlpha, blurredRingReach, blurredRingStops } from './blurredRing';

/*
 * T-144：圓標落影（設計稿係模糊咗嘅黑圈）用放射漸變畫，唔用模糊濾鏡（T-131）。
 * 橫切面 = 粗 w 嘅實心帶 × 高斯 σ：α · (Φ((d + w/2)/σ) − Φ((d − w/2)/σ))
 */
describe('blurredRing', () => {
    const ring = { r: 100, width: 2, blur: 1.5, opacity: 0.6 };

    it('should peak on the centre line at the share of the band inside the blur', () => {
        // Φ(2/3) − Φ(−2/3) ≈ 0.4950
        expect(blurredRingAlpha(ring, 0)).toBeCloseTo(0.6 * 0.495, 3);
    });

    it('should fall away evenly on both sides and vanish past three sigmas', () => {
        expect(blurredRingAlpha(ring, 1.5)).toBeCloseTo(blurredRingAlpha(ring, -1.5), 6);
        expect(blurredRingAlpha(ring, 1.5)).toBeLessThan(blurredRingAlpha(ring, 0));
        expect(blurredRingAlpha(ring, 1 + 4.5)).toBeLessThan(0.002);
    });

    it('should approach the plain band when the blur is tiny', () => {
        const sharp = { ...ring, blur: 0.01 };
        expect(blurredRingAlpha(sharp, 0)).toBeCloseTo(0.6, 4);
        expect(blurredRingAlpha(sharp, 1.5)).toBeCloseTo(0, 4);
    });

    it('should reach half the width plus three sigmas past the centre line', () => {
        expect(blurredRingReach(ring)).toBeCloseTo(100 + 1 + 4.5, 6);
    });

    it('should give an odd number of rising offsets from the inner tail to the outer one', () => {
        const stops = blurredRingStops(ring);
        const offsets = stops.map(([offset]) => offset);
        expect(stops.length % 2).toBe(1);
        expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
        expect(offsets.at(0)).toBeCloseTo((100 - 5.5) / 105.5, 3);
        expect(offsets.at(-1)).toBe(1);
        const middle = stops[(stops.length - 1) / 2];
        expect(middle?.[0]).toBeCloseTo(100 / 105.5, 3);
        expect(middle?.[1]).toBeCloseTo(0.297, 3);
        expect(stops.at(0)?.[1]).toBeLessThan(0.002);
    });
});
