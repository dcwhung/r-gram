/*
 * migrations/0004_single_track_fields.sql（CR-022 review C-003）：CR-022 之前同步過嘅 single 資料夾，舊 parser 唔識
 * 「年份 序號」曲目行，但 albums.info_etag 已經記低 → 新 code 當 info.txt 冇改、唔再讀。0004 清走 single 專輯嘅
 * info_etag，下一次同步重讀 info.txt、按歌名認返舊歌（id 不變）、補年份、序號、簡介。內容全部係佔位
 */
import { env } from 'cloudflare:test';
import { mediaKey, putMedia, syncFolder, type Loose } from './syncFixtures';

const MIGRATION = '0004_single_track_fields.sql';
const FOLDER = 'single-01-singles';
const ALBUM = 'singles';
const OTHER = 'ep-01-hello';

const put = (folder: string, name: string, body = 'media') => putMedia(name, body, folder);

const putFolders = async () => {
    await put(
        FOLDER,
        'info.txt',
        ['唱片名稱：單曲', '曲目：', '2009 01 幪面超人｜主題曲', '2010 01 Color My World'].join(
            '\n',
        ),
    );
    await put(FOLDER, '2009 01 幪面超人.m4a');
    await put(FOLDER, '2010 01 Color My World.m4a');
    await put(OTHER, 'info.txt', ['唱片名稱：Hello', '曲目：', '01. Hello'].join('\n'));
    await put(OTHER, '01 Hello.m4a');
};

/** D1 變返 CR-022 之前嘅樣：歌冇年份、序號、簡介，info_etag 照記低 */
const storeLegacyImport = () =>
    env.DB.prepare('UPDATE tracks SET year = NULL, seq = NULL, note = NULL').run();

/** 只行 0004 入面嘅 UPDATE（加欄、index 已經由 applyMigrations 套咗） */
const applyReread = async () => {
    const migration = env.TEST_MIGRATIONS.find(({ name }) => name === MIGRATION);
    if (!migration) throw new Error(`${MIGRATION} is missing`);
    const updates = migration.queries.filter((query) => /\bUPDATE\s+albums\b/i.test(query));
    if (updates.length === 0) throw new Error(`${MIGRATION} clears no info_etag`);
    await env.DB.batch(updates.map((query) => env.DB.prepare(query)));
};

const etags = async () =>
    (await env.DB.prepare('SELECT id, info_etag FROM albums ORDER BY id').all<Loose>()).results.map(
        ({ id, info_etag }) => ({ id, read: info_etag !== null }),
    );

const singleRows = async () =>
    (
        await env.DB.prepare(
            'SELECT id, "no", year, seq, note, audio_key FROM tracks WHERE album_id = ? ORDER BY "no"',
        )
            .bind(ALBUM)
            .all<Loose>()
    ).results;

beforeEach(async () => {
    await putFolders();
    await syncFolder(FOLDER);
    await syncFolder(OTHER);
    await storeLegacyImport();
});

describe('migration 0004: re-read info.txt of single folders synced before CR-022', () => {
    it('should be needed: without it the unchanged info.txt is not read again', async () => {
        const { body } = await syncFolder(FOLDER);
        expect(body.pendingRemovals).not.toEqual([]);
    });

    it('should clear info_etag of single albums only', async () => {
        await applyReread();
        expect(await etags()).toEqual([
            { id: 'hello', read: true },
            { id: ALBUM, read: false },
        ]);
    });

    it('should match the old songs again on the next sync, keeping ids and audio', async () => {
        await applyReread();
        const { status, body } = await syncFolder(FOLDER);
        expect(status).toBe(200);
        expect(body.pendingRemovals).toEqual([]);
        expect(await singleRows()).toEqual([
            {
                id: 'singles-01',
                no: 1,
                year: 2009,
                seq: 1,
                note: '主題曲',
                audio_key: mediaKey('2009 01 幪面超人.m4a', FOLDER),
            },
            {
                id: 'singles-02',
                no: 2,
                year: 2010,
                seq: 1,
                note: null,
                audio_key: mediaKey('2010 01 Color My World.m4a', FOLDER),
            },
        ]);
    });
});
