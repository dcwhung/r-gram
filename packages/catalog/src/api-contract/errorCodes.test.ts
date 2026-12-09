import { API_ERROR_CODE } from './errorCodes';

const UPPER_SNAKE = /^[A-Z]+(?:_[A-Z]+)*$/;

describe('API_ERROR_CODE', () => {
    it('should use unique upper snake case codes when listing Worker error codes', () => {
        const codes = Object.values(API_ERROR_CODE);
        expect(new Set(codes).size).toBe(codes.length);
        for (const code of codes) expect(code).toMatch(UPPER_SNAKE);
    });

    it('should keep the code the admin stops on when the session expires', () => {
        expect(API_ERROR_CODE.unauthorized).toBe('UNAUTHORIZED');
    });
});
