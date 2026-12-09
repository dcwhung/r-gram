import { CJK_FROM, isCjk } from './script';

/* 設計稿：中日韓字由 U+2E80 起（A-015） */
describe('isCjk', () => {
    it.each([
        ['A', false],
        ['é', false],
        ['…', false],
        ['', false],
        [String.fromCodePoint(CJK_FROM - 1), false],
        [String.fromCodePoint(CJK_FROM), true],
        ['橡', true],
        ['、', true],
    ])('should tell whether %j is CJK (%s)', (char, expected) => {
        expect(isCjk(char)).toBe(expected);
    });
});
