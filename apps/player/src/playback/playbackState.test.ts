import { loadedAlbumOf } from '../app/holding';
import { IDLE_PLAYBACK, playbackReducer, type PlaybackState } from './playbackState';

const playing: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'room',
    trackId: 'room-01',
};

describe('playbackReducer (state only until T-038)', () => {
    it('should start a track from the beginning', () => {
        const state = playbackReducer(
            { ...playing, status: 'paused', pauseReason: 'user', positionSec: 30 },
            { type: 'start', albumId: 'apollo-18', trackId: 'apollo-18-03' },
        );
        expect(state).toEqual({
            ...IDLE_PLAYBACK,
            status: 'playing',
            albumId: 'apollo-18',
            trackId: 'apollo-18-03',
        });
    });

    it('should pause on the user’s request and resume from there', () => {
        const paused = playbackReducer(playing, { type: 'toggle' });
        expect(paused).toMatchObject({ status: 'paused', pauseReason: 'user' });
        expect(playbackReducer(paused, { type: 'toggle' })).toEqual(playing);
    });

    it('should record why playback was paused for the MV', () => {
        expect(playbackReducer(playing, { type: 'pauseFor', reason: 'mv' })).toMatchObject({
            status: 'paused',
            pauseReason: 'mv',
        });
    });

    // B-086 ⑥：播完（status ended，觸發係 T-038）：載入嘅碟仍然喺唱片機；暫停、MV 唔改佢
    it('should keep an ended song loaded and ignore pauses', () => {
        const ended: PlaybackState = { ...playing, status: 'ended' };
        expect(loadedAlbumOf(ended)).toBe('room');
        expect(playbackReducer(ended, { type: 'pauseFor', reason: 'mv' })).toBe(ended);
        expect(playbackReducer(ended, { type: 'toggle' })).toBe(ended);
    });

    it('should return the same state when nothing is loaded', () => {
        expect(playbackReducer(IDLE_PLAYBACK, { type: 'toggle' })).toBe(IDLE_PLAYBACK);
        expect(playbackReducer(IDLE_PLAYBACK, { type: 'pauseFor', reason: 'mv' })).toBe(
            IDLE_PLAYBACK,
        );
    });
});

/* T-038（T-011 報告 §2.5）：由引擎事件推動嘅 action */
describe('playbackReducer engine actions', () => {
    it('should move to the next track without a lead-in and reset the time', () => {
        const state = playbackReducer(
            { ...playing, positionSec: 200, durationSec: 210 },
            { type: 'advanced', trackId: 'room-02' },
        );
        expect(state).toEqual({ ...playing, trackId: 'room-02' });
    });

    it('should play again after a lock-screen next while paused', () => {
        const paused: PlaybackState = { ...playing, status: 'paused', pauseReason: 'user' };
        expect(playbackReducer(paused, { type: 'advanced', trackId: 'room-02' })).toMatchObject({
            status: 'playing',
            pauseReason: null,
        });
    });

    it('should keep the disc loaded when the queue ends (D99, D88)', () => {
        const ended = playbackReducer(playing, { type: 'ended' });
        expect(ended).toMatchObject({ status: 'ended', albumId: 'room', trackId: 'room-01' });
        expect(playbackReducer(ended, { type: 'resumed' })).toBe(ended);
    });

    it('should put the disc down on release', () => {
        expect(playbackReducer(playing, { type: 'release' })).toBe(IDLE_PLAYBACK);
    });

    it('should resume after a pause, including one the system made', () => {
        const paused = playbackReducer(playing, { type: 'pauseFor', reason: 'user' });
        expect(playbackReducer(paused, { type: 'resumed' })).toEqual(playing);
        expect(playbackReducer(IDLE_PLAYBACK, { type: 'resumed' })).toBe(IDLE_PLAYBACK);
    });

    it('should update the time only when the second or the duration changes', () => {
        const first = playbackReducer(playing, { type: 'time', positionSec: 1.2, durationSec: 90 });
        expect(first).toMatchObject({ positionSec: 1.2, durationSec: 90 });
        expect(playbackReducer(first, { type: 'time', positionSec: 1.7, durationSec: 90 })).toBe(
            first,
        );
        expect(
            playbackReducer(first, { type: 'time', positionSec: 2.1, durationSec: 90 }),
        ).toMatchObject({ positionSec: 2.1 });
        expect(
            playbackReducer(IDLE_PLAYBACK, { type: 'time', positionSec: 3, durationSec: 9 }),
        ).toBe(IDLE_PLAYBACK);
    });

    // S-241（M43）：長度遲過第一秒先到，都要即刻換 state（進度圈唔可以頭一秒係 0）
    it('should update the state when only the duration changes', () => {
        const first = playbackReducer(playing, {
            type: 'time',
            positionSec: 0.3,
            durationSec: null,
        });
        expect(
            playbackReducer(first, { type: 'time', positionSec: 0.4, durationSec: 90 }),
        ).toMatchObject({ positionSec: 0.4, durationSec: 90 });
    });

    // US-004、D36 ③：載入失敗 = 泊位、一行提示；被拒（blocked）= 當重開 app 回復（下一下行完整開場）
    it('should record a failed load, and a blocked play as a restore pause', () => {
        expect(playbackReducer(playing, { type: 'failed', reason: 'network' })).toMatchObject({
            status: 'error',
            pauseReason: null,
        });
        expect(playbackReducer(playing, { type: 'failed', reason: 'blocked' })).toMatchObject({
            status: 'paused',
            pauseReason: 'restore',
        });
        expect(playbackReducer(IDLE_PLAYBACK, { type: 'failed', reason: 'decode' })).toBe(
            IDLE_PLAYBACK,
        );
    });

    it('should not pause a failed track', () => {
        const failed: PlaybackState = { ...playing, status: 'error' };
        expect(playbackReducer(failed, { type: 'pauseFor', reason: 'mv' })).toBe(failed);
    });
});

/* Functional Spec D12、D36 ①（T-062）：重開 app 回到上次嘅歌：未播、唱臂泊位、位置留住 */
describe('playbackReducer restored', () => {
    const restored = {
        type: 'restored',
        albumId: 'room',
        trackId: 'room-02',
        positionSec: 42,
        durationSec: 200,
    } as const;

    it('should load the saved track as a restore pause at its position', () => {
        expect(playbackReducer(IDLE_PLAYBACK, restored)).toEqual({
            status: 'paused',
            pauseReason: 'restore',
            albumId: 'room',
            trackId: 'room-02',
            positionSec: 42,
            durationSec: 200,
        });
    });

    it('should not replace a track that is already loaded', () => {
        expect(playbackReducer(playing, restored)).toBe(playing);
    });

    it('should keep the restore pause when the MV opens (play again = full lead-in)', () => {
        const state = playbackReducer(IDLE_PLAYBACK, restored);
        expect(playbackReducer(state, { type: 'pauseFor', reason: 'mv' })).toBe(state);
    });

    it('should start a track at a given position', () => {
        const state = playbackReducer(IDLE_PLAYBACK, {
            type: 'start',
            albumId: 'room',
            trackId: 'room-02',
            positionSec: 42,
        });
        expect(state).toMatchObject({ status: 'playing', positionSec: 42 });
    });

    // S-296：由記低嘅位置開始同一首：長度已知，進度圈唔使等 metadata
    it('should keep a known length when starting at a given position', () => {
        const state = playbackReducer(IDLE_PLAYBACK, {
            type: 'start',
            albumId: 'room',
            trackId: 'room-02',
            positionSec: 42,
            durationSec: 200,
        });
        expect(state).toMatchObject({ positionSec: 42, durationSec: 200 });
    });
});

/* T-140（用戶 2026-12-04 U-32 ①）：暫停緊撥去另一首：換歌、0:00、照暫停（點樣暫停都照留） */
describe('playbackReducer switched', () => {
    const switched = { type: 'switched', trackId: 'room-03' } as const;

    it.each(['user', 'restore'] as const)(
        'should change the track and stay paused (%s)',
        (reason) => {
            const paused: PlaybackState = {
                ...playing,
                status: 'paused',
                pauseReason: reason,
                positionSec: 42,
                durationSec: 200,
            };
            expect(playbackReducer(paused, switched)).toEqual({
                ...paused,
                trackId: 'room-03',
                positionSec: 0,
                durationSec: null,
            });
        },
    );

    it('should do nothing unless paused', () => {
        expect(playbackReducer(playing, switched)).toBe(playing);
        expect(playbackReducer(IDLE_PLAYBACK, switched)).toBe(IDLE_PLAYBACK);
    });
});
