import { NOTE_MAX_CHARS } from './limits';
import { readSingleTrackLine } from './singleLines';

describe('readSingleTrackLine', () => {
    it('should read the year, sequence, title and note', () => {
        expect(
            readSingleTrackLine('2009 01 幪面超人Climax Jump｜特攝《幪面超人電王》主題曲'),
        ).toEqual({
            year: 2009,
            seq: 1,
            title: '幪面超人Climax Jump',
            note: '特攝《幪面超人電王》主題曲',
        });
    });

    it('should accept a line without a note', () => {
        expect(readSingleTrackLine('2010 01 Color My World')).toEqual({
            year: 2010,
            seq: 1,
            title: 'Color My World',
            note: null,
        });
    });

    it('should accept a half-width bar and trim both parts', () => {
        expect(readSingleTrackLine('2016 02  終於好天氣 | 與方皓玟合唱獨立單曲 ')).toMatchObject({
            title: '終於好天氣',
            note: '與方皓玟合唱獨立單曲',
        });
    });

    it('should split at the first bar only', () => {
        expect(readSingleTrackLine('2017 01 One Punch｜動畫｜主題曲')).toMatchObject({
            title: 'One Punch',
            note: '動畫｜主題曲',
        });
    });

    it('should treat an empty note as no note', () => {
        expect(readSingleTrackLine('2017 02 一生青春｜ ')).toMatchObject({ note: null });
    });

    it('should accept full-width digits and other separators', () => {
        expect(readSingleTrackLine('２０１８．０２ 大叔情歌')).toMatchObject({
            year: 2018,
            seq: 2,
            title: '大叔情歌',
        });
        expect(readSingleTrackLine('2014-1-心照一生')).toMatchObject({ seq: 1, title: '心照一生' });
    });

    it.each([
        ['1. 下一位參賽者'],
        ['2009 歌'],
        ['2009 001 歌'],
        ['2009 00 歌'],
        ['1899 01 歌'],
        ['2009 01 ｜簡介'],
        ['2009 01'],
        ['唱片名稱：單曲'],
    ])('should not read %s', (line) => {
        expect(readSingleTrackLine(line)).toBeNull();
    });

    it('should keep a long note for the parser to check', () => {
        const note = '字'.repeat(NOTE_MAX_CHARS + 1);
        expect(readSingleTrackLine(`2009 01 歌｜${note}`)?.note).toBe(note);
    });
});
