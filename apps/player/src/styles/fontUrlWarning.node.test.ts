// @vitest-environment node
import { remoteFontWarning } from '../../vite.config';

/*
 * B-137：`VITE_FONT_URL` 被拒嘅 build 警告要講啱原因。帶帳號密碼或者反斜線嘅都係 https 網址，
 * 講「is not an https URL」會令人誤會。
 */
const USABLE_PREFIX = 'VITE_FONT_URL is not a usable https URL';

describe('remoteFontWarning', () => {
    it.each([undefined, '', '   ', 'https://media.example.com/fonts/slab.woff2'])(
        'should not warn when the value is %j',
        (value) => {
            expect(remoteFontWarning(value)).toBeNull();
        },
    );

    it.each([
        ['fonts/slab.woff2', 'not an absolute URL'],
        ['http://media.example.com/fonts/slab.woff2', 'not https'],
        [
            'https://user:secret@media.example.com/fonts/slab.woff2',
            'contains a username or password',
        ],
        ['https://media.example.com/fonts/slab.woff2?v=1\\', 'contains a backslash'],
    ])('should give the reason when %j is rejected', (value, reason) => {
        const warning = remoteFontWarning(value);
        expect(warning).toContain(USABLE_PREFIX);
        expect(warning).toContain(reason);
        expect(warning).toContain('using the bundled font only');
    });
});
