/*
 * 圖案黑膠靜止嘅一層（坑紋 + 反光；設計稿第 21 版補一 grooves()、vinylSheen()、pictureDiscArt()）。呢層唔跟碟轉、
 * 每隻碟一樣，所以只砌一份 SVG，光柵化一次做圖，所有碟共用（S-305：唔再每隻碟畫 61 個圈同一個模糊濾鏡）。
 * 以半徑 ART 畫，原點喺碟心。黑膠 + 圓標款（第 25 版，T-144）改用 T-141 嘅 `vinyl` 紋理，唔再用呢層
 */
import type { DiscStylesLayout, StageLayout } from '../../stage/layouts';
import { px } from '../svgNumber';
import { DISC_ART_RADIUS as ART } from './discArt';
import { DISC_STYLE } from './discStyle';
import { ringPath } from './ringPath';
import { sectorPath } from './sectorPath';
import { opacityOf, VINYL_SHAPE } from './vinylShape';

/**
 * 光柵最大幾多 px 見方（iPhone 3x 上主頁碟直徑約 1528 px）、大細向上取到幾多 px 嘅倍數（S-307：跟裝置，
 * 唔同大細少啲款）；SVG 入面濾鏡同裁剪嘅 id（每份 SVG 自己一份）
 */
export const VINYL_LAYER = {
    maxRasterPx: 1536,
    rasterStepPx: 256,
    blurId: 'sheen-blur',
    clipId: 'disc-ring',
} as const;

export type VinylStyle = typeof DISC_STYLE.VINYL_LABEL | typeof DISC_STYLE.PICTURE_DISC;

/** 兩款黑膠（落影圖開 app 預先砌，S-313、T-131） */
export const VINYL_STYLES: readonly VinylStyle[] = [
    DISC_STYLE.VINYL_LABEL,
    DISC_STYLE.PICTURE_DISC,
];

/** 一張靜止層嘅圖：SVG 同光柵化嘅大細（px） */
export interface VinylLayerRequest {
    markup: string;
    size: number;
}

/**
 * 光柵大細（S-307）：碟直徑（設計單位）× 舞台縮放（CSS px／單位）× devicePixelRatio，
 * 向上取到 rasterStepPx 嘅倍數，最多 maxRasterPx
 */
export const rasterPxFor = (diameter: number, unit: number, dpr: number): number => {
    const { maxRasterPx, rasterStepPx } = VINYL_LAYER;
    const steps = Math.max(1, Math.ceil((diameter * unit * dpr) / rasterStepPx));
    return Math.min(maxRasterPx, steps * rasterStepPx);
};

const lerp = (from: number, to: number, k: number) => from + (to - from) * k;
const ring = (r: number, stroke: string, opacity: number, width: number) =>
    `<circle r="${px(r)}" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${px(width)}"/>`;

/** 坑紋：一明一暗嘅幼圈，加幾條「歌與歌之間」嘅光滑闊圈（strength：圖案黑膠淡啲） */
const groovesMarkup = ([from, to]: readonly [number, number], strength: number): string => {
    const { rings, gaps } = VINYL_SHAPE;
    const fine = Array.from({ length: rings.count + 1 }, (_, i) => {
        const light = i % 2 === 0;
        const opacity = opacityOf((light ? rings.light : rings.dark) * strength);
        return ring(
            ART * lerp(from, to, i / rings.count),
            light ? '#fff' : '#000',
            opacity,
            ART * rings.width,
        );
    });
    const wide = gaps.at.map((k) =>
        ring(ART * lerp(from, to, k), '#fff', opacityOf(gaps.opacity * strength), ART * gaps.width),
    );
    return `<g data-part="grooves" fill="none">${[...fine, ...wide].join('')}</g>`;
};

/** 反光：左上同右下各一條光（光源喺左上），模糊；由 from（× r）照到碟邊 */
const sheenMarkup = (from: number, strength: number): string => {
    const { bands, opacity, thinFrom, thinBoost } = VINYL_SHAPE.sheen;
    const paths = bands.map(({ deg, half }, i) => {
        const value = opacityOf(opacity * strength * (i < thinFrom ? 1 : thinBoost));
        return `<path d="${sectorPath(ART * from, ART, deg - half, deg + half)}" fill="#fff" opacity="${value}"/>`;
    });
    return `<g data-part="sheen" filter="url(#${VINYL_LAYER.blurId})">${paths.join('')}</g>`;
};

const defsMarkup = (outer: number, hole: number): string => {
    const { blur, filterMargin } = VINYL_SHAPE.sheen;
    const box = `x="-${filterMargin}%" y="-${filterMargin}%" width="${100 + filterMargin * 2}%" height="${100 + filterMargin * 2}%"`;
    return (
        `<defs><filter id="${VINYL_LAYER.blurId}" ${box}><feGaussianBlur stdDeviation="${blur}"/></filter>` +
        `<clipPath id="${VINYL_LAYER.clipId}"><path clip-rule="evenodd" d="${ringPath(outer, hole)}"/></clipPath></defs>`
    );
};

/** 圖案黑膠嘅內容：裁剪範圍（封面邊、碟孔）同順序（淡啲嘅坑紋 → 反光） */
const contentOf = ({ pictureDisc }: DiscStylesLayout) => {
    const { grooves, cover, hole } = pictureDisc;
    const { picture } = VINYL_SHAPE;
    const body = groovesMarkup(grooves, picture.grooves) + sheenMarkup(grooves[0], picture.sheen);
    return { outer: ART * cover, hole: ART * hole, body };
};

/** 圖案黑膠嘅靜止層（完整 SVG 文件，viewBox 以碟心為原點、半徑 ART） */
export const vinylLayerMarkup = (
    styles: DiscStylesLayout,
    size: number = VINYL_LAYER.maxRasterPx,
): string => {
    const { outer, hole, body } = contentOf(styles);
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-ART} ${-ART} ${ART * 2} ${ART * 2}" width="${size}" height="${size}">` +
        `${defsMarkup(outer, hole)}<g clip-path="url(#${VINYL_LAYER.clipId})">${body}</g></svg>`
    );
};

/** 呢部機上主頁碟要嘅圖（碟面同開 app 預先砌都用呢個，先會攞到同一張） */
export const vinylLayerRequest = (
    layout: Pick<StageLayout, 'disc' | 'discStyles'>,
    unit: number,
    dpr: number,
): VinylLayerRequest => {
    const size = rasterPxFor(layout.disc.r * 2, unit, dpr);
    return { markup: vinylLayerMarkup(layout.discStyles, size), size };
};
