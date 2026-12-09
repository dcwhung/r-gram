/*
 * 單一來源（T-153；Functional Spec CR-021 D183–D186、D188；Technical Spec「CR-021 對技術設計的影響」、API-063）：
 * - 生成 catalog 時，冇自己音檔嘅歌用其他碟同歌名、同類、有音檔嘅歌嘅音檔、歌詞、曲詞編監；MV 跟音檔來源（CR-024），自己有 MV 就用自己嘅，現場歌唔跟
 * - 現場歌嘅歌詞（有時間標記）出 `<name>.plain.json`
 * - GET /api/catalog/sources：引用、搵唔到、多個來源
 */
import { env } from 'cloudflare:test';
import { rebuildCatalog } from '../src/catalog/rebuild';
import { call } from './helpers';
import { api, insertAlbum, insertLyrics, insertTrack } from './albumFixtures';
import { liveDocument } from './catalogFixtures';

const SOURCES = '/api/catalog/sources';

const rebuild = () => rebuildCatalog(env, 'admin@example.com');

const trackOf = async (albumId: string, id: string) => {
    const album = (await liveDocument())?.albums.find((each) => each.id === albumId);
    return album?.tracks.find((each) => each.id === id);
};

/** Apollo 18 有齊；Beaming 7 冇檔；Concert #1 現場版有音檔、冇歌詞；Concert #1 第 25 首係 Bonus Track */
const seed = async () => {
    await insertAlbum('apollo-18', 0, { title: 'Apollo 18' });
    await insertAlbum('beaming', 1, { title: 'Beaming' });
    await insertAlbum('concert', 0, { title: 'Concert #1', category: 'live' });
    await insertAlbum('zoeng-ngaa', 0, { title: '橡芽', category: 'best' });
    await insertTrack('apollo-18-05', 'apollo-18', 5, {
        title: 'Tears',
        audio_key: 'album-01-apollo-18/05 Tears.m4a',
        mv_key: 'album-01-apollo-18/05 Tears.mp4',
        composer: '阿正',
    });
    await insertLyrics('apollo-18-05');
    await insertTrack('beaming-07', 'beaming', 7, { title: 'Tears' });
    await insertTrack('concert-19', 'concert', 19, {
        title: 'Tears',
        audio_key: 'live-01-concert/19 Tears.m4a',
    });
    await insertTrack('concert-25', 'concert', 25, {
        title: '發現號 (Bonus Track)',
        audio_key: 'live-01-concert/25 發現號.m4a',
    });
    await insertLyrics('concert-25');
    await insertTrack('zoeng-ngaa-21', 'zoeng-ngaa', 21, { title: '發現號' });
    await insertTrack('zoeng-ngaa-30', 'zoeng-ngaa', 30, { title: '冇呢首歌' });
};

describe('rebuildCatalog: shared sources (D183, D185)', () => {
    it('should give a song without audio the studio song’s audio, lyrics, credits and MV', async () => {
        await seed();
        await rebuild();
        expect(await trackOf('beaming', 'beaming-07')).toEqual({
            id: 'beaming-07',
            no: 7,
            title: 'Tears',
            credits: { composer: '阿正', lyricist: null, arranger: null, producer: null },
            audio: 'album-01-apollo-18/05 Tears.m4a',
            mv: 'album-01-apollo-18/05 Tears.mp4',
            lyrics: 'apollo-18-05.json',
        });
    });

    it('should take a (Bonus Track) on a live album for a studio song and keep its time marks', async () => {
        await seed();
        await rebuild();
        const track = await trackOf('zoeng-ngaa', 'zoeng-ngaa-21');
        expect(track?.audio).toBe('live-01-concert/25 發現號.m4a');
        expect(track?.lyrics).toBe('concert-25.json');
        expect((await trackOf('concert', 'concert-25'))?.lyrics).toBe('concert-25.json');
    });

    it('should keep a song grey when no source exists', async () => {
        await seed();
        await rebuild();
        expect(await trackOf('zoeng-ngaa', 'zoeng-ngaa-30')).toMatchObject({
            audio: null,
            lyrics: null,
            credits: null,
        });
    });
});

describe('rebuildCatalog: live songs show plain lyrics (D186)', () => {
    it('should give a live song the studio lyrics without time marks', async () => {
        await seed();
        await rebuild();
        const track = await trackOf('concert', 'concert-19');
        expect(track?.audio).toBe('live-01-concert/19 Tears.m4a');
        expect(track?.lyrics).toBe('apollo-18-05.plain.json');
        expect(track?.credits).toEqual({
            composer: '阿正',
            lyricist: null,
            arranger: null,
            producer: null,
        });
    });

    it('should use a (Live) song’s own timed lyrics without time marks', async () => {
        await insertAlbum('we-are', 0, { title: 'We Are RubberBand', category: 'best' });
        await insertTrack('we-are-04', 'we-are', 4, {
            title: '小涼伴 (Live)',
            audio_key: 'best-01-we-are/04 小涼伴.m4a',
        });
        await insertLyrics('we-are-04');
        await rebuild();
        expect((await trackOf('we-are', 'we-are-04'))?.lyrics).toBe('we-are-04.plain.json');
    });

    it('should keep the name of lyrics that have no time marks', async () => {
        await insertAlbum('concert', 0, { category: 'live' });
        await insertTrack('concert-01', 'concert', 1, { audio_key: 'live-01-concert/01 a.m4a' });
        await insertLyrics('concert-01', 0);
        await rebuild();
        expect((await trackOf('concert', 'concert-01'))?.lyrics).toBe('concert-01.json');
    });
});

describe('rebuildCatalog: a studio song with live lyrics (D189)', () => {
    it('should show the live lyrics without time marks', async () => {
        await insertAlbum('apollo-18', 0, { title: 'Apollo 18' });
        await insertAlbum('concert', 0, { title: 'Concert #1', category: 'live' });
        await insertTrack('apollo-18-05', 'apollo-18', 5, {
            title: 'Tears',
            audio_key: 'album-01-apollo-18/05 Tears.m4a',
        });
        await insertTrack('concert-19', 'concert', 19, {
            title: 'Tears',
            audio_key: 'live-01-concert/19 Tears.m4a',
        });
        await insertLyrics('concert-19');
        await rebuild();
        expect((await trackOf('apollo-18', 'apollo-18-05'))?.lyrics).toBe('concert-19.plain.json');
    });
});

describe('GET /api/catalog/sources (API-063, D188)', () => {
    const ref = (albumId: string, albumTitle: string, no: number, title: string) => ({
        albumId,
        albumTitle,
        no,
        title,
    });

    it('should list linked songs, songs without a source and songs with several sources', async () => {
        await seed();
        await insertAlbum('singles', 0, { title: 'Singles', category: 'single' });
        await insertTrack('singles-01', 'singles', 1, { title: 'Tears' });
        const response = await api('GET', SOURCES);
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({
            linked: [
                {
                    track: ref('beaming', 'Beaming', 7, 'Tears'),
                    from: ref('apollo-18', 'Apollo 18', 5, 'Tears'),
                },
                {
                    track: ref('zoeng-ngaa', '橡芽', 21, '發現號'),
                    from: ref('concert', 'Concert #1', 25, '發現號 (Bonus Track)'),
                },
                {
                    track: ref('singles', 'Singles', 1, 'Tears'),
                    from: ref('apollo-18', 'Apollo 18', 5, 'Tears'),
                },
            ],
            unresolved: [ref('zoeng-ngaa', '橡芽', 30, '冇呢首歌')],
            multiple: [],
        });
    });

    it('should count the candidates of a song with several sources', async () => {
        await insertAlbum('a', 0, { title: 'A' });
        await insertAlbum('b', 1, { title: 'B' });
        await insertAlbum('c', 2, { title: 'C' });
        await insertTrack('a-01', 'a', 1, { title: 'X', audio_key: 'a/01 X.m4a' });
        await insertTrack('b-01', 'b', 1, { title: 'X', audio_key: 'b/01 X.m4a' });
        await insertTrack('c-01', 'c', 1, { title: 'X' });
        const body = await (await api('GET', SOURCES)).json<{ multiple: unknown[] }>();
        expect(body.multiple).toEqual([
            { track: ref('c', 'C', 1, 'X'), from: ref('a', 'A', 1, 'X'), candidates: 2 },
        ]);
    });

    it('should answer 401 without a session', async () => {
        const response = await call(SOURCES, { method: 'GET' });
        expect(response.status).toBe(401);
    });

    it('should not generate the catalog', async () => {
        await seed();
        await api('GET', SOURCES);
        expect(await liveDocument()).toBeNull();
    });
});

describe('rebuildCatalog: MV follows the audio source (CR-024)', () => {
    it('should keep a song’s own MV instead of the source’s', async () => {
        await seed();
        await insertTrack('beaming-08', 'beaming', 8, { title: 'Tears', mv_key: 'x/08 Tears.mp4' });
        await rebuild();
        expect((await trackOf('beaming', 'beaming-08'))?.mv).toBe('x/08 Tears.mp4');
    });

    it('should not give a live song the studio song’s MV', async () => {
        await seed();
        await rebuild();
        expect((await trackOf('concert', 'concert-19'))?.mv).toBeNull();
    });
});
