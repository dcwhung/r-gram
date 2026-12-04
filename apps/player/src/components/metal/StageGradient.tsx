import { memo } from 'react';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { PAPER } from './paper';

/** 單位圓：橢圓嘅大細喺 gradientTransform（設計稿 applySkinDefs：r = 1 再 scale(size)） */
const UNIT_RADIUS = 1;
const { at, size } = PAPER;
/** 以光心做中心拉成橢圓（設計稿 applySkinDefs 嘅 gradientTransform） */
const ELLIPSE = `translate(${at.x} ${at.y}) scale(${size.x} ${size.y}) translate(${-at.x} ${-at.y})`;

interface StageGradientProps {
    id: string;
    /** 舞台頂喺呢個座標系統嘅 y（舞台座標 = 0；貼底組 = −extraUnits） */
    top?: number;
    /** 舞台高度（單位） */
    height: number;
}

/**
 * 舞台底色（徑向漸層；T-144：暖象牙色三個色標，光心右上），排喺舞台個框上面（userSpaceOnUse + 縮放 = 以前 objectBoundingBox 喺舞台上嘅樣）。
 * T-117：底色畫埋上下延伸，漸層唔可以跟住畫嘅範圍拉長，否則安全區入面嘅顏色會變；延伸部分自然接落去
 */
export const StageGradient = memo(({ id, top = 0, height }: StageGradientProps) => (
    <radialGradient
        id={id}
        gradientUnits="userSpaceOnUse"
        cx={at.x}
        cy={at.y}
        r={UNIT_RADIUS}
        gradientTransform={`translate(0 ${top}) scale(${DESIGN_WIDTH} ${height}) ${ELLIPSE}`}
    >
        {PAPER.stops.map(([colour, offset]) => (
            <stop key={offset} offset={offset} stopColor={colour} />
        ))}
    </radialGradient>
));
StageGradient.displayName = 'StageGradient';
