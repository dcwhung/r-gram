import { act, render } from '@testing-library/react';
import type { TrackRow } from '../../app/heldTracksView';
import { fitPaneStage, type StageFit } from '../../stage/fitStage';
import { PHONE_LAYOUT, type StageLayout } from '../../stage/layouts';
import { SQUARE, SQUARE_DESIGN_HEIGHT } from '../../stage/layouts/square';
import { StageContext } from '../../stage/StageContext';
import { estimateTextWidth } from '../../utils/textMeasure';
import { createSkipMotion, type SkipDrag } from './skipMotion';
import { SkipPreview } from './SkipPreview';

/*
 * T-093d（CR-031 D228）：HomeView 上下撥嘅弧線預覽。設計稿 _mockups_/home-view/src/template.html
 * swipeArcPreview()（約第 2290–2318 行）：成個畫面（唱片壓碟留窿）壓暗 HV_SWIPE_WASH 0.62；行沿 HV_ARC 弧線（r 378），
 * 字級、行距同弧線歌單一樣（applyType()）。期望值由設計稿公式計（S-906）
 */
const MOCKUP = {
    size: 1080,
    disc: { x: 575, y: 640, r: 350 },
    arcR: 378,
    pitchPerSize: (556 * 9.2 * Math.PI) / 180 / 32,
    focus: 36,
    rest: 26,
    wash: 0.62,
    /** dimHoleRadius()：黑膠 = 壓碟（WEIGHT.radius 0.112 × 碟半徑）+ dimGap 2 */
    weightRadius: 0.112,
    dimGap: 2,
} as const;

const tenth = (value: number) => Math.round(value * 10) / 10;
/** applyType()：每行角度 = 沿弧行距（pitchPerSize × 其他行字級）換算做角度，取一個小數位 */
const STEP = tenth(((MOCKUP.pitchPerSize * MOCKUP.rest) / MOCKUP.arcR) * (180 / Math.PI));
const HOLE = MOCKUP.disc.r * MOCKUP.weightRadius + MOCKUP.dimGap;
/** 設計稿 polar()：第 k 行喺 180 − k × step */
const rowAt = (k: number) => {
    const rad = ((180 - k * STEP) * Math.PI) / 180;
    return {
        x: MOCKUP.disc.x + MOCKUP.arcR * Math.cos(rad),
        y: MOCKUP.disc.y + MOCKUP.arcR * Math.sin(rad),
    };
};

/** 佔位歌名，唔係真歌名 */
const ROWS: TrackRow[] = [1, 2, 3, 4, 5, 6].map((no) => ({
    id: `t${no}`,
    no,
    number: String(no).padStart(2, '0'),
    title: `佔位歌名${no}`,
    playable: true,
    note: null,
}));
const SKIP = { rows: ROWS, index: 2, accent: '#2b4c7e' };
const NEXT: SkipDrag = { step: 1, target: { kind: 'track', trackId: 't4' } };
/** HomeView 螢幕 544 × 544（設計稿 HV_SCREEN_PX） */
const SQUARE_FIT = fitPaneStage(544, 544, SQUARE_DESIGN_HEIGHT);

const renderPreview = (
    layout: StageLayout,
    fit: StageFit,
    skip: Parameters<typeof SkipPreview>[0]['skip'] = SKIP,
    drag: SkipDrag = NEXT,
) => {
    const motion = createSkipMotion();
    const view = render(
        <StageContext.Provider value={fit}>
            <svg>
                <SkipPreview
                    layout={layout}
                    skip={skip}
                    drag={drag}
                    motion={motion}
                    measure={estimateTextWidth}
                />
            </svg>
        </StageContext.Provider>,
    );
    const wash = () => view.container.querySelector('[data-skip="wash"]');
    const row = (j: number) => view.container.querySelector(`[data-skip-row="${j}"]`);
    return { ...view, motion, wash, row };
};

const numberOf = (element: Element | null | undefined, name: string) =>
    Number(element?.getAttribute(name));

describe('SkipPreview on HomeView (T-093d)', () => {
    // 設計稿 washPath：M0 0H W V H H0z + 唱片壓碟嘅窿；冇 translate（成個舞台嘅座標）
    it('should wash the whole stage with a hole for the record weight', () => {
        const { wash } = renderPreview(SQUARE, SQUARE_FIT);
        const d = wash()?.getAttribute('d') ?? '';
        expect(d.startsWith(`M0 0H${MOCKUP.size}V${MOCKUP.size}H0z`)).toBe(true);
        const left = tenth(MOCKUP.disc.x - HOLE);
        expect(d).toContain(`M${left} ${MOCKUP.disc.y}a${tenth(HOLE)} ${tenth(HOLE)} 0 1 0`);
        expect(wash()).not.toHaveAttribute('transform');
    });

    it('should darken the stage to 0.62 past the threshold', () => {
        const { wash, motion } = renderPreview(SQUARE, SQUARE_FIT);
        expect(numberOf(wash(), 'fill-opacity')).toBe(0);
        act(() => motion.set(1));
        expect(numberOf(wash(), 'fill-opacity')).toBeCloseTo(MOCKUP.wash, 10);
    });

    // 範圍入面唔係 1:1（例如 530 × 544）：壓暗跟暗層一樣蓋埋多出嚟嘅高度（貼底組座標，向上伸 extraUnits）
    it('should cover the extra height of a screen a little taller than square', () => {
        const fit = fitPaneStage(530, 544, SQUARE_DESIGN_HEIGHT);
        const { wash } = renderPreview(SQUARE, fit);
        const top = tenth(-fit.extraUnits);
        const bottom = tenth(-fit.extraUnits + fit.heightUnits);
        expect(wash()?.getAttribute('d')).toMatch(
            new RegExp(`^M0 ${top}H${MOCKUP.size}V${bottom}H0z`),
        );
    });

    // 過咗門檻：目標行（下一首）喺中心（180°、字級 36）；上一行喺 180 + step（字級 26）
    it('should lay the rows on the r 378 arc with the far type sizes', () => {
        const { row, motion } = renderPreview(SQUARE, SQUARE_FIT);
        act(() => motion.set(1));
        const target = row(1)?.querySelector('[data-skip="number"]');
        expect(numberOf(target, 'x')).toBeCloseTo(rowAt(0).x, 1);
        expect(numberOf(target, 'y')).toBeCloseTo(rowAt(0).y, 1);
        expect(numberOf(row(1)?.querySelector('[data-skip="title"]'), 'font-size')).toBe(
            MOCKUP.focus,
        );
        const above = row(0)?.querySelector('[data-skip="title"]');
        expect(numberOf(above, 'y')).toBeCloseTo(rowAt(-1).y, 1);
        expect(numberOf(above, 'font-size')).toBe(MOCKUP.rest);
    });

    // 設計稿「隨機播放嘅上一首／下一首」（swipeSeqIndex()）：上面 = 播過嘅（最近嗰首最近），下面 = 隨機隊列
    it('should follow the shuffle order above and below', () => {
        const sequence = { history: ['t5', 't2'], upcoming: ['t6', 't1'] };
        const drag: SkipDrag = { step: 1, target: { kind: 'track', trackId: 't6' } };
        const { row } = renderPreview(SQUARE, SQUARE_FIT, { ...SKIP, sequence }, drag);
        const number = (j: number) => row(j)?.querySelector('[data-skip="number"]')?.textContent;
        expect([number(-2), number(-1), number(0), number(1), number(2)]).toEqual([
            '05',
            '02',
            '03',
            '06',
            '01',
        ]);
    });
});

// 手機零改變：淨係壓暗碟面（設計稿第 24 版 SWIPE_ARC.wash 0.45；ringPath 以碟心做原點）
describe('SkipPreview on the phone (T-093d regression)', () => {
    it('should still wash the disc ring only', () => {
        const { disc } = PHONE_LAYOUT;
        const { wash } = renderPreview(PHONE_LAYOUT, fitPaneStage(393, 852, 1920));
        expect(wash()).toHaveAttribute('transform', `translate(${disc.x} ${disc.y})`);
        expect(wash()?.getAttribute('d')).toMatch(new RegExp(`^M-${disc.r} 0a`));
    });
});
