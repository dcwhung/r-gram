import { FAVOURITES_ALBUM_ID, NEUTRAL_ACCENT, NEUTRAL_GLOW, glowColor } from '@r-gram/catalog';
import { DEFAULT_GLOW, FAVOURITES_GLOW, discGlow } from './favouritesAlbum';

/* D175（用戶 2026-12-04）：專輯色冇色相（灰色、計出嚟係近白嘅中性光）就用預設綠色，唔用近白：銀色掣面上睇唔到 */
describe('discGlow', () => {
    it('should use the default green instead of the near-white neutral glow for a grey album', () => {
        expect(glowColor(NEUTRAL_ACCENT)).toBe(NEUTRAL_GLOW);
        expect(discGlow('apollo-18', NEUTRAL_ACCENT)).toBe(DEFAULT_GLOW);
    });

    it('should make the default green the mockup green (KOMOREBI glow, version 25)', () => {
        expect(DEFAULT_GLOW).toBe('hsl(146 95% 52%)');
    });

    it('should keep the glow worked out from a colourful album', () => {
        expect(discGlow('apollo-18', '#4a7fb5')).toBe(glowColor('#4a7fb5'));
    });

    it('should keep the Favourites red', () => {
        expect(discGlow(FAVOURITES_ALBUM_ID, NEUTRAL_ACCENT)).toBe(FAVOURITES_GLOW);
    });
});
