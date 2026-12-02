import { RELEASE_CATEGORIES } from '@r-gram/catalog';
import {
    DISC_LOOK,
    DISC_STYLE,
    type DiscKind,
    discStyleFor,
    FAVOURITES_DISC,
    isVinyl,
} from './discStyle';

/*
 * T-119（Functional Spec D123；設計稿第 21 版補一 DISC_RULE）：錄音室專輯 = 黑膠 + 圓標；其他類別 = 圖案黑膠；
 * Favourites 碟 = 紅色圓標黑膠；CD（第 20 版）只由開關揀
 */
describe('discStyleFor', () => {
    it('should press a studio album as a vinyl record with its cover as the centre label', () => {
        expect(discStyleFor('album')).toBe(DISC_STYLE.VINYL_LABEL);
    });

    it.each(['ep', 'best', 'live', 'ost', 'single'] as const)(
        'should press a %s release as a picture disc',
        (category) => {
            expect(discStyleFor(category)).toBe(DISC_STYLE.PICTURE_DISC);
        },
    );

    it('should press the Favourites disc as a vinyl record with a label', () => {
        expect(discStyleFor(FAVOURITES_DISC)).toBe(DISC_STYLE.VINYL_LABEL);
    });

    it('should press every disc as the version 20 CD when the CD switch is on', () => {
        const kinds: readonly DiscKind[] = [...RELEASE_CATEGORIES, FAVOURITES_DISC];
        kinds.forEach((kind) => {
            expect(discStyleFor(kind, DISC_LOOK.CD)).toBe(DISC_STYLE.CD);
        });
    });

    it('should follow the category rule by default', () => {
        expect(discStyleFor('album', DISC_LOOK.BY_CATEGORY)).toBe(discStyleFor('album'));
    });
});

describe('isVinyl', () => {
    it.each([
        [DISC_STYLE.VINYL_LABEL, true],
        [DISC_STYLE.PICTURE_DISC, true],
        [DISC_STYLE.CD, false],
    ])('should tell whether %s is a vinyl record (%s)', (style, vinyl) => {
        expect(isVinyl(style)).toBe(vinyl);
    });
});
