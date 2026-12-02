import { cleanup, render } from '@testing-library/react';
import { fitStage } from '../../stage/fitStage';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { StageContext } from '../../stage/StageContext';
import { DISC_STYLE } from './discStyle';
import { vinylLayerRequest } from './vinylLayer';
import type { VinylLayerCache } from './vinylLayerCache';
import { VinylLayerWarmup } from './VinylLayerWarmup';

const PHONE = fitStage(393, 852);

const fakeCache = () => ({
    prepare: vi.fn<VinylLayerCache['prepare']>(),
    href: () => 'data:',
    subscribe: () => () => undefined,
});

const renderWarmup = (cache: VinylLayerCache) =>
    render(
        <StageContext.Provider value={PHONE}>
            <svg>
                <VinylLayerWarmup layout={PHONE_LAYOUT} cache={cache} />
            </svg>
        </StageContext.Provider>,
    );

/*
 * S-313：圖案碟嘅靜止層要第一次出現先光柵化，第一次轉去 EP 嗰下有一格約 117 ms。開 app（Preload 期間）
 * 瀏覽器有空就兩款都預先砌好，唔阻 Preload 完成；用嘅大細同碟面一樣（S-307），之後碟面直接攞到 PNG
 */
describe('VinylLayerWarmup', () => {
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
    // 先拆（拆嗰陣會叫 cancelIdleCallback），再還原 global
    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
    });

    it('should prepare both vinyl styles when the browser is idle, at the size the discs will use', () => {
        const cache = fakeCache();
        renderWarmup(cache);
        expect(cache.prepare).not.toHaveBeenCalled();
        idle?.();
        expect(cache.prepare).toHaveBeenCalledTimes(2);
        [DISC_STYLE.VINYL_LABEL, DISC_STYLE.PICTURE_DISC].forEach((style) =>
            expect(cache.prepare).toHaveBeenCalledWith(
                vinylLayerRequest(PHONE_LAYOUT, style, PHONE.unit, 3),
            ),
        );
    });

    it('should draw nothing', () => {
        expect(renderWarmup(fakeCache()).container.querySelector('svg')?.childElementCount).toBe(0);
    });

    it('should not prepare anything once it has gone before the browser was idle', () => {
        const cache = fakeCache();
        renderWarmup(cache).unmount();
        expect(cancelIdle).toHaveBeenCalled();
    });
});
