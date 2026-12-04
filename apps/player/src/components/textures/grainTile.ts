import { GRAIN } from './stops';

const FREQUENCY_DECIMALS = 1000;

/**
 * 幼紋 tile 嘅 SVG（設計稿 rsGrain）：GRAIN.tile 設計單位見方，畫成 `px` px。
 * stitchTiles 令 tile 頭尾接得埋；預先光柵化一次，舞台用 <pattern> 鋪，唔使每格跑濾鏡（R-042）
 */
export const grainTileMarkup = (px: number): string => {
    const tile = GRAIN.tile;
    const frequency = Math.round(GRAIN.frequency * FREQUENCY_DECIMALS) / FREQUENCY_DECIMALS;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${tile} ${tile}">` +
        `<filter id="g" x="0" y="0" width="100%" height="100%">` +
        `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${GRAIN.octaves}" seed="${GRAIN.seed}" stitchTiles="stitch"/>` +
        `<feColorMatrix type="matrix" values="${GRAIN.matrix}"/></filter>` +
        `<rect width="${tile}" height="${tile}" filter="url(#g)"/></svg>`
    );
};
