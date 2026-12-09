import { hasWords } from './lyricsJson';

describe('hasWords', () => {
    it('should tell lyrics with words from blank ones', () => {
        expect(hasWords({ synced: false, lines: [{ text: '' }, { text: ' 一 ' }] })).toBe(true);
        expect(hasWords({ synced: true, lines: [{ t: 0, text: '  ' }] })).toBe(false);
        expect(hasWords({ synced: false, lines: [] })).toBe(false);
    });
});
