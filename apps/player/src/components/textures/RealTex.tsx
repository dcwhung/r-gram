import { px, ratio } from '../svgNumber';
import type { TextureName } from './recipes';
import { textureHref } from './textureIds';

interface RealTexProps {
    name: TextureName;
    cx: number;
    cy: number;
    /** 半徑（設計單位）：單位圓放大 r 倍 */
    r: number;
}

/**
 * 喺 (cx, cy) 貼一塊半徑 r 嘅紋理（設計稿 realTex()）：用 <use> 引用共用 defs 嘅單位圓，
 * 唔好每件零件各自內嵌圖（設計稿試過字串太長）
 */
export const RealTex = ({ name, cx, cy, r }: RealTexProps) => (
    <use href={textureHref(name)} transform={`translate(${px(cx)} ${px(cy)}) scale(${ratio(r)})`} />
);
