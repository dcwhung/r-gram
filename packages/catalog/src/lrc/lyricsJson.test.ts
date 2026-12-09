import { parseLrc, toLyricsJson } from './parseLrc';
import { parseLyricsJson } from './lyricsJson';

/* Technical Spec API-072（CR-003 D32）：歌詞檔 `{ synced, lines }`；佔位文字，唔係真歌詞 */
describe('parseLyricsJson', () => {
    it('should read timed lyrics', () => {
        const json = {
            synced: true,
            lines: [
                { t: 1200, text: '佔位一' },
                { t: 3400, text: '' },
            ],
        };
        expect(parseLyricsJson(json)).toEqual(json);
    });

    // T-135 / T-136：後端加嘅空格 `{ t: 下一句嘅時間, text: '', gap: true }`（冇自己嘅時間）照留住 gap；其他值唔要
    it('should keep the gap mark of a spacer line and drop anything else', () => {
        const json = {
            synced: true,
            lines: [
                { t: 1200, text: '佔位一' },
                { t: 3400, text: '', gap: true },
                { t: 3400, text: '佔位二', gap: 'yes', extra: 1 },
            ],
        };
        expect(parseLyricsJson(json)).toEqual({
            synced: true,
            lines: [
                { t: 1200, text: '佔位一' },
                { t: 3400, text: '', gap: true },
                { t: 3400, text: '佔位二' },
            ],
        });
    });

    // T-136：同步歌詞嘅空行 spacer（`gap: true`，t = 下一行）照收，排喺下一行前面
    it('should keep the spacers of timed lyrics before their next line', () => {
        const json = {
            synced: true,
            lines: [
                { t: 1000, text: '佔位一' },
                { t: 2000, text: '', gap: true },
                { t: 2000, text: '佔位二' },
            ],
        };
        expect(parseLyricsJson(json)).toEqual(json);
    });

    it('should ignore a gap flag that is not true', () => {
        const json = { synced: true, lines: [{ t: 1000, text: '佔位一', gap: 'yes' }] };
        expect(parseLyricsJson(json)).toEqual({
            synced: true,
            lines: [{ t: 1000, text: '佔位一' }],
        });
    });

    it('should sort timed lines that arrive out of order, keeping equal times in order', () => {
        const json = {
            synced: true,
            lines: [
                { t: 3000, text: '三' },
                { t: 1000, text: '一' },
                { t: 3000, text: '四' },
            ],
        };
        expect(parseLyricsJson(json)?.lines.map((line) => line.text)).toEqual(['一', '三', '四']);
    });

    it('should read plain lyrics and keep the blank lines', () => {
        const json = {
            synced: false,
            lines: [{ text: '佔位一' }, { text: '' }, { text: '佔位二' }],
        };
        expect(parseLyricsJson(json)).toEqual(json);
    });

    it.each([
        ['not an object', 'lyrics'],
        ['no lines', { synced: true }],
        ['no synced flag', { lines: [] }],
        ['a timed line without a time', { synced: true, lines: [{ text: '一' }] }],
        ['a negative time', { synced: true, lines: [{ t: -1, text: '一' }] }],
        ['a time that is not a number', { synced: true, lines: [{ t: '1', text: '一' }] }],
        ['a line without text', { synced: false, lines: [{}] }],
        ['a line that is not an object', { synced: false, lines: ['一'] }],
    ])('should refuse %s', (_case, value) => {
        expect(parseLyricsJson(value)).toBeNull();
    });
});

// audit A-013：生產者（toLyricsJson）寫出嘅檔，消費者（parseLyricsJson）一定讀得返
describe('parseLyricsJson round trip', () => {
    it('should read back timed lyrics written by toLyricsJson, spacers included', () => {
        const { lines } = parseLrc('[00:01.00]佔位一\n\n[00:02.00]佔位二\n[00:02.00]佔位三');
        const written = toLyricsJson({ synced: true, lines });
        expect(written.lines.some((line) => 'gap' in line)).toBe(true);
        expect(parseLyricsJson(JSON.parse(JSON.stringify(written)))).toEqual(written);
    });

    it('should read back plain lyrics written by toLyricsJson', () => {
        const written = toLyricsJson({
            synced: false,
            lines: [{ text: '佔位一' }, { text: '' }, { text: '佔位二' }],
        });
        expect(parseLyricsJson(JSON.parse(JSON.stringify(written)))).toEqual(written);
    });
});
