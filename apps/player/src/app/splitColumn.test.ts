import { makeAlbum, makeDocument, sampleDocument } from '../catalog/testing/catalogFixtures';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { DUO_OPEN_PORTRAIT } from '../stage/layouts/duoOpenPortrait';
import { SPLIT_CONTROLS } from '../stage/layouts/duoSplit';
import { homeView } from './homeView';
import { gridTop, splitColumnView } from './splitColumn';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

const viewOf = (stage: Partial<StageState>, playback: PlaybackState = IDLE_PLAYBACK) =>
    homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );

const column = SPLIT_CONTROLS.heldTracks;

/*
 * T-091d（CR-030 D220；設計稿 SPLIT_CONTROLS.COLUMN_ALWAYS、showsColumn()）：打開・橫左屏嘅歌單欄一直顯示
 *（手機揀咗歌就收埋），MV 開住先冇；行同手機歌單欄一樣（heldTracksView）
 */
describe('splitColumnView', () => {
    it('should list the shown album before a song is chosen', () => {
        const view = splitColumnView(viewOf({}));
        expect(view?.albumId).toBe('apollo-18');
        expect(view?.rows.map((row) => [row.number, row.playable])).toEqual([
            ['01', true],
            ['02', false],
            ['03', true],
        ]);
        expect(view?.accent).toBe('#c8442b');
        expect(view?.dialOpen).toBe(false);
    });

    it('should keep the column while the shown album is playing (unlike the phone)', () => {
        const view = viewOf({ selectedTrackId: 'apollo-18-01' }, PLAYING);
        expect(view.trackColumn).toBeNull();
        expect(splitColumnView(view)?.albumId).toBe('apollo-18');
    });

    it('should follow the disc the knob points at while the dial is open', () => {
        const view = splitColumnView(viewOf({ scene: 'discChange', viewAlbumId: 'room' }));
        expect(view?.albumId).toBe('room');
        expect(view?.dialOpen).toBe(true);
    });

    it('should have no column while the MV is on', () => {
        const view = viewOf({ selectedTrackId: 'apollo-18-01', overlay: 'mv' }, PLAYING);
        expect(splitColumnView(view)).toBeNull();
    });

    it('should have no column without an album', () => {
        expect(splitColumnView(viewOf({ viewAlbumId: null }))).toBeNull();
    });

    it('should say the album has no tracks yet when it is empty', () => {
        const view = homeView(
            makeDocument([makeAlbum('room', [])]),
            { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'room' },
            IDLE_PLAYBACK,
        );
        expect(splitColumnView(view)?.emptyText).toBe('尚未有歌曲');
    });
});

/* 設計稿 panelMetrics()：播緊（顯示緊載入嘅碟）時欄頂讓位畀歌名（topSong 440）；字母盤開住、拎住另一隻碟貼返碟名（top 300） */
describe('gridTop', () => {
    it('should start right under the album name before a song is chosen', () => {
        expect(gridTop(viewOf({}), column)).toBe(300);
    });

    it('should make room for the song name while the shown album is loaded', () => {
        expect(gridTop(viewOf({ selectedTrackId: 'apollo-18-01' }, PLAYING), column)).toBe(440);
    });

    // 設計稿 listShown（W-116）：弧線歌單開住，歌單欄讓位畀框入面嗰首嘅歌名，未揀歌都一樣
    it('should make room for the song name while the arc list is open', () => {
        const view = viewOf({ scene: 'list', selectedTrackId: 'apollo-18-01' });
        expect(gridTop(view, column)).toBe(440);
    });

    it('should go back under the album name while the dial is open', () => {
        const view = viewOf({ scene: 'discChange', selectedTrackId: 'apollo-18-01' }, PLAYING);
        expect(gridTop(view, column)).toBe(300);
    });

    it('should stay under the album name while holding another disc', () => {
        expect(gridTop(viewOf({ viewAlbumId: 'room' }, PLAYING), column)).toBe(300);
    });

    it('should use the plain top for a column without a grid', () => {
        const plain = { ...column, grid: undefined };
        expect(gridTop(viewOf({ selectedTrackId: 'apollo-18-01' }, PLAYING), plain)).toBe(300);
    });
});

/*
 * T-167d（CR-030 D220；設計稿 DUO_OPEN_PORTRAIT.TRACKLIST.topAway、panelMetrics()）：打開・直機蓋嘅分欄歌單欄
 * 平時貼住碟名（top 290）；拎住另一隻碟（右上有細唱片機）時欄頂讓位到 topAway 360，字母盤開住都一樣（設計稿 away）
 */
describe('gridTop in the Duo open portrait lid', () => {
    const lid = DUO_OPEN_PORTRAIT.heldTracks;

    it('should start right under the album name before a song is chosen', () => {
        expect(gridTop(viewOf({}), lid)).toBe(290);
    });

    it('should make room for the mini turntable while holding another disc', () => {
        expect(gridTop(viewOf({ viewAlbumId: 'room' }, PLAYING), lid)).toBe(360);
    });

    it('should keep making room for the mini turntable while the dial is open on another disc', () => {
        const view = viewOf({ scene: 'discChange', viewAlbumId: 'room' }, PLAYING);
        expect(gridTop(view, lid)).toBe(360);
    });

    it('should stay under the album name while the dial is open on the loaded disc', () => {
        const view = viewOf({ scene: 'discChange', selectedTrackId: 'apollo-18-01' }, PLAYING);
        expect(gridTop(view, lid)).toBe(290);
    });
});
