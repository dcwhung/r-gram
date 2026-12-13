// @vitest-environment node
/*
 * A-004（v1.0.0 audit）：播放端 Vercel 嘅安全同 cache header。Root Directory = apps/player，所以 Vercel 讀
 * apps/player/vercel.json。驗真檔：必要 header 齊、CSP 今個版本只係 Report-Only、CSP 嘅外部 origin 同
 * apps/api/wrangler.toml 嘅 WORKER_ORIGIN（catalog、封面、歌詞）同 MEDIA_BASE（音檔、MV、字體）一致。
 */
import { existsSync, readFileSync } from 'node:fs';

interface HeaderEntry {
    key: string;
    value: string;
}
interface HeaderRule {
    source: string;
    headers: HeaderEntry[];
}
interface VercelConfig {
    headers?: HeaderRule[];
    git?: { deploymentEnabled?: Record<string, boolean> };
}

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

const VERCEL_JSON = new URL('../../vercel.json', import.meta.url);
/** 檔案唔見咗 = 冇 header（測試照 fail，唔係載入錯誤） */
const config: VercelConfig = existsSync(VERCEL_JSON)
    ? (JSON.parse(readFileSync(VERCEL_JSON, 'utf8')) as VercelConfig)
    : {};
const rules = config.headers ?? [];

const ALL_PATHS = '/(.*)';
const NO_CACHE = 'no-cache';

/** 某個 source 嘅某個 header（大小寫唔理）；冇 = undefined */
const headerOf = (source: string, key: string): string | undefined =>
    rules
        .find((rule) => rule.source === source)
        ?.headers.find((header) => header.key.toLowerCase() === key.toLowerCase())?.value;

/** wrangler.toml 入面 `NAME = "https://…"`（行頭，註解行唔計）嘅 origin */
const tomlOrigin = (toml: string, name: string): string => {
    const match = new RegExp(`^${name}\\s*=\\s*"([^"]+)"`, 'm').exec(toml);
    if (!match?.[1]) throw new Error(`${name} missing in wrangler.toml`);
    return new URL(match[1]).origin;
};

const wrangler = read('../../../api/wrangler.toml');
const WORKER = tomlOrigin(wrangler, 'WORKER_ORIGIN');
const MEDIA = tomlOrigin(wrangler, 'MEDIA_BASE');

/** CSP 入面一個 directive 嘅 source 清單 */
const directive = (csp: string, name: string): string[] =>
    csp
        .split(';')
        .map((part) => part.trim().split(/\s+/))
        .find(([directiveName]) => directiveName === name)
        ?.slice(1) ?? [];

describe('player vercel.json', () => {
    it('should give every rule a source and key/value headers', () => {
        expect(rules.length).toBeGreaterThan(0);
        for (const rule of rules) {
            expect(rule.source).toMatch(/^\//);
            expect(rule.headers.length).toBeGreaterThan(0);
            for (const header of rule.headers) {
                expect(header.key).toMatch(/^[A-Za-z-]+$/);
                expect(header.value.trim()).not.toBe('');
            }
        }
    });

    it.each([
        ['X-Content-Type-Options', 'nosniff'],
        ['Referrer-Policy', 'strict-origin-when-cross-origin'],
    ])('should send %s: %s on every path', (key, value) => {
        expect(headerOf(ALL_PATHS, key)).toBe(value);
    });

    // 播放端冇登入、冇表單，跟 903-player 唔擋 iframe，等 device simulator 載入得到；
    // simulator 上線後改做 enforcing CSP frame-ancestors 只放行佢嘅 origin
    it('should not block framing with X-Frame-Options', () => {
        expect(headerOf(ALL_PATHS, 'X-Frame-Options')).toBeUndefined();
    });

    it('should turn off device features the app never uses', () => {
        const policy = headerOf(ALL_PATHS, 'Permissions-Policy') ?? '';
        for (const feature of ['camera', 'microphone', 'geolocation']) {
            expect(policy).toContain(`${feature}=()`);
        }
        // 播放同 MV 要用嘅唔可以關
        expect(policy).not.toMatch(/autoplay|fullscreen|picture-in-picture/);
    });

    it('should keep hashed assets for a year', () => {
        expect(headerOf('/assets/(.*)', 'Cache-Control')).toBe(
            'public, max-age=31536000, immutable',
        );
    });

    it.each(['/', '/index.html', '/sw.js', '/manifest.webmanifest'])(
        'should revalidate %s every time so app updates reach users',
        (source) => {
            expect(headerOf(source, 'Cache-Control')).toBe(NO_CACHE);
        },
    );
});

/** Claude cloud session 嘅 branch 前綴：每次 push 都唔應該出 preview（慳 build 同 storage） */
const CLAUDE_BRANCHES = 'claude/*';

describe('player vercel.json git deployments', () => {
    it('should skip preview deployments for Claude session branches', () => {
        expect(config.git?.deploymentEnabled?.[CLAUDE_BRANCHES]).toBe(false);
    });

    it('should not disable the production or develop branches', () => {
        const enabled = config.git?.deploymentEnabled ?? {};
        expect(enabled['main']).not.toBe(false);
        expect(enabled['develop']).not.toBe(false);
    });
});

describe('player vercel.json CSP', () => {
    const csp = headerOf(ALL_PATHS, 'Content-Security-Policy-Report-Only') ?? '';

    it('should only report (not enforce) the CSP in this release', () => {
        expect(csp).not.toBe('');
        expect(headerOf(ALL_PATHS, 'Content-Security-Policy')).toBeUndefined();
    });

    it.each([
        ['default-src', ["'self'"]],
        ['script-src', ["'self'"]],
        ['style-src', ["'self'"]],
        ['object-src', ["'none'"]],
        ['base-uri', ["'none'"]],
        ['frame-ancestors', ["'none'"]],
        ['worker-src', ["'self'"]],
    ])('should set %s to %j', (name, sources) => {
        expect(directive(csp, name)).toEqual(sources);
    });

    it('should allow the Worker for catalog, covers and lyrics', () => {
        expect(directive(csp, 'connect-src')).toEqual(expect.arrayContaining(["'self'", WORKER]));
        expect(directive(csp, 'img-src')).toEqual(
            expect.arrayContaining(["'self'", WORKER, 'data:', 'blob:']),
        );
    });

    it('should allow the media bucket for audio, MV and the slab font', () => {
        expect(directive(csp, 'media-src')).toEqual(expect.arrayContaining([MEDIA]));
        expect(directive(csp, 'font-src')).toEqual(expect.arrayContaining(["'self'", MEDIA]));
        // Service Worker 離線 cache 遠端字體係 fetch
        expect(directive(csp, 'connect-src')).toContain(MEDIA);
    });

    it('should not allow inline or eval scripts', () => {
        expect(csp).not.toMatch(/'unsafe-inline'|'unsafe-eval'/);
    });
});
