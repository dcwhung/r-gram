/*
 * 同步寫一首歌（sync/trackStore.ts）：歌詞嘅寫入同刪除跟住寫歌嗰句（`changes() > 0`，backlog B-047 ②）。
 * 讀狀態之後另一個同步先改咗（updated_at 唔同）→ 歌冇改到，歌詞都唔郁
 */
import { env } from 'cloudflare:test';
import { updateSyncedTrack, type TrackLinks } from '../src/sync/trackStore';
import { NOW, insertAlbum, insertLyrics, insertTrack } from './albumFixtures';
import { lyricsRow, trackRow } from './trackFixtures';

const TRACK_ID = 'apollo-18-01';
const STALE = '2026-11-24T00:00:00.000Z';

const LINKS: TrackLinks = {
    title: '一早地下鐵',
    audioKey: null,
    mvKey: null,
    textKey: null,
    year: null,
    seq: null,
    note: null,
};

const NEW_LYRICS = { source: '[00:02.00]新', synced: true, jsonName: 'new.json', lineCount: 1 };

const content = (lyrics: typeof NEW_LYRICS | null) => ({
    credits: null,
    lyrics,
    sourceTag: '"e"#r3',
});

beforeEach(async () => {
    await insertAlbum('apollo-18', 0);
    await insertTrack(TRACK_ID, 'apollo-18', 1);
    await insertLyrics(TRACK_ID);
});

describe('updateSyncedTrack', () => {
    it('should keep the lyrics when the track was changed by someone else first', async () => {
        const current = { id: TRACK_ID, updatedAt: STALE };
        expect(await updateSyncedTrack(env.DB, current, LINKS, content(null))).toBeNull();
        expect(await lyricsRow(TRACK_ID)).toMatchObject({ json_name: `${TRACK_ID}.json` });
    });

    it('should not write new lyrics when the track was changed by someone else first', async () => {
        const current = { id: TRACK_ID, updatedAt: STALE };
        expect(await updateSyncedTrack(env.DB, current, LINKS, content(NEW_LYRICS))).toBeNull();
        expect(await lyricsRow(TRACK_ID)).toMatchObject({ json_name: `${TRACK_ID}.json` });
    });

    it('should delete the lyrics together with the track write', async () => {
        const current = { id: TRACK_ID, updatedAt: NOW };
        expect(await updateSyncedTrack(env.DB, current, LINKS, content(null))).not.toBeNull();
        expect(await lyricsRow(TRACK_ID)).toBeNull();
        expect(await trackRow(TRACK_ID)).toMatchObject({ title: '一早地下鐵' });
    });
});
