/*
 * migrations/0003_reread_song_texts_for_spacers.sql（T-136，擁有人決定 2026-12-03：有時間標記嘅歌詞嘅空行喺弧線佔一行）：
 * 清走 tracks.text_source_etag，下一次同步重新讀每個歌曲文字檔，歌詞 JSON 多咗 spacer（新內容 hash = 新檔名），
 * catalog 重新生成指住新檔，舊檔等 catalog 生成成功先刪；同步照舊唔寫、唔刪媒體 bucket。文字全部係佔位
 */
import { env } from 'cloudflare:test';
import { api } from './albumFixtures';
import { liveDocument } from './catalogFixtures';
import {
    FOLDER,
    mediaWith,
    putKomorebi,
    putMedia,
    recordedMedia,
    syncFolder,
    type Loose,
} from './syncFixtures';
import { LYRICS_PREFIX, lyricsFile, lyricsFiles, lyricsRow } from './trackFixtures';

const MIGRATION = '0003_reread_song_texts_for_spacers.sql';
const TRACK_05 = 'komorebi-05';
const REBUILD = '/api/catalog/rebuild';

/** 有時間標記嘅歌詞：兩段空行（一段兩行）、「空行 + 只有時間嘅行 + 空行」 */
const TIMED_TEXT = [
    '太平門',
    '曲：作曲者甲',
    '',
    '[00:01.00]第一句',
    '',
    '',
    '[00:05.00]第二句',
    '',
    '[00:08.00]',
    '',
    '[00:09.00]第三句',
].join('\n');

/** 舊 parser（空行全部唔要）寫嘅歌詞 JSON */
const OLD_JSON = {
    synced: true,
    lines: [
        { t: 1_000, text: '第一句' },
        { t: 5_000, text: '第二句' },
        { t: 8_000, text: '' },
        { t: 9_000, text: '第三句' },
    ],
};
const OLD_JSON_NAME = '0123456789abcdef.json';

const NEW_LINES = [
    { t: 1_000, text: '第一句' },
    { t: 5_000, text: '', gap: true },
    { t: 5_000, text: '第二句' },
    { t: 8_000, text: '' },
    { t: 9_000, text: '第三句' },
];

const OLD_LYRICS = 'UPDATE lyrics SET json_name = ?, line_count = ? WHERE track_id = ?';

/** D1、R2 同 catalog.json 變返舊 parser 匯入嘅樣（第 5 首）：歌詞 JSON 冇 spacer，catalog 指住舊檔 */
const storeOldImport = async () => {
    await env.CATALOG.delete(`${LYRICS_PREFIX}${(await lyricsRow(TRACK_05))?.json_name}`);
    await env.CATALOG.put(`${LYRICS_PREFIX}${OLD_JSON_NAME}`, JSON.stringify(OLD_JSON));
    await env.DB.prepare(OLD_LYRICS).bind(OLD_JSON_NAME, OLD_JSON.lines.length, TRACK_05).run();
    await api('POST', REBUILD);
};

/** 同 `wrangler d1 migrations apply` 一樣嘅 SQL（vitest.config.ts 用 readD1Migrations() 讀 migrations/） */
const applyMigration = async () => {
    const migration = env.TEST_MIGRATIONS.find(({ name }) => name === MIGRATION);
    if (!migration) throw new Error(`${MIGRATION} is missing`);
    await env.DB.batch(migration.queries.map((query) => env.DB.prepare(query)));
};

const allTracks = async () =>
    (await env.DB.prepare('SELECT * FROM tracks ORDER BY id').all<Loose>()).results;

/** catalog.json 入面第 5 首嘅歌詞檔名 */
const catalogLyrics = async () =>
    (await liveDocument())?.albums[0]?.tracks.find(({ id }) => id === TRACK_05)?.lyrics;

beforeEach(async () => {
    await putKomorebi();
    await putMedia('05 太平門.txt', TIMED_TEXT);
    await syncFolder();
    await storeOldImport();
});

describe('migration 0003: re-read every song text for the lyric spacers', () => {
    it('should start from a catalog that points at the old lyrics file', async () => {
        expect(await catalogLyrics()).toBe(OLD_JSON_NAME);
    });

    it('should be needed: a sync without it does not read unchanged files again', async () => {
        const { bindings, calls } = mediaWith();
        const { body } = await syncFolder(FOLDER, '', bindings);
        expect(body).toMatchObject({ updated: [], unchanged: 5 });
        expect(calls.get).toBeUndefined();
        expect((await lyricsRow(TRACK_05))?.json_name).toBe(OLD_JSON_NAME);
    });

    it('should clear text_source_etag of every track and change nothing else', async () => {
        const before = await allTracks();
        expect(before.filter((row) => row.text_source_etag !== null)).toHaveLength(1);
        await applyMigration();
        const cleared = before.map((row) => ({ ...row, text_source_etag: null }));
        expect(await allTracks()).toEqual(cleared);
    });

    it('should write lyrics with spacers on the next sync without touching the media bucket', async () => {
        await applyMigration();
        const { bindings, puts, calls } = recordedMedia();
        const { status, body } = await syncFolder(FOLDER, '', bindings);
        expect(status).toBe(200);
        expect(body.updated.map(({ no }: Loose) => no)).toEqual([5]);
        const row = await lyricsRow(TRACK_05);
        expect(row).toMatchObject({ synced: 1, line_count: NEW_LINES.length });
        expect(await lyricsFile(row?.json_name as string)).toEqual({
            synced: true,
            lines: NEW_LINES,
        });
        expect(puts).toEqual([]);
        expect(calls.delete).toBeUndefined();
    });

    it('should point the rebuilt catalog at the new file and drop the old one', async () => {
        await applyMigration();
        const { body } = await syncFolder();
        expect(body.catalog).toMatchObject({ ok: true });
        const renamed = (await lyricsRow(TRACK_05))?.json_name;
        expect(renamed).not.toBe(OLD_JSON_NAME);
        expect(await catalogLyrics()).toBe(renamed);
        expect(await lyricsFiles()).toEqual([renamed]);
    });

    it('should read only changed files again after the re-read', async () => {
        await applyMigration();
        await syncFolder();
        const { bindings, calls } = mediaWith();
        const { body } = await syncFolder(FOLDER, '', bindings);
        expect(body).toMatchObject({ updated: [], unchanged: 5 });
        expect(calls.get).toBeUndefined();
    });
});
