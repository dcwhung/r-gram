import { useSvgId } from '../components/svgId';
import { px } from '../components/svgNumber';
import { centreOffset, DESIGN_WIDTH } from '../stage/fitStage';
import type { FoldLayout } from '../stage/layouts/types';
import { useStageFitContext } from '../stage/StageContext';
import { foldLineY } from '../stage/foldLine';

/** 摺位陰影同線嘅顏色（設計稿 lidLook()：#000，深淺靠 opacity） */
const FOLD_INK = '#000';

/**
 * Duo 打開・直嘅摺位（CR-030 D220；設計稿 lidLook()）：摺位下面一塊由 `shade.opacity` 淡到 0 嘅陰影，
 * 摺位一條幼線。純裝飾：唔接觸控、唔讀出；喺機蓋同唱盤上面。設計稿 foldLine() 嘅粉紅虛線係輔助線，唔畫。
 * 位置對螢幕正中（foldLineY；開放問題 v1.37 ④）
 */
export const OpenPortraitFold = ({ fold }: { fold: FoldLayout }) => {
    const id = useSvgId('fold-shade');
    const y = px(foldLineY(useStageFitContext(), fold.y));
    return (
        <g data-part="fold" aria-hidden="true" pointerEvents="none">
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={FOLD_INK} stopOpacity={fold.shade.opacity} />
                <stop offset="1" stopColor={FOLD_INK} stopOpacity={0} />
            </linearGradient>
            <rect
                data-part="fold-shade"
                y={y}
                width={DESIGN_WIDTH}
                height={fold.shade.height}
                fill={`url(#${id})`}
            />
            <rect
                data-part="fold-line"
                // 線以摺位為中心：一半喺上、一半喺下
                y={px(y - centreOffset(fold.line.width))}
                width={DESIGN_WIDTH}
                height={fold.line.width}
                fill={FOLD_INK}
                opacity={fold.line.opacity}
            />
        </g>
    );
};
