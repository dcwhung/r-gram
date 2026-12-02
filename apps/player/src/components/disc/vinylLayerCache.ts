/*
 * 黑膠靜止層（vinylLayer.ts）嘅圖：每份 SVG 只光柵化一次（canvas → PNG object URL），所有碟共用（S-305）。
 * 未砌好之前用同一份 SVG 做向量圖（樣一樣，只係貴啲）；砌唔到（例如冇 canvas）就一直用向量圖。
 */
import { useEffect, useSyncExternalStore } from 'react';
import { VINYL_LAYER } from './vinylLayer';

const PNG = 'image/png';

export type Rasterize = (markup: string) => Promise<string>;

/** 向量圖：SVG 文件做 data URL */
export const svgDataUrl = (markup: string): string =>
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

/** 將 SVG 畫落 size × size 嘅 canvas，交返 PNG 嘅 object URL */
export const rasterizeSvg = async (markup: string, size: number): Promise<string> => {
    const image = new Image();
    image.src = svgDataUrl(markup);
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D canvas');
    context.drawImage(image, 0, 0, size, size);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, PNG));
    if (!blob) throw new Error('No PNG from the canvas');
    return URL.createObjectURL(blob);
};

export interface VinylLayerCache {
    /** 開始砌（已經砌緊或者砌好就唔使） */
    prepare: (markup: string) => void;
    /** 而家用嘅圖：砌好 = PNG；未好或者砌唔到 = 向量圖 */
    href: (markup: string) => string;
    subscribe: (listener: () => void) => () => void;
}

export const createVinylLayerCache = (rasterize: Rasterize): VinylLayerCache => {
    const started = new Set<string>();
    const ready = new Map<string, string>();
    const listeners = new Set<() => void>();
    const prepare = (markup: string) => {
        if (started.has(markup)) return;
        started.add(markup);
        rasterize(markup)
            .then((url) => {
                ready.set(markup, url);
                listeners.forEach((listener) => listener());
            })
            .catch(() => undefined); // 照用向量圖
    };
    return {
        prepare,
        href: (markup) => ready.get(markup) ?? svgDataUrl(markup),
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
};

/** 成個 app 共用一個 cache（每款碟一張圖） */
const SHARED = createVinylLayerCache((markup) => rasterizeSvg(markup, VINYL_LAYER.rasterPx));

/** 呢份 SVG 而家用邊張圖；第一次叫就開始砌 */
export const useVinylLayerHref = (markup: string, cache: VinylLayerCache = SHARED): string => {
    useEffect(() => cache.prepare(markup), [cache, markup]);
    return useSyncExternalStore(cache.subscribe, () => cache.href(markup));
};
