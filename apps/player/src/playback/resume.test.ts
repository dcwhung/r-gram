import { RESUME_SAVE_INTERVAL_S } from '../config/limits';
import { RESUME_STORAGE_KEY } from '../config/storageKeys';
import { IDLE_PLAYBACK, type PlaybackState } from './playbackState';
import { clearResume, createResumeWriter, readResume, type ResumeRecord } from './resume';
import { memoryResumeStorage } from './testing/memoryResumeStorage';

const RECORD: ResumeRecord = {
    albumId: 'room',
    trackId: 'room-02',
    positionSec: 42,
    durationSec: 200,
    source: 'album',
};

const playing = (overrides: Partial<PlaybackState> = {}): PlaybackState => ({
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'room',
    trackId: 'room-01',
    ...overrides,
});

const stored = (storage: ReturnType<typeof memoryResumeStorage>) => {
    const raw = storage.items.get(RESUME_STORAGE_KEY);
    return raw === undefined ? undefined : (JSON.parse(raw) as unknown);
};

/* Functional Spec D12；Technical Spec「播放端本機資料」`rgram.resume.v1`：讀取時驗 shape，壞咗當冇 */
describe('readResume', () => {
    it('should read a stored record', () => {
        const storage = memoryResumeStorage({ [RESUME_STORAGE_KEY]: JSON.stringify(RECORD) });
        expect(readResume(storage)).toEqual(RECORD);
    });

    it.each([
        ['nothing stored', undefined],
        ['broken JSON', '{'],
        ['a wrong shape', JSON.stringify({ albumId: 'room' })],
        ['a negative position', JSON.stringify({ ...RECORD, positionSec: -1 })],
        ['an unknown source', JSON.stringify({ ...RECORD, source: 'mv' })],
    ])('should give null for %s', (_, raw) => {
        const storage = memoryResumeStorage(raw === undefined ? {} : { [RESUME_STORAGE_KEY]: raw });
        expect(readResume(storage)).toBeNull();
    });

    it('should give null when storage cannot be read (private mode)', () => {
        const storage = memoryResumeStorage();
        storage.failing = true;
        expect(readResume(storage)).toBeNull();
        expect(readResume(null)).toBeNull();
    });
});

describe('clearResume', () => {
    it('should remove the record and swallow storage errors', () => {
        const storage = memoryResumeStorage({ [RESUME_STORAGE_KEY]: JSON.stringify(RECORD) });
        clearResume(storage);
        expect(storage.items.has(RESUME_STORAGE_KEY)).toBe(false);
        storage.failing = true;
        expect(() => clearResume(storage)).not.toThrow();
    });
});

describe('createResumeWriter', () => {
    it('should remember the loaded disc, track and position', () => {
        const storage = memoryResumeStorage();
        const writer = createResumeWriter(storage);
        writer.note(playing({ positionSec: 3, durationSec: 180 }));
        expect(stored(storage)).toEqual({
            albumId: 'room',
            trackId: 'room-01',
            positionSec: 3,
            durationSec: 180,
            source: 'album',
        });
    });

    // S-297（mutant R7）：載入失敗嘅歌照記住（重開 app 回到佢，D36 ③ 唱臂泊位）；唔會清走
    it('should remember a track that failed to load', () => {
        const storage = memoryResumeStorage();
        const writer = createResumeWriter(storage);
        writer.note(playing({ positionSec: 7 }));
        writer.note(playing({ status: 'error', trackId: 'room-02', positionSec: 0 }));
        expect(stored(storage)).toMatchObject({ trackId: 'room-02', positionSec: 0 });
    });

    it('should mark a track loaded from the Favourites disc', () => {
        const storage = memoryResumeStorage();
        createResumeWriter(storage).note(playing({ albumId: 'favourites' }));
        expect(stored(storage)).toMatchObject({ albumId: 'favourites', source: 'favourites' });
    });

    it('should throttle position writes while the same track plays', () => {
        const storage = memoryResumeStorage();
        const writer = createResumeWriter(storage);
        writer.note(playing({ positionSec: 0 }));
        writer.note(playing({ positionSec: RESUME_SAVE_INTERVAL_S - 1 }));
        expect(stored(storage)).toMatchObject({ positionSec: 0 });
        expect(storage.writes).toBe(1);
        writer.note(playing({ positionSec: RESUME_SAVE_INTERVAL_S }));
        expect(stored(storage)).toMatchObject({ positionSec: RESUME_SAVE_INTERVAL_S });
    });

    it('should write at once when the track or the status changes', () => {
        const storage = memoryResumeStorage();
        const writer = createResumeWriter(storage);
        writer.note(playing({ positionSec: 1 }));
        writer.note(playing({ status: 'paused', pauseReason: 'user', positionSec: 2 }));
        expect(stored(storage)).toMatchObject({ positionSec: 2 });
        writer.note(playing({ trackId: 'room-02', positionSec: 2 }));
        expect(stored(storage)).toMatchObject({ trackId: 'room-02' });
    });

    // B-138：暫停時拖少過 RESUME_SAVE_INTERVAL_S 都要即刻寫；暫停之後嘅位置更新（例如暫停後先到嘅 timeupdate）亦要寫
    it('should write every position change while paused', () => {
        const storage = memoryResumeStorage();
        const writer = createResumeWriter(storage);
        const paused = (positionSec: number) =>
            playing({ status: 'paused', pauseReason: 'user', positionSec });
        writer.note(playing({ positionSec: 4 }));
        writer.note(paused(4.1));
        writer.note(paused(4.7));
        expect(stored(storage)).toMatchObject({ positionSec: 4.7 });
        writer.note(paused(6));
        expect(stored(storage)).toMatchObject({ positionSec: 6 });
        const writes = storage.writes;
        writer.note(paused(6));
        expect(storage.writes).toBe(writes);
    });

    // D99 ③：播完之後唔記低，重開 app = 未揀歌
    it('should forget the record when the last track ended and stay forgotten', () => {
        const storage = memoryResumeStorage();
        const writer = createResumeWriter(storage);
        writer.note(playing({ positionSec: 10 }));
        writer.note(playing({ status: 'ended', positionSec: 180 }));
        expect(storage.items.has(RESUME_STORAGE_KEY)).toBe(false);
        writer.note(IDLE_PLAYBACK);
        expect(storage.items.has(RESUME_STORAGE_KEY)).toBe(false);
    });

    it('should forget the record when the disc is put down', () => {
        const storage = memoryResumeStorage();
        const writer = createResumeWriter(storage);
        writer.note(playing());
        writer.note(IDLE_PLAYBACK);
        expect(storage.items.has(RESUME_STORAGE_KEY)).toBe(false);
    });

    it('should keep playing when storage cannot be written', () => {
        const storage = memoryResumeStorage();
        storage.failing = true;
        const writer = createResumeWriter(storage);
        expect(() => writer.note(playing())).not.toThrow();
        expect(() => createResumeWriter(null).note(playing())).not.toThrow();
    });
});
