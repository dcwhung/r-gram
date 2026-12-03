import { useEffect, useMemo } from 'react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { onIdle } from '../../utils/idle';
import { shadowLayerRequest } from './shadowLayer';
import { VINYL_STYLES } from './vinylLayer';
import { SHARED_VINYL_LAYERS, type VinylLayerCache } from './vinylLayerCache';
import { useRasterPx, useVinylLayerRequests, type VinylLayerLayout } from './useVinylLayerRequest';

interface VinylLayerWarmupProps {
    layout?: VinylLayerLayout;
    cache?: VinylLayerCache;
}

/**
 * 開 app 就預先砌兩款黑膠嘅靜止層（S-313：圖案碟第一次出現先砌，第一次轉去 EP 會頓一格）。
 * 瀏覽器有空先做（唔同 Preload 搶，唔阻佢完成）；大細同碟面一樣（S-307）。乜都唔畫；要喺 <Stage> 入面（攞縮放）
 */
export const VinylLayerWarmup = ({
    layout = PHONE_LAYOUT,
    cache = SHARED_VINYL_LAYERS,
}: VinylLayerWarmupProps) => {
    const layers = useVinylLayerRequests(layout, VINYL_STYLES);
    const discPx = useRasterPx(layout);
    // T-131：連埋碟疊用嘅兩款落影圖
    const requests = useMemo(
        () => [
            ...layers,
            ...VINYL_STYLES.map((style) => shadowLayerRequest(layout, style, discPx)),
        ],
        [layers, layout, discPx],
    );
    useEffect(
        () => onIdle(() => requests.forEach((request) => cache.prepare(request))),
        [requests, cache],
    );
    return null;
};
