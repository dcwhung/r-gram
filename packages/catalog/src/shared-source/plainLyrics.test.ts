import type { LyricsJson } from '../lrc/parseLrc';
import { plainLyricsJson } from './plainLyrics';

describe('plainLyricsJson', () => {
    it('should drop the time marks and keep the order', () => {
        const timed: LyricsJson = {
            synced: true,
            lines: [
                { t: 1000, text: '第一句' },
                { t: 2000, text: '第二句' },
            ],
        };
        expect(plainLyricsJson(timed)).toEqual({
            synced: false,
            lines: [{ text: '第一句' }, { text: '第二句' }],
        });
    });

    it('should turn blank lines and spacers into one verse break', () => {
        const timed: LyricsJson = {
            synced: true,
            lines: [
                { t: 0, text: '' },
                { t: 1000, text: 'a' },
                { t: 2000, text: '' },
                { t: 3000, text: '', gap: true },
                { t: 3000, text: 'b' },
                { t: 4000, text: '' },
            ],
        };
        expect(plainLyricsJson(timed)).toEqual({
            synced: false,
            lines: [{ text: 'a' }, { text: '' }, { text: 'b' }],
        });
    });

    it('should keep plain lyrics as they are', () => {
        const plain: LyricsJson = { synced: false, lines: [{ text: 'a' }, { text: '' }] };
        expect(plainLyricsJson(plain)).toBe(plain);
    });
});
