import { useEffect } from 'react';
import { onIdle } from '../../utils/idle';
import { TEXTURE_KEYS } from './recipes';
import { screenDpr, SHARED_TEXTURES, type TextureCache } from './textureCache';

interface TextureWarmupProps {
    cache?: TextureCache;
}

/**
 * 預先畫齊全部紋理同幼紋（同 VinylLayerWarmup：Preload 淡走之後、瀏覽器有空先做，唔同 Preload 搶）。
 * 每款 × 呢部機嘅 dpr 一次；乜都唔畫
 */
export const TextureWarmup = ({ cache = SHARED_TEXTURES }: TextureWarmupProps) => {
    useEffect(() => {
        const dpr = screenDpr();
        return onIdle(() => TEXTURE_KEYS.forEach((key) => cache.prepare(key, dpr)));
    }, [cache]);
    return null;
};
