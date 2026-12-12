import type { TrackCredits } from '@r-gram/catalog';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth } from '../../utils/textMeasure';
import { DUO_LID } from '../../stage/layouts/duoLid';
import { SQUARE } from '../../stage/layouts/square';
import { creditRight, creditRows } from './creditRows';

const measure = (text: string, size: number) =>
    estimateTextWidth(text, { family: 'cjk', size, weight: 400, spacing: 0 });

const credits = (overrides: Partial<TrackCredits> = {}): TrackCredits => ({
    composer: 'RubberBand / 雷柏熹',
    lyricist: 'Tim Lui',
    arranger: 'RubberBand / 雷柏熹',
    producer: 'RubberBand / 雷柏熹',
    ...overrides,
});

const { credits: column, clearance } = { ...PHONE_LAYOUT.booklet, ...PHONE_LAYOUT };
const VALUE_X = column.x + column.valueDx;

describe('creditRows', () => {
    // 設計稿第 18 版 booklet()：曲、詞、編、監四行，第一行基線 446，行距 48，名用原文、字 26
    it('should list the four credits of the mockup in order', () => {
        const rows = creditRows(credits(), PHONE_LAYOUT, measure);
        expect(rows.map(({ field, y, size }) => [field, y, size])).toEqual([
            ['composer', 446, 26],
            ['lyricist', 494, 26],
            ['arranger', 542, 26],
            ['producer', 590, 26],
        ]);
        expect(rows[1]?.text).toBe('Tim Lui');
        rows.forEach(({ x }) => expect(x).toBe(column.x));
    });

    // D203（B-129）：Favourites 單曲有簡介：成組向下移一行（行距），其他照舊
    it('should start one pitch lower when lowered', () => {
        const rows = creditRows(credits(), PHONE_LAYOUT, measure, true);
        expect(rows.map(({ y }) => y)).toEqual([494, 542, 590, 638]);
        expect(rows.at(-1)?.size).toBe(26);
    });

    // Functional Spec CR-002「歌書」：冇資料嘅項目唔顯示（下面嘅行補位，唔留空行）
    it('should skip the missing credits and close the gaps', () => {
        const rows = creditRows(credits({ lyricist: null, arranger: null }), PHONE_LAYOUT, measure);
        expect(rows.map(({ field, y }) => [field, y])).toEqual([
            ['composer', 446],
            ['producer', 494],
        ]);
    });

    it('should have no rows when the track has no credits', () => {
        expect(creditRows(null, PHONE_LAYOUT, measure)).toEqual([]);
    });

    // 唔可以伸入轉盤嘅範圍（離轉盤邊 ≥ 40）：名太長先縮字，最細都放唔落先「…」
    it('should shrink a long name before cutting it, and keep it clear of the platter', () => {
        const long = '雷柏熹 / 李權哲 / 譚順誠 / 陳健朗 / 黎僑誠';
        const longer = `${long} / ${long} / ${long}`;
        const rows = creditRows(
            credits({ arranger: long, producer: longer }),
            PHONE_LAYOUT,
            measure,
        );
        const [composer, , arranger, producer] = rows;
        expect(composer?.size).toBe(column.value);
        expect(arranger?.size).toBeLessThan(column.value);
        expect(arranger?.text).toBe(long);
        expect(producer?.size).toBe(column.minSize);
        expect(producer?.text.endsWith('…')).toBe(true);
        rows.forEach(({ text, size, y }) => {
            const right = VALUE_X + measure(text, size);
            const { disc, platter } = PHONE_LAYOUT;
            expect(Math.hypot(right - disc.x, y - disc.y)).toBeGreaterThanOrEqual(
                platter.r + clearance.platter,
            );
        });
    });
});

describe('creditRight', () => {
    // 轉盤頂再出 40（1196 − 716 − 40 = 440）上面嘅高度冇轉盤：停喺同碟名一樣嘅右邊
    it('should stop at the title margin above the platter', () => {
        const { disc, platter } = PHONE_LAYOUT;
        const above = disc.y - platter.r - clearance.platter - 1;
        expect(creditRight(PHONE_LAYOUT, above)).toBe(column.maxRight);
    });

    it('should stop 40 short of the platter edge lower down', () => {
        const y = column.y + 3 * column.pitch;
        const { disc, platter } = PHONE_LAYOUT;
        const right = creditRight(PHONE_LAYOUT, y);
        expect(Math.hypot(right - disc.x, y - disc.y)).toBeCloseTo(
            platter.r + clearance.platter,
            0,
        );
    });
});

/*
 * T-167e（交接 S-923）：打開・直機蓋嘅虛擬碟心喺曲詞編監左邊遠處（−870），轉盤唔會擋住佢向右伸：
 * 淨用 maxRight（否則 y 296–404 會係負數）
 */
describe('creditRight in the lid', () => {
    it.each([296, 332, 368, 404])('should stop at maxRight at y %s', (y) => {
        expect(creditRight(DUO_LID, y)).toBe(DUO_LID.booklet.credits.maxRight);
    });
});

/*
 * T-093e（CR-031 D227、D231；設計稿 _mockups_/home-view/src/template.html 第 424 行 HV_CREDITS、第 1863 行
 * creditsOrigin()）：HomeView 曲詞編監一欄靠右下：最長嗰行右邊 = W − pad、最後一行基線 = H − pad，由最後一行向上排；
 * 標籤 x = 右邊 − 名離標籤 − 最長嗰個名。期望值由設計稿公式計（S-906）
 */
describe('creditRows at the bottom right (HomeView)', () => {
    const MOCKUP = { size: 1080, pad: 70, label: 21, value: 24, credit: 48 / 26, gap: 44 / 24 };
    const RIGHT = MOCKUP.size - MOCKUP.pad;
    const LAST = MOCKUP.size - MOCKUP.pad;
    const PITCH = Math.round(MOCKUP.value * MOCKUP.credit);
    const GAP = Math.round(MOCKUP.label * MOCKUP.gap);
    const square = SQUARE.booklet.credits;
    const widest = (texts: string[], size: number) =>
        Math.max(...texts.map((text) => measure(text, size)));

    it('should stack the four credits of the mockup upwards from the last baseline', () => {
        const rows = creditRows(credits(), SQUARE, measure);
        expect(rows.map(({ field, y, size }) => [field, y, size])).toEqual([
            ['composer', LAST - 3 * PITCH, MOCKUP.value],
            ['lyricist', LAST - 2 * PITCH, MOCKUP.value],
            ['arranger', LAST - PITCH, MOCKUP.value],
            ['producer', LAST, MOCKUP.value],
        ]);
    });

    it('should right-align the column to the longest name', () => {
        const rows = creditRows(credits(), SQUARE, measure);
        const longest = widest(
            rows.map(({ text }) => text),
            MOCKUP.value,
        );
        rows.forEach(({ x }) => expect(x).toBeCloseTo(RIGHT - GAP - longest, 6));
        expect(square.valueDx).toBe(GAP);
    });

    // 冇資料嘅項目唔顯示：最後一行照舊喺 H − pad，上面嘅行向下補位
    it('should keep the last line on the bottom margin when credits are missing', () => {
        const rows = creditRows(credits({ lyricist: null, arranger: null }), SQUARE, measure);
        expect(rows.map(({ field, y }) => [field, y])).toEqual([
            ['composer', LAST - PITCH],
            ['producer', LAST],
        ]);
        expect(rows[0]?.x).toBeCloseTo(RIGHT - GAP - measure('RubberBand / 雷柏熹', 24), 6);
    });

    // CR-031 D231：右下嘅曲詞編監唔使因為左上四行（D203）向下移
    it('should not lower the bottom-right credits', () => {
        expect(creditRows(credits(), SQUARE, measure, true)).toEqual(
            creditRows(credits(), SQUARE, measure),
        );
    });

    // 名太長（設計稿冇畫）：同手機一樣先縮字、再截短；成欄唔越過左邊界 minLeft
    it('should shrink and cut a long name so the column stays right of its left limit', () => {
        const long = '雷柏熹 / 李權哲 / 譚順誠 / 陳健朗 / 黎僑誠';
        const rows = creditRows(credits({ producer: `${long} / ${long}` }), SQUARE, measure);
        const producer = rows.at(-1);
        expect(producer?.size).toBe(square.minSize);
        expect(producer?.text.endsWith('…')).toBe(true);
        const minLeft = square.bottomRight?.minLeft ?? Number.NaN;
        rows.forEach(({ x, text, size }) => {
            expect(x).toBeGreaterThanOrEqual(minLeft);
            expect(x + GAP + measure(text, size)).toBeLessThanOrEqual(RIGHT);
        });
    });

    // S-923：右下錨點嘅名右邊就係欄嘅右邊，唔係轉盤邊（碟喺曲詞編監左上，唔好當左上嗰套計）
    it.each([LAST - 3 * PITCH, LAST])('should stop the names at the right margin at y %s', (y) => {
        expect(creditRight(SQUARE, y)).toBe(RIGHT);
    });
});
