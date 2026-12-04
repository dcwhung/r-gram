import { useMemo } from 'react';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import { rasterPxFor, type VinylLayerRequest, vinylLayerRequest } from './vinylLayer';

export type VinylLayerLayout = Pick<StageLayout, 'disc' | 'discStyles'>;

/** 冇 devicePixelRatio（唔係瀏覽器）當 1 */
const devicePixelRatio = (): number =>
    typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;

/** 舞台縮放（CSS px／設計單位）同 dpr */
const useScreenScale = () => ({ unit: useStageFitContext().unit, dpr: devicePixelRatio() });

/**
 * 呢部機上圖案黑膠嘅靜止層要邊張圖（S-307）。碟面同開 app 預先砌（S-313，VinylLayerWarmup）
 * 用同一個計法，先會攞到同一張
 */
export const useVinylLayerRequest = (layout: VinylLayerLayout): VinylLayerRequest => {
    const { unit, dpr } = useScreenScale();
    return useMemo(() => vinylLayerRequest(layout, unit, dpr), [layout, unit, dpr]);
};

/** 呢部機上主頁碟嘅光柵大細（S-307）：靜止層同共用落影圖（T-131）用同一個 */
export const useRasterPx = (layout: Pick<StageLayout, 'disc'>): number => {
    const { unit, dpr } = useScreenScale();
    return rasterPxFor(layout.disc.r * 2, unit, dpr);
};
