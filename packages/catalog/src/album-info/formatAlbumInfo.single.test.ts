import { formatAlbumInfo } from './formatAlbumInfo';
import { parseAlbumInfo } from './parseAlbumInfo';

const FIELDS = {
    title: '單曲',
    year: null,
    tracks: [
        { no: 2, title: 'Color My World', year: 2010, seq: 1, note: null },
        { no: 1, title: '幪面超人Climax Jump', year: 2009, seq: 1, note: '特攝主題曲' },
    ],
};

describe('formatAlbumInfo (single)', () => {
    it('should write year, padded sequence, title and note in track order', () => {
        expect(formatAlbumInfo(FIELDS, 'single')).toBe(
            [
                '唱片名稱：單曲',
                '曲目：',
                '2009 01 幪面超人Climax Jump｜特攝主題曲',
                '2010 01 Color My World',
                '',
            ].join('\n'),
        );
    });

    it('should read back what it writes', () => {
        const info = parseAlbumInfo(formatAlbumInfo(FIELDS, 'single'), 'single');
        expect(info.checks).toEqual([]);
        expect(
            info.tracks.map(({ no, year, seq, title, note }) => ({ no, year, seq, title, note })),
        ).toEqual([
            { no: 1, year: 2009, seq: 1, title: '幪面超人Climax Jump', note: '特攝主題曲' },
            { no: 2, year: 2010, seq: 1, title: 'Color My World', note: null },
        ]);
    });

    it('should fall back to the numbered form for a track without a year and sequence', () => {
        const fields = { title: '單曲', year: null, tracks: [{ no: 3, title: '鬼叫你窮' }] };
        expect(formatAlbumInfo(fields, 'single')).toBe('唱片名稱：單曲\n曲目：\n3. 鬼叫你窮\n');
    });
});
