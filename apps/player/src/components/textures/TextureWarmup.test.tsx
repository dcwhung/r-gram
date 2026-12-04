import { cleanup, render } from '@testing-library/react';
import { TEXTURE_KEYS } from './recipes';
import type { TextureCache } from './textureCache';
import { TextureWarmup } from './TextureWarmup';

const fakeCache = () => ({
    prepare: vi.fn<TextureCache['prepare']>(),
    href: () => null,
    subscribe: () => () => undefined,
});

/* 同 VinylLayerWarmup（S-313、T-122）：Preload 之後、瀏覽器有空先畫齊全部紋理 */
describe('TextureWarmup', () => {
    let idles: (() => void)[];
    const cancelIdle = vi.fn();
    const runIdles = () => {
        for (let i = 0; i < idles.length; i++) idles[i]?.();
    };
    beforeEach(() => {
        idles = [];
        vi.stubGlobal('requestIdleCallback', (callback: () => void) => {
            idles.push(callback);
            return idles.length;
        });
        vi.stubGlobal('cancelIdleCallback', cancelIdle);
        vi.stubGlobal('devicePixelRatio', 3);
    });
    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
    });

    it('should paint every texture and the grain for this screen when the browser is idle', () => {
        const cache = fakeCache();
        render(<TextureWarmup cache={cache} />);
        expect(cache.prepare).not.toHaveBeenCalled();
        runIdles();
        expect(cache.prepare).toHaveBeenCalledTimes(TEXTURE_KEYS.length);
        TEXTURE_KEYS.forEach((key) => expect(cache.prepare).toHaveBeenCalledWith(key, 3));
    });

    // T-148：每款一個空檔（一次過畫齊 7 款喺 4 倍減速係 > 2 秒嘅 long task）
    it('should paint one texture per idle callback', () => {
        const cache = fakeCache();
        render(<TextureWarmup cache={cache} />);
        idles[0]?.();
        expect(cache.prepare).toHaveBeenCalledTimes(1);
        idles[1]?.();
        expect(cache.prepare).toHaveBeenCalledTimes(2);
    });

    it('should draw nothing', () => {
        const { container } = render(<TextureWarmup cache={fakeCache()} />);
        expect(container.childElementCount).toBe(0);
    });

    it('should not paint anything once it has gone before the browser was idle', () => {
        const cache = fakeCache();
        render(<TextureWarmup cache={cache} />).unmount();
        expect(cancelIdle).toHaveBeenCalled();
    });
});
