import type { ReleaseCategory } from '../schema/releaseCategory';
import { resolveSources, type SourceAlbum, type SourceTrack } from './resolveSources';

const album = (id: string, category: ReleaseCategory, categoryNo: number): SourceAlbum => ({
    id,
    category,
    categoryNo,
});

const ALBUMS: SourceAlbum[] = [
    album('apollo-18', 'album', 1),
    album('beaming', 'album', 2),
    album('zoeng-ngaa', 'best', 1),
    album('we-are', 'best', 2),
    album('concert', 'live', 1),
    album('ciao', 'live', 2),
    album('singles', 'single', 1),
];

interface TrackSpec {
    audio?: boolean;
    lyrics?: boolean;
    credits?: boolean;
    mv?: boolean;
}

const track = (albumId: string, no: number, title: string, spec: TrackSpec = {}): SourceTrack => ({
    id: `${albumId}-${no}`,
    albumId,
    no,
    title,
    hasAudio: spec.audio ?? false,
    hasLyrics: spec.lyrics ?? false,
    hasCredits: spec.credits ?? false,
    hasMv: spec.mv ?? false,
});

const full = { audio: true, lyrics: true, credits: true };

const sourcesOf = (tracks: SourceTrack[], id: string) =>
    resolveSources(ALBUMS, tracks).sources.get(id);

describe('resolveSources: audio (D183)', () => {
    it('should use a song’s own files', () => {
        const tracks = [track('apollo-18', 5, 'Tears', full)];
        expect(sourcesOf(tracks, 'apollo-18-5')).toEqual({
            audio: 'apollo-18-5',
            lyrics: 'apollo-18-5',
            credits: 'apollo-18-5',
            mv: null,
            plainLyrics: false,
        });
    });

    it('should take the studio song for a studio song, not the live one', () => {
        const tracks = [
            track('concert', 19, 'Tears', { audio: true }),
            track('apollo-18', 5, 'Tears', full),
            track('beaming', 7, 'Tears'),
        ];
        expect(sourcesOf(tracks, 'beaming-7')?.audio).toBe('apollo-18-5');
    });

    it('should not take a live recording when only live ones exist', () => {
        const tracks = [track('ciao', 20, '夥伙', { audio: true }), track('we-are', 11, '夥伙')];
        expect(sourcesOf(tracks, 'we-are-11')).toEqual({
            audio: null,
            lyrics: null,
            credits: null,
            mv: null,
            plainLyrics: false,
        });
    });

    it('should take a best-of song when it has its own audio', () => {
        const tracks = [
            track('ciao', 20, '夥伙', { audio: true }),
            track('zoeng-ngaa', 1, '夥伙', { audio: true }),
            track('we-are', 11, '夥伙'),
        ];
        expect(sourcesOf(tracks, 'we-are-11')?.audio).toBe('zoeng-ngaa-1');
    });

    it('should take a (Bonus Track) on a live album for a studio song', () => {
        const tracks = [
            track('concert', 20, '發現號', { audio: true }),
            track('concert', 25, '發現號 (Bonus Track)', { audio: true }),
            track('zoeng-ngaa', 21, '發現號'),
        ];
        expect(sourcesOf(tracks, 'zoeng-ngaa-21')?.audio).toBe('concert-25');
    });

    it('should take the first live album in order for a (Live) song', () => {
        const tracks = [
            track('ciao', 7, '阿波羅', { audio: true }),
            track('concert', 24, '阿波羅', { audio: true }),
            track('beaming', 2, '阿波羅', { audio: true }),
            track('we-are', 23, '阿波羅 (Live)'),
        ];
        expect(sourcesOf(tracks, 'we-are-23')?.audio).toBe('concert-24');
    });

    it('should order candidates by category, number, then track number', () => {
        const tracks = [
            track('singles', 1, '鬼叫你窮'),
            track('zoeng-ngaa', 22, '鬼叫你窮', { audio: true }),
            track('we-are', 30, '鬼叫你窮', { audio: true }),
        ];
        expect(sourcesOf(tracks, 'singles-1')?.audio).toBe('zoeng-ngaa-22');
    });

    it('should never take a song that only refers to another one', () => {
        const tracks = [track('beaming', 7, 'Tears'), track('zoeng-ngaa', 9, 'Tears')];
        expect(sourcesOf(tracks, 'zoeng-ngaa-9')?.audio).toBeNull();
    });

    it('should not take a song from the same album', () => {
        const tracks = [
            track('concert', 20, '發現號', { audio: true }),
            track('concert', 26, '發現號'),
        ];
        expect(sourcesOf(tracks, 'concert-26')?.audio).toBeNull();
    });
});

describe('resolveSources: lyrics and credits (D185)', () => {
    it('should bring the audio source’s lyrics and credits', () => {
        const tracks = [track('apollo-18', 5, 'Tears', full), track('beaming', 7, 'Tears')];
        expect(sourcesOf(tracks, 'beaming-7')).toEqual({
            audio: 'apollo-18-5',
            lyrics: 'apollo-18-5',
            credits: 'apollo-18-5',
            mv: null,
            plainLyrics: false,
        });
    });

    it('should give a live song the studio lyrics', () => {
        const tracks = [
            track('ciao', 6, '小涼伴', { audio: true, lyrics: true }),
            track('concert', 23, '小涼伴', { audio: true }),
            track('apollo-18', 6, '小涼伴', full),
        ];
        expect(sourcesOf(tracks, 'concert-23')).toEqual({
            audio: 'concert-23',
            lyrics: 'apollo-18-6',
            credits: 'apollo-18-6',
            mv: null,
            plainLyrics: true,
        });
    });

    it('should take live lyrics when no studio song has any', () => {
        const tracks = [
            track('ciao', 6, '小涼伴', { audio: true, lyrics: true }),
            track('concert', 23, '小涼伴', { audio: true }),
        ];
        expect(sourcesOf(tracks, 'concert-23')?.lyrics).toBe('ciao-6');
    });

    it('should look further when the audio source has no lyrics', () => {
        const tracks = [
            track('apollo-18', 5, 'Tears', { audio: true }),
            track('beaming', 7, 'Tears'),
            track('beaming', 20, 'Tears (Live)', { audio: true, lyrics: true }),
        ];
        expect(sourcesOf(tracks, 'beaming-7')?.lyrics).toBe('beaming-20');
    });

    it('should keep a song’s own lyrics and credits', () => {
        const tracks = [track('apollo-18', 5, 'Tears', full), track('concert', 19, 'Tears', full)];
        expect(sourcesOf(tracks, 'concert-19')?.lyrics).toBe('concert-19');
    });

    it('should leave lyrics empty when no song with that title has any', () => {
        const tracks = [track('ciao', 1, 'Opening', { audio: true })];
        expect(sourcesOf(tracks, 'ciao-1')).toEqual({
            audio: 'ciao-1',
            lyrics: null,
            credits: null,
            mv: null,
            plainLyrics: true,
        });
    });
});

describe('resolveSources: plain lyrics (D186, D189)', () => {
    const plainOf = (tracks: SourceTrack[], id: string) => sourcesOf(tracks, id)?.plainLyrics;

    it('should show a live song’s lyrics without time marks', () => {
        const tracks = [track('concert', 19, 'Tears', { audio: true, lyrics: true })];
        expect(plainOf(tracks, 'concert-19')).toBe(true);
    });

    it('should keep the time marks of a (Bonus Track) on a live album', () => {
        const tracks = [track('concert', 25, '發現號 (Bonus Track)', full)];
        expect(plainOf(tracks, 'concert-25')).toBe(false);
    });

    it('should drop the time marks when a studio song takes a live song’s lyrics (D189)', () => {
        const tracks = [
            track('apollo-18', 5, 'Tears', { audio: true }),
            track('concert', 19, 'Tears', { audio: true, lyrics: true }),
        ];
        expect(sourcesOf(tracks, 'apollo-18-5')).toMatchObject({
            lyrics: 'concert-19',
            mv: null,
            plainLyrics: true,
        });
    });

    it('should keep the time marks of lyrics that come with the borrowed audio', () => {
        const tracks = [
            track('concert', 25, '發現號 (Bonus Track)', full),
            track('zoeng-ngaa', 21, '發現號'),
        ];
        expect(plainOf(tracks, 'zoeng-ngaa-21')).toBe(false);
    });

    it('should keep the time marks of another studio song’s lyrics', () => {
        const tracks = [
            track('apollo-18', 5, 'Tears', full),
            track('beaming', 7, 'Tears', { audio: true }),
        ];
        expect(plainOf(tracks, 'beaming-7')).toBe(false);
    });
});

describe('resolveSources: report (D188)', () => {
    const tracks = [
        track('zoeng-ngaa', 21, '發現號'),
        track('concert', 25, '發現號 (Bonus Track)', { audio: true }),
        track('beaming', 7, 'Tears'),
        track('apollo-18', 5, 'Tears', { audio: true }),
        track('singles', 1, '鬼叫你窮'),
        track('zoeng-ngaa', 22, '鬼叫你窮', { audio: true }),
        track('we-are', 30, '鬼叫你窮', { audio: true }),
        track('we-are', 99, '冇呢首歌'),
    ];
    const ref = (albumId: string, no: number, title: string) => ({
        trackId: `${albumId}-${no}`,
        albumId,
        no,
        title,
    });

    it('should list the linked songs in album order', () => {
        const { linked } = resolveSources(ALBUMS, tracks).report;
        expect(linked).toEqual([
            { track: ref('beaming', 7, 'Tears'), from: ref('apollo-18', 5, 'Tears') },
            {
                track: ref('zoeng-ngaa', 21, '發現號'),
                from: ref('concert', 25, '發現號 (Bonus Track)'),
            },
            { track: ref('singles', 1, '鬼叫你窮'), from: ref('zoeng-ngaa', 22, '鬼叫你窮') },
        ]);
    });

    it('should list the songs without a source', () => {
        const { unresolved } = resolveSources(ALBUMS, tracks).report;
        expect(unresolved).toEqual([ref('we-are', 99, '冇呢首歌')]);
    });

    it('should list the songs with several sources and the one used', () => {
        const { multiple } = resolveSources(ALBUMS, tracks).report;
        expect(multiple).toEqual([
            {
                track: ref('singles', 1, '鬼叫你窮'),
                from: ref('zoeng-ngaa', 22, '鬼叫你窮'),
                candidates: 2,
            },
        ]);
    });

    it('should skip songs whose album is unknown', () => {
        const stray = [track('nowhere', 1, 'Tears'), track('apollo-18', 5, 'Tears', full)];
        const result = resolveSources(ALBUMS, stray);
        expect(result.sources.has('nowhere-1')).toBe(false);
        expect(result.report.unresolved).toEqual([]);
    });
});

describe('resolveSources: MV follows the audio source (CR-023)', () => {
    const mvOf = (tracks: SourceTrack[], id: string) => sourcesOf(tracks, id)?.mv;

    it('should take the MV of the song whose audio it borrows', () => {
        const tracks = [
            track('apollo-18', 5, 'Tears', { audio: true, mv: true }),
            track('beaming', 7, 'Tears'),
        ];
        expect(mvOf(tracks, 'beaming-7')).toBe('apollo-18-5');
    });

    it('should leave the MV empty when the audio source has none', () => {
        const tracks = [
            track('apollo-18', 5, 'Tears', { audio: true }),
            track('beaming', 7, 'Tears'),
        ];
        expect(mvOf(tracks, 'beaming-7')).toBeNull();
    });

    it('should keep a song’s own MV instead of following the source', () => {
        const tracks = [
            track('apollo-18', 5, 'Tears', { audio: true, mv: true }),
            track('beaming', 7, 'Tears', { mv: true }),
        ];
        expect(mvOf(tracks, 'beaming-7')).toBe('beaming-7');
    });

    it('should not give a song with its own audio the MV of another song', () => {
        const tracks = [
            track('apollo-18', 5, 'Tears', { audio: true, mv: true }),
            track('beaming', 7, 'Tears', { audio: true }),
        ];
        expect(mvOf(tracks, 'beaming-7')).toBeNull();
    });

    it('should keep a song’s own audio and MV together', () => {
        const tracks = [track('apollo-18', 5, 'Tears', { audio: true, mv: true })];
        expect(mvOf(tracks, 'apollo-18-5')).toBe('apollo-18-5');
    });

    it('should not follow the MV for a live album', () => {
        const tracks = [
            track('ciao', 20, '夥伙', { audio: true, mv: true }),
            track('concert', 3, '夥伙'),
        ];
        expect(mvOf(tracks, 'concert-3')).toBeNull();
    });

    it('should not follow the MV for a (Live) song on a studio album', () => {
        const tracks = [
            track('concert', 24, '阿波羅', { audio: true, mv: true }),
            track('we-are', 23, '阿波羅 (Live)'),
        ];
        expect(sourcesOf(tracks, 'we-are-23')?.audio).toBe('concert-24');
        expect(mvOf(tracks, 'we-are-23')).toBeNull();
    });

    it('should follow the MV of a (Bonus Track) on a live album for a studio song', () => {
        const tracks = [
            track('concert', 25, '發現號 (Bonus Track)', { audio: true, mv: true }),
            track('zoeng-ngaa', 21, '發現號'),
        ];
        expect(mvOf(tracks, 'zoeng-ngaa-21')).toBe('concert-25');
    });

    it('should leave the MV empty for a song with no source', () => {
        const tracks = [track('we-are', 11, '夥伙', { mv: true })];
        expect(mvOf(tracks, 'we-are-11')).toBeNull();
    });
});
