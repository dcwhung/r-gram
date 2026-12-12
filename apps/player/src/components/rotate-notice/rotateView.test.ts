import { sampleDocument } from '../../catalog/testing/catalogFixtures';
import { DISC_STYLE } from '../disc/discStyle';
import type { DialEntry } from '../../app/dialView';
import { miniView } from '../../app/miniView';
import { IDLE_PLAYBACK, type PlaybackState } from '../../playback/playbackState';
import { type RotateSource, rotateView, statusLine, trackLine } from './rotateView';

const ENTRY: DialEntry = {
    albumId: 'apollo-18',
    key: 'A',
    title: 'apollo-18',
    accent: '#2f8f57',
    coverUrl: 'https://img.example/cover.webp',
    thumbUrl: null,
    face: 'cover',
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: null,
};

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

const source = (playback: PlaybackState, extra: Partial<RotateSource> = {}): RotateSource => ({
    mini: miniView(sampleDocument(), playback, [ENTRY], false),
    progress: 0.25,
    timeText: '0:41 / 4:31',
    ...extra,
});

describe('rotateView', () => {
    it('should be empty when nothing is loaded', () => {
        expect(rotateView(source(IDLE_PLAYBACK))).toBeNull();
        expect(rotateView(null)).toBeNull();
    });

    it('should describe the loaded song while it plays', () => {
        const view = rotateView(source(PLAYING));
        expect(view).toMatchObject({
            key: 'apollo-18-01',
            state: 'playing',
            statusKey: 'miniTurntable.playing',
            armPose: 'playing',
            progress: 0.25,
            elapsedText: '0:41 / 4:31',
            accent: '#2f8f57',
            coverUrl: 'https://img.example/cover.webp',
        });
    });

    // 用戶 2026-12-09：專輯圖跟歌原本嗰隻碟（Favourites 碟嘅歌都係）
    it('should take the cover from the origin album of the loaded song', () => {
        const mini = miniView(sampleDocument(), PLAYING, [ENTRY], false);
        const origin = { ...ENTRY, coverUrl: 'https://img.example/origin.webp' };
        const view = rotateView({ ...source(PLAYING), mini: mini && { ...mini, origin } });
        expect(view?.cover.coverUrl).toBe('https://img.example/origin.webp');
    });

    it.each<[string, Partial<PlaybackState>, string, string, string]>([
        [
            'user pause',
            { status: 'paused', pauseReason: 'user' },
            'paused',
            'miniTurntable.paused',
            'lifted',
        ],
        ['ended', { status: 'ended' }, 'ended', 'miniTurntable.ended', 'parked'],
    ])('should map %s to its state, status text and arm pose', (_, overrides, state, key, pose) => {
        const view = rotateView(source({ ...PLAYING, ...overrides }));
        expect([view?.state, view?.statusKey, view?.armPose]).toEqual([state, key, pose]);
    });

    it('should show the failed text and no time when the song failed to play', () => {
        const view = rotateView(source({ ...PLAYING, status: 'error' }, { timeText: '未能播放' }));
        expect(view).toMatchObject({
            state: 'failed',
            statusKey: 'track.failed',
            elapsedText: null,
        });
    });

    it('should keep the disc spinning only while playing', () => {
        expect(rotateView(source(PLAYING))?.spinning).toBe(true);
        expect(
            rotateView(source({ ...PLAYING, status: 'paused', pauseReason: 'user' }))?.spinning,
        ).toBe(false);
    });
});

describe('trackLine', () => {
    it('should pad the number and join the time with a middle dot', () => {
        expect(trackLine(7, '1:33 / 4:31')).toBe('第 07 首 · 1:33 / 4:31');
    });

    it('should leave the time out when there is none', () => {
        expect(trackLine(7, null)).toBe('第 07 首');
    });

    it('should leave the number out when the song has none', () => {
        expect(trackLine(null, null)).toBe('');
    });
});

/* T-167c：狀態行由 RotateInfo 搬嚟共用（Duo 打開・直機蓋歌資訊卡同一句） */
describe('statusLine', () => {
    it('should join the state, the track number and the time', () => {
        const view = rotateView(source(PLAYING));
        expect(view && statusLine(view)).toBe('播放中：第 01 首 · 0:41 / 4:31');
    });

    it('should say paused while the loaded song is paused', () => {
        const view = rotateView(source({ ...PLAYING, status: 'paused' }));
        expect(view && statusLine(view)).toBe('已暫停：第 01 首 · 0:41 / 4:31');
    });

    it('should give the state alone when the song has no number', () => {
        const view = rotateView(source(PLAYING));
        expect(view && statusLine({ ...view, trackNo: null })).toBe('播放中');
    });
});
