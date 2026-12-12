import { act, fireEvent, render } from '@testing-library/react';
import { makeAlbum, makeDocument } from '../catalog/testing/catalogFixtures';
import { MOTION } from '../config/motion';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import type { SkipTarget } from '../playback/skipTarget';
import { fitPaneStage, type StageFit } from '../stage/fitStage';
import { DUO_OPEN_PORTRAIT, DUO_OPEN_PORTRAIT_HEIGHT } from '../stage/layouts/duoOpenPortrait';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { homeView } from './homeView';
import { OpenPortraitScene } from './OpenPortraitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const NEXT: SkipTarget = { kind: 'track', trackId: 'lp-02' };

const handlersOf = () => ({
    onSpindle: vi.fn(),
    onBooklet: vi.fn(),
    onMv: vi.fn(),
    onMode: vi.fn(),
    onCloseList: vi.fn(),
    onTurnStart: vi.fn(),
    onTurn: vi.fn(),
    onTurnEnd: vi.fn(),
    onTurnCancel: vi.fn(),
    onFavourites: vi.fn(),
    onReturnToLoaded: vi.fn(),
    onFavourite: vi.fn(),
    onOpenList: vi.fn(),
    onFocusListTrack: vi.fn(),
    onPlayListTrack: vi.fn(),
    onPeekSkip: vi.fn(() => NEXT),
    onSkip: vi.fn(),
});

const audio = (id: string, count: number) =>
    Array.from({ length: count }, (_, index) => `${id}/${index + 1}.m4a`);
/** lp 12 首、ep 3 首、box 40 首（放唔晒 32 格） */
const DOCUMENT = makeDocument([
    makeAlbum('lp', audio('lp', 12)),
    makeAlbum('ep', audio('ep', 3)),
    makeAlbum('box', audio('box', 40)),
]);

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'lp',
    trackId: 'lp-01',
};
const PLAYING_HERE: Partial<StageState> = { selectedTrackId: 'lp-01' };

const DESIGN_FIT = fitPaneStage(612, 876, DUO_OPEN_PORTRAIT_HEIGHT);
const TALL_FIT = fitPaneStage(612, 976, DUO_OPEN_PORTRAIT_HEIGHT);
const { fold, heldTracks } = DUO_OPEN_PORTRAIT;

const renderScene = (
    stage: Partial<StageState> = {},
    playback: PlaybackState = IDLE_PLAYBACK,
    fit: StageFit = DESIGN_FIT,
) => {
    const handlers = handlersOf();
    const view = homeView(
        DOCUMENT,
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'lp', ...stage },
        playback,
    );
    const result = render(
        <StageContext.Provider value={fit}>
            <OpenPortraitScene view={view} handlers={handlers} measure={estimateTextWidth} />
        </StageContext.Provider>,
    );
    const { container } = result;
    const top = container.querySelector('[data-anchor="top"]') as SVGGElement;
    const part = (name: string, within: ParentNode = container) =>
        within.querySelector<SVGElement>(`[data-part="${name}"]`);
    const numbers = () => [
        ...container.querySelectorAll<SVGTextElement>('[data-part="held-number"]'),
    ];
    const ys = () => numbers().map((text) => Number(text.getAttribute('y')));
    return { ...result, handlers, top, part, numbers, ys };
};

/*
 * T-167d（CR-030 D220；設計稿 DUO_OPEN_PORTRAIT.TRACKLIST、trackGrid()、showsColumn()）：機蓋入面嘅歌單欄係分欄
 *（重用打開・橫 SplitTrackGrid），幾時出跟手機：未揀歌、字母盤開住、拎住另一隻碟先有；揀咗歌而字母盤冇開 = 機蓋係歌資訊卡
 */
describe('OpenPortraitScene lid track grid', () => {
    it('should list the shown disc in the lid as a grid, not the scrolling phone column', () => {
        const { top, part, numbers } = renderScene();
        expect(part('track-grid', top)).toHaveAttribute(
            'aria-label',
            expect.stringContaining('LP'),
        );
        expect(part('held-tracks')).toBeNull();
        expect(numbers()).toHaveLength(12);
        expect(numbers()[0]).toHaveAttribute('y', '313');
    });

    it('should keep a few tracks in one column', () => {
        const { numbers } = renderScene({ viewAlbumId: 'ep' });
        expect(new Set(numbers().map((text) => text.getAttribute('x')))).toEqual(new Set(['74']));
    });

    it('should fill eight rows by four columns across the lid', () => {
        const { numbers } = renderScene({ viewAlbumId: 'box' });
        expect(numbers()).toHaveLength(32);
        expect(numbers().at(-1)).toHaveAttribute('x', String(74 + ((1006 - 74) / 4) * 3));
    });

    it('should leave the numbers without a white halo (S-924)', () => {
        const { numbers } = renderScene();
        expect(numbers().some((text) => text.hasAttribute('stroke'))).toBe(false);
    });

    it('should show the now card instead of the grid while the shown disc plays', () => {
        const { part } = renderScene(PLAYING_HERE, PLAYING);
        expect(part('track-grid')).toBeNull();
        expect(part('held-scrim')).toHaveAttribute('data-hidden', 'true');
    });

    it('should show the grid while the dial is open on the playing disc', () => {
        const { part, ys } = renderScene({ ...PLAYING_HERE, scene: 'discChange' }, PLAYING);
        expect(part('track-grid')).not.toBeNull();
        expect(ys()[0]).toBe(heldTracks.top + heldTracks.pitch / 2);
    });

    // 設計稿 topAway：拎住另一隻碟時欄頂 360，細唱片機（底 353）喺欄上面
    it('should start the grid at 360 under the mini turntable while holding another disc', () => {
        const { part, ys } = renderScene({ viewAlbumId: 'ep' }, PLAYING);
        expect(part('mini-machine')).not.toBeNull();
        expect(ys()[0]).toBe(360 + heldTracks.pitch / 2);
    });

    it('should have no grid while the arc list is open', () => {
        const { part } = renderScene({ scene: 'list' });
        expect(part('track-grid')).toBeNull();
        expect(part('arc-list')).not.toBeNull();
    });

    // T-167b：唱盤貼底、摺位對螢幕正中；機蓋嘅欄唔跟貼底組伸長，最底一行照喺摺位上面
    it('should keep the grid in the lid above the fold on a taller screen', () => {
        const { top, ys } = renderScene({ viewAlbumId: 'box' }, IDLE_PLAYBACK, TALL_FIT);
        expect(top.getAttribute('transform')).toBeNull();
        expect(Math.max(...ys())).toBe(290 + 46 * 7.5);
        expect(Math.max(...ys()) + heldTracks.pitch / 2).toBeLessThan(fold.y);
    });
});

/*
 * D127（設計稿第 21 版 openList()；打開・直跟手機，唔跟打開・橫）：㩒碟面時機蓋有歌單欄就先收起（columnCollapseMs），
 * 收埋先開全畫面弧線歌單；碟上面嘅淺色層一齊淡走
 */
describe('OpenPortraitScene tapping the disc face', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should fold the lid grid away before opening the list', () => {
        const { container, part, handlers } = renderScene();
        fireEvent.click(part('disc-face') as SVGElement);
        const collapsing = container.querySelector('.held-collapse');
        expect(collapsing?.querySelector('[data-part="track-grid"]')).not.toBeNull();
        expect(part('held-scrim')).toHaveAttribute('data-hidden', 'true');
        expect(handlers.onOpenList).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.columnCollapseMs));
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
    });

    it('should open the list at once when motion is reduced', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { container, part, handlers } = renderScene();
        fireEvent.click(part('disc-face') as SVGElement);
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
        expect(container.querySelector('.held-collapse')).toBeNull();
    });

    // 設計稿第 24 版（向上撥）：播緊時撥碟面，碟面上面出弧線預覽
    it('should preview the next track while the playing disc face is swiped up', () => {
        const { part } = renderScene(PLAYING_HERE, PLAYING);
        const face = part('disc-face') as SVGElement;
        fireEvent.pointerDown(face, { pointerId: 1, clientY: 1000 });
        act(() => vi.advanceTimersByTime(100));
        fireEvent.pointerMove(face, { pointerId: 1, clientY: 900 });
        expect(part('skip-preview')).not.toBeNull();
    });
});
