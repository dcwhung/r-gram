import { parseCatalogDocument } from './parseCatalogDocument';
import { CATALOG_VERSION } from './types';

const documentWith = (extra: Record<string, unknown>) => ({
    version: CATALOG_VERSION,
    generatedAt: '2026-12-08T00:00:00.000Z',
    mediaBase: 'https://media.example/',
    imageBase: 'https://api.example/catalog/v1/img/',
    lyricsBase: 'https://api.example/catalog/v1/lyrics/',
    albums: [
        {
            id: 'singles',
            title: '單曲',
            wheelKey: '單',
            year: null,
            category: 'single',
            categoryNo: 1,
            accent: '#6e6e6e',
            cover: null,
            thumb: null,
            tracks: [
                {
                    id: 'singles-01',
                    no: 1,
                    title: '幪面超人Climax Jump',
                    credits: null,
                    audio: null,
                    mv: null,
                    lyrics: null,
                    ...extra,
                },
            ],
        },
    ],
});

describe('parseCatalogDocument: track year and note (CR-022)', () => {
    it('should accept a track without them', () => {
        expect(parseCatalogDocument(documentWith({})).ok).toBe(true);
    });

    it('should accept a year and a note, or nulls', () => {
        expect(parseCatalogDocument(documentWith({ year: 2009, note: '特攝主題曲' })).ok).toBe(
            true,
        );
        expect(parseCatalogDocument(documentWith({ year: null, note: null })).ok).toBe(true);
    });

    it.each([
        [{ year: 1899 }, 'year'],
        [{ year: '2009' }, 'year'],
        [{ note: '' }, 'note'],
        [{ note: 1 }, 'note'],
    ])('should reject %o', (extra, field) => {
        const result = parseCatalogDocument(documentWith(extra));
        expect(result.ok).toBe(false);
        if (!result.ok)
            expect(result.errors.map(({ path }) => path)).toContain(`albums[0].tracks[0].${field}`);
    });
});
