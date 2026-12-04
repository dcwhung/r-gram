import { DISC_SHADE } from '../../stage/layouts/skin/vinyl';
import { px } from '../svgNumber';
import { VINYL_PX } from '../textures/stops';

/**
 * 設計稿 ART：每隻碟以原點為中心、半徑 500 畫一次，位置同大細由外層 transform 決定。
 * 碟面上嘅絕對數值（線粗、落影位移、濾鏡模糊）都係以呢個半徑做準，跟住外層 scale 縮放。
 */
export const DISC_ART_RADIUS = 500;

/** 預覽 1 px 有幾多碟面單位（設計稿第 25 版 vinylLabelArtReal() 嘅 k = ART ／ `VINYL_PX.r`） */
export const PREVIEW_PX = DISC_ART_RADIUS / VINYL_PX.r;
/** 落影位移（預覽 px，realistic.js `discShadeReal`）：光源喺右上，影向左下（T-142） */
const SHADOW_PREVIEW = { x: -1.2, y: 2.2 } as const;

/** 設計稿 discArt() 嘅絕對數值：以半徑 DISC_ART_RADIUS 畫，跟外層 scale 縮放（唔係跟碟半徑 r 計） */
export const DISC_ART = {
    /** 落影位移：向左下（光源喺右上；CR-019 R8） */
    shadowOffset: { x: SHADOW_PREVIEW.x * PREVIEW_PX, y: SHADOW_PREVIEW.y * PREVIEW_PX },
    /** 落影嘅模糊（stdDeviation）同不透明度（設計稿第 25 版 discShadeReal：碟貼住唱盤，影細而實；T-144） */
    shadowBlur: px(DISC_SHADE.blur * PREVIEW_PX),
    shadowOpacity: DISC_SHADE.opacity,
    /** 碟邊嗰條線 */
    edgeWidth: 1.2,
    /** 透明膠圈外緣白線：由膠圈邊縮入幾多、線粗 */
    clearEdge: { inset: 1.5, width: 2.5 },
    /** 透明膠圈內側暗線：由膠圈邊縮入幾多（以碟半徑做 1）、線粗 */
    clearInner: { inset: 0.014, width: 2.5 },
    /** 碟孔嗰條線 */
    holeWidth: 1.5,
} as const;

/** 碟落影嘅 transform（向量落影同碟疊嘅共用落影圖同一個位移） */
export const DISC_SHADOW_TRANSFORM = `translate(${px(DISC_ART.shadowOffset.x)} ${px(DISC_ART.shadowOffset.y)})`;
