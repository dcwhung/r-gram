import type { CatalogTrack } from '@r-gram/catalog';
import { creditsLowered } from './bookletView';

const track = (note: string | null): Pick<CatalogTrack, 'note'> => ({ note });
const ORIGIN = '原收錄於《Apollo 18》（2009）';

/* D203（B-129）：左上同時有簡介同原本嗰隻碟（Favourites 單曲有簡介）先將曲詞編監向下移一行 */
describe('creditsLowered', () => {
    it('should lower the credits when the song shows both a note and the original album', () => {
        expect(creditsLowered({ track: track('單曲簡介'), origin: ORIGIN })).toBe(true);
    });

    it.each([
        ['a note only', track('單曲簡介'), null],
        ['the original album only', track(null), ORIGIN],
        ['a blank note', track('  '), ORIGIN],
        ['no song', null, ORIGIN],
    ])('should keep the credits in place with %s', (_case, song, origin) => {
        expect(creditsLowered({ track: song, origin })).toBe(false);
    });
});
