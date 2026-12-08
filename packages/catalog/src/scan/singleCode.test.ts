import { singleCodeOf, singleKeyOf, singleLabelOf, titleFromSingleFileName } from './singleCode';

describe('singleCodeOf', () => {
    it.each([
        ['2009 01 幪面超人Climax Jump.m4a', { year: 2009, seq: 1 }],
        ['2014 01心照一生.mp4', { year: 2014, seq: 1 }],
        ['2009-1-歌.txt', { year: 2009, seq: 1 }],
        ['2016_02 終於好天氣.m4a', { year: 2016, seq: 2 }],
        ['2024 – 13 – 歌.m4a', { year: 2024, seq: 13 }],
    ])('should read the year and sequence of %s', (name, code) => {
        expect(singleCodeOf(name)).toEqual(code);
    });

    it.each([
        ['01 下一位參賽者.m4a'],
        ['200901 歌.m4a'],
        ['2009 001 歌.m4a'],
        ['2009 00 歌.m4a'],
        ['1899 01 歌.m4a'],
        ['20091 01 歌.m4a'],
        ['2009 歌.m4a'],
        ['cover.jpg'],
    ])('should not read a code from %s', (name) => {
        expect(singleCodeOf(name)).toBeUndefined();
    });

    it('should only look at the file name, not the folder', () => {
        expect(singleCodeOf('single-01-singles/2010 01 Color My World.m4a')).toEqual({
            year: 2010,
            seq: 1,
        });
        expect(singleCodeOf('2010 01 x/歌.m4a')).toBeUndefined();
    });
});

describe('singleKeyOf / singleLabelOf', () => {
    it('should give the same key for 1 and 01', () => {
        expect(singleKeyOf({ year: 2009, seq: 1 })).toBe('2009-1');
        expect(singleLabelOf({ year: 2009, seq: 1 })).toBe('2009 01');
        expect(singleLabelOf({ year: 2024, seq: 13 })).toBe('2024 13');
    });
});

describe('titleFromSingleFileName', () => {
    it.each([
        ['single-01-singles/2009 01 幪面超人Climax Jump.m4a', '幪面超人Climax Jump'],
        ['2014 01心照一生.mp4', '心照一生'],
        ['2019 01 天光了2019.m4a', '天光了2019'],
        ['2009 01.m4a', '2009 01'],
    ])('should drop the year and sequence from %s', (key, title) => {
        expect(titleFromSingleFileName(key)).toBe(title);
    });

    it('should use the composed form of the title', () => {
        expect(titleFromSingleFileName('2016 02 é.m4a')).toBe('é');
    });
});
