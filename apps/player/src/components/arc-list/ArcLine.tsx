import type { CSSProperties, ReactNode } from 'react';
import type { Point } from '../../stage/layouts';
import { px } from '../svgNumber';

interface ArcLineProps {
    /** 打開時由框嘅位置轉出嚟幾多度（k × stepDeg；框入面 = 0） */
    spreadDeg: number;
    /** 轉嘅原點：碟心 */
    centre: Point;
    children: ReactNode;
}

/**
 * 弧線歌單一行（歌、接駁位）外面嗰層（D127；設計稿第 21 版 listLayer() 嘅 list-line）：打開時以碟心做原點，
 * 由框嘅位置沿弧線轉出去（`--spread`，同歌書嘅 book-line 一樣；arcList.css）。透明度、位置喺入面嗰層
 */
export const ArcLine = ({ spreadDeg, centre, children }: ArcLineProps) => (
    <g
        className="arc-line"
        style={
            {
                '--spread': `${px(spreadDeg)}deg`,
                transformOrigin: `${px(centre.x)}px ${px(centre.y)}px`,
            } as CSSProperties
        }
    >
        {children}
    </g>
);
