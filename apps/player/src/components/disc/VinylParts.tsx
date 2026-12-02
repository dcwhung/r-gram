import { px } from '../svgNumber';
import { VINYL_SHAPE } from './vinylShape';

/*
 * 黑膠碟面嘅活動部分。坑紋同反光係靜止嘅一層，喺 vinylLayer.ts（每款砌一次做圖，S-305）
 */

/** 碟孔邊（設計稿 holeEdge()）：一圈暗線，外面再一圈光邊，似壓出嚟嘅孔 */
export const HoleEdge = ({ hole }: { hole: number }) => {
    const { width, opacity, glowGap, glowOpacity } = VINYL_SHAPE.hole;
    return (
        <g data-part="hole-edge" fill="none" strokeWidth={width}>
            <circle r={px(hole)} stroke="#000" strokeOpacity={opacity} />
            <circle r={px(hole + glowGap)} stroke="#fff" strokeOpacity={glowOpacity} />
        </g>
    );
};
