import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { findTrack } from '../catalog/selectors';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { DISC_STYLE } from '../components/disc/discStyle';
import { FAVOURITES_ACCENT, FAVOURITES_GLOW, withFavourites } from '../favourites/favouritesAlbum';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import type { DialEntry } from './dialView';
import { homeView } from './homeView';
import { MINI_ICON, miniView } from './miniView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const ALBUM_ACCENT = '#2f8f57';

const entry = (albumId: string, accent: string): DialEntry => ({
    albumId,
    key: 'A',
    title: albumId,
    accent,
    coverUrl: null,
    thumbUrl: null,
    face: albumId === FAVOURITES_ALBUM_ID ? 'favourites' : 'cover',
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: null,
});

const ENTRIES = [entry('apollo-18', ALBUM_ACCENT), entry(FAVOURITES_ALBUM_ID, FAVOURITES_ACCENT)];

const loaded = (overrides: Partial<PlaybackState> = {}): PlaybackState => ({
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
    ...overrides,
});

const viewOf = (playback: PlaybackState) => miniView(sampleDocument(), playback, ENTRIES, true);

/* T-124（D139；設計稿第 22 版補一 miniStateIcon()）：細唱片機嘅字前面嘅狀態 icon */
describe('miniView state icon', () => {
    it.each<[string, Partial<PlaybackState>, string]>([
        ['playing', {}, MINI_ICON.PLAYING],
        ['paused by the user', { status: 'paused', pauseReason: 'user' }, MINI_ICON.PAUSED],
        ['ended', { status: 'ended' }, MINI_ICON.ENDED],
    ])('should show the %s icon', (_, overrides, icon) => {
        expect(viewOf(loaded(overrides))?.icon).toBe(icon);
    });

    // U-28 🅰️：設計稿只畫三種狀態，「未能播放」冇 icon
    it('should show no icon when the loaded song failed to play', () => {
        expect(viewOf(loaded({ status: 'error' }))?.icon).toBeNull();
    });

    // A2：同左上音量條一樣：真專輯 = 專輯色
    it('should colour the icon with the accent of a real album', () => {
        expect(viewOf(loaded())?.iconColour).toBe(ALBUM_ACCENT);
    });

    // W-080（主 session 同 owner 確認：「跟歌名前面嘅 icon 同色」）：Favourites 碟 = 音量條嘅 FAVOURITES_ACCENT，唔係著燈色
    it('should colour the icon with the Favourites accent on the Favourites disc', () => {
        const view = viewOf(loaded({ albumId: FAVOURITES_ALBUM_ID }));
        expect(view?.iconColour).toBe(FAVOURITES_ACCENT);
        expect(view?.iconColour).not.toBe(FAVOURITES_GLOW);
    });

    // W-080：同左上音量條（homeView 嘅 accent → EqBars）一個來源
    it('should colour the icon like the equalizer bars of the loaded disc', () => {
        const document = withFavourites(sampleDocument(), [{ trackId: 'room-01', addedAt: 1 }]);
        const playback = loaded({ albumId: FAVOURITES_ALBUM_ID, trackId: 'room-01' });
        const stage = (viewAlbumId: string): StageState => ({
            ...INITIAL_STAGE,
            scene: 'home',
            viewAlbumId,
        });
        const bars = homeView(document, stage(FAVOURITES_ALBUM_ID), playback).accent;
        const held = homeView(document, stage('apollo-18'), playback);
        expect(held.mini?.iconColour).toBe(bars);
    });
});

/* T-160（CR-025；D206）：橫向提示頁要顯示載入嘅歌嘅歌號、碟名同年份 */
describe('miniView loaded song info', () => {
    it('should carry the track id, number, album title and year of the loaded song', () => {
        const found = findTrack(sampleDocument(), 'apollo-18-01');
        const view = viewOf(loaded());
        expect(view?.trackId).toBe('apollo-18-01');
        expect(view?.trackNo).toBe(found?.track.no);
        expect(view?.albumTitle).toBe(found?.album.title);
        expect(view?.albumYear).toBe(found?.album.year);
    });

    it('should leave the song fields empty when the song is no longer in the catalog', () => {
        const view = viewOf(loaded({ trackId: 'gone' }));
        expect(view?.trackNo).toBeNull();
        expect(view?.albumYear).toBeNull();
        expect(view?.title).toBe('');
    });
});

/* 用戶 2026-12-09 真機：Favourites 碟播緊嘅歌，橫向提示頁嘅專輯圖要用歌原本嗰隻碟嘅封面（冇封面就用嗰隻碟嘅圓標） */
describe('miniView origin album look', () => {
    const ROOM_COVER = 'https://img.example/room.webp';
    const room: DialEntry = {
        ...entry('room', '#3355aa'),
        coverUrl: ROOM_COVER,
        identity: { category: 'album', title: 'Room', hasCover: true },
    };
    const entries = [
        entry('apollo-18', ALBUM_ACCENT),
        room,
        entry(FAVOURITES_ALBUM_ID, FAVOURITES_ACCENT),
    ];
    const favourites = loaded({ albumId: FAVOURITES_ALBUM_ID, trackId: 'room-01' });

    it('should use the real album of a song played from the Favourites disc', () => {
        const view = miniView(sampleDocument(), favourites, entries, true);
        expect(view?.origin).toEqual({
            accent: '#3355aa',
            coverUrl: ROOM_COVER,
            thumbUrl: null,
            discStyle: DISC_STYLE.VINYL_LABEL,
            identity: room.identity,
        });
        expect(view?.face).toBe('favourites');
    });

    it('should use the loaded disc itself for a real album', () => {
        const view = miniView(sampleDocument(), loaded(), entries, true);
        expect(view?.origin.accent).toBe(ALBUM_ACCENT);
    });

    it('should fall back to the loaded disc when the song is no longer in the catalog', () => {
        const gone = loaded({ albumId: FAVOURITES_ALBUM_ID, trackId: 'gone' });
        expect(miniView(sampleDocument(), gone, entries, true)?.origin.accent).toBe(
            FAVOURITES_ACCENT,
        );
    });
});
