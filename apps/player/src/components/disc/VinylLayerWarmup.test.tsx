import { cleanup, render } from '@testing-library/react';
import { fitStage } from '../../stage/fitStage';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { StageContext } from '../../stage/StageContext';
import { DISC_STYLE } from './discStyle';
import { rasterPxFor, vinylLayerRequest } from './vinylLayer';
import { platterShadowRequest } from '../platter/platterShadow';
import { shadowLayerRequest } from './shadowLayer';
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

    /*
     * T-146（第 25 版）：黑膠 + 圓標改用 T-143 嘅 `vinyl` 紋理（Preload 期間 `warmTextures` 預先畫），唔再砌靜止層；
     * 圖案黑膠嘅靜止層同兩款落影圖照舊；加唱盤落影圖
     */
    it('should prepare the picture-disc layer, both disc shadows and the platter shadow when the browser is idle, at the size the discs will use', () => {
        const cache = fakeCache();
        renderWarmup(cache);
        expect(cache.prepare).not.toHaveBeenCalled();
        idle?.();
        // T-131：連埋碟疊用嘅兩款落影圖
        const discPx = rasterPxFor(PHONE_LAYOUT.disc.r * 2, PHONE.unit, 3);
        expect(cache.prepare).toHaveBeenCalledTimes(4);
        expect(cache.prepare).toHaveBeenCalledWith(platterShadowRequest(PHONE_LAYOUT, discPx));
        expect(cache.prepare).toHaveBeenCalledWith(vinylLayerRequest(PHONE_LAYOUT, PHONE.unit, 3));
        [DISC_STYLE.VINYL_LABEL, DISC_STYLE.PICTURE_DISC].forEach((style) => {
            expect(cache.prepare).toHaveBeenCalledWith(
                shadowLayerRequest(PHONE_LAYOUT, style, discPx),
            );
        });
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
