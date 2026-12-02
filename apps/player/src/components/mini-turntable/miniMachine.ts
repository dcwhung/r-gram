import { miniScale } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { px, ratio } from '../svgNumber';

/**
 * 細唱片機嘅機身 = 大唱片機（以設計單位畫）縮細 k = 細唱片機半徑 ÷ 轉盤半徑，再將碟心搬去細唱片機嘅圓心
 *（設計稿 miniMachineTransform()）。`lift`：機身唔喺細唱片機嗰組時，兩組之間差幾多（貼底組 = extraUnits）
 */
export const miniMachineShift = (layout: StageLayout, lift = 0) => {
    const k = miniScale(layout);
    const { disc, miniTurntable: centre } = layout;
    return { x: px(centre.x - disc.x * k), y: px(centre.y - lift - disc.y * k), k: ratio(k) };
};

/** 同上，寫成 CSS transform（過場用；SVG 元素嘅 transform-origin 係 0 0） */
export const miniMachineTransform = (layout: StageLayout, lift = 0): string => {
    const { x, y, k } = miniMachineShift(layout, lift);
    return `translate(${x}px, ${y}px) scale(${k})`;
};
