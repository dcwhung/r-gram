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
    let idle: (() => void) | null;
    const cancelIdle = vi.fn();
    beforeEach(() => {
        idle = null;
        vi.stubGlobal('requestIdleCallback', (callback: () => void) => {
            idle = callback;
            return 1;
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
        idle?.();
        expect(cache.prepare).toHaveBeenCalledTimes(TEXTURE_KEYS.length);
        TEXTURE_KEYS.forEach((key) => expect(cache.prepare).toHaveBeenCalledWith(key, 3));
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
