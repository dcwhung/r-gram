import { TITLE_MAX_CHARS } from '../song-text/limits';
import { NOTE_MAX_CHARS } from './limits';
import { parseAlbumInfo } from './parseAlbumInfo';

/** 用戶嘅 `single-01-singles/info.txt`（Functional Spec §CR-022） */
const SINGLES = [
    '唱片名稱：單曲',
    '',
    '曲目：',
    '2009 01 幪面超人Climax Jump｜特攝《幪面超人電王》主題曲',
    '2010 01 Color My World｜《太陽計劃2010》主題曲',
    '2012 01 鬼叫你窮｜電視劇《有房出租2010》片頭曲',
    '2014 01 心照一生｜電影《掃毒》主題曲',
    '2014 02 誓要入刀山｜電影《掃毒》插曲',
    '2016 01 天光了｜回應香港學童輕生事件獨立單曲',
    '2016 02 終於好天氣｜與方皓玟合唱獨立單曲',
    '2017 01 One Punch｜動畫《一拳超人》主題曲',
    '2017 02 一生青春｜《RubberBand x Yellow! 乾杯音樂會2017》主題曲',
    '2018 01 逆流之歌｜電影《逆流大叔》主題曲',
    '2018 02 大叔情歌｜電影《逆流大叔》插曲',
    '2019 01 天光了 2019｜舊歌新詞回應社會氣氛獨立單曲',
    '2024 01 讓世界都懂｜宣明會《守護脆弱孩子》計劃主題曲',
].join('\n');

const codes = (text: string) =>
    parseAlbumInfo(text, 'single').checks.map(({ code, line }) => [code, line]);

describe('parseAlbumInfo (single)', () => {
    it('should number the tracks in the order of the lines', () => {
        const info = parseAlbumInfo(SINGLES, 'single');
        expect(info.title).toBe('單曲');
        expect(info.checks).toEqual([]);
        expect(info.tracks).toHaveLength(13);
        expect(info.tracks[0]).toEqual({
            no: 1,
            year: 2009,
            seq: 1,
            title: '幪面超人Climax Jump',
            note: '特攝《幪面超人電王》主題曲',
            line: 4,
        });
        expect(info.tracks.map(({ no, title }) => [no, title]).slice(-2)).toEqual([
            [12, '天光了 2019'],
            [13, '讓世界都懂'],
        ]);
    });

    it('should keep the order of the file, not sort by year', () => {
        const info = parseAlbumInfo(
            '曲目：\n2018 01 逆流之歌\n2009 01 幪面超人Climax Jump',
            'single',
        );
        expect(info.tracks.map(({ no, year }) => [no, year])).toEqual([
            [1, 2018],
            [2, 2009],
        ]);
    });

    it('should skip a repeated year and sequence', () => {
        const text = '唱片名稱：單曲\n2009 01 甲\n2009 1 乙\n2010 01 丙';
        const info = parseAlbumInfo(text, 'single');
        expect(info.tracks.map(({ no, title }) => [no, title])).toEqual([
            [1, '甲'],
            [2, '丙'],
        ]);
        expect(info.checks).toEqual([
            {
                level: 'warning',
                code: 'INFO_DUPLICATE_CODE',
                line: 3,
                params: { code: '2009 01' },
            },
        ]);
    });

    it('should skip a numbered line and other unknown lines', () => {
        expect(codes('唱片名稱：單曲\n1. 下一位參賽者\n2009 01 甲')).toEqual([
            ['INFO_UNKNOWN_LINE', 2],
        ]);
    });

    it('should skip a line whose title or note is too long', () => {
        const longTitle = `2009 01 ${'字'.repeat(TITLE_MAX_CHARS + 1)}`;
        const longNote = `2010 01 歌｜${'字'.repeat(NOTE_MAX_CHARS + 1)}`;
        const info = parseAlbumInfo(
            `唱片名稱：單曲\n${longTitle}\n${longNote}\n2011 01 乙`,
            'single',
        );
        expect(info.tracks.map(({ no, title }) => [no, title])).toEqual([[1, '乙']]);
        expect(info.checks.map(({ code, line, params }) => [code, line, params])).toEqual([
            ['INFO_TOO_LONG', 2, { max: TITLE_MAX_CHARS }],
            ['INFO_TOO_LONG', 3, { max: NOTE_MAX_CHARS }],
        ]);
    });

    it('should still read numbered lines by default', () => {
        const info = parseAlbumInfo('唱片名稱：A\n1. 甲\n2009 01 乙');
        expect(info.tracks).toEqual([{ no: 1, title: '甲', line: 2 }]);
        expect(info.checks.map(({ code }) => code)).toEqual(['INFO_UNKNOWN_LINE']);
    });
});
