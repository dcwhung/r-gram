import { TEXTURE_SPECS } from './recipes';
import { TEXTURE_KEYS } from './recipes';
import { createTextureCache, type TextureCache, texturePx, warmTextures } from './textureCache';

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

    it('should settle the preparation once the texture is painted, and share it between asks', async () => {
        let finish: (url: string) => void = () => {};
        const paint = vi.fn(() => new Promise<string>((resolve) => (finish = resolve)));
        const cache = createTextureCache(paint);
        const done = vi.fn();
        const first = cache.prepare('alu', 3);
        void first.then(done);
        expect(cache.prepare('alu', 3)).toBe(first);
        await flush();
        expect(done).not.toHaveBeenCalled();
        finish('blob:alu');
        await flush();
        expect(done).toHaveBeenCalled();
    });

    it('should settle the preparation when painting fails', async () => {
        const cache = createTextureCache(() => Promise.reject(new Error('no canvas')));
        await expect(cache.prepare('alu', 3)).resolves.toBeUndefined();
    });
});

/* U-34：Preload 期間逐格畫一款（唔係等空檔：Safari 冇 requestIdleCallback 要等 1.5 秒），畫齊先完成 */
describe('warmTextures', () => {
    const fakeCache = () => {
        const finishes: (() => void)[] = [];
        const prepare = vi.fn<TextureCache['prepare']>(
            () => new Promise<void>((resolve) => finishes.push(resolve)),
        );
        const cache: TextureCache = { prepare, href: () => null, subscribe: () => () => {} };
        return { cache, prepare, finishAll: () => finishes.forEach((finish) => finish()) };
    };
    const controlledFrames = () => {
        const frames: (() => void)[] = [];
        const nextFrame = () => new Promise<void>((resolve) => frames.push(resolve));
        const runFrame = async () => {
            frames.shift()?.();
            await flush();
        };
        return { nextFrame, runFrame };
    };

    it('should start one texture per frame, in order, for the given dpr', async () => {
        const { cache, prepare } = fakeCache();
        const { nextFrame, runFrame } = controlledFrames();
        void warmTextures(cache, TEXTURE_KEYS, 2, nextFrame);
        expect(prepare).toHaveBeenCalledTimes(1);
        expect(prepare).toHaveBeenLastCalledWith(TEXTURE_KEYS[0], 2);
        await runFrame();
        expect(prepare).toHaveBeenCalledTimes(2);
        expect(prepare).toHaveBeenLastCalledWith(TEXTURE_KEYS[1], 2);
        for (let i = 2; i < TEXTURE_KEYS.length; i += 1) await runFrame();
        expect(prepare.mock.calls.map(([key]) => key)).toEqual(TEXTURE_KEYS);
    });

    it('should finish only once every texture is painted', async () => {
        const { cache, finishAll } = fakeCache();
        const { nextFrame, runFrame } = controlledFrames();
        const done = vi.fn();
        void warmTextures(cache, TEXTURE_KEYS, 3, nextFrame).then(done);
        for (let i = 1; i < TEXTURE_KEYS.length; i += 1) await runFrame();
        expect(done).not.toHaveBeenCalled();
        finishAll();
        await flush();
        expect(done).toHaveBeenCalled();
    });
});
