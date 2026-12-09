/* audit A-018：曲詞編監四個欄 → TrackCredits（歌曲 API 同生成 catalog 共用） */
import { creditsOf } from '../src/lib/credits';

const ROW = { composer: '作曲', lyricist: ' ', arranger: null, producer: '監製', extra: 'x' };

describe('creditsOf', () => {
    it('should copy only the four credit columns when no clean-up is given', () => {
        expect(creditsOf(ROW)).toEqual({
            composer: '作曲',
            lyricist: ' ',
            arranger: null,
            producer: '監製',
        });
    });

    it('should pass every value through the clean-up when one is given', () => {
        const blankToNull = (value: string | null) => (value?.trim() ? value : null);
        expect(creditsOf(ROW, blankToNull)).toEqual({
            composer: '作曲',
            lyricist: null,
            arranger: null,
            producer: '監製',
        });
    });
});
