/*
 * A-023：immutable 公開檔（img、lyrics）用 Workers Cache API（caches.default），重複請求唔使再讀 R2。
 * - cache key 只由網址砌（唔跟 Origin、query），CORS header 每個請求喺出口先加，cache 入面冇 CORS / Vary
 * - 淨係 cache 200；catalog.json（max-age=60，會變）同錯誤回應一律唔 cache
 * - cache 命中都要照顧 HEAD（冇 body）同 If-None-Match（304）
 */
import { createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import worker from '../src/index';
import { bucketWith } from './catalogFixtures';
import { ORIGIN } from './helpers';
import { webpVp8l } from './imageFixtures';

const PLAYER = 'https://player.example.com';
const IMMUTABLE = 'public, max-age=31536000, immutable';
const TIMED_JSON = JSON.stringify({ synced: true, lines: [{ t: 1000, text: '一' }] });

type Bindings = typeof env;

/** 好似 production 咁有 ExecutionContext，等埋 waitUntil（cache.put）先回 */
const fetchWithContext = async (
    path: string,
    init: RequestInit = {},
    bindings: Bindings = env,
): Promise<Response> => {
    const context = createExecutionContext();
    const request = new Request(new URL(path, ORIGIN), init);
    const response = await worker.fetch(request, bindings, context);
    await waitOnExecutionContext(context);
    return response;
};

const cached = (path: string) => caches.default.match(new Request(new URL(path, ORIGIN)));

// 每個 test 用自己嘅檔名：cache 喺同一個 test 檔入面唔會自動清
const putImage = async (hash: string) => {
    const bytes = webpVp8l(320, 320);
    await env.CATALOG.put(`catalog/v1/img/${hash}.webp`, bytes);
    return { path: `/catalog/v1/img/${hash}.webp`, bytes };
};

const putLyrics = (hash: string) => env.CATALOG.put(`catalog/v1/lyrics/${hash}.json`, TIMED_JSON);

describe('edge cache for immutable catalog files (A-023)', () => {
    it('should serve a repeat image request from the edge cache without reading R2', async () => {
        const { path, bytes } = await putImage('1000000000000001');
        const { bucket, calls } = bucketWith();
        const first = await fetchWithContext(path, {}, { ...env, CATALOG: bucket });
        await first.arrayBuffer();
        const again = await fetchWithContext(path, {}, { ...env, CATALOG: bucket });
        expect(again.status).toBe(200);
        expect(new Uint8Array(await again.arrayBuffer())).toEqual(bytes);
        expect(again.headers.get('content-type')).toBe('image/webp');
        expect(again.headers.get('cache-control')).toBe(IMMUTABLE);
        expect(again.headers.get('etag')).toBe(first.headers.get('etag'));
        expect(again.headers.get('content-security-policy')).toBe("default-src 'none'; sandbox");
        expect(calls.get).toBe(1);
    });

    it('should store only content headers in the cache, never CORS or Vary', async () => {
        const { path } = await putImage('1000000000000002');
        await (await fetchWithContext(path, { headers: { origin: PLAYER } })).arrayBuffer();
        const entry = await cached(path);
        expect(entry?.status).toBe(200);
        expect(entry?.headers.get('cache-control')).toBe(IMMUTABLE);
        expect(entry?.headers.get('access-control-allow-origin')).toBeNull();
        expect(entry?.headers.get('access-control-expose-headers')).toBeNull();
        expect(entry?.headers.get('vary')).toBeNull();
        await entry?.arrayBuffer();
    });

    it('should add CORS per request on a cache hit, whatever origin filled the cache', async () => {
        const { path } = await putImage('1000000000000003');
        const { bucket, calls } = bucketWith();
        const bindings = { ...env, CATALOG: bucket };
        await (await fetchWithContext(path, { headers: { origin: PLAYER } }, bindings)).text();
        const other = await fetchWithContext(
            path,
            { headers: { origin: 'https://evil.example' } },
            bindings,
        );
        expect(other.headers.get('access-control-allow-origin')).toBeNull();
        const player = await fetchWithContext(path, { headers: { origin: PLAYER } }, bindings);
        expect(player.headers.get('access-control-allow-origin')).toBe(PLAYER);
        expect(player.headers.get('vary')).toMatch(/origin/i);
        expect(calls.get).toBe(1);
    });

    it('should share one cache entry whatever the query string is', async () => {
        const { path } = await putImage('1000000000000004');
        const { bucket, calls } = bucketWith();
        const bindings = { ...env, CATALOG: bucket };
        await (await fetchWithContext(path, {}, bindings)).arrayBuffer();
        const busted = await fetchWithContext(`${path}?v=2`, {}, bindings);
        expect(busted.status).toBe(200);
        expect(calls.get).toBe(1);
    });

    it('should answer 304 from the cache when If-None-Match matches', async () => {
        const { path } = await putImage('1000000000000005');
        const { bucket, calls } = bucketWith();
        const bindings = { ...env, CATALOG: bucket };
        const first = await fetchWithContext(path, {}, bindings);
        await first.arrayBuffer();
        const etag = first.headers.get('etag') ?? '';
        const again = await fetchWithContext(
            path,
            { headers: { 'if-none-match': etag } },
            bindings,
        );
        expect(again.status).toBe(304);
        expect(again.headers.get('etag')).toBe(etag);
        expect(await again.text()).toBe('');
        expect(calls.get).toBe(1);
    });

    it('should answer HEAD from the cache without a body', async () => {
        const { path } = await putImage('1000000000000006');
        const { bucket, calls } = bucketWith();
        const bindings = { ...env, CATALOG: bucket };
        await (await fetchWithContext(path, {}, bindings)).arrayBuffer();
        const head = await fetchWithContext(path, { method: 'HEAD' }, bindings);
        expect(head.status).toBe(200);
        expect(head.headers.get('content-type')).toBe('image/webp');
        expect(head.headers.get('cache-control')).toBe(IMMUTABLE);
        expect(await head.text()).toBe('');
        expect(calls.head).toBeUndefined();
    });

    it('should not fill the cache from a HEAD or a 304 (no body to store)', async () => {
        const { path } = await putImage('1000000000000007');
        await (await fetchWithContext(path, { method: 'HEAD' })).text();
        await (await fetchWithContext(path, { headers: { 'if-none-match': '*' } })).text();
        expect(await cached(path)).toBeUndefined();
    });

    it('should cache the stored and the plain lyrics as separate entries', async () => {
        await putLyrics('2000000000000001');
        const { bucket, calls } = bucketWith();
        const bindings = { ...env, CATALOG: bucket };
        const stored = '/catalog/v1/lyrics/2000000000000001.json';
        const plain = '/catalog/v1/lyrics/2000000000000001.plain.json';
        await (await fetchWithContext(stored, {}, bindings)).text();
        await (await fetchWithContext(plain, {}, bindings)).text();
        const storedAgain = await fetchWithContext(stored, {}, bindings);
        const plainAgain = await fetchWithContext(plain, {}, bindings);
        expect(await storedAgain.text()).toBe(TIMED_JSON);
        expect(await plainAgain.json()).toEqual({ synced: false, lines: [{ text: '一' }] });
        expect(plainAgain.headers.get('etag')).toMatch(/-plain"$/);
        expect(calls.get).toBe(2);
    });

    it('should never cache the mutable catalog.json', async () => {
        await env.CATALOG.put('catalog/v1/catalog.json', '{"v":1}', {
            customMetadata: { hash: 'h1' },
        });
        const { bucket, calls } = bucketWith();
        const bindings = { ...env, CATALOG: bucket };
        await (await fetchWithContext('/catalog/v1/catalog.json', {}, bindings)).text();
        await (await fetchWithContext('/catalog/v1/catalog.json', {}, bindings)).text();
        expect(calls.get).toBe(2);
        expect(await cached('/catalog/v1/catalog.json')).toBeUndefined();
    });

    it('should not cache a 404, so a file stored later is served', async () => {
        const path = '/catalog/v1/img/1000000000000008.webp';
        expect((await fetchWithContext(path)).status).toBe(404);
        expect(await cached(path)).toBeUndefined();
        await putImage('1000000000000008');
        expect((await fetchWithContext(path)).status).toBe(200);
    });
});
