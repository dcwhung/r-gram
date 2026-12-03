import { WHEEL_KEY_FALLBACK, wheelKeyFor } from './wheelKeyFor';

describe('wheelKeyFor', () => {
    // 初始資料 21 個發行（apps/api/seed/discography.json，CR-004）入面幾種碟名 → 字母盤標記
    it.each([
        ['Apollo 18', 'A'],
        ['Beaming', 'B'],
        ['RubberBand Concert #1', 'R'],
        ['Dedicated To…', 'D'],
        ['¿Frank?', '¿'],
        ['We Are RubberBand', 'W'],
        ['i', 'I'],
        ['JUNTOS', 'J'],
        ['電影《逆流大叔》原聲大碟', '電'],
        ['呢度', '呢'],
        ['橡芽', '橡'],
        ['終於好天氣（方皓玟 × RubberBand）', '終'],
    ])('should map %j to %j', (title, expected) => {
        expect(wheelKeyFor(title)).toBe(expected);
    });

    // 用戶 2026-12-03：「字母盤標記一律用第一個字，字母或符號」：開頭嘅符號唔再跳過
    it.each([
        ['《木漏日》', '《'],
        ['#1 Hits', '#'],
        ['…?!', '…'],
        ['♪ Song', '♪'],
        ['🎸 Live', '🎸'],
    ])('should keep the leading symbol of %j (%j)', (title, expected) => {
        expect(wheelKeyFor(title)).toBe(expected);
    });

    // Plan T-130 A1：數字開頭就用個數字（`1/2` → `1`）
    it.each([
        ['18 Songs', '1'],
        ['1/2', '1'],
    ])('should keep the leading digit of %j (%j)', (title, expected) => {
        expect(wheelKeyFor(title)).toBe(expected);
    });

    // 空格（連全形空格、不換行空格）同睇唔到嘅字元（零寬、bidi 控制、BOM）唔算「第一個字」
    it.each([
        ['  《木漏日》', '《'],
        ['\u3000呢度', '呢'],
        ['\u00a0Apollo 18', 'A'],
        ['\u200bApollo 18', 'A'],
        ['\u202e¿Frank?', '¿'],
        ['\ufeff i', 'I'],
    ])('should skip leading spaces and hidden characters in %j', (title, expected) => {
        expect(wheelKeyFor(title)).toBe(expected);
    });

    // 拆開寫嘅重音字母（e + U+0301）都係一個字；單獨一個附加符號睇唔到，唔算
    it.each([
        ['e\u0301te\u0301', 'É'],
        ['\u0301Apollo', 'A'],
    ])('should treat a letter and its accent in %j as one character (%j)', (title, expected) => {
        expect(wheelKeyFor(title)).toBe(expected);
    });

    // S-156：有啲字轉大楷之後變幾個字（ﬃ → FFI、ß → SS、ΐ → 3 個 code point）；validator 只收 2 個字
    it.each([
        ['ﬃ Records', 'F'],
        ['ßtraße', 'S'],
        ['ΐ', 'Ι'],
        ['𝒜lpha', '𝒜'],
    ])('should keep the key of %j to one character (%j)', (title, expected) => {
        const key = wheelKeyFor(title);
        expect(key).toBe(expected);
        expect([...key]).toHaveLength(1);
    });

    it.each(['', '   ', '\u200b\u200d', '\u0301'])(
        'should fall back when %j has no visible character',
        (title) => {
            expect(wheelKeyFor(title)).toBe(WHEEL_KEY_FALLBACK);
        },
    );
});
