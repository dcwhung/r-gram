import { parseAlbumInfo } from '../album-info/parseAlbumInfo';
import { TRACK_NO_MAX } from '../schema/ids';
import type { ScanFile } from '../scan/scanFiles';
import { songTextSourceTag } from '../song-text/rulesVersion';
import type { Check } from './checks';
import { planFolderSync } from './planFolderSync';
import type { SyncAlbumState, SyncInfo, SyncInput, SyncTrackState } from './types';

const ALBUM = 'singles';
const FOLDER = 'single-01-singles';
const INFO_KEY = `${FOLDER}/info.txt`;

const file = (name: string, etag = `"${name}"`): ScanFile => ({
    key: `${FOLDER}/${name}`,
    etag,
    bytes: 10,
});

const readInfo = (text: string, etag = '"info"'): SyncInfo => ({
    kind: 'read',
    key: INFO_KEY,
    etag,
    info: parseAlbumInfo(text, 'single'),
});

const INFO = [
    '唱片名稱：單曲',
    '曲目：',
    '2009 01 幪面超人Climax Jump｜特攝《幪面超人電王》主題曲',
    '2010 01 Color My World｜《太陽計劃2010》主題曲',
    '2012 01 鬼叫你窮｜電視劇《有房出租2010》片頭曲',
    '2014 01 心照一生｜電影《掃毒》主題曲',
].join('\n');

const FILES = [
    file('info.txt', '"info"'),
    file('2009 01 幪面超人Climax Jump.m4a'),
    file('2009 01 幪面超人Climax Jump.txt'),
    file('2010 01 Color My World.m4a'),
    file('2014 01 心照一生.m4a'),
    file('2014 01心照一生.mp4'),
    file('2014 01心照一生.txt'),
    file('2018 01 逆流之歌.jpg'),
    file('cover.jpg', '"c1"'),
];

const album = (extra: Partial<SyncAlbumState> = {}): SyncAlbumState => ({
    title: '單曲',
    year: null,
    infoUsed: true,
    coverSourceEtag: null,
    cover2SourceEtag: null,
    hasCover: false,
    hasCover2: false,
    checks: [],
    ...extra,
});

const stored = (id: string, no: number, extra: Partial<SyncTrackState> = {}): SyncTrackState => ({
    id,
    no,
    title: `歌${no}`,
    audioKey: null,
    mvKey: null,
    textKey: null,
    textSourceEtag: null,
    ...extra,
});

const plan = (input: Partial<SyncInput>) =>
    planFolderSync({
        albumId: ALBUM,
        category: 'single',
        files: FILES,
        info: readInfo(INFO),
        album: null,
        tracks: [],
        truncated: false,
        ...input,
    });

const codesOf = (checks: readonly Check[]) => checks.map(({ code }) => code);

describe('planFolderSync (single)', () => {
    describe('a new album', () => {
        const result = plan({});

        it('should number the tracks in info.txt order with year, sequence and note', () => {
            expect(result.blocked).toBeNull();
            expect(result.album).toEqual({ title: '單曲', year: null });
            expect(
                result.tracks.map(({ no, title, year, seq, note }) => [no, title, year, seq, note]),
            ).toEqual([
                [1, '幪面超人Climax Jump', 2009, 1, '特攝《幪面超人電王》主題曲'],
                [2, 'Color My World', 2010, 1, '《太陽計劃2010》主題曲'],
                [3, '鬼叫你窮', 2012, 1, '電視劇《有房出租2010》片頭曲'],
                [4, '心照一生', 2014, 1, '電影《掃毒》主題曲'],
            ]);
        });

        it('should match the files by year and sequence', () => {
            const links = result.tracks.map(({ audioKey, mvKey, textKey }) => [
                audioKey,
                mvKey,
                textKey,
            ]);
            expect(links).toEqual([
                [
                    `${FOLDER}/2009 01 幪面超人Climax Jump.m4a`,
                    null,
                    `${FOLDER}/2009 01 幪面超人Climax Jump.txt`,
                ],
                [`${FOLDER}/2010 01 Color My World.m4a`, null, null],
                [null, null, null],
                [
                    `${FOLDER}/2014 01 心照一生.m4a`,
                    `${FOLDER}/2014 01心照一生.mp4`,
                    `${FOLDER}/2014 01心照一生.txt`,
                ],
            ]);
            expect(result.tracks[0]?.read?.key).toBe(`${FOLDER}/2009 01 幪面超人Climax Jump.txt`);
            expect(result.tracks[0]?.compareTitle).toBe('幪面超人Climax Jump');
        });

        it('should not flag a title mismatch when only the code and note differ', () => {
            expect(codesOf(result.checks)).not.toContain('TITLE_MISMATCH');
        });

        it('should ignore the per-song jpg and keep the album cover', () => {
            expect(result.coverJobs.map(({ slot }) => slot)).toEqual(['cover']);
            expect(result.checks).toEqual([]);
        });

        it('should have nothing to renumber', () => {
            expect(result.renumber).toEqual({ temp: [], final: [] });
            expect(result.infoSettled).toBe(true);
            expect(result.infoUsed).toBe(true);
        });
    });

    it('should flag a file whose year and sequence are not in info.txt', () => {
        const files = [...FILES, file('2018 01 逆流之歌.m4a')];
        const result = plan({ files });
        expect(result.checks.map(({ code, key, params }) => [code, key, params])).toEqual([
            ['SINGLE_NOT_LISTED', `${FOLDER}/2018 01 逆流之歌.m4a`, { code: '2018 01' }],
        ]);
    });

    it('should not treat a leading track number as a song in a single folder', () => {
        const files = [file('info.txt', '"info"'), file('01 幪面超人Climax Jump.m4a')];
        expect(plan({ files }).tracks[0]?.audioKey).toBeNull();
    });

    it('should flag a mismatch between info.txt and the file title', () => {
        const files = [file('info.txt', '"info"'), file('2009 01 別的歌.m4a')];
        const result = plan({ files });
        expect(result.checks.map(({ code, params }) => [code, params])).toEqual([
            ['TITLE_MISMATCH', { no: 1, title: '幪面超人Climax Jump', other: '別的歌' }],
        ]);
    });

    describe('matching the songs already in D1', () => {
        const before = [
            stored('singles-01', 1, { title: '幪面超人Climax Jump', year: 2009, seq: 1 }),
            stored('singles-02', 2, { title: 'Color My World', year: 2010, seq: 1 }),
            stored('singles-03', 3, { title: '心照一生', year: 2014, seq: 1 }),
        ];

        it('should keep the id and move the number when a line is inserted', () => {
            const result = plan({ album: album(), tracks: before });
            expect(result.tracks.map(({ no, trackId }) => [no, trackId])).toEqual([
                [1, 'singles-01'],
                [2, 'singles-02'],
                [3, null],
                [4, 'singles-03'],
            ]);
            expect(result.renumber).toEqual({
                temp: [{ trackId: 'singles-03', no: TRACK_NO_MAX }],
                final: [{ trackId: 'singles-03', no: 4 }],
            });
            expect(result.pendingRemovals).toEqual([]);
        });

        // B-123（S-684）：待移除嘅歌已經搬去暫用歌號，報嘅歌號跟搬咗之後（同下次同步一樣），唔同新歌撞
        it('should treat a changed year or sequence as a removed song and a new one', () => {
            const tracks = [
                stored('singles-01', 1, { title: '幪面超人Climax Jump', year: 2008, seq: 1 }),
            ];
            const result = plan({ album: album(), tracks });
            expect(result.tracks[0]?.trackId).toBeNull();
            expect(result.pendingRemovals).toEqual([
                {
                    kind: 'track',
                    albumId: ALBUM,
                    trackId: 'singles-01',
                    no: TRACK_NO_MAX,
                    title: '幪面超人Climax Jump',
                },
            ]);
            expect(result.renumber.temp).toEqual([{ trackId: 'singles-01', no: TRACK_NO_MAX }]);
            expect(result.infoSettled).toBe(false);
        });

        it('should match an old song without a year and sequence by its title once', () => {
            const tracks = [stored('singles-07', 7, { title: '鬼叫你窮' })];
            const result = plan({ album: album(), tracks });
            expect(result.tracks[2]).toMatchObject({ no: 3, trackId: 'singles-07', changed: true });
            expect(result.renumber.final).toEqual([{ trackId: 'singles-07', no: 3 }]);
        });

        it('should not match by title when two lines share it', () => {
            const info = readInfo('唱片名稱：單曲\n2016 01 天光了\n2019 01 天光了');
            const tracks = [stored('singles-05', 1, { title: '天光了' })];
            const result = plan({ album: album(), tracks, info, files: [] });
            expect(result.tracks.map(({ trackId }) => trackId)).toEqual([null, null]);
        });

        it('should mark a song changed when only its note changes', () => {
            const tracks = [
                stored('singles-01', 1, {
                    title: '幪面超人Climax Jump',
                    year: 2009,
                    seq: 1,
                    note: '舊簡介',
                    audioKey: `${FOLDER}/2009 01 幪面超人Climax Jump.m4a`,
                    textKey: `${FOLDER}/2009 01 幪面超人Climax Jump.txt`,
                    textSourceEtag: songTextSourceTag(`"2009 01 幪面超人Climax Jump.txt"`),
                }),
            ];
            const info = readInfo('唱片名稱：單曲\n2009 01 幪面超人Climax Jump｜新簡介');
            const result = plan({ album: album(), tracks, info });
            expect(result.tracks[0]).toMatchObject({ note: '新簡介', changed: true, read: null });
        });

        it('should use the songs in D1 when info.txt has not changed', () => {
            const info: SyncInfo = { kind: 'unchanged', key: INFO_KEY, etag: '"info"' };
            const tracks = [
                stored('singles-01', 1, {
                    title: '幪面超人Climax Jump',
                    year: 2009,
                    seq: 1,
                    note: '甲',
                }),
            ];
            const result = plan({ album: album(), tracks, info });
            expect(
                result.tracks.map(({ no, title, year, seq, note, audioKey }) => [
                    no,
                    title,
                    year,
                    seq,
                    note,
                    audioKey,
                ]),
            ).toEqual([
                [
                    1,
                    '幪面超人Climax Jump',
                    2009,
                    1,
                    '甲',
                    `${FOLDER}/2009 01 幪面超人Climax Jump.m4a`,
                ],
            ]);
        });
    });

    describe('without a usable info.txt', () => {
        it('should block the sync when there is no info.txt', () => {
            const result = plan({
                info: { kind: 'none' },
                album: album(),
                tracks: [stored('singles-01', 1)],
            });
            expect(result.blocked).toBe('INFO_REQUIRED');
            expect(result.tracks).toEqual([]);
            expect(result.pendingRemovals).toEqual([]);
            expect(result.coverJobs).toEqual([]);
            expect(result.infoSettled).toBe(false);
            expect(result.album).toEqual({ title: '單曲', year: null });
        });

        it('should block the sync when info.txt cannot be used', () => {
            const info: SyncInfo = {
                kind: 'read',
                key: INFO_KEY,
                etag: '"x"',
                info: { usable: false, title: null, year: null, tracks: [], checks: [] },
            };
            expect(plan({ info }).blocked).toBe('INFO_REQUIRED');
        });
    });

    it('should leave other categories unblocked and numbered as before', () => {
        const result = planFolderSync({
            albumId: 'komorebi',
            category: 'album',
            files: [file('01 歌.m4a')],
            info: { kind: 'none' },
            album: null,
            tracks: [],
            truncated: false,
        });
        expect(result.blocked).toBeNull();
        expect(result.tracks.map(({ no, year, seq, note }) => [no, year, seq, note])).toEqual([
            [1, null, null, null],
        ]);
    });
});
