import { type CatalogDocument, FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { act, fireEvent, render } from '@testing-library/react';
import { makeAlbum, makeDocument, sampleDocument } from '../catalog/testing/catalogFixtures';
import { MOTION } from '../config/motion';
import { withFavourites } from '../favourites/favouritesAlbum';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import type { SkipTarget } from '../playback/skipTarget';
import { fitPaneStage } from '../stage/fitStage';
import { SQUARE, SQUARE_DESIGN_HEIGHT } from '../stage/layouts/square';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { homeView } from './homeView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

/*
 * T-093d（CR-031 D227、D228）：HomeView 弧線歌單同上下撥預覽 = HomeScene layout={SQUARE}（未接入 App，T-093g 接）。
 * 設計稿 _mockups_/home-view/src/template.html：listLayer()、dimLayer()、loopWindow()、loopSeam()（約第 2052–2120 行）、
 * swipeArcPreview()（約第 2290 行）、applyType()（約第 2698 行）。期望值由設計稿常數同公式計（S-906），唔抄 app 結果
 */
const MOCKUP = {
    size: 1080,
    disc: { x: 575, y: 640, r: 350 },
    /** HV_ARC */
    arc: { r: 378, pitchPerSize: (556 * 9.2 * Math.PI) / 180 / 32, topY: 340 },
    /** HV_PHONE_LIST_VISIBLE；LIST.number；listLayer() 歌名 x = x + 歌號字級 × 1.25 + 18 */
    phoneVisible: 4.3,
    numberScale: 0.72,
    numberGapEm: 1.25,
    numberPad: 18,
    /** HV_TYPE「建議」：listFocus、listRest、meta */
    focus: 36,
    rest: 26,
    meta: 30,
    /** LIST_LOOP：點、隔、短線 */
    loop: { markW: 230, dot: 9, gap: 8 },
    /** dimLayer() 暗層 0.8；dimHoleRadius()：黑膠 = 碟半徑 × 0.112 + 2 */
    veil: 0.8,
    hole: 350 * 0.112 + 2,
    /** info()：原本嗰隻碟 x 74、y NOTE.y（SONG_FIT.y 318 + round(songMin 40 × 50 / 32)），再上移 HV_INFO_DY */
    originX: 74,
    noteY: 318 + Math.round((40 * 50) / 32),
    infoDy: -72,
    swipeWash: 0.62,
} as const;

const tenth = (value: number) => Math.round(value * 10) / 10;
/** applyType()：每行角度、上下最多見幾多行（唔疊左上資訊） */
const STEP = tenth(((MOCKUP.arc.pitchPerSize * MOCKUP.rest) / MOCKUP.arc.r) * (180 / Math.PI));
const ROWS = tenth(
    (Math.asin((MOCKUP.disc.y - MOCKUP.arc.topY) / MOCKUP.arc.r) * (180 / Math.PI)) / STEP,
);
const VISIBLE = Math.min(MOCKUP.phoneVisible, ROWS);
const SIDE = Math.floor(VISIBLE);
/** polar()：第 k 行喺 180 − k × step */
const rowAt = (k: number) => {
    const rad = ((180 - k * STEP) * Math.PI) / 180;
    return {
        x: MOCKUP.disc.x + MOCKUP.arc.r * Math.cos(rad),
        y: MOCKUP.disc.y + MOCKUP.arc.r * Math.sin(rad),
    };
};
const SQUARE_FIT = fitPaneStage(544, 544, SQUARE_DESIGN_HEIGHT);

const handlers = new Proxy({} as Record<string, ReturnType<typeof vi.fn>>, {
    get: (target, key: string) => (target[key] ??= vi.fn()),
});
const NEXT: SkipTarget = { kind: 'track', trackId: 'apollo-18-03' };
handlers.onPeekSkip?.mockImplementation(() => NEXT);

/** 12 首歌嘅碟（全部有音檔） */
const LONG = makeAlbum(
    'long',
    Array.from({ length: 12 }, (_, at) => `long/${at + 1}.m4a`),
);
const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

const renderSquare = (
    stage: Partial<StageState>,
    document: CatalogDocument = makeDocument([LONG, ...sampleDocument().albums]),
    playback: PlaybackState = IDLE_PLAYBACK,
) => {
    const view = homeView(document, { ...INITIAL_STAGE, scene: 'home', ...stage }, playback);
    const { container } = render(
        <StageContext.Provider value={SQUARE_FIT}>
            <HomeScene
                view={view}
                handlers={handlers as never}
                measure={estimateTextWidth}
                layout={SQUARE}
            />
        </StageContext.Provider>,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    const parts = (name: string) => [...container.querySelectorAll(`[data-part="${name}"]`)];
    return { container, part, parts };
};
const listOf = (albumId: string, selectedTrackId: string | null = null) =>
    renderSquare({ scene: 'list', viewAlbumId: albumId, selectedTrackId });
const numberOf = (element: Element | null | undefined, name: string) =>
    Number(element?.getAttribute(name));

describe('HomeView arc list (T-093d)', () => {
    beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));

    // 設計稿「歌單（㩒碟面）」：揀中嗰首喺碟心正左面（r 378），字級 36；上下一行 26，相隔 step
    it('should lay the focused row left of the disc centre on the r 378 arc', () => {
        const { parts } = listOf('long', 'long-06');
        const focused = parts('arc-row').find(
            (row) => row.getAttribute('aria-selected') === 'true',
        );
        const number = focused?.querySelector('[data-part="arc-number"]');
        const title = focused?.querySelector('[data-part="arc-title"]');
        const at = rowAt(0);
        expect(numberOf(number, 'x')).toBeCloseTo(at.x, 1);
        expect(numberOf(number, 'y')).toBeCloseTo(at.y, 1);
        const numberSize = MOCKUP.focus * MOCKUP.numberScale;
        expect(numberOf(number, 'font-size')).toBeCloseTo(numberSize, 1);
        expect(numberOf(title, 'font-size')).toBe(MOCKUP.focus);
        const titleX = at.x + numberSize * MOCKUP.numberGapEm + MOCKUP.numberPad;
        expect(numberOf(title, 'x')).toBeCloseTo(titleX, 1);
    });

    it('should step the other rows along the arc with the rest size', () => {
        const { parts } = listOf('long', 'long-06');
        const titles = parts('arc-title');
        const below = titles.find((title) => title.textContent === 'long 7');
        expect(numberOf(below, 'y')).toBeCloseTo(rowAt(1).y, 1);
        expect(numberOf(below, 'font-size')).toBe(MOCKUP.rest);
    });

    // applyType()：上下最多見 min(4.3, 由 topY 計) 行；loopWindow() 每邊 floor(visible) 行；最高嗰行喺 topY 下面
    it('should show the rows from topY down, without overlapping the top-left info', () => {
        const { parts } = listOf('long', 'long-06');
        const rows = parts('arc-row');
        expect(rows).toHaveLength(SIDE * 2 + 1);
        const ys = parts('arc-number').map((number) => numberOf(number, 'y'));
        expect(Math.min(...ys)).toBeCloseTo(rowAt(-SIDE).y, 1);
        expect(Math.min(...ys)).toBeGreaterThan(MOCKUP.arc.topY);
    });

    // 設計稿「弧線歌單頭尾相接」：最後一首之後一格接駁位（點 + 隔 8 + 230 短線），再落係第一首
    it('should put the seam after the last track, then the first track', () => {
        const { part, parts } = listOf('long', 'long-12');
        const seam = part('arc-seam');
        const at = rowAt(1);
        expect(numberOf(seam?.querySelector('circle'), 'cx')).toBeCloseTo(
            at.x + MOCKUP.loop.dot,
            1,
        );
        expect(numberOf(seam?.querySelector('circle'), 'cy')).toBeCloseTo(at.y, 1);
        const line = seam?.querySelector('path')?.getAttribute('d') ?? '';
        expect(line.endsWith(`h${MOCKUP.loop.markW}`)).toBe(true);
        const first = parts('arc-title').find((title) => title.textContent === 'long 1');
        expect(numberOf(first, 'y')).toBeCloseTo(rowAt(2).y, 1);
    });

    // dimLayer()：成個舞台 0.8 黑，中間留唱片壓碟個窿
    it('should darken the whole square stage around the record weight', () => {
        const { part } = listOf('long');
        const veil = part('arc-veil');
        const d = veil?.getAttribute('d') ?? '';
        expect(d.startsWith(`M0 0H${MOCKUP.size}V${MOCKUP.size}H0z`)).toBe(true);
        const hole = tenth(MOCKUP.hole);
        expect(d).toContain(`M${tenth(MOCKUP.disc.x - MOCKUP.hole)} ${MOCKUP.disc.y}a${hole}`);
        expect(numberOf(veil, 'opacity')).toBe(MOCKUP.veil);
    });

    // 設計稿「歌單（專輯未有歌）」「Favourites 歌單（未有收藏）」：中心位置（碟心 x − r）一行，字級 36
    it('should write the empty lines at the centre position', () => {
        const empty = makeAlbum('blank', []);
        const document = withFavourites(makeDocument([empty, ...sampleDocument().albums]), []);
        const album = renderSquare({ scene: 'list', viewAlbumId: 'blank' }, document);
        const line = album.part('arc-empty');
        expect(line).toHaveTextContent('尚未有歌曲');
        expect(numberOf(line, 'x')).toBeCloseTo(MOCKUP.disc.x - MOCKUP.arc.r, 1);
        expect(numberOf(line, 'y')).toBe(MOCKUP.disc.y);
        expect(numberOf(line, 'font-size')).toBe(MOCKUP.focus);
        const favourites = renderSquare(
            { scene: 'list', viewAlbumId: FAVOURITES_ALBUM_ID },
            document,
        );
        expect(favourites.part('arc-empty')).toHaveTextContent('尚未收藏歌曲');
    });

    // 設計稿「Favourites 歌單」：左上歌名下面係原本嗰隻碟（NOTE.y 上移 72、meta 字級 30）
    it('should name the original disc under the song in the Favourites list', () => {
        const document = withFavourites(sampleDocument(), [{ trackId: 'room-01', addedAt: 1 }]);
        const { part } = renderSquare(
            { scene: 'list', viewAlbumId: FAVOURITES_ALBUM_ID, selectedTrackId: 'room-01' },
            document,
        );
        const origin = part('song-origin');
        expect(origin).toHaveTextContent('ROOM');
        expect(numberOf(origin, 'x')).toBe(MOCKUP.originX);
        expect(numberOf(origin, 'y')).toBe(MOCKUP.noteY + MOCKUP.infoDy);
        expect(numberOf(origin, 'font-size')).toBe(MOCKUP.meta);
    });
});

describe('HomeView arc list motion (T-093d)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        Object.values(handlers).forEach((handler) => handler.mockClear());
    });
    afterEach(() => vi.useRealTimers());

    // D216：收返係打開嘅倒轉，listCloseMs 完先真正收
    it('should play the closing transition before closing', () => {
        const { part } = listOf('long');
        fireEvent.click(part('arc-veil') as Element);
        expect(part('arc-list')).toHaveClass('arc-list--out');
        expect(handlers.onCloseList).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        expect(handlers.onCloseList).toHaveBeenCalledTimes(1);
    });

    // D127：未揀歌有歌單欄：㩒碟面先收起歌單欄，收埋先開
    it('should fold the held column away before opening the list', () => {
        const { container, part } = renderSquare({ viewAlbumId: 'long' });
        fireEvent.click(part('disc-face') as Element);
        expect(container.querySelector('.held-collapse')).not.toBeNull();
        expect(handlers.onOpenList).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.columnCollapseMs));
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
    });
});

/*
 * D228：上下撥預覽壓暗成個舞台（設計稿 scene() 嘅 prevNext 喺三粒細掣、左上資訊上面）：預覽畫喺貼頂組後面，
 * 座標同碟一樣（貼底組）
 */
describe('HomeView swipe preview (T-093d)', () => {
    it('should draw the preview over the top-left info and the buttons', () => {
        const { container, part } = renderSquare(
            { viewAlbumId: 'apollo-18' },
            sampleDocument(),
            PLAYING,
        );
        const face = part('disc-face') as Element;
        fireEvent.pointerDown(face, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(face, { pointerId: 1, clientY: 940 });
        const preview = part('skip-preview');
        expect(preview).not.toBeNull();
        const top = container.querySelector('[data-anchor="top"]') as Element;
        expect(top.compareDocumentPosition(preview as Element)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(top.contains(preview)).toBe(false);
        const wash = preview?.querySelector('[data-skip="wash"]');
        expect(wash?.getAttribute('d')?.startsWith(`M0 0H${MOCKUP.size}V${MOCKUP.size}H0z`)).toBe(
            true,
        );
        expect(numberOf(wash, 'fill-opacity')).toBeGreaterThan(0);
        expect(numberOf(wash, 'fill-opacity')).toBeLessThanOrEqual(MOCKUP.swipeWash);
    });
});
