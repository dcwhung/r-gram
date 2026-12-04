import { DEF } from '../metal/defIds';
import { RealFilterDefs } from './RealFilterDefs';
import { TEXTURE_NAMES, type TextureName } from './recipes';
import { GRAIN, TEXTURE_FALLBACK } from './stops';
import { screenDpr, SHARED_TEXTURES, type TextureCache, useTextureHref } from './textureCache';
import { textureDefId } from './textureIds';

interface TextureSource {
    cache: TextureCache;
    dpr: number;
}

/** 單位圓（x −1、闊 2）嘅紋理圖；未畫好之前同一個 id 係平色圓（唔閃白） */
const TextureImage = ({ name, cache, dpr }: TextureSource & { name: TextureName }) => {
    const href = useTextureHref(name, cache, dpr);
    const id = textureDefId(name);
    if (!href) return <circle id={id} r={1} fill={TEXTURE_FALLBACK[name]} />;
    return (
        <image id={id} href={href} x={-1} y={-1} width={2} height={2} preserveAspectRatio="none" />
    );
};

/** 底色幼紋：預先畫好嘅 tile 鋪滿（未畫好 = 空，即係冇幼紋） */
const GrainPattern = ({ cache, dpr }: TextureSource) => {
    const href = useTextureHref('grain', cache, dpr);
    return (
        <pattern
            id={DEF.grain}
            patternUnits="userSpaceOnUse"
            width={GRAIN.tile}
            height={GRAIN.tile}
        >
            {href ? <image href={href} width={GRAIN.tile} height={GRAIN.tile} /> : null}
        </pattern>
    );
};

interface TextureDefsProps {
    cache?: TextureCache;
    dpr?: number;
}

/**
 * 擬真材質嘅共用定義（CR-019）：每款紋理一個 <image id="rt-…">、幼紋 <pattern>、用到先加嘅模糊／內陰影濾鏡。
 * 自己訂閱快取：紋理畫好只係呢度 re-render，舞台唔使
 */
export const TextureDefs = ({ cache = SHARED_TEXTURES, dpr = screenDpr() }: TextureDefsProps) => (
    <>
        {TEXTURE_NAMES.map((name) => (
            <TextureImage key={name} name={name} cache={cache} dpr={dpr} />
        ))}
        <GrainPattern cache={cache} dpr={dpr} />
        <RealFilterDefs />
    </>
);
