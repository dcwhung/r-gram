/** 正方圖畫喺 SVG 入面時嘅位置同大細（設計單位）；HTML 入面冇畀，由 CSS 定大細 */
export interface SquareBox {
    x: number;
    y: number;
    size: number;
}

/** 正方 → SVG 嘅 x／y／width／height（S-932：BrandSquare、機蓋歌資訊卡、碟面封面共用） */
export const squareAttributes = ({ x, y, size }: SquareBox) => ({
    x,
    y,
    width: size,
    height: size,
});
