/* A-023 edgeCache helper：邊啲 Cache-Control 可以入 edge cache、cache key 點砌 */
import { createEdgeCache, edgeCacheKey, isEdgeCacheable } from '../src/catalog/edgeCache';
import { CATALOG_CACHE, IMMUTABLE_CACHE, NO_STORE } from '../src/config';

describe('isEdgeCacheable', () => {
    it('should accept the immutable public cache', () => {
        expect(isEdgeCacheable(IMMUTABLE_CACHE)).toBe(true);
    });

    it.each([
        CATALOG_CACHE,
        NO_STORE,
        'private, max-age=31536000, immutable',
        'public, no-cache, immutable',
        'no-store, immutable',
        '',
    ])('should reject a cache that is mutable or private: %s', (cacheControl) => {
        expect(isEdgeCacheable(cacheControl)).toBe(false);
    });
});

describe('edgeCacheKey', () => {
    it('should keep only the URL without query or fragment, as a GET', () => {
        const key = edgeCacheKey('https://api.example.com/catalog/v1/img/a.webp?v=1#x');
        expect(key.url).toBe('https://api.example.com/catalog/v1/img/a.webp');
        expect(key.method).toBe('GET');
        expect([...key.headers.keys()]).toEqual([]);
    });
});

describe('createEdgeCache.match', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should treat a Cache API failure as a miss so the Worker falls back to R2 (S-738)', async () => {
        vi.spyOn(caches.default, 'match').mockRejectedValue(new Error('cache unavailable'));
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const edge = createEdgeCache('https://api.example.com/catalog/v1/img/a.webp', {
            waitUntil: () => undefined,
        });
        await expect(edge.match()).resolves.toBeUndefined();
    });
});
