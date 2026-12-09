// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BACKDROP_COLORS } from './backdropColors';

const tokens = readFileSync(
    fileURLToPath(new URL('../styles/tokens.css', import.meta.url)),
    'utf8',
);

/*
 * B-094 ④：theme-color meta 唔食 CSS 變數，所以 TS 有一份底色實色表。
 * 呢度對住 tokens.css：改咗 token 唔記得改表就會 fail，唔會靜靜雞唔一致。
 */
describe('backdrop colours', () => {
    it.each(Object.entries(BACKDROP_COLORS))('should match %s in tokens.css', (token, hex) => {
        expect(tokens).toContain(`${token}: ${hex};`);
    });
});
