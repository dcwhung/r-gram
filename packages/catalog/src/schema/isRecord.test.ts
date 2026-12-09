import { isRecord } from './isRecord';

describe('isRecord', () => {
    it('should accept a plain object', () => {
        expect(isRecord({})).toBe(true);
        expect(isRecord({ a: 1 })).toBe(true);
    });

    it.each([
        ['null', null],
        ['an array', []],
        ['a string', 'a'],
        ['a number', 1],
        ['undefined', undefined],
    ])('should refuse %s', (_case, value) => {
        expect(isRecord(value)).toBe(false);
    });
});
