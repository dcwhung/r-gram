/*
 * 碟嘅落影（T-131）：模糊嘅環、向左下少少（光源喺右上；同 Disc 嘅向量落影一樣）。每款碟一樣，砌一次做圖，碟疊入面嘅碟
 * 唔再每隻畫模糊濾鏡。模糊向外散，所以圖嘅範圍比碟大 margin。
 * 第 25 版（T-146，discShadeReal）：影細而實（模糊 26 → 約 3），所以解像度由碟面嘅 ¼ 加到 ½（¼ 會將影邊再糊多約 3 單位）
 */
import type { StageLayout } from '../../stage/layouts';
import { DISC_ART, DISC_ART_RADIUS as ART, DISC_SHADOW_TRANSFORM } from './discArt';
import { DISC_STYLE } from './discStyle';
import { ringPath } from './ringPath';
import type { VinylLayerRequest, VinylStyle } from './vinylLayer';

/** margin ≥ 3 × 模糊 + 落影位移（設計單位）；filterMargin = 濾鏡範圍向外多幾多 %；rasterScale = 碟面光柵嘅幾多倍 */
export const SHADOW_LAYER = {
    margin: 20,
    filterMargin: 10,
    blur: DISC_ART.shadowBlur,
    rasterScale: 0.5,
    blurId: 'shadow-blur',
    opacity: DISC_ART.shadowOpacity,
} as const;

const holeOf = (layout: Pick<StageLayout, 'discStyles'>, style: VinylStyle) =>
    style === DISC_STYLE.VINYL_LABEL
        ? layout.discStyles.vinylLabel.hole
        : layout.discStyles.pictureDisc.hole;

/** 一款碟嘅落影圖：SVG 同光柵大細（discSize = 碟面嘅光柵大細） */
export const shadowLayerRequest = (
    layout: Pick<StageLayout, 'discStyles'>,
    style: VinylStyle,
    discSize: number,
): VinylLayerRequest => {
    const { margin, filterMargin, blur, rasterScale, blurId, opacity } = SHADOW_LAYER;
    const extent = ART + margin;
    const size = Math.ceil(discSize * rasterScale);
    const box = `x="-${filterMargin}%" y="-${filterMargin}%" width="${100 + filterMargin * 2}%" height="${100 + filterMargin * 2}%"`;
    const markup =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-extent} ${-extent} ${extent * 2} ${extent * 2}" width="${size}" height="${size}">` +
        `<defs><filter id="${blurId}" ${box}><feGaussianBlur stdDeviation="${blur}"/></filter></defs>` +
        `<path fill-rule="evenodd" d="${ringPath(ART, ART * holeOf(layout, style))}" fill="#000" opacity="${opacity}" ` +
        `filter="url(#${blurId})" transform="${DISC_SHADOW_TRANSFORM}"/></svg>`;
    return { markup, size };
};
