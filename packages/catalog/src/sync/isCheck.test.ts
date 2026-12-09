import { checkOf } from './checks';
import { isCheck } from './isCheck';

describe('isCheck', () => {
    it('should accept checks built by checkOf', () => {
        expect(isCheck(checkOf('NO_INFO'))).toBe(true);
        expect(
            isCheck(checkOf('TEXT_INVALID', { key: 'a/01.txt', line: 3, no: 1 }, { reason: 'X' })),
        ).toBe(true);
    });

    it.each([
        ['null', null],
        ['an array', []],
        ['an unknown code', { level: 'error', code: 'NOT_A_CODE', params: {} }],
        ['an unknown level', { level: 'fatal', code: 'NO_INFO', params: {} }],
        ['no params', { level: 'warning', code: 'NO_INFO' }],
        ['params that are not values', { level: 'warning', code: 'NO_INFO', params: { a: {} } }],
        ['a key that is not text', { level: 'warning', code: 'NO_INFO', params: {}, key: 1 }],
        [
            'a line that is not a number',
            { level: 'warning', code: 'NO_INFO', params: {}, line: '1' },
        ],
        [
            'a track number that is not a number',
            { level: 'warning', code: 'NO_INFO', params: {}, no: '1' },
        ],
        ['an inherited code', { level: 'warning', code: 'toString', params: {} }],
    ])('should refuse %s', (_case, value) => {
        expect(isCheck(value)).toBe(false);
    });
});
