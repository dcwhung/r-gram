import { polar } from '../stage/geometry';
import { PHONE_LAYOUT } from '../stage/layouts';
import { DUO_LID } from '../stage/layouts/duoLid';
import { SPLIT_BOOK } from '../stage/layouts/duoSplit';
import { pausedCentre } from './pausedColumn';
import { rollTextWidth } from './rollLayout';
import { arcFocusPoint, dropLyrics, rollRowPoint, rollSpread } from './rollPose';

const lid = DUO_LID;
const phone = PHONE_LAYOUT;

/*
 * T-167e（交接 S-923）：打開・直機蓋歌書（設計稿 LID_PANEL：ARC_BASE 0、ARC_DIR 1）：虛擬碟心喺機蓋左邊遠處，
 * 中心行喺碟心正右面（130, 510），向下一行角度加 stepDeg；手機（180、−1）唔變
 */
describe('arcFocusPoint', () => {
    it('should sit right of the far-left virtual disc in the lid', () => {
        expect(arcFocusPoint(lid)).toEqual({ x: 130, y: 510 });
    });

    it('should stay left of the disc on the phone and in the open-landscape booklet', () => {
        expect(arcFocusPoint(phone)).toEqual({ x: phone.disc.x - phone.arc.r, y: phone.disc.y });
        expect(arcFocusPoint(SPLIT_BOOK)).toEqual({
            x: SPLIT_BOOK.disc.x - SPLIT_BOOK.arc.r,
            y: SPLIT_BOOK.disc.y,
        });
    });
});

describe('rollRowPoint in the lid', () => {
    it('should put the centre row at the arc focus (disc-relative)', () => {
        const point = rollRowPoint(0, lid);
        expect(point.x).toBeCloseTo(lid.arc.r, 6);
        expect(point.y).toBeCloseTo(0, 6);
    });

    // 設計稿 arcDeg(k) = ARC_BASE + ARC_DIR × k × step
    it.each([-3, -1, 1, 3])('should follow the mockup arc %s rows away', (k) => {
        const expected = polar({ x: 0, y: 0 }, lid.arc.r, k * lid.arc.stepDeg);
        const point = rollRowPoint(k, lid);
        expect(point.x).toBeCloseTo(expected.x, 6);
        expect(point.y).toBeCloseTo(expected.y, 6);
        expect(point.hidden).toBe(false);
    });

    it('should put later rows below the centre row and hide them past three rows', () => {
        expect(rollRowPoint(1, lid).y).toBeGreaterThan(0);
        expect(rollRowPoint(-1, lid).y).toBeLessThan(0);
        expect(rollRowPoint(4, lid).hidden).toBe(true);
        expect(rollRowPoint(-4, lid).hidden).toBe(true);
    });
});

// 打開時每列由中心沿弧線轉出嚟（設計稿 arcSpread(k) = −ARC_DIR × k × step）
describe('rollSpread', () => {
    it('should turn the other way in the lid', () => {
        expect(rollSpread(2, lid)).toBeCloseTo(-2 * lid.arc.stepDeg, 10);
    });

    it('should keep the phone spread', () => {
        expect(rollSpread(2, phone)).toBe(2 * phone.arc.stepDeg);
    });
});

/*
 * S-923 第 −3 行長歌詞撞曲詞編監（x ≥ 620）：機蓋左欄（歌名 SONG_FIT.right 590）係歌詞嘅右邊界，
 * 有時間標記嘅句由弧線（130）起，斷行闊 590 − 130
 */
describe('rollTextWidth in the lid', () => {
    it('should wrap at the left column edge, left of the credits', () => {
        expect(rollTextWidth(lid)).toBe(lid.info.song.maxRight - 130);
        expect(130 + rollTextWidth(lid)).toBeLessThan(lid.booklet.credits.x);
    });
});

describe('pausedCentre in the lid', () => {
    it('should line the paused column up with the arc centre row', () => {
        expect(pausedCentre(lid, 0)).toBe(510);
    });
});

// D203（B-161 A）：歌詞成組落 lyricDrop（≈ 40.1）
describe('dropLyrics', () => {
    it('should move the lyrics disc down by the drop', () => {
        const dropped = dropLyrics(lid, lid.lyricDrop);
        expect(dropped.disc).toEqual({ ...lid.disc, y: lid.disc.y + lid.lyricDrop });
        expect(arcFocusPoint(dropped).y).toBeCloseTo(510 + lid.lyricDrop, 6);
    });

    it('should hand back the same layout when nothing drops', () => {
        expect(dropLyrics(lid, 0)).toBe(lid);
    });
});
