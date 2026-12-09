/*
 * CR-022（T-156；Functional Spec D190–D195；Technical Spec「CR-022 對技術設計的影響」）：類別 `single` 嘅資料夾：
 * 檔名同 `info.txt` 曲目行開頭「年份 序號」、「｜簡介」；歌號 = `info.txt` 次序；以年份 + 序號認歌（改歌號 id 不變）；
 * 冇 `info.txt` = 422 INFO_REQUIRED 乜都唔寫；年份同簡介存 D1、出喺 catalog。內容全部係佔位
 */
import { env } from 'cloudflare:test';
import { api, countOf, json } from './albumFixtures';
import { liveDocument } from './catalogFixtures';
import { confirmRemovals, mediaKey, putMedia, syncFolder, type Loose } from './syncFixtures';
import { saveSongText } from './trackFixtures';

const FOLDER = 'single-01-singles';
const ALBUM = 'singles';

const LINES = [
    '2009 01 幪面超人Climax Jump｜特攝主題曲',
    '2010 01 Color My World｜《太陽計劃2010》主題曲',
    '2014 01 心照一生｜電影《掃毒》主題曲',
];

/** Big5 嘅「單曲」：唔係有效 UTF-8 */
const NOT_UTF8 = new Uint8Array([0xb3, 0xe6, 0xa6, 0xb1, 0x0a]);

const infoOf = (lines: readonly string[]) => ['唱片名稱：單曲', '曲目：', ...lines].join('\n');

const put = (name: string, body: string | Uint8Array = 'media') => putMedia(name, body, FOLDER);

const putSingles = async () => {
    await put('info.txt', infoOf(LINES));
    for (const name of [
        '2009 01 幪面超人Climax Jump.m4a',
        '2010 01 Color My World.m4a',
        '2014 01 心照一生.m4a',
        '2014 01心照一生.mp4',
        '2018 01 逆流之歌.jpg',
    ])
        await put(name);
    await put('2014 01心照一生.txt', '心照一生\n曲：甲\n\n第一句');
};

const rows = async () =>
    (
        await env.DB.prepare(
            'SELECT id, "no", title, year, seq, note, audio_key, mv_key FROM tracks WHERE album_id = ? ORDER BY "no"',
        )
            .bind(ALBUM)
            .all<Loose>()
    ).results;

const sync = () => syncFolder(FOLDER);

describe('POST /api/sync/folders/:folder: single folders (CR-022)', () => {
    it('should number the songs in info.txt order and keep year, sequence and note', async () => {
        await putSingles();
        const { status, body } = await sync();
        expect(status).toBe(200);
        expect(body.checks).toEqual([]);
        expect(await rows()).toEqual([
            {
                id: 'singles-01',
                no: 1,
                title: '幪面超人Climax Jump',
                year: 2009,
                seq: 1,
                note: '特攝主題曲',
                audio_key: mediaKey('2009 01 幪面超人Climax Jump.m4a', FOLDER),
                mv_key: null,
            },
            expect.objectContaining({ id: 'singles-02', no: 2, year: 2010, seq: 1 }),
            expect.objectContaining({
                id: 'singles-03',
                no: 3,
                title: '心照一生',
                mv_key: mediaKey('2014 01心照一生.mp4', FOLDER),
            }),
        ]);
    });

    it('should refuse a single folder without info.txt with 422 and write nothing', async () => {
        await put('2009 01 幪面超人Climax Jump.m4a');
        const { status, body } = await sync();
        expect(status).toBe(422);
        expect(body.error).toMatchObject({ code: 'INFO_REQUIRED', message: expect.any(String) });
        expect(await countOf('albums')).toBe(0);
        expect(await countOf('tracks')).toBe(0);
    });

    // B-126：QA probe（CR-022）：唔係 UTF-8 嘅 info.txt = 用唔到 = 422，乜都唔寫
    it('should refuse a single folder whose info.txt is not UTF-8 with 422 and write nothing', async () => {
        await put('2009 01 幪面超人Climax Jump.m4a');
        await put('info.txt', NOT_UTF8);
        const { status, body } = await sync();
        expect(status).toBe(422);
        expect(body.error).toMatchObject({ code: 'INFO_REQUIRED' });
        expect(await countOf('albums')).toBe(0);
        expect(await countOf('tracks')).toBe(0);
    });

    it('should keep the ids when a line is inserted and move the numbers', async () => {
        await putSingles();
        await sync();
        await put('info.txt', infoOf([LINES[0]!, '2012 01 鬼叫你窮｜片頭曲', ...LINES.slice(1)]));
        const { status, body } = await sync();
        expect(status).toBe(200);
        expect(body.failed).toEqual([]);
        expect((await rows()).map(({ id, no, title }) => [id, no, title])).toEqual([
            ['singles-01', 1, '幪面超人Climax Jump'],
            [expect.any(String), 2, '鬼叫你窮'],
            ['singles-02', 3, 'Color My World'],
            ['singles-03', 4, '心照一生'],
        ]);
        expect(body.catalog).toMatchObject({ ok: true });
    });

    it('should swap two songs when their lines swap', async () => {
        await putSingles();
        await sync();
        await put('info.txt', infoOf([LINES[1]!, LINES[0]!, LINES[2]!]));
        const { body } = await sync();
        expect(body.failed).toEqual([]);
        expect((await rows()).map(({ id, no }) => [id, no])).toEqual([
            ['singles-02', 1],
            ['singles-01', 2],
            ['singles-03', 3],
        ]);
    });

    // B-126：QA probe：三行輪換（每首都要搬），id 不變
    it('should keep the ids when three lines rotate', async () => {
        await putSingles();
        await sync();
        await put('info.txt', infoOf([LINES[2]!, LINES[0]!, LINES[1]!]));
        const { body } = await sync();
        expect(body.failed).toEqual([]);
        expect(body.pendingRemovals).toEqual([]);
        expect((await rows()).map(({ id, no }) => [id, no])).toEqual([
            ['singles-03', 1],
            ['singles-01', 2],
            ['singles-02', 3],
        ]);
    });

    // B-126：QA probe：刪中間一行（連音檔）→ 列為待移除 → 確認移除成功，其餘歌號跟 info.txt
    it('should remove a song once its middle line and file are gone and the removal is confirmed', async () => {
        await putSingles();
        await sync();
        await put('info.txt', infoOf([LINES[0]!, LINES[2]!]));
        await env.MEDIA.delete(mediaKey('2010 01 Color My World.m4a', FOLDER));
        const { body } = await sync();
        expect(body.pendingRemovals).toEqual([
            expect.objectContaining({ kind: 'track', trackId: 'singles-02' }),
        ]);
        const confirmed = await confirmRemovals(body.pendingRemovals);
        expect(confirmed.body.results).toEqual([expect.objectContaining({ ok: true })]);
        expect((await rows()).map(({ id, no }) => [id, no])).toEqual([
            ['singles-01', 1],
            ['singles-03', 2],
        ]);
    });

    it('should list a song whose year changed for removal and add the new one', async () => {
        await putSingles();
        await sync();
        await put('info.txt', infoOf(['2008 01 幪面超人Climax Jump', ...LINES.slice(1)]));
        const { status, body } = await sync();
        expect(status).toBe(200);
        expect(body.failed).toEqual([]);
        expect(body.pendingRemovals).toEqual([
            expect.objectContaining({ kind: 'track', trackId: 'singles-01' }),
        ]);
        const [first] = await rows();
        expect(first).toMatchObject({ no: 1, year: 2008 });
        expect(first?.id).not.toBe('singles-01');
    });

    // review W-094：確認移除時按「年份 + 序號」再對 info.txt（待移除嘅歌已經搬咗去暫用歌號）
    it('should keep a song whose line came back before the removal was confirmed', async () => {
        await putSingles();
        await sync();
        await put('info.txt', infoOf(['2008 01 幪面超人Climax Jump', ...LINES.slice(1)]));
        const { body } = await sync();
        await put('info.txt', infoOf(LINES));
        const confirmed = await confirmRemovals(body.pendingRemovals);
        expect(confirmed.body.results).toEqual([
            expect.objectContaining({ ok: false, code: 'STILL_PRESENT' }),
        ]);
        expect((await rows()).map(({ id }) => id)).toContain('singles-01');
    });

    it('should put year and note on single tracks in the catalog only', async () => {
        await putSingles();
        await sync();
        await putMedia('01 a.m4a', 'a', 'album-01-apollo-18');
        await syncFolder('album-01-apollo-18');
        const document = await liveDocument();
        const singles = document?.albums.find(({ id }) => id === ALBUM);
        expect(singles?.tracks[0]).toMatchObject({ year: 2009, note: '特攝主題曲' });
        expect(singles?.tracks[2]).toMatchObject({ year: 2014, note: '電影《掃毒》主題曲' });
        const album = document?.albums.find(({ id }) => id === 'apollo-18');
        expect(album?.tracks[0]).not.toHaveProperty('year');
        expect(album?.tracks[0]).not.toHaveProperty('note');
    });
});

describe('single folders: writing back (CR-022)', () => {
    it('should offer a single-format info.txt template when the file is gone', async () => {
        await putSingles();
        await sync();
        await env.MEDIA.delete(mediaKey('info.txt', FOLDER));
        const body = await json<Loose>(await api('GET', `/api/albums/${ALBUM}/info`));
        expect(body.text).toBe(
            [
                '唱片名稱：單曲',
                '曲目：',
                '2009 01 幪面超人Climax Jump｜特攝主題曲',
                '2010 01 Color My World｜《太陽計劃2010》主題曲',
                '2014 01 心照一生｜電影《掃毒》主題曲',
                '',
            ].join('\n'),
        );
    });

    it('should write a new song text named with the year and sequence', async () => {
        await putSingles();
        await sync();
        const response = await saveSongText('singles-02', 'Color My World\n曲：乙\n\n第一句');
        expect(response.status).toBe(200);
        const body = await json<Loose>(response);
        expect(body.key).toBe(mediaKey('2010 01 Color My World.txt', FOLDER));
        expect(body.sync.failed).toEqual([]);
    });

    it('should update the existing song text of a single', async () => {
        await putSingles();
        await sync();
        const response = await saveSongText('singles-03', '心照一生\n曲：丙\n\n改過');
        expect(response.status).toBe(200);
        expect((await json<Loose>(response)).key).toBe(mediaKey('2014 01心照一生.txt', FOLDER));
    });

    // B-081 ⑤：寫咗檔而同步擋住 = 同步嘅錯誤回應，檔照留喺 bucket（下次同步會補返）
    it('should keep a written song text and answer the sync error when the sync refuses it', async () => {
        await putSingles();
        await sync();
        await put('info.txt', NOT_UTF8);
        const text = '心照一生\n曲：丙\n\n改過';
        const response = await saveSongText('singles-03', text);
        expect(response.status).toBe(422);
        expect((await json<Loose>(response)).error).toMatchObject({ code: 'INFO_REQUIRED' });
        const key = mediaKey('2014 01心照一生.txt', FOLDER);
        expect(await (await env.MEDIA.get(key))?.text()).toBe(text);
    });
});
