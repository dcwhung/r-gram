import { TEXTURE_SPECS } from './recipes';
import { createTextureCache, texturePx } from './textureCache';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/* 每款紋理 × 裝置像素比只畫一次（R-043、R-045）；未畫好交 null，用嘅地方用平色頂住 */
describe('texturePx', () => {
    it('should scale the dpr-3 size of the design to the device', () => {
        expect(texturePx(512, 3)).toBe(512);
        expect(texturePx(1400, 2)).toBe(934);
        expect(texturePx(512, 1)).toBe(171);
    });

    it('should not paint bigger than dpr 3 or smaller than dpr 1', () => {
        expect(texturePx(512, 4)).toBe(512);
        expect(texturePx(512, 0.5)).toBe(171);
    });
});

describe('createTextureCache', () => {
    it('should have nothing until the texture is painted, then its URL', async () => {
        const cache = createTextureCache(() => Promise.resolve('blob:alu'));
        cache.prepare('alu', 3);
        expect(cache.href('alu', 3)).toBeNull();
        await flush();
        expect(cache.href('alu', 3)).toBe('blob:alu');
    });

    it('should paint the spec of the texture at the size for the device', async () => {
        const paint = vi.fn(() => Promise.resolve('blob:x'));
        createTextureCache(paint).prepare('vinyl', 2);
        await flush();
        expect(paint).toHaveBeenCalledWith(TEXTURE_SPECS.vinyl, 934);
    });

    it('should paint each texture once per dpr however many times it is asked for', async () => {
        const paint = vi.fn(() => Promise.resolve('blob:x'));
        const cache = createTextureCache(paint);
        cache.prepare('alu', 3);
        cache.prepare('alu', 3);
        cache.prepare('knurl', 3);
        await flush();
        cache.prepare('alu', 3);
        cache.prepare('alu', 2);
        await flush();
        expect(paint).toHaveBeenCalledTimes(3);
        expect(cache.href('alu', 2)).toBe('blob:x');
        expect(cache.href('platter', 3)).toBeNull();
    });

    it('should treat any dpr above 3 as 3', async () => {
        const paint = vi.fn(() => Promise.resolve('blob:x'));
        const cache = createTextureCache(paint);
        cache.prepare('grain', 3);
        cache.prepare('grain', 4);
        await flush();
        expect(paint).toHaveBeenCalledTimes(1);
        expect(cache.href('grain', 4)).toBe('blob:x');
    });

    it('should tell the subscribers when a texture is ready and stop after unsubscribing', async () => {
        const cache = createTextureCache(() => Promise.resolve('blob:x'));
        const listener = vi.fn();
        const unsubscribe = cache.subscribe(listener);
        cache.prepare('alu', 3);
        await flush();
        expect(listener).toHaveBeenCalledTimes(1);
        unsubscribe();
        cache.prepare('knurl', 3);
        await flush();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should keep the flat fallback when painting fails', async () => {
        const cache = createTextureCache(() => Promise.reject(new Error('no canvas')));
        cache.prepare('alu', 3);
        await flush();
        expect(cache.href('alu', 3)).toBeNull();
    });
});
