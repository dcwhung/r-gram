import { leadInMs } from '../components/tonearm/armPose';
import { PREVIOUS_RESTART_S } from '../config/limits';
import { createAudioEngine } from './audioEngine';
import { createMediaSession } from './mediaSession';
import { createPlaybackController, type PlaybackSource } from './playbackController';
import { asAudio, FakeAudioElement } from './testing/fakeAudioElement';
import { asMetadata, asSession, FakeMediaSession, FakeMetadata } from './testing/fakeMediaSession';

const LEAD_IN_MS = leadInMs(false);
const url = (album: string, no: number) => `https://media.example/${album}/0${no}.m4a`;
const sourceOf = (album: string, count = 6): PlaybackSource => ({
    albumId: album,
    albumTitle: album.toUpperCase(),
    tracks: Array.from({ length: count }, (_, at) => ({
        id: `${album}-0${at + 1}`,
        title: `${album} ${at + 1}`,
        url: url(album, at + 1),
    })),
    artwork: [],
});
const SIX = sourceOf('six');

/** 隨機播放：由第 1 首開始（開場行完、知道長度）；random 有種子，結果固定 */
const shuffling = () => {
    let seed = 0.21;
    const random = () => {
        seed = (seed * 9301 + 0.49297) % 1;
        return seed;
    };
    const element = new FakeAudioElement();
    const engine = createAudioEngine(asAudio(element), {
        isHidden: () => false,
        onVisible: () => {},
    });
    const session = new FakeMediaSession();
    const controller = createPlaybackController({
        engine,
        random,
        reduceMotion: () => false,
        isHidden: () => false,
        storage: null,
        session: createMediaSession(asSession(session), asMetadata(FakeMetadata)),
    });
    controller.start(SIX, 'six-01');
    vi.advanceTimersByTime(LEAD_IN_MS);
    element.loadMetadata(200);
    controller.cycleMode();
    controller.cycleMode();
    controller.cycleMode();
    const state = () => controller.getSnapshot().playback;
    return { element, session, controller, state };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/* T-141（設計稿第 24 版補一 A；用戶 2026-12-04） */
describe('playbackController shuffle history', () => {
    // ②：上一首 = 啱啱播過嗰首；再撥向上返返嚟
    it('should go back to the track played before and forward again to the one left', () => {
        const { controller, state } = shuffling();
        expect(controller.getSnapshot().mode).toBe('shuffle');
        controller.next();
        const second = state().trackId;
        controller.next();
        const third = state().trackId;
        const back = controller.peekSkip(-1);
        expect(back).toEqual({ kind: 'track', trackId: second });
        if (back) controller.skip(back);
        expect(state().trackId).toBe(second);
        expect(controller.peekSkip(1)).toEqual({ kind: 'track', trackId: third });
        expect(controller.peekSkip(-1)).toEqual({ kind: 'track', trackId: 'six-01' });
    });

    // ③：隨機之後第一首（冇歷史）3 秒內 = 無反應；> 3 秒 = 重頭播起
    it('should have no previous right after shuffle was turned on', () => {
        const { controller, element } = shuffling();
        expect(controller.peekSkip(-1)).toBeNull();
        element.advance(PREVIOUS_RESTART_S + 1);
        expect(controller.peekSkip(-1)).toEqual({ kind: 'restart' });
    });

    // 鎖屏上一首（PM 預設）：跟同一份歷史
    it('should follow the history from the lock screen too', () => {
        const { controller, session, state } = shuffling();
        controller.next();
        const second = state().trackId;
        controller.next();
        session.trigger('previoustrack');
        expect(state().trackId).toBe(second);
    });

    // PM 預設（U-33 🅰️）：鎖屏冇「無反應」：冇歷史 = 重頭播起（0:00）
    it('should restart from the lock screen without a history', () => {
        const { session, state, element } = shuffling();
        element.advance(1);
        session.trigger('previoustrack');
        expect(state()).toMatchObject({ trackId: 'six-01', status: 'playing' });
        expect(element.currentTime).toBe(0);
    });

    // S-351（Q14）：鎖屏上一首（隨機）播咗 > 3 秒 = 重頭播起，有歷史都係（D110）
    it('should restart from the lock screen after 3 seconds even with a history', () => {
        const { controller, session, state, element } = shuffling();
        controller.next();
        const second = state().trackId;
        vi.advanceTimersByTime(LEAD_IN_MS);
        element.loadMetadata(200);
        element.advance(PREVIOUS_RESTART_S + 1);
        session.trigger('previoustrack');
        expect(state().trackId).toBe(second);
        expect(element.currentTime).toBe(0);
    });

    it('should remember a track that ended and moved on by itself', () => {
        const { controller, element, state } = shuffling();
        element.finish();
        expect(state().trackId).not.toBe('six-01');
        expect(controller.peekSkip(-1)).toEqual({ kind: 'track', trackId: 'six-01' });
    });

    // ⑤：喺弧線歌單揀歌 = 而家嗰首入歷史
    it('should count a pick from the arc list as a play', () => {
        const { controller, state } = shuffling();
        controller.start(SIX, 'six-05');
        vi.advanceTimersByTime(LEAD_IN_MS);
        expect(state().trackId).toBe('six-05');
        expect(controller.peekSkip(-1)).toEqual({ kind: 'track', trackId: 'six-01' });
        expect(controller.peekSkip(1)).not.toEqual({ kind: 'track', trackId: 'six-05' });
    });

    // ⑤：轉模式、播另一隻碟由零開始
    it('should forget the history when shuffle is toggled or another disc starts', () => {
        const { controller } = shuffling();
        controller.next();
        controller.cycleMode();
        controller.cycleMode();
        controller.cycleMode();
        controller.cycleMode();
        expect(controller.getSnapshot().mode).toBe('shuffle');
        expect(controller.peekSkip(-1)).toBeNull();
        controller.next();
        controller.start(sourceOf('other'), 'other-01');
        vi.advanceTimersByTime(LEAD_IN_MS);
        expect(controller.peekSkip(-1)).toBeNull();
    });

    // ④：預覽要嘅真正次序：上面歷史（最近嗰首最貼近）、下面隨機隊列；唔係隨機 = null
    it('should tell the real order around the current track', () => {
        const { controller, state } = shuffling();
        controller.next();
        const second = state().trackId;
        controller.next();
        const order = controller.getSnapshot().sequence;
        expect(order?.history).toEqual(['six-01', second]);
        expect(order?.upcoming[0]).toEqual(
            (controller.peekSkip(1) as { trackId: string } | null)?.trackId,
        );
        expect(order?.upcoming).not.toContain(state().trackId);
        controller.cycleMode();
        expect(controller.getSnapshot().sequence).toBeNull();
    });
});
