import { useMemo } from 'react';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import {
    rasterPxFor,
    type VinylLayerRequest,
    type VinylStyle,
    vinylLayerRequest,
} from './vinylLayer';

export type VinylLayerLayout = Pick<StageLayout, 'disc' | 'discStyles'>;

/** 冇 devicePixelRatio（唔係瀏覽器）當 1 */
const devicePixelRatio = (): number =>
    typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;

/** 舞台縮放（CSS px／設計單位）同 dpr */
const useScreenScale = () => ({ unit: useStageFitContext().unit, dpr: devicePixelRatio() });

/**
 * 呢部機上一款碟嘅靜止層要邊張圖（S-307）。碟面同開 app 預先砌（S-313，useVinylLayerRequests）
 * 用同一個計法，先會攞到同一張
 */
export const useVinylLayerRequest = (
    layout: VinylLayerLayout,
    style: VinylStyle,
): VinylLayerRequest => {
    const { unit, dpr } = useScreenScale();
    return useMemo(() => vinylLayerRequest(layout, style, unit, dpr), [layout, style, unit, dpr]);
};

/** 幾款一齊（`styles` 要係固定嘅 array） */
export const useVinylLayerRequests = (
    layout: VinylLayerLayout,
    styles: readonly VinylStyle[],
): readonly VinylLayerRequest[] => {
    const { unit, dpr } = useScreenScale();
    return useMemo(
        () => styles.map((style) => vinylLayerRequest(layout, style, unit, dpr)),
        [layout, styles, unit, dpr],
    );
};

/** 呢部機上主頁碟嘅光柵大細（S-307）：靜止層同共用落影圖（T-131）用同一個 */
export const useRasterPx = (layout: Pick<StageLayout, 'disc'>): number => {
    const { unit, dpr } = useScreenScale();
    return rasterPxFor(layout.disc.r * 2, unit, dpr);
};
