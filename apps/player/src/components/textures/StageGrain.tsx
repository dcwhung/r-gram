import { memo } from 'react';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { DEF, ref } from '../metal/defIds';
import { GRAIN } from './stops';

interface StageGrainProps {
    /** 同底色一樣：由螢幕頂（舞台座標）畫到螢幕底 */
    y: number;
    height: number;
    /** 左邊（預設 0）同闊度（預設舞台闊）：Duo 打開・橫右屏嘅底色向左伸過摺位（B-166 ①） */
    x?: number;
    width?: number;
}

/** multiply：幼紋只會令底色暗少少，唔會蓋住 */
const MULTIPLY = { mixBlendMode: 'multiply' } as const;

/**
 * 底色上面嘅幼紋（設計稿 stageBg()，CR-019）：鋪預先畫好嘅 tile（DEF.grain），唔喺每格跑 feTurbulence（R-043）。
 * 純裝飾：唔接觸控、唔讀出
 */
export const StageGrain = memo(({ y, height, x, width = DESIGN_WIDTH }: StageGrainProps) => (
    <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={ref(DEF.grain)}
        opacity={GRAIN.opacity}
        style={MULTIPLY}
        pointerEvents="none"
        aria-hidden="true"
    />
));
StageGrain.displayName = 'StageGrain';
