import { leadInMs } from '../components/tonearm/armPose';
import { STALL_NOTICE_MS } from '../config/limits';
import { createAudioEngine } from './audioEngine';
import { createMediaSession } from './mediaSession';
import { createPlaybackController, type PlaybackSource } from './playbackController';
import { asAudio, FakeAudioElement } from './testing/fakeAudioElement';
import { asMetadata, asSession, FakeMediaSession, FakeMetadata } from './testing/fakeMediaSession';

const LEAD_IN_MS = leadInMs(false);
const DURATION_SEC = 200;
const PLAYED_SEC = 30;
const SOURCE: PlaybackSource = {
    albumId: 'room',
    albumTitle: 'ROOM',
    tracks: [1, 2].map((no) => ({
        id: `room-0${no}`,
        title: `Room ${no}`,
        url: `https://media.example/room/0${no}.m4a`,
    })),
    artwork: [],
};

/** 喺 app 入面播（開場行完）、播咗 30 秒、喺 app 入面暫停、鎖機 */
const pausedThenLocked = () => {
    let hidden = false;
    const element = new FakeAudioElement();
    const engine = createAudioEngine(asAudio(element), {
        isHidden: () => hidden,
        onVisible: () => {},
    });
    const session = new FakeMediaSession();
    const controller = createPlaybackController({
        engine,
        random: () => 0,
        reduceMotion: () => false,
        isHidden: () => hidden,
        storage: null,
        session: createMediaSession(asSession(session), asMetadata(FakeMetadata)),
    });
    controller.start(SOURCE, 'room-01');
    vi.advanceTimersByTime(LEAD_IN_MS);
    element.loadMetadata(DURATION_SEC);
    element.advance(PLAYED_SEC);
    controller.toggle();
    hidden = true;
    const snapshot = () => controller.getSnapshot();
    return { element, session, snapshot, controller };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/*
 * T-142（用戶 2026-12-04 iPhone，main 8858bc4）：喺 app 暫停 → 鎖機 → 鎖屏播放：冇聲，鎖屏時間照行；
 * 返 app 時間唔郁、碟照轉。element 報 playing 但時間唔郁 = 冇出聲：碟唔可以轉、鎖屏唔可以當播緊；
 * 鎖屏再㩒播放 = 喺手勢入面重載
 */
describe('playbackController lock-screen play that makes no sound', () => {
    it('should call play() on the element inside the lock-screen handler', () => {
        const { element, session, snapshot } = pausedThenLocked();
        const plays = element.plays.length;
        session.trigger('play');
        expect(element.plays).toHaveLength(plays + 1);
        expect(snapshot().playback.status).toBe('playing');
    });

    // 鎖屏嘅播放：handler 入面第一件事就係 element.play()，先至通知畫面（React）同寫記錄
    it('should start the element before it tells the screen', () => {
        const { element, session, controller } = pausedThenLocked();
        const plays = element.plays.length;
        const seen: number[] = [];
        controller.subscribe(() => seen.push(element.plays.length));
        session.trigger('play');
        expect(seen[0]).toBe(plays + 1);
    });

    it('should stop the disc and show paused on the lock screen when the time does not move', () => {
        const { session, snapshot } = pausedThenLocked();
        session.trigger('play');
        expect(snapshot().audible).toBe(true);
        expect(session.playbackState).toBe('playing');
        vi.advanceTimersByTime(STALL_NOTICE_MS);
        expect(snapshot().audible).toBe(false);
        expect(session.playbackState).toBe('paused');
    });

    it('should reload at the same position when play is pressed again on the lock screen', () => {
        const { element, session } = pausedThenLocked();
        session.trigger('play');
        vi.advanceTimersByTime(STALL_NOTICE_MS);
        const plays = element.plays.length;
        session.trigger('play');
        expect(element.plays).toHaveLength(plays + 1);
        element.loadMetadata(DURATION_SEC);
        expect(element.currentTime).toBe(PLAYED_SEC);
    });

    it('should spin the disc and show playing again once the time moves', () => {
        const { element, session, snapshot } = pausedThenLocked();
        session.trigger('play');
        vi.advanceTimersByTime(STALL_NOTICE_MS);
        element.advance(1);
        expect(snapshot().audible).toBe(true);
        expect(session.playbackState).toBe('playing');
    });
});

// S-352 C3：開場（唱臂行緊、未落針）時鎖屏㩒播放：唔好叫 engine.play()（會即刻落針），等開場行完先出聲
describe('playbackController lock-screen play during the lead-in', () => {
    it('should leave the landing to the lead-in', () => {
        const element = new FakeAudioElement();
        const engine = createAudioEngine(asAudio(element), {
            isHidden: () => false,
            onVisible: () => {},
        });
        const session = new FakeMediaSession();
        const controller = createPlaybackController({
            engine,
            random: () => 0,
            reduceMotion: () => false,
            isHidden: () => false,
            storage: null,
            session: createMediaSession(asSession(session), asMetadata(FakeMetadata)),
        });
        controller.start(SOURCE, 'room-01');
        const plays = element.plays.length;
        session.trigger('play');
        expect(element.plays).toHaveLength(plays);
        expect(controller.getSnapshot().audible).toBe(false);
        vi.advanceTimersByTime(LEAD_IN_MS);
        expect(element.plays).toHaveLength(plays + 1);
        expect(controller.getSnapshot().audible).toBe(true);
    });
});
