import { leadInMs } from '../components/tonearm/armPose';
import { RESUME_STORAGE_KEY } from '../config/storageKeys';
import { createAudioEngine } from './audioEngine';
import { createMediaSession } from './mediaSession';
import { createPlaybackController, type PlaybackSource } from './playbackController';
import type { ResumeRecord } from './resume';
import { asAudio, FakeAudioElement } from './testing/fakeAudioElement';
import { asMetadata, asSession, FakeMediaSession, FakeMetadata } from './testing/fakeMediaSession';
import { memoryResumeStorage } from './testing/memoryResumeStorage';

const LEAD_IN_MS = leadInMs(false);
const url = (no: number) => `https://media.example/room/0${no}.m4a`;

const SOURCE: PlaybackSource = {
    albumId: 'room',
    albumTitle: 'ROOM',
    tracks: [1, 2, 3].map((no) => ({ id: `room-0${no}`, title: `Room ${no}`, url: url(no) })),
    artwork: [],
};

const SAVED: ResumeRecord = {
    albumId: 'room',
    trackId: 'room-02',
    positionSec: 42,
    durationSec: 200,
    source: 'album',
};

const setup = (initial: Record<string, string> = {}, hidden = false) => {
    const element = new FakeAudioElement();
    const engine = createAudioEngine(asAudio(element), {
        isHidden: () => hidden,
        onVisible: () => {},
    });
    const session = new FakeMediaSession();
    const storage = memoryResumeStorage(initial);
    const controller = createPlaybackController({
        engine,
        random: () => 0,
        reduceMotion: () => false,
        isHidden: () => hidden,
        storage,
        session: createMediaSession(asSession(session), asMetadata(FakeMetadata)),
    });
    const state = () => controller.getSnapshot().playback;
    return { element, session, storage, controller, state };
};

const saved = (storage: ReturnType<typeof memoryResumeStorage>) => {
    const raw = storage.items.get(RESUME_STORAGE_KEY);
    return raw === undefined ? undefined : (JSON.parse(raw) as unknown);
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/* Functional Spec D12、D36 ①、D99 ③；Technical Spec `rgram.resume.v1`（T-062） */
describe('playbackController remembers the loaded track', () => {
    it('should save the disc, track and position while playing', () => {
        const { element, storage, controller } = setup();
        controller.start(SOURCE, 'room-02');
        vi.advanceTimersByTime(LEAD_IN_MS);
        element.loadMetadata(200);
        element.advance(30);
        controller.pause();
        expect(saved(storage)).toEqual({
            albumId: 'room',
            trackId: 'room-02',
            positionSec: 30,
            durationSec: 200,
            source: 'album',
        });
    });

    it('should forget it once the last track has ended (D99 ③)', () => {
        const { element, storage, controller } = setup();
        controller.start(SOURCE, 'room-03');
        vi.advanceTimersByTime(LEAD_IN_MS);
        element.loadMetadata(200);
        element.finish();
        expect(storage.items.has(RESUME_STORAGE_KEY)).toBe(false);
    });

    it('should read the saved record', () => {
        const { controller } = setup({ [RESUME_STORAGE_KEY]: JSON.stringify(SAVED) });
        expect(controller.saved()).toEqual(SAVED);
    });
});

describe('playbackController restore (D12, D36 ①)', () => {
    it('should load the saved track paused at its position without sound or lock screen', () => {
        const { element, session, controller, state } = setup();
        expect(controller.restore(SOURCE, SAVED)).toBe(true);
        expect(state()).toEqual({
            status: 'paused',
            pauseReason: 'restore',
            albumId: 'room',
            trackId: 'room-02',
            positionSec: 42,
            durationSec: 200,
        });
        expect(element.plays).toHaveLength(0);
        expect(element.src).toBe('');
        expect(session.metadata).toBeNull();
        expect(session.playbackState).toBe('none');
    });

    it('should not restore a track that is no longer in the source', () => {
        const { controller, state } = setup();
        expect(controller.restore(SOURCE, { ...SAVED, trackId: 'room-09' })).toBe(false);
        expect(state().status).toBe('idle');
    });

    it('should not restore over a track that is already loaded', () => {
        const { controller, state } = setup();
        controller.start(SOURCE, 'room-01');
        expect(controller.restore(SOURCE, SAVED)).toBe(false);
        expect(state().trackId).toBe('room-01');
    });

    it('should play from the saved position with the full lead-in on the first tap', () => {
        const { element, session, controller, state } = setup();
        controller.restore(SOURCE, SAVED);
        controller.toggle();
        expect(state()).toMatchObject({ status: 'playing', trackId: 'room-02', positionSec: 42 });
        expect(element.plays).toEqual([{ src: url(2), muted: true }]);
        expect(session.metadata).toMatchObject({ title: 'Room 2' });
        vi.advanceTimersByTime(LEAD_IN_MS);
        expect(element.currentTime).toBe(42);
        expect(element.paused).toBe(false);
        expect(element.muted).toBe(false);
    });

    // S-296：落針期間（metadata 未到）進度圈唔好跌返 0，本機記錄亦唔好寫成冇長度
    it('should keep the known length from the first tap until the metadata comes', () => {
        const { storage, controller, state } = setup();
        controller.restore(SOURCE, SAVED);
        controller.toggle();
        expect(state()).toMatchObject({ positionSec: 42, durationSec: 200 });
        expect(saved(storage)).toMatchObject({ positionSec: 42, durationSec: 200 });
    });

    // S-297（mutant R15）：數據未到已經落針（預備未完）：由記低嘅位置出聲，唔係由 0
    it('should land at the saved position when the needle drops before the data comes', () => {
        const { element, controller } = setup();
        element.playMode = 'hold';
        controller.restore(SOURCE, SAVED);
        controller.toggle();
        vi.advanceTimersByTime(LEAD_IN_MS);
        element.resolvePlay();
        expect(element.currentTime).toBe(42);
        expect(element.paused).toBe(false);
        expect(element.muted).toBe(false);
    });

    // S-297（mutant R14）：畫面隱藏時冇開場、即刻出聲：長度未到就記住位置，metadata 到咗先跳過去
    it('should seek to the saved position when it plays at once while hidden', () => {
        const { element, controller } = setup({}, true);
        controller.restore(SOURCE, SAVED);
        controller.toggle();
        expect(element.plays).toEqual([{ src: url(2), muted: false }]);
        element.loadMetadata(200);
        expect(element.currentTime).toBe(42);
    });

    // W-085（T-135）：歌詞跟 positionSec 捲；引擎未有 src（泊位）同開場期間都要係記低嘅位置，唔係 0
    it('should report the saved position while parked and during the lead-in', () => {
        const { element, controller } = setup();
        controller.restore(SOURCE, SAVED);
        expect(controller.positionSec).toBe(42);
        controller.toggle();
        expect(controller.positionSec).toBe(42);
        vi.advanceTimersByTime(LEAD_IN_MS);
        element.advance(1);
        expect(controller.positionSec).toBe(43);
    });

    it('should still start from the saved position after the MV was opened and closed', () => {
        const { element, controller, state } = setup();
        controller.restore(SOURCE, SAVED);
        controller.pauseFor('mv');
        expect(state()).toMatchObject({ status: 'paused', pauseReason: 'restore' });
        controller.resume();
        vi.advanceTimersByTime(LEAD_IN_MS);
        expect(element.src).toBe(url(2));
        expect(element.currentTime).toBe(42);
        expect(element.paused).toBe(false);
    });
});
