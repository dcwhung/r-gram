import { isHexColour } from './hexColour';

describe('isHexColour', () => {
    it.each(['#000000', '#c8a45a', '#C8A45A'])('should accept %j', (value) => {
        expect(isHexColour(value)).toBe(true);
    });

    it.each([
        ['a short form', '#fff'],
        ['no hash', 'c8a45a'],
        ['a non-hex digit', '#c8a45g'],
        ['an alpha channel', '#c8a45aff'],
        ['surrounding space', ' #c8a45a'],
        ['a number', 0xc8a45a],
        ['null', null],
    ])('should refuse %s', (_case, value) => {
        expect(isHexColour(value)).toBe(false);
    });
});
