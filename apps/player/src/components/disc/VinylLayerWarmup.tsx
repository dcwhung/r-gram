import { useEffect, useMemo } from 'react';
import { PHONE_LAYOUT, type StageLayout } from '../../stage/layouts';
import { platterShadowRequest } from '../platter/platterShadow';
import { onIdle } from '../../utils/idle';
import { shadowLayerRequest } from './shadowLayer';
import { VINYL_STYLES } from './vinylLayer';
import { SHARED_VINYL_LAYERS, type VinylLayerCache } from './vinylLayerCache';
import { useRasterPx, useVinylLayerRequest, type VinylLayerLayout } from './useVinylLayerRequest';

interface VinylLayerWarmupProps {
    layout?: VinylLayerLayout & Pick<StageLayout, 'platter'>;
    cache?: VinylLayerCache;
}

/**
 * 開 app 就預先砌圖案黑膠嘅靜止層（S-313：圖案碟第一次出現先砌，第一次轉去 EP 會頓一格）同兩款黑膠嘅落影圖
 *（T-131）同唱盤落影圖（T-146）。黑膠 + 圓標用 T-143 嘅 `vinyl` 紋理（Preload 期間 `warmTextures` 預先畫），唔使靜止層。
 * 瀏覽器有空先做（唔同 Preload 搶，唔阻佢完成）；大細同碟面一樣（S-307）。乜都唔畫；要喺 <Stage> 入面（攞縮放）
 */
export const VinylLayerWarmup = ({
    layout = PHONE_LAYOUT,
    cache = SHARED_VINYL_LAYERS,
}: VinylLayerWarmupProps) => {
    const layer = useVinylLayerRequest(layout);
    const discPx = useRasterPx(layout);
    // T-131：連埋碟疊用嘅兩款落影圖；T-146：唱盤落影圖
    const requests = useMemo(
        () => [
            layer,
            ...VINYL_STYLES.map((style) => shadowLayerRequest(layout, style, discPx)),
            platterShadowRequest(layout, discPx),
        ],
        [layer, layout, discPx],
    );
    useEffect(
        () => onIdle(() => requests.forEach((request) => cache.prepare(request))),
        [requests, cache],
    );
    return null;
};
