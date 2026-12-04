/*
 * 紋理點陣快取（CR-019；同 T-131 vinylLayerCache 一套）：每款紋理 × 裝置像素比只畫一次，成個 app 共用。
 * 未畫好（或者畫唔到）交 null：defs 喺同一個 id 放平色圓頂住
 */
import { useSyncExternalStore } from 'react';
import { paintTexture } from './paintTexture';
import { type TextureKey, type TextureSpec, TEXTURE_SPECS } from './recipes';

/** 畫一款紋理（size px 見方）→ 圖嘅網址；可以注入（jsdom 冇 canvas，測試用假嘅） */
export type PaintTexture = (spec: TextureSpec, size: number) => Promise<string>;

/** 設計稿嘅點陣大細係 dpr 3 嘅；再高唔再加（記憶體，R-045） */
const MAX_TEXTURE_DPR = 3;
const MIN_TEXTURE_DPR = 1;

const clampDpr = (dpr: number): number => Math.min(MAX_TEXTURE_DPR, Math.max(MIN_TEXTURE_DPR, dpr));

/** dpr 3 嘅大細 → 呢部機嘅大細 */
export const texturePx = (px: number, dpr: number): number =>
    Math.ceil((px * clampDpr(dpr)) / MAX_TEXTURE_DPR);

/** 呢部機嘅 dpr（唔係瀏覽器當 1） */
export const screenDpr = (): number =>
    typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;

export interface TextureCache {
    /** 開始畫（畫緊或者畫好就唔使）；畫好或者畫唔到就完成（同一款 × dpr 同一個 promise） */
    prepare: (key: TextureKey, dpr: number) => Promise<void>;
    /** 畫好 = 圖嘅網址；未好或者畫唔到 = null */
    href: (key: TextureKey, dpr: number) => string | null;
    subscribe: (listener: () => void) => () => void;
}

const cacheKey = (key: TextureKey, dpr: number) => `${key}@${clampDpr(dpr)}`;

export const createTextureCache = (
    paint: PaintTexture,
    specs: Record<TextureKey, TextureSpec> = TEXTURE_SPECS,
): TextureCache => {
    const started = new Map<string, Promise<void>>();
    const ready = new Map<string, string>();
    const listeners = new Set<() => void>();
    const prepare = (key: TextureKey, dpr: number): Promise<void> => {
        const id = cacheKey(key, dpr);
        const painting = started.get(id);
        if (painting) return painting;
        const spec = specs[key];
        const done = paint(spec, texturePx(spec.px, dpr))
            .then((url) => {
                ready.set(id, url);
                listeners.forEach((listener) => listener());
            })
            .catch(() => undefined); // 照用平色
        started.set(id, done);
        return done;
    };
    return {
        prepare,
        href: (key, dpr) => ready.get(cacheKey(key, dpr)) ?? null,
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
};

/** 成個 app 共用一個 */
export const SHARED_TEXTURES = createTextureCache(paintTexture);

/** 交返畫面畫一格先行（rAF 之後再讓一個 task：唔係喺嗰格畫之前做）；冇 rAF 就只讓一個 task */
const afterNextFrame = (): Promise<void> =>
    new Promise((resolve) => {
        const yieldTask = () => setTimeout(resolve, 0);
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(yieldTask);
        else yieldTask();
    });

/**
 * 照次序畫 `keys`，每格畫面開始一款（U-34：Preload 期間畫，唔等空檔；Safari 冇 requestIdleCallback
 * 第一款要等 1.5 秒）。一款一個 long task（最長係黑膠，T-150 量到冇減速約 340 ms），中間畫面照郁。
 * 全部畫好（或者畫唔到）先完成
 */
export const warmTextures = async (
    cache: TextureCache,
    keys: readonly TextureKey[],
    dpr: number,
    nextFrame: () => Promise<void> = afterNextFrame,
): Promise<void> => {
    const painting: Promise<void>[] = [];
    for (const [index, key] of keys.entries()) {
        if (index > 0) await nextFrame();
        painting.push(cache.prepare(key, dpr));
    }
    await Promise.all(painting);
};

/** 呢款紋理而家嘅圖（未好 = null）；唔會開始畫（Preload 嘅 warmTextures 負責） */
export const useTextureHref = (
    key: TextureKey,
    cache: TextureCache = SHARED_TEXTURES,
    dpr: number = screenDpr(),
): string | null => useSyncExternalStore(cache.subscribe, () => cache.href(key, dpr));
