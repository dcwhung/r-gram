/*
 * 同步建立歌曲用指定歌號新增（tracks/insertNumbered.ts；D61、backlog B-082 ①）：先試 `<albumId>-<NN>`，
 * 已經有人用（舊歌改過歌號）就用 `<albumId>-<6 位隨機細楷英數>`（tracks/ids.ts），隨機 id 撞咗再試
 */
import { env } from 'cloudflare:test';
import { insertNumbered, type NewTrack } from '../src/tracks/insertNumbered';
import { TRACK_ID_SUFFIX_CHARS, newTrackId } from '../src/tracks/ids';
import { insertAlbum, insertTrack } from './albumFixtures';

const ALBUM_ID = 'apollo-18';
const RANDOM_ID = new RegExp(`^${ALBUM_ID}-[a-z0-9]{${TRACK_ID_SUFFIX_CHARS}}$`);
/** 隨機 byte 全部係 0 → 後綴全部係字母表第一個字 */
const ZERO_ID = `${ALBUM_ID}-${'a'.repeat(TRACK_ID_SUFFIX_CHARS)}`;

const track = (): NewTrack => ({
    db: env.DB,
    albumId: ALBUM_ID,
    song: { title: '新歌', credits: null, lyrics: null },
    lyrics: null,
});

beforeEach(async () => {
    await insertAlbum(ALBUM_ID, 0);
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('newTrackId', () => {
    it('should add six random lower-case letters or digits to the album id', () => {
        const ids = Array.from({ length: 20 }, () => newTrackId(ALBUM_ID));
        ids.forEach((id) => expect(id).toMatch(RANDOM_ID));
        expect(new Set(ids).size).toBeGreaterThan(1);
    });
});

describe('insertNumbered', () => {
    it('should use the album id and the two-digit number first', async () => {
        expect(await insertNumbered(track(), 5)).toMatchObject({ id: `${ALBUM_ID}-05`, no: 5 });
    });

    it('should fall back to a random id when the numbered id is taken by another number', async () => {
        await insertTrack(`${ALBUM_ID}-05`, ALBUM_ID, 7);
        const row = await insertNumbered(track(), 5);
        expect(row).toMatchObject({ id: expect.stringMatching(RANDOM_ID), no: 5 });
    });

    it('should answer numberTaken when the number is already used', async () => {
        await insertTrack('other-id', ALBUM_ID, 5);
        expect(await insertNumbered(track(), 5)).toBe('numberTaken');
    });

    it('should give up with the database error after the random ids keep clashing', async () => {
        await insertTrack(`${ALBUM_ID}-05`, ALBUM_ID, 7);
        await insertTrack(ZERO_ID, ALBUM_ID, 8);
        vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => array);
        await expect(insertNumbered(track(), 5)).rejects.toThrow('UNIQUE constraint failed');
    });
});
