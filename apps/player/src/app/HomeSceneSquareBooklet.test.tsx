import { type CatalogDocument, FAVOURITES_ALBUM_ID, type LyricsJson } from '@r-gram/catalog';
import { act, fireEvent, render } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { MOTION } from '../config/motion';
import { withFavourites } from '../favourites/favouritesAlbum';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitPaneStage } from '../stage/fitStage';
import { SQUARE, SQUARE_DESIGN_HEIGHT } from '../stage/layouts/square';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { homeView } from './homeView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

/*
 * T-093e（CR-031 D227、D231）：HomeView 歌書 = HomeScene layout={SQUARE}（未接入 App，T-093g 接）。
 * 設計稿 _mockups_/home-view/src/template.html：HV_CREDITS、HV_PLAIN、HV_PLAIN_HUB_GAP（第 424–427 行）、
 * creditsOrigin()、booklet()（約第 1863 行）、applyType()（約第 2698 行）。期望值由設計稿常數同公式計（S-906）
 */
const MOCKUP = {
    size: 1080,
    disc: { x: 575, y: 640, r: 350 },
    /** HUB.clear：暗層個窿、直身一欄右邊 */
    hubClear: 0.16,
    plainHubGap: 12,
    plain: { x: 185, top: 330, bottom: 1040 },
    arcR: 378,
    /** HV_CREDITS；HV_TYPE「建議」creditLabel、creditValue；HV_TYPE_PITCH.credit */
    credits: { pad: 70, labelGapPerSize: 44 / 24, label: 21, value: 24, pitchPerSize: 48 / 26 },
    /** 第 598 行 SONG.credits */
    names: ['RubberBand / 雷柏熹', 'Tim Lui', 'RubberBand / 雷柏熹', 'RubberBand / 雷柏熹'],
    /** MOTION.chromeFadeMs：暫停 ↔ 再播交叉淡入淡出 */
    chromeFadeMs: 320,
} as const;
const PITCH = Math.round(MOCKUP.credits.value * MOCKUP.credits.pitchPerSize);
const LABEL_GAP = Math.round(MOCKUP.credits.label * MOCKUP.credits.labelGapPerSize);
const EDGE = MOCKUP.size - MOCKUP.credits.pad;
const SQUARE_FIT = fitPaneStage(544, 544, SQUARE_DESIGN_HEIGHT);

/** 有時間標記嘅佔位歌詞（唔係真歌詞）：20 句，每 3 秒一句 */
const LINE_S = 3;
const TIMED: LyricsJson = {
    synced: true,
    lines: Array.from({ length: 20 }, (_, at) => ({
        t: (at + 1) * LINE_S * 1000,
        text: `佔位第 ${at + 1} 句`,
    })),
};
const PLAIN: LyricsJson = {
    synced: false,
    lines: Array.from({ length: 12 }, (_, at) => ({ text: `佔位第 ${at + 1} 行` })),
};
/** 唱緊第 10 句（index 9）啱啱開始：停喺整數格 */
const FOCUS = 9;
const CLOCK_S = (FOCUS + 1) * LINE_S;

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};
const PAUSED: PlaybackState = { ...PLAYING, status: 'paused' };

const handlers = new Proxy({} as Record<string, ReturnType<typeof vi.fn>>, {
    get: (target, key: string) => (target[key] ??= vi.fn()),
});

/** 每個測試一個新網址（攞到嘅歌詞會記喺記憶體） */
let serial = 0;
/** 第 1 首有設計稿嘅曲詞編監同歌詞；`note` = 單曲簡介 */
const documentWith = (note: string | null = null) => {
    const document = sampleDocument();
    const first = document.albums[0]?.tracks[0];
    if (!first) throw new Error('fixture changed');
    serial += 1;
    first.lyrics = `${String(serial).padStart(16, '0')}.json`;
    first.note = note;
    const [composer, lyricist, arranger, producer] = MOCKUP.names;
    first.credits = { composer, lyricist, arranger, producer };
    return document;
};
const serve = (body: LyricsJson) =>
    vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve(new Response(JSON.stringify(body)))),
    );

interface SquareBooklet {
    document?: CatalogDocument;
    playback?: PlaybackState;
    stage?: Partial<StageState>;
    /** 播咗幾多秒（冇 = 第 10 句啱啱開始） */
    clockS?: number;
}

const tree = ({
    document = documentWith(),
    playback = PLAYING,
    stage,
    clockS = CLOCK_S,
}: SquareBooklet) => {
    const state: StageState = {
        ...INITIAL_STAGE,
        scene: 'home',
        viewAlbumId: 'apollo-18',
        overlay: 'booklet',
        ...stage,
    };
    const view = homeView(document, state, playback);
    return (
        <StageContext.Provider value={SQUARE_FIT}>
            <HomeScene
                view={view}
                handlers={handlers as never}
                measure={estimateTextWidth}
                layout={SQUARE}
                clock={() => clockS}
            />
        </StageContext.Provider>
    );
};
const renderSquare = (options: SquareBooklet = {}) => {
    const result = render(tree(options));
    const part = (name: string) => result.container.querySelector(`[data-part="${name}"]`);
    return { ...result, part };
};
/** 等 fetch 同 JSON 讀完 */
const settle = () => act(async () => {});
/** 等歌詞到同連續捲動畫第一格（假時鐘） */
const FRAME_MS = 100;
const firstFrame = () => act(() => vi.advanceTimersByTimeAsync(FRAME_MS));
const numberOf = (element: Element | null | undefined, name: string) =>
    Number(element?.getAttribute(name));
const nameWidth = (text: string) =>
    estimateTextWidth(text, {
        family: 'cjk',
        size: MOCKUP.credits.value,
        weight: SQUARE.typography.weights.regular,
        spacing: 0,
    });
const rollRow = (container: HTMLElement, index: number) =>
    container.querySelector(`[data-roll-line="${index}"] [data-roll-row="0"]`);
const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );
/** Favourites 單曲（`note` = 單曲簡介）：有簡介 = 左上四行（D203）；冇 = 三行，原本嗰隻碟喺「第 nn 首」行下面 */
const favouritesWith = (note: string | null) => ({
    document: withFavourites(documentWith(note), [{ trackId: 'apollo-18-01', addedAt: 1 }]),
    playback: { ...PLAYING, albumId: FAVOURITES_ALBUM_ID },
    stage: { viewAlbumId: FAVOURITES_ALBUM_ID },
});
const favouritesWithNote = () => favouritesWith('單曲簡介佔位');

describe('HomeView booklet (T-093e)', () => {
    beforeEach(() => stubReducedMotion(false));
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    // 設計稿「歌書（㩒 i）」creditsOrigin()：一欄靠右下，最長嗰行右邊 = W − 70，最後一行基線 = H − 70
    it('should set the credits at the bottom right, right-aligned to the longest name', async () => {
        serve(TIMED);
        const { container } = renderSquare();
        await settle();
        const labels = [...container.querySelectorAll('.booklet-credit-label')];
        const values = [...container.querySelectorAll('.booklet-credit-value')];
        const left = EDGE - LABEL_GAP - Math.max(...MOCKUP.names.map(nameWidth));
        expect(labels.map((label) => numberOf(label, 'y'))).toEqual(
            [3, 2, 1, 0].map((up) => EDGE - up * PITCH),
        );
        labels.forEach((label) => {
            expect(numberOf(label, 'x')).toBeCloseTo(left, 1);
            expect(numberOf(label, 'font-size')).toBe(MOCKUP.credits.label);
        });
        values.forEach((value) => {
            expect(numberOf(value, 'x')).toBeCloseTo(left + LABEL_GAP, 1);
            expect(numberOf(value, 'font-size')).toBe(MOCKUP.credits.value);
        });
        expect(values[1]).toHaveTextContent('Tim Lui');
    });

    // CR-031 D231：右下嘅曲詞編監唔使因為左上四行移
    it('should keep the credits in place for a Favourites single with a note', async () => {
        serve(TIMED);
        const { container } = renderSquare(favouritesWithNote());
        await settle();
        const last = [...container.querySelectorAll('.booklet-credit-label')].at(-1);
        expect(numberOf(last, 'y')).toBe(EDGE);
    });

    // 設計稿「歌書（㩒 i）」：而家嗰句喺碟心正左面（r 378）；上面見到 4 格（applyType() ROLL.visibleSteps 4.8）
    it('should roll the timed lyrics on the r 378 arc with four rows above', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const { container } = renderSquare();
        await firstFrame();
        expect(rollRow(container, FOCUS)).toHaveAttribute(
            'transform',
            `translate(${-MOCKUP.arcR} 0) scale(1)`,
        );
        expect(rollRow(container, FOCUS - 4)).not.toHaveAttribute('visibility');
        expect(rollRow(container, FOCUS - 5)).toHaveAttribute('visibility', 'hidden');
    });

    // CR-031 D231：左上四行（Favourites 單曲有簡介）：弧線上面少見一行
    it('should show one row fewer above under four top-left lines', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const { container } = renderSquare(favouritesWithNote());
        await firstFrame();
        expect(rollRow(container, FOCUS - 3)).not.toHaveAttribute('visibility');
        expect(rollRow(container, FOCUS - 4)).toHaveAttribute('visibility', 'hidden');
    });

    // 設計稿「歌書（歌詞冇時間標記）」：直身一欄 x 185 至唱片夾窿左邊 − 12，y 330–1040（放唔晒就捲）
    it('should set untimed lyrics in the plain column of the mockup', async () => {
        serve(PLAIN);
        const { part } = renderSquare();
        await settle();
        const hit = part('lyrics-plain')?.querySelector('.booklet-plain-hit');
        const right = MOCKUP.disc.x - MOCKUP.disc.r * MOCKUP.hubClear - MOCKUP.plainHubGap;
        expect(numberOf(hit, 'x')).toBe(MOCKUP.plain.x);
        expect(numberOf(hit, 'y')).toBe(MOCKUP.plain.top);
        expect(numberOf(hit, 'width')).toBeCloseTo(right - MOCKUP.plain.x, 1);
        expect(numberOf(hit, 'height')).toBe(MOCKUP.plain.bottom - MOCKUP.plain.top);
    });

    // 設計稿「暫停時歌書歌詞直排」：同冇時間標記一樣嘅欄
    it('should turn timed lyrics into the same column while paused', async () => {
        serve(TIMED);
        const { part } = renderSquare({ playback: PAUSED });
        await settle();
        const extent = part('paused-extent');
        expect(numberOf(extent, 'x')).toBe(MOCKUP.plain.x);
        expect(numberOf(extent, 'y')).toBe(MOCKUP.plain.top);
        expect(numberOf(extent, 'height')).toBe(MOCKUP.plain.bottom - MOCKUP.plain.top);
        expect(part('lyrics-roll')).toHaveClass('lyrics-roll--hidden');
    });

    // 第 24 版補一：再播 = 直排淡走（0.32 秒）弧線淡返出嚟
    it('should cross-fade back to the roll on resume', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const document = documentWith();
        const { part, rerender } = renderSquare({ document, playback: PAUSED });
        await act(() => vi.advanceTimersByTimeAsync(0));
        rerender(tree({ document }));
        expect(part('lyrics-roll')).toHaveClass('lyrics-roll--showing');
        expect(MOTION.scene.chromeFadeMs).toBe(MOCKUP.chromeFadeMs);
        await act(() => vi.advanceTimersByTimeAsync(MOCKUP.chromeFadeMs));
        expect(part('lyrics-paused')).toBeNull();
        expect(part('lyrics-roll')).not.toHaveClass('lyrics-roll--showing');
    });

    it('should swap at once with reduced motion', async () => {
        stubReducedMotion(true);
        serve(TIMED);
        const document = documentWith();
        const { part, rerender } = renderSquare({ document, playback: PAUSED });
        await settle();
        rerender(tree({ document }));
        expect(part('lyrics-paused')).toBeNull();
    });

    // 收返過場（useBookletClosing）：booklet--out，完咗先拎走
    it('should play the closing transition before the booklet goes', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const { part } = renderSquare();
        await act(() => vi.advanceTimersByTimeAsync(0));
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(handlers.onBooklet).not.toHaveBeenCalled();
        expect(part('booklet')).toHaveClass('booklet--out');
        await act(() => vi.advanceTimersByTimeAsync(MOTION.scene.bookletCloseMs));
        expect(handlers.onBooklet).toHaveBeenCalled();
    });

    // D201：單曲簡介喺歌名下面，「第 nn 首」行移低一行
    it('should show the single intro with the track line one row lower', async () => {
        serve(TIMED);
        const { container } = renderSquare({ document: documentWith('單曲簡介佔位') });
        await settle();
        const { info } = SQUARE;
        const white = (name: string) =>
            [...container.querySelectorAll(`[data-part="${name}"]`)].at(-1);
        expect(white('song-note')).toHaveTextContent('單曲簡介佔位');
        expect(numberOf(white('song-note'), 'y')).toBe(info.note.y);
        expect(numberOf(white('track-line'), 'y')).toBe(info.track.y + info.note.pitch);
    });

    /*
     * W-176（用戶 2026-12-12「按情況決定」）：兩句中間（捲動中）上面第 4.5 格：冇簡介照設計稿 4.8 格見到（淡）；
     * 有單曲簡介淨見整數格（唔疊移低咗嘅「第 nn 首」行）
     */
    it('should show the partial row above without an intro and hide it with one', async () => {
        const halfway = { clockS: CLOCK_S + LINE_S / 2 };
        vi.useFakeTimers();
        serve(TIMED);
        const plain = renderSquare(halfway);
        await firstFrame();
        expect(rollRow(plain.container, FOCUS - 4)).not.toHaveAttribute('visibility');
        plain.unmount();
        const noted = renderSquare({ ...halfway, document: documentWith('單曲簡介佔位') });
        await firstFrame();
        expect(rollRow(noted.container, FOCUS - 4)).toHaveAttribute('visibility', 'hidden');
    });

    // 直身一欄頂跟左上資訊向下移：單曲簡介 + 冇時間標記 = 移一行簡介行距
    it('should start the plain column one intro pitch lower under a single intro', async () => {
        serve(PLAIN);
        const { part } = renderSquare({ document: documentWith('單曲簡介佔位') });
        await settle();
        const hit = part('lyrics-plain')?.querySelector('.booklet-plain-hit');
        const top = MOCKUP.plain.top + SQUARE.info.note.pitch;
        expect(numberOf(hit, 'y')).toBe(top);
        expect(numberOf(hit, 'height')).toBe(MOCKUP.plain.bottom - top);
    });

    // Favourites 單曲有簡介 + 暫停直排：再落原本嗰隻碟嘅行距
    it('should start the paused column below the original-album line of a Favourites single', async () => {
        serve(TIMED);
        const favourites = favouritesWithNote();
        const { part } = renderSquare({
            ...favourites,
            playback: { ...favourites.playback, status: 'paused' },
        });
        await settle();
        const { note, origin } = SQUARE.info;
        expect(numberOf(part('paused-extent'), 'y')).toBe(
            MOCKUP.plain.top + note.pitch + origin.belowTrack,
        );
    });

    // CUI-0004（W-178）：Favourites 單曲冇簡介：原本嗰隻碟喺第三行（358），弧線上面一樣少見一行（aboveLowered）
    it('should show one row fewer above under the original-album line of a Favourites single without an intro', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const { container, part } = renderSquare(favouritesWith(null));
        await firstFrame();
        const { track, origin } = SQUARE.info;
        expect(numberOf(part('song-origin'), 'y')).toBe(track.y + origin.belowTrack);
        expect(rollRow(container, FOCUS - 3)).not.toHaveAttribute('visibility');
        expect(rollRow(container, FOCUS - 4)).toHaveAttribute('visibility', 'hidden');
    });

    // CUI-0004（W-178）：Favourites 單曲冇簡介 + 冇時間標記：直身一欄頂移低原本嗰隻碟嘅行距（設計稿 330 + 49）
    it('should start the plain column below the original-album line of a Favourites single without an intro', async () => {
        serve(PLAIN);
        const { part } = renderSquare(favouritesWith(null));
        await settle();
        const hit = part('lyrics-plain')?.querySelector('.booklet-plain-hit');
        const top = MOCKUP.plain.top + SQUARE.info.origin.belowTrack;
        expect(numberOf(hit, 'y')).toBe(top);
        expect(numberOf(hit, 'height')).toBe(MOCKUP.plain.bottom - top);
    });
});
