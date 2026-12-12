import { DESIGN_WIDTH } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { px } from '../svgNumber';

/** 暗層嘅上下（同 bleedSpan 一樣，貼底組座標）同左邊由邊度起 */
export interface VeilSpan {
    top: number;
    height: number;
    left: number;
}

/**
 * 成個舞台（連上下延伸）減去碟心一個圓窿嘅路徑（evenodd；設計稿 dimLayer()、HomeView swipeArcPreview() 嘅 washPath）：
 * 弧線歌單暗層同 HomeView 上下撥嘅壓暗共用
 */
export const veilPath = (layout: StageLayout, holeRadius: number, span: VeilSpan): string => {
    const { disc } = layout;
    const clear = px(holeRadius);
    const hole = `M${px(disc.x - clear)} ${disc.y}a${clear} ${clear} 0 1 0 ${px(clear * 2)} 0a${clear} ${clear} 0 1 0 ${px(-clear * 2)} 0z`;
    const x = px(span.left);
    return `M${x} ${px(span.top)}H${DESIGN_WIDTH}V${px(span.top + span.height)}H${x}z${hole}`;
};
