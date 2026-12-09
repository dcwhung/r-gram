/*
 * W-076 方案 A（backlog B-098 ①）：tracks.text_source_etag 記 ETag + 歌曲文字規則版本（songTextSourceTag()）。
 * 2026-12-09 之前寫低嘅值（淨 ETag）同舊版本嘅值都當過期：下一次同步重新讀一次，之後照舊唔再讀；
 * 以後改 parser 規則只係加 SONG_TEXT_RULES_VERSION，唔使再加 migration 清 ETag。文字全部係佔位，唔係真資料
 */
import { SONG_TEXT_RULES_VERSION, songTextSourceTag } from '@r-gram/catalog';
import { env } from 'cloudflare:test';
import {
    FOLDER,
    mediaKey,
    mediaWith,
    putKomorebi,
    putMedia,
    recordedMedia,
    syncFolder,
    type Loose,
} from './syncFixtures';
import { lyricsFiles, lyricsRow, trackRow } from './trackFixtures';

const TRACK_05 = 'komorebi-05';
const TRACK_01 = 'komorebi-01';
const TEXT_05 = '05 太平門.txt';
const TEXT_01 = '01 下一位參賽者.txt';
const TEXTS: readonly (readonly [string, string])[] = [
    [TRACK_05, TEXT_05],
    [TRACK_01, TEXT_01],
];

const SET_SOURCE = 'UPDATE tracks SET text_source_etag = ? WHERE id = ?';

const etagOf = async (name: string) => (await env.MEDIA.head(mediaKey(name)))?.httpEtag ?? '';

/** 兩首有文字檔嘅歌嘅 text_source_etag 改做 `valueOf(R2 ETag)` */
const storeSources = async (valueOf: (etag: string) => string) => {
    const statements = await Promise.all(
        TEXTS.map(async ([id, name]) =>
            env.DB.prepare(SET_SOURCE).bind(valueOf(await etagOf(name)), id),
        ),
    );
    await env.DB.batch(statements);
};

const contentOf = async (id: string) => {
    const { composer, lyricist, arranger, producer, title } = (await trackRow(id)) ?? {};
    // 重新讀一次 = 寫過一次：updated_at 會變，其他唔變
    const lyrics = { ...(await lyricsRow(id)), updated_at: undefined };
    return { title, composer, lyricist, arranger, producer, lyrics };
};

const bothContents = async () => [await contentOf(TRACK_01), await contentOf(TRACK_05)];

beforeEach(async () => {
    await putKomorebi();
    await putMedia(TEXT_01, '下一位參賽者\n曲：作曲者甲\n\n第一句');
    await syncFolder();
});

describe('song text rules version in text_source_etag', () => {
    it('should record the R2 ETag together with the current rules version', async () => {
        const etag = await etagOf(TEXT_05);
        expect((await trackRow(TRACK_05))?.text_source_etag).toBe(songTextSourceTag(etag));
        expect((await trackRow(TRACK_05))?.text_source_etag).not.toBe(etag);
    });

    it('should not read unchanged song texts again under the same rules', async () => {
        const { bindings, calls } = mediaWith();
        const { body } = await syncFolder(FOLDER, '', bindings);
        expect(body).toMatchObject({ updated: [], unchanged: 5 });
        expect(calls.get).toBeUndefined();
    });

    it('should re-read every song text once when the stored value has no rules version', async () => {
        const before = await bothContents();
        const files = await lyricsFiles();
        await storeSources((etag) => etag);
        const { bindings, puts, calls } = recordedMedia();
        const { body } = await syncFolder(FOLDER, '', bindings);
        expect(body.updated.map(({ no }: Loose) => no)).toEqual([1, 5]);
        expect(calls.get).toBe(2);
        // 同一個檔、同一套規則：內容同歌詞 JSON 唔變；同步唔寫返媒體 bucket
        expect(await bothContents()).toEqual(before);
        expect(await lyricsFiles()).toEqual(files);
        expect(puts).toEqual([]);
        const etag = await etagOf(TEXT_05);
        expect((await trackRow(TRACK_05))?.text_source_etag).toBe(songTextSourceTag(etag));
        const again = mediaWith();
        expect((await syncFolder(FOLDER, '', again.bindings)).body).toMatchObject({ updated: [] });
        expect(again.calls.get).toBeUndefined();
    });

    it('should re-read song texts imported under older rules', async () => {
        await storeSources((etag) => songTextSourceTag(etag, SONG_TEXT_RULES_VERSION - 1));
        const { bindings, calls } = mediaWith();
        const { body } = await syncFolder(FOLDER, '', bindings);
        expect(body.updated.map(({ no }: Loose) => no)).toEqual([1, 5]);
        expect(calls.get).toBe(2);
    });
});
