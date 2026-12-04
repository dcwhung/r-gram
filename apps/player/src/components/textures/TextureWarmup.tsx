import { useEffect } from 'react';
import { onIdleEach } from '../../utils/idle';
import { TEXTURE_KEYS } from './recipes';
import { screenDpr, SHARED_TEXTURES, type TextureCache } from './textureCache';

interface TextureWarmupProps {
    cache?: TextureCache;
}

/**
 * 預先畫齊全部紋理同幼紋（同 VinylLayerWarmup：Preload 淡走之後、瀏覽器有空先做，唔同 Preload 搶）。
 * 每款 × 呢部機嘅 dpr 一次；每款一個空檔（T-148：一次過畫齊 7 款係一個 > 2 秒（4 倍減速）嘅 long task）。乜都唔畫
 */
export const TextureWarmup = ({ cache = SHARED_TEXTURES }: TextureWarmupProps) => {
    useEffect(() => {
        const dpr = screenDpr();
        return onIdleEach(TEXTURE_KEYS, (key) => cache.prepare(key, dpr));
    }, [cache]);
    return null;
};
