/*
 * 唱盤嘅落影（設計稿第 25 版 platterReal() 兩層 realDrop()）：唱盤唔郁，所以兩層模糊咗嘅圓砌一次做圖
 *（同 T-131 碟嘅落影圖一樣，用 vinylLayerCache）。之前係兩個即場模糊濾鏡：碟面範圍一重畫（例如 WebKit
 * 逐格畫轉緊嘅圓標），就要喺 raster 再模糊一次 stdDeviation 約 47 嘅大圓（Chromium 4 倍減速量到每格約 30 ms）。
 * 圖以唱盤中心為原點；影好柔，解像度用碟面光柵嘅 rasterScale 倍
 */
import type { StageLayout } from '../../stage/layouts';
import { PLATTER_REAL, type PlatterDrop } from '../../stage/layouts/skin/platter';
import type { VinylLayerRequest } from '../disc/vinylLayer';
import { px } from '../svgNumber';
import { PLATTER_R } from '../textures/stops';

/** CSS box-shadow 嘅 blur 係 stdDeviation 兩倍；高斯尾巴取 3 σ */
const BLUR_PER_DEVIATION = 2;
const TAIL_SIGMAS = 3;

/** rasterScale = 碟面光柵嘅幾多倍；濾鏡範圍向外多 filterMargin %（≥ 3 σ ／ 直徑） */
export const PLATTER_SHADOW = {
    rasterScale: 0.25,
    filterMargin: 15,
    blurIdPrefix: 'platter-drop-',
} as const;

type PlatterShadowLayout = Pick<StageLayout, 'disc' | 'platter'>;

/** 設計單位／預覽 px */
const scaleOf = ({ platter }: PlatterShadowLayout) => platter.r / PLATTER_R;

const deviationOf = (drop: PlatterDrop, k: number) => px((drop.blur * k) / BLUR_PER_DEVIATION);

/** 圖由唱盤中心去到邊幾遠：半徑 + 最遠嘅位移 + 3 σ */
export const platterShadowExtent = (layout: PlatterShadowLayout): number => {
    const k = scaleOf(layout);
    const reach = PLATTER_REAL.drops.map(
        (drop) =>
            Math.max(Math.abs(drop.dx), Math.abs(drop.dy)) * k + TAIL_SIGMAS * deviationOf(drop, k),
    );
    return Math.ceil(layout.platter.r + Math.max(...reach));
};

const dropMarkup = (drop: PlatterDrop, i: number, r: number, k: number): string => {
    const id = `${PLATTER_SHADOW.blurIdPrefix}${i}`;
    const { filterMargin } = PLATTER_SHADOW;
    const box = `x="-${filterMargin}%" y="-${filterMargin}%" width="${100 + filterMargin * 2}%" height="${100 + filterMargin * 2}%"`;
    return (
        `<filter id="${id}" ${box}><feGaussianBlur stdDeviation="${deviationOf(drop, k)}"/></filter>` +
        `<circle cx="${px(drop.dx * k)}" cy="${px(drop.dy * k)}" r="${r}" fill="${drop.colour}" ` +
        `opacity="${drop.opacity}" filter="url(#${id})"/>`
    );
};

/** 唱盤落影圖：SVG 同光柵大細（discSize = 碟面嘅光柵大細，碟直徑 = 2 × disc.r） */
export const platterShadowRequest = (
    layout: PlatterShadowLayout,
    discSize: number,
): VinylLayerRequest => {
    const k = scaleOf(layout);
    const extent = platterShadowExtent(layout);
    const size = Math.ceil(((discSize * extent) / layout.disc.r) * PLATTER_SHADOW.rasterScale);
    const drops = PLATTER_REAL.drops.map((drop, i) => dropMarkup(drop, i, layout.platter.r, k));
    const markup =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-extent} ${-extent} ${extent * 2} ${extent * 2}" ` +
        `width="${size}" height="${size}">${drops.join('')}</svg>`;
    return { markup, size };
};
