import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { DISC_STYLE } from '../components/disc/discStyle';
import { FAVOURITES_ACCENT, FAVOURITES_GLOW } from '../favourites/favouritesAlbum';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import type { DialEntry } from './dialView';
import { MINI_ICON, miniView } from './miniView';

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

    // A2：Favourites 碟用 Favourites 嘅著燈色（Functional Spec D139）
    it('should colour the icon with the Favourites glow on the Favourites disc', () => {
        const view = viewOf(loaded({ albumId: FAVOURITES_ALBUM_ID }));
        expect(view?.iconColour).toBe(FAVOURITES_GLOW);
    });
});
