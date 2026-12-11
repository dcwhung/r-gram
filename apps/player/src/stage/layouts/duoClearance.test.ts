import { DESIGN_WIDTH } from '../fitStage';
import {
    buttonCdGap,
    buttonKnobGap,
    buttonPlatterGap,
    heartHitPoint,
    heldColumnBottom,
    hitAreas,
    hitSizeUnits,
    knobMargins,
    knobPlatterGap,
    minHitGap,
    miniHitBox,
    positionsFor,
    screwGap,
} from '../geometry';
import { DUO_PANE, DUO_PANE_HEIGHT } from './duoPane';
import { PANE_SCALE, SPLIT, SPLIT_CONTROLS, SPLIT_DECK } from './duoSplit';
import type { StageLayout } from './types';

/** CR-003 決定 2：任何專輯數都要過，測試掃 1 至 30 張（同 clearance.test.ts） */
const MAX_ALBUMS = 30;
const ALBUM_COUNTS = Array.from({ length: MAX_ALBUMS }, (_, index) => index + 1);
const MARGIN_TOLERANCE = 2;

/** 細唱片機（碟）同手上嗰隻碟之間嘅最近距離 */
const discGap = ({ disc, miniTurntable: mini }: StageLayout) =>
    Math.hypot(disc.x - mini.x, disc.y - mini.y) - disc.r - mini.r;

/*
 * Duo 嘅淨空（Functional Spec CR-002；設計稿 _mockups_/iphone-duo 嘅 checks() 同「版面檢查」表，第 2706–2720、3305 行）：
 * 闔上・直全部規則都要過；打開・橫左屏（控件）唔驗轉盤同碟邊（設計稿 noPlatter：左屏冇轉盤）；
 * 打開・橫右屏（唱機）冇控件，只驗唱機、細唱片機同摺位
 */
const controlChecks = (name: string, layout: StageLayout) =>
    describe(`${name} controls`, () => {
        const { clearance } = layout;

        it('should keep the small buttons clear of the knob scale', () => {
            expect(buttonKnobGap(layout)).toBeGreaterThanOrEqual(clearance.controlGap);
        });

        it.each(
            ALBUM_COUNTS.flatMap((albums) =>
                [true, false].map((heart) => [albums, heart] as const),
            ),
        )(
            'should keep the zone around the bottom-left screw free with %i albums (♥ %s)',
            (albums, heart) => {
                expect(screwGap(layout, positionsFor(albums, heart))).toBeGreaterThanOrEqual(
                    clearance.screwZone,
                );
            },
        );

        it('should space the small buttons at least one touch target apart', () => {
            const ys = layout.buttons.items.map((item) => item.y);
            ys.slice(1).forEach((y, index) => {
                expect(y - (ys[index] ?? 0)).toBeGreaterThanOrEqual(hitSizeUnits(layout));
            });
        });

        it('should keep the touch targets apart and on the pane', () => {
            expect(minHitGap(layout)).toBeGreaterThanOrEqual(0);
            hitAreas(layout).forEach(({ x, y, half }) => {
                expect(x - half).toBeGreaterThanOrEqual(0);
                expect(x + half).toBeLessThanOrEqual(DESIGN_WIDTH);
                expect(y - half).toBeGreaterThanOrEqual(0);
                expect(y + half).toBeLessThanOrEqual(DUO_PANE_HEIGHT);
            });
        });

        it('should end the track column above the letter dial and the small buttons', () => {
            const { knob, dial, buttons } = layout;
            const topButton = Math.min(...buttons.items.map((item) => item.y));
            expect(heldColumnBottom(layout, true)).toBeLessThanOrEqual(knob.y - dial.outer);
            expect(heldColumnBottom(layout, false)).toBeLessThanOrEqual(
                topButton - hitSizeUnits(layout) / 2,
            );
            expect(heldColumnBottom(layout, false)).toBeLessThanOrEqual(
                heartHitPoint(layout).y - hitSizeUnits(layout) / 2,
            );
            expect(layout.heldTracks.top).toBeGreaterThan(layout.info.year.y);
        });
    });

controlChecks('closed pane', DUO_PANE);
controlChecks('split left pane', SPLIT_CONTROLS);

describe('closed pane machine', () => {
    const { clearance } = DUO_PANE;

    it('should keep the small buttons clear of the disc and the platter', () => {
        expect(buttonCdGap(DUO_PANE)).toBeGreaterThanOrEqual(clearance.cd);
        expect(buttonPlatterGap(DUO_PANE)).toBeGreaterThanOrEqual(clearance.platter);
        expect(knobPlatterGap(DUO_PANE)).toBeGreaterThanOrEqual(clearance.platter);
    });

    it('should centre the knob between the pane edge and the platter', () => {
        const [left, right] = knobMargins(DUO_PANE);
        expect(Math.abs(left - right)).toBeLessThanOrEqual(MARGIN_TOLERANCE);
    });

    // 設計稿 MINI 註：細唱片機底 382 離手上嗰隻碟頂 399 有 17 ≥ CD_CLEARANCE；頂 202 喺碟名底線（192）下面
    it('should keep the mini turntable above the held disc and below the album title', () => {
        const box = miniHitBox(DUO_PANE);
        const mini = DUO_PANE.miniTurntable;
        expect(discGap(DUO_PANE)).toBeGreaterThanOrEqual(clearance.cd);
        expect(DUO_PANE.disc.y - DUO_PANE.disc.r - (mini.y + mini.r)).toBeGreaterThanOrEqual(
            clearance.cd,
        );
        expect(box.top).toBeGreaterThan(DUO_PANE.info.title.latin.y);
        expect(box.top).toBeGreaterThan(DUO_PANE.info.version.y);
    });
});

describe('split left pane', () => {
    // 設計稿 SPLIT_CONTROLS 註：KNOB_X 300「同闔上・直一樣」（闔上・直按公式係 301）
    it('should keep the knob within two units of the closed pane', () => {
        expect(Math.abs(SPLIT_CONTROLS.knob.x - DUO_PANE.knob.x)).toBeLessThanOrEqual(
            MARGIN_TOLERANCE,
        );
    });

    // 播緊時歌單欄喺歌名、「第 nn 首」行下面（topSong）
    it('should start the playing track grid below the track line', () => {
        const grid = SPLIT_CONTROLS.heldTracks.grid;
        expect(grid?.topSong).toBeGreaterThan(SPLIT_CONTROLS.info.track.y);
        expect(grid?.topSong).toBeGreaterThan(SPLIT_CONTROLS.heldTracks.top);
    });
});

describe('split right pane', () => {
    const { disc, platter, arm } = SPLIT_DECK;

    it('should keep the platter inside the pane height', () => {
        expect(disc.y - platter.r).toBeGreaterThanOrEqual(0);
        expect(disc.y + platter.r).toBeLessThanOrEqual(DUO_PANE_HEIGHT);
    });

    // 設計稿 SPLIT_DECK 註：底座右邊 1013（黃線）
    it('should keep the tonearm base on the pane', () => {
        expect(arm.x + arm.base).toBeLessThanOrEqual(DESIGN_WIDTH);
        expect(arm.y - arm.base).toBeGreaterThanOrEqual(0);
    });

    // 設計稿 SPLIT_DECK 註：轉盤伸過摺位入左屏，但喺左屏歌單欄右邊（820）之外
    it('should reach over the hinge but stay right of the left pane track grid', () => {
        const platterLeft = SPLIT.right.x + (disc.x - platter.r) * PANE_SCALE;
        const gridRight = SPLIT.left.x + SPLIT_CONTROLS.heldTracks.right * PANE_SCALE;
        expect(platterLeft).toBeLessThan(SPLIT.hinge.x);
        expect(platterLeft).toBeGreaterThan(gridRight);
    });

    it('should give the mini turntable a 44pt touch target on the pane, clear of the held disc', () => {
        const box = miniHitBox(SPLIT_DECK);
        expect(box.right - box.left).toBeGreaterThanOrEqual(hitSizeUnits(SPLIT_DECK));
        expect(box.bottom - box.top).toBeGreaterThanOrEqual(hitSizeUnits(SPLIT_DECK));
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(DESIGN_WIDTH);
        expect(discGap(SPLIT_DECK)).toBeGreaterThanOrEqual(SPLIT_DECK.clearance.cd);
    });
});
