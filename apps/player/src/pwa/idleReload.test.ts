import { INACTIVE_RELOAD_MS } from '../config/limits';
import type { MvSnapshot } from '../mv/mvController';
import type { PlayerSnapshot } from '../playback/playbackController';
import { mvSource, playbackSource, type PlayingSource, startIdleReload } from './idleReload';

const MINUTE_MS = 60 * 1000;

const setVisibility = (state: DocumentVisibilityState) =>
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });

/** 假嘅播放來源：改 playing 之後通知訂閱者（同 controller 一樣） */
const fakeSource = () => {
    const listeners = new Set<() => void>();
    let playing = false;
    const source: PlayingSource = {
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        isPlaying: () => playing,
    };
    const set = (value: boolean) => {
        playing = value;
        listeners.forEach((listener) => listener());
    };
    return { source, set, listeners };
};

/* Functional Spec CR-027 D215；Technical Spec「CR-027 對技術設計的影響」 */
describe('startIdleReload', () => {
    let clock = 0;
    beforeEach(() => {
        clock = 0;
        setVisibility('visible');
    });

    const start = () => {
        const audio = fakeSource();
        const video = fakeSource();
        const reload = vi.fn();
        const stop = startIdleReload({
            sources: [audio.source, video.source],
            document,
            window,
            now: () => clock,
            reload,
        });
        return { audio, video, reload, stop };
    };

    /** 切去背景，過 ms，再返前台 */
    const awayFor = (ms: number) => {
        setVisibility('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
        clock += ms;
        setVisibility('visible');
        document.dispatchEvent(new Event('visibilitychange'));
    };

    it('should reload on return when nothing has played for 30 minutes since launch', () => {
        const { reload } = start();
        awayFor(INACTIVE_RELOAD_MS);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('should not reload on return before 30 idle minutes', () => {
        const { reload } = start();
        awayFor(INACTIVE_RELOAD_MS - 1);
        expect(reload).not.toHaveBeenCalled();
    });

    it('should never reload while the app stays in the foreground', () => {
        const { reload } = start();
        clock += INACTIVE_RELOAD_MS * 2;
        expect(reload).not.toHaveBeenCalled();
    });

    it('should not reload on return while the record is playing', () => {
        const { audio, reload } = start();
        audio.set(true);
        awayFor(INACTIVE_RELOAD_MS * 2);
        expect(reload).not.toHaveBeenCalled();
    });

    it('should not reload on return while the MV is playing', () => {
        const { video, reload } = start();
        video.set(true);
        awayFor(INACTIVE_RELOAD_MS * 2);
        expect(reload).not.toHaveBeenCalled();
    });

    it('should count idle time from when playback last stopped (pause counts as idle)', () => {
        const { audio, reload } = start();
        clock += 10 * MINUTE_MS;
        audio.set(true);
        clock += 40 * MINUTE_MS;
        audio.set(false);
        awayFor(INACTIVE_RELOAD_MS - 1);
        expect(reload).not.toHaveBeenCalled();
        awayFor(1);
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('should not restart the idle time when one source stops while the other still plays', () => {
        const { audio, video, reload } = start();
        audio.set(true);
        video.set(true);
        clock += 5 * MINUTE_MS;
        audio.set(false);
        clock += 5 * MINUTE_MS;
        video.set(false);
        awayFor(INACTIVE_RELOAD_MS - 1);
        expect(reload).not.toHaveBeenCalled();
    });

    it('should reload when restored from the back-forward cache after 30 idle minutes', () => {
        const { reload } = start();
        clock += INACTIVE_RELOAD_MS;
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
        expect(reload).not.toHaveBeenCalled();
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('should stop listening once stopped', () => {
        const { audio, video, reload, stop } = start();
        stop();
        awayFor(INACTIVE_RELOAD_MS);
        expect(reload).not.toHaveBeenCalled();
        expect(audio.listeners.size).toBe(0);
        expect(video.listeners.size).toBe(0);
    });
});

describe('playbackSource', () => {
    const controller = (status: PlayerSnapshot['playback']['status']) => ({
        subscribe: vi.fn(() => () => undefined),
        getSnapshot: () => ({ playback: { status } }) as PlayerSnapshot,
    });

    it.each([
        ['playing', true],
        ['paused', false],
        ['idle', false],
        ['ended', false],
        ['error', false],
    ] as const)('should treat a record that is %s as playing = %s', (status, playing) => {
        expect(playbackSource(controller(status)).isPlaying()).toBe(playing);
    });

    // B-137：subscribe 轉接要將 listener 原封交俾 controller，並回傳 controller 嘅 unsubscribe
    it('should pass the listener to the controller and hand back its unsubscribe', () => {
        const unsubscribe = vi.fn();
        const source = { ...controller('paused'), subscribe: vi.fn(() => unsubscribe) };
        const listener = vi.fn();
        const off = playbackSource(source).subscribe(listener);
        expect(source.subscribe).toHaveBeenCalledWith(listener);
        off();
        expect(unsubscribe).toHaveBeenCalledOnce();
    });
});

describe('mvSource', () => {
    const controller = (phase: MvSnapshot['phase'], status: MvSnapshot['status']) => ({
        subscribe: vi.fn(() => () => undefined),
        getSnapshot: () => ({ phase, status }) as MvSnapshot,
    });

    it.each([
        ['open', 'playing', true],
        ['open', 'loading', true],
        ['open', 'paused', false],
        ['open', 'error', false],
        ['closing', 'playing', false],
        ['closed', 'paused', false],
    ] as const)('should treat an MV %s and %s as playing = %s', (phase, status, playing) => {
        expect(mvSource(controller(phase, status)).isPlaying()).toBe(playing);
    });

    // B-137：同 playbackSource
    it('should pass the listener to the controller and hand back its unsubscribe', () => {
        const unsubscribe = vi.fn();
        const source = { ...controller('open', 'paused'), subscribe: vi.fn(() => unsubscribe) };
        const listener = vi.fn();
        const off = mvSource(source).subscribe(listener);
        expect(source.subscribe).toHaveBeenCalledWith(listener);
        off();
        expect(unsubscribe).toHaveBeenCalledOnce();
    });
});
