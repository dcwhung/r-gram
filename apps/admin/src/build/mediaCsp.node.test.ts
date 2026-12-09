// @vitest-environment node
/*
 * 同步頁 CSP 嘅 connect-src 收窄到媒體 bucket 嘅 origin（backlog B-092 ⑤，review S-233）：build 時由
 * apps/api/wrangler.toml 嘅 MEDIA_BASE 砌，取代 `https:`（任何 https host）。真 `_headers` 同真 wrangler.toml 都試
 */
import { readFileSync } from 'node:fs';
import { mediaOriginOf, withMediaConnectSrc } from './mediaCsp';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

const HEADERS =
    "  Content-Security-Policy: default-src 'self'; connect-src 'self' https:; img-src 'self'";
const MEDIA = 'https://pub-123.r2.dev';

describe('mediaOriginOf', () => {
    it('should take the origin of MEDIA_BASE in wrangler.toml', () => {
        expect(mediaOriginOf('[vars]\nMEDIA_BASE = "https://pub-123.r2.dev/"\n')).toBe(MEDIA);
    });

    it('should read the committed wrangler.toml', () => {
        expect(mediaOriginOf(read('../../../api/wrangler.toml'))).toMatch(/^https:\/\/[^/]+$/);
    });

    it.each([
        ['no MEDIA_BASE', '[vars]\nWORKER_ORIGIN = "https://a.example"\n'],
        ['a MEDIA_BASE that is not https', 'MEDIA_BASE = "http://pub-123.r2.dev/"'],
        ['a MEDIA_BASE that is not a URL', 'MEDIA_BASE = "pub-123"'],
        ['a commented MEDIA_BASE', '# MEDIA_BASE = "https://pub-123.r2.dev/"'],
    ])('should refuse %s', (_name, toml) => {
        expect(() => mediaOriginOf(toml)).toThrow(/MEDIA_BASE/);
    });
});

describe('withMediaConnectSrc', () => {
    it('should replace any https host with the media origin', () => {
        expect(withMediaConnectSrc(HEADERS, MEDIA)).toBe(
            `  Content-Security-Policy: default-src 'self'; connect-src 'self' ${MEDIA}; img-src 'self'`,
        );
    });

    it('should rewrite the committed _headers and keep everything else', () => {
        const headers = read('../../public/_headers');
        const rewritten = withMediaConnectSrc(headers, MEDIA);
        expect(rewritten).toContain(`connect-src 'self' ${MEDIA};`);
        expect(rewritten).not.toMatch(/connect-src[^;]*https:;/);
        expect(rewritten.replace(MEDIA, 'https:')).toBe(headers);
    });

    it('should fail when the connect-src directive is not there to narrow', () => {
        expect(() => withMediaConnectSrc("default-src 'self'", MEDIA)).toThrow(/connect-src/);
    });
});
