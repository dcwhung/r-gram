import { parseLrc, startsWithTimestamp, toLyricsJson } from './parseLrc';

describe('parseLrc', () => {
    it('should parse the four timestamp precisions into milliseconds', () => {
        const { lines, errors } = parseLrc('[00:12]a\n[00:12.3]b\n[00:12.34]c\n[01:02.345]d');
        expect(errors).toEqual([]);
        expect(lines).toEqual([
            { t: 12_000, text: 'a' },
            { t: 12_300, text: 'b' },
            { t: 12_340, text: 'c' },
            { t: 62_345, text: 'd' },
        ]);
    });

    it('should split a line with several timestamps and sort by time', () => {
        const { lines } = parseLrc('[00:30.00][00:10.00]副歌\n[00:20.00]主歌');
        expect(lines).toEqual([
            { t: 10_000, text: '副歌' },
            { t: 20_000, text: '主歌' },
            { t: 30_000, text: '副歌' },
        ]);
    });

    it('should keep the source order for lines sharing a timestamp', () => {
        const { lines } = parseLrc('[00:05.00]first\n[00:05.00]second');
        expect(lines.map((line) => line.text)).toEqual(['first', 'second']);
    });

    it('should keep an empty text as an interlude line', () => {
        expect(parseLrc('[00:16.80]').lines).toEqual([{ t: 16_800, text: '' }]);
    });

    it('should trim the text and accept CRLF line endings', () => {
        expect(parseLrc('[00:01.00]  一早地下鐵  \r\n[00:02.00]b\r\n').lines).toEqual([
            { t: 1_000, text: '一早地下鐵' },
            { t: 2_000, text: 'b' },
        ]);
    });

    it('should accept a file that starts with a UTF-8 byte order mark', () => {
        expect(parseLrc('\uFEFF[ti:歌名]\n[00:01.00]a')).toEqual({
            lines: [{ t: 1_000, text: 'a' }],
            errors: [],
        });
    });

    it('should ignore metadata tags and blank lines', () => {
        const { lines, errors } = parseLrc(
            '[ti:歌名]\n[ar:RubberBand]\n\n[length:03:20]\n[00:01.00]a',
        );
        expect(errors).toEqual([]);
        expect(lines).toEqual([{ t: 1_000, text: 'a' }]);
    });

    it('should apply a positive offset by showing lines earlier', () => {
        expect(parseLrc('[offset:500]\n[00:02.00]a').lines).toEqual([{ t: 1_500, text: 'a' }]);
    });

    it('should apply a negative offset by showing lines later', () => {
        expect(parseLrc('[offset:-250]\n[00:02.00]a').lines).toEqual([{ t: 2_250, text: 'a' }]);
    });

    it('should not move a line before zero', () => {
        expect(parseLrc('[offset:5000]\n[00:02.00]a').lines).toEqual([{ t: 0, text: 'a' }]);
    });

    // S-005：offset 大過頭幾行嘅時間時，壓到 0 嘅行仍然要跟原本時間先後
    it('should keep time order among lines clamped to zero', () => {
        const { lines } = parseLrc('[offset:5000]\n[00:30.00][00:02.00]chorus\n[00:01.00]verse');
        expect(lines).toEqual([
            { t: 0, text: 'verse' },
            { t: 0, text: 'chorus' },
            { t: 25_000, text: 'chorus' },
        ]);
    });

    // S-006
    it('should accept spaces between the timestamps of one line', () => {
        expect(parseLrc('[00:01.00] [00:02.00]text').lines).toEqual([
            { t: 1_000, text: 'text' },
            { t: 2_000, text: 'text' },
        ]);
    });

    it('should reject a minute count longer than three digits', () => {
        expect(parseLrc('[99999999999999999999:00]a')).toEqual({
            lines: [],
            errors: [{ line: 1, code: 'INVALID_TIMESTAMP', text: '[99999999999999999999:00]a' }],
        });
    });

    it('should reject an offset too large to be a correction', () => {
        expect(parseLrc('[offset:99999999]\n[00:01.00]a').errors).toEqual([
            { line: 1, code: 'INVALID_OFFSET', text: '[offset:99999999]' },
        ]);
    });

    it('should report a line without a timestamp', () => {
        const { lines, errors } = parseLrc('[00:01.00]a\n冇時間嘅一行\n[00:03.00]c');
        expect(lines).toHaveLength(2);
        expect(errors).toEqual([{ line: 2, code: 'NO_TIMESTAMP', text: '冇時間嘅一行' }]);
    });

    it.each(['[00:60.00]a', '[1:2]a', '[00:12.3456]a', '[12]a'])(
        'should report the malformed timestamp in %j',
        (source) => {
            const { lines, errors } = parseLrc(source);
            expect(lines).toEqual([]);
            expect(errors).toEqual([{ line: 1, code: 'INVALID_TIMESTAMP', text: source }]);
        },
    );

    it('should report a malformed offset', () => {
        expect(parseLrc('[offset:abc]\n[00:01.00]a').errors).toEqual([
            { line: 1, code: 'INVALID_OFFSET', text: '[offset:abc]' },
        ]);
    });

    it.each(['', '  \n\n', '[ti:只有標題]'])(
        'should report EMPTY when %j has no lyric line',
        (source) => {
            expect(parseLrc(source)).toEqual({
                lines: [],
                errors: [{ line: 0, code: 'EMPTY', text: '' }],
            });
        },
    );

    // W-001：以 `[` 開頭但唔係時間戳、亦唔係獨立一行 metadata 嘅行，唔可以冇報錯就消失
    it.each([
        ['[aa:bb]a', '字母 tag 後面有歌詞'],
        ['[00:1O.00]第二句', '數字入面混咗字母 O'],
        ['[00:02,50]b', '用咗逗號'],
        ['[00:02.50 ]b', 'tag 入面有空格'],
        ['[00：02.50]b', '全形冒號'],
        ['[Chorus]副歌歌詞', '段落標記'],
        ['[]x', '空 tag'],
        ['[ar:RubberBand] 後面有字', 'metadata 後面有字'],
    ])('should report %j instead of dropping the line (%s)', (source) => {
        const { lines, errors } = parseLrc(`[00:01.00]a\n${source}\n[00:03.00]c`);
        expect(lines.map((line) => line.text)).toEqual(['a', 'c']);
        expect(errors).toEqual([{ line: 2, code: 'INVALID_TIMESTAMP', text: source }]);
    });

    it.each(['[by:me]', '[ti:歌名]', '[length:03:20]', '[re:編輯器 v1.0]', '[#:備註]'])(
        'should still ignore the stand-alone metadata line %j',
        (source) => {
            expect(parseLrc(`${source}\n[00:01.00]a`)).toEqual({
                lines: [{ t: 1_000, text: 'a' }],
                errors: [],
            });
        },
    );

    // S-014：metadata 嘅內容可以有方括號（例如歌名「發現號 [Live]」）
    it('should ignore a metadata line whose value contains brackets', () => {
        expect(parseLrc('[ti:發現號 [Live]]\n[00:01.00]a')).toEqual({
            lines: [{ t: 1_000, text: 'a' }],
            errors: [],
        });
    });

    // S-015：獨立一行、第一個字打錯做字母嘅時間戳（間奏行）唔可以當 metadata
    it.each(['[O0:16.80]', '[l2:30.00]'])(
        'should report the mistyped stand-alone timestamp %j',
        (source) => {
            expect(parseLrc(`[00:01.00]a\n${source}`).errors).toEqual([
                { line: 2, code: 'INVALID_TIMESTAMP', text: source },
            ]);
        },
    );

    it('should treat a two-letter tag as metadata, not as a broken timestamp', () => {
        // `[by:me]` 係合法 metadata；唔可以因為似 `aa:bb` 就報錯
        expect(parseLrc('[by:me]\n[00:01.00]a')).toEqual({
            lines: [{ t: 1_000, text: 'a' }],
            errors: [],
        });
    });

    it('should accept minutes above 59 for long tracks', () => {
        expect(parseLrc('[75:00.00]a').lines).toEqual([{ t: 4_500_000, text: 'a' }]);
    });
});

describe('startsWithTimestamp', () => {
    it('should detect a line that starts with a time mark, valid or malformed', () => {
        expect(startsWithTimestamp('[00:12.30]一早地下鐵')).toBe(true);
        expect(startsWithTimestamp('  [00:16.80]')).toBe(true);
        expect(startsWithTimestamp('[00:60.00]秒數錯')).toBe(true);
        expect(startsWithTimestamp('[1:2]位數錯')).toBe(true);
    });

    it('should not take metadata, section names or plain text as a time mark', () => {
        expect(startsWithTimestamp('[ti:歌名]')).toBe(false);
        expect(startsWithTimestamp('[offset:500]')).toBe(false);
        expect(startsWithTimestamp('[Chorus]副歌')).toBe(false);
        // W-012：方括號入面淨係數字（冇冒號）係段落編號／年份，唔係時間標記
        expect(startsWithTimestamp('[1] 第一段')).toBe(false);
        expect(startsWithTimestamp('[1999] 歌')).toBe(false);
        expect(startsWithTimestamp('一早地下鐵 [00:12.30]')).toBe(false);
        expect(startsWithTimestamp('')).toBe(false);
    });
});

// T-136（擁有人決定 2026-12-03）：歌詞行之間每段連續空行 = 一個 spacer `{ t: 下一行嘅 t, text: '', gap: true }`，
// 排喺下一行前面（舊播放端 binary search 一樣搵到下一行，唔會停喺 spacer）；空行唔使時間標記
describe('parseLrc: blank lines between sung lines', () => {
    const spacer = (t: number) => ({ t, text: '', gap: true });

    it('should keep one spacer with the next line time for a run of blank lines', () => {
        expect(parseLrc('[00:01.00]第一句\n\n\n  \n[00:05.00]第二句')).toEqual({
            lines: [{ t: 1_000, text: '第一句' }, spacer(5_000), { t: 5_000, text: '第二句' }],
            errors: [],
        });
    });

    it('should keep a spacer for every run between sung lines', () => {
        const source = '[00:01.00]一\n\n[00:02.00]二\n[00:03.00]三\n\n[00:04.00]四';
        expect(parseLrc(source).lines).toEqual([
            { t: 1_000, text: '一' },
            spacer(2_000),
            { t: 2_000, text: '二' },
            { t: 3_000, text: '三' },
            spacer(4_000),
            { t: 4_000, text: '四' },
        ]);
    });

    it('should drop blank lines before the first and after the last sung line', () => {
        expect(parseLrc('\n\n[00:01.00]一\n[00:02.00]二\n\n\n').lines).toEqual([
            { t: 1_000, text: '一' },
            { t: 2_000, text: '二' },
        ]);
    });

    it.each([
        ['blank lines before it', '[00:01.00]一\n\n[00:03.00]\n[00:05.00]二'],
        ['blank lines after it', '[00:01.00]一\n[00:03.00]\n\n[00:05.00]二'],
        ['blank lines on both sides', '[00:01.00]一\n\n[00:03.00]\n\n\n[00:05.00]二'],
    ])('should fold %s into an empty timed line', (_case, source) => {
        expect(parseLrc(source).lines).toEqual([
            { t: 1_000, text: '一' },
            { t: 3_000, text: '' },
            { t: 5_000, text: '二' },
        ]);
    });

    // 設計稿第 23 版補二（rollParse）：連續嘅空行同只有時間嘅行合併做一行，用第一個只有時間嘅行
    it('should fold a run of blank and timestamp-only lines into its first timed line', () => {
        const source = '[00:01.00]一\n[00:03.00]\n\n[00:04.00]\n[00:04.50]\n\n[00:05.00]二';
        expect(parseLrc(source)).toEqual({
            lines: [
                { t: 1_000, text: '一' },
                { t: 3_000, text: '' },
                { t: 5_000, text: '二' },
            ],
            errors: [],
        });
    });

    it('should keep timestamp-only lines before the first and after the last sung line', () => {
        const source = '\n[00:00.00]\n\n[00:01.00]一\n\n[00:09.00]\n\n';
        expect(parseLrc(source).lines).toEqual([
            { t: 0, text: '' },
            { t: 1_000, text: '一' },
            { t: 9_000, text: '' },
        ]);
    });

    // 設計稿 ROLL_FILE 嘅形狀（佔位文字）：空行、「空行 + 只有時間嘅行」、兩個連續空行
    it('should give the rows of the design source example', () => {
        const source = [
            '[00:06.00]句一',
            '[00:09.20]句二',
            '[00:12.00]句三',
            '',
            '[00:15.60]句四',
            '[00:18.40]句五',
            '',
            '[00:26.00]',
            '[00:34.00]句六',
            '[00:44.60]句九',
            '',
            '',
            '[00:47.80]最後一句',
        ].join('\n');
        expect(parseLrc(source).lines).toEqual([
            { t: 6_000, text: '句一' },
            { t: 9_200, text: '句二' },
            { t: 12_000, text: '句三' },
            spacer(15_600),
            { t: 15_600, text: '句四' },
            { t: 18_400, text: '句五' },
            { t: 26_000, text: '' },
            { t: 34_000, text: '句六' },
            { t: 44_600, text: '句九' },
            spacer(47_800),
            { t: 47_800, text: '最後一句' },
        ]);
    });

    it('should treat metadata between blank lines as part of the same run', () => {
        expect(parseLrc('[00:01.00]一\n\n[ar:佔位]\n\n[00:05.00]二').lines).toEqual([
            { t: 1_000, text: '一' },
            spacer(5_000),
            { t: 5_000, text: '二' },
        ]);
    });

    // B-117 ①：metadata 喺空行之後、下一句之前，唔會中斷嗰段空行
    it('should keep the spacer when metadata follows the blank lines', () => {
        expect(parseLrc('[00:01.00]一\n\n[ar:x]\n[00:05.00]二').lines).toEqual([
            { t: 1_000, text: '一' },
            spacer(5_000),
            { t: 5_000, text: '二' },
        ]);
    });

    // B-117 ②：開頭嘅空行唔出 spacer，排序之後第一句唔喺最前都一樣
    it('should give no spacer for leading blank lines when the lines are out of order', () => {
        expect(parseLrc('\n[00:05.00]一\n[00:01.00]二').lines).toEqual([
            { t: 1_000, text: '二' },
            { t: 5_000, text: '一' },
        ]);
    });

    it('should move the spacer with its line when an offset applies', () => {
        expect(parseLrc('[offset:500]\n[00:01.00]一\n\n[00:05.00]二').lines).toEqual([
            { t: 500, text: '一' },
            spacer(4_500),
            { t: 4_500, text: '二' },
        ]);
    });

    it('should put a spacer before every time of a line with several timestamps', () => {
        const source = '[00:05.00]一\n\n[00:30.00][00:10.00]副歌\n[00:20.00]二';
        expect(parseLrc(source).lines).toEqual([
            { t: 5_000, text: '一' },
            spacer(10_000),
            { t: 10_000, text: '副歌' },
            { t: 20_000, text: '二' },
            spacer(30_000),
            { t: 30_000, text: '副歌' },
        ]);
    });

    it('should drop a spacer that comes first or follows an empty line once sorted', () => {
        const source = '[00:10.00]一\n\n[00:05.00]二\n[00:20.00]\n[00:40.00]三\n\n[00:20.00]四';
        expect(parseLrc(source).lines).toEqual([
            { t: 5_000, text: '二' },
            { t: 10_000, text: '一' },
            { t: 20_000, text: '' },
            { t: 20_000, text: '四' },
            { t: 40_000, text: '三' },
        ]);
    });
});

describe('toLyricsJson', () => {
    it('should wrap timed lines in the lyrics document with synced true', () => {
        const { lines } = parseLrc('[00:12.30]一早地下鐵\n[00:16.80]');
        expect(toLyricsJson({ synced: true, lines })).toEqual({
            synced: true,
            lines: [
                { t: 12_300, text: '一早地下鐵' },
                { t: 16_800, text: '' },
            ],
        });
    });

    it('should keep the gap flag of a spacer and add none to other lines', () => {
        const { lines } = parseLrc('[00:01.00]一\n\n[00:02.00]二');
        expect(toLyricsJson({ synced: true, lines })).toEqual({
            synced: true,
            lines: [
                { t: 1_000, text: '一' },
                { t: 2_000, text: '', gap: true },
                { t: 2_000, text: '二' },
            ],
        });
    });

    it('should write plain lines without a time and with synced false', () => {
        const lines = [{ text: '第一句' }, { text: '' }, { text: '第二段' }];
        expect(toLyricsJson({ synced: false, lines })).toEqual({ synced: false, lines });
    });

    it('should copy only the known fields', () => {
        const lines = [{ t: 1, text: 'a', extra: true }];
        expect(toLyricsJson({ synced: true, lines })).toEqual({
            synced: true,
            lines: [{ t: 1, text: 'a' }],
        });
        const plain = [{ text: 'b', t: 5 }];
        expect(toLyricsJson({ synced: false, lines: plain })).toEqual({
            synced: false,
            lines: [{ text: 'b' }],
        });
    });
});
