import { RELEASE_CATEGORIES, type ReleaseCategory } from '@r-gram/catalog';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { brandFaceFor, DISC_FACE, type DiscIdentity, discLookOf, discFaceOf } from './discFace';
import { DISC_STYLE, type DiscStyle, discStyleFor } from './discStyle';
import { LABEL_INK } from './labelInk';

const identity = (over: Partial<DiscIdentity> = {}): DiscIdentity => ({
    category: 'album',
    title: 'KOMOREBI',
    hasCover: true,
    ...over,
});

const OTHERS = RELEASE_CATEGORIES.filter((c) => c !== 'album' && c !== 'single');
const BOTH: readonly ReleaseCategory[] = ['album', ...OTHERS];

/* T-158（Functional Spec D196–D199、D202）：揀碟面 */
describe('discFaceOf', () => {
    // D202：載入中 = 有封面（照舊先見專輯色）
    it('should keep the cover face while a cover is there and has not failed', () => {
        expect(discFaceOf(identity(), false)).toBe(DISC_FACE.COVER);
    });

    it.each([
        [false, false],
        [true, true],
        [false, true],
    ])('should give a single the blank label (has cover %s, failed %s)', (hasCover, failed) => {
        expect(discFaceOf(identity({ category: 'single', hasCover }), failed)).toBe(
            DISC_FACE.SINGLE_BLANK,
        );
    });

    it.each(BOTH)('should mark a %s without a cover as coverless', (category) => {
        expect(discFaceOf(identity({ category, hasCover: false }), false)).toBe(
            DISC_FACE.COVERLESS,
        );
    });

    it.each(BOTH)('should mark a %s whose cover failed as failed', (category) => {
        expect(discFaceOf(identity({ category }), true)).toBe(DISC_FACE.FAILED);
    });
});

describe('discLookOf', () => {
    // D196：單曲平時係圖案黑膠，冇封面或者失敗改用黑膠 + 圓標
    it('should press a blank single as a vinyl record with a label', () => {
        const look = discLookOf(
            identity({ category: 'single', hasCover: false }),
            discStyleFor('single'),
            false,
        );
        expect(look).toEqual({ face: DISC_FACE.SINGLE_BLANK, style: DISC_STYLE.VINYL_LABEL });
    });

    it('should keep the category style for other faces', () => {
        expect(discLookOf(identity({ category: 'ep' }), DISC_STYLE.PICTURE_DISC, true)).toEqual({
            face: DISC_FACE.FAILED,
            style: DISC_STYLE.PICTURE_DISC,
        });
    });

    // D202：CD 開關同 Favourites 碟唔變
    it('should leave the CD look and the Favourites disc alone', () => {
        const single = identity({ category: 'single', hasCover: false });
        expect(discLookOf(single, DISC_STYLE.CD, true)).toEqual({
            face: DISC_FACE.COVER,
            style: DISC_STYLE.CD,
        });
        expect(discLookOf(null, DISC_STYLE.VINYL_LABEL, true).face).toBe(DISC_FACE.COVER);
    });
});

describe('brandFaceFor', () => {
    const faceOf = (who: DiscIdentity, style: DiscStyle, failed: boolean, accent = '#2f8f57') =>
        brandFaceFor({
            look: discLookOf(who, style, failed),
            identity: who,
            accent,
            brand: PHONE_LAYOUT.brandLabel,
            discStyles: PHONE_LAYOUT.discStyles,
        });

    it('should draw nothing extra for a cover', () => {
        expect(faceOf(identity(), DISC_STYLE.VINYL_LABEL, false)).toBeNull();
    });

    // D196：米白圓標、黑 logo、黑字「Single」
    it('should print Single in black on an ivory label for a blank single', () => {
        expect(
            faceOf(
                identity({ category: 'single', hasCover: false }),
                DISC_STYLE.PICTURE_DISC,
                false,
            ),
        ).toEqual({
            disc: null,
            labelScale: 1,
            label: { fill: '#f4f1ea', ink: LABEL_INK.BLACK, word: 'Single' },
        });
    });

    // D197
    it('should print the title in black on an ivory label for a coverless studio album', () => {
        expect(faceOf(identity({ hasCover: false }), DISC_STYLE.VINYL_LABEL, false)).toEqual({
            disc: null,
            labelScale: 1,
            label: { fill: '#f4f1ea', ink: LABEL_INK.BLACK, word: 'KOMOREBI' },
        });
    });

    // D198：米白碟 + 黑色圓標（碟半徑 1/3）+ 白字
    it('should press a coverless other release on ivory with a black label and white ink', () => {
        const ep = identity({ category: 'ep', title: '¿Frank?', hasCover: false });
        expect(faceOf(ep, DISC_STYLE.PICTURE_DISC, false)).toEqual({
            disc: '#f4f1ea',
            labelScale: 1 / 3,
            label: { fill: '#141414', ink: LABEL_INK.WHITE, word: '¿Frank?' },
        });
    });

    // D199：錄音室專輯 = 專輯色圓標 + 對比較高嘅黑或白
    it('should use the album colour label with the higher-contrast ink when an album cover fails', () => {
        expect(faceOf(identity(), DISC_STYLE.VINYL_LABEL, true, '#1f3a8a')?.label).toEqual({
            fill: '#1f3a8a',
            ink: LABEL_INK.WHITE,
            word: 'KOMOREBI',
        });
        expect(faceOf(identity(), DISC_STYLE.VINYL_LABEL, true, '#e9bb3c')?.label.ink).toBe(
            LABEL_INK.BLACK,
        );
    });

    // D199：其他類別 = 專輯色碟 + 黑色圓標 + 白
    it('should press a failed other release in the album colour with a black label', () => {
        const best = identity({ category: 'best', title: 'We Are RubberBand' });
        expect(faceOf(best, DISC_STYLE.PICTURE_DISC, true, '#c98a5e')).toEqual({
            disc: '#c98a5e',
            labelScale: 1 / 3,
            label: { fill: '#141414', ink: LABEL_INK.WHITE, word: 'We Are RubberBand' },
        });
    });
});
