import { PHONE_LAYOUT } from '../../stage/layouts';
import { DISC_LOOK } from '../disc/discStyle';
import { dimHoleRadius, HUB_KIND, hubKindFor, hubRadius } from './hubKind';

/*
 * T-119（Functional Spec D124；設計稿第 21 版補一 hubCap()、hubRadius()、dimHoleRadius()）：
 * 黑膠 = 唱片壓碟（碟半徑 × 0.112），暗層個窿 = 壓碟 + dimGap；CD 開關 = 唱片夾同透明膠圈（第 20 版）
 */
describe('hubKindFor', () => {
    it('should put a record weight on the vinyl records', () => {
        expect(hubKindFor()).toBe(HUB_KIND.WEIGHT);
        expect(hubKindFor(DISC_LOOK.BY_CATEGORY)).toBe(HUB_KIND.WEIGHT);
    });

    it('should keep the version 20 clamp behind the CD switch', () => {
        expect(hubKindFor(DISC_LOOK.CD)).toBe(HUB_KIND.CLAMP);
    });
});

describe('hubRadius', () => {
    it.each([
        [HUB_KIND.WEIGHT, 700 * 0.112],
        [HUB_KIND.CLAMP, 700 * 0.118],
    ])('should size the %s from the disc radius', (kind, radius) => {
        expect(hubRadius(PHONE_LAYOUT, kind)).toBeCloseTo(radius, 6);
    });
});

describe('dimHoleRadius', () => {
    it('should open the veil just past the record weight so no ring shows round it', () => {
        expect(dimHoleRadius(PHONE_LAYOUT, HUB_KIND.WEIGHT)).toBeCloseTo(700 * 0.112 + 2, 6);
    });

    it('should open the veil over the clear ring of the CD', () => {
        expect(dimHoleRadius(PHONE_LAYOUT, HUB_KIND.CLAMP)).toBeCloseTo(700 * 0.16, 6);
    });
});
