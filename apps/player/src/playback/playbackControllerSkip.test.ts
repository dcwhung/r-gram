import { leadInMs } from '../components/tonearm/armPose';
import { PREVIOUS_RESTART_S } from '../config/limits';
import { createAudioEngine } from './audioEngine';
import { createMediaSession } from './mediaSession';
import { createPlaybackController, type PlaybackSource } from './playbackController';
import type { ResumeRecord } from './resume';
import { asAudio, FakeAudioElement } from './testing/fakeAudioElement';
import { asMetadata, asSession, FakeMediaSession, FakeMetadata } from './testing/fakeMediaSession';

const LEAD_IN_MS = leadInMs(false);
const url = (no: number) => `https://media.example/room/0${no}.m4a`;

const SOURCE: PlaybackSource = {
    albumId: 'room',
    albumTitle: 'ROOM',
    tracks: [1, 2, 3].map((no) => ({ id: `room-0${no}`, title: `Room ${no}`, url: url(no) })),
    artwork: [],
};

/** 重開 app：記低第 2 首 31 秒（T-062） */
const SAVED: ResumeRecord = {
    albumId: 'room',
    trackId: 'room-02',
    positionSec: 31,
    durationSec: 200,
    source: 'album',
};

const setup = (random: () => number = () => 0) => {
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
    const state = () => controller.getSnapshot().playback;
    return { element, session, controller, state };
};

/** 播緊第 n 首（開場行完、出咗聲、知道長度） */
const playing = (trackId: string, random?: () => number) => {
    const parts = setup(random);
    parts.controller.start(SOURCE, trackId);
    vi.advanceTimersByTime(LEAD_IN_MS);
    parts.element.loadMetadata(200);
    return parts;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/* T-140（CR-018 D166；用戶 2026-12-04 答 U-32）：碟面上下撥同鍵盤用 peekSkip／skip */
describe('playbackController peekSkip', () => {
    it('should tell the target without changing anything', () => {
        const { controller, element } = playing('room-02');
        const before = controller.getSnapshot();
        const plays = element.plays.length;
        expect(controller.peekSkip(1)).toEqual({ kind: 'track', trackId: 'room-03' });
        expect(controller.peekSkip(-1)).toEqual({ kind: 'track', trackId: 'room-01' });
        expect(controller.getSnapshot()).toBe(before);
        expect(element.plays).toHaveLength(plays);
    });

    it('should have no target with nothing loaded or after the last track in order mode', () => {
        expect(setup().controller.peekSkip(1)).toBeNull();
        expect(playing('room-03').controller.peekSkip(1)).toBeNull();
    });

    it('should restart once more than 3 seconds have played', () => {
        const { controller, element } = playing('room-02');
        element.advance(PREVIOUS_RESTART_S + 1);
        expect(controller.peekSkip(-1)).toEqual({ kind: 'restart' });
    });
});

describe('playbackController skip while playing', () => {
    it('should change to the target track and keep playing', () => {
        const { controller, element, session, state } = playing('room-02');
        const target = controller.peekSkip(1);
        if (target) controller.skip(target);
        expect(state()).toMatchObject({ status: 'playing', trackId: 'room-03' });
        expect(element.plays.at(-1)).toEqual({ src: url(3), muted: false });
        expect(session.metadata).toMatchObject({ title: 'Room 3' });
    });

    it('should restart the track from 0:00 and keep playing', () => {
        const { controller, element, state } = playing('room-02');
        element.advance(PREVIOUS_RESTART_S + 1);
        controller.skip({ kind: 'restart' });
        expect(element.currentTime).toBe(0);
        expect(state()).toMatchObject({ status: 'playing', trackId: 'room-02' });
        expect(element.paused).toBe(false);
    });

    // 隨機：預覽嘅目標就係換去嗰首（新一輪嘅隊列跟目標一齊記低，skip 唔會再抽）
    it('should go to the previewed shuffle target without drawing again', () => {
        const random = vi.fn(() => 0.4);
        const { controller, state } = playing('room-01', random);
        controller.cycleMode();
        controller.cycleMode();
        controller.cycleMode();
        expect(controller.getSnapshot().mode).toBe('shuffle');
        controller.next();
        controller.next();
        const target = controller.peekSkip(1);
        const draws = random.mock.calls.length;
        expect(target?.kind).toBe('track');
        if (target) controller.skip(target);
        expect(random.mock.calls.length).toBe(draws);
        expect(state().trackId).toBe(target?.kind === 'track' ? target.trackId : '');
    });
});

/* review S-350（C3、C9） */
describe('playbackController skip edge cases', () => {
    const SIX: PlaybackSource = {
        ...SOURCE,
        tracks: [1, 2, 3, 4, 5, 6].map((no) => ({
            id: `six-0${no}`,
            title: `Six ${no}`,
            url: url(no),
        })),
    };

    // C3：隨機今輪最後一首撥去下一首：之後嘅新一輪跟預覽嘅隊列，唔會重覆
    it('should carry on with the previewed shuffle round after the swipe without repeats', () => {
        let seed = 0.37;
        const random = () => {
            seed = (seed * 9301 + 0.49297) % 1;
            return seed;
        };
        const { controller, element, state } = setup(random);
        controller.start(SIX, 'six-01');
        vi.advanceTimersByTime(LEAD_IN_MS);
        element.loadMetadata(200);
        controller.cycleMode();
        controller.cycleMode();
        controller.cycleMode();
        for (let step = 0; step < SIX.tracks.length - 1; step += 1) controller.next();
        const target = controller.peekSkip(1);
        if (target) controller.skip(target);
        const round = [state().trackId];
        for (let step = 0; step < SIX.tracks.length - 1; step += 1) {
            controller.next();
            round.push(state().trackId);
        }
        expect(new Set(round).size).toBe(SIX.tracks.length);
    });

    // C9：播完（D99 等緊 3 秒）冇得撥
    it('should have no target once the last track has ended', () => {
        const { controller, element, state } = playing('room-03');
        element.finish();
        expect(state().status).toBe('ended');
        expect(controller.peekSkip(1)).toBeNull();
        expect(controller.peekSkip(-1)).toBeNull();
    });
});

/* 用戶 2026-12-04（U-32 ①）：暫停緊撥 = 換歌但照暫停（0:00、冇聲、唔 playNow）；鎖屏上／下一首照舊開始播 */
describe('playbackController skip while paused', () => {
    it('should change the track but stay paused at 0:00 without sound', () => {
        const { controller, element, session, state } = playing('room-02');
        controller.pause();
        const plays = element.plays.length;
        controller.skip({ kind: 'track', trackId: 'room-03' });
        expect(state()).toMatchObject({
            status: 'paused',
            pauseReason: 'user',
            trackId: 'room-03',
            positionSec: 0,
        });
        expect(element.plays).toHaveLength(plays);
        expect(element.src).toBe(url(3));
        expect(element.paused).toBe(true);
        expect(controller.positionSec).toBe(0);
        expect(session.metadata).toMatchObject({ title: 'Room 3' });
    });

    it('should play the new track from 0:00 on the next tap', () => {
        const { controller, element, state } = playing('room-02');
        controller.pause();
        controller.skip({ kind: 'track', trackId: 'room-01' });
        controller.toggle();
        expect(state()).toMatchObject({ status: 'playing', trackId: 'room-01' });
        expect(element.plays.at(-1)).toEqual({ src: url(1), muted: false });
        expect(element.currentTime).toBe(0);
    });

    it('should restart from 0:00 and stay paused', () => {
        const { controller, element, state } = playing('room-02');
        element.advance(PREVIOUS_RESTART_S + 5);
        controller.pause();
        controller.skip({ kind: 'restart' });
        expect(element.currentTime).toBe(0);
        expect(state().status).toBe('paused');
        expect(element.paused).toBe(true);
    });

    it('should keep starting playback from the lock screen while paused', () => {
        const { controller, element, state } = playing('room-02');
        controller.pause();
        controller.next();
        expect(state()).toMatchObject({ status: 'playing', trackId: 'room-03' });
        expect(element.paused).toBe(false);
    });
});

/* D158、U-32 ③（backlog B-116）：重開 app 泊位（記低 31 秒，未播）= 上一首係重頭播起；撥同鎖屏一樣 */
describe('playbackController previous after a reopen', () => {
    const reopened = () => {
        const parts = setup();
        parts.controller.restore(SOURCE, SAVED);
        return parts;
    };

    it('should restart the saved track, not go back, from the lock screen', () => {
        const { controller, session, state } = reopened();
        session.trigger('previoustrack');
        expect(state()).toMatchObject({ trackId: 'room-02', positionSec: 0, status: 'paused' });
        expect(controller.positionSec).toBe(0);
    });

    it('should offer a restart to the swipe and keep the track parked at 0:00', () => {
        const { controller, element, state } = reopened();
        const target = controller.peekSkip(-1);
        expect(target).toEqual({ kind: 'restart' });
        if (target) controller.skip(target);
        expect(state()).toMatchObject({
            trackId: 'room-02',
            positionSec: 0,
            pauseReason: 'restore',
        });
        controller.toggle();
        vi.advanceTimersByTime(LEAD_IN_MS);
        expect(element.src).toBe(url(2));
        expect(element.currentTime).toBe(0);
    });

    it('should park the next track at 0:00 and start it with the lead-in on the next tap', () => {
        const { controller, element, state } = reopened();
        controller.skip({ kind: 'track', trackId: 'room-03' });
        expect(state()).toMatchObject({ status: 'paused', trackId: 'room-03', positionSec: 0 });
        expect(element.plays).toHaveLength(0);
        controller.toggle();
        expect(element.plays.at(-1)).toEqual({ src: url(3), muted: true });
        vi.advanceTimersByTime(LEAD_IN_MS);
        expect(element.currentTime).toBe(0);
        expect(element.muted).toBe(false);
    });
});
