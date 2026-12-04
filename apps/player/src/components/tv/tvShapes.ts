/*
 * 電視嘅形狀（純函數；設計稿第 25 版 realistic.js `barrel()`、`tvSetReal`）。
 * `barrel` 用預覽 px（零件自己嘅座標）；`tvPicture`、`tvLegBottom` 用設計單位（機身左上 = 0, 0）。
 */
import type { TvBox, TvLayout } from '../../stage/layouts';
import { type BarrelSpec, tvSkinK } from '../../stage/layouts/skin/tv';
import { TV_PARTS } from '../../stage/layouts/skin/tvParts';
import { ratio } from '../svgNumber';

/** 16:9 嘅片 */
const PICTURE_ASPECT = 9 / 16;
/** 四邊中間嗰段 Bézier 嘅控制點：邊長嘅 30% */
const SPAN = 0.3;
/** 圓角嘅控制點：圓角大細嘅 55%（近似四分一圓） */
const CORNER_PULL = 0.55;
/** 上下邊中間嘅控制點比邊高出拱位嘅 1/3（左右一樣） */
const BULGE_PULL = 3;

const cubic = (...points: number[]) => `C${points.map(ratio).join(' ')}`;

/**
 * 顯像管弧面（設計稿 barrel）：四邊向外拱嘅圓角長方形，(0, 0) 到 (w, h)；
 * 上下邊拱 bulgeY、左右邊拱 bulgeX，四角圓角闊 corner、高 cornerH
 */
export const barrel = ({ w, h, bulgeX: bx, bulgeY: by, corner: c, cornerH: cv }: BarrelSpec) => {
    const span = (w - 2 * c) * SPAN;
    const vspan = (h - 2 * by - 2 * cv) * SPAN;
    const [top, bottom, left, right] = [by, h - by, bx, w - bx];
    const [y1, y2] = [by + cv, h - by - cv];
    const pull = CORNER_PULL * (c - bx);
    const arc = CORNER_PULL * cv;
    return [
        `M${ratio(c)} ${ratio(top)}`,
        cubic(c + span, -by / BULGE_PULL, w - c - span, -by / BULGE_PULL, w - c, top),
        cubic(w - c + pull, top, right, y1 - arc, right, y1),
        cubic(w + bx / BULGE_PULL, y1 + vspan, w + bx / BULGE_PULL, y2 - vspan, right, y2),
        cubic(right, y2 + arc, w - c + pull, bottom, w - c, bottom),
        cubic(w - c - span, h + by / BULGE_PULL, c + span, h + by / BULGE_PULL, c, bottom),
        cubic(c - pull, bottom, left, y2 + arc, left, y2),
        cubic(-bx / BULGE_PULL, y2 - vspan, -bx / BULGE_PULL, y1 + vspan, left, y1),
        cubic(left, y1 - arc, c - pull, top, c, top),
        'z',
    ].join('');
};

/** 16:9 嘅畫面：同玻璃一樣闊，上下置中（上下黑邊；US-007） */
export const tvPicture = ({ glass }: TvLayout): TvBox => {
    const h = glass.w * PICTURE_ASPECT;
    return { x: glass.x, y: glass.y + (glass.h - h) / 2, w: glass.w, h };
};

/** 隻腳落地嘅位（機身入面嘅 y，設計單位）：圓錐腳頂 + 腳長（設計稿 TV_LEGS_PX、tvLegArt） */
export const tvLegBottom = (tv: TvLayout): number => {
    const [leg] = TV_PARTS.legs.at;
    return (leg.y + TV_PARTS.legs.bottom) * tvSkinK(tv.w);
};

/** 圓角長方形嘅屬性（設計稿 rr）：每邊縮入 inset */
export const roundRect = (
    { x, y, w, h }: TvBox,
    corner: number,
    inset = 0,
): { x: number; y: number; width: number; height: number; rx: number } => ({
    x: ratio(x + inset),
    y: ratio(y + inset),
    width: ratio(w - inset * 2),
    height: ratio(h - inset * 2),
    rx: ratio(corner),
});
