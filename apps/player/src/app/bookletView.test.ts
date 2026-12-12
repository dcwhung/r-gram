import type { CatalogTrack } from '@r-gram/catalog';
import { creditsLowered, hasIntroNote, hasOriginLine } from './bookletView';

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

/* D201、W-176：左上有單曲簡介（「第 nn 首」行移低一行）先當有簡介；空白簡介、冇歌唔算 */
describe('hasIntroNote', () => {
    it('should see a note on the song', () => {
        expect(hasIntroNote({ track: track('單曲簡介') })).toBe(true);
    });

    it.each([
        ['no note', track(null)],
        ['a blank note', track('  ')],
        ['no song', null],
    ])('should see no note with %s', (_case, song) => {
        expect(hasIntroNote({ track: song })).toBe(false);
    });
});

/* CUI-0004（W-178）：左上有原本嗰隻碟一行（Favourites 單曲，有冇簡介都係）；HomeView 歌書歌詞讓開佢 */
describe('hasOriginLine', () => {
    it.each([
        ['a note', track('單曲簡介')],
        ['no note', track(null)],
    ])('should see the original-album line with %s', (_case, song) => {
        expect(hasOriginLine({ track: song, origin: ORIGIN })).toBe(true);
    });

    it.each([
        ['no original album', track('單曲簡介'), null],
        ['no song', null, ORIGIN],
    ])('should see no original-album line with %s', (_case, song, origin) => {
        expect(hasOriginLine({ track: song, origin })).toBe(false);
    });
});
