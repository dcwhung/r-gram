import { act, render } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { MOTION } from '../config/motion';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { SPLIT_CONTROLS } from '../stage/layouts/duoSplit';
import { estimateTextWidth } from '../utils/textMeasure';
import { type HomeView, homeView } from './homeView';
import { SplitTrackGrid } from './SplitTrackGrid';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

const viewOf = (stage: Partial<StageState> = {}, playback: PlaybackState = IDLE_PLAYBACK) =>
    homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );

const gridOf = (view: HomeView) => (
    <svg>
        <SplitTrackGrid layout={SPLIT_CONTROLS} view={view} measure={estimateTextWidth} />
    </svg>
);

const renderGrid = (view: HomeView) => {
    const result = render(gridOf(view));
    const grid = () => result.container.querySelector('[data-part="track-grid"]');
    const floating = () => result.container.querySelectorAll('.grid-col-float').length;
    const rowsIn = () => [...result.container.querySelectorAll<SVGGElement>('.held-row-in')];
    return { ...result, grid, floating, rowsIn };
};

const IDLE = viewOf();
const PLAYING_VIEW = viewOf({ selectedTrackId: 'apollo-18-01' }, PLAYING);
const DIAL_PLAYING = viewOf({ scene: 'discChange', selectedTrackId: 'apollo-18-01' }, PLAYING);

/*
 * B-154（用戶 2026-12-11；Duo 設計稿 flipAnims() 嘅 COLUMN_FLOAT）：左屏分欄歌單欄頂 300 ↔ 440 轉位（揀咗歌、
 * 未揀歌時開收弧線歌單、播緊時收字母盤）= 逐欄由右上飄去新位
 */
describe('SplitTrackGrid column float', () => {
    it('should float the columns to the song-name top when a song is picked', () => {
        const { rerender, floating, rowsIn } = renderGrid(IDLE);
        expect(floating()).toBe(0);
        rerender(gridOf(PLAYING_VIEW));
        expect(floating()).toBe(1);
        expect(rowsIn()).toHaveLength(0);
    });

    it('should float the columns when the arc list opens and closes before a song is picked', () => {
        const { rerender, container } = renderGrid(IDLE);
        rerender(gridOf(viewOf({ scene: 'list' })));
        const opened = container.querySelector('.grid-col-float');
        expect(opened).not.toBeNull();
        rerender(gridOf(IDLE));
        expect(container.querySelector('.grid-col-float')).not.toBe(opened);
    });

    it('should float the columns back under the song name when the dial closes while playing', () => {
        const { rerender, floating } = renderGrid(DIAL_PLAYING);
        rerender(gridOf(PLAYING_VIEW));
        expect(floating()).toBe(1);
    });

    // B-164 ①：打開字母盤 = 歌單欄重新出現，照舊逐行飄落（唔再逐欄飄，兩個起點偏移唔疊埋）
    it('should float the rows in, not the columns, when the dial opens while playing', () => {
        const { rerender, floating, rowsIn } = renderGrid(PLAYING_VIEW);
        rerender(gridOf(DIAL_PLAYING));
        expect(floating()).toBe(0);
        expect(rowsIn().length).toBeGreaterThan(0);
    });
});

/*
 * 轉碟（設計稿 turnTo()、PANEL_FLOAT.settle 140）：新碟嘅歌單欄即刻收埋，停定 columnSettleMs 先逐行飄落（同手機一樣）。
 * B-163：停定之後再郁旋鈕（同一隻碟）唔會重新開始飄落
 */
describe('SplitTrackGrid disc turn', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const DIAL = viewOf({ scene: 'discChange' });
    const TURNED = viewOf({ scene: 'discChange', viewAlbumId: 'room' });
    const settle = MOTION.input.columnSettleMs;

    it('should hide the new disc column at once and float it in row by row after the settle', () => {
        const { rerender, grid, rowsIn } = renderGrid(DIAL);
        rerender(gridOf(TURNED));
        expect(grid()).toBeNull();
        act(() => vi.advanceTimersByTime(settle - 1));
        expect(grid()).toBeNull();
        act(() => vi.advanceTimersByTime(1));
        expect(grid()).toHaveAttribute('aria-label', expect.stringContaining('ROOM'));
        expect(rowsIn().map((row) => row.style.getPropertyValue('--enter-delay'))[0]).toBe('0ms');
    });

    it('should not restart the float when the knob moves again on the same disc', () => {
        const { rerender, grid } = renderGrid(DIAL);
        rerender(gridOf(TURNED));
        act(() => vi.advanceTimersByTime(settle));
        const shown = grid();
        rerender(gridOf(viewOf({ scene: 'discChange', viewAlbumId: 'room' })));
        act(() => vi.advanceTimersByTime(settle));
        expect(grid()).toBe(shown);
    });
});
